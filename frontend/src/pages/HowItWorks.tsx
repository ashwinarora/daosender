import type { ReactNode } from 'react';
import { MAINNET_COUNT } from '../config/chains';
import { Link } from '../router';

/// Screenshot of the real app, in the viewer's colour scheme.
/// Regenerate with `npm run docs:screenshots` (see scripts/docs-screenshots.mjs).
const Shot = ({ name, alt, caption }: { name: string; alt: string; caption?: ReactNode }) => (
  <figure className="mt-5">
    {/* A tinted tray marks these as pictures of the app, not controls on this page */}
    <div className="pointer-events-none relative bg-blue-wash p-4 select-none sm:p-6" aria-hidden={false}>
      <span className="absolute top-2 right-3 text-xs font-semibold text-ink-soft">Example</span>
      {/* Captured at 1.5x, so the 1.5x descriptor shows them at the app's real size */}
      <picture>
        <source srcSet={`/how-it-works/${name}-dark.png 1.5x`} media="(prefers-color-scheme: dark)" />
        <img
          src={`/how-it-works/${name}-light.png`}
          srcSet={`/how-it-works/${name}-light.png 1.5x`}
          alt={alt}
          loading="lazy"
          className="mx-auto block h-auto max-w-full"
        />
      </picture>
    </div>
    {caption && <figcaption className="mt-2 text-sm text-ink-soft">{caption}</figcaption>}
  </figure>
);

/// Text and narrow screenshots sit beside the step title; `wide` screenshots span the page beneath it
const Step = ({ n, title, children, wide }: { n: number; title: string; children: ReactNode; wide?: ReactNode }) => (
  <li className="border-t border-line pt-10">
    <div className="grid gap-x-10 gap-y-2 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <div className="lg:sticky lg:top-6 lg:self-start">
        <span className="stamp-badge" aria-hidden>
          {n}
        </span>
        <h2 className="mt-3 text-2xl font-semibold">{title}</h2>
      </div>
      <div className="max-w-2xl text-ink-soft [&_strong]:font-semibold [&_strong]:text-ink">{children}</div>
    </div>
    {wide}
  </li>
);

const Faq = ({ q, children }: { q: string; children: ReactNode }) => (
  <details className="group border-t border-line py-4">
    <summary className="cursor-pointer list-none font-semibold marker:hidden">
      <span className="mr-2 inline-block text-blue transition-transform group-open:rotate-90">›</span>
      {q}
    </summary>
    <div className="mt-2 max-w-2xl pl-5 text-ink-soft">{children}</div>
  </details>
);

export const HowItWorksPage = () => (
  <main className="mx-auto max-w-[1180px] px-4 pb-20 sm:px-6">
    <div className="max-w-3xl pt-3 pb-10 sm:pt-8">
      <h1 className="label-type text-[1.65rem] sm:text-[3rem]">How DaoSender works</h1>
      <p className="mt-3 text-ink-soft sm:text-lg">
        Six steps from a spreadsheet to paid wallets. The example below rewards a community's 120 members with its own token:
        one batch, two wallet pop-ups, about a minute.
      </p>
    </div>

    <ol className="space-y-12">
      <Step n={1} title="Pick a network">
        <p>
          Choose where the payments happen: Ethereum, Base, Arbitrum and {MAINNET_COUNT - 3} more, or their testnets. Search by
          name, coin or chain ID, and tick <strong>Show testnets</strong> to include them.
        </p>
        <Shot name="network" alt="The network picker, searchable, with chain icons and a Show testnets option" />
      </Step>

      <Step n={2} title="Choose what you're sending">
        <p>
          Send the network's own coin, or paste a token's contract address. DaoSender looks the token up and shows its name and
          your balance, so you can confirm it's the right one.
        </p>
        <Shot name="asset" alt="A token address entered, showing the token name and the wallet's balance" />
      </Step>

      <Step
        n={3}
        title="Add your recipients"
        wide={
          <Shot
            name="recipients"
            alt="A list of recipients with every line valid and the summary filled in"
            caption="The whole form with 120 members added: the summary on the right shows the total, the largest payment and that it all fits in one batch."
          />
        }
      >
        <p>
          One wallet per line: the address, then the amount. Paste straight from a spreadsheet or upload a CSV; column names on
          the first line are skipped. The summary on the right updates as you type: total, largest payment, batches and fees.
        </p>
        <p className="mt-4">
          Problems are flagged by line, with one-click fixes. Repeated addresses are never merged silently: you choose whether
          to keep the first line or pay the amounts added up.
        </p>
        <Shot name="problems" alt="Lines with problems listed by line number, with buttons to fix them" />
      </Step>

      <Step n={4} title="Review before anything is signed">
        <p>
          The review shows exactly what will happen: the total, the network, the token, how many wallet pop-ups to expect and a{' '}
          <strong>list fingerprint</strong>. Share the fingerprint with co-signers so everyone knows they checked the same list.
        </p>
        <Shot name="review" alt="The review dialog with the total, network, token, pop-ups, fee and list fingerprint" />
      </Step>

      <Step n={5} title="Confirm in your wallet">
        <p>
          Large lists are split into batches. For the network's coin, your wallet asks <strong>once per batch</strong>. For a
          token it asks <strong>twice</strong>: first to allow exactly that batch's total, then to send it. The page shows which
          step you're on.
        </p>
        <Shot name="progress" alt="A send in progress, with the current batch waiting for the wallet" />
      </Step>

      <Step n={6} title="Get your receipt">
        <p>
          When every batch is delivered, download a receipt: one row per wallet with its amount, batch and transaction. Your
          recent sends stay listed under the form in this browser.
        </p>
        <Shot name="delivered" alt="A finished send with every batch delivered and a Download receipt button" />
      </Step>
    </ol>

    <section aria-labelledby="faq-heading" className="mt-20 max-w-3xl">
      <h2 id="faq-heading" className="label-type text-2xl">
        Questions
      </h2>
      <div className="mt-6 border-b border-line">
        <Faq q="What happens to my tokens? Is there a contract holding them?">
          <p>
            No contract holds anything. Each batch is delivered by a single-use contract that your own wallet creates; its setup
            code pays every wallet in the batch inside that one transaction and leaves nothing behind: no code, no balance, no
            permissions. There is no owner, no admin key and no fee.
          </p>
        </Faq>
        <Faq q="Why does my wallet warn about the approval?">
          <p>
            The approval allows exactly the batch's total to the address your next transaction will create. That address has no
            code yet, which some wallets flag. Only that one deployment can use the allowance, and it uses all of it.
          </p>
        </Faq>
        <Faq q="What if I close the tab or decline halfway?">
          <p>
            Progress is saved in your browser after every step. Come back and continue: delivered batches are skipped, and if you
            signed a request after the page closed, DaoSender finds that payment on chain instead of sending it again.
          </p>
        </Faq>
        <Faq q="Where is my history kept? Can I delete it?">
          <p>
            Only in this browser. DaoSender has no server, so your lists, sends and receipts never leave your device. Under the
            form you can download your whole history as a file, or delete it at any time. Deleting it doesn't affect payments
            already made; they stay on chain.
          </p>
        </Faq>
        <Faq q="How many wallets can I send to?">
          <p>
            As many as you like. Each batch holds a few hundred wallets, sized to the network's limits, and batches are sent one
            after another. If a single payment in a batch fails, the whole batch is cancelled, so nobody ends up half paid.
          </p>
        </Faq>
        <Faq q="Can I use a Safe or another multisig?">
          <p>
            Not yet. Each batch is a contract your wallet creates directly, which smart-contract wallets like Safe can't do. Use a
            regular wallet such as MetaMask or Rabby.
          </p>
        </Faq>
        <Faq q="Which tokens work?">
          <p>
            Any ERC-20, including ones like USDT that don't follow the standard exactly, and tokens that take a fee on transfer.
            Recipients receive the amount minus any fee the token itself charges.
          </p>
        </Faq>
      </div>
    </section>

    <div className="mt-16">
      <Link href="/" className="btn-airmail inline-flex min-h-14 items-center bg-blue px-6 text-[1.05rem] font-semibold text-on-blue hover:bg-blue-strong">
        Start a send
      </Link>
    </div>
  </main>
);
