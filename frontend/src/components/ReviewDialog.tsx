import type { ReactNode } from 'react';
import type { Chain } from 'viem';
import { explorerAddress } from '../config/chains';
import { formatAmount, plural } from '../lib/format';
import type { Plan } from '../lib/plan';
import type { Asset } from '../lib/senders';
import { Dialog } from './Dialog';

/// Last look before the wallet opens: exactly what will be signed, and what the wallet will show
export const ReviewDialog = ({
  open,
  onClose,
  onConfirm,
  chain,
  asset,
  recipients,
  total,
  largest,
  plan,
  fee,
  listFingerprint,
  chainIdLabel,
  practice,
  payments,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  chain: Chain;
  asset: Asset;
  recipients: number;
  total: bigint;
  largest: bigint;
  plan: Plan;
  fee?: bigint;
  listFingerprint: string;
  /// The chain ID to show, when it differs from the one used (documentation builds)
  chainIdLabel?: number;
  practice: boolean;
  payments: { address: string; amount: bigint }[];
}) => {
  const batches = plan.batches.length;
  const token = asset.kind === 'erc20';
  const tokenLink = token ? explorerAddress(chain, asset.address) : undefined;

  return (
    <Dialog open={open} onClose={onClose} title="Review before sending">
      <div className="space-y-5 p-5">
        <p className="label-type text-[1.6rem] break-words tabular">
          {formatAmount(total, asset.decimals)} {asset.symbol}
        </p>
        <dl className="divide-y divide-line border-y border-line text-sm">
          <Row term="To">{plural(recipients, 'wallet')}</Row>
          <Row term="On">
            {chain.name}, {practice ? 'a practice network' : 'mainnet'}
            <span className="block text-xs font-normal text-ink-soft">Chain {chainIdLabel ?? chain.id}</span>
          </Row>
          <Row term={token ? 'Token' : 'Coin'}>
            {token ? (
              <span>
                {asset.name} ({asset.symbol}),{' '}
                {tokenLink ? (
                  <a href={tokenLink} target="_blank" rel="noreferrer" className="font-mono text-blue underline underline-offset-2">
                    {asset.address.slice(0, 8)}…{asset.address.slice(-6)}
                  </a>
                ) : (
                  <span className="font-mono">{asset.address}</span>
                )}
              </span>
            ) : (
              `${asset.symbol}, the native coin`
            )}
          </Row>
          <Row term="Largest payment">
            {formatAmount(largest, asset.decimals)} {asset.symbol}
          </Row>
          <Row term="Wallet pop-ups">
            {token
              ? batches === 1
                ? '2: approve, then send'
                : `${batches * 2}: approve, then send, for each of ${batches} batches`
              : batches === 1
                ? '1'
                : `${batches}, one per batch`}
          </Row>
          {fee !== undefined && (
            <Row term="Network fee">
              about {formatAmount(fee, 18, 5)} {chain.nativeCurrency.symbol}
              <span className="block text-xs font-normal text-ink-soft">Your wallet sets the final price, and may charge more.</span>
            </Row>
          )}
          <Row term="List fingerprint">
            <span className="font-mono">{listFingerprint}</span>
            <span className="block text-xs font-normal text-ink-soft">
              Share it, for example in a proposal, so others can confirm they reviewed this exact list.
            </span>
          </Row>
        </dl>

        <details className="group border border-line">
          <summary className="cursor-pointer list-none px-3 py-2 text-sm font-semibold text-blue">
            <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>
            View all {payments.length.toLocaleString('en-US')} payments
          </summary>
          <ol className="max-h-60 overflow-y-auto border-t border-line text-sm">
            {payments.map((p, i) => (
              <li key={i} className="flex justify-between gap-3 px-3 py-1.5 odd:bg-field">
                <span className="font-mono text-[0.8rem] break-all">{p.address}</span>
                <span className="shrink-0 font-medium tabular">
                  {formatAmount(p.amount, asset.decimals, asset.decimals)} {asset.symbol}
                </span>
              </li>
            ))}
          </ol>
        </details>

        <ul className="space-y-2.5 text-sm text-ink-soft">
          <li>
            <strong className="font-semibold text-ink">Payments can't be reversed.</strong> Check the list, the chain and the
            token before you continue.
          </li>
          {token && (
            <li>
              <strong className="font-semibold text-ink">Your wallet will first ask permission</strong> to use exactly each batch's
              total, then ask you to send it. That's expected. Some wallets warn that the permission goes to a new address: it's
              the one-time contract your next transaction creates, and only it can use the permission.
            </li>
          )}
          <li>Keep this tab open, and don't send other transactions from this wallet until every batch is delivered.</li>
        </ul>

        <div className="flex flex-col gap-2">
          <button
            onClick={onConfirm}
            className="min-h-14 w-full bg-blue px-5 text-[1.05rem] font-semibold text-on-blue hover:bg-blue-strong"
            autoFocus
          >
            Confirm and open wallet
          </button>
          <button onClick={onClose} className="min-h-11 w-full border border-line font-semibold hover:border-ink-soft">
            Go back and edit
          </button>
        </div>
      </div>
    </Dialog>
  );
};

const Row = ({ term, children }: { term: string; children: ReactNode }) => (
  <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2">
    <dt className="text-ink-soft">{term}</dt>
    <dd className="min-w-0 font-medium break-words tabular">{children}</dd>
  </div>
);
