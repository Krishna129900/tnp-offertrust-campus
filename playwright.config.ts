import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
const isExternalUrl = Boolean(process.env.PLAYWRIGHT_BASE_URL);
const systemChromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const useSystemChrome = process.platform === 'win32' && fs.existsSync(systemChromePath);

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    ...(useSystemChrome ? { channel: 'chrome' } : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  ...(isExternalUrl
    ? {}
    : {
        webServer: {
          command: 'npm run start',
          url: 'http://127.0.0.1:3000',
          reuseExistingServer: true,
          timeout: 60_000,
        },
      }),
});
