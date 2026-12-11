import { defineConfig } from '@playwright/test'

const BASE_URL = 'http://127.0.0.1:3010'

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.E2E_CHROME_PATH },
  },
  webServer: process.env.E2E_SERVERS_RUNNING
    ? undefined
    : { command: 'npm run start', url: BASE_URL, reuseExistingServer: true, timeout: 120_000 },
})
