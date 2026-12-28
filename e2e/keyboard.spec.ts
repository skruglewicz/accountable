import type { Page } from '@playwright/test'
import { expect, loadSampleData, test } from './fixtures'

test.beforeAll(loadSampleData)

/** Presses Tab until something with this name has the keyboard. */
async function tabTo(page: Page, name: string) {
  for (let i = 0; i < 400; i++) {
    await page.keyboard.press('Tab')
    const label = await page.evaluate(() => {
      const at = document.activeElement as HTMLElement
      return at.getAttribute('aria-label') ?? (at as HTMLInputElement).labels?.[0]?.textContent ?? at.textContent
    })
    if (label === name) return
  }
  throw new Error(`Tab never reached ${name}`)
}

test('a contact is added, sorted, edited and deleted without the mouse', async ({ page }) => {
  await page.goto('/contacts')
  await expect(page.locator('tbody tr').first()).toBeVisible()
  await tabTo(page, 'Add contact')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.type('Aaron Able')
  await tabTo(page, 'Status *')
  await page.keyboard.press('q')
  await tabTo(page, 'Save contact')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Add contact' })).toBeFocused()
  await expect(page.locator('tbody tr').first()).toContainText('Aaron AbleQualified')

  await tabTo(page, 'Name')
  await page.keyboard.press('Space')
  await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'descending')
  await tabTo(page, 'Next page')
  await page.keyboard.press('Enter')
  await expect(page.locator('tbody tr').last()).toContainText('Aaron Able')
  // The keyboard stays on the button, though there's no page after this one.
  await expect(page.getByRole('button', { name: 'Next page' })).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Edit Aaron Able' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Name')).toBeFocused()
  await tabTo(page, 'Phone')
  await page.keyboard.type('555 0100')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Edit Aaron Able' })).toBeFocused()
  await expect(page.locator('tbody tr').last()).toContainText('555 0100')

  // The question starts on Cancel, so a stray Enter deletes nothing.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  const question = page.getByRole('dialog', { name: 'Delete Aaron Able?' })
  await expect(question.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Delete Aaron Able' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(question).toContainText("This can't be undone.")
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(question).toBeHidden()
  await expect(page.getByText('Aaron Able')).toHaveCount(0)
  await expect(page.getByRole('main')).toBeFocused()
})

test('an activity is logged, and its follow-up marked done, without the mouse', async ({ page }) => {
  await page.goto('/contacts?search=priya+shah')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await tabTo(page, 'Priya Shah')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('list', { name: 'Timeline' })).toBeVisible()
  await tabTo(page, 'Add activity')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Type')).toBeFocused()
  await page.keyboard.press('e')
  await tabTo(page, 'Description *')
  await page.keyboard.type('Sent the plan')
  await tabTo(page, 'Follow-up date')
  await page.keyboard.type('01052099')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Add activity' })).toBeFocused()
  await expect(page.getByRole('listitem').filter({ hasText: 'Sent the plan' })).toContainText('Email')

  await tabTo(page, 'Mark done: Sent the plan')
  await page.keyboard.press('Space')
  // The keyboard stays on the button, which now undoes it.
  await expect(page.getByRole('button', { name: 'Mark not done: Sent the plan' })).toBeFocused()
})

test('a follow-up is marked done on the dashboard, and undone, without the mouse', async ({ page }) => {
  await page.goto('/')
  const first = page.getByRole('region', { name: 'Follow-ups' }).getByRole('checkbox').first()
  await expect(first).toBeVisible()
  const name = (await first.getAttribute('aria-label'))!
  await tabTo(page, name)
  await page.keyboard.press('Space')
  await expect(first).toBeChecked()
  await expect(first).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  const back = page.getByRole('button', { name: 'Back to follow-ups' })
  await expect(back).toBeFocused()
  await tabTo(page, name)
  await page.keyboard.press('Space')
  const undone = page.getByRole('checkbox', { name, exact: true })
  await expect(undone).not.toBeChecked()
  await expect(undone).toBeFocused()
})

test('the menu opens every section, and its content can be skipped to, without the mouse', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
    await page.goto('/')
    await tabTo(page, name)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1, name })).toBeAttached()
  }
})

test('an organization is added, found, opened, edited and deleted without the mouse', async ({ page }) => {
  await page.goto('/organizations')
  await expect(page.locator('tbody tr').first()).toBeVisible()
  await tabTo(page, 'Add organization')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Keyboard Works')
  await tabTo(page, 'Industry')
  await page.keyboard.type('Pianos')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()

  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.type('pianos')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await tabTo(page, 'Keyboard Works')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Keyboard Works' })).toBeVisible()

  await tabTo(page, 'Edit')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Notes')
  await page.keyboard.type('Two lines,')
  await page.keyboard.press('Enter')
  await page.keyboard.type('in the notes')
  await tabTo(page, 'Save organization')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toContainText('in the notes')
  await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused()

  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Delete organization' })).toBeEnabled()
  await tabTo(page, 'Delete organization')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/organizations')
  await expect(page.getByText('Keyboard Works')).toHaveCount(0)
})

test('a deal is added in a column, won, reopened and deleted without the mouse', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.locator('[data-deal]').first()).toBeVisible()
  await tabTo(page, 'Add deal to Negotiation')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.type('Keyboard deal')
  await tabTo(page, 'Value, US dollars *')
  await page.keyboard.type('12000')
  await tabTo(page, 'Expected close date *')
  await page.keyboard.type('01052099')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Add deal to Negotiation' })).toBeFocused()

  await page.keyboard.press('Tab')
  const card = page.locator('[data-deal]').filter({ hasText: 'Keyboard deal' })
  await expect(card).toBeFocused()
  await page.keyboard.press('Space')
  await page.waitForTimeout(100)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(page.getByRole('region', { name: 'Won' }).locator(card)).toBeFocused()

  await page.keyboard.press('Space')
  await page.waitForTimeout(100)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  const question = page.getByRole('dialog', { name: 'Reopen Keyboard deal?' })
  await expect(question).toBeVisible()
  await tabTo(page, 'Reopen deal')
  await page.keyboard.press('Enter')
  // Straight to what's missing.
  await expect(question.getByLabel('Expected close date')).toBeFocused()
  await page.keyboard.type('01052099')
  await page.keyboard.press('Enter')
  await expect(question).toBeHidden()
  await expect(page.getByRole('region', { name: 'Negotiation' }).locator(card)).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Keyboard deal' })).toBeVisible()
  await tabTo(page, 'Delete')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Delete deal' })).toBeEnabled()
  await tabTo(page, 'Delete deal')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/deals')
})

test('contacts are filtered by status, and an activity edited and deleted, without the mouse', async ({ page }) => {
  await page.goto('/contacts')
  await expect(page.locator('tbody tr').first()).toBeVisible()
  await tabTo(page, 'Customer 22')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/status=customer/)
  await page.goto('/contacts?search=priya+shah')
  await tabTo(page, 'Priya Shah')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Add activity')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Description *')
  await page.keyboard.type('A first draft')
  await tabTo(page, 'Save activity')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await tabTo(page, 'Edit A first draft')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Description *')
  await page.keyboard.press('Control+A')
  await page.keyboard.type('A second draft')
  await tabTo(page, 'Save activity')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Edit A second draft' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Delete activity')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByText('A second draft')).toHaveCount(0)
})

test('"Show all" and the revenue chart work without the mouse', async ({ page }) => {
  await page.goto('/')
  const list = page.getByRole('region', { name: 'Follow-ups' })
  await expect(list.getByRole('checkbox')).toHaveCount(8)
  await tabTo(page, (await list.getByRole('button', { name: /^Show all/ }).textContent())!)
  await page.keyboard.press('Enter')
  expect(await list.getByRole('checkbox').count()).toBeGreaterThan(8)
  await expect(list.getByRole('button', { name: 'Show the first 8' })).toBeFocused()

  const chart = page.getByRole('region', { name: 'Revenue won by month' })
  for (let i = 0; i < 60 && !(await chart.locator(':focus').count()); i++) await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  await expect(chart.locator('.recharts-tooltip-wrapper')).toContainText('$')
})

test.describe('when a save fails', () => {
  test.use({ allowed: /status of 500/ })

  test('the keyboard stays where it was', async ({ page }) => {
    await page.route('**/api/contacts**', async (route) => {
      if (route.request().method() === 'GET') return route.fallback()
      // Long enough for the button to be drawn as busy.
      await new Promise((done) => setTimeout(done, 300))
      await route.fulfill({ status: 500, json: { detail: 'The disk is full.' } })
    })
    await page.goto('/contacts')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await tabTo(page, 'Add contact')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Never saved')
    await tabTo(page, 'Save contact')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Saving…' })).toBeFocused()
    await expect(page.getByRole('alert')).toContainText('The disk is full.')
    await expect(page.getByRole('button', { name: 'Save contact' })).toBeFocused()
  })

  test('the keyboard stays on a delete that failed, which is only asked for once', async ({ page }) => {
    let asked = 0
    await page.route('**/api/contacts/*', async (route) => {
      if (route.request().method() !== 'DELETE') return route.fallback()
      asked++
      await new Promise((done) => setTimeout(done, 300))
      await route.fulfill({ status: 500, json: { detail: 'The disk is full.' } })
    })
    await page.goto('/contacts')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await tabTo(page, 'Delete Adrian Cross')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Delete contact' })).toBeEnabled()
    await tabTo(page, 'Delete contact')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Deleting…' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('alert')).toContainText('The disk is full.')
    await expect(page.getByRole('button', { name: 'Delete contact' })).toBeFocused()
    expect(asked).toBe(1)
  })
})

test.describe('when the computer asks for less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('nothing moves', async ({ page }) => {
    /** Anything on the page that would take longer than a moment, whether it's running or not. */
    const moving = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('*')]
          .filter((element) => {
            const { transitionDuration, animationName, animationDuration } = getComputedStyle(element)
            const longest = (times: string) => Math.max(...times.split(',').map(parseFloat))
            return (
              longest(transitionDuration) > 0.001 || (animationName !== 'none' && longest(animationDuration) > 0.001)
            )
          })
          .map((element) => element.outerHTML.slice(0, 120)),
      )
    for (const address of ['/', '/contacts', '/pipeline', '/deals/1']) {
      await page.goto(address)
      await expect(page.locator('.recharts-line-curve, tbody tr, [data-deal], ol li').first()).toBeVisible()
      expect(await moving()).toEqual([])
    }
    await page.goto('/contacts')
    await page.getByRole('button', { name: 'Add contact' }).click()
    await page.getByLabel('Name').fill('Still Life')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Contact added')).toBeVisible()
    expect(await moving()).toEqual([])
  })
})
