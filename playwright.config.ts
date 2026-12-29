import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// A new temporary database for each run, and ports of its own, so the tests never touch the real data.
// This file is read again by each worker, which gets the first reading's choice from the environment.
process.env.ACCOUNTABLE_DB = process.env.ACCOUNTABLE_E2E_DB ??= join(
  mkdtempSync(join(tmpdir(), 'accountable-e2e-')),
  'accountable.db',
)
process.env.ACCOUNTABLE_API_PORT = '8010'
process.env.ACCOUNTABLE_WEB_PORT = '5183'
const address = 'http://127.0.0.1:5183'

export default defineConfig({
  testDir: 'e2e',
  // The tests share one database, so they run one at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  // CI uploads the report when a test fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: address, channel: 'chrome', viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure' },
  webServer: [
    // Asking for the backend through the frontend shows that the two are connected.
    { command: 'npm run dev:api', url: 'http://127.0.0.1:8010/api/openapi.json', stdout: 'pipe' },
    { command: 'npm run dev:web', url: `${address}/api/openapi.json`, stdout: 'ignore' },
  ],
})
