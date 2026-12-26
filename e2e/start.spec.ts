import { expect, test } from './fixtures'

const sections = [
  ['Dashboard', '/'],
  ['Organizations', '/organizations'],
  ['Contacts', '/contacts'],
  ['Deals', '/deals'],
  ['Pipeline', '/pipeline'],
]

test('the app opens on the dashboard, and the menu opens every section', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()

  const menu = page.getByRole('navigation', { name: 'Main' })
  for (const [name, address] of sections.toReversed()) {
    await menu.getByRole('link', { name }).click()
    await expect(page).toHaveURL(address)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(menu.locator('[aria-current=page]')).toHaveText(name)
    await expect(page).toHaveTitle(`${name} · Accountable`)
  }
})

test('refresh and Back keep the place', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'Pipeline' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible()
})

test('the fonts come with the app', async ({ page }) => {
  await page.goto('/')
  const loaded = await page.evaluate(async () => {
    const fonts = ['Instrument Sans Variable', 'JetBrains Mono Variable', 'Instrument Serif']
    const faces = await Promise.all(fonts.map((font) => document.fonts.load(`16px "${font}"`)))
    return faces.map((found) => found.length > 0 && found.every((face) => face.status === 'loaded'))
  })
  expect(loaded).toEqual([true, true, true])
  await expect(page.locator('body')).toHaveCSS('font-family', /^"Instrument Sans Variable"/)
})

test('the frontend passes requests on to the backend', async ({ request }) => {
  const reply = await request.get('/api/openapi.json')
  expect((await reply.json()).info.title).toBe('Accountable')
})
