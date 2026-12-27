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
