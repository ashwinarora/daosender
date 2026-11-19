import { useChainId } from 'wagmi';
import { chainById } from '../config/chains';
import type { AssetChoice, AssetState } from '../hooks/useAsset';
import { formatAmount } from '../lib/format';

export const AssetField = ({
  choice,
  onChange,
  state,
}: {
  choice: AssetChoice;
  onChange: (choice: AssetChoice) => void;
  state: AssetState;
}) => {
  const chain = chainById(useChainId());
  const nativeSymbol = chain?.nativeCurrency.symbol ?? 'ETH';
  const tokenAddress = choice.mode === 'token' ? choice.address : '';

  const option = (active: boolean) =>
    `flex-1 border-2 px-4 py-2.5 text-left font-semibold ${
      active ? 'border-blue bg-blue-wash text-ink' : 'border-transparent text-ink hover:bg-blue-wash/50'
    }`;

  return (
    <section aria-labelledby="asset-heading">
      <SectionHeading id="asset-heading" step={2}>
        What are you sending?
      </SectionHeading>

      <div role="radiogroup" aria-label="Asset type" className="mt-4 flex max-w-md border border-line bg-field p-1">
        <button role="radio" aria-checked={choice.mode === 'native'} className={option(choice.mode === 'native')} onClick={() => onChange({ mode: 'native' })}>
          {nativeSymbol}
          <span className="block text-sm font-normal text-ink-soft">{chain?.name ?? 'Native'} coin</span>
        </button>
        <button
          role="radio"
          aria-checked={choice.mode === 'token'}
          className={option(choice.mode === 'token')}
          onClick={() => onChange({ mode: 'token', address: tokenAddress })}
        >
          A token
          <span className="block text-sm font-normal text-ink-soft">Your project's token, or any ERC-20</span>
        </button>
      </div>

      {choice.mode === 'token' && (
        <div className="mt-4 max-w-xl">
          <label htmlFor="token-address" className="mb-1.5 block font-medium">
            Token contract address
          </label>
          <input
            id="token-address"
            value={choice.address}
            onChange={(e) => onChange({ mode: 'token', address: e.target.value.trim() })}
            placeholder="0x…"
            spellCheck={false}
            autoComplete="off"
            aria-describedby="token-status"
            className="h-11 w-full border border-line bg-field px-3 font-mono text-sm outline-none focus:border-blue"
          />
          <p id="token-status" className="mt-2 min-h-6 text-sm" aria-live="polite">
            <TokenStatus state={state} chainName={chain?.name} />
          </p>
        </div>
      )}

      {choice.mode === 'native' && state.status === 'ready' && state.balance !== undefined && (
        <p className="mt-3 text-sm text-ink-soft">
          You have <span className="tabular font-medium text-ink">{formatAmount(state.balance, state.asset.decimals)} {state.asset.symbol}</span>
        </p>
      )}
    </section>
  );
};

const TokenStatus = ({ state, chainName }: { state: AssetState; chainName?: string }) => {
  switch (state.status) {
    case 'empty':
      return (
        <span className="text-ink-soft">
          Paste the token's address. You'll find it in your wallet's token details, or on the token's block explorer page.
        </span>
      );
    case 'invalid':
      return <span className="text-red-text">That isn't a contract address. It should start with 0x followed by 40 characters.</span>;
    case 'loading':
      return <span className="text-ink-soft">Looking up the token…</span>;
    case 'missing':
      return <span className="text-red-text">No ERC-20 token at this address on {chainName ?? 'this chain'}. Check the address and the chain.</span>;
    case 'ready':
      return (
        <span className="text-ink-soft">
          <span className="font-semibold text-ink">{state.asset.symbol}</span>
          {state.asset.kind === 'erc20' && state.asset.name !== state.asset.symbol && ` (${state.asset.name})`}.
          {state.balance !== undefined && (
            <>
              {' '}You have <span className="tabular font-medium break-all text-ink">{formatAmount(state.balance, state.asset.decimals)}</span>.
            </>
          )}
        </span>
      );
  }
};

export const SectionHeading = ({ id, step, children }: { id: string; step: number; children: string }) => (
  <h2 id={id} className="flex items-center gap-3 text-xl font-semibold">
    <span className="stamp-badge !size-9 !text-base" aria-hidden>
      {step}
    </span>
    {children}
  </h2>
);
