import { ethers } from 'hardhat';
import { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';
import { ContractTransactionReceipt, Interface, TransactionReceipt } from 'ethers';

export const SENDERS = [
  'NativeSender',
  'NativeSenderSameValue',
  'ERC20DirectSender',
  'ERC20DirectSenderSameValue',
  'ERC20IndirectSender',
  'ERC20IndirectSenderSameValue',
] as const;
export type SenderName = (typeof SENDERS)[number];

/// Deterministic, non-precompile recipient addresses
export const makeUsers = (count: number, seed = 0): string[] =>
  Array.from({ length: count }, (_, i) =>
    ethers.getAddress(ethers.dataSlice(ethers.keccak256(ethers.toBeHex(seed * 1_000_000 + i, 32)), 12)),
  );

/// Varied, non-zero amounts
export const makeAmounts = (count: number, base = 10n ** 18n): bigint[] =>
  Array.from({ length: count }, (_, i) => base + BigInt(i) * 7n);

export const sum = (amounts: bigint[]): bigint => amounts.reduce((a, b) => a + b, 0n);

/// The address the signer's deployment will land on if it is sent `offset` transactions from now
export const predictAddress = async (signer: HardhatEthersSigner, offset = 0): Promise<string> =>
  ethers.getCreateAddress({ from: signer.address, nonce: (await signer.getNonce()) + offset });

/// Builds the creation transaction for a sender
export const buildDeployTx = async (name: SenderName, args: unknown[], value = 0n) => {
  const factory = await ethers.getContractFactory(name);
  return factory.getDeployTransaction(...args, { value });
};

/// Deploys a sender as a raw creation transaction.
/// ethers' `deployContract` waits for runtime code, which disposable senders never leave behind.
export const deploySender = async (
  signer: HardhatEthersSigner,
  name: SenderName,
  args: unknown[],
  value = 0n,
): Promise<{ receipt: TransactionReceipt; address: string }> => {
  const tx = await buildDeployTx(name, args, value);
  const sent = await signer.sendTransaction(tx);
  const receipt = (await sent.wait()) as TransactionReceipt;
  return { receipt, address: receipt.contractAddress! };
};

/// Approves the predicted sender address, then deploys the sender — the frontend flow for ERC20s
export const approveAndDeploy = async (
  signer: HardhatEthersSigner,
  token: { approve: (spender: string, amount: bigint) => Promise<unknown>; getAddress: () => Promise<string> },
  name: SenderName,
  args: unknown[],
  approval: bigint,
) => {
  const predicted = await predictAddress(signer, 1);
  await (await (token.approve(predicted, approval) as Promise<{ wait: () => Promise<unknown> }>)).wait();
  const result = await deploySender(signer, name, args);
  return { ...result, predicted };
};

export const parseEvent = async (receipt: TransactionReceipt | ContractTransactionReceipt, eventName: string) => {
  const iface: Interface = (await ethers.getContractFactory('NativeSender')).interface;
  for (const log of receipt.logs) {
    const parsed = iface.parseLog(log);
    if (parsed?.name === eventName) return parsed;
  }
  return undefined;
};
