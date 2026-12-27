import { expect, test } from './fixtures'

test.use({ allowed: /status of 500/ })

// The dashboard joins these in phase 6.
const PAGES = [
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
    await page.route(`**/api/${what}`, (route) => route.fulfill({ json: [] }))
    await main.getByRole('button', { name: 'Try again' }).click()
    await expect(main.getByText(`No ${what} yet.`)).toBeVisible()
    await main.getByRole('button', { name: add }).click()
    await expect(page.getByRole('dialog', { name: add })).toBeVisible()
  })
}
