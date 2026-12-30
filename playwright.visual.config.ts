import { defineConfig } from '@playwright/test';

// Visual comparison against the approved design. Playwright builds the app in `visual` mode
// (fixture catalog, see src/visual) and serves it; it stops that server itself when done.
const PORT = 4183;
// Optional: path of an already installed Chromium, to skip `npx playwright install`.
const executablePath = process.env.PW_CHROMIUM_PATH;

export default defineConfig({
  testDir: 'tests/visual',
  forbidOnly: true,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${String(PORT)}/SeoulAura/`,
    viewport: { width: 1440, height: 900 },
    launchOptions: executablePath === undefined ? {} : { executablePath },
  },
  webServer: {
    command: 'npm run visual:serve',
    url: `http://localhost:${String(PORT)}/SeoulAura/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
