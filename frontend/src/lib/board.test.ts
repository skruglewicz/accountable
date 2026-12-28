import { expect, test } from 'vitest'
import type { Deal } from '@/api/types'
import { applyMove, columnsOf, openTotals, totalsOf } from './board'

const TODAY = '2026-12-26'

function deal(id: number, values: Partial<Deal> = {}): Deal {
  return {
    id,
    name: `Deal ${id}`,
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    stage: 'New',
    value: 1000,
    probability: 10,
    close_date: '2027-01-31',
    position: id,
    furthest_stage: 'New',
    late_days: null,
    created_at: '',
    updated_at: '',
    ...values,
  }
}

const deals = [
  deal(3),
  deal(1),
  deal(2, { value: 555 }),
  deal(4, { stage: 'Won', probability: 100, close_date: '2026-12-01' }),
]

function order(found: Deal[], stage: Deal['stage']) {
  return columnsOf(found)[stage].map(({ id }) => id)
}

test('each column runs from its top card, and every stage has one', () => {
  expect(order(deals, 'New')).toEqual([1, 2, 3])
  expect(order(deals, 'Won')).toEqual([4])
  expect(order(deals, 'Lost')).toEqual([])
})

test('totals round expected revenue once, at the end', () => {
  // 100 + 55.5 + 100 = 255.5
  expect(totalsOf(columnsOf(deals).New)).toEqual({ count: 3, value: 2555, expected: 256 })
  expect(totalsOf([])).toEqual({ count: 0, value: 0, expected: 0 })
})

test("the board's totals leave out won and lost deals", () => {
  expect(
    openTotals([...deals, deal(5, { stage: 'Lost', probability: 0 }), deal(6, { stage: 'Proposal', probability: 50 })]),
  ).toEqual({
    count: 4,
    value: 3555,
    expected: 756,
  })
})

test.each([
  [1, 3, [2, 1, 3]],
  [3, 1, [3, 1, 2]],
  [1, null, [2, 3, 1]],
  [2, 3, [1, 2, 3]],
])('moving %i above %s within its column changes only the order', (dealId, beforeId, expected) => {
  const after = applyMove(deals, { dealId, stage: 'New', beforeId }, TODAY)
  expect(order(after, 'New')).toEqual(expected)
  expect(totalsOf(columnsOf(after).New)).toEqual(totalsOf(columnsOf(deals).New))
  expect(after.find(({ id }) => id === dealId)).toMatchObject({ probability: 10, close_date: '2027-01-31' })
})

test('winning a deal moves its value between the totals and closes it today', () => {
  const late = deals.map((found) => (found.id === 2 ? { ...found, late_days: 4, close_date: '2026-12-22' } : found))
  const after = applyMove(late, { dealId: 2, stage: 'Won', beforeId: 4 }, TODAY)
  expect(order(after, 'New')).toEqual([1, 3])
  expect(order(after, 'Won')).toEqual([2, 4])
  expect(after.find(({ id }) => id === 2)).toMatchObject({ probability: 100, close_date: TODAY, late_days: null })
  expect(totalsOf(columnsOf(after).Won)).toEqual({ count: 2, value: 1555, expected: 1555 })
  expect(openTotals(after)).toEqual({ count: 2, value: 2000, expected: 200 })
})

test('an open deal keeps its close date, and a reopened one takes the new date', () => {
  expect(
    applyMove(deals, { dealId: 1, stage: 'Proposal', beforeId: null }, TODAY).find(({ id }) => id === 1),
  ).toMatchObject({
    probability: 50,
    close_date: '2027-01-31',
  })
  const move = { dealId: 4, stage: 'Negotiation', beforeId: null, closeDate: '2027-02-01' } as const
  expect(applyMove(deals, move, TODAY).find(({ id }) => id === 4)).toMatchObject({
    probability: 75,
    close_date: '2027-02-01',
  })
})

test('applying a move again, once it has been saved, changes nothing more', () => {
  const move = { dealId: 1, stage: 'Won', beforeId: 4 } as const
  const once = applyMove(deals, move, TODAY)
  expect(applyMove(once, move, TODAY)).toEqual(once)
})

test('a move of a deal that is gone, or next to one that is gone, is safe', () => {
  expect(applyMove(deals, { dealId: 99, stage: 'Won', beforeId: null }, TODAY)).toBe(deals)
  expect(order(applyMove(deals, { dealId: 1, stage: 'New', beforeId: 99 }, TODAY), 'New')).toEqual([2, 3, 1])
})
