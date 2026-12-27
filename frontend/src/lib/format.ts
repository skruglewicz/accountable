const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const thousands = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const millions = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

/** $48,500 */
export function formatMoney(dollars: number) {
  return money.format(dollars)
}

/** $48K, for chart axes only. */
export function formatShortMoney(dollars: number) {
  if (dollars >= 999_500) return `$${millions.format(dollars / 1_000_000)}M`
  if (dollars >= 1_000) return `$${thousands.format(dollars / 1_000)}K`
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

export function lateBy(days: number) {
  return `Late by ${dayCount(days)}`
}

export function overdueBy(days: number) {
  return `Overdue by ${dayCount(days)}`
}

const dayCount = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`

/** Today on this computer, as a plain date such as 2026-12-25. */
export function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}
