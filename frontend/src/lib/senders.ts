import { type Address, type Hex, encodeDeployData, size } from 'viem';
import * as senders from '../generated/senders';

export type SenderName = keyof typeof senders;
export type Asset =
  | { kind: 'native'; symbol: string; decimals: number }
  | { kind: 'erc20'; address: Address; symbol: string; name: string; decimals: number };

type Recipient = { address: Address; amount: bigint };

export const isSameValue = (rows: Recipient[]) => rows.every((r) => r.amount === rows[0]?.amount);

/// Senders able to deliver this batch, most likely cheapest first. Same-value senders are always
/// cheaper when they apply; indirect ERC20 senders are usually cheaper but fail for fee-on-transfer tokens.
export const candidatesFor = (asset: Asset, sameValue: boolean): SenderName[] => {
  if (asset.kind === 'native') return [sameValue ? 'NativeSenderSameValue' : 'NativeSender'];
  return sameValue
    ? ['ERC20IndirectSenderSameValue', 'ERC20DirectSenderSameValue']
    : ['ERC20IndirectSender', 'ERC20DirectSender'];
};

/// The full creation transaction data (bytecode + constructor args) for a sender
export const deployData = (name: SenderName, asset: Asset, rows: Recipient[]): Hex => {
  const users = rows.map((r) => r.address);
  const amounts = rows.map((r) => r.amount);
  const total = amounts.reduce((a, b) => a + b, 0n);
  const token = asset.kind === 'erc20' ? asset.address : undefined;
  const { abi, bytecode } = senders[name];
  switch (name) {
    case 'NativeSender':
      return encodeDeployData({ abi: senders.NativeSender.abi, bytecode, args: [users, amounts] });
    case 'NativeSenderSameValue':
      return encodeDeployData({ abi: senders.NativeSenderSameValue.abi, bytecode, args: [users, amounts[0]!] });
    case 'ERC20DirectSender':
      return encodeDeployData({ abi: senders.ERC20DirectSender.abi, bytecode, args: [token!, users, amounts] });
    case 'ERC20IndirectSender':
      return encodeDeployData({ abi: senders.ERC20IndirectSender.abi, bytecode, args: [token!, total, users, amounts] });
    default:
      return encodeDeployData({ abi, bytecode, args: [token!, users, amounts[0]!] } as Parameters<
        typeof encodeDeployData
      >[0]);
  }
};

/// EIP-3860: creation transactions may carry at most 49152 bytes of initcode
export const INITCODE_LIMIT = 49_152;

const DUMMY: Recipient = { address: '0x000000000000000000000000000000000000dEaD', amount: 1n };
const DUMMY_TOKEN: Asset = { kind: 'erc20', address: DUMMY.address, symbol: '', name: '', decimals: 18 };

/// Most users one deployment of this sender can carry under the initcode limit
export const initcodeCapacity = (name: SenderName): number => {
  const asset: Asset = name.startsWith('Native') ? { kind: 'native', symbol: '', decimals: 18 } : DUMMY_TOKEN;
  const one = size(deployData(name, asset, [DUMMY]));
  const two = size(deployData(name, asset, [DUMMY, DUMMY]));
  const perUser = two - one;
  return Math.floor((INITCODE_LIMIT - (one - perUser)) / perUser);
};
