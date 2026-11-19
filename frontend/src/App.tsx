import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAccount, useBalance, useBlock, useBytecode, useChainId, useGasPrice, usePublicClient, useSwitchChain } from 'wagmi';
import { AssetField } from './components/AssetField';
import { type Action, DispatchProgress, DispatchSummary } from './components/DispatchPanel';
import { FlightPaths } from './components/FlightPaths';
import { NetworkField } from './components/NetworkField';
import { RecentSends } from './components/RecentSends';
import { RecipientsEditor } from './components/RecipientsEditor';
import { ReviewDialog } from './components/ReviewDialog';
import { RpcDialog } from './components/RpcDialog';
import { useOpenConnect } from './components/Wallet';
import { MAINNET_COUNT, chainById, networkById } from './config/chains';
import { type AssetChoice, useAsset } from './hooks/useAsset';
import { useAirdrop } from './hooks/useAirdrop';
import { formatAmount, formatExact, plural } from './lib/format';
import { gasBudgetFor, planBatches } from './lib/plan';
import { fingerprint, mergeDuplicates, parseRecipients, removeLines, sumRows } from './lib/recipients';
import { estimatePerUserGas } from './lib/runner';
import { type Run, isFinished, unpaidList } from './lib/runs';

const DRAFT_KEY = 'daosender.draft.v1';
type Draft = { choice: AssetChoice; text: string };

const loadDraft = (): Draft => {
  try {
    return { choice: { mode: 'native' }, text: '', ...JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}') };
  } catch {
    return { choice: { mode: 'native' }, text: '' };
  }
};


/// Spare native coin, as a multiple of the fee estimate, below which the app warns before sending
const FEE_HEADROOM = 5n;

/// EIP-7702 accounts are still EOAs that can create contracts; any other code means a smart-contract wallet
const isContractWallet = (code: string | undefined) => !!code && code !== '0x' && !code.startsWith('0xef0100');

export const Home = () => {
  const chainId = useChainId();
  const chain = chainById(chainId);
  const { address, isConnected, chainId: walletChainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const openConnect = useOpenConnect();
  const airdrop = useAirdrop();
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

  // The phone bar appears only while the summary panel (and its button) is scrolled out of view
  const summary = useRef<HTMLElement>(null);
  const [summaryVisible, setSummaryVisible] = useState(true);
  useEffect(() => {
    const el = summary.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setSummaryVisible(!!entry?.isIntersecting), { threshold: 0.15 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const showBar = !active && rows.length > 0 && errors.length === 0 && !!action.onClick && !summaryVisible;
  // Room under the footer so the fixed bar never covers the end of the page
  useEffect(() => {
    document.body.style.paddingBottom = showBar && window.innerWidth < 1024 ? '76px' : '';
    return () => {
      document.body.style.paddingBottom = '';
    };
  }, [showBar]);

  /// Loads a past send's network, coin or token and full list back into the composer
  const reuse = (run: Run) => {
    setDraft({
      choice: run.asset.kind === 'erc20' ? { mode: 'token', address: run.asset.address } : { mode: 'native' },
      text: run.rows.map(([address, amount]) => `${address}, ${formatExact(BigInt(amount), run.asset.decimals)}`).join('\n'),
    });
    if (run.chainId !== chainId) switchChain({ chainId: run.chainId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const startOver = () => {
    if (!active) return;
    setDraft((d) => ({ ...d, text: isFinished(active) ? '' : unpaidList(active) }));
    airdrop.dismiss(active.id);
  };

  return (
    <>
      <main className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-x-12 pt-3 pb-6 sm:pt-6 sm:pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
          <div className="max-w-[40rem]">
            <h1 className="label-type text-[1.65rem] sm:text-[2.9rem]">
              Send tokens to <span className="sm:whitespace-nowrap">thousands of wallets.</span>
            </h1>
            <p className="mt-3 max-w-[60ch] text-ink-soft sm:text-lg">
              Paste addresses and amounts, review, and confirm in your wallet. DaoSender charges nothing and needs no sign-up, on{' '}
              {MAINNET_COUNT} networks and their testnets.
            </p>
            <div className="mt-6 max-w-[360px] lg:hidden">
              <FlightPaths compact />
            </div>
          </div>
          <div className="hidden w-full lg:block">
            <FlightPaths />
          </div>
        </div>

        <div className="airmail shadow-[0_24px_60px_-34px_rgb(20_33_61/0.55)]">
          <div className="grid grid-cols-1 bg-sheet lg:grid-cols-[minmax(0,1fr)_380px]">
            <fieldset disabled={!!active} className={`min-w-0 space-y-10 p-5 sm:p-8 ${active ? 'opacity-60' : ''}`}>
              <legend className="sr-only">Send details</legend>
              <NetworkField locked={!!active} onRpcSettings={() => setRpcOpen(true)} />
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
            <aside ref={summary} aria-label="Summary" className="border-t border-line bg-sheet p-5 sm:p-8 lg:border-t-0 lg:border-l">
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
          <div className="bg-sheet">
            <RecentSends
              runs={airdrop.runs}
              onRemove={airdrop.remove}
              onRemoveAll={airdrop.removeAll}
              onReuse={active ? undefined : reuse}
              busy={airdrop.running}
            />
          </div>
        </div>
      </main>

      {/* Phones: once the list is ready, keep the total and next step in reach while the summary is off-screen */}
      {showBar && asset && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sheet/95 px-4 py-3 shadow-[0_-12px_30px_-20px_rgb(20_33_61/0.5)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-[1180px] items-center gap-3">
            <p className="min-w-0 flex-1 truncate text-sm">
              <span className="font-semibold tabular">
                {formatAmount(total, asset.decimals)} {asset.symbol}
              </span>
              <span className="text-ink-soft"> to {plural(rows.length, 'wallet')}</span>
            </p>
            <button onClick={action.onClick} className="h-11 shrink-0 bg-blue px-4 font-semibold text-on-blue hover:bg-blue-strong">
              {action.label}
            </button>
          </div>
        </div>
      )}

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
          chainIdLabel={networkById(chainId)?.displayId}
          practice={!!networkById(chainId)?.testnet}
          asset={asset}
          recipients={rows.length}
          total={total}
          largest={largest}
          plan={plan}
          fee={fee}
          listFingerprint={fingerprint(rows)}
          payments={rows}
        />
      )}
    </>
  );
};
