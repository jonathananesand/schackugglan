import { defineConfig, devices } from '@playwright/test';

// By default the tests run against `npm run preview` of a production build that uses the real
// GitHub Pages base path, so sub-path bugs show up here and not after a deploy.
// To test the deployed site instead: E2E_BASE_URL=https://jonathananesand.github.io/schackugglan/ npm run e2e
// (result.spec.ts is skipped there: it needs the test hook, which only the local build has.)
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
    // Touch devices run the board tests only: real touch events, tablet-sized screens.
    {
      name: 'android-tablet',
      testMatch: /board\.spec\.ts/,
      use: { ...devices['Galaxy Tab S9'] },
    },
    {
      name: 'ipad',
      testMatch: /board\.spec\.ts/,
      use: { ...devices['iPad (gen 11)'] },
    },
    {
      name: 'phone-360',
      testMatch: /board\.spec\.ts/,
      use: { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 } },
    },
  ],
  webServer: deployedUrl
    ? undefined
    : {
        // CI type-checks in its own step, so only a local run does it here.
        // Built into its own folder, so the hook never lands in ./dist.
        command: `${process.env.CI ? '' : 'npx tsc --noEmit && '}npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --host 127.0.0.1 --port ${PORT} --strictPort`,
        // The hook lets tests load a finished game. It is not in the build that is deployed.
        env: { VITE_BASE: BASE_PATH, VITE_E2E_HOOKS: '1' },
        url: localUrl,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
