import { expect, test } from 'vitest'
import { formatDate, formatMoment, formatMoney, formatShortMoney, lateBy, overdueBy } from './format'

test.each([
  [0, '$0'],
  [950, '$950'],
  [48500, '$48,500'],
  [2223300, '$2,223,300'],
])('money: %d is %s', (value, text) => {
  expect(formatMoney(value)).toBe(text)
})

test.each([
  [0, '$0'],
  [950, '$950'],
  [48000, '$48K'],
  [154500, '$155K'],
  [1200000, '$1.2M'],
])('money on a chart axis: %d is %s', (value, text) => {
  expect(formatShortMoney(value)).toBe(text)
})

test.each([
  ['2026-12-25', '25 Dec 2026'],
  ['2026-09-01', '1 Sep 2026'],
  ['2028-02-29', '29 Feb 2028'],
])('date: %s is %s', (iso, text) => {
  expect(formatDate(iso)).toBe(text)
})

test('a moment is shown in local time', () => {
  const local = new Date(2026, 11, 25, 9, 5)
  expect(formatMoment(local.toISOString())).toBe('25 Dec 2026, 09:05')
})

test('late wording', () => {
  expect(lateBy(1)).toBe('Late by 1 day')
  expect(lateBy(5)).toBe('Late by 5 days')
  expect(overdueBy(1)).toBe('Overdue by 1 day')
  expect(overdueBy(3)).toBe('Overdue by 3 days')
})
