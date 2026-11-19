import { type ReactNode, useState } from 'react';
import type { Chain } from 'viem';
import { explorerAddress, explorerTx } from '../config/chains';
import { formatAmount, plural, shortAddress } from '../lib/format';
import type { Plan } from '../lib/plan';
import { type Run, type RunBatch, deliveredCount, downloadReceipt, isFinished } from '../lib/runs';
import type { Asset } from '../lib/senders';

export type Action = { label: string; onClick?: () => void; note?: ReactNode };

/// The headline total steps down in size as it grows, so the token symbol never gets cut off
const totalSize = (text: string) =>
  text.length > 18 ? 'text-[1.35rem]' : text.length > 13 ? 'text-[1.6rem]' : 'text-[2rem]';

const Total = ({ amount, symbol }: { amount: string; symbol: string }) => (
  <p className={`label-type mt-1 break-words tabular ${totalSize(`${amount} ${symbol}`)}`}>
    {amount} <span className="text-ink-soft">{symbol}</span>
  </p>
);

const PRIMARY =
  'btn-airmail min-h-14 w-full bg-blue px-5 py-3 text-[1.05rem] font-semibold text-on-blue hover:bg-blue-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft';
const SECONDARY = 'min-h-11 w-full border border-line font-semibold hover:border-ink-soft';

/// Summary before sending: what goes out, what it costs, and the one button that moves on
export const DispatchSummary = ({
  asset,
  recipients,
  total,
  largest,
  balance,
  plan,
  fee,
  nativeSymbol,
  action,
}: {
  asset?: Asset;
  recipients: number;
  total: bigint;
  largest: bigint;
  balance?: bigint;
  plan?: Plan;
  fee?: bigint;
  nativeSymbol: string;
  action: Action;
}) => {
  const batches = plan?.batches.length ?? 0;
  const prompts = asset?.kind === 'erc20' ? batches * 2 : batches;
  const amount = (value: bigint) => (asset ? `${formatAmount(value, asset.decimals)} ${asset.symbol}` : '—');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-ink-soft">Total to send</p>
        <Total amount={asset && recipients ? formatAmount(total, asset.decimals) : '0'} symbol={asset?.symbol ?? ''} />
        <p className="mt-1 text-ink-soft">to {plural(recipients, 'wallet')}</p>
      </div>

      {/* Until wallets are added the facts are all blank, so one line says what will appear */}
      {recipients === 0 ? (
        <p className="border-y border-line py-4 text-sm text-ink-soft">
          Add wallets and this shows your balance, the largest payment, how many wallet pop-ups to expect and the network fee.
        </p>
      ) : (
        <div>
          <dl className="divide-y divide-line border-y border-line">
            <Fact term="Your balance">{balance !== undefined ? amount(balance) : '—'}</Fact>
            <Fact term="Largest payment">{amount(largest)}</Fact>
            <Fact term="Batches">
              {batches
                ? batches === 1
                  ? '1'
                  : `${batches}, up to ${Math.max(...plan!.batches.map((b) => b.end - b.start)).toLocaleString('en-US')} wallets each`
                : '—'}
            </Fact>
            <Fact term="Wallet pop-ups">{prompts || '—'}</Fact>
            <Fact term="Network fee">{fee !== undefined ? `about ${formatAmount(fee, 18, 5)} ${nativeSymbol}` : '—'}</Fact>
          </dl>
          <p className="mt-2 text-xs text-ink-soft">DaoSender charges nothing. The network fee goes to the network, paid in {nativeSymbol}.</p>
        </div>
      )}

      <div>
        <button onClick={action.onClick} disabled={!action.onClick} className={PRIMARY}>
          {action.label}
        </button>
        {action.note && <p className="mt-3 text-sm text-ink-soft">{action.note}</p>}
      </div>
    </div>
  );
};

const Fact = ({ term, children }: { term: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="shrink-0 text-ink-soft">{term}</dt>
    <dd className="min-w-0 truncate text-right font-medium tabular" title={typeof children === 'string' ? children : undefined}>
      {children}
    </dd>
  </div>
);

/// Progress of a send that has started: one row per batch, and a postmark once everything is delivered
export const DispatchProgress = ({
  run,
  chain,
  running,
  onResume,
  onNew,
}: {
  run: Run;
  chain?: Chain;
  running: boolean;
  onResume: () => void;
  onNew: () => void;
}) => {
  const finished = isFinished(run);
  const delivered = deliveredCount(run);
  const current = run.batches.findIndex((b) => b.status !== 'delivered');
  const failed = run.batches.find((b) => b.status === 'failed');
  const interrupted = !running && run.batches.some(isInterrupted);
  const total = run.rows.reduce((t, [, amount]) => t + BigInt(amount), 0n);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-ink-soft">{finished ? 'Sent' : running ? 'Sending' : 'Stopped'}</p>
        <Total amount={formatAmount(total, run.asset.decimals)} symbol={run.asset.symbol} />
        <p className="mt-1 text-ink-soft" aria-live="polite">
          {delivered.toLocaleString('en-US')} of {plural(run.rows.length, 'wallet')} paid on {chain?.name ?? 'this chain'}
        </p>
        {finished && (
          <div
            className="postmark mt-5 ml-2 inline-flex flex-col items-center rounded-full border-[3px] border-green-text px-5 py-2 text-green-text"
            role="img"
            aria-label="Delivered"
          >
            <span className="label-type text-lg">Delivered</span>
            <span className="text-xs font-semibold tabular">
              {new Date(run.finishedAt ?? Date.now()).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        )}
      </div>

      <ol className="border-y border-line">
        {run.batches.map((batch, i) => (
          <BatchRow
            key={i}
            index={i}
            count={run.batches.length}
            batch={batch}
            run={run}
            chain={chain}
            current={running && i === current}
            running={running}
          />
        ))}
      </ol>

      {interrupted && (
        <p className="border-l-2 border-red bg-red-wash px-4 py-3 text-sm text-ink" role="alert">
          This page closed while your wallet had a request open. If your wallet still shows a DaoSender request, reject it
          before continuing. If you already approved it, continuing finds that payment and won't send it again.
        </p>
      )}
      {failed?.error && !running && (
        <p className="border-l-2 border-red bg-red-wash px-4 py-3 text-sm text-ink" role="alert">
          {failed.error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        {finished ? (
          <>
            <button onClick={() => downloadReceipt(run)} className={PRIMARY}>
              Download receipt (CSV)
            </button>
            <p className="text-sm text-ink-soft">One row per wallet with its amount, batch and transaction link.</p>
            <button onClick={onNew} className={`${SECONDARY} mt-2`}>
              Start another send
            </button>
          </>
        ) : running ? (
          <>
            <button disabled className={PRIMARY}>
              Sending batch {current + 1} of {run.batches.length}…
            </button>
            <p className="text-sm text-ink-soft">Keep this tab open, and don't send other transactions from this wallet until it's done.</p>
          </>
        ) : (
          <>
            <button onClick={onResume} className={PRIMARY}>
              {failed ? `Retry batch ${current + 1}` : `Continue with batch ${current + 1}`}
            </button>
            <button onClick={onNew} className={SECONDARY}>
              Stop and edit the unpaid wallets
            </button>
            <p className="text-sm text-ink-soft">Paid wallets are never paid twice: retrying picks up where this stopped.</p>
          </>
        )}
      </div>
    </div>
  );
};

/// A batch whose wallet request outlived the page that made it
const isInterrupted = (batch: RunBatch) => batch.status === 'approving' || batch.status === 'sending';

/// What the user should be doing for a batch right now
const statusOf = (batch: RunBatch, tokenSend: boolean, running: boolean): { label: string; detail?: string; tone: string } => {
  if (!running && isInterrupted(batch)) return { label: 'Interrupted', tone: 'text-red-text' };
  switch (batch.status) {
    case 'waiting':
      return { label: 'Waiting', tone: 'text-muted' };
    case 'approving':
      return batch.approveHash
        ? { label: 'Confirming approval…', tone: 'text-blue' }
        : { label: 'Approve in your wallet', detail: 'Step 1 of 2', tone: 'text-blue' };
    case 'sending':
      return batch.sendHash
        ? { label: 'Delivering…', tone: 'text-blue' }
        : { label: 'Confirm in your wallet', detail: tokenSend ? 'Step 2 of 2' : undefined, tone: 'text-blue' };
    case 'delivered':
      return { label: '✓ Delivered', tone: 'text-green-text' };
    case 'failed':
      return { label: 'Stopped', tone: 'text-red-text' };
  }
};

const BatchRow = ({
  index,
  count,
  batch,
  run,
  chain,
  current,
  running,
}: {
  index: number;
  count: number;
  batch: RunBatch;
  run: Run;
  chain?: Chain;
  current: boolean;
  running: boolean;
}) => {
  const status = statusOf(batch, run.asset.kind === 'erc20', running);
  const links = [
    batch.approveHash && { label: 'Approval', hash: batch.approveHash, href: explorerTx(chain, batch.approveHash) },
    batch.sendHash && { label: 'Payment', hash: batch.sendHash, href: explorerTx(chain, batch.sendHash) },
  ].filter(Boolean) as { label: string; hash: string; href?: string }[];

  return (
    <li className={`border-b border-line py-3 last:border-b-0 ${current ? '-mx-3 bg-blue-wash px-3' : ''}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">{count > 1 ? `Batch ${index + 1}` : 'All wallets'}</p>
        <p className="text-right">
          <span className={`text-sm font-semibold ${status.tone}`}>{status.label}</span>
          {status.detail && <span className="ml-2 text-xs text-ink-soft">{status.detail}</span>}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-sm text-ink-soft tabular">
          {plural(batch.end - batch.start, 'wallet')}, {formatAmount(BigInt(batch.total), run.asset.decimals)} {run.asset.symbol}
        </p>
        {(links.length > 0 || batch.contract) && (
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
            {links.map((l) =>
              l.href ? (
                <ExternalLink key={l.label} href={l.href}>
                  {l.label}
                </ExternalLink>
              ) : (
                <CopyHash key={l.label} label={l.label} hash={l.hash} />
              ),
            )}
            {batch.contract && explorerAddress(chain, batch.contract) && (
              <ExternalLink href={explorerAddress(chain, batch.contract)}>
                <span className="font-mono text-[0.8rem]">{shortAddress(batch.contract)}</span>
              </ExternalLink>
            )}
          </p>
        )}
      </div>
    </li>
  );
};

/// Where a chain has no block explorer, the hash itself is the proof: show it and copy it on click
const CopyHash = ({ label, hash }: { label: string; hash: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        void navigator.clipboard?.writeText(hash).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      title={hash}
      className="whitespace-nowrap text-ink-soft hover:text-ink"
    >
      {label} <span className="font-mono text-[0.8rem]">{shortAddress(hash)}</span>
      <span className="ml-1 text-xs text-blue">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
};

const ExternalLink = ({ href, children }: { href?: string; children: ReactNode }) =>
  href ? (
    <a href={href} target="_blank" rel="noreferrer" className="text-blue underline underline-offset-2 hover:text-blue-strong">
      {children}
      <span aria-hidden> ↗</span>
      <span className="sr-only"> (opens block explorer)</span>
    </a>
  ) : (
    <span className="text-ink-soft">{children}</span>
  );
