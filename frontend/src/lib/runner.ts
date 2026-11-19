import {
  type Address,
  type Chain,
  type Hash,
  type Hex,
  type PublicClient,
  type WalletClient,
  BaseError,
  UserRejectedRequestError,
  encodeFunctionData,
  erc20Abi,
  getContractAddress,
  toEventSelector,
} from 'viem';
import { NATIVE_GAS_PER_USER, TX_GAS_CAP } from './plan';
import type { Row } from './recipients';
import type { Run, RunBatch } from './runs';
import { type Asset, type SenderName, candidatesFor, deployData } from './senders';

export class Declined extends Error {
  constructor() {
    super('You declined the request in your wallet.');
  }
}

/// Estimates gas per recipient by simulating a plain transfer to a few of them
export const estimatePerUserGas = async (
  client: PublicClient,
  asset: Asset,
  from: Address | undefined,
  rows: Row[],
): Promise<bigint> => {
  if (asset.kind === 'native') return NATIVE_GAS_PER_USER;
  if (!from || !rows.length) return 36_000n;
  const estimates = await Promise.allSettled(
    rows.slice(0, 3).map((row) =>
      client.estimateGas({
        account: from,
        to: asset.address,
        data: encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [row.address, row.amount] }),
      }),
    ),
  );
  const ok = estimates.flatMap((e) => (e.status === 'fulfilled' ? [e.value] : []));
  if (!ok.length) return 45_000n;
  // A standalone transfer pays the 21k base plus first-touch costs for the token contract (2.6k)
  // and the sender's balance (2.1k); inside a batch only the first user pays those. Each user
  // adds ~3k for calldata, memory and the loop. Transfers to fresh holders cost ~17k more than
  // to existing ones, so a cheap sample never lowers the floor of an OpenZeppelin-style transfer.
  const perTransfer = ok.reduce((a, b) => (a > b ? a : b)) - 21_000n - 4_700n + 3_000n;
  return ((perTransfer > 26_000n ? perTransfer : 26_000n) * 110n) / 100n;
};

type Clients = { publicClient: PublicClient; walletClient: WalletClient; chain: Chain; account: Address };
type Update = (patch: Partial<RunBatch>) => void;

/// Events every sender emits from its constructor, so they mark a delivered batch
const DELIVERED_EVENTS = [
  toEventSelector('MultiTransferredETH(uint256,uint256)'),
  toEventSelector('MultiTransferredERC20(address,uint256,uint256)'),
];

/// How many upcoming nonces to watch: a stale RPC or a queued transaction can shift the deployment by a few
const WATCHED_NONCES = 4;

/// Looks for a delivery from a request the page lost track of (closed tab, reload). Returns undefined when
/// the logs can't be read, e.g. on RPCs that cap the block range of very old requests.
const findLostDelivery = async (client: PublicClient, batch: RunBatch) => {
  if (!batch.watch?.length || !batch.watchFromBlock) return undefined;
  const logs = await client.getLogs({ address: batch.watch, fromBlock: BigInt(batch.watchFromBlock) }).catch(() => undefined);
  return logs?.find((log) => DELIVERED_EVENTS.includes(log.topics[0] as Hex));
};

const rowsOf = (run: Run, batch: RunBatch) =>
  run.rows.slice(batch.start, batch.end).map(([address, amount]) => ({ address, amount: BigInt(amount) }));

/// Receipt of an earlier transaction, or undefined if it was dropped or never mines
const settle = (client: PublicClient, hash: Hash) =>
  client.waitForTransactionReceipt({ hash, timeout: 90_000 }).catch(() => undefined);

const rethrow = (error: unknown): never => {
  if (error instanceof BaseError && error.walk((e) => e instanceof UserRejectedRequestError)) throw new Declined();
  throw error;
};

/// The deployment lands on the address derived from the sender's next nonce. Approve that
/// address unless it is already approved; after approving, the next nonce is the deployment's.
const prepareAllowance = async ({ publicClient, walletClient, chain, account }: Clients, token: Address, total: bigint, update: Update) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    const nonce = await publicClient.getTransactionCount({ address: account, blockTag: 'pending' });
    const target = getContractAddress({ from: account, nonce: BigInt(nonce) });
    const allowance = await publicClient.readContract({
      address: token,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [account, target],
    });
    if (allowance >= total) return target;

    const spender = getContractAddress({ from: account, nonce: BigInt(nonce + 1) });
    update({ status: 'approving', error: undefined });
    const hash = await walletClient
      .writeContract({ account, chain, address: token, abi: erc20Abi, functionName: 'approve', args: [spender, total] })
      .catch(rethrow);
    update({ approveHash: hash });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error('The approval transaction failed.');
    // Trust the approval's own nonce over a fresh read, which a lagging RPC node may serve stale
    const { nonce: approvalNonce } = await publicClient.getTransaction({ hash });
    if (getContractAddress({ from: account, nonce: BigInt(approvalNonce + 1) }) === spender) return spender;
  }
  throw new Error('Your wallet keeps sending other transactions in between. Wait for them to finish, then continue.');
};

type Choice = { name: SenderName; data: Hex; gas: bigint };

/// Picks the cheapest sender that succeeds in simulation, with the gas limit to send it with.
/// Some nodes' estimators probe gas limits above the EIP-7825 cap and fail on large batches
/// that fit comfortably; for those, a plain simulation at the full budget decides instead.
const cheapestSender = async ({ publicClient, account }: Clients, asset: Asset, run: Run, batch: RunBatch, budget: bigint) => {
  const rows = rowsOf(run, batch);
  const value = asset.kind === 'native' ? BigInt(batch.total) : undefined;
  const sameValue = rows.every((r) => r.amount === rows[0]!.amount);
  let best: Choice | undefined;
  let fallback: Choice | undefined;
  let firstError: unknown;
  for (const name of candidatesFor(asset, sameValue)) {
    const data = deployData(name, asset, rows);
    try {
      const estimate = await publicClient.estimateGas({ account, data, value });
      const gas = min((estimate * 12n) / 10n, budget);
      if (!best || gas < best.gas) best = { name, data, gas };
    } catch (estimateError) {
      try {
        await publicClient.call({ account, data, value, gas: budget });
        fallback ??= { name, data, gas: budget };
      } catch {
        firstError ??= estimateError;
      }
    }
  }
  const choice = best ?? fallback;
  if (!choice) throw firstError;
  return choice;
};

const min = (a: bigint, b: bigint) => (a < b ? a : b);

/// Delivers one batch: approve the predicted address if needed, then deploy the cheapest sender
export const sendBatch = async (clients: Clients, run: Run, batch: RunBatch, update: Update) => {
  const { publicClient, walletClient, chain, account } = clients;
  const asset = run.asset;

  // A previous attempt may have left an approval or the deployment in flight
  if (batch.approveHash) await settle(publicClient, batch.approveHash);
  if (batch.sendHash) {
    const receipt = await settle(publicClient, batch.sendHash);
    if (receipt?.status === 'success') {
      update({ status: 'delivered', contract: receipt.contractAddress ?? undefined, error: undefined });
      return;
    }
  }
  const lost = await findLostDelivery(publicClient, batch);
  if (lost) {
    update({ status: 'delivered', sendHash: lost.transactionHash ?? undefined, contract: lost.address, error: undefined });
    return;
  }

  if (asset.kind === 'erc20') await prepareAllowance(clients, asset.address, BigInt(batch.total), update);

  // The most gas one transaction may carry here: the EIP-7825 cap, and never more than the block
  const { gasLimit: blockGasLimit } = await publicClient.getBlock();
  const budget = min(TX_GAS_CAP, blockGasLimit);

  // Right after an approval, some RPC nodes simulate against a block that lacks it; give them a moment
  let sender: Choice | undefined;
  for (let attempt = 0; !sender; attempt++) {
    try {
      sender = await cheapestSender(clients, asset, run, batch, budget);
    } catch (error) {
      if (asset.kind === 'native' || attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }
  const [nonce, fromBlock] = await Promise.all([
    publicClient.getTransactionCount({ address: account, blockTag: 'pending' }),
    publicClient.getBlockNumber(),
  ]);
  const watch = Array.from({ length: WATCHED_NONCES }, (_, i) => getContractAddress({ from: account, nonce: BigInt(nonce + i) }));
  update({ status: 'sending', sender: sender.name, watch, watchFromBlock: fromBlock.toString(), error: undefined });
  const hash: Hash = await walletClient
    .sendTransaction({
      account,
      chain,
      data: sender.data,
      value: asset.kind === 'native' ? BigInt(batch.total) : undefined,
      gas: sender.gas,
    })
    .catch(rethrow);
  update({ sendHash: hash });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error('The send transaction reverted. Nothing was delivered in this batch.');
  update({ status: 'delivered', contract: receipt.contractAddress ?? undefined, error: undefined });
};

/// Human-readable reason for a failure
export const describeError = (error: unknown): string => {
  if (error instanceof Declined) return error.message;
  if (error instanceof BaseError) return error.shortMessage;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
};
