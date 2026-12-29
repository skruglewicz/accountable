// @vitest-environment node
import { expect, test, vi } from 'vitest'
import { failedChecks, problemsFound } from './check-on-stop.mjs'

const output = [
  '[eslint] app.tsx: missing dependency',
  '[eslint] npm run check:static:eslint exited with code 1',
  '[ruff] All checks passed!',
  '[ruff] npm run check:static:ruff exited with code 0',
].join('\n')

const passing = () => ({ status: 0, stdout: '', stderr: '' })
const failing = () => ({ status: 1, stdout: output, stderr: '' })

test('the agent can stop when the checks pass', () => {
  expect(problemsFound({ stop_hook_active: false }, passing)).toBeNull()
})

test('a failure is sent back to the agent', () => {
  expect(problemsFound({ stop_hook_active: false }, failing)).toContain('app.tsx: missing dependency')
})

test('the agent is sent back only once', () => {
  const runChecks = vi.fn(failing)
  expect(problemsFound({ stop_hook_active: true }, runChecks)).toBeNull()
  expect(runChecks).not.toHaveBeenCalled()
})

test('checks that could not start are reported', () => {
  const broken = () => ({ status: null, stdout: null, stderr: null, error: new Error('spawn failed') })
  expect(problemsFound({}, broken)).toContain('spawn failed')
})

test('only the checks that failed are kept', () => {
  const kept = failedChecks(output)
  expect(kept).toContain('[eslint] app.tsx')
  expect(kept).not.toContain('[ruff]')
})

test('everything is kept when no check is named as failing', () => {
  expect(failedChecks('uv is missing.')).toBe('uv is missing.')
})
