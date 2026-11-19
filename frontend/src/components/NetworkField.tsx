import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAccount, useChainId, useSwitchChain } from 'wagmi';
import { type Network, NETWORKS, networkById } from '../config/chains';
import { SectionHeading } from './AssetField';
import { Dialog } from './Dialog';

const TESTNETS_KEY = 'daosender.show-testnets';

/// Brand icons ship as trusted SVG strings from @web3icons/core
export const ChainIcon = ({ network, size = 24 }: { network?: Network; size?: number }) =>
  network ? (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full bg-white ring-1 ring-line [&>svg]:size-full"
      style={{ width: size, height: size, padding: Math.round(size * 0.14) }}
      dangerouslySetInnerHTML={{ __html: network.icon }}
    />
  ) : (
    <span aria-hidden className="inline-block shrink-0 rounded-full bg-line" style={{ width: size, height: size }} />
  );

export const NetworkField = ({ locked, onRpcSettings }: { locked?: boolean; onRpcSettings: () => void }) => {
  const chainId = useChainId();
  const network = networkById(chainId);
  const { chain: walletChain, isConnected } = useAccount();
  const { switchChain, isPending, error, variables, reset } = useSwitchChain();
  const [open, setOpen] = useState(false);
  const target = networkById(variables?.chainId);

  return (
    <section aria-labelledby="network-heading">
      <SectionHeading id="network-heading" step={1}>
        Which network?
      </SectionHeading>
      <button
        onClick={() => setOpen(true)}
        disabled={locked}
        className="group mt-4 flex w-full max-w-md items-center gap-3 border border-line bg-field px-4 py-3 text-left hover:border-ink-soft disabled:hover:border-line"
        aria-haspopup="dialog"
      >
        <ChainIcon network={network} size={32} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-semibold">
            {network?.chain.name ?? 'Choose a network'}
            {network?.testnet && <TestnetTag />}
          </span>
          <span className="block text-sm text-ink-soft">Paid in {network?.chain.nativeCurrency.symbol ?? '—'}</span>
        </span>
        {!locked && <span className="text-sm font-semibold text-blue group-hover:underline">Change</span>}
      </button>
      <p className="mt-2 min-h-5 text-sm" aria-live="polite">
        {isPending ? (
          <span className="text-blue">Confirm the switch to {target?.chain.name ?? 'the new network'} in your wallet…</span>
        ) : error ? (
          <span className="text-red-text">
            Your wallet didn't switch to {target?.chain.name ?? 'that network'}, so DaoSender is still on {network?.chain.name}.
          </span>
        ) : isConnected && walletChain && walletChain.id !== chainId ? (
          <span className="text-ink-soft">Your wallet is on {walletChain.name}. It will ask to switch before sending.</span>
        ) : null}
      </p>
      <NetworkDialog
        open={open}
        onClose={() => setOpen(false)}
        onChoose={(id) => {
          reset();
          if (id !== chainId) switchChain({ chainId: id });
          setOpen(false);
        }}
        onRpcSettings={onRpcSettings}
      />
    </section>
  );
};

const TestnetTag = () => (
  <span className="border border-line px-1.5 text-[0.7rem] font-semibold tracking-wide text-ink-soft">Testnet</span>
);

const NetworkDialog = ({
  open,
  onClose,
  onChoose,
  onRpcSettings,
}: {
  open: boolean;
  onClose: () => void;
  onChoose: (chainId: number) => void;
  onRpcSettings: () => void;
}) => {
  const chainId = useChainId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [showTestnets, setShowTestnets] = useState(() => {
    try {
      return localStorage.getItem(TESTNETS_KEY) === '1' || !!networkById(chainId)?.testnet;
    } catch {
      return !!networkById(chainId)?.testnet;
    }
  });
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NETWORKS.filter((n) => showTestnets || !n.testnet || n.chain.id === chainId).filter(
      (n) =>
        !q ||
        n.chain.name.toLowerCase().includes(q) ||
        n.chain.nativeCurrency.symbol.toLowerCase().includes(q) ||
        String(n.chain.id) === q,
    );
  }, [query, showTestnets, chainId]);

  useEffect(() => setActive(0), [query, showTestnets]);
  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => input.current?.focus(), 0);
    }
  }, [open]);

  const choose = (network: Network) => onChoose(network.chain.id);

  const toggleTestnets = (value: boolean) => {
    setShowTestnets(value);
    try {
      localStorage.setItem(TESTNETS_KEY, value ? '1' : '0');
    } catch {
      // Only a convenience; the toggle still works for this visit
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Choose a network">
      <div className="flex max-h-[min(70dvh,640px)] flex-col">
        <div className="space-y-3 border-b border-line p-4">
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && results[active]) {
                e.preventDefault();
                choose(results[active]);
              }
            }}
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${results[active].chain.id}` : undefined}
            aria-label="Search networks"
            placeholder="Search by name, coin or chain ID"
            className="h-11 w-full border border-line bg-field px-3 outline-none focus:border-blue"
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={showTestnets}
              onChange={(e) => toggleTestnets(e.target.checked)}
              className="size-4 accent-[var(--blue)]"
            />
            Show testnets
          </label>
        </div>
        <ul id={listId} role="listbox" aria-label="Networks" className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.map((n, i) => (
            <li
              key={n.chain.id}
              id={`${listId}-${n.chain.id}`}
              role="option"
              aria-selected={n.chain.id === chainId}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(n)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 ${i === active ? 'bg-blue-wash' : ''}`}
            >
              <ChainIcon network={n} size={28} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-medium">
                  {n.chain.name}
                  {n.testnet && <TestnetTag />}
                </span>
                <span className="block text-xs text-ink-soft tabular">
                  {n.chain.nativeCurrency.symbol}, chain {n.displayId ?? n.chain.id}
                </span>
              </span>
              {n.chain.id === chainId && <span className="text-sm font-semibold text-blue">Selected</span>}
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-ink-soft">
              No network matches “{query}”.{!showTestnets && ' Testnets are hidden; tick Show testnets to search them too.'}
            </li>
          )}
        </ul>
        <div className="border-t border-line px-4 py-3 text-sm">
          <button
            onClick={() => {
              onClose();
              onRpcSettings();
            }}
            className="font-medium text-blue hover:underline"
          >
            Network not loading? Use your own RPC
          </button>
        </div>
      </div>
    </Dialog>
  );
};
