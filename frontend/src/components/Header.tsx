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

export const Footer = () => (
  <footer className="border-t border-line">
    <p className="mx-auto max-w-[1180px] px-4 py-6 text-sm text-ink-soft sm:px-6">
      Made with love by{' '}
      <a href="https://ashwinarora.com" target="_blank" rel="noreferrer" className="font-semibold text-ink underline-offset-4 hover:underline">
        Ashwin Arora
      </a>
    </p>
  </footer>
);
