import { describe, expect, test } from 'vitest'
import type { Activity } from '@/api/types'
import { byDueDate, compared, isLow, monthSpan, openingSentence, withKept } from './dashboard'

test.each([
  [0, 0, 'No follow-ups are overdue or due today.'],
  [1, 0, 'One follow-up is overdue.'],
  [3, 0, 'Three follow-ups are overdue.'],
  [0, 1, 'One follow-up is due today.'],
  [0, 2, 'Two follow-ups are due today.'],
  [1, 1, 'One follow-up is overdue and one is due today.'],
  [3, 1, 'Three follow-ups are overdue and one is due today.'],
  [1, 4, 'One follow-up is overdue and four are due today.'],
  [10, 11, 'Ten follow-ups are overdue and 11 are due today.'],
])('%i overdue and %i due today', (overdue, dueToday, sentence) => {
  expect(openingSentence(overdue, dueToday)).toBe(sentence)
})

test('this month is compared with the last', () => {
  const money = { show: (amount: number) => `$${amount}`, less: 'less' }
  expect(compared(150, 100, '2026-11', money)).toBe('$50 more than November')
  expect(compared(100, 150, '2026-11', money)).toBe('$50 less than November')
  expect(compared(2, 3, '2026-12', { show: String, less: 'fewer' })).toBe('1 fewer than December')
  expect(compared(0, 0, '2026-01', money)).toBe('Same as January')
})

test('the months are named by their year, or by both ends if they cross into another', () => {
  expect(monthSpan(['2026-01', '2026-06', '2026-12'])).toBe('2026')
  expect(monthSpan(['2026-02', '2026-12', '2027-01'])).toBe('Feb 2026 to Jan 2027')
})

test('a label goes under a low point, so the line never runs through it', () => {
  const low = [36, 24, 64, 43, 74, 74, 80].map((_, i, all) => isLow(all, i))
  expect(low).toEqual([false, true, false, true, false, false, false])
  expect(isLow([10, 20], 0)).toBe(true)
  expect(isLow([20, 10], 1)).toBe(false)
  // Under the line there's no room for it beside the axis.
  expect(isLow([5, 0, 5], 1)).toBe(false)
})

describe('a list that keeps what was marked on it', () => {
  const item = (id: number, follow_up_date: string) => ({ id, follow_up_date }) as Activity
  const [a, b, c] = [item(1, '2026-12-24'), item(2, '2026-12-26'), item(3, '2026-12-26')]

  test('keeps one in its place after it has gone from the saved list', () => {
    expect(withKept([a, c], [b], byDueDate)).toEqual([a, b, c])
  })

  test('shows the saved one, once, if it has come back', () => {
    const changed = { ...b, description: 'New words' }
    expect(withKept([a, changed, c], [b], byDueDate)).toEqual([a, changed, c])
  })
})
