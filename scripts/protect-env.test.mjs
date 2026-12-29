// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { touchesEnv } from './protect-env.mjs'

const script = fileURLToPath(new URL('protect-env.mjs', import.meta.url))
const runHook = (input) => spawnSync(process.execPath, [script], { input, encoding: 'utf8' })

test.each([
  { file_path: '.env' },
  { file_path: 'C:\\projects\\accountable\\.env' },
  { file_path: '/projects/accountable/.ENV' },
  { notebook_path: 'backend/.env' },
  { command: 'echo KEY=1 >> .env' },
  { command: 'echo KEY=1 >.env' },
  { command: 'Set-Content -Path ".env" -Value 1' },
  { command: 'rm ./.env; ls' },
])('%o is blocked', (input) => {
  expect(touchesEnv(input)).toBe(true)
})

test.each([
  { file_path: '.env.example' },
  { file_path: 'frontend/src/app.tsx', content: 'Copy the key into .env' },
  { file_path: 'docs/my.env' },
  { command: 'node -e "console.log(process.env.PATH)"' },
  { command: 'cat .env.example' },
  {},
])('%o is allowed', (input) => {
  expect(touchesEnv(input)).toBe(false)
})

test('a blocked edit exits with 2 and says why', () => {
  const { status, stderr } = runHook(JSON.stringify({ tool_input: { file_path: '.env' } }))
  expect(status).toBe(2)
  expect(stderr).toMatch(/only the user edits it/)
})

test('any other edit goes ahead quietly', () => {
  const { status, stderr } = runHook(JSON.stringify({ tool_input: { file_path: 'README.md' } }))
  expect(status).toBe(0)
  expect(stderr).toBe('')
})

test('input it cannot read is blocked, not let through', () => {
  expect(runHook('not JSON').status).toBe(2)
})
