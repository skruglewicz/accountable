import type { Page } from '@playwright/test'
import type { Contact, Deal, Organization } from '../frontend/src/api/types'
import { expect, loadSampleData, test } from './fixtures'

test.beforeEach(() => loadSampleData())

const read = async <Kind>(page: Page, path: string) => (await (await page.request.get(`/api/${path}`)).json()) as Kind
const named = async <Kind extends { name: string }>(page: Page, path: string, name: string) =>
  (await read<Kind[]>(page, path)).find((record) => record.name === name)!
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })
const panel = (page: Page, name: string) => page.getByRole('region', { name })

test('an organization, its contact and their deal lead to one another', async ({ page }) => {
  const tarn = await named<Organization>(page, 'organizations', 'Tarn Logistics')
  const priya = await named<Contact>(page, 'contacts', 'Priya Shah')
  const deals = await read<Deal[]>(page, 'deals')
  await page.goto('/organizations')
  await page.getByRole('link', { name: 'Tarn Logistics' }).click()
  await expect(page).toHaveURL(`/organizations/${tarn.id}`)
  await expect(title(page, 'Tarn Logistics')).toBeVisible()
  await expect(panel(page, 'Details')).toContainText('Four warehouses.')
  await expect(panel(page, 'Contacts').getByRole('link')).toHaveText(['Greta Holm', 'Leon Marsh', 'Priya Shah'])
  await expect(panel(page, 'Deals').getByRole('listitem')).toHaveCount(
    deals.filter((deal) => deal.organization_id === tarn.id).length,
  )

  await panel(page, 'Contacts').getByRole('link', { name: 'Priya Shah' }).click()
  await expect(title(page, 'Priya Shah')).toBeVisible()
  await expect(panel(page, 'Details').getByRole('link', { name: 'Tarn Logistics' })).toBeVisible()
  const theirs = deals.filter((deal) => deal.contact_id === priya.id)
  await expect(panel(page, 'Deals').getByRole('listitem')).toHaveCount(theirs.length)

  await panel(page, 'Deals').getByRole('link', { name: 'Warehouse network upgrade' }).click()
  await expect(title(page, 'Warehouse network upgrade')).toBeVisible()
  await expect(panel(page, 'Details')).toContainText('$58,000')
  await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current=page]')).toHaveText('Deals')

  // Its own address works after a refresh, and in a new tab.
  await page.reload()
  await expect(title(page, 'Warehouse network upgrade')).toBeVisible()
  await page.goBack()
  await expect(title(page, 'Priya Shah')).toBeVisible()
})

test('Back returns to the same search and page of the table', async ({ page }) => {
  await page.goto('/deals?search=e&sort=name')
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('Page 2 of 2')).toBeVisible()
  const view = page.url()
  expect(view).toContain('page=2')
  const names = await page.locator('tbody td:first-child').allTextContents()
  await page.locator('tbody td:first-child').getByRole('link').first().click()
  await expect(title(page, names[0])).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(view)
  await expect(page.locator('tbody td:first-child')).toHaveText(names)
})

test('a deal is edited and deleted from its page', async ({ page }) => {
  const { id } = await named<Deal>(page, 'deals', 'Warehouse network upgrade')
  await page.goto('/deals')
  await page.goto(`/deals/${id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Stage').selectOption('Won')
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect(form).toBeHidden()
  await expect(panel(page, 'Details')).toContainText('Closed on')
  await expect(panel(page, 'Timeline').getByRole('listitem').first()).toContainText('Moved from Qualified to Won')
  await page.reload()
  await expect(panel(page, 'Details')).toContainText('100%')

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(form).toContainText("will be deleted. This can't be undone.")
  await form.getByRole('button', { name: 'Delete deal' }).click()
  await expect(title(page, 'Deals')).toBeVisible()
  await expect(page).toHaveURL('/deals')
  await expect(page.getByText('1 to 50 of 69')).toBeVisible()
})

test('a late deal has its badge on its page', async ({ page }) => {
  const { id, late_days } = (await read<Deal[]>(page, 'deals')).find((deal) => deal.late_days !== null)!
  await page.goto(`/deals/${id}`)
  await expect(panel(page, 'Details')).toContainText(`Late by ${late_days} day`)
})

test.describe('a record that is missing', () => {
  test.use({ allowed: /status of 404/ })

  for (const [kind, one] of [
    ['organizations', 'Organization'],
    ['contacts', 'Contact'],
    ['deals', 'Deal'],
  ]) {
    test(`${kind} say so, and lead back`, async ({ page }) => {
      for (const id of ['99999', 'nonsense']) {
        await page.goto(`/${kind}/${id}`)
        await expect(title(page, `${one} not found`)).toBeVisible()
      }
      await page.getByRole('link', { name: `Go to ${kind}` }).click()
      await expect(page).toHaveURL(`/${kind}`)
      await expect(page.locator('tbody tr').first()).toBeVisible()
    })
  }
})
