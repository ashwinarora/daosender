import { createAppKit } from '@reown/appkit/react';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';
import type { AppKitNetwork } from '@reown/appkit/networks';
import { APP_CHAINS } from './chains';
import { transports, type Wallet } from './wallet';

/// Loaded only when a Reown project ID is configured, so builds without one skip AppKit entirely
export const createAppKitWallet = (projectId: string): Wallet => {
  const networks = APP_CHAINS as unknown as [AppKitNetwork, ...AppKitNetwork[]];
  const adapter = new WagmiAdapter({ projectId, networks, transports });
  const modal = createAppKit({
    adapters: [adapter],
    networks,
    projectId,
    metadata: {
      name: 'DaoSender',
      description: 'Send tokens to many wallets at once',
      url: window.location.origin,
      icons: [`${window.location.origin}/favicon.svg`],
    },
    features: { analytics: false, email: false, socials: false },
    themeVariables: { '--w3m-accent': '#2340C8', '--w3m-border-radius-master': '2px' },
  });
  return { config: adapter.wagmiConfig, openModal: () => void modal.open() };
};
