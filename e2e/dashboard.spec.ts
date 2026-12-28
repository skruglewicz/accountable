import type { Page } from '@playwright/test'
import type { Contact, DashboardData, Deal } from '../frontend/src/api/types'
import { openingSentence } from '../frontend/src/lib/dashboard'
import { formatDate, formatMoney, plural } from '../frontend/src/lib/format'
import { expect, loadSampleData, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  loadSampleData()
  await page.goto('/')
  await expect(panel(page, 'Follow-ups')).toBeVisible()
})

const panel = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
/** By the menu, since a deal can be called something like "Dashboard" too. */
const goTo = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
const followUps = (page: Page) => panel(page, 'Follow-ups').getByRole('listitem')
const figure = (page: Page, name: string) =>
  panel(page, 'Headline figures')
    .locator('div')
    .filter({ has: page.getByText(name, { exact: true }) })
    .getByRole('definition')
const read = async <Kind>(page: Page, path: string) => (await (await page.request.get(`/api/${path}`)).json()) as Kind

/** A plain date this many days from today. */
function day(from: number) {
  const date = new Date()
  date.setDate(date.getDate() + from)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

async function follow(page: Page, description: string, date: string) {
  const [{ id }] = await read<Contact[]>(page, 'contacts')
  const reply = await page.request.post('/api/activities', {
    data: { type: 'call', description, contact_id: id, follow_up_date: date },
  })
  expect(reply.status()).toBe(201)
}

test('it opens with the sentence, and the charts are drawn', async ({ page }) => {
  const data = await read<DashboardData>(page, 'dashboard')
  const overdue = data.follow_ups.filter(({ overdue_days }) => overdue_days).length
  const dueToday = data.follow_ups.filter(({ follow_up_date }) => follow_up_date === data.today).length
  expect(overdue).toBeGreaterThan(0)
  await expect(page.getByText(openingSentence(overdue, dueToday))).toBeVisible()
  await expect(panel(page, 'Revenue won by month').locator('.recharts-line-curve')).toHaveCount(1)
  await expect(panel(page, 'Revenue won by month').locator('circle')).toHaveCount(12)
  const wins = data.months.reduce((sum, { deals }) => sum + deals, 0)
  await expect(panel(page, 'Deals won by month').locator('rect.fill-midnight')).toHaveCount(wins)
  await expect(panel(page, 'Sales funnel').getByRole('listitem')).toHaveCount(5)
})

test('winning a deal changes the figures, the charts and recent activity', async ({ page }) => {
  const before = await read<DashboardData>(page, 'dashboard')
  const deal = (await read<Deal[]>(page, 'deals')).find(({ stage }) => stage === 'Negotiation')!
  const now = before.months[11]

  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Stage').selectOption('Won')
  await page.getByRole('dialog').getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await goTo(page, 'Dashboard')

  await expect(figure(page, 'Revenue won this month').first()).toHaveText(formatMoney(now.revenue + deal.value))
  await expect(figure(page, 'Deals won this month').first()).toHaveText(String(now.deals + 1))
  await expect(figure(page, 'Open pipeline').first()).toHaveText(formatMoney(before.open.value - deal.value))
  await expect(panel(page, 'Revenue won by month').getByRole('row').last()).toContainText(
    formatMoney(now.revenue + deal.value),
  )
  await expect(panel(page, 'Deals won by month').getByRole('row').last()).toContainText(String(now.deals + 1))
  const won = before.funnel[4]
  await expect(panel(page, 'Sales funnel').getByRole('listitem').last()).toHaveText(
    `Won${formatMoney(won.value + deal.value)}${plural(won.count + 1, 'deal')}`,
  )
  const latest = panel(page, 'Recent activity').getByRole('listitem').first()
  await expect(latest).toContainText('Moved from Negotiation to Won')
  await expect(latest).toContainText('Today, ')
  await expect(latest.getByRole('link')).toHaveText(deal.name)
})

test('the board and the dashboard show the same open pipeline and expected revenue', async ({ page }) => {
  const [pipeline, expected] = [
    await figure(page, 'Open pipeline').first().innerText(),
    await figure(page, 'Expected revenue').first().innerText(),
  ]
  await goTo(page, 'Pipeline')
  const totals = page.getByLabel('Open deals')
  await expect(totals).toContainText(`Total value${pipeline}`)
  await expect(totals).toContainText(`Expected revenue${expected}`)
})

test('pointing at a month gives its exact amount', async ({ page }) => {
  const { months } = await read<DashboardData>(page, 'dashboard')
  await panel(page, 'Revenue won by month').locator('circle').nth(3).hover()
  await expect(panel(page, 'Revenue won by month').locator('.recharts-tooltip-wrapper')).toContainText(
    formatMoney(months[3].revenue),
  )
})

test('the first eight follow-ups show, and the rest when asked for', async ({ page }) => {
  const { follow_ups } = await read<DashboardData>(page, 'dashboard')
  expect(follow_ups.length).toBeGreaterThan(8)
  await expect(followUps(page)).toHaveCount(8)
  await page.getByRole('button', { name: `Show all ${follow_ups.length} follow-ups` }).click()
  await expect(followUps(page)).toHaveCount(follow_ups.length)
  for (const [i, { description }] of follow_ups.entries())
    await expect(followUps(page).nth(i)).toContainText(description)
})

test('a new follow-up appears in its place, and links to its contact', async ({ page }) => {
  await follow(page, 'Ask about the lease', '2020-01-01')
  await page.reload()
  await expect(followUps(page).first()).toContainText('Ask about the lease')
  await expect(followUps(page).first()).toContainText('Overdue by')
  await followUps(page).first().getByRole('link').click()
  await expect(page).toHaveURL(/\/contacts\/\d+$/)
})

test('one marked done stays crossed out until you leave, then can be undone from "Recently done"', async ({ page }) => {
  await follow(page, 'Ask about the lease', day(0))
  await page.reload()
  const box = page.getByRole('checkbox', { name: 'Mark done: Ask about the lease' })
  const places = await followUps(page).allInnerTexts()
  await box.click()
  await expect(box).toBeChecked()
  await expect(page.getByText('Ask about the lease', { exact: true }).first()).toHaveCSS(
    'text-decoration-line',
    'line-through',
  )
  // The others stay where they are, and coming back to the window doesn't take it away.
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(followUps(page)).toHaveCount(places.length)
  await expect(box).toBeChecked()

  await goTo(page, 'Deals')
  await goTo(page, 'Dashboard')
  await expect(followUps(page).first()).toBeVisible()
  await expect(box).toHaveCount(0)

  await page.getByRole('button', { name: 'Recently done' }).click()
  await expect(panel(page, 'Recently done').getByRole('listitem').first()).toContainText('Ask about the lease')
  await box.click()
  await expect(box).not.toBeChecked()
  await page.getByRole('button', { name: 'Back to follow-ups' }).click()
  await expect(followUps(page).filter({ hasText: 'Ask about the lease' })).toContainText('Today')
  await page.reload()
  await expect(followUps(page).filter({ hasText: 'Ask about the lease' })).toContainText('Today')
})

test('a change made elsewhere shows when the window regains focus', async ({ page }) => {
  await follow(page, 'Ask about the lease', '2020-01-01')
  await expect(page.getByText('Ask about the lease')).toHaveCount(0)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(followUps(page).first()).toContainText('Ask about the lease')
})

test('the date at the top is today', async ({ page }) => {
  await expect(
    page
      .getByRole('main')
      .getByText(formatDate(day(0)), { exact: true })
      .first(),
  ).toBeVisible()
})
