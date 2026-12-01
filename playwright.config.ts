import { defineConfig, devices } from '@playwright/test';

// By default the tests run against `npm run preview` of a production build that uses the real
// GitHub Pages base path, so sub-path bugs show up here and not after a deploy.
// To test the deployed site instead: E2E_BASE_URL=https://jonathananesand.github.io/schackugglan/ npm run e2e
const deployedUrl = process.env.E2E_BASE_URL;
const PORT = 4173;
const BASE_PATH = '/schackugglan/';
const localUrl = `http://127.0.0.1:${PORT}${BASE_PATH}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: deployedUrl ?? localUrl,
    trace: 'on-first-retry',
  },
  // WebKit is the closest proxy for iPad Safari that we can run without an iPad.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: deployedUrl
    ? undefined
    : {
        command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
        env: { VITE_BASE: BASE_PATH },
        url: localUrl,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
