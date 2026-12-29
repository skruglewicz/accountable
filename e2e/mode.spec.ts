import type { Locator, Page } from '@playwright/test'
import { expect, loadSampleData, test } from './fixtures'

test.beforeAll(loadSampleData)

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const BLACK = 'rgb(0, 0, 0)'
const DEEP_TEAL = 'rgb(14, 67, 86)'
const SEA_MIST = 'rgb(205, 216, 219)'
const MIDNIGHT = 'rgb(7, 59, 76)'

const half = (page: Page, name: 'Light mode' | 'Dark mode') =>
  page.getByRole('group', { name: 'Color mode' }).getByRole('button', { name })

const expectBackground = (part: Locator, color: string) => expect(part).toHaveCSS('background-color', color)

async function expectDark(page: Page) {
  await expect(half(page, 'Dark mode')).toHaveAttribute('aria-pressed', 'true')
  await expect(half(page, 'Light mode')).toHaveAttribute('aria-pressed', 'false')
  await expectBackground(page.locator('body'), DARK_PAGE)
}

async function openDark(page: Page, address: string) {
  await page.goto(address)
  await half(page, 'Dark mode').click()
  await expectDark(page)
}

test('the app opens in light mode, even when the device asks for dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(half(page, 'Light mode')).toHaveAttribute('aria-pressed', 'true')
  await expectBackground(page.locator('body'), LIGHT_PAGE)
})

test('dark mode is still on after a reload and in every section, until light is chosen', async ({ page }) => {
  const browserBar = page.locator('meta[name=theme-color]')
  await openDark(page, '/')
  await expect(browserBar).toHaveAttribute('content', '#04232e')
  await page.reload()
  await expectDark(page)
  await expect(browserBar).toHaveAttribute('content', '#04232e')
  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expectDark(page)
  }

  await half(page, 'Light mode').click()
  await expect(browserBar).toHaveAttribute('content', '#f0f4f5')
  await page.reload()
  await expect(half(page, 'Light mode')).toHaveAttribute('aria-pressed', 'true')
  await expectBackground(page.locator('body'), LIGHT_PAGE)
})

test('the switch works by keyboard alone', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Pipeline' }).focus()
  await page.keyboard.press('Tab')
  await expect(half(page, 'Light mode')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(half(page, 'Dark mode')).toBeFocused()
  await page.keyboard.press('Space')
  await expectDark(page)
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expectBackground(page.locator('body'), LIGHT_PAGE)
})

test('a reload in dark mode never shows light first', async ({ page }) => {
  await openDark(page, '/')
  // Held back, so what's seen is what the page looks like before the app starts.
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/src/main.tsx*', async (route) => {
    await held
    await route.continue()
  })
  await page.reload({ waitUntil: 'commit' })
  await expectBackground(page.locator('body'), DARK_PAGE)
  await expect(page.locator('#root')).toBeEmpty()
  release()
  await expectDark(page)
})

test('panels, charts and messages have their dark colors', async ({ page }) => {
  await openDark(page, '/')
  const wins = page.getByRole('region', { name: 'Deals won by month' })
  await expectBackground(wins, BLACK)
  await expect(wins.locator('.recharts-bar-rectangle rect').first()).toHaveCSS('fill', SEA_MIST)
  const revenue = page.getByRole('region', { name: 'Revenue won by month' })
  await expect(revenue.locator('circle').first()).toHaveCSS('fill', SEA_MIST)
  await revenue.locator('circle').nth(3).hover()
  await expectBackground(revenue.locator('.recharts-tooltip-wrapper > div'), DEEP_TEAL)

  await page.goto('/organizations')
  await page.getByRole('main').getByRole('button', { name: 'Add organization' }).click()
  const form = page.getByRole('dialog', { name: 'Add organization' })
  await expectBackground(form, BLACK)
  await form.getByLabel('Name').fill('Night Owl Ltd')
  await form.getByRole('button', { name: 'Save organization' }).click()
  await expectBackground(page.locator('[data-sonner-toast]'), DEEP_TEAL)
})

test('the Won column has its dark colors', async ({ page }) => {
  await openDark(page, '/pipeline')
  const header = page.getByRole('region', { name: 'Won', exact: true }).locator('header')
  await expectBackground(header, SEA_MIST)
  await expect(header).toHaveCSS('color', MIDNIGHT)
  await expectBackground(page.locator('[data-deal] > div').first(), BLACK)
})
