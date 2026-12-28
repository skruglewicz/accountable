import { EMPTY_DASHBOARD } from '../frontend/src/lib/empty-dashboard'
import { expect, test } from './fixtures'

test.use({ allowed: /status of 500/ })

const PAGES = [
  ['/', 'dashboard', 'Add deal'],
  ['/organizations', 'organizations', 'Add organization'],
  ['/contacts', 'contacts', 'Add contact'],
  ['/deals', 'deals', 'Add deal'],
  ['/pipeline', 'deals', 'Add deal'],
]

for (const [address, what, add] of PAGES) {
  test(`${address} while loading, after an error, and when empty`, async ({ page }) => {
    const main = page.getByRole('main')
    let answer = () => {}
    const asked = new Promise<void>((done) => (answer = done))
    await page.route(`**/api/${what}`, async (route) => {
      await asked
      await route.fulfill({ status: 500, json: null })
    })
    await page.goto(address)
    await expect(main.getByText(`Loading ${what}`)).toBeVisible()
    answer()
    await expect(main.getByRole('alert')).toContainText(`The ${what} couldn't be loaded.`, { timeout: 10_000 })
    await page.unroute(`**/api/${what}`)
    await page.route(`**/api/${what}`, (route) => route.fulfill({ json: what === 'dashboard' ? EMPTY_DASHBOARD : [] }))
    await main.getByRole('button', { name: 'Try again' }).click()
    await expect(main.getByText(`No ${what === 'dashboard' ? 'deals' : what} yet.`)).toBeVisible()
    await main.getByRole('button', { name: add }).click()
    await expect(page.getByRole('dialog', { name: add })).toBeVisible()
  })
}

for (const [address, what] of [
  ['/organizations/1', 'organization'],
  ['/contacts/1', 'contact'],
  ['/deals/1', 'deal'],
  ['/deals/1', 'timeline'],
]) {
  test(`${address} while loading its ${what}, and after an error`, async ({ page }) => {
    const main = page.getByRole('main')
    const path = `**/api${address}${what === 'timeline' ? '/timeline' : ''}`
    let answer = () => {}
    const asked = new Promise<void>((done) => (answer = done))
    await page.route(path, async (route) => {
      await asked
      await route.fulfill({ status: 500, json: null })
    })
    await page.goto(address)
    await expect(main.getByText(`Loading ${what}`)).toBeVisible()
    answer()
    await expect(main.getByRole('alert')).toContainText(`The ${what} couldn't be loaded.`, { timeout: 10_000 })
    await page.unroute(path)
    await main.getByRole('button', { name: 'Try again' }).click()
    await expect(main.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
    await expect(main.getByRole('alert')).toBeHidden()
  })
}
