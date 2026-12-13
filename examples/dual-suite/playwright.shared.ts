import type { PlaywrightTestConfig } from '@playwright/test';

const port = Number(process.env.SMOKE_PORT || 4187);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid SMOKE_PORT');
const baseURL = 'http://127.0.0.1:' + port;

export const shared: PlaywrightTestConfig = {
  reporter: 'list',
  use: { browserName: 'chromium', baseURL },
  webServer: {
    cwd: process.cwd(),
    command: 'pnpm run preview --host 127.0.0.1 --strictPort --port ' + port,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
};
