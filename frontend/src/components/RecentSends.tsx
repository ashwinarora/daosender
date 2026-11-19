import { useState } from 'react';
import { explorerTx, networkById } from '../config/chains';
import { formatCompact, plural, shortAddress } from '../lib/format';
import { type Run, deliveredCount, downloadHistory, downloadReceipt, isFinished } from '../lib/runs';
import { ChainIcon } from './NetworkField';

const SHOWN = 3;

/// The sends saved in this browser, at the foot of the composer. Always shown, so a first visit
/// learns that sends are kept here, privately, and can be downloaded or deleted.
export const RecentSends = ({
  runs,
  onRemove,
  onRemoveAll,
  onReuse,
  busy,
}: {
  runs: Run[];
  onRemove: (id: string) => void;
  onRemoveAll: () => void;
  /// Absent while a send is in progress
  onReuse?: (run: Run) => void;
  /// A send is running, so its record must not be deleted from under it
  busy?: boolean;
}) => {
  const [showAll, setShowAll] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const visible = showAll ? runs : runs.slice(0, SHOWN);

  return (
    <section aria-labelledby="recent-heading" className="border-t border-line px-5 py-6 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id="recent-heading" className="text-lg font-semibold">
          Your recent sends{runs.length > 0 && <span className="ml-2 font-normal text-ink-soft tabular">{runs.length}</span>}
        </h2>
        {runs.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="text-ink-soft">Download</span>
            <button onClick={() => downloadHistory(runs, 'csv')} className="-ml-2 font-medium text-blue hover:underline">
              CSV
            </button>
            <button onClick={() => downloadHistory(runs, 'json')} className="-ml-2 font-medium text-blue hover:underline">
              JSON
            </button>
            {confirmDelete ? (
              <span className="flex flex-wrap items-center gap-x-3">
                <span className="text-ink-soft">
                  Delete all {runs.length} from this browser? This doesn't undo any payment.
                </span>
                <button
                  onClick={() => {
                    onRemoveAll();
                    setConfirmDelete(false);
                  }}
                  className="font-semibold text-red-text hover:underline"
                >
                  Delete
                </button>
                <button onClick={() => setConfirmDelete(false)} className="font-medium text-ink-soft hover:underline">
                  Keep
                </button>
              </span>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
                className="font-medium text-red-text hover:underline disabled:opacity-50 disabled:hover:no-underline"
              >
                Delete history
              </button>
            )}
          </div>
        )}
      </div>

      {runs.length === 0 ? (
        <p className="mt-3 border-y border-dashed border-line py-6 text-center text-ink-soft">
          Nothing sent yet. Each send is saved here with its receipt, so you can check it or send the same list again later.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {visible.map((run) => (
            <SendRow key={run.id} run={run} onRemove={() => onRemove(run.id)} onReuse={onReuse && (() => onReuse(run))} />
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {runs.length > SHOWN ? (
          <button onClick={() => setShowAll((v) => !v)} className="text-sm font-semibold text-blue hover:underline">
            {showAll ? 'Show fewer' : `Show all ${runs.length} sends`}
          </button>
        ) : (
          <span />
        )}
        <p className="flex items-center gap-1.5 text-xs text-ink-soft">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0">
            <rect x="2" y="5.5" width="8" height="5.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
          Kept only in this browser, never on a server. Clearing your browser data deletes it, so download a copy after each send.
        </p>
      </div>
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
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2 sm:items-center">
        <ChainIcon network={network} size={28} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words tabular">
            {formatCompact(total, run.asset.decimals)} {run.asset.symbol}
            <span className="ml-2 font-normal text-ink-soft">to {plural(run.rows.length, 'wallet')}</span>
          </p>
          <p className="text-sm text-ink-soft">
            {network?.chain.name ?? `Chain ${run.chainId}`},{' '}
            {new Date(run.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
          {run.fingerprint && (
            <p className="text-xs text-ink-soft">
              List fingerprint <span className="font-mono">{run.fingerprint}</span>
            </p>
          )}
        </div>
        {/* On phones the status and actions drop beneath the details instead of squeezing beside them */}
        <div className="flex basis-full flex-wrap items-center gap-x-4 gap-y-1 pl-11 sm:basis-auto sm:pl-0">
          <span className={`text-sm font-semibold ${finished ? 'text-green-text' : 'text-red-text'}`}>
            {finished
              ? `✓ Delivered${run.batches.length > 1 ? `, all ${run.batches.length} batches` : ''}`
              : `${deliveredCount(run).toLocaleString('en-US')} of ${run.rows.length.toLocaleString('en-US')} paid`}
          </span>
          <div className="flex gap-3 text-sm">
            <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="font-medium text-blue hover:underline">
              {open ? 'Hide transactions' : 'Transactions'}
            </button>
            <button onClick={() => downloadReceipt(run)} className="font-medium text-blue hover:underline">
              Receipt
            </button>
            {onReuse && (
              <button onClick={onReuse} className="font-medium text-blue hover:underline">
                Use again
              </button>
            )}
          </div>
        </div>
      </div>
      {open && (
        <div className="mt-3 ml-11 space-y-2 text-sm">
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
