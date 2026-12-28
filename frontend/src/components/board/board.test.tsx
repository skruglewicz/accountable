import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Deal } from '@/api/types'
import { today } from '@/lib/format'
import type { Stage } from '@/lib/stages'
import { Board } from './board'

// jsdom draws nothing, so every element has no size. Without one, the columns would think no cards are in view.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(150)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600)
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.scrollTo = () => {}
})
afterEach(() => vi.restoreAllMocks())

const deal = (id: number, name: string, stage: Stage, position: number, values: Partial<Deal> = {}) =>
  ({
    id,
    name,
    stage,
    position,
    value: 10000,
    probability: 10,
    close_date: '2027-01-31',
    organization_name: 'Tarn Logistics',
    late_days: null,
    ...values,
  }) as Deal

const DEALS = [
  deal(1, 'Network upgrade', 'New', 0),
  deal(2, 'Help desk', 'New', 1, { late_days: 5 }),
  deal(3, 'Security review', 'Qualified', 0, { probability: 25 }),
  deal(4, 'Old portal', 'Lost', 0, { probability: 0 }),
]

function Address() {
  return <p>At {useLocation().pathname}</p>
}

function openBoard() {
  const onMove = vi.fn()
  const onAdd = vi.fn()
  render(
    <MemoryRouter initialEntries={['/pipeline']}>
      <Routes>
        <Route path="/pipeline" element={<Board deals={DEALS} onMove={onMove} onAdd={onAdd} />} />
        <Route path="*" element={<Address />} />
      </Routes>
    </MemoryRouter>,
  )
  return { onMove, onAdd }
}

const column = (stage: Stage) => within(screen.getByRole('region', { name: stage }))
const card = (name: string) => screen.getByRole('button', { name: new RegExp(name) })

/** Picks a card up, and waits until the board is listening for the next key. */
async function pickUp(name: string) {
  card(name).focus()
  fireEvent.keyDown(card(name), { code: 'Space', key: ' ' })
  await screen.findByText(new RegExp(`^Picked up ${name}`))
  await new Promise((resolve) => setTimeout(resolve))
}

const press = (code: string) => fireEvent.keyDown(document, { code })

test('each column shows its cards, how many and what they are worth', () => {
  openBoard()
  expect(column('New').getByRole('heading').textContent).toBe('New2 deals')
  expect(column('New').getByText('$20,000')).toBeTruthy()
  expect(column('New').getByText('$2,000')).toBeTruthy()
  expect(column('Qualified').getByRole('heading').textContent).toBe('Qualified1 deal')
  expect(column('Qualified').getByRole('button', { name: /Security review/ })).toBeTruthy()
  expect(within(card('Help desk')).getByText(/5 days/)).toBeTruthy()
})

test('a column adds a deal at its own stage', async () => {
  const { onAdd } = openBoard()
  await userEvent.click(screen.getByRole('button', { name: 'Add deal to Proposal' }))
  expect(onAdd).toHaveBeenCalledExactlyOnceWith('Proposal')
})

test.each(['click', 'Enter'])('a card opens its deal by %s', async (how) => {
  openBoard()
  if (how === 'click') await userEvent.click(card('Help desk'))
  else fireEvent.keyDown(card('Help desk'), { key: 'Enter', code: 'Enter' })
  expect(screen.getByText('At /deals/2')).toBeTruthy()
})

test('a card moves to another column by keyboard, saying where it is', async () => {
  const { onMove } = openBoard()
  await pickUp('Network upgrade')
  press('ArrowRight')
  expect(await screen.findByText('Qualified, place 1 of 2.')).toBeTruthy()
  press('Space')
  expect(await screen.findByText('Dropped Network upgrade. Qualified, place 1 of 2.')).toBeTruthy()
  expect(onMove).toHaveBeenCalledExactlyOnceWith({
    dealId: 1,
    stage: 'Qualified',
    beforeId: 3,
    closeDate: undefined,
  })
})

test('a card moves down its own column by keyboard', async () => {
  const { onMove } = openBoard()
  await pickUp('Network upgrade')
  press('ArrowDown')
  press('Space')
  await waitFor(() => expect(onMove).toHaveBeenCalledOnce())
  expect(onMove.mock.calls[0][0]).toMatchObject({ dealId: 1, stage: 'New', beforeId: null })
})

test('a card dropped where it was is not saved', async () => {
  const { onMove } = openBoard()
  await pickUp('Network upgrade')
  press('Space')
  await screen.findByText(/^Dropped Network upgrade/)
  expect(onMove).not.toHaveBeenCalled()
})

test('Escape puts a card back, and the keyboard with it', async () => {
  const { onMove } = openBoard()
  await pickUp('Network upgrade')
  press('ArrowRight')
  press('Escape')
  expect(await screen.findByText('Network upgrade is back where it was.')).toBeTruthy()
  await waitFor(() => expect(document.activeElement).toBe(card('Network upgrade')))
  expect(onMove).not.toHaveBeenCalled()
})

/** Moves the lost deal to New, which asks for its new close date. */
async function reopen() {
  await pickUp('Old portal')
  for (let stage = 0; stage < 5; stage++) press('ArrowLeft')
  press('Space')
  return within(await screen.findByRole('dialog', { name: 'Reopen Old portal?' }))
}

test('reopening a deal needs a close date that is today or later', async () => {
  const { onMove } = openBoard()
  const dialog = await reopen()
  const date = dialog.getByLabelText(/Expected close date/)
  const send = dialog.getByRole('button', { name: 'Reopen deal' })
  await userEvent.click(send)
  expect(dialog.getByText('Choose a new expected close date')).toBeTruthy()
  fireEvent.change(date, { target: { value: '2020-01-01' } })
  await userEvent.click(send)
  expect(dialog.getByText('Choose today or a later date')).toBeTruthy()
  expect(onMove).not.toHaveBeenCalled()
  fireEvent.change(date, { target: { value: today() } })
  await userEvent.click(send)
  expect(onMove).toHaveBeenCalledExactlyOnceWith({ dealId: 4, stage: 'New', beforeId: 1, closeDate: today() })
})

test('canceling a reopening leaves the deal where it was', async () => {
  const { onMove } = openBoard()
  const dialog = await reopen()
  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(column('Lost').getByRole('button', { name: /Old portal/ })).toBeTruthy()
  expect(onMove).not.toHaveBeenCalled()
})
