import type { Page } from '@playwright/test'
import { expect, loadSampleData, test } from './fixtures'

test.beforeAll(loadSampleData)

/** Presses Tab until something with this name has the keyboard. */
async function tabTo(page: Page, name: string) {
  for (let i = 0; i < 200; i++) {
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
