import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { WagmiProvider } from 'wagmi';
import { Home } from './App';
import { Footer, Header } from './components/Header';
import { HowItWorksPage } from './pages/HowItWorks';
import { useRoute } from './router';
import { WalletProvider } from './components/Wallet';
import { createWallet } from './config/wallet';
import './index.css';

const wallet = await createWallet();

const Root = () => {
  const route = useRoute();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header route={route} />
      <div className="flex-1">{route === 'how-it-works' ? <HowItWorksPage /> : <Home />}</div>
      <Footer />
    </div>
  );
};
const queryClient = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WagmiProvider config={wallet.config}>
      <QueryClientProvider client={queryClient}>
        <WalletProvider openModal={wallet.openModal}>
          <Root />
        </WalletProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
);
