import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.SMOKE_PORT || 4187);
const baseURL = 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './src',
  forbidOnly: false,
  reporter: 'list',
  use: { browserName: 'chromium', baseURL },
  webServer: {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    command: 'pnpm run preview --host 127.0.0.1 --strictPort --port ' + port,
    url: baseURL,
    reuseExistingServer: false,
  },
});
