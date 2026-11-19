import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useAccount, useBalance, useBlock, useBytecode, useChainId, useGasPrice, usePublicClient, useSwitchChain } from 'wagmi';
import { AssetField } from './components/AssetField';
import { type Action, DispatchProgress, DispatchSummary } from './components/DispatchPanel';
import { Header } from './components/Header';
import { HistoryDialog } from './components/HistoryDialog';
import { HowItWorks } from './components/HowItWorks';
import { RecipientsEditor } from './components/RecipientsEditor';
import { ReviewDialog } from './components/ReviewDialog';
import { RpcDialog } from './components/RpcDialog';
import { useOpenConnect } from './components/Wallet';
import { CHAINS, chainById } from './config/chains';
import { type AssetChoice, useAsset } from './hooks/useAsset';
import { useAirdrop } from './hooks/useAirdrop';
import { formatAmount, formatExact, plural } from './lib/format';
import { gasBudgetFor, planBatches } from './lib/plan';
import { fingerprint, mergeDuplicates, parseRecipients, removeLines, sumRows } from './lib/recipients';
import { estimatePerUserGas } from './lib/runner';
import { isFinished, unpaidList } from './lib/runs';

const DRAFT_KEY = 'daosender.draft.v1';
type Draft = { choice: AssetChoice; text: string };

const loadDraft = (): Draft => {
  try {
    return { choice: { mode: 'native' }, text: '', ...JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}') };
  } catch {
    return { choice: { mode: 'native' }, text: '' };
  }
};

const MAINNETS = CHAINS.filter((c) => !c.testnet).length;

/// Spare native coin, as a multiple of the fee estimate, below which the app warns before sending
const FEE_HEADROOM = 5n;

/// EIP-7702 accounts are still EOAs that can create contracts; any other code means a smart-contract wallet
const isContractWallet = (code: string | undefined) => !!code && code !== '0x' && !code.startsWith('0xef0100');

export const App = () => {
  const chainId = useChainId();
  const chain = chainById(chainId);
  const { address, isConnected, chainId: walletChainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const openConnect = useOpenConnect();
  const airdrop = useAirdrop();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [rpcOpen, setRpcOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const [draft, setDraft] = useState(loadDraft);
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // A draft that can't be saved only costs a retype after reload
    }
  }, [draft]);

  const assetState = useAsset(chainId, draft.choice);
  const asset = assetState.status === 'ready' ? assetState.asset : undefined;
  const decimals = asset?.decimals ?? 18;
  const { rows, errors, skippedHeader } = useMemo(() => parseRecipients(draft.text, decimals), [draft.text, decimals]);
  const total = sumRows(rows);
  const largest = rows.reduce((max, r) => (r.amount > max ? r.amount : max), 0n);

  const publicClient = usePublicClient({ chainId });
  const { data: block, isError: chainUnreachable } = useBlock({ chainId, query: { staleTime: 60_000, retry: 2 } });
  const { data: gasPrice } = useGasPrice({ chainId });
  const { data: nativeBalance } = useBalance({ address, chainId, query: { enabled: !!address } });
  const { data: walletCode } = useBytecode({ address, chainId, query: { enabled: !!address } });
  const sample = rows.slice(0, 3).map((r) => `${r.address}:${r.amount}`);
  const { data: perUserGas } = useQuery({
    queryKey: ['per-user-gas', chainId, asset?.kind === 'erc20' ? asset.address : 'native', address, sample],
    queryFn: () => estimatePerUserGas(publicClient!, asset!, address, rows),
    enabled: !!publicClient && !!asset && rows.length > 0,
    staleTime: 60_000,
  });

  const plan = useMemo(
    () => (asset && rows.length && block && perUserGas ? planBatches(rows, asset, perUserGas, gasBudgetFor(block.gasLimit)) : undefined),
    [asset, rows, block, perUserGas],
  );
  const fee = plan && gasPrice ? plan.estimatedGas * gasPrice : undefined;
  const nativeSymbol = chain?.nativeCurrency.symbol ?? 'ETH';

  const action = ((): Action => {
    if (draft.choice.mode === 'token' && !asset) {
      return { label: assetState.status === 'loading' ? 'Looking up the token…' : 'Enter a token address' };
    }
    if (!rows.length && !errors.length) return { label: 'Add wallets to continue' };
    if (errors.length) return { label: `Fix ${plural(errors.length, 'line')} to continue` };
    if (!isConnected || !address) return { label: 'Connect wallet', onClick: openConnect };
    if (walletChainId !== chainId || !chain) {
      return { label: `Switch wallet to ${chain?.name ?? 'a supported chain'}`, onClick: () => switchChain({ chainId }) };
    }
    if (isContractWallet(walletCode)) {
      return {
        label: 'This wallet can’t send here',
        note: 'It’s a smart-contract wallet, such as a Safe. DaoSender needs a regular wallet, because each batch is a contract your wallet creates directly.',
      };
    }
    if (chainUnreachable && !block) {
      return {
        label: 'Use a different RPC',
        onClick: () => setRpcOpen(true),
        note: `DaoSender can't reach ${chain.name} through its public connection. Try again in a moment, or use your own RPC URL.`,
      };
    }
    if (!asset || !plan || fee === undefined) return { label: 'Working out batches…' };
    const balance = assetState.status === 'ready' ? assetState.balance : undefined;
    if (asset.kind === 'native' && balance !== undefined && balance < total + fee) {
      return {
        label: `Not enough ${asset.symbol}`,
        note: `You need about ${formatAmount(total + fee - balance, asset.decimals)} ${asset.symbol} more to cover the payments and network fees.`,
      };
    }
    if (asset.kind === 'erc20' && balance !== undefined && balance < total) {
      return { label: `Not enough ${asset.symbol}`, note: `You're ${formatAmount(total - balance, asset.decimals)} ${asset.symbol} short.` };
    }
    if (asset.kind === 'erc20' && nativeBalance && nativeBalance.value < fee) {
      return {
        label: `Not enough ${nativeSymbol} for fees`,
        note: `Network fees are paid in ${nativeSymbol}, not ${asset.symbol}. You need about ${formatAmount(fee, 18, 5)} ${nativeSymbol}.`,
      };
    }
    const batches = plan.batches.length;
    const prompts =
      asset.kind === 'erc20'
        ? `Your wallet pops up twice per batch: once to allow exactly that batch’s total, then once to send it. That's ${batches * 2} pop-ups in all.`
        : batches > 1
          ? `Your wallet pops up once per batch, ${batches} times in all.`
          : undefined;
    // Wallets pick their own gas price, sometimes several times the chain's quote (MetaMask on BSC: 10x)
    const spare = (nativeBalance?.value ?? 0n) - (asset.kind === 'native' ? total : 0n);
    const tight = nativeBalance !== undefined && spare < fee * FEE_HEADROOM;
    return {
      label: 'Review and send',
      onClick: () => setReviewOpen(true),
      note: tight ? (
        <>
          <span className="font-semibold text-ink">Fees may not fit.</span> You'll have about{' '}
          {formatAmount(spare > 0n ? spare : 0n, 18, 5)} {nativeSymbol} left for network fees, and wallets often charge more
          than the estimate. {prompts}
        </>
      ) : (
        prompts
      ),
    };
  })();

  const active = airdrop.active;
  const startOver = () => {
    if (!active) return;
    setDraft((d) => ({ ...d, text: isFinished(active) ? '' : unpaidList(active) }));
    airdrop.dismiss(active.id);
  };

  return (
    <div className="min-h-dvh">
      <Header onHistory={() => setHistoryOpen(true)} historyCount={airdrop.runs.length} locked={airdrop.running} />

      <main className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
        <div className="max-w-3xl pt-3 pb-6 sm:pt-8 sm:pb-8">
          <h1 className="label-type text-[1.65rem] sm:text-[3rem]">Send tokens to thousands of wallets.</h1>
          <p className="mt-3 max-w-2xl text-ink-soft sm:text-lg">
            Paste addresses and amounts, review, and confirm in your wallet. No fees and no sign-up, on {MAINNETS} chains. Works
            with regular wallets; Safe multisigs aren't supported.
          </p>
        </div>

        <div className="airmail">
          <div className="grid grid-cols-1 bg-sheet lg:grid-cols-[minmax(0,1fr)_380px]">
            <fieldset disabled={!!active} className={`min-w-0 space-y-10 p-5 sm:p-8 ${active ? 'opacity-60' : ''}`}>
              <legend className="sr-only">Send details</legend>
              <AssetField choice={draft.choice} onChange={(choice) => setDraft((d) => ({ ...d, choice }))} state={assetState} />
              <RecipientsEditor
                text={draft.text}
                onChange={(text) => setDraft((d) => ({ ...d, text }))}
                count={rows.length}
                errors={errors}
                skippedHeader={skippedHeader}
                onRemoveLines={(lines) => setDraft((d) => ({ ...d, text: removeLines(d.text, lines) }))}
                onMergeDuplicates={() => setDraft((d) => ({ ...d, text: mergeDuplicates(rows, (v) => formatExact(v, decimals)) }))}
                locked={!!active}
              />
            </fieldset>
            <aside aria-label="Summary" className="border-t border-line bg-sheet p-5 sm:p-8 lg:border-t-0 lg:border-l">
              <div className="lg:sticky lg:top-8">
                {active ? (
                  <DispatchProgress
                    run={active}
                    chain={chainById(active.chainId)}
                    running={airdrop.running}
                    onResume={() => airdrop.resume(active.id)}
                    onNew={startOver}
                  />
                ) : (
                  <DispatchSummary
                    asset={asset}
                    recipients={rows.length}
                    total={total}
                    largest={largest}
                    balance={assetState.status === 'ready' ? assetState.balance : undefined}
                    plan={plan}
                    fee={fee}
                    nativeSymbol={nativeSymbol}
                    action={action}
                  />
                )}
              </div>
            </aside>
          </div>
        </div>

        <HowItWorks />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm text-ink-soft sm:px-6">
          <p>DaoSender runs entirely in your browser. No server, no fees.</p>
          <button onClick={() => setRpcOpen(true)} className="font-medium text-blue hover:underline">
            Network connection
          </button>
        </div>
      </footer>

      <HistoryDialog open={historyOpen} onClose={() => setHistoryOpen(false)} runs={airdrop.runs} onRemove={airdrop.remove} />
      <RpcDialog open={rpcOpen} onClose={() => setRpcOpen(false)} />
      {asset && plan && chain && address && (
        <ReviewDialog
          open={reviewOpen}
          onClose={() => setReviewOpen(false)}
          onConfirm={() => {
            setReviewOpen(false);
            airdrop.start({ chainId, from: address, asset, rows, plan });
          }}
          chain={chain}
          asset={asset}
          recipients={rows.length}
          total={total}
          largest={largest}
          plan={plan}
          fee={fee}
          listFingerprint={fingerprint(rows)}
        />
      )}
    </div>
  );
};
