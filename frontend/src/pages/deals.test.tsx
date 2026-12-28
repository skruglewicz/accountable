import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Deal } from '@/api/types'
import { today } from '@/lib/format'
import { fakeBackend, open, tableRows } from '@/test-app'

const deal = (id: number, name: string, values: Partial<Deal> = {}) =>
  ({
    id,
    name,
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    stage: 'New',
    value: 1000,
    probability: 10,
    close_date: '2099-01-01',
    late_days: null,
    ...values,
  }) as Deal

const DEALS = [
  deal(1, 'Payroll', { stage: 'Won', probability: 100, close_date: '2026-03-01' }),
  deal(2, 'Archive', {
    stage: 'Negotiation',
    value: 48500,
    probability: 75,
    contact_id: 7,
    contact_name: 'Priya Shah',
    organization_id: 3,
    organization_name: 'Tarn',
  }),
  deal(3, 'Wi-Fi', { stage: 'Qualified', close_date: '2026-02-01', late_days: 5 }),
  deal(4, 'Tills', { stage: 'Lost', probability: 0, close_date: '2026-12-01' }),
]
const names = () => tableRows().map(([name]) => name)

async function openTable() {
  const backend = fakeBackend({ 'GET /deals': { body: DEALS } })
  open('/deals')
  await screen.findByRole('table')
  return backend
}
const edit = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: `Edit ${name}` }))
  return within(screen.getByRole('dialog', { name: 'Edit deal' }))
}

test('deals are listed by close date, soonest first, with their columns and a late badge', async () => {
  await openTable()
  expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
    'Name',
    'Organization',
    'Main contact',
    'Stage',
    'Value',
    'Probability',
    'Close date',
    'Actions',
  ])
  expect(names()).toEqual(['Wi-Fi', 'Payroll', 'Tills', 'Archive'])
  expect(tableRows()[0][6]).toBe('1 Feb 2026Late by 5 days')
  expect(tableRows()[3].slice(0, 7)).toEqual([
    'Archive',
    'Tarn',
    'Priya Shah',
    'Negotiation',
    '$48,500',
    '75%',
    '1 Jan 2099',
  ])
})

test('stages sort in pipeline order', async () => {
  await openTable()
  await userEvent.click(within(screen.getByRole('columnheader', { name: 'Stage' })).getByRole('button'))
  expect(tableRows().map((cells) => cells[3])).toEqual(['Qualified', 'Negotiation', 'Won', 'Lost'])
})

test('winning a deal in the form dates it today and sends what the form shows', async () => {
  const { sent } = await openTable()
  const form = await edit('Wi-Fi')
  await userEvent.selectOptions(form.getByLabelText(/^Stage/), 'Won')
  expect((form.getByLabelText(/^Closed on/) as HTMLInputElement).value).toBe(today())
  await userEvent.click(form.getByRole('button', { name: 'Save deal' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(sent.find(({ request }) => request === 'PATCH /deals/3')!.body).toEqual({
    stage: 'Won',
    probability: 100,
    close_date: today(),
  })
})

test('reopening a deal in the form needs a new date', async () => {
  const { sent } = await openTable()
  const form = await edit('Tills')
  await userEvent.selectOptions(form.getByLabelText(/^Stage/), 'Proposal')
  const date = form.getByLabelText(/^Expected close date/) as HTMLInputElement
  expect(date.value).toBe('')
  await userEvent.click(form.getByRole('button', { name: 'Save deal' }))
  expect(await form.findByText('Choose a date')).toBeTruthy()
  await userEvent.type(date, '2020-01-01')
  await userEvent.click(form.getByRole('button', { name: 'Save deal' }))
  expect(await form.findByText('Choose today or a later date')).toBeTruthy()
  expect(sent.some(({ request }) => request.startsWith('PATCH'))).toBe(false)
})

test('a main contact and an organization taken away are sent as empty', async () => {
  const { sent } = await openTable()
  const form = await edit('Archive')
  await userEvent.selectOptions(form.getByLabelText('Main contact'), '')
  await userEvent.selectOptions(form.getByLabelText('Organization'), '')
  await userEvent.click(form.getByRole('button', { name: 'Save deal' }))
  await waitFor(() =>
    expect(sent.find(({ request }) => request === 'PATCH /deals/2')?.body).toEqual({
      contact_id: null,
      organization_id: null,
    }),
  )
})
