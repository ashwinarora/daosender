import type { Address, Hash } from 'viem';
import { chainById, explorerTx } from '../config/chains';
import { formatExact } from './format';
import type { Asset, SenderName } from './senders';

export type BatchStatus = 'waiting' | 'approving' | 'sending' | 'delivered' | 'failed';

export type RunBatch = {
  start: number;
  end: number;
  total: string;
  status: BatchStatus;
  approveHash?: Hash;
  sendHash?: Hash;
  contract?: Address;
  sender?: SenderName;
  error?: string;
  /// Addresses the deployment could land on and the block it was requested at, recorded before
  /// the wallet opens. If the page closes mid-request, the user may still sign it afterwards;
  /// the sender's event at one of these addresses proves the batch was delivered.
  watch?: Address[];
  watchFromBlock?: string;
};

/// One airdrop, saved in this browser so it can be resumed and reviewed later.
/// Amounts are stored as decimal strings because JSON has no bigint.
export type Run = {
  id: string;
  chainId: number;
  from: Address;
  asset: Asset;
  rows: [Address, string][];
  batches: RunBatch[];
  createdAt: number;
  finishedAt?: number;
  /// Hash of the exact list, shown before signing so co-signers can match it
  fingerprint?: string;
  /// Hidden from the composer once the user starts a new airdrop; still listed in history
  dismissed?: boolean;
};

const KEY = 'daosender.runs.v1';
const MAX_RUNS = 25;

export const loadRuns = (): Run[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/// Saves runs newest first. If storage is full, drops the oldest finished runs until it fits.
export const saveRuns = (runs: Run[]) => {
  let kept = runs.slice(0, MAX_RUNS);
  for (;;) {
    try {
      localStorage.setItem(KEY, JSON.stringify(kept));
      return;
    } catch {
      const oldestFinished = kept.findLastIndex((r) => r.finishedAt);
      if (oldestFinished === -1) return;
      kept = kept.filter((_, i) => i !== oldestFinished);
    }
  }
};

export const isFinished = (run: Run) => run.batches.every((b) => b.status === 'delivered');

export const deliveredCount = (run: Run) =>
  run.batches.filter((b) => b.status === 'delivered').reduce((n, b) => n + (b.end - b.start), 0);

/// CSV of every recipient with the batch and transaction that paid them
export const receiptCsv = (run: Run) => {
  const chain = chainById(run.chainId);
  const token = run.asset.kind === 'erc20' ? run.asset.address : 'native';
  const lines = ['batch,address,amount,token,status,transaction,explorer'];
  run.batches.forEach((batch, i) => {
    const paid = batch.status === 'delivered';
    const hash = paid ? (batch.sendHash ?? '') : '';
    const link = hash ? (explorerTx(chain, hash) ?? '') : '';
    for (const [address, amount] of run.rows.slice(batch.start, batch.end)) {
      const status = paid ? 'paid' : 'unpaid';
      lines.push([i + 1, address, formatExact(BigInt(amount), run.asset.decimals), token, status, hash, link].join(','));
    }
  });
  return lines.join('\n');
};

/// Every payment of every saved send, one row each, for audits and spreadsheets
export const historyCsv = (runs: Run[]) => {
  const lines = ['sent_at,network,chain_id,token,token_address,list_fingerprint,batch,address,amount,status,transaction,explorer'];
  for (const run of runs) {
    const chain = chainById(run.chainId);
    const tokenAddress = run.asset.kind === 'erc20' ? run.asset.address : 'native';
    run.batches.forEach((batch, i) => {
      const paid = batch.status === 'delivered';
      const hash = paid ? (batch.sendHash ?? '') : '';
      const link = hash ? (explorerTx(chain, hash) ?? '') : '';
      for (const [address, amount] of run.rows.slice(batch.start, batch.end)) {
        lines.push(
          [
            new Date(run.createdAt).toISOString(),
            `"${chain?.name ?? ''}"`,
            run.chainId,
            run.asset.symbol,
            tokenAddress,
            run.fingerprint ?? '',
            i + 1,
            address,
            formatExact(BigInt(amount), run.asset.decimals),
            paid ? 'paid' : 'unpaid',
            hash,
            link,
          ].join(','),
        );
      }
    });
  }
  return lines.join('\n');
};

const save = (content: string, type: string, name: string) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
};

const today = () => new Date().toISOString().slice(0, 10);

/// Everything this browser keeps about past sends: CSV for people, JSON for tools
export const downloadHistory = (runs: Run[], format: 'csv' | 'json') =>
  format === 'csv'
    ? save(historyCsv(runs), 'text/csv', `daosender-history-${today()}.csv`)
    : save(JSON.stringify(runs, null, 2), 'application/json', `daosender-history-${today()}.json`);

export const downloadReceipt = (run: Run) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([receiptCsv(run)], { type: 'text/csv' }));
  link.download = `daosender-${run.asset.symbol}-${new Date(run.createdAt).toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

/// The wallets not yet paid, in the editor's format
export const unpaidList = (run: Run) =>
  run.batches
    .filter((b) => b.status !== 'delivered')
    .flatMap((b) => run.rows.slice(b.start, b.end))
    .map(([address, amount]) => `${address}, ${formatExact(BigInt(amount), run.asset.decimals)}`)
    .join('\n');
