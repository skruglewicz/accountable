import type { Page } from '@playwright/test'
import type { Contact, Deal, Organization } from '../frontend/src/api/types'
import { expect, loadLargeData, loadSampleData, test } from './fixtures'

test.beforeEach(() => loadSampleData())

const rows = (page: Page) => page.locator('tbody tr')
const row = (page: Page, name: string) =>
  rows(page).filter({ has: page.locator('td:first-child').getByText(name, { exact: true }) })
const names = (page: Page) => page.locator('tbody td:first-child').allTextContents()
const sortBy = (page: Page, name: string) => page.getByRole('columnheader', { name }).getByRole('button').click()
const search = (page: Page) => page.getByRole('searchbox')
const read = async <Kind>(page: Page, path: string) => (await (await page.request.get(`/api/${path}`)).json()) as Kind

/** Checks that a column's values are in an order of their own. */
async function expectOrder(page: Page, column: number, order: string[]) {
  await expect
    .poll(async () => {
      const places = (await page.locator(`tbody td:nth-child(${column})`).allTextContents()).map((value) =>
        order.indexOf(value),
      )
      return places.length > 1 && places.every((place, i) => place >= (places[i - 1] ?? 0))
    })
    .toBe(true)
}

async function openTable(page: Page, address: string) {
  await page.goto(address)
  await expect(rows(page).first()).toBeVisible()
}

test('an organization is added, found, sorted, edited and deleted', async ({ page }) => {
  await openTable(page, '/organizations')
  await expect(page.getByRole('columnheader')).toHaveText([
    'Name',
    'Industry',
    'Website',
    'Contacts',
    'Open deals',
    'Open value',
    'Actions',
  ])
  await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending')
  expect(await names(page)).toEqual(
    (await read<Organization[]>(page, 'organizations')).map(({ name }) => name).sort((a, b) => a.localeCompare(b)),
  )

  await page.getByRole('button', { name: 'Add organization' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').fill('Zephyr Kites')
  await form.getByLabel('Website').fill('zephyr.example.com')
  await form.getByRole('button', { name: 'Save organization' }).click()
  await expect(page.getByText('Organization added')).toBeVisible()
  await page.reload()
  await search(page).fill('ZEPHYR')
  await expect(rows(page)).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'zephyr.example.com' })).toHaveAttribute(
    'href',
    'https://zephyr.example.com',
  )

  await search(page).fill('')
  await sortBy(page, 'Industry')
  await expect(rows(page).last()).toContainText('Zephyr Kites')
  await sortBy(page, 'Industry')
  await expect(page.getByRole('columnheader', { name: 'Industry' })).toHaveAttribute('aria-sort', 'descending')
  await expect(rows(page).last()).toContainText('Zephyr Kites')

  await page.getByRole('button', { name: 'Edit Zephyr Kites' }).click()
  await form.getByLabel('Industry').fill('Toys')
  await form.getByRole('button', { name: 'Save organization' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(row(page, 'Zephyr Kites')).toContainText('Toys')

  // Its three contacts and its deals stay, and lose the link.
  const tarn = (await read<Organization[]>(page, 'organizations')).find(({ name }) => name === 'Tarn Logistics')!
  const { deals } = await read<{ deals: number }>(page, `organizations/${tarn.id}/links`)
  await page.getByRole('button', { name: 'Delete Tarn Logistics' }).click()
  const question = page.getByRole('dialog', { name: 'Delete Tarn Logistics?' })
  await expect(question).toContainText(
    `3 contacts and ${deals} deals will stay, with no organization. This can't be undone.`,
  )
  await question.getByRole('button', { name: 'Cancel' }).click()
  await expect(row(page, 'Tarn Logistics')).toBeVisible()
  await page.getByRole('button', { name: 'Delete Tarn Logistics' }).click()
  await question.getByRole('button', { name: 'Delete organization' }).click()
  await expect(row(page, 'Tarn Logistics')).toHaveCount(0)
  await page.reload()
  await expect(rows(page)).toHaveCount(25)
  await expect(row(page, 'Tarn Logistics')).toHaveCount(0)
  await openTable(page, '/contacts?search=priya+shah')
  await expect(row(page, 'Priya Shah').locator('td').nth(2)).toHaveText('–')
})

test('a contact is added, found, sorted, edited and deleted', async ({ page }) => {
  await openTable(page, '/contacts')
  await expect(page.getByRole('columnheader')).toHaveText([
    'Name',
    'Status',
    'Organization',
    'Job title',
    'Email',
    'Phone',
    'Actions',
  ])
  await page.getByRole('button', { name: 'Add contact' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByLabel('Status')).toHaveValue('lead')
  await form.getByLabel('Name').fill('Aaron Able')
  await form.getByLabel('Email').fill('aaron@example.com')
  await form.getByLabel('Organization').selectOption({ label: 'Atlas Freight' })
  await form.getByRole('button', { name: 'Save contact' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(rows(page).first()).toContainText('Aaron AbleLeadAtlas Freight–aaron@example.com–')

  await page.getByRole('button', { name: 'Edit Aaron Able' }).click()
  await expect(form.getByLabel('Organization').locator('option:checked')).toHaveText('Atlas Freight')
  await form.getByLabel('Status').selectOption('Qualified')
  await form.getByLabel('Email').fill('')
  await form.getByRole('button', { name: 'Save contact' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(rows(page).first()).toContainText('Aaron AbleQualifiedAtlas Freight–––')
  await sortBy(page, 'Status')
  await expectOrder(page, 2, ['Lead', 'Qualified', 'Customer'])

  await openTable(page, '/contacts?search=priya+shah')
  const [priya] = (await read<Contact[]>(page, 'contacts')).filter(({ name }) => name === 'Priya Shah')
  const links = await read<{ deals: number; activities: number }>(page, `contacts/${priya.id}/links`)
  await page.getByRole('button', { name: 'Delete Priya Shah' }).click()
  expect(links.activities).toBe(1)
  await expect(form).toContainText(
    `${links.deals} deals will stay, with no main contact. 1 activity will be deleted. This can't be undone.`,
  )
  await form.getByRole('button', { name: 'Delete contact' }).click()
  await expect(page.getByText('No contacts match.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('No contacts match.')).toBeVisible()
  const deals = await read<Deal[]>(page, 'deals')
  expect(deals).toHaveLength(70)
  expect(deals.filter(({ contact_id }) => contact_id === priya.id)).toEqual([])
})

test('a deal is added, found, sorted, edited and deleted', async ({ page }) => {
  await openTable(page, '/deals')
  await expect(page.getByRole('columnheader')).toHaveText([
    'Name',
    'Organization',
    'Main contact',
    'Stage',
    'Value',
    'Probability',
    'Close date',
    'Actions',
  ])
  await expect(page.getByRole('columnheader', { name: 'Close date' })).toHaveAttribute('aria-sort', 'ascending')
  const byDate = (await read<Deal[]>(page, 'deals')).sort(
    (a, b) => a.close_date.localeCompare(b.close_date) || a.name.localeCompare(b.name),
  )
  expect(await names(page)).toEqual(byDate.slice(0, 50).map(({ name }) => name))

  await page.getByRole('main').getByRole('button', { name: 'Add deal' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').fill('Kite telemetry')
  await form.getByLabel('Value').fill('99000')
  await form.getByLabel('Expected close date').fill('2099-01-31')
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await sortBy(page, 'Value')
  await expect(rows(page).first()).toContainText('Kite telemetry––New$99,00010%31 Jan 2099')

  await page.getByRole('button', { name: 'Edit Kite telemetry' }).click()
  await form.getByLabel('Stage').selectOption('Negotiation')
  await expect(form.getByLabel('Probability')).toHaveValue('75')
  await form.getByLabel('Probability').fill('80')
  await form.getByLabel('Main contact').selectOption({ label: 'Priya Shah' })
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(rows(page).first()).toContainText(
    'Kite telemetryTarn LogisticsPriya ShahNegotiation$99,00080%31 Jan 2099',
  )

  await sortBy(page, 'Stage')
  await expectOrder(page, 4, ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])

  await search(page).fill('kite')
  await page.getByRole('button', { name: 'Delete Kite telemetry' }).click()
  await expect(form).toContainText("1 stage change will be deleted. This can't be undone.")
  await form.getByRole('button', { name: 'Delete deal' }).click()
  await expect(page.getByText('No deals match.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await page.reload()
  await expect(page.getByText('1 to 50 of 70')).toBeVisible()
})

test('late deals have a badge in the table', async ({ page }) => {
  await openTable(page, '/deals?sort=-close_date')
  const late = (await read<Deal[]>(page, 'deals')).filter(({ late_days }) => late_days !== null)
  expect(late.length).toBeGreaterThanOrEqual(4)
  for (const { name, late_days } of late) {
    await search(page).fill(name)
    await expect(row(page, name)).toContainText(`Late by ${late_days} day`)
  }
})

test('the status filter shows its counts and works together with search', async ({ page }) => {
  await openTable(page, '/contacts')
  const contacts = await read<Contact[]>(page, 'contacts')
  const filter = page.getByRole('group', { name: 'Status' }).getByRole('button')
  const count = (status: string) => contacts.filter((each) => each.status === status).length
  await expect(filter).toHaveText([
    `All ${contacts.length}`,
    `Lead ${count('lead')}`,
    `Qualified ${count('qualified')}`,
    `Customer ${count('customer')}`,
  ])
  await filter.filter({ hasText: 'Lead' }).click()
  await expect(rows(page)).toHaveCount(count('lead'))
  await search(page).fill('manager')
  const managers = contacts.filter(
    ({ status, job_title }) => status === 'lead' && job_title?.toLowerCase().includes('manager'),
  )
  await expect(rows(page)).toHaveCount(managers.length)
  await page.reload()
  await expect(rows(page)).toHaveCount(managers.length)
  await expect(filter.filter({ hasText: 'Lead' })).toHaveAttribute('aria-pressed', 'true')
})

test('choices made faster than the table is drawn are all kept', async ({ page }) => {
  await openTable(page, '/contacts')
  await page.evaluate(() => {
    const button = (name: string) =>
      [...document.querySelectorAll('button')].find((each) => each.innerText.startsWith(name))!
    const [lead, email] = [button('Lead'), button('Email')]
    lead.click()
    email.click()
  })
  await expect(page).toHaveURL('/contacts?status=lead&sort=email')
})

test('typing in the middle of a search keeps the cursor where it is', async ({ page }) => {
  await openTable(page, '/contacts')
  await search(page).pressSequentially('pra shah')
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft')
  await page.keyboard.type('iy')
  await expect(search(page)).toHaveValue('priya shah')
  await expect(rows(page)).toHaveCount(1)
  // However much was typed, Back is one step.
  await page.getByRole('link', { name: 'Deals' }).click()
  await page.goBack()
  await expect(search(page)).toHaveValue('priya shah')
})

test('50 rows to a page, and Back returns to the same view, scrolled to the same place', async ({ page }) => {
  loadLargeData()
  await openTable(page, '/contacts')
  await expect(rows(page)).toHaveCount(50)
  await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'Lead' }).click()
  await sortBy(page, 'Email')
  await search(page).fill('person')
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('51 to 100 of 333')).toBeVisible()
  // A new page of rows starts at its top.
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await expect(page).toHaveURL('/contacts?search=person&status=lead&sort=email&page=2')

  const before = await names(page)
  await page.evaluate(() => window.scrollTo(0, 600))
  // Clicked from here, because the test's own click would scroll up to the menu first.
  await page.getByRole('link', { name: 'Pipeline' }).evaluate((link: HTMLElement) => link.click())
  await expect(page.locator('[data-deal]').first()).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/contacts?search=person&status=lead&sort=email&page=2')
  expect(await names(page)).toEqual(before)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600)
  await page.goBack()
  await expect(page.getByText('1 to 50 of 333')).toBeVisible()
})
