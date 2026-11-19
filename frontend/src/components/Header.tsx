import { useAccount, useChainId, useSwitchChain } from 'wagmi';
import { APP_CHAINS } from '../config/chains';
import { Logo } from './Logo';
import { ConnectButton } from './Wallet';

export const ChainPicker = ({ disabled, className = '' }: { disabled?: boolean; className?: string }) => {
  const chainId = useChainId();
  const { chain: walletChain, isConnected } = useAccount();
  const { switchChain, isPending } = useSwitchChain();
  const unsupported = isConnected && !walletChain;

  return (
    <label
      className={`relative flex h-10 min-w-0 items-center border border-line bg-sheet hover:border-ink-soft has-[:disabled]:opacity-60 has-[:disabled]:hover:border-line ${className}`}
    >
      <span className="sr-only">Chain</span>
      <select
        value={unsupported ? '' : chainId}
        disabled={disabled || isPending}
        onChange={(e) => switchChain({ chainId: Number(e.target.value) })}
        className="h-full w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-8 pl-3 font-medium outline-none disabled:cursor-not-allowed"
      >
        {unsupported && <option value="">Unsupported chain</option>}
        {APP_CHAINS.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <svg className="pointer-events-none absolute right-3 text-ink-soft" width="10" height="6" viewBox="0 0 10 6" aria-hidden>
        <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.6" fill="none" />
      </svg>
    </label>
  );
};

export const Header = ({ onHistory, historyCount, locked }: { onHistory: () => void; historyCount: number; locked: boolean }) => (
  <header className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-4 sm:px-6 sm:py-5">
    <a href="/" className="mr-auto" aria-label="DaoSender home">
      <Logo />
    </a>
    <button onClick={onHistory} className="-mr-3 h-10 px-3 font-medium text-ink-soft hover:text-ink sm:mr-0">
      History{historyCount > 0 && <span className="ml-1.5 text-muted tabular">{historyCount}</span>}
    </button>
    {/* On phones the chain and wallet share a full-width second row */}
    <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
      <ChainPicker disabled={locked} className="flex-1 sm:flex-none" />
      <ConnectButton />
    </div>
  </header>
);
