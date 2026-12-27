import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeBackend, open } from '@/test-app'

test('the board says when it is loading', async () => {
  fakeBackend({ 'GET /deals': () => new Promise(() => {}) })
  open('/pipeline')
  expect((await screen.findByRole('status')).textContent).toBe('Loading deals…')
})

test('a board that fails to load can be tried again', async () => {
  const { replies } = fakeBackend({ 'GET /deals': { status: 500, body: {} } })
  open('/pipeline')
  expect((await screen.findByRole('alert')).textContent).toContain("The deals couldn't be loaded.")
  replies['GET /deals'] = { body: [] }
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('No deals yet.')).toBeTruthy()
})

test('an empty board offers to add a deal', async () => {
  fakeBackend()
  open('/pipeline')
  await screen.findByText('No deals yet.')
  await userEvent.click(screen.getAllByRole('button', { name: 'Add deal' }).at(-1)!)
  expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeTruthy()
})
