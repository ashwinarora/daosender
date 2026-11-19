import { type Config, createConfig, fallback, http } from 'wagmi';
import { injected } from 'wagmi/connectors/injected';
import { mock } from 'wagmi/connectors/mock';
import type { Transport } from 'viem';
import { APP_CHAINS, E2E } from './chains';

/// Without a Reown project ID, AppKit refuses to initialise, so the app falls back to
/// wagmi alone: browser wallets announced through EIP-6963 plus a generic injected one.
export const REOWN_PROJECT_ID: string = import.meta.env.VITE_REOWN_PROJECT_ID ?? '';

const RPC_KEY = 'daosender.rpc.v1';

/// RPC URLs the user chose per chain, used for reads, simulations and receipts.
/// The wallet still signs and broadcasts through its own connection.
export const loadCustomRpcs = (): Record<number, string> => {
  try {
    return JSON.parse(localStorage.getItem(RPC_KEY) ?? '{}');
  } catch {
    return {};
  }
};

export const saveCustomRpc = (chainId: number, url: string) => {
  const next = { ...loadCustomRpcs(), [chainId]: url.trim() };
  if (!url.trim()) delete next[chainId];
  localStorage.setItem(RPC_KEY, JSON.stringify(next));
};

/// The user's RPC if they set one, otherwise every public RPC the chain lists, tried in order
const customRpcs = loadCustomRpcs();
export const transports = Object.fromEntries(
  APP_CHAINS.map((c) => [
    c.id,
    customRpcs[c.id] ? http(customRpcs[c.id]) : fallback(c.rpcUrls.default.http.map((url) => http(url))),
  ]),
) as Record<number, Transport>;

/// Hardhat's first default account, used by end-to-end builds to sign without a wallet
const E2E_ACCOUNT = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

export type Wallet = { config: Config; openModal?: () => void };

export const createWallet = async (): Promise<Wallet> => {
  if (REOWN_PROJECT_ID && !E2E) {
    const { createAppKitWallet } = await import('./appkit');
    return createAppKitWallet(REOWN_PROJECT_ID);
  }
  const config = createConfig({
    chains: APP_CHAINS,
    transports,
    connectors: E2E ? [mock({ accounts: [E2E_ACCOUNT], features: { reconnect: true } })] : [injected()],
  });
  return { config };
};
