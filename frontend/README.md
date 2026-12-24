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

## No-contact mode

This app builds two deployments from the same code. The only difference between them is one environment variable:

| `NO_CONTACT` | Deployment | Result |
| --- | --- | --- |
| unset, or anything but `true` | `daosender.com` | The normal site |
| `true` | `showcase.daosender.com` | Identical, except a visitor has no way to contact me or find my contact details |

The only thing on this site that leads to me is the footer credit, which links to my portfolio. In no-contact mode that link goes to the portfolio's own no-contact deployment (`https://showcase.ashwinarora.com`) instead of `https://ashwinarora.com`, and both pages are `noindex`: a `<meta name="robots">` in each HTML entry and an `X-Robots-Tag` header on every response from `showcase.daosender.com`. The link is decided at build time, so the normal URL is absent from the JavaScript rather than hidden. With `NO_CONTACT` unset, `dist/` is byte-identical to a build made before this mode existed.

### Where it lives

| File | Role |
| --- | --- |
| `src/lib/noContact.ts` | **The flag.** Exports `NO_CONTACT`, `PORTFOLIO_URL` and `PORTFOLIO_HOST`. The only place the app learns which deployment it is |
| `site.config.ts` | Both URLs (normal and showcase) for every link to one of my sites. `vite.config.ts` selects one and injects it; nothing in `src/` imports this file |
| `vite.config.ts` | Reads `NO_CONTACT`, defines the build-time constants, and adds the `noindex` meta tag to both HTML entries |
| `vercel.json` | Sends `X-Robots-Tag: noindex, nofollow` for requests to `showcase.daosender.com` only. Vercel headers cannot depend on an environment variable, so the rule matches the host instead; it does nothing on `daosender.com` |
| `scripts/check-no-contact.mjs` | `npm run check:no-contact` |

### Rules for future changes

1. **Gate contact UI on `NO_CONTACT`, in the JSX**: `{!NO_CONTACT && <a href="…">…</a>}`. `NO_CONTACT` is a build-time constant, so the bundler deletes the whole branch. Hiding it with CSS, or checking anything at runtime, leaves it in the bundle.
2. **Never hard-code a link to one of my sites.** Add it to `site.config.ts` with both URLs, select it in `vite.config.ts`, and export the selected value from `noContact.ts`, as `PORTFOLIO_URL` does.
3. **Anything else that leads to me stays out of a no-contact build**: an email address, a social profile, a handle, my GitHub, a calendar link, a mention of the source being open. That includes meta tags in the HTML entries (`twitter:creator`, an author link).
4. **Copy that invites contact needs a second wording** that reads complete without it: `NO_CONTACT ? '…' : '…'`.
5. **Images are yours to check.** The script reads text, not pixels; that includes the screenshots in `public/how-it-works/`.
6. **Run `npm run check:no-contact` before pushing.** It builds with `NO_CONTACT=true` (and a placeholder `VITE_REOWN_PROJECT_ID`, so the AppKit chunks are built too) and fails if `dist/` contains `mailto:`, LinkedIn, X, Telegram, Discord, Cal.com, Calendly, "open source", my GitHub, or the normal domain of any of my sites (a `showcase.` prefix is allowed), or if either HTML entry lacks the `noindex` meta tag. There is no CI, so this is the check. It leaves a no-contact build in `dist/`; rebuild before serving the normal site locally.
7. **Keep the allowlist in the script narrow.** The wallet libraries (Reown AppKit, WalletConnect, Safe Apps SDK, ua-parser-js) ship strings such as the social-login provider id `discord`. Each one is excused by an entry that names the pattern, the chunk and the exact library code around the match, with a line saying what it is. A dependency upgrade can move those strings: read every new finding, and add an entry only for third-party code. Never add one for something this repo produces, and never excuse a whole file.

### Deploying it

Both deployments come from the same Vercel project (root directory `frontend`):

1. Create a `showcase` branch from `main` and push it.
2. In the project's **Settings → Environment Variables**, add `NO_CONTACT` = `true` for the **Preview** environment, scoped to the `showcase` branch only. Production and other previews never see it. Copy `VITE_REOWN_PROJECT_ID` to that branch's preview too if it is not already set for all previews.
3. In **Settings → Domains**, add `showcase.daosender.com` and assign it to the `showcase` git branch.
4. In **Settings → Deployment Protection**, add `showcase.daosender.com` as an exception, otherwise visitors hit Vercel Authentication on what is technically a preview deployment.
5. If the Reown project restricts domains, add `showcase.daosender.com` to its allowlist at dashboard.reown.com.
6. `showcase` follows `main` on its own: `.github/workflows/showcase.yml` points it at `main` plus one empty commit after every push, once `main` has this mode. The empty commit matters: Vercel builds nothing for a commit it has already seen. To do it by hand: `git fetch origin && git push --force origin "$(git commit-tree 'origin/main^{tree}' -p origin/main -m 'Showcase build')":refs/heads/showcase`. Never commit to `showcase` directly; it carries no code of its own.
