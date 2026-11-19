/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
