import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import type { Activity, Contact, Deal, Organization, StageChange } from '@/api/types'
import { formatMoment } from '@/lib/format'
import { routes } from '@/routes'
import { fakeBackend, open } from '@/test-app'

const TARN = {
  id: 3,
  name: 'Tarn Logistics',
  website: 'https://tarn.example.com',
  industry: 'Logistics',
  notes: 'Four warehouses.\nNight shifts.',
  contacts: 1,
  open_deals: 1,
  open_value: 58000,
} as Organization
const PRIYA = {
  id: 1,
  name: 'Priya Shah',
  status: 'customer',
  email: 'priya@tarn.example.com',
  phone: null,
  job_title: 'Director',
  organization_id: 3,
  organization_name: 'Tarn Logistics',
} as Contact
const LEON = { ...PRIYA, id: 2, name: 'Leon Marsh', organization_id: null, organization_name: null }
const NETWORK = {
  id: 9,
  name: 'Network upgrade',
  organization_id: 3,
  organization_name: 'Tarn Logistics',
  contact_id: 1,
  contact_name: 'Priya Shah',
  stage: 'Qualified',
  value: 58000,
  probability: 25,
  close_date: '2026-12-20',
  late_days: 6,
} as Deal
const OTHER = {
  ...NETWORK,
  id: 10,
  name: 'Unrelated',
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  late_days: null,
}

const CALL: Activity = {
  kind: 'activity',
  id: 5,
  type: 'call',
  description: 'Asked about the start date',
  occurred_at: '2026-12-22T10:00:07Z',
  follow_up_date: '2026-12-24',
  done_at: null,
  overdue_days: 2,
  contact_id: 1,
  contact_name: 'Priya Shah',
  deal_id: null,
  deal_name: null,
}
const CHANGE: StageChange = {
  kind: 'stage_change',
  id: 5,
  from_stage: 'New',
  to_stage: 'Qualified',
  description: 'Moved from New to Qualified',
  occurred_at: '2026-12-21T10:00:00Z',
  deal_id: 9,
  deal_name: 'Network upgrade',
}
const NOTE: Activity = {
  ...CALL,
  id: 4,
  type: 'note',
  description: 'Budget is approved',
  occurred_at: '2026-12-20T10:00:00Z',
  follow_up_date: null,
  overdue_days: null,
  contact_id: null,
  contact_name: null,
  deal_id: 9,
  deal_name: 'Network upgrade',
}

function openRecord(address: string, replies = {}, before: string[] = []) {
  const router = createMemoryRouter(routes, { initialEntries: [...before, address] })
  const backend = fakeBackend({
    'GET /organizations': { body: [TARN] },
    'GET /organizations/3': { body: TARN },
    'GET /contacts': { body: [PRIYA, LEON] },
    'GET /contacts/1': { body: PRIYA },
    'GET /contacts/1/timeline': { body: [CALL, CHANGE, NOTE] },
    'GET /deals': { body: [NETWORK, OTHER] },
    'GET /deals/9': { body: NETWORK },
    'GET /deals/9/timeline': { body: [CHANGE, NOTE] },
    ...replies,
  })
  open(address, router)
  return { ...backend, router }
}

const panel = (name: string) => within(screen.getByRole('region', { name }))
const details = () =>
  Object.fromEntries(
    panel('Details')
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling!.textContent]),
  )
const entries = async () => within(await screen.findByRole('list', { name: 'Timeline' })).getAllByRole('listitem')
const go = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

test("an organization's page shows its details, contacts and deals, and only its own", async () => {
  openRecord('/organizations/3')
  await screen.findByRole('heading', { level: 1, name: 'Tarn Logistics' })
  expect(document.title).toBe('Tarn Logistics · Accountable')
  expect(details()).toMatchObject({
    Industry: 'Logistics',
    Website: 'tarn.example.com',
    Notes: 'Four warehouses.\nNight shifts.',
  })
  await waitFor(() => expect(go('Priya Shah')).toBe('/contacts/1'))
  await waitFor(() => expect(go('Network upgrade')).toBe('/deals/9'))
  expect(screen.queryByText('Leon Marsh')).toBeNull()
  expect(screen.queryByText('Unrelated')).toBeNull()
})

test("a contact's page shows their details, organization and deals", async () => {
  openRecord('/contacts/1')
  await screen.findByRole('heading', { level: 1, name: 'Priya Shah' })
  expect(details()).toEqual({
    Status: 'Customer',
    Organization: 'Tarn Logistics',
    'Job title': 'Director',
    Email: 'priya@tarn.example.com',
    Phone: '–',
  })
  expect(go('Tarn Logistics')).toBe('/organizations/3')
  await waitFor(() =>
    expect(panel('Deals').getByRole('link', { name: 'Network upgrade' }).getAttribute('href')).toBe('/deals/9'),
  )
  expect(panel('Deals').queryByText('Unrelated')).toBeNull()
})

test("a deal's page shows its details, with a badge when it's late", async () => {
  openRecord('/deals/9')
  await screen.findByRole('heading', { level: 1, name: 'Network upgrade' })
  expect(details()).toEqual({
    Stage: 'Qualified',
    Value: '$58,000',
    Probability: '25%',
    'Expected close date': '20 Dec 2026Late by 6 days',
    Organization: 'Tarn Logistics',
    'Main contact': 'Priya Shah',
  })
  expect(go('Priya Shah')).toBe('/contacts/1')
})

test('records with nothing linked say so', async () => {
  openRecord('/organizations/3', { 'GET /contacts': { body: [] }, 'GET /deals': { body: [] } })
  expect(await screen.findByText('No contacts yet.')).toBeTruthy()
  expect(await screen.findByText('No deals yet.')).toBeTruthy()
})

test("a contact's timeline keeps the order it comes in, and names the deal of each deal's entry", async () => {
  openRecord('/contacts/1')
  const [call, change, note] = await entries()
  expect(call.textContent).toContain('Asked about the start date')
  expect(call.textContent).toContain('Call')
  expect(call.textContent).toContain(formatMoment(CALL.occurred_at))
  expect(call.textContent).toContain('Overdue by 2 days')
  expect(within(call).queryByRole('link')).toBeNull()
  expect(change.textContent).toContain('Moved from New to Qualified')
  expect(within(change).getByRole('link', { name: 'Network upgrade' }).getAttribute('href')).toBe('/deals/9')
  expect(within(note).getByRole('link', { name: 'Network upgrade' })).toBeTruthy()
})

test("a deal's own timeline doesn't repeat its name, and stage changes can't be changed", async () => {
  openRecord('/deals/9')
  const [change, note] = await entries()
  expect(within(change).queryAllByRole('link')).toEqual([])
  expect(within(change).queryAllByRole('button')).toEqual([])
  expect(
    within(note)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label')),
  ).toEqual(['Edit Budget is approved', 'Delete Budget is approved'])
})

test('a long timeline starts with its latest 50 entries, and can show them all', async () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ ...NOTE, id: i + 1, description: `Note ${i + 1}` }))
  openRecord('/deals/9', { 'GET /deals/9/timeline': { body: many } })
  expect(await entries()).toHaveLength(50)
  const all = screen.getByRole('button', { name: 'Show all 60 entries' })
  await userEvent.click(all)
  expect(await entries()).toHaveLength(60)
  // The same button puts them away again, so the keyboard keeps its place.
  expect(document.activeElement).toBe(all)
  expect(all.textContent).toBe('Show the latest 50')
})

test('logging an activity sends it for this record', async () => {
  const { sent } = openRecord('/deals/9', {
    'GET /deals/9/timeline': { body: [] },
    'POST /activities': { status: 201, body: NOTE },
  })
  await screen.findByText('No activity yet.')
  await userEvent.click(screen.getAllByRole('button', { name: 'Add activity' }).at(-1)!)
  const form = within(screen.getByRole('dialog', { name: 'Add activity' }))
  await userEvent.click(form.getByRole('button', { name: 'Save activity' }))
  expect(await form.findByText('Enter a description')).toBeTruthy()
  await userEvent.selectOptions(form.getByLabelText(/^Type/), 'Email')
  await userEvent.type(form.getByLabelText(/^Description/), 'Sent the quote')
  await userEvent.type(form.getByLabelText('Follow-up date'), '2099-01-05')
  await userEvent.click(form.getByRole('button', { name: 'Save activity' }))
  expect(await screen.findByText('Activity added')).toBeTruthy()
  const { body } = sent.find(({ request }) => request === 'POST /activities')!
  expect(body).toEqual({
    type: 'email',
    description: 'Sent the quote',
    follow_up_date: '2099-01-05',
    deal_id: 9,
    occurred_at: expect.stringMatching(/Z$/),
  })
})

test('editing an activity sends only what changed', async () => {
  const { sent } = openRecord('/contacts/1', { 'PATCH /activities/5': { body: CALL } })
  await entries()
  await userEvent.click(screen.getByRole('button', { name: 'Edit Asked about the start date' }))
  const form = within(screen.getByRole('dialog', { name: 'Edit activity' }))
  await userEvent.clear(form.getByLabelText('Follow-up date'))
  await userEvent.click(form.getByRole('button', { name: 'Save activity' }))
  expect(await screen.findByText('Activity saved')).toBeTruthy()
  expect(sent.find(({ request }) => request === 'PATCH /activities/5')!.body).toEqual({ follow_up_date: null })
})

test('a follow-up is marked done and not done, and a failure says so', async () => {
  const { sent, replies } = openRecord('/contacts/1', { 'PATCH /activities/5': { body: CALL } })
  await entries()
  replies['GET /contacts/1/timeline'] = { body: [{ ...CALL, done_at: '2026-12-26T09:00:00Z', overdue_days: null }] }
  await userEvent.click(screen.getByRole('button', { name: 'Mark done: Asked about the start date' }))
  const undo = await screen.findByRole('button', { name: 'Mark not done: Asked about the start date' })
  expect(screen.queryByText('Overdue by 2 days')).toBeNull()
  replies['PATCH /activities/5'] = { status: 500, body: {} }
  await userEvent.click(undo)
  expect(await screen.findByText(/The follow-up wasn't changed\./)).toBeTruthy()
  expect(sent.filter(({ request }) => request === 'PATCH /activities/5').map(({ body }) => body)).toEqual([
    { done: true },
    { done: false },
  ])
})

test('deleting an activity asks first, and says its follow-up goes too', async () => {
  const { replies } = openRecord('/contacts/1', { 'DELETE /activities/5': { status: 500, body: {} } })
  await entries()
  await userEvent.click(screen.getByRole('button', { name: 'Delete Asked about the start date' }))
  const question = within(screen.getByRole('dialog', { name: 'Delete this call?' }))
  expect(question.getByText(/Asked about the start date/).textContent).toContain(
    "Its follow-up for 24 Dec 2026 will be deleted too. This can't be undone.",
  )
  await userEvent.click(question.getByRole('button', { name: 'Delete activity' }))
  expect((await question.findByRole('alert')).textContent).toContain("The activity wasn't deleted.")
  replies['DELETE /activities/5'] = { status: 204, body: null }
  replies['GET /contacts/1/timeline'] = { body: [CHANGE] }
  await userEvent.click(question.getByRole('button', { name: 'Delete activity' }))
  expect(await screen.findByText('Activity deleted')).toBeTruthy()
  await waitFor(() => expect(screen.queryByText('Asked about the start date')).toBeNull())
})

test('a record is edited from its page', async () => {
  const { sent, replies } = openRecord('/contacts/1', { 'PATCH /contacts/1': { body: PRIYA } })
  await screen.findByRole('heading', { level: 1, name: 'Priya Shah' })
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  const form = within(screen.getByRole('dialog', { name: 'Edit contact' }))
  await userEvent.type(form.getByLabelText('Phone'), '555 0100')
  replies['GET /contacts/1'] = { body: { ...PRIYA, phone: '555 0100' } }
  await userEvent.click(form.getByRole('button', { name: 'Save contact' }))
  await waitFor(() => expect(details().Phone).toBe('555 0100'))
  expect(sent.find(({ request }) => request === 'PATCH /contacts/1')!.body).toEqual({ phone: '555 0100' })
})

test('deleting a record opens its table, and never asks for the record again', async () => {
  const { sent, router } = openRecord('/contacts/1', {
    'GET /contacts/1/links': { body: { deals: 1, activities: 1 } },
    'DELETE /contacts/1': { status: 204, body: null },
  })
  await screen.findByRole('heading', { level: 1, name: 'Priya Shah' })
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  const question = within(await screen.findByRole('dialog', { name: 'Delete Priya Shah?' }))
  await question.findByText("1 deal will stay, with no main contact. 1 activity will be deleted. This can't be undone.")
  await userEvent.click(question.getByRole('button', { name: 'Delete contact' }))
  await screen.findByRole('heading', { level: 1, name: 'Contacts' })
  expect(router.state.location.pathname).toBe('/contacts')
  expect(
    sent
      .slice(sent.findIndex(({ request }) => request.startsWith('DELETE')))
      .filter(({ request }) => request.startsWith('GET /contacts/1')),
  ).toEqual([])
})

test.each([
  ['/organizations/99', 'Organization not found', 'Go to organizations', '/organizations'],
  ['/contacts/99', 'Contact not found', 'Go to contacts', '/contacts'],
  ['/deals/99', 'Deal not found', 'Go to deals', '/deals'],
  ['/deals/nonsense', 'Deal not found', 'Go to deals', '/deals'],
])('%s says the record is missing', async (address, title, link, to) => {
  const { sent } = openRecord(address, { [`GET ${address}`]: { status: 404, body: { detail: 'Gone' } } })
  await screen.findByRole('heading', { level: 1, name: title })
  expect(go(link)).toBe(to)
  expect(sent.filter(({ request }) => request.endsWith('/timeline'))).toEqual([])
  if (address.endsWith('nonsense')) expect(sent).toEqual([])
})

test('a record that fails to load can be tried again', async () => {
  const { replies } = openRecord('/deals/9', { 'GET /deals/9': { status: 500, body: {} } })
  expect(screen.getByRole('status').textContent).toBe('Loading deal…')
  expect((await screen.findByRole('alert')).textContent).toContain("The deal couldn't be loaded.")
  replies['GET /deals/9'] = { body: NETWORK }
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Network upgrade' })).toBeTruthy()
})

test('names in the tables open their records', async () => {
  openRecord('/deals')
  await screen.findByRole('searchbox')
  expect(go('Network upgrade')).toBe('/deals/9')
  expect(go('Tarn Logistics')).toBe('/organizations/3')
  expect(go('Priya Shah')).toBe('/contacts/1')
})

test("a change made in another window while a form is open isn't undone by saving the form", async () => {
  const { sent, replies } = openRecord('/deals/9', { 'PATCH /deals/9': { body: NETWORK } })
  await screen.findByRole('heading', { level: 1, name: 'Network upgrade' })
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  const form = within(screen.getByRole('dialog', { name: 'Edit deal' }))
  replies['GET /deals/9'] = { body: { ...NETWORK, value: 99000 } }
  act(() => void window.dispatchEvent(new Event('focus')))
  await screen.findByText('$99,000')
  await userEvent.type(form.getByLabelText(/^Name/), ' two')
  await userEvent.click(form.getByRole('button', { name: 'Save deal' }))
  await waitFor(() =>
    expect(sent.find(({ request }) => request === 'PATCH /deals/9')?.body).toEqual({ name: 'Network upgrade two' }),
  )
})
