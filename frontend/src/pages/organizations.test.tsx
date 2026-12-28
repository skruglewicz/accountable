import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Organization } from '@/api/types'
import { fakeBackend, open, tableRows } from '@/test-app'

const organization = (id: number, name: string, values: Partial<Organization> = {}) =>
  ({
    id,
    name,
    website: null,
    industry: null,
    notes: null,
    contacts: 0,
    open_deals: 0,
    open_value: 0,
    ...values,
  }) as Organization

const ORGANIZATIONS = [
  organization(1, 'Tarn Logistics', {
    website: 'https://tarn.example.com',
    industry: 'Logistics',
    contacts: 3,
    open_deals: 10,
    open_value: 9500,
  }),
  organization(2, 'Atlas Freight', {
    website: 'http://zebra.example.com/',
    industry: 'Logistics',
    contacts: 2,
    open_deals: 2,
    open_value: 64000,
  }),
  organization(3, 'Lumen & Pike', { contacts: 10 }),
]
const names = () => tableRows().map(([name]) => name)
const sortBy = (name: string) => userEvent.click(within(screen.getByRole('columnheader', { name })).getByRole('button'))

async function openTable() {
  const backend = fakeBackend({ 'GET /organizations': { body: ORGANIZATIONS } })
  open('/organizations')
  await screen.findByRole('table')
  return backend
}

test('organizations are listed by name, with their columns', async () => {
  await openTable()
  expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
    'Name',
    'Industry',
    'Website',
    'Contacts',
    'Open deals',
    'Open value',
    'Actions',
  ])
  expect(names()).toEqual(['Atlas Freight', 'Lumen & Pike', 'Tarn Logistics'])
  expect(tableRows()[2].slice(0, 6)).toEqual(['Tarn Logistics', 'Logistics', 'tarn.example.com', '3', '10', '$9,500'])
  expect(screen.getByRole('link', { name: 'tarn.example.com' }).getAttribute('href')).toBe('https://tarn.example.com')
})

test('numbers sort as numbers, largest first, and websites by what is shown', async () => {
  await openTable()
  await sortBy('Contacts')
  expect(names()).toEqual(['Lumen & Pike', 'Tarn Logistics', 'Atlas Freight'])
  await sortBy('Open value')
  expect(names()).toEqual(['Atlas Freight', 'Tarn Logistics', 'Lumen & Pike'])
  await sortBy('Website')
  expect(names()).toEqual(['Tarn Logistics', 'Atlas Freight', 'Lumen & Pike'])
})

test('search leaves the numbers out', async () => {
  await openTable()
  await userEvent.type(screen.getByRole('searchbox'), '10')
  expect(screen.getByText('No organizations match.')).toBeTruthy()
})

test('an organization is added, with the industries in use suggested', async () => {
  const { sent } = await openTable()
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))
  const form = within(screen.getByRole('dialog', { name: 'Add organization' }))
  const industry = form.getByLabelText('Industry') as HTMLInputElement
  expect([...industry.list!.options].map(({ value }) => value)).toEqual(['Logistics'])
  await userEvent.click(form.getByRole('button', { name: 'Save organization' }))
  expect(await form.findByText('Enter a name')).toBeTruthy()
  await userEvent.type(form.getByLabelText(/^Name/), 'Acme')
  await userEvent.type(industry, 'Farming')
  await userEvent.type(form.getByLabelText('Website'), 'acme.com')
  await userEvent.click(form.getByRole('button', { name: 'Save organization' }))
  expect(await screen.findByText('Organization added')).toBeTruthy()
  expect(sent.find(({ request }) => request.startsWith('POST'))!.body).toEqual({
    name: 'Acme',
    website: 'acme.com',
    industry: 'Farming',
    notes: null,
  })
})
