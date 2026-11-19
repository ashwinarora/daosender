# DaoSender frontend

Vite + React + TypeScript, wagmi/viem for the chain, Tailwind for styles. No backend: everything runs in the browser against public RPC endpoints, and airdrop history lives in `localStorage`.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # parsing and batch-planning unit tests
npm run build
```

## Wallets

Without configuration the app lists browser wallets (EIP-6963) in its own picker. To add WalletConnect and mobile wallets through Reown AppKit, set a project ID from [dashboard.reown.com](https://dashboard.reown.com) at build time:

```bash
cp .env.example .env.local   # then fill VITE_REOWN_PROJECT_ID
```

AppKit refuses to initialise without a project ID, which is why it is loaded only when one is set.

## How a send works

1. `src/lib/recipients.ts` parses the pasted list (address + amount per line) and reports problems by line.
2. `src/lib/plan.ts` splits recipients into even batches that fit both the EIP-3860 initcode limit and the EIP-7825 per-transaction gas cap, using a per-recipient gas estimate from simulated transfers.
3. `src/lib/runner.ts` delivers each batch: for tokens it approves the address the next deployment will land on, simulates every applicable sender, deploys the cheapest, and waits for the receipt. Progress is saved after every step so a stopped airdrop resumes without paying anyone twice.

Contract ABIs and bytecode in `src/generated/senders.ts` come from `contracts/` — run `npm run export` there after changing a contract.

## Chains

Configured in `src/config/chains.ts`. Any EVM chain that accepts standard contract-creation transactions works without deploying anything; zkSync-style VMs do not.

## End-to-end testing

`VITE_E2E=1 npm run dev` adds a local Hardhat chain and a mock wallet signing as Hardhat's first account. Run `npx hardhat node` in `contracts/` first.

## Logo

`src/components/Logo.tsx` draws the stamp; `node scripts/favicon.mjs` regenerates `public/favicon.svg` from the same geometry.
