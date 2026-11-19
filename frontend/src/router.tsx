import { type AnchorHTMLAttributes, useEffect, useState } from 'react';

/// Two pages don't need a router library: read the path, and push history for in-app links.
/// Each page also has its own HTML entry (see vite.config.ts), so static hosts serve deep links.
export type Route = 'home' | 'how-it-works';

const parse = (): Route => (window.location.pathname.replace(/\/+$/, '') === '/how-it-works' ? 'how-it-works' : 'home');

export const useRoute = () => {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const update = () => setRoute(parse());
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return route;
};

export const navigate = (href: string) => {
  window.history.pushState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
};

export const Link = ({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
  <a
    href={href}
    onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(href);
    }}
    {...props}
  />
);
