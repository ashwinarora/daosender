import { type Address, erc20Abi, isAddress, zeroAddress } from 'viem';
import { useAccount, useBalance, useReadContracts } from 'wagmi';
import { chainById } from '../config/chains';
import type { Asset } from '../lib/senders';

export type AssetChoice = { mode: 'native' } | { mode: 'token'; address: string };

export type AssetState =
  | { status: 'ready'; asset: Asset; balance?: bigint }
  | { status: 'empty' | 'loading' | 'invalid' | 'missing' };

/// Resolves the chosen coin or token on a chain, with the connected wallet's balance
export const useAsset = (chainId: number, choice: AssetChoice): AssetState => {
  const { address: account } = useAccount();
  const token = choice.mode === 'token' && isAddress(choice.address) ? (choice.address as Address) : undefined;

  const native = useBalance({ address: account, chainId, query: { enabled: choice.mode === 'native' && !!account } });

  const reads = useReadContracts({
    allowFailure: true,
    contracts: [
      { chainId, address: token, abi: erc20Abi, functionName: 'name' },
      { chainId, address: token, abi: erc20Abi, functionName: 'symbol' },
      { chainId, address: token, abi: erc20Abi, functionName: 'decimals' },
      { chainId, address: token, abi: erc20Abi, functionName: 'balanceOf', args: [account ?? zeroAddress] },
    ],
    query: { enabled: !!token },
  });

  if (choice.mode === 'native') {
    const chain = chainById(chainId);
    if (!chain) return { status: 'loading' };
    const { symbol, decimals } = chain.nativeCurrency;
    return { status: 'ready', asset: { kind: 'native', symbol, decimals }, balance: native.data?.value };
  }

  if (!choice.address.trim()) return { status: 'empty' };
  if (!token) return { status: 'invalid' };
  if (reads.isLoading || !reads.data) return { status: 'loading' };
  const [name, symbol, decimals, balance] = reads.data;
  if (symbol?.status !== 'success' || decimals?.status !== 'success') return { status: 'missing' };
  return {
    status: 'ready',
    asset: {
      kind: 'erc20',
      address: token,
      symbol: String(symbol.result),
      name: name?.status === 'success' ? String(name.result) : String(symbol.result),
      decimals: Number(decimals.result),
    },
    balance: account && balance?.status === 'success' ? balance.result : undefined,
  };
};
