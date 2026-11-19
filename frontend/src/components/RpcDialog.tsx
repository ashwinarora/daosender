import { useState } from 'react';
import { useChainId } from 'wagmi';
import { chainById } from '../config/chains';
import { loadCustomRpcs, saveCustomRpc } from '../config/wallet';
import { Dialog } from './Dialog';

/// Lets large senders swap the public RPC endpoint, which may rate-limit thousands of reads
export const RpcDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const chainId = useChainId();
  const chain = chainById(chainId);
  const [url, setUrl] = useState(() => loadCustomRpcs()[chainId] ?? '');
  const valid = !url.trim() || /^https?:\/\/\S+$/.test(url.trim());

  return (
    <Dialog open={open} onClose={onClose} title="Network connection">
      <form
        className="space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          saveCustomRpc(chainId, url);
          window.location.reload();
        }}
      >
        <p className="text-ink-soft">
          DaoSender reads {chain?.name ?? 'the chain'} through{' '}
          <span className="font-mono text-sm break-all">{chain?.rpcUrls.default.http[0]}</span> by default. Public endpoints
          can slow down large sends; use your own provider's URL instead if you have one.
        </p>
        <label className="block">
          <span className="mb-1.5 block font-medium">RPC URL for {chain?.name}</span>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            spellCheck={false}
            autoComplete="off"
            className="h-11 w-full border border-line bg-field px-3 font-mono text-sm outline-none focus:border-blue"
          />
        </label>
        {!valid && <p className="text-sm text-red-text">Enter a URL starting with https://</p>}
        <p className="text-sm text-ink-soft">Saved in this browser only. Leave empty to use the default. The page reloads to apply it.</p>
        <button type="submit" disabled={!valid} className="min-h-11 w-full bg-blue font-semibold text-on-blue hover:bg-blue-strong disabled:opacity-50">
          Save and reload
        </button>
      </form>
    </Dialog>
  );
};
