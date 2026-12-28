import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Activity, DashboardData, StageChange } from '@/api/types'
import { EMPTY_DASHBOARD } from '@/lib/empty-dashboard'
import { fakeBackend, open } from '@/test-app'

const followUp = (id: number, values: Partial<Activity> = {}): Activity => ({
  kind: 'activity',
  id,
  type: 'note',
  description: `Task ${id}`,
  occurred_at: '2026-12-20T10:00:00Z',
  follow_up_date: `2027-01-${10 + id}`,
  done_at: null,
  overdue_days: null,
  contact_id: 1,
  contact_name: 'Priya Shah',
  deal_id: null,
  deal_name: null,
  ...values,
})
const OVERDUE = followUp(1, {
  description: 'Send the quote',
  follow_up_date: '2026-12-21',
  overdue_days: 5,
  contact_id: null,
  contact_name: null,
  deal_id: 9,
  deal_name: 'Network upgrade',
})
const TODAY = followUp(2, { description: 'Confirm the agenda', follow_up_date: '2026-12-26' })
const DONE = followUp(20, {
  description: 'Book a visit',
  follow_up_date: '2026-12-01',
  done_at: '2026-12-22T10:00:00Z',
})
const CHANGE: StageChange = {
  kind: 'stage_change',
  id: 5,
  from_stage: 'New',
  to_stage: 'Qualified',
  description: 'Moved from New to Qualified',
  occurred_at: '2026-12-21T12:00:00Z',
  deal_id: 9,
  deal_name: 'Network upgrade',
}

/** The dashboard on a backend that keeps follow-ups, so marking one moves it from one list to the other. */
function openDashboard(values: Partial<DashboardData> = {}) {
  const data = { ...EMPTY_DASHBOARD, ...values }
  const reply = { body: data as unknown }
  const replies: Parameters<typeof fakeBackend>[0] = { 'GET /dashboard': reply }
  const backend = fakeBackend(replies)
  const serve = (next: Partial<DashboardData>) => (reply.body = Object.assign(data, next))
  open('/')
  return { ...backend, replies, serve }
}

const panel = (name: string) => within(screen.getByRole('region', { name }))
const loaded = () => screen.findByRole('region', { name: 'Follow-ups' })
const box = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name: `Mark done: ${name}` })
const cells = (name: string) =>
  within(panel(name).getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent))

test('it opens with the date and a sentence about the follow-ups', async () => {
  openDashboard({ follow_ups: [OVERDUE, TODAY, followUp(3)] })
  await loaded()
  expect(screen.getByText('One follow-up is overdue and one is due today.')).toBeTruthy()
  expect(screen.getAllByText('26 Dec 2026').length).toBeGreaterThan(0)
})

test('the headline figures compare this month with the last', async () => {
  const months = EMPTY_DASHBOARD.months.map((month, i) =>
    i === 10 ? { ...month, revenue: 132000, deals: 3 } : i === 11 ? { ...month, revenue: 154500, deals: 2 } : month,
  )
  openDashboard({ months, open: { count: 22, value: 991300, expected: 426305 } })
  await loaded()
  const figures = panel('Headline figures')
    .getAllByRole('term')
    .map((term) => term.parentElement!.textContent)
  expect(figures).toEqual([
    'Revenue won this month$154,500$22,500 more than November',
    'Deals won this month21 fewer than November',
    'Open pipeline$991,30022 open deals',
    'Expected revenue$426,305Value times probability',
  ])
  expect(cells('Revenue won by month').slice(-2)).toEqual([
    ['Nov 2026', '$132,000'],
    ['Dec 2026', '$154,500'],
  ])
  expect(cells('Deals won by month').slice(-2)).toEqual([
    ['Nov 2026', '3'],
    ['Dec 2026', '2'],
  ])
})

test('the pipeline and the funnel give every value in words', async () => {
  const stages = EMPTY_DASHBOARD.stages.map((stage, i) => ({
    ...stage,
    value: 1000 * (i + 1),
    expected: 100 * (i + 1),
  }))
  const funnel = EMPTY_DASHBOARD.funnel.map((step, i) => ({ ...step, value: 5000 - 1000 * i, count: 5 - i }))
  openDashboard({ open: { count: 4, value: 10000, expected: 1000 }, stages, funnel })
  await loaded()
  expect(cells('Open pipeline by stage')).toEqual([
    ['New', '$1,000', '$100'],
    ['Qualified', '$2,000', '$200'],
    ['Proposal', '$3,000', '$300'],
    ['Negotiation', '$4,000', '$400'],
  ])
  const steps = panel('Sales funnel')
    .getAllByRole('listitem')
    .map((step) => step.textContent)
  expect(steps[0]).toBe('New$5,0005 deals')
  expect(steps[4]).toBe('Won$1,0001 deal')
})

test('with no records, each part says so, and offers the next step', async () => {
  openDashboard()
  await loaded()
  expect(screen.getByText('No follow-ups are overdue or due today.')).toBeTruthy()
  expect(panel('Revenue won by month').getByText('No deals won in these months.')).toBeTruthy()
  expect(panel('Deals won by month').getByText('No deals won in these months.')).toBeTruthy()
  expect(panel('Open pipeline by stage').getByText('No open deals.')).toBeTruthy()
  expect(panel('Recent activity').getByText('No activity yet.')).toBeTruthy()
  expect(panel('Follow-ups').getByText(/^No follow-ups to do\./)).toBeTruthy()
  await userEvent.click(panel('Sales funnel').getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByRole('dialog', { name: 'Add deal' })).toBeTruthy()
})

test('a follow-up says when it is due, and links to its contact or deal', async () => {
  openDashboard({ follow_ups: [OVERDUE, TODAY, followUp(3)] })
  await loaded()
  const [overdue, today, later] = panel('Follow-ups').getAllByRole('listitem')
  expect(overdue.textContent).toContain('Overdue by 5 days')
  expect(within(overdue).getByRole('link', { name: 'Network upgrade' }).getAttribute('href')).toBe('/deals/9')
  expect(today.textContent).toContain('Today')
  expect(within(today).getByRole('link', { name: 'Priya Shah' }).getAttribute('href')).toBe('/contacts/1')
  expect(later.textContent).toContain('13 Jan 2027')
})

test('the first eight follow-ups show, and the rest when asked for', async () => {
  openDashboard({ follow_ups: Array.from({ length: 11 }, (_, i) => followUp(i + 1)) })
  await loaded()
  expect(panel('Follow-ups').getAllByRole('listitem')).toHaveLength(8)
  await userEvent.click(screen.getByRole('button', { name: 'Show all 11 follow-ups' }))
  expect(panel('Follow-ups').getAllByRole('listitem')).toHaveLength(11)
  await userEvent.click(screen.getByRole('button', { name: 'Show the first 8' }))
  expect(panel('Follow-ups').getAllByRole('listitem')).toHaveLength(8)
})

test('one marked done stays, crossed out, and can be undone there', async () => {
  const { serve, replies, sent } = openDashboard({ follow_ups: [OVERDUE, TODAY] })
  await loaded()
  const done = { ...OVERDUE, done_at: '2026-12-26T10:00:00Z', overdue_days: null }
  replies['PATCH /activities/1'] = { body: done }
  serve({ follow_ups: [TODAY], recently_done: [done] })
  await userEvent.click(box('Send the quote'))
  await waitFor(() => expect(box('Send the quote').checked).toBe(true))
  expect(sent.find(({ request }) => request === 'PATCH /activities/1')?.body).toEqual({ done: true })
  expect(await screen.findByText('One follow-up is due today.')).toBeTruthy()
  const [first] = panel('Follow-ups').getAllByRole('listitem')
  expect(first.textContent).toContain('Send the quote')
  expect(first.textContent).not.toContain('Overdue')

  replies['PATCH /activities/1'] = { body: OVERDUE }
  serve({ follow_ups: [OVERDUE, TODAY], recently_done: [] })
  await userEvent.click(box('Send the quote'))
  await waitFor(() => expect(box('Send the quote').checked).toBe(false))
  expect(panel('Follow-ups').getAllByRole('listitem')).toHaveLength(2)
})

test('one recently done can be marked not done again', async () => {
  const { serve, replies, sent } = openDashboard({ follow_ups: [TODAY], recently_done: [DONE] })
  await loaded()
  await userEvent.click(screen.getByRole('button', { name: 'Recently done' }))
  expect(box('Book a visit').checked).toBe(true)
  const undone = { ...DONE, done_at: null, overdue_days: 25 }
  replies['PATCH /activities/20'] = { body: undone }
  serve({ follow_ups: [undone, TODAY], recently_done: [] })
  await userEvent.click(box('Book a visit'))
  await waitFor(() => expect(box('Book a visit').checked).toBe(false))
  expect(sent.find(({ request }) => request === 'PATCH /activities/20')?.body).toEqual({ done: false })
  await userEvent.click(screen.getByRole('button', { name: 'Back to follow-ups' }))
  expect(
    panel('Follow-ups')
      .getAllByRole('listitem')
      .map((each) => each.textContent),
  ).toEqual([expect.stringContaining('Overdue by 25 days'), expect.stringContaining('Confirm the agenda')])
})

test('a follow-up that could not be saved stays as it was, with a message', async () => {
  const { replies } = openDashboard({ follow_ups: [TODAY] })
  await loaded()
  replies['PATCH /activities/2'] = { status: 404, body: { detail: "That activity doesn't exist." } }
  await userEvent.click(box('Confirm the agenda'))
  expect(await screen.findByText("The follow-up wasn't changed. That activity doesn't exist.")).toBeTruthy()
  expect(box('Confirm the agenda').checked).toBe(false)
})

test('recent activity names the contact or deal of each entry', async () => {
  openDashboard({ recent: [{ ...TODAY, occurred_at: '2026-12-26T09:40:00' }, CHANGE] })
  await loaded()
  const [note, change] = panel('Recent activity').getAllByRole('listitem')
  expect(note.textContent).toContain('Today, 09:40')
  expect(within(note).getByRole('link', { name: 'Priya Shah' })).toBeTruthy()
  expect(change.textContent).toContain('Moved from New to Qualified')
  expect(change.textContent).toContain('21 Dec 2026')
  expect(within(change).getByRole('link', { name: 'Network upgrade' }).getAttribute('href')).toBe('/deals/9')
})

test('the figures refresh when the window regains focus', async () => {
  const { serve } = openDashboard()
  await loaded()
  serve({ follow_ups: [TODAY] })
  act(() => void window.dispatchEvent(new Event('focus')))
  expect(await screen.findByText('One follow-up is due today.')).toBeTruthy()
})

test('one marked done stays, still crossed out, if undoing it fails', async () => {
  const { serve, replies } = openDashboard({ follow_ups: [OVERDUE, TODAY] })
  await loaded()
  const done = { ...OVERDUE, done_at: '2026-12-26T10:00:00Z', overdue_days: null }
  replies['PATCH /activities/1'] = { body: done }
  serve({ follow_ups: [TODAY], recently_done: [done] })
  await userEvent.click(box('Send the quote'))
  await waitFor(() => expect(box('Send the quote').checked).toBe(true))
  replies['PATCH /activities/1'] = { status: 500, body: { detail: 'The disk is full.' } }
  await userEvent.click(box('Send the quote'))
  expect(await screen.findByText(/The disk is full\./)).toBeTruthy()
  expect(box('Send the quote').checked).toBe(true)
})
