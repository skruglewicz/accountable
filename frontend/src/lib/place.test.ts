import { expect, test } from 'vitest'
import { indexAt, step } from './place'

test.each([
  [-50, 0],
  [40, 0],
  [60, 1],
  [160, 1],
  [170, 2],
  [9999, 3],
])('a card whose top edge is at %i lands at place %i', (top, index) => {
  // Three cards, 100, 100 and 50 tall, 10 apart.
  expect(indexAt(top, [100, 100, 50], 10)).toBe(index)
})

test('an empty column has one place', () => {
  expect(indexAt(500, [], 10)).toBe(0)
})

const counts = { New: 3, Qualified: 0, Proposal: 5, Negotiation: 1, Won: 1, Lost: 2 }

test.each([
  ['ArrowDown', { stage: 'New', index: 1 }, { stage: 'New', index: 2 }],
  ['ArrowDown', { stage: 'New', index: 3 }, { stage: 'New', index: 3 }],
  ['ArrowUp', { stage: 'New', index: 1 }, { stage: 'New', index: 0 }],
  ['ArrowUp', { stage: 'New', index: 0 }, { stage: 'New', index: 0 }],
  ['ArrowRight', { stage: 'New', index: 3 }, { stage: 'Qualified', index: 0 }],
  ['ArrowRight', { stage: 'Lost', index: 2 }, { stage: 'Lost', index: 2 }],
  ['ArrowLeft', { stage: 'Qualified', index: 0 }, { stage: 'New', index: 0 }],
  ['ArrowLeft', { stage: 'New', index: 1 }, { stage: 'New', index: 1 }],
  ['Home', { stage: 'Proposal', index: 4 }, { stage: 'Proposal', index: 0 }],
  ['End', { stage: 'Proposal', index: 0 }, { stage: 'Proposal', index: 5 }],
] as const)('%s from %o goes to %o', (key, from, to) => {
  expect(step(key, from, counts)).toEqual(to)
})

test('other keys do nothing', () => {
  expect(step('KeyA', { stage: 'New', index: 1 }, counts)).toBeNull()
})
