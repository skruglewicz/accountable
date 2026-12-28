import type { APIRequestContext, Page } from '@playwright/test'
import type { Contact, Deal } from '../frontend/src/api/types'
import { STAGES, USUAL_PROBABILITY, type Stage } from '../frontend/src/lib/stages'
import { formatDate, formatMoney } from '../frontend/src/lib/format'
import { expect, loadSampleData, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  loadSampleData()
  await page.goto('/pipeline')
  await expect(page.locator('[data-deal]').first()).toBeVisible()
})

const column = (page: Page, stage: Stage) => page.getByRole('region', { name: stage, exact: true })
const card = (page: Page, name: string) =>
  page.locator('[data-deal]').filter({ has: page.getByText(name, { exact: true }) })

async function allDeals(request: APIRequestContext): Promise<Deal[]> {
  return (await request.get('/api/deals')).json()
}

async function savedOrder(request: APIRequestContext, stage: Stage) {
  const deals = await allDeals(request)
  return deals
    .filter((deal) => deal.stage === stage)
    .sort((a, b) => a.position - b.position)
    .map(({ name }) => name)
}

/** The names of the cards drawn in a column, from the top. */
async function shown(page: Page, stage: Stage) {
  const cards = await column(page, stage)
    .locator('[data-deal]')
    .evaluateAll((found) =>
      found
        .map((each) => ({ top: each.getBoundingClientRect().top, name: each.querySelector('strong')!.textContent }))
        .sort((a, b) => a.top - b.top),
    )
  return cards.map(({ name }) => name)
}

async function find(request: APIRequestContext, name: string) {
  return (await allDeals(request)).find((deal) => deal.name === name)!
}

/** Drags a card so its top edge lands `top` pixels down the window. */
async function drag(page: Page, name: string, to: Stage, top: number) {
  const from = (await card(page, name).boundingBox())!
  const target = (await column(page, to).boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 30)
  await page.mouse.down()
  await page.mouse.move(from.x + 50, from.y + 40, { steps: 3 })
  await page.mouse.move(target.x + 50, top + 30, { steps: 12 })
}

async function drop(page: Page) {
  const saved = page.waitForResponse((reply) => reply.url().includes('/move'))
  await page.mouse.up()
  return saved
}

/** Picks up the card that has the keyboard. The arrow keys work from the moment after, sooner than a person could press one. */
async function pickUp(page: Page) {
  await page.keyboard.press('Space')
  await expect(page.locator('.sr-only[aria-live=assertive]')).toHaveText(/^Picked up/)
  await page.waitForTimeout(50)
}

async function topOf(page: Page, name: string) {
  return (await card(page, name).boundingBox())!.y
}

test('a card moves up and down its column, and stays there after a refresh', async ({ page, request }) => {
  const [first, second, third, ...rest] = await savedOrder(request, 'Proposal')
  await drag(page, third, 'Proposal', await topOf(page, first))
  await drop(page)
  await expect
    .poll(() => shown(page, 'Proposal'))
    .toEqual([third, first, second, ...rest].slice(0, (await shown(page, 'Proposal')).length))
  await page.reload()
  expect(await savedOrder(request, 'Proposal')).toEqual([third, first, second, ...rest])

  await expect(card(page, third)).toBeVisible()
  // Where the second card is now is where the third place starts once this one is lifted out.
  await drag(page, third, 'Proposal', await topOf(page, first))
  await drop(page)
  await page.reload()
  await expect(card(page, third)).toBeVisible()
  expect(await savedOrder(request, 'Proposal')).toEqual([first, third, second, ...rest])
  expect((await shown(page, 'Proposal')).slice(0, 3)).toEqual([first, third, second])
  expect((await find(request, third)).stage).toBe('Proposal')
})

test('a card moves across to another column, and the totals change as it lands', async ({ page, request }) => {
  const [moved] = await savedOrder(request, 'Qualified')
  const [top, second] = await savedOrder(request, 'Negotiation')
  const deals = await allDeals(request)
  const value = (stage: Stage) =>
    deals.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + deal.value, 0)
  const { value: movedValue } = deals.find(({ name }) => name === moved)!

  // The save is held back, so what's seen is there before it's done.
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/move', async (route) => {
    await held
    await route.continue()
  })
  await drag(page, moved, 'Negotiation', await topOf(page, second))
  await page.mouse.up()
  await expect(column(page, 'Negotiation')).toContainText(formatMoney(value('Negotiation') + movedValue))
  await expect(column(page, 'Qualified')).toContainText(formatMoney(value('Qualified') - movedValue))
  await expect(card(page, moved)).toContainText('75%')
  expect((await shown(page, 'Negotiation')).slice(0, 3)).toEqual([top, moved, second])
  const saved = page.waitForResponse((reply) => reply.url().includes('/move'))
  release()
  expect((await saved).status()).toBe(200)

  await page.reload()
  await expect(card(page, moved)).toContainText('75%')
  expect((await shown(page, 'Negotiation')).slice(0, 3)).toEqual([top, moved, second])
  const after = await find(request, moved)
  expect(after).toMatchObject({
    stage: 'Negotiation',
    probability: 75,
    close_date: deals.find(({ name }) => name === moved)!.close_date,
  })
})

for (const stage of ['Won', 'Lost'] as const) {
  test(`a card dropped on ${stage} closes today`, async ({ page, request }) => {
    const [moved] = await savedOrder(request, 'Negotiation')
    await expect(card(page, moved)).toContainText('Late by')
    await drag(page, moved, stage, await topOf(page, (await savedOrder(request, stage))[0]))
    await drop(page)
    await page.reload()
    await expect(column(page, stage).locator('[data-deal]').first()).toContainText(moved)
    const deal = await find(request, moved)
    expect(deal).toMatchObject({ stage, probability: USUAL_PROBABILITY[stage] })
    await expect(card(page, moved)).toContainText(formatDate(deal.close_date))
    await expect(card(page, moved)).not.toContainText('Late')
  })
}

test('winning a deal makes its main contact a customer', async ({ page, request }) => {
  const deal = await find(request, 'Laptop encryption')
  const status = async () => ((await (await request.get(`/api/contacts/${deal.contact_id}`)).json()) as Contact).status
  expect(await status()).toBe('lead')
  await drag(page, deal.name, 'Won', 400)
  await drop(page)
  expect(await status()).toBe('customer')
})

test('reopening a deal asks for a new close date, and canceling leaves it where it was', async ({ page, request }) => {
  const before = await savedOrder(request, 'Won')
  const [moved] = before
  const target = (await savedOrder(request, 'Proposal'))[1]

  await drag(page, moved, 'Proposal', await topOf(page, target))
  await page.mouse.up()
  const question = page.getByRole('dialog', { name: `Reopen ${moved}?` })
  await expect(question).toBeVisible()
  await question.getByRole('button', { name: 'Cancel' }).click()
  await expect(question).toBeHidden()
  await expect(column(page, 'Won').locator('[data-deal]').first()).toContainText(moved)
  expect(await savedOrder(request, 'Won')).toEqual(before)

  await drag(page, moved, 'Proposal', await topOf(page, target))
  await page.mouse.up()
  await question.getByRole('button', { name: 'Reopen deal' }).click()
  await expect(question).toContainText('Choose a new expected close date')
  await question.getByLabel('Expected close date').fill('2020-01-01')
  await question.getByRole('button', { name: 'Reopen deal' }).click()
  await expect(question).toContainText('Choose today or a later date')
  await question.getByLabel('Expected close date').fill('2099-03-31')
  const saved = page.waitForResponse((reply) => reply.url().includes('/move'))
  await question.getByRole('button', { name: 'Reopen deal' }).click()
  await saved
  await page.reload()
  await expect(card(page, moved)).toContainText('31 Mar 2099')
  expect((await shown(page, 'Proposal'))[1]).toBe(moved)
  expect(await find(request, moved)).toMatchObject({ stage: 'Proposal', probability: 50, close_date: '2099-03-31' })
})

test('a card never jumps back between landing and being saved', async ({ page, request }) => {
  const [moved] = await savedOrder(request, 'Qualified')
  const { id } = await find(request, moved)
  await drag(page, moved, 'Negotiation', 400)
  await page.evaluate((deal) => {
    const seen: (string | null)[] = []
    const look = () => {
      const found = document.querySelector(`li [data-deal="${deal}"]`)
      if (found) seen.push(found.closest('section')!.getAttribute('aria-label'))
    }
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true })
    Object.assign(window, { seen })
  }, id)
  await drop(page)
  await page.waitForLoadState('networkidle')
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen)
  expect(new Set(seen)).toEqual(new Set(['Negotiation']))
})

test('a card can be dropped below cards that were not in view', async ({ page, request }) => {
  const before = await savedOrder(request, 'Won')
  await expect(card(page, before.at(-1)!)).toHaveCount(0)
  const [moved] = await savedOrder(request, 'New')
  await drag(page, moved, 'Won', 860)
  // Held at the bottom edge, the column scrolls by itself.
  await expect(card(page, before.at(-1)!)).toBeVisible({ timeout: 15_000 })
  await expect
    .poll(() =>
      column(page, 'Won')
        .locator('.overflow-y-auto')
        .evaluate((e) => e.scrollHeight - e.clientHeight - e.scrollTop),
    )
    .toBeLessThan(2)
  await drop(page)
  expect(await savedOrder(request, 'Won')).toEqual([...before, moved])
})

test('a card moves by keyboard', async ({ page, request }) => {
  const before = { New: await savedOrder(request, 'New'), Won: await savedOrder(request, 'Won') }
  const [moved] = before.New
  await card(page, moved).focus()
  await pickUp(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('.sr-only[aria-live=assertive]')).toHaveText(`New, place 2 of ${before.New.length}.`)
  await page.keyboard.press('Space')
  await expect.poll(async () => (await savedOrder(request, 'New'))[1]).toBe(moved)
  await expect(card(page, moved)).toBeFocused()

  // To the end of Won, which isn't in view.
  await pickUp(page)
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect.poll(() => savedOrder(request, 'Won')).toEqual([...before.Won, moved])
  await expect(card(page, moved)).toBeFocused()

  // Back to an open stage: the question comes up here too, and Escape leaves the card where it was.
  await pickUp(page)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await expect(page.getByRole('dialog', { name: `Reopen ${moved}?` })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card(page, moved)).toBeFocused()
  expect((await savedOrder(request, 'Won')).at(-1)).toBe(moved)
})

test('Escape puts a card back, by keyboard and by mouse', async ({ page, request }) => {
  const before = await savedOrder(request, 'New')
  await card(page, before[0]).focus()
  await pickUp(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(card(page, before[0])).toBeFocused()
  await drag(page, before[0], 'Lost', 400)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(column(page, 'New').locator('[data-deal]').first()).toContainText(before[0])
  expect(await savedOrder(request, 'New')).toEqual(before)
})

test.describe('when a save fails', () => {
  test.use({ allowed: /status of 500/ })

  test('the card goes back with a message, and a move made since is kept', async ({ page, request }) => {
    const [first, second] = await savedOrder(request, 'New')
    const total = await column(page, 'New').locator('header').innerText()
    let release = () => {}
    const held = new Promise<void>((done) => (release = done))
    const { id } = await find(request, first)
    await page.route(`**/deals/${id}/move`, async (route) => {
      await held
      await route.fulfill({ status: 500, json: null })
    })
    await drag(page, first, 'Qualified', 400)
    await page.mouse.up()
    await expect(column(page, 'Qualified')).toContainText(first)
    await drag(page, second, 'New', (await topOf(page, second)) + 200)
    await page.mouse.up()
    release()
    await expect(page.getByText(/The card went back/)).toBeVisible()
    await expect(column(page, 'New')).toContainText(first)
    await expect(column(page, 'New').locator('header')).toHaveText(total.replace(/\s+/g, ' '), { useInnerText: true })
    await expect.poll(async () => (await savedOrder(request, 'New')).indexOf(second)).toBeGreaterThan(1)
    expect((await find(request, first)).stage).toBe('New')
  })
})

test('a card shows its details, and the totals add up', async ({ page, request }) => {
  const deals = await allDeals(request)
  const deal = deals.find(({ name }) => name === 'Medication records')!
  await expect(card(page, deal.name)).toHaveText(
    `${deal.name}${deal.organization_name}${formatMoney(deal.value)}${deal.probability}%${formatDate(deal.close_date)}Late by ${deal.late_days} days`,
  )
  const open = deals.filter(({ stage }) => stage !== 'Won' && stage !== 'Lost')
  const expected = Math.round(open.reduce((sum, { value, probability }) => sum + value * probability, 0) / 100)
  await expect(page.getByLabel('Open deals')).toHaveText(
    `Open deals${open.length}Total value${formatMoney(open.reduce((sum, { value }) => sum + value, 0))}Expected revenue${formatMoney(expected)}`,
  )
})

test('clicking a card opens its deal, and dragging one does not', async ({ page, request }) => {
  const [first, second] = await savedOrder(request, 'Proposal')
  await drag(page, first, 'Proposal', (await topOf(page, second)) + 60)
  await drop(page)
  await expect(card(page, first)).toBeVisible()
  await expect(page).toHaveURL('/pipeline')
  await card(page, first).click()
  await expect(page.getByRole('heading', { level: 1, name: first })).toBeVisible()
  await expect(page).toHaveURL(`/deals/${(await find(request, first)).id}`)
  await page.goBack()
  await card(page, second).press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: second })).toBeVisible()
})

test('a deal is added in a column, at the top', async ({ page, request }) => {
  await page.getByRole('button', { name: 'Add deal to Negotiation' }).click()
  const form = page.getByRole('dialog', { name: 'Add deal' })
  await expect(form.getByLabel('Stage')).toHaveValue('Negotiation')
  await expect(form.getByLabel('Probability')).toHaveValue('75')
  await form.getByLabel('Name').fill('Office move')
  await form.getByLabel('Value').fill('12500')
  await form.getByLabel('Expected close date').fill('2099-01-31')
  await form.getByLabel('Main contact').selectOption({ label: 'Priya Shah' })
  await expect(form.getByLabel('Organization').locator('option:checked')).toHaveText('Tarn Logistics')
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect(form).toBeHidden()
  await expect(column(page, 'Negotiation').locator('[data-deal]').first()).toContainText('Office move')
  await page.reload()
  await expect(column(page, 'Negotiation').locator('[data-deal]').first()).toContainText('Office move')
  expect(await find(request, 'Office move')).toMatchObject({
    contact_name: 'Priya Shah',
    organization_name: 'Tarn Logistics',
    value: 12500,
  })
})

test("the probability filled in for each stage matches the backend's", async ({ page, request }) => {
  await page.getByRole('button', { name: 'Add deal', exact: true }).click()
  const form = page.getByRole('dialog', { name: 'Add deal' })
  for (const stage of STAGES) {
    await form.getByLabel('Stage').selectOption(stage)
    const reply = await request.post('/api/deals', {
      data: {
        name: `At ${stage}`,
        value: 1,
        stage,
        ...(!['Won', 'Lost'].includes(stage) && { close_date: '2099-01-31' }),
      },
    })
    await expect(form.getByLabel('Probability')).toHaveValue(String(((await reply.json()) as Deal).probability))
  }
})
