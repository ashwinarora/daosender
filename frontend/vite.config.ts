/// <reference types="vitest/config" />
import { type Plugin, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { portfolioUrl } from './site.config';

// No-contact mode. NO_CONTACT is the only variable a deployment sets. See README "No-contact mode".
const NO_CONTACT = process.env.NO_CONTACT === 'true';
const PORTFOLIO_URL = NO_CONTACT ? portfolioUrl.showcase : portfolioUrl.normal;

/** Marks every HTML entry noindex in a no-contact build. A no-op otherwise. */
const noContact = (): Plugin => ({
  name: 'no-contact',
  transformIndexHtml() {
    if (!NO_CONTACT) return;
    return [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' }];
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), noContact()],
  define: {
    __NO_CONTACT__: JSON.stringify(NO_CONTACT),
    __PORTFOLIO_URL__: JSON.stringify(PORTFOLIO_URL),
    __PORTFOLIO_HOST__: JSON.stringify(new URL(PORTFOLIO_URL).host),
  },
  build: {
    target: 'es2022',
    // One HTML entry per page so static hosts serve /how-it-works/ without rewrite rules
    rollupOptions: {
      input: { main: 'index.html', howItWorks: 'how-it-works/index.html' },
    },
  },
  test: {
    environment: 'node',
  },
});
