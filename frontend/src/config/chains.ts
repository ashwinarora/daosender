import { type Chain, defineChain } from 'viem';
import {
  arbitrum,
  avalanche,
  base,
  bsc,
  bscTestnet,
  gnosis,
  hardhat,
  hyperEvm,
  hyperliquidEvmTestnet,
  linea,
  mainnet,
  manta,
  neonMainnet,
  optimism,
  polygon,
  scroll,
  sepolia,
  telos,
} from 'viem/chains';

/// viem's HyperEVM testnet RPC serves an invalid TLS certificate. Its usual explorer (Purrsec)
/// is offline, so the chain has none and the app shows transaction hashes instead of links.
const hyperEvmTestnet = defineChain({
  ...hyperliquidEvmTestnet,
  name: 'HyperEVM Testnet',
  rpcUrls: {
    default: {
      http: [
        'https://hyperliquid-testnet.drpc.org',
        'https://spectrum-01.simplystaking.xyz/hyperliquid-tn-rpc/evm',
      ],
    },
  },
});

/// Chains DaoSender offers. Senders are disposable, so adding a chain needs no deployment —
/// only an EVM that accepts standard CREATE transactions (zkSync-style VMs do not).
/// viem's chain names are inconsistent ("Linea Mainnet", "Neon EVM MainNet"); show what people call them
const named = (chain: Chain, name: string): Chain => ({ ...chain, name });

export const CHAINS: readonly [Chain, ...Chain[]] = [
  mainnet,
  base,
  named(arbitrum, 'Arbitrum'),
  named(optimism, 'Optimism'),
  named(bsc, 'BNB Chain'),
  polygon,
  avalanche,
  named(linea, 'Linea'),
  scroll,
  gnosis,
  named(manta, 'Manta Pacific'),
  telos,
  named(neonMainnet, 'Neon EVM'),
  hyperEvm,
  sepolia,
  named(bscTestnet, 'BNB Chain Testnet'),
  hyperEvmTestnet,
];

/// Local Hardhat node, only offered in end-to-end test builds
export const E2E = import.meta.env.VITE_E2E === '1';
export const APP_CHAINS: readonly [Chain, ...Chain[]] = E2E ? [hardhat, ...CHAINS] : CHAINS;

export const chainById = (id: number | undefined): Chain | undefined => APP_CHAINS.find((c) => c.id === id);

export const explorerTx = (chain: Chain | undefined, hash: string) =>
  chain?.blockExplorers?.default.url ? `${chain.blockExplorers.default.url.replace(/\/$/, '')}/tx/${hash}` : undefined;

export const explorerAddress = (chain: Chain | undefined, address: string) =>
  chain?.blockExplorers?.default.url
    ? `${chain.blockExplorers.default.url.replace(/\/$/, '')}/address/${address}`
    : undefined;
