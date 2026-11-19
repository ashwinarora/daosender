import type { Row } from './recipients';
import { type Asset, candidatesFor, initcodeCapacity, isSameValue } from './senders';

/// EIP-7825: Ethereum mainnet rejects transactions above 2^24 gas since Osaka.
/// Other chains may allow more, but staying under it keeps one plan valid everywhere.
export const TX_GAS_CAP = 16_777_216n;

/// Gas a deployment costs before any user: 53k creation base plus bytecode calldata and setup
export const BASE_GAS = 120_000n;

/// An ERC20 approval to a fresh spender
export const APPROVE_GAS = 50_000n;

/// Native coin to a never-used address: 25k new account + 9k value transfer + loop overhead
export const NATIVE_GAS_PER_USER = 38_000n;

export type Batch = { start: number; end: number; total: bigint; sameValue: boolean };
export type Plan = { batches: Batch[]; perUserGas: bigint; gasBudget: bigint; estimatedGas: bigint };

/// Gas one deployment may use: the per-transaction cap, or most of a block where blocks are
/// smaller than that (HyperEVM's fast blocks hold 3M gas), leaving room for other transactions
export const gasBudgetFor = (blockGasLimit: bigint): bigint => {
  const mostOfBlock = (blockGasLimit * 8n) / 10n;
  const capWithMargin = (TX_GAS_CAP * 9n) / 10n;
  return mostOfBlock < capWithMargin ? mostOfBlock : capWithMargin;
};

/// Splits recipients into the fewest evenly sized batches that fit both the gas budget and the initcode limit
export const planBatches = (rows: Row[], asset: Asset, perUserGas: bigint, gasBudget: bigint): Plan => {
  if (!rows.length) return { batches: [], perUserGas, gasBudget, estimatedGas: 0n };

  const sameValue = isSameValue(rows);
  const byInitcode = Math.min(...candidatesFor(asset, sameValue).map(initcodeCapacity));
  const byGas = Number((gasBudget - BASE_GAS) / perUserGas);
  const capacity = Math.max(1, Math.min(byInitcode, byGas));

  // Batch sizes differ by at most one user
  const count = Math.ceil(rows.length / capacity);
  const base = Math.floor(rows.length / count);
  const larger = rows.length % count;
  const batches: Batch[] = [];
  for (let i = 0, start = 0; i < count; i++) {
    const slice = rows.slice(start, start + base + (i < larger ? 1 : 0));
    batches.push({
      start,
      end: start + slice.length,
      total: slice.reduce((t, r) => t + r.amount, 0n),
      sameValue: isSameValue(slice),
    });
    start += slice.length;
  }
  const perBatch = asset.kind === 'erc20' ? BASE_GAS + APPROVE_GAS : BASE_GAS;
  const estimatedGas = BigInt(batches.length) * perBatch + BigInt(rows.length) * perUserGas;
  return { batches, perUserGas, gasBudget, estimatedGas };
};
