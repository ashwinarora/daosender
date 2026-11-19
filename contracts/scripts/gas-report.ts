/// Measures each disposable sender: gas per batch and how many users fit in one deployment,
/// bounded by the EIP-3860 initcode limit (49152 bytes) and the EIP-7825 per-transaction
/// gas cap (2^24) that Ethereum mainnet enforces since Osaka. Run with `npm run gas-report`.
import { ethers } from 'hardhat';
import { SENDERS, SenderName, buildDeployTx, makeAmounts, makeUsers, predictAddress, sum } from '../test/helpers';

const INITCODE_LIMIT = 49_152;
const TX_GAS_CAP = 2 ** 24;
const SIZES = [10, 100, 400];

const argsFor = (name: SenderName, token: string, users: string[], amounts: bigint[]): unknown[] => {
  switch (name) {
    case 'NativeSender':
      return [users, amounts];
    case 'NativeSenderSameValue':
      return [users, amounts[0]];
    case 'ERC20DirectSender':
      return [token, users, amounts];
    case 'ERC20IndirectSender':
      return [token, sum(amounts), users, amounts];
    default:
      return [token, users, amounts[0]];
  }
};

const isSameValue = (name: SenderName) => name.endsWith('SameValue');
const isNative = (name: SenderName) => name.startsWith('Native');

const initcodeLength = async (name: SenderName, users: number) => {
  const amounts = Array(users).fill(10n ** 18n);
  const tx = await buildDeployTx(name, argsFor(name, ethers.ZeroAddress, makeUsers(users), amounts));
  return ethers.dataLength(tx.data);
};

/// Largest user count whose initcode fits the limit
const capacity = async (name: SenderName) => {
  let low = 1;
  let high = 3_000;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if ((await initcodeLength(name, mid)) <= INITCODE_LIMIT) low = mid;
    else high = mid - 1;
  }
  return low;
};

const main = async () => {
  const [deployer] = await ethers.getSigners();
  const token = await ethers.deployContract('MockERC20');
  const tokenAddress = await token.getAddress();
  const rows: Record<string, unknown>[] = [];

  let seed = 100;
  for (const name of SENDERS) {
    const row: Record<string, unknown> = { sender: name };
    row['bytecode (bytes)'] = ethers.dataLength((await ethers.getContractFactory(name)).bytecode);
    for (const size of SIZES) {
      const users = makeUsers(size, seed++);
      const amounts = isSameValue(name) ? Array(size).fill(10n ** 15n) : makeAmounts(size, 10n ** 15n);
      const total = sum(amounts);
      if (!isNative(name)) {
        await (await token.approve(await predictAddress(deployer, 1), total)).wait();
      }
      const tx = await buildDeployTx(name, argsFor(name, tokenAddress, users, amounts), isNative(name) ? total : 0n);
      const receipt = await (await deployer.sendTransaction(tx)).wait();
      row[`gas @${size}`] = Number(receipt!.gasUsed);
      row[`per user @${size}`] = Math.round(Number(receipt!.gasUsed) / size);
    }
    // Gas grows linearly with users, so extrapolate from the two largest batches
    const [a, b] = SIZES.slice(-2);
    const perUser = ((row[`gas @${b}`] as number) - (row[`gas @${a}`] as number)) / (b - a);
    const fixed = (row[`gas @${b}`] as number) - perUser * b;
    row['max users (initcode)'] = await capacity(name);
    row['max users (gas cap)'] = Math.floor((TX_GAS_CAP - fixed) / perUser);
    rows.push(row);
  }
  console.table(rows);
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
