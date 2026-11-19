import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import type { Address } from 'viem';
import { useConfig } from 'wagmi';
import { getAccount, getPublicClient, getWalletClient, switchChain } from 'wagmi/actions';
import { chainById } from '../config/chains';
import type { Plan } from '../lib/plan';
import { rememberNetwork } from '../lib/recentNetworks';
import { type Row, fingerprint } from '../lib/recipients';
import { describeError, sendBatch } from '../lib/runner';
import { type Run, type RunBatch, loadRuns, saveRuns } from '../lib/runs';
import type { Asset } from '../lib/senders';

/// Owns the saved airdrops and delivers them batch by batch
export const useAirdrop = () => {
  const config = useConfig();
  const queryClient = useQueryClient();
  const [runs, setRuns] = useState<Run[]>(loadRuns);
  const runsRef = useRef(runs);
  const [runningId, setRunningId] = useState<string>();

  const commit = useCallback((next: Run[]) => {
    runsRef.current = next;
    saveRuns(next);
    setRuns(next);
  }, []);

  const updateRun = useCallback(
    (id: string, change: (run: Run) => Run) => commit(runsRef.current.map((r) => (r.id === id ? change(r) : r))),
    [commit],
  );

  const updateBatch = useCallback(
    (id: string, index: number, patch: Partial<RunBatch>) =>
      updateRun(id, (r) => ({ ...r, batches: r.batches.map((b, i) => (i === index ? { ...b, ...patch } : b)) })),
    [updateRun],
  );

  const execute = useCallback(
    async (id: string) => {
      const run = runsRef.current.find((r) => r.id === id);
      const chain = chainById(run?.chainId);
      if (!run || !chain) return;
      const next = run.batches.findIndex((b) => b.status !== 'delivered');
      const fail = (error: unknown) => updateBatch(id, Math.max(next, 0), { status: 'failed', error: describeError(error) });

      setRunningId(id);
      try {
        const account = getAccount(config);
        if (account.address?.toLowerCase() !== run.from.toLowerCase()) {
          throw new Error(`Connect the wallet that started this send (${run.from}) to continue.`);
        }
        if (account.chainId !== run.chainId) await switchChain(config, { chainId: run.chainId });
        const publicClient = getPublicClient(config, { chainId: run.chainId });
        const walletClient = await getWalletClient(config, { chainId: run.chainId });
        if (!publicClient) throw new Error(`No connection to ${chain.name}.`);
        const clients = { publicClient, walletClient, chain, account: run.from };

        for (let i = 0; i < run.batches.length; i++) {
          const latest = runsRef.current.find((r) => r.id === id)!;
          const batch = latest.batches[i]!;
          if (batch.status === 'delivered') continue;
          try {
            await sendBatch(clients, latest, batch, (patch) => updateBatch(id, i, patch));
            // Balances and allowances changed on chain; refetch every read the page shows
            void queryClient.invalidateQueries();
          } catch (error) {
            updateBatch(id, i, { status: 'failed', error: describeError(error) });
            return;
          }
        }
        updateRun(id, (r) => ({ ...r, finishedAt: Date.now() }));
      } catch (error) {
        fail(error);
      } finally {
        setRunningId(undefined);
      }
    },
    [config, queryClient, updateBatch, updateRun],
  );

  const start = useCallback(
    (params: { chainId: number; from: Address; asset: Asset; rows: Row[]; plan: Plan }) => {
      const run: Run = {
        id: crypto.randomUUID(),
        chainId: params.chainId,
        from: params.from,
        asset: params.asset,
        rows: params.rows.map((r) => [r.address, r.amount.toString()]),
        batches: params.plan.batches.map((b) => ({ start: b.start, end: b.end, total: b.total.toString(), status: 'waiting' })),
        createdAt: Date.now(),
        fingerprint: fingerprint(params.rows),
      };
      commit([run, ...runsRef.current]);
      rememberNetwork(run.chainId);
      void execute(run.id);
    },
    [commit, execute],
  );

  const dismiss = useCallback((id: string) => updateRun(id, (r) => ({ ...r, dismissed: true })), [updateRun]);
  const remove = useCallback((id: string) => commit(runsRef.current.filter((r) => r.id !== id)), [commit]);
  const removeAll = useCallback(() => commit([]), [commit]);

  /// The airdrop on screen until the user starts a new one: in progress, stopped part way, or delivered
  const active = runs.find((r) => !r.dismissed);

  return { runs, active, running: runningId !== undefined, start, resume: execute, dismiss, remove, removeAll };
};
