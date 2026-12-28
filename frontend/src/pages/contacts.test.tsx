import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import type { Contact } from '@/api/types'
import { routes } from '@/routes'
import { fakeBackend, open, tableRows } from '@/test-app'

const contact = (id: number, name: string, values: Partial<Contact> = {}) =>
  ({
    id,
    name,
    status: 'lead',
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    ...values,
  }) as Contact

const PRIYA = contact(1, 'Priya Shah', {
  status: 'customer',
  job_title: 'Director',
  organization_id: 3,
  organization_name: 'Tarn Logistics',
})
const CONTACTS = [
  PRIYA,
  contact(2, 'dev anand', { status: 'qualified', job_title: 'Buyer' }),
  contact(3, 'Émile Roy', { email: 'emile@tarn.example.com' }),
  contact(4, 'Zoe Tarn', { status: 'qualified', phone: '555 0104' }),
]

async function openTable(address = '/contacts', contacts = CONTACTS) {
  const router = createMemoryRouter(routes, { initialEntries: [address] })
  const backend = fakeBackend({ 'GET /contacts': { body: contacts } })
  open(address, router)
  await screen.findByRole('searchbox')
  return { ...backend, address: () => router.state.location.search, router }
}

const names = () => tableRows().map(([name]) => name)
const search = () => screen.getByRole('searchbox', { name: 'Search contacts' }) as HTMLInputElement
const filter = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name} \\d`) })
const sortBy = (name: string) => userEvent.click(within(screen.getByRole('columnheader', { name })).getByRole('button'))

test('contacts are listed by name, with their columns, and blanks shown as a dash', async () => {
  await openTable()
  expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
    'Name',
    'Status',
    'Organization',
    'Job title',
    'Email',
    'Phone',
    'Actions',
  ])
  expect(names()).toEqual(['dev anand', 'Émile Roy', 'Priya Shah', 'Zoe Tarn'])
  expect(tableRows()[2].slice(0, 6)).toEqual(['Priya Shah', 'Customer', 'Tarn Logistics', 'Director', '–', '–'])
  expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort')).toBe('ascending')
})

test('search ignores case, matches any text column, and is kept in the address', async () => {
  const { address } = await openTable()
  await userEvent.type(search(), 'TARN')
  expect(names()).toEqual(['Émile Roy', 'Priya Shah', 'Zoe Tarn'])
  expect(address()).toBe('?search=TARN')
  await userEvent.clear(search())
  await userEvent.type(search(), ' 0104 ')
  expect(names()).toEqual(['Zoe Tarn'])
  await userEvent.clear(search())
  expect(address()).toBe('')
})

test('the status filter works together with search, and shows its counts', async () => {
  const { address } = await openTable()
  const counts = () =>
    within(screen.getByRole('group', { name: 'Status' }))
      .getAllByRole('button')
      .map((each) => each.textContent)
  expect(counts()).toEqual(['All 4', 'Lead 1', 'Qualified 2', 'Customer 1'])
  await userEvent.click(filter('Qualified'))
  expect(names()).toEqual(['dev anand', 'Zoe Tarn'])
  expect(filter('Qualified').getAttribute('aria-pressed')).toBe('true')
  // The counts say what each would show, so they follow the search but not the filter itself.
  await userEvent.type(search(), 'tarn')
  expect(names()).toEqual(['Zoe Tarn'])
  expect(counts()).toEqual(['All 3', 'Lead 1', 'Qualified 1', 'Customer 1'])
  expect(address()).toBe('?search=tarn&status=qualified')
})

test('statuses sort in their own order, and blanks come last both ways', async () => {
  const { address } = await openTable()
  await sortBy('Status')
  expect(names()).toEqual(['Émile Roy', 'dev anand', 'Zoe Tarn', 'Priya Shah'])
  await sortBy('Status')
  expect(names()).toEqual(['Priya Shah', 'dev anand', 'Zoe Tarn', 'Émile Roy'])
  expect(address()).toBe('?sort=-status')
  await sortBy('Job title')
  expect(names().slice(0, 2)).toEqual(['dev anand', 'Priya Shah'])
  await sortBy('Job title')
  expect(names().slice(0, 2)).toEqual(['Priya Shah', 'dev anand'])
})

test('an address opens its view, and Back returns to the one before', async () => {
  const { router } = await openTable('/contacts?search=tarn&status=qualified&sort=-name')
  expect(names()).toEqual(['Zoe Tarn'])
  expect(search().value).toBe('tarn')
  await userEvent.click(filter('All'))
  expect(names()).toEqual(['Zoe Tarn', 'Priya Shah', 'Émile Roy'])
  await waitFor(async () => {
    await router.navigate(-1)
    expect(names()).toEqual(['Zoe Tarn'])
  })
})

test('50 rows to a page', async () => {
  const many = Array.from({ length: 120 }, (_, i) => contact(i + 1, `Person ${String(i + 1).padStart(3, '0')}`))
  const { address } = await openTable('/contacts', many)
  const next = screen.getByRole('button', { name: 'Next page' })
  const previous = screen.getByRole('button', { name: 'Previous page' })
  expect(names()).toHaveLength(50)
  expect(screen.getByText('1 to 50 of 120')).toBeTruthy()
  expect(previous.getAttribute('aria-disabled')).toBe('true')
  await userEvent.click(next)
  await userEvent.click(next)
  expect(names()[0]).toBe('Person 101')
  expect(names()).toHaveLength(20)
  expect(address()).toBe('?page=3')
  await userEvent.click(next)
  expect(address()).toBe('?page=3')
  // A search starts again from the first page.
  await userEvent.type(search(), 'person 00')
  expect(address()).toBe('?search=person+00')
  expect(names()).toHaveLength(9)
})

test('a page past the end shows the last one', async () => {
  await openTable('/contacts?page=9')
  expect(names()).toHaveLength(4)
})

test('a search with no matches says so, and can be cleared', async () => {
  const { address } = await openTable('/contacts?search=nobody&status=lead')
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(names()).toHaveLength(4)
  expect(address()).toBe('')
  expect(search().value).toBe('')
})

test('while loading, after an error, and with no contacts', async () => {
  const { replies } = fakeBackend({ 'GET /contacts': { status: 500, body: {} } })
  open('/contacts')
  expect(screen.getByRole('status').textContent).toBe('Loading contacts…')
  expect((await screen.findByRole('alert')).textContent).toContain("The contacts couldn't be loaded.")
  replies['GET /contacts'] = { body: [] }
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await screen.findByText('No contacts yet.')
  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }))
  expect(screen.getByRole('dialog', { name: 'Add contact' })).toBeTruthy()
})

test('editing starts from what is saved, before the organizations have loaded, and sends only what changed', async () => {
  const { sent, replies } = await openTable()
  replies['GET /organizations'] = () => new Promise(() => {})
  replies['PATCH /contacts/1'] = { body: PRIYA }
  await userEvent.click(screen.getByRole('button', { name: 'Edit Priya Shah' }))
  const form = within(screen.getByRole('dialog', { name: 'Edit contact' }))
  const organization = form.getByLabelText('Organization') as HTMLSelectElement
  expect(organization.selectedOptions[0].textContent).toBe('Tarn Logistics')
  const title = form.getByLabelText('Job title')
  await userEvent.clear(title)
  await userEvent.type(title, 'Owner')
  await userEvent.click(form.getByRole('button', { name: 'Save contact' }))
  expect(await screen.findByText('Contact saved')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(sent.find(({ request }) => request.startsWith('PATCH'))!.body).toEqual({ job_title: 'Owner' })
})

test('deleting names the contact and gives the real counts', async () => {
  const { sent, replies } = await openTable()
  replies['GET /contacts/1/links'] = { body: { deals: 2, activities: 4 } }
  replies['DELETE /contacts/1'] = { status: 204, body: null }
  await userEvent.click(screen.getByRole('button', { name: 'Delete Priya Shah' }))
  const question = await screen.findByRole('dialog', { name: 'Delete Priya Shah?' })
  await within(question).findByText(
    "2 deals will stay, with no main contact. 4 activities will be deleted. This can't be undone.",
  )
  replies['GET /contacts'] = { body: CONTACTS.slice(1) }
  await userEvent.click(within(question).getByRole('button', { name: 'Delete contact' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(names()).not.toContain('Priya Shah')
  expect(await screen.findByText('Contact deleted')).toBeTruthy()
  // A deleted contact's links aren't asked for again.
  expect(sent.filter(({ request }) => request === 'GET /contacts/1/links')).toHaveLength(1)
  await waitFor(() => expect(document.activeElement).toBe(document.getElementById('main')))
})

test('nothing is deleted until the counts are known, and a failed deletion says so', async () => {
  const { replies } = await openTable()
  replies['GET /contacts/1/links'] = { status: 500, body: {} }
  await userEvent.click(screen.getByRole('button', { name: 'Delete Priya Shah' }))
  const question = within(await screen.findByRole('dialog'))
  const confirm = question.getByRole('button', { name: 'Delete contact' }) as HTMLButtonElement
  expect(confirm.disabled).toBe(true)
  await question.findByRole('button', { name: 'Try again' })
  expect(confirm.disabled).toBe(true)
  replies['GET /contacts/1/links'] = { body: { deals: 0, activities: 0 } }
  replies['DELETE /contacts/1'] = { status: 500, body: {} }
  await userEvent.click(question.getByRole('button', { name: 'Try again' }))
  await question.findByText("This can't be undone.")
  await userEvent.click(confirm)
  expect((await question.findByRole('alert')).textContent).toContain("The contact wasn't deleted.")
  await userEvent.click(question.getByRole('button', { name: 'Cancel' }))
  expect(names()).toContain('Priya Shah')
})
