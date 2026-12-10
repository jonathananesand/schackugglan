import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

// GitHub Pages serves the site from /schackugglan/. Set VITE_BASE in CI; local dev uses "/".
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: false,
    // The lesson validators search positions and take 2 to 4 s on a laptop: a CI runner is slower.
    testTimeout: 30_000,
    exclude: [...configDefaults.exclude, 'e2e/**'], // Playwright runs those with `npm run e2e`
  },
});
