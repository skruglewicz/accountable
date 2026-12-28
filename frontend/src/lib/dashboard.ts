import type { Activity } from '@/api/types'
import { monthName, monthShort } from './format'

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** The line the dashboard opens with, about the follow-ups that need doing now. */
export function openingSentence(overdue: number, dueToday: number) {
  if (!overdue && !dueToday) return 'No follow-ups are overdue or due today.'
  const [first, second] = [
    { count: overdue, state: 'overdue' },
    { count: dueToday, state: 'due today' },
  ].filter(({ count }) => count)
  const number = (count: number) => WORDS[count] ?? String(count)
  const are = (count: number) => (count === 1 ? 'is' : 'are')
  const start = `${number(first.count)} follow-up${first.count === 1 ? '' : 's'} ${are(first.count)} ${first.state}`
  const rest = second ? ` and ${number(second.count)} ${are(second.count)} ${second.state}` : ''
  return `${start[0].toUpperCase()}${start.slice(1)}${rest}.`
}

/** "$22,500 more than November" */
export function compared(
  now: number,
  before: number,
  lastMonth: string,
  { show, less }: { show: (amount: number) => string; less: string },
) {
  if (now === before) return `Same as ${monthName(lastMonth)}`
  return `${show(Math.abs(now - before))} ${now > before ? 'more' : less} than ${monthName(lastMonth)}`
}

/** "2026", or "Feb 2026 to Jan 2027". */
export function monthSpan(months: string[]) {
  const [first, last] = [months[0], months[months.length - 1]]
  const year = (month: string) => month.slice(0, 4)
  if (year(first) === year(last)) return year(first)
  return `${monthShort(first)} ${year(first)} to ${monthShort(last)} ${year(last)}`
}

/** Whether a point on a line is a dip, with room for its label underneath. */
export function isLow(values: number[], at: number) {
  const [before = Infinity, value, after = -Infinity] = [values[at - 1], values[at], values[at + 1]]
  return value < before && value < after && value > Math.max(...values) / 10
}

/**
 * A saved list, with those marked on this page kept in their places after they've gone from it. That way a follow-up
 * marked done can be seen, and undone, until the page is left.
 */
export function withKept(saved: Activity[], marked: Activity[], order: (a: Activity, b: Activity) => number) {
  const ids = new Set(saved.map(({ id }) => id))
  return [...saved, ...marked.filter(({ id }) => !ids.has(id))].sort(order)
}

/** Soonest first, the same as the backend. */
export function byDueDate(a: Activity, b: Activity) {
  return a.follow_up_date!.localeCompare(b.follow_up_date!) || a.id - b.id
}

/** Latest first, the same as the backend. */
export function byDoneAt(a: Activity, b: Activity) {
  return Date.parse(b.done_at!) - Date.parse(a.done_at!) || b.id - a.id
}
