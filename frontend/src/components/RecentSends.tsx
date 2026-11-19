import { useState } from 'react';
import { explorerTx, networkById } from '../config/chains';
import { formatAmount, plural, shortAddress } from '../lib/format';
import { type Run, deliveredCount, downloadReceipt, isFinished } from '../lib/runs';
import { ChainIcon } from './NetworkField';

const SHOWN = 3;

/// The sends saved in this browser, at the foot of the composer
export const RecentSends = ({
  runs,
  onRemove,
  onReuse,
}: {
  runs: Run[];
  onRemove: (id: string) => void;
  /// Absent while a send is in progress
  onReuse?: (run: Run) => void;
}) => {
  const [showAll, setShowAll] = useState(false);
  if (!runs.length) return null;
  const visible = showAll ? runs : runs.slice(0, SHOWN);

  return (
    <section aria-labelledby="recent-heading" className="border-t border-line px-5 py-6 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="recent-heading" className="text-lg font-semibold">
          Your recent sends
        </h2>
        <p className="text-sm text-ink-soft">Saved only in this browser. Download a receipt for your records.</p>
      </div>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {visible.map((run) => (
          <SendRow key={run.id} run={run} onRemove={() => onRemove(run.id)} onReuse={onReuse && (() => onReuse(run))} />
        ))}
      </ul>
      {runs.length > SHOWN && (
        <button onClick={() => setShowAll((v) => !v)} className="mt-3 text-sm font-semibold text-blue hover:underline">
          {showAll ? 'Show fewer' : `Show all ${runs.length} sends`}
        </button>
      )}
    </section>
  );
};

const SendRow = ({ run, onRemove, onReuse }: { run: Run; onRemove: () => void; onReuse?: () => void }) => {
  const network = networkById(run.chainId);
  const total = run.rows.reduce((t, [, a]) => t + BigInt(a), 0n);
  const finished = isFinished(run);
  const [open, setOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ChainIcon network={network} size={28} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold tabular">
            {formatAmount(total, run.asset.decimals)} {run.asset.symbol}
            <span className="ml-2 font-normal text-ink-soft">to {plural(run.rows.length, 'wallet')}</span>
          </p>
          <p className="text-sm text-ink-soft">
            {network?.chain.name ?? `Chain ${run.chainId}`},{' '}
            {new Date(run.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        </div>
        <span className={`text-sm font-semibold ${finished ? 'text-green-text' : 'text-red-text'}`}>
          {finished
            ? '✓ Delivered'
            : `${deliveredCount(run).toLocaleString('en-US')} of ${run.rows.length.toLocaleString('en-US')} paid`}
        </span>
        <div className="flex gap-3 text-sm">
          <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="font-medium text-blue hover:underline">
            {open ? 'Hide details' : 'Details'}
          </button>
          <button onClick={() => downloadReceipt(run)} className="font-medium text-blue hover:underline">
            Receipt
          </button>
          {onReuse && (
            <button onClick={onReuse} className="font-medium text-blue hover:underline">
              Use this list again
            </button>
          )}
        </div>
      </div>
      {open && (
        <div className="mt-3 ml-11 space-y-2 text-sm">
          {run.fingerprint && (
            <p className="text-ink-soft">
              List fingerprint <span className="font-mono">{run.fingerprint}</span>
            </p>
          )}
          <ul className="space-y-1">
            {run.batches.map((b, i) => {
              const href = b.sendHash && explorerTx(network?.chain, b.sendHash);
              return (
                <li key={i} className="flex flex-wrap justify-between gap-x-3">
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
          {confirmRemove ? (
            <p className="flex flex-wrap items-center gap-x-3">
              <span className="text-ink-soft">Remove from this list? Payments aren't affected.</span>
              <button onClick={onRemove} className="font-semibold text-red-text hover:underline">
                Remove
              </button>
              <button onClick={() => setConfirmRemove(false)} className="font-medium text-ink-soft hover:underline">
                Keep
              </button>
            </p>
          ) : (
            <button onClick={() => setConfirmRemove(true)} className="font-medium text-ink-soft hover:text-ink">
              Remove from this list
            </button>
          )}
        </div>
      )}
    </li>
  );
};
