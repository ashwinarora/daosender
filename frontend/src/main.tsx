import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { WagmiProvider } from 'wagmi';
import { App } from './App';
import { WalletProvider } from './components/Wallet';
import { createWallet } from './config/wallet';
import './index.css';

const wallet = await createWallet();
const queryClient = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WagmiProvider config={wallet.config}>
      <QueryClientProvider client={queryClient}>
        <WalletProvider openModal={wallet.openModal}>
          <App />
        </WalletProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
);
