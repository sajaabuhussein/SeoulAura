import { defineConfig } from '@playwright/test';

// E2E runs against the production build served by tools/static-serve.mjs, which mimics GitHub
// Pages (`/SeoulAura/` -> dist, unknown paths -> 404.html). Overrides, used to test a build in
// its own folder and port without disturbing another one:
//   E2E_DIST=<built dir>  serve that folder as is (no rebuild)
//   E2E_PORT=<port>       default 4173
//   PW_CHROMIUM_PATH=<path of an installed Chromium>, to skip `npx playwright install`
const PORT = Number(process.env.E2E_PORT ?? '4173');
const dist = process.env.E2E_DIST;
const executablePath = process.env.PW_CHROMIUM_PATH;
const serve = `node tools/static-serve.mjs --dir ${dist ?? 'dist'} --port ${String(PORT)}`;

export default defineConfig({
  forbidOnly: true,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${String(PORT)}/SeoulAura/`,
    trace: 'retain-on-failure',
    launchOptions: executablePath === undefined ? {} : { executablePath },
  },
  webServer: {
    command: dist === undefined ? `npm run build && ${serve}` : serve,
    url: `http://127.0.0.1:${String(PORT)}/SeoulAura/`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
  projects: [{ name: 'e2e', testDir: 'tests/e2e' }],
});
