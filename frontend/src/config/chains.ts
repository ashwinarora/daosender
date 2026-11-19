import { type Chain, defineChain } from 'viem';
import {
  arbitrum,
  arbitrumSepolia,
  avalanche,
  avalancheFuji,
  base,
  baseSepolia,
  bsc,
  bscTestnet,
  gnosis,
  gnosisChiado,
  hardhat,
  hoodi,
  hyperEvm,
  hyperliquidEvmTestnet,
  linea,
  lineaSepolia,
  mainnet,
  manta,
  mantaSepoliaTestnet,
  neonDevnet,
  neonMainnet,
  optimism,
  optimismSepolia,
  polygon,
  polygonAmoy,
  scroll,
  scrollSepolia,
  sepolia,
  telos,
  telosTestnet,
} from 'viem/chains';
import arbitrumIcon from '@web3icons/core/svgs/networks/branded/arbitrum-one.svg.js';
import avalancheIcon from '@web3icons/core/svgs/networks/branded/avalanche.svg.js';
import baseIcon from '@web3icons/core/svgs/networks/branded/base.svg.js';
import bnbIcon from '@web3icons/core/svgs/networks/branded/binance-smart-chain.svg.js';
import ethereumIcon from '@web3icons/core/svgs/networks/branded/ethereum.svg.js';
import gnosisIcon from '@web3icons/core/svgs/networks/branded/gnosis.svg.js';
import hyperEvmIcon from '@web3icons/core/svgs/networks/branded/hyper-evm.svg.js';
import lineaIcon from '@web3icons/core/svgs/networks/branded/linea.svg.js';
import mantaIcon from '@web3icons/core/svgs/networks/branded/manta-pacific.svg.js';
import neonIcon from '@web3icons/core/svgs/networks/branded/neon-evm.svg.js';
import optimismIcon from '@web3icons/core/svgs/networks/branded/optimism.svg.js';
import polygonIcon from '@web3icons/core/svgs/networks/branded/polygon.svg.js';
import scrollIcon from '@web3icons/core/svgs/networks/branded/scroll.svg.js';
import telosIcon from '@web3icons/core/svgs/networks/branded/telos.svg.js';

/// A network DaoSender offers. Senders are disposable, so adding one needs no deployment —
/// only an EVM that accepts standard CREATE transactions (zkSync-style VMs do not).
export type Network = { chain: Chain; icon: string; testnet: boolean; displayId?: number };

/// viem's chain names are inconsistent ("Linea Mainnet", "Neon EVM MainNet"); show what people call them
const named = (chain: Chain, name: string): Chain => ({ ...chain, name });

/// viem's HyperEVM testnet RPC serves an invalid TLS certificate. Its usual explorer (Purrsec)
/// is offline, so the chain has none and the app shows transaction hashes instead of links.
const hyperEvmTestnet = defineChain({
  ...hyperliquidEvmTestnet,
  name: 'HyperEVM Testnet',
  rpcUrls: {
    default: {
      http: ['https://hyperliquid-testnet.drpc.org', 'https://spectrum-01.simplystaking.xyz/hyperliquid-tn-rpc/evm'],
    },
  },
});

const mainnets: [Chain, string][] = [
  [mainnet, ethereumIcon],
  [base, baseIcon],
  [named(arbitrum, 'Arbitrum'), arbitrumIcon],
  [named(optimism, 'Optimism'), optimismIcon],
  [named(bsc, 'BNB Chain'), bnbIcon],
  [polygon, polygonIcon],
  [avalanche, avalancheIcon],
  [named(linea, 'Linea'), lineaIcon],
  [scroll, scrollIcon],
  [gnosis, gnosisIcon],
  [named(manta, 'Manta Pacific'), mantaIcon],
  [telos, telosIcon],
  [named(neonMainnet, 'Neon EVM'), neonIcon],
  [hyperEvm, hyperEvmIcon],
];

/// Each testnet shows its mainnet's icon, marked as a testnet in the picker
const testnets: [Chain, string][] = [
  [sepolia, ethereumIcon],
  [hoodi, ethereumIcon],
  [baseSepolia, baseIcon],
  [arbitrumSepolia, arbitrumIcon],
  [named(optimismSepolia, 'Optimism Sepolia'), optimismIcon],
  [named(bscTestnet, 'BNB Chain Testnet'), bnbIcon],
  [polygonAmoy, polygonIcon],
  [avalancheFuji, avalancheIcon],
  [named(lineaSepolia, 'Linea Sepolia'), lineaIcon],
  [scrollSepolia, scrollIcon],
  [gnosisChiado, gnosisIcon],
  [named(mantaSepoliaTestnet, 'Manta Pacific Sepolia'), mantaIcon],
  [named(telosTestnet, 'Telos Testnet'), telosIcon],
  [named(neonDevnet, 'Neon EVM Devnet'), neonIcon],
  [hyperEvmTestnet, hyperEvmIcon],
];

/// Local Hardhat node, only offered in end-to-end test builds. Documentation screenshots
/// can dress it as Base (VITE_E2E_AS_BASE=1) so they show a real network.
export const E2E = import.meta.env.VITE_E2E === '1';
const e2eNetwork: Network =
  import.meta.env.VITE_E2E_AS_BASE === '1'
    ? {
        chain: { ...hardhat, name: 'Base', nativeCurrency: base.nativeCurrency, blockExplorers: base.blockExplorers },
        icon: baseIcon,
        testnet: false,
        displayId: base.id,
      }
    : { chain: hardhat, icon: ethereumIcon, testnet: true };

export const NETWORKS: Network[] = [
  ...(E2E ? [e2eNetwork] : []),
  ...mainnets.filter(([chain]) => !(E2E && e2eNetwork.displayId === chain.id)).map(([chain, icon]) => ({ chain, icon, testnet: false })),
  ...testnets.map(([chain, icon]) => ({ chain, icon, testnet: true })),
];

export const APP_CHAINS = NETWORKS.map((n) => n.chain) as [Chain, ...Chain[]];
export const MAINNET_COUNT = mainnets.length;

export const networkById = (id: number | undefined): Network | undefined => NETWORKS.find((n) => n.chain.id === id);
export const chainById = (id: number | undefined): Chain | undefined => networkById(id)?.chain;

export const explorerTx = (chain: Chain | undefined, hash: string) =>
  chain?.blockExplorers?.default.url ? `${chain.blockExplorers.default.url.replace(/\/$/, '')}/tx/${hash}` : undefined;

export const explorerAddress = (chain: Chain | undefined, address: string) =>
  chain?.blockExplorers?.default.url
    ? `${chain.blockExplorers.default.url.replace(/\/$/, '')}/address/${address}`
    : undefined;
