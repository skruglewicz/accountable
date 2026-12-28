import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeBackend, open } from '@/test-app'

const CONTACTS = [{ id: 7, name: 'Priya Shah', organization_id: 3 }]
const ORGANIZATIONS = [{ id: 3, name: 'Tarn Logistics' }]

async function openForm(replies = {}) {
  const backend = fakeBackend({
    'GET /contacts': { body: CONTACTS },
    'GET /organizations': { body: ORGANIZATIONS },
    ...replies,
  })
  open('/')
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  await screen.findByRole('option', { name: 'Priya Shah' })
  await screen.findByRole('option', { name: 'Tarn Logistics' })
  return backend
}

const field = (name: RegExp) => screen.getByLabelText(name) as HTMLInputElement
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save deal' }))

test('errors show beside their fields, and nothing is sent', async () => {
  const { sent } = await openForm()
  await save()
  await waitFor(() => expect(field(/^Name/).getAttribute('aria-invalid')).toBe('true'))
  const message = (input: HTMLElement) => document.getElementById(input.getAttribute('aria-describedby')!)?.textContent
  expect(message(field(/^Name/))).toBe('Enter a name')
  expect(message(field(/^Value/))).toBe('Enter a whole number of dollars, zero or more')
  expect(message(field(/^Expected close date/))).toBe('Choose a date')
  expect(document.activeElement).toBe(field(/^Name/))
  expect(sent.some(({ request }) => request.startsWith('POST'))).toBe(false)
})

test('a stage fills in its probability, and a contact fills in their organization', async () => {
  await openForm()
  await userEvent.selectOptions(field(/^Stage/), 'Proposal')
  expect(field(/^Probability/).value).toBe('50')
  await userEvent.clear(field(/^Probability/))
  await userEvent.type(field(/^Probability/), '65')
  expect(field(/^Probability/).value).toBe('65')
  await userEvent.selectOptions(field(/^Main contact/), 'Priya Shah')
  expect(field(/^Organization/).value).toBe('3')
  await userEvent.selectOptions(field(/^Stage/), 'Won')
  expect(field(/^Probability/).value).toBe('100')
  expect(field(/^Probability/).readOnly).toBe(true)
  expect(field(/^Closed on/).value).not.toBe('')
})

test('looking at another stage loses nothing that was typed', async () => {
  await openForm()
  await userEvent.selectOptions(field(/^Stage/), 'Proposal')
  await userEvent.clear(field(/^Probability/))
  await userEvent.type(field(/^Probability/), '65')
  await userEvent.type(field(/^Expected close date/), '2099-01-31')
  await userEvent.selectOptions(field(/^Stage/), 'Won')
  await userEvent.selectOptions(field(/^Stage/), 'Proposal')
  expect(field(/^Probability/).value).toBe('65')
  expect(field(/^Expected close date/).value).toBe('2099-01-31')
})

async function fillIn() {
  await userEvent.type(field(/^Name/), 'Network upgrade')
  await userEvent.type(field(/^Value/), '$48,500')
  await userEvent.type(field(/^Expected close date/), '2099-01-31')
}

test('a deal is saved, and the form closes', async () => {
  const { sent } = await openForm({ 'POST /deals': { status: 201, body: { id: 1 } } })
  await fillIn()
  await save()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(sent.find(({ request }) => request === 'POST /deals')!.body).toEqual({
    name: 'Network upgrade',
    stage: 'New',
    value: 48500,
    probability: 10,
    close_date: '2099-01-31',
    organization_id: null,
    contact_id: null,
  })
  expect(await screen.findByText('Deal added')).toBeTruthy()
})

test('a failed save keeps the form open, with what was typed and a message', async () => {
  const { replies } = await openForm({ 'POST /deals': { status: 500, body: null } })
  await fillIn()
  await save()
  expect((await screen.findByRole('alert')).textContent).toContain("The deal wasn't saved.")
  expect(field(/^Name/).value).toBe('Network upgrade')

  replies['POST /deals'] = {
    status: 422,
    body: {
      detail: 'Some fields need changing',
      fields: { contact_id: 'That contact no longer exists. Choose another' },
    },
  }
  await save()
  expect(await screen.findByText('That contact no longer exists. Choose another')).toBeTruthy()
  expect(field(/^Value/).value).toBe('$48,500')
})
