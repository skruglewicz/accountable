const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const upTo = (digits: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: digits })
const [whole, tenths, exact] = [upTo(0), upTo(1), upTo(3)]

/** $48,500 */
export function formatMoney(dollars: number) {
  return money.format(dollars)
}

/** $48K, for the labels on a chart only. */
export function formatShortMoney(dollars: number) {
  if (dollars >= 999_500) return `$${tenths.format(dollars / 1_000_000)}M`
  if (dollars >= 1_000) return `$${whole.format(dollars / 1_000)}K`
  return formatMoney(dollars)
}

/** $12.5K, for the marks along an axis. Not rounded, or marks close together would look the same. */
export function formatAxisMoney(dollars: number) {
  if (dollars >= 1_000_000) return `$${exact.format(dollars / 1_000_000)}M`
  if (dollars >= 1_000) return `$${exact.format(dollars / 1_000)}K`
  return formatMoney(dollars)
}

/** 25 Dec 2026, from a plain date such as 2026-12-25. Reads the text itself, so no time zone can shift the day. */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** 25 Dec 2026, 14:30 in local time, from a moment stored in UTC. */
export function formatMoment(moment: string) {
  const at = new Date(moment)
  const time = [at.getHours(), at.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  return `${at.getDate()} ${MONTHS[at.getMonth()]} ${at.getFullYear()}, ${time}`
}

/** "Today, 09:40", or just the date if it was before today. `today` is a plain date. */
export function formatWhen(moment: string, today: string) {
  const [date, time] = formatMoment(moment).split(', ')
  return date === formatDate(today) ? `Today, ${time}` : date
}

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const monthIndex = (month: string) => Number(month.slice(5, 7)) - 1

/** Dec, from a month such as 2026-12. */
export const monthShort = (month: string) => MONTHS[monthIndex(month)]

/** December, from a month such as 2026-12. */
export const monthName = (month: string) => FULL_MONTHS[monthIndex(month)]

/** "1 deal" or "1,200 deals" */
export function plural(count: number, one: string) {
  return `${whole.format(count)} ${one}${count === 1 ? '' : 's'}`
}

export function lateBy(days: number) {
  return `Late by ${plural(days, 'day')}`
}

export function overdueBy(days: number) {
  return `Overdue by ${plural(days, 'day')}`
}

/** Today on this computer, as a plain date such as 2026-12-25. */
export function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}
