import { expect, loadLargeData, loadSampleData, test } from './fixtures'

// R49, with 1,000 of each kind of record. Phase 7 adds the other pages.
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
  expect(Date.now() - started).toBeLessThan(1000)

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
  for (const [x, y] of [[100, 800], [1300, 500], [100, 400], [800, 890]]) {
    await page.mouse.move(x, y, { steps: 60 })
  }
  await page.waitForTimeout(500)
  const frames = await page.evaluate(() => (window as unknown as { frames: number[] }).frames)
  await page.mouse.up()
  // A dropped frame or two can be the computer's doing. More than one in fifty would be seen.
  expect(frames.length).toBeGreaterThan(50)
  expect(frames.filter((length) => length > 34).length / frames.length).toBeLessThan(0.02)
})
