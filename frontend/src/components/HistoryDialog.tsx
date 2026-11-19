import { useState } from 'react';
import { chainById, explorerTx } from '../config/chains';
import { formatAmount, plural, shortAddress } from '../lib/format';
import { type Run, deliveredCount, isFinished, downloadReceipt } from '../lib/runs';
import { Dialog } from './Dialog';

export const HistoryDialog = ({
  open,
  onClose,
  runs,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  runs: Run[];
  onRemove: (id: string) => void;
}) => (
  <Dialog open={open} onClose={onClose} title="History" side>
    <p className="border-b border-line px-5 py-3 text-sm text-ink-soft">Saved in this browser only. Other devices won't see it.</p>
    {runs.length === 0 ? (
      <p className="p-5 text-ink-soft">Your sends will be listed here, with links to every transaction.</p>
    ) : (
      <ul>
        {runs.map((run) => (
          <HistoryItem key={run.id} run={run} onRemove={() => onRemove(run.id)} />
        ))}
      </ul>
    )}
  </Dialog>
);

const HistoryItem = ({ run, onRemove }: { run: Run; onRemove: () => void }) => {
  const chain = chainById(run.chainId);
  const total = run.rows.reduce((t, [, a]) => t + BigInt(a), 0n);
  const finished = isFinished(run);
  const [confirmRemove, setConfirmRemove] = useState(false);

  return (
    <li className="border-b border-line px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold tabular">
          {formatAmount(total, run.asset.decimals)} {run.asset.symbol}
        </p>
        <span className={`text-sm font-semibold ${finished ? 'text-green-text' : 'text-red-text'}`}>
          {finished ? 'Delivered' : `${deliveredCount(run).toLocaleString('en-US')} of ${run.rows.length.toLocaleString('en-US')} paid`}
        </span>
      </div>
      <p className="mt-0.5 text-sm text-ink-soft">
        {plural(run.rows.length, 'wallet')} on {chain?.name ?? `chain ${run.chainId}`},{' '}
        {new Date(run.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
      </p>
      {run.fingerprint && (
        <p className="mt-0.5 text-sm text-ink-soft">
          List fingerprint <span className="font-mono">{run.fingerprint}</span>
        </p>
      )}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-medium text-blue">Transactions</summary>
        <ul className="mt-2 space-y-1">
          {run.batches.map((b, i) => {
            const href = b.sendHash && explorerTx(chain, b.sendHash);
            return (
              <li key={i} className="flex justify-between gap-3">
                <span className="text-ink-soft">
                  Batch {i + 1}, {plural(b.end - b.start, 'wallet')}
                </span>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer" className="text-blue underline underline-offset-2">
                    {b.status === 'delivered' ? 'Payment' : 'Failed attempt'}
                    <span aria-hidden> ↗</span>
                  </a>
                ) : b.sendHash ? (
                  <span className="font-mono text-ink-soft" title={b.sendHash}>
                    {shortAddress(b.sendHash)}
                  </span>
                ) : (
                  <span className="text-muted">Not sent</span>
                )}
              </li>
            );
          })}
        </ul>
      </details>
      <div className="mt-3 flex gap-4 text-sm">
        <button onClick={() => downloadReceipt(run)} className="font-medium text-blue hover:underline">
          Download receipt (CSV)
        </button>
        {confirmRemove ? (
          <span className="flex flex-wrap items-center gap-x-3">
            <span className="text-ink-soft">Remove from this list? Payments aren't affected.</span>
            <button onClick={onRemove} className="font-semibold text-red-text hover:underline">
              Remove
            </button>
            <button onClick={() => setConfirmRemove(false)} className="font-medium text-ink-soft hover:underline">
              Keep
            </button>
          </span>
        ) : (
          <button onClick={() => setConfirmRemove(true)} className="font-medium text-ink-soft hover:text-ink">
            Remove from history
          </button>
        )}
      </div>
    </li>
  );
};
