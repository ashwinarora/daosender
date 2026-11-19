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

const RECENT_KEY = 'daosender.recent-networks';
const POPULAR = [1, 8453, 42161, 56, 137, 10, 43114];

const loadRecent = (): number[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'number') : [];
  } catch {
    return [];
  }
};

const rememberNetwork = (id: number) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...loadRecent().filter((r) => r !== id)].slice(0, 4)));
  } catch {
    // Recents are a convenience; the switch itself still happens
  }
};

/// Up to five one-click shortcuts: networks used recently, then popular ones
const quickNetworks = (current: number) =>
  [...new Set([...loadRecent(), ...POPULAR])]
    .filter((id) => id !== current)
    .map(networkById)
    .filter((n): n is Network => !!n)
    .slice(0, 5);

export const NetworkField = ({ locked, onRpcSettings }: { locked?: boolean; onRpcSettings: () => void }) => {
  const chainId = useChainId();
  const network = networkById(chainId);
  const { chain: walletChain, isConnected } = useAccount();
  const { switchChain, isPending, error, variables, reset } = useSwitchChain();
  const [open, setOpen] = useState(false);
  const target = networkById(variables?.chainId);
  const quick = useMemo(() => quickNetworks(chainId), [chainId]);

  const choose = (id: number) => {
    reset();
    rememberNetwork(id);
    if (id !== chainId) switchChain({ chainId: id });
    setOpen(false);
  };

  const status = isPending ? (
    <span className="text-blue">Confirm the switch to {target?.chain.name ?? 'the new network'} in your wallet…</span>
  ) : error ? (
    <span className="text-red-text">
      Your wallet didn't switch to {target?.chain.name ?? 'that network'}, so DaoSender is still on {network?.chain.name}.
    </span>
  ) : isConnected && walletChain && walletChain.id !== chainId ? (
    <span className="text-ink-soft">Your wallet is on {walletChain.name}. It will ask to switch before sending.</span>
  ) : null;

  return (
    <section aria-labelledby="network-heading">
      <SectionHeading id="network-heading" step={1}>
        Which network?
      </SectionHeading>
      <p className="mt-1.5 text-ink-soft">The network your coins or token are on. Your wallet shows it next to your balance.</p>
      <button
        onClick={() => setOpen(true)}
        disabled={locked}
        className="group mt-4 flex w-full max-w-md items-center gap-3 border border-line bg-field px-4 py-3 text-left hover:border-ink-soft disabled:hover:border-line"
        aria-haspopup="dialog"
      >
        <ChainIcon network={network} size={34} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-semibold">
            {network?.chain.name ?? 'Choose a network'}
            {network?.testnet && <TestnetTag />}
          </span>
          <span className="block text-sm text-ink-soft tabular">
            {network?.testnet ? 'Practice network' : 'Mainnet'}, chain {network?.displayId ?? network?.chain.id}. Fees in{' '}
            {network?.chain.nativeCurrency.symbol ?? '—'}
          </span>
        </span>
        {!locked && <span className="text-sm font-semibold text-blue group-hover:underline">Change</span>}
      </button>
      {!locked && quick.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Switch to a recent or popular network">
          {quick.map((n) => (
            <button
              key={n.chain.id}
              onClick={() => choose(n.chain.id)}
              title={n.chain.name}
              className="stamp-chip flex shrink-0 items-center gap-1.5 px-3 py-2 text-sm font-medium"
            >
              <ChainIcon network={n} size={18} />
              {n.chain.name}
            </button>
          ))}
          <button onClick={() => setOpen(true)} className="shrink-0 px-2 py-2 text-sm font-semibold text-blue hover:underline">
            More networks
          </button>
        </div>
      )}
      {status && (
        <p className="mt-2 text-sm" aria-live="polite">
          {status}
        </p>
      )}
      <NetworkDialog open={open} onClose={() => setOpen(false)} onChoose={choose} onRpcSettings={onRpcSettings} />
    </section>
  );
};

const TestnetTag = () => (
  <span className="bg-amber-wash px-1.5 text-[0.7rem] font-semibold tracking-wide text-amber-text">Testnet</span>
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
            Show testnets <span className="text-muted">(practice networks with free test coins)</span>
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
              className={`flex cursor-pointer items-center gap-3 border-l-[3px] px-3 py-2 ${
                n.chain.id === chainId ? 'border-blue' : 'border-transparent'
              } ${i === active ? 'bg-blue-wash' : ''}`}
            >
              <ChainIcon network={n} size={26} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-medium">
                  {n.chain.name}
                  {n.testnet && <TestnetTag />}
                </span>
                <span className="block text-xs text-ink-soft tabular">
                  {n.chain.nativeCurrency.symbol}, chain {n.displayId ?? n.chain.id}
                </span>
              </span>
              {n.chain.id === chainId && (
                <svg width="16" height="16" viewBox="0 0 16 16" className="text-blue" aria-label="Selected">
                  <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                </svg>
              )}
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
