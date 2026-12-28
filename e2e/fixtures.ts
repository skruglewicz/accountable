import { test as base, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'

/** Runs a Python file or module on the tests' own database, which playwright.config.ts names in ACCOUNTABLE_DB. */
function python(...args: string[]) {
  if (!process.env.ACCOUNTABLE_E2E_DB) throw new Error('No test database')
  const env = { ...process.env, ACCOUNTABLE_DB: process.env.ACCOUNTABLE_E2E_DB, PYTHONPATH: '.' }
  execFileSync('uv', ['run', '--frozen', '--directory', 'backend', 'python', ...args], { env })
}

export const loadSampleData = () => python('-m', 'app.seed')
export const loadLargeData = () => python('tests/large_data.py')

/** Fails any test whose page reports an error, or asks for something that isn't on this computer. */
export const test = base.extend<{ cleanPage: void; allowed: RegExp }>({
  /** Problems a test causes on purpose. By default there are none. */
  allowed: [/^$/, { option: true }],
  cleanPage: [
    async ({ page, allowed }, use) => {
      const problems: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text())
      })
      page.on('pageerror', (error) => problems.push(String(error)))
      page.on('request', (request) => {
        const { protocol, hostname } = new URL(request.url())
        if (protocol.startsWith('http') && hostname !== '127.0.0.1')
          problems.push(`Asked the internet for ${request.url()}`)
      })
      await use()
      expect(problems.filter((problem) => !allowed.test(problem))).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
