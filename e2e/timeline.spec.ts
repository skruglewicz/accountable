import type { Page } from '@playwright/test'
import type { Activity, Contact, Deal, StageChange } from '../frontend/src/api/types'
import { expect, loadSampleData, test } from './fixtures'

test.beforeEach(() => loadSampleData())

const read = async <Kind>(page: Page, path: string) => (await (await page.request.get(`/api/${path}`)).json()) as Kind
const entries = (page: Page) => page.getByRole('list', { name: 'Timeline' }).getByRole('listitem')
const entry = (page: Page, text: string) => entries(page).filter({ hasText: text })
const add = (page: Page) => page.getByRole('button', { name: 'Add activity' }).click()

/** A plain date this many days from today. */
function day(from: number) {
  const date = new Date()
  date.setDate(date.getDate() + from)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

async function openContact(page: Page, name = 'Priya Shah') {
  const { id } = (await read<Contact[]>(page, 'contacts')).find((contact) => contact.name === name)!
  await page.goto(`/contacts/${id}`)
  await expect(entries(page).first()).toBeVisible()
  return id
}

test("a contact's timeline has their deals' entries too, newest first, each naming its deal", async ({ page }) => {
  const id = await openContact(page)
  const timeline = await read<(Activity | StageChange)[]>(page, `contacts/${id}/timeline`)
  expect(timeline.some(({ kind }) => kind === 'stage_change')).toBe(true)
  await expect(entries(page)).toHaveCount(timeline.length)
  for (const [i, { description, deal_name }] of timeline.entries()) {
    await expect(entries(page).nth(i)).toContainText(description)
    if (deal_name) await expect(entries(page).nth(i).getByRole('link')).toHaveText(deal_name)
    else await expect(entries(page).nth(i).getByRole('link')).toHaveCount(0)
  }
  const moments = await entries(page)
    .locator('time')
    .evaluateAll((times) => times.map((time) => Date.parse(time.getAttribute('datetime')!)))
  expect(moments).toEqual(moments.toSorted((a, b) => b - a))
  // Stage changes can't be edited or deleted.
  await expect(entry(page, 'Stage change').getByRole('button')).toHaveCount(0)
})

test('an activity is logged, edited and deleted', async ({ page }) => {
  await openContact(page)
  const count = await entries(page).count()
  await add(page)
  const form = page.getByRole('dialog')
  await form.getByLabel('Type').selectOption('Call')
  await form.getByLabel('Description').fill('Agreed the next steps')
  await form.getByRole('button', { name: 'Save activity' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(entries(page)).toHaveCount(count + 1)
  await expect(entries(page).first()).toContainText('Agreed the next stepsCall')

  // Dated years ago, it goes to the end.
  await page.getByRole('button', { name: 'Edit Agreed the next steps' }).click()
  await form.getByLabel('When it happened').fill('2020-01-02T09:30')
  await form.getByRole('button', { name: 'Save activity' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(entries(page).last()).toContainText('Agreed the next stepsCall2 Jan 2020, 09:30')

  await page.getByRole('button', { name: 'Delete Agreed the next steps' }).click()
  await expect(form).toContainText("“Agreed the next steps” This can't be undone.")
  await form.getByRole('button', { name: 'Delete activity' }).click()
  await expect(entry(page, 'Agreed the next steps')).toHaveCount(0)
  await page.reload()
  await expect(entries(page)).toHaveCount(count)
})

test("an activity can't be blank or in the future", async ({ page }) => {
  await openContact(page)
  await add(page)
  const form = page.getByRole('dialog')
  await form.getByLabel('When it happened').fill('2099-01-01T09:00')
  await form.getByRole('button', { name: 'Save activity' }).click()
  await expect(form).toContainText("This can't be in the future.")
  await expect(form).toContainText('Enter a description')
})

test('a follow-up is marked done and not done, and is overdue from the day after', async ({ page }) => {
  await openContact(page)
  await add(page)
  const form = page.getByRole('dialog')
  await form.getByLabel('Description').fill('Asked for references')
  await form.getByLabel('Follow-up date').fill(day(0))
  await form.getByRole('button', { name: 'Save activity' }).click()
  const added = entry(page, 'Asked for references')
  await expect(added).toContainText('Follow up')
  await expect(added).not.toContainText('Overdue')

  await page.getByRole('button', { name: 'Edit Asked for references' }).click()
  await form.getByLabel('Follow-up date').fill(day(-1))
  await form.getByRole('button', { name: 'Save activity' }).click()
  await expect(added).toContainText('Overdue by 1 day')

  await added.getByRole('button', { name: /^Mark done/ }).click()
  await expect(added).toContainText('Follow-up done')
  await expect(added).not.toContainText('Overdue')
  await page.reload()
  await added.getByRole('button', { name: /^Mark not done/ }).click()
  await expect(added).toContainText('Overdue by 1 day')
  await page.reload()
  await expect(added).toContainText('Overdue by 1 day')
})

test("a deal's timeline starts empty, and its activities reach its main contact's", async ({ page }) => {
  const contactId = await openContact(page)
  const reply = await page.request.post('/api/deals', {
    data: { name: 'Cold store sensors', value: 9000, close_date: '2099-01-31', contact_id: contactId },
  })
  const { id } = (await reply.json()) as Deal
  await page.goto(`/deals/${id}`)
  await expect(page.getByText('No activity yet.')).toBeVisible()
  await add(page)
  await page.getByRole('dialog').getByLabel('Description').fill('Sent the brochure')
  await page.getByRole('dialog').getByRole('button', { name: 'Save activity' }).click()
  await expect(entries(page)).toHaveText([/^Sent the brochureNote/])

  // The change of stage comes after the note, even within the same minute.
  await page.request.patch(`/api/deals/${id}`, { data: { stage: 'Proposal' } })
  await page.reload()
  await expect(entries(page)).toHaveText([/^Moved from New to Proposal/, /^Sent the brochure/])
  await page.goto(`/contacts/${contactId}`)
  await expect(entry(page, 'Sent the brochure').getByRole('link')).toHaveText('Cold store sensors')
})
