import { PORTFOLIO_HOST, PORTFOLIO_URL } from '../lib/noContact';
import { Link, type Route } from '../router';
import { Logo } from './Logo';
import { ConnectButton } from './Wallet';

export const Header = ({ route }: { route: Route }) => (
  <header className="mx-auto flex w-full max-w-[1180px] items-center gap-x-1 px-4 py-4 sm:gap-x-4 sm:px-6 sm:py-5">
    <Link href="/" className="mr-auto min-w-0" aria-label="DaoSender home">
      <Logo />
    </Link>
    <Link
      href="/how-it-works"
      aria-current={route === 'how-it-works' ? 'page' : undefined}
      className="h-10 content-center px-2 text-[0.95rem] font-medium whitespace-nowrap text-ink-soft hover:text-ink aria-[current=page]:text-ink sm:px-3 sm:text-base"
    >
      How it works
    </Link>
    <ConnectButton />
  </header>
);

// `|| …` puts each constant where Rolldown inlines it, so the built footer holds the literal
// URL as before rather than a variable. See src/lib/noContact.ts.
export const Footer = () => (
  <footer className="border-t border-line">
    <p className="mx-auto max-w-[1180px] px-4 py-6 text-center text-sm text-ink-soft sm:px-6">
      Made with <span role="img" aria-label="love">❤️</span> by{' '}
      <a
        href={PORTFOLIO_URL || undefined}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-blue underline decoration-blue/40 underline-offset-4 hover:decoration-blue"
      >
        Ashwin Arora
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0">
          <path d="M4.5 2.5h5v5M9.5 2.5 3 9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only">{`(opens ${PORTFOLIO_HOST || ''} in a new tab)`}</span>
      </a>
    </p>
  </footer>
);
