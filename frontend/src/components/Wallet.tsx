import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { useAccount, useConnect, useConnectors, useDisconnect } from 'wagmi';
import { shortAddress } from '../lib/format';
import { Dialog } from './Dialog';

const ConnectContext = createContext<() => void>(() => {});

/// Opens the Reown modal when AppKit is configured, otherwise DaoSender's own browser-wallet picker
export const useOpenConnect = () => useContext(ConnectContext);

export const WalletProvider = ({ openModal, children }: { openModal?: () => void; children: ReactNode }) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  return (
    <ConnectContext.Provider value={openModal ?? (() => setPickerOpen(true))}>
      {children}
      {!openModal && <WalletPicker open={pickerOpen} onClose={() => setPickerOpen(false)} />}
    </ConnectContext.Provider>
  );
};

const WalletPicker = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const connectors = useConnectors();
  const { connect, isPending, variables, error, reset } = useConnect();
  const { isConnected } = useAccount();
  // The generic injected connector duplicates whichever wallet announced itself through EIP-6963
  const announced = connectors.filter((c) => c.id !== 'injected');
  const list = announced.length ? announced : connectors.filter(() => typeof window !== 'undefined' && 'ethereum' in window);

  // Wallets can connect without this dialog's request resolving (approved in another window,
  // or announced through an account change), so close on the connection itself
  useEffect(() => {
    if (open && isConnected) {
      reset();
      onClose();
    }
  }, [open, isConnected, reset, onClose]);

  return (
    <Dialog open={open} onClose={onClose} title="Connect a wallet">
      {list.length ? (
        <ul className="p-2">
          {list.map((connector) => {
            const pending = isPending && variables?.connector === connector;
            return (
              <li key={connector.uid}>
                <button
                  className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-field disabled:opacity-60"
                  disabled={isPending}
                  onClick={() => connect({ connector }, { onSuccess: onClose })}
                >
                  {connector.icon ? (
                    <img src={connector.icon} alt="" className="size-8" />
                  ) : (
                    <span className="grid size-8 place-items-center bg-blue-wash text-blue" aria-hidden>
                      ◆
                    </span>
                  )}
                  <span className="flex-1 font-medium">{connector.id === 'injected' ? 'Browser wallet' : connector.name}</span>
                  {pending && <span className="text-sm text-ink-soft">Check your wallet</span>}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="space-y-2 p-5 text-ink-soft">
          <p className="font-medium text-ink">No browser wallet found</p>
          <p>Install a wallet extension such as MetaMask or Rabby, then reload this page.</p>
        </div>
      )}
      {error && !isConnected && (
        <p className="border-t border-line px-5 py-3 text-sm text-red-text" role="alert">
          {/rejected|denied|closed/i.test(error.message)
            ? "Your wallet didn't connect. If its window closed by itself, open the wallet extension, then try again."
            : error.message.split('\n')[0]}
        </p>
      )}
    </Dialog>
  );
};

export const ConnectButton = () => {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const openConnect = useOpenConnect();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!isConnected || !address) {
    return (
      <button onClick={openConnect} aria-label="Connect wallet" className="h-10 bg-blue px-3 font-semibold sm:px-4 whitespace-nowrap text-on-blue hover:bg-blue-strong">
        Connect<span className="hidden sm:inline"> wallet</span>
      </button>
    );
  }
  return (
    <>
      <button
        onClick={() => setMenuOpen(true)}
        className="flex h-10 items-center gap-2 border border-line bg-sheet px-3 font-mono text-sm hover:border-ink-soft"
        aria-label={`Connected as ${address}`}
      >
        <span className="size-2 rounded-full bg-green" aria-hidden />
        {shortAddress(address)}
      </button>
      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title="Your wallet">
        <div className="space-y-4 p-5">
          <p className="break-all font-mono text-sm">{address}</p>
          <button
            onClick={() => {
              disconnect();
              setMenuOpen(false);
            }}
            className="h-10 w-full border border-line font-semibold hover:border-red hover:text-red"
          >
            Disconnect
          </button>
        </div>
      </Dialog>
    </>
  );
};
