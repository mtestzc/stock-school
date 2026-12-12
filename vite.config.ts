import { defineConfig } from 'vite';

// `base: './'` makes the built site work from any sub-path,
// e.g. https://<user>.github.io/stock-school/ on GitHub Pages.
export default defineConfig({
  base: './',
  test: {
    environment: 'jsdom',
  },
} as any);
