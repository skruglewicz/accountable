import { expect, loadLargeData, loadSampleData, test } from './fixtures'

// R49, with 1,000 of each kind of record.
test.beforeAll(loadLargeData)
test.afterAll(loadSampleData)

test('the board opens within a second, and dragging a card is smooth', async ({ page }) => {
  await page.goto('/pipeline')
  const cards = page.locator('[data-deal]')
  await expect(cards.first()).toBeVisible()
  expect(await cards.count()).toBeLessThan(100)

  const started = Date.now()
  await page.goto('/pipeline')
  await expect(cards.first()).toBeVisible()
  const opened = Date.now() - started
  expect(opened).toBeLessThan(1000)

  const box = (await cards.first().boundingBox())!
  await page.mouse.move(box.x + 40, box.y + 30)
  await page.mouse.down()
  await page.mouse.move(box.x + 50, box.y + 40, { steps: 3 })
  await page.evaluate(() => {
    const frames: number[] = []
    let last = performance.now()
    const next = (now: number) => {
      frames.push(now - last)
      last = now
      requestAnimationFrame(next)
    }
    requestAnimationFrame(next)
    Object.assign(window, { frames })
  })
  for (const [x, y] of [
    [100, 800],
    [1300, 500],
    [100, 400],
    [800, 890],
  ]) {
    await page.mouse.move(x, y, { steps: 60 })
  }
  await page.waitForTimeout(500)
  const frames = await page.evaluate(() => (window as unknown as { frames: number[] }).frames)
  await page.mouse.up()
  console.log('/pipeline', {
    opened,
    slowestFrame: Math.round(Math.max(...frames)),
    slow: frames.filter((length) => length > 34).length,
    of: frames.length,
  })
  // A dropped frame or two can be the computer's doing. More than one in fifty would be seen.
  expect(frames.length).toBeGreaterThan(50)
  expect(frames.filter((length) => length > 34).length / frames.length).toBeLessThan(0.02)
})

for (const [address, searchFor, column] of [
  ['/organizations', 'health', 'Open value'],
  ['/contacts', 'person5', 'Email'],
  ['/deals', 'deal 09', 'Stage'],
]) {
  test(`${address} opens within a second, and searches and sorts within 200 ms`, async ({ page }) => {
    const rows = page.locator('tbody tr')
    await page.goto(address)
    await expect(rows.first()).toBeVisible()
    const started = Date.now()
    await page.goto(address)
    await expect(rows.first()).toBeVisible()
    const opened = Date.now() - started

    /** How long until the change has been drawn, measured inside the page. */
    const timed = (change: 'search' | 'sort') =>
      page.evaluate(
        async ({ change, searchFor, column }) => {
          const drawn = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)))
          const table = () => document.querySelector('table')!
          const before = table().innerText
          const from = performance.now()
          if (change === 'search') {
            const input = document.querySelector<HTMLInputElement>('input[type=search]')!
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, searchFor)
            input.dispatchEvent(new Event('input', { bubbles: true }))
          } else {
            ;[...document.querySelectorAll<HTMLElement>('th button')]
              .find((each) => each.innerText.trim() === column)!
              .click()
          }
          do await drawn()
          while (table().innerText === before && performance.now() - from < 2000)
          return performance.now() - from
        },
        { change, searchFor, column },
      )
    const sorted = [await timed('sort'), await timed('sort')]
    const searched = await timed('search')
    console.log(address, { opened, sorted: sorted.map(Math.round), searched: Math.round(searched) })
    expect(opened).toBeLessThan(1000)
    expect(Math.max(...sorted, searched)).toBeLessThan(200)
  })
}

test('the dashboard opens within a second, and shows every follow-up within 200 ms', async ({ page }) => {
  const drawn = page.locator('.recharts-line-curve')
  await page.goto('/')
  await expect(drawn).toBeVisible()
  const started = Date.now()
  await page.goto('/')
  await expect(drawn).toBeVisible()
  const opened = Date.now() - started
  const showedAll = await page.evaluate(async () => {
    const from = performance.now()
    ;[...document.querySelectorAll('button')].find((each) => each.innerText.startsWith('Show all'))!.click()
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)))
    return performance.now() - from
  })
  expect(await page.getByRole('checkbox').count()).toBeGreaterThan(100)
  console.log('/', { opened, showedAll: Math.round(showedAll) })
  expect(opened).toBeLessThan(1000)
  expect(showedAll).toBeLessThan(200)
})

// The first contact and the first deal have hundreds of entries in their timelines.
for (const address of ['/organizations/1', '/contacts/1', '/deals/1']) {
  test(`${address} opens within a second`, async ({ page }) => {
    const last = page
      .getByRole(address.startsWith('/org') ? 'link' : 'listitem')
      .filter({ hasText: address.startsWith('/org') ? 'Deal 0001' : 'Note' })
    await page.goto(address)
    await expect(last.first()).toBeVisible()
    const started = Date.now()
    await page.goto(address)
    await expect(last.first()).toBeVisible()
    const opened = Date.now() - started
    console.log(address, { opened })
    expect(opened).toBeLessThan(1000)
  })
}
