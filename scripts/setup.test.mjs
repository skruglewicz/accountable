// @vitest-environment node
import { createServer } from 'node:net'
import { expect, test } from 'vitest'
import { missingPackages, nodeProblem, portProblem, uvProblem } from './setup.mjs'

test('an old Node.js is named, with the version needed', () => {
  expect(nodeProblem('v22.11.0')).toMatch(/Node\.js 24 or later.*22\.11\.0/)
})

test.each(['v24.0.0', 'v26.3.1'])('Node.js %s is fine', (version) => {
  expect(nodeProblem(version)).toBeNull()
})

test('a missing uv is reported, with where to get it', () => {
  expect(uvProblem('no-such-command-as-this')).toMatch(/uv is missing.*https:\/\/docs\.astral\.sh\/uv/)
})

test('a program that runs is not reported missing', () => {
  expect(uvProblem(process.execPath)).toBeNull()
})

// Listening on every address has to be noticed too: Windows lets a second program share such a port.
test.each(['127.0.0.1', '0.0.0.0'])('a port taken on %s is named', async (host) => {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, host, resolve))
  const { port } = server.address()
  expect(await portProblem(port)).toContain(`Port ${port} is already in use`)
  await new Promise((resolve) => server.close(resolve))
  expect(await portProblem(port)).toBeNull()
})

const lock = (packages) => ({ packages })

test('packages are missing before the first install', () => {
  expect(missingPackages(lock({ 'node_modules/react': { version: '19.3.1' } }), null)).toBe(true)
})

test('packages are missing when the version wanted has changed', () => {
  const wanted = lock({ 'node_modules/react': { version: '19.3.1' } })
  expect(missingPackages(wanted, lock({ 'node_modules/react': { version: '19.2.0' } }))).toBe(true)
  expect(missingPackages(wanted, lock({ 'node_modules/react': { version: '19.3.1' } }))).toBe(false)
})

test('packages for other kinds of computer are not missing', () => {
  const wanted = lock({ '': {}, frontend: {}, 'node_modules/x-darwin': { version: '1.0.0', optional: true } })
  expect(missingPackages(wanted, lock({}))).toBe(false)
})
