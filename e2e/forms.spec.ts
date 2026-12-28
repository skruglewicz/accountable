import type { Contact, Organization } from '../frontend/src/api/types'
import { expect, loadSampleData, test } from './fixtures'

// The probability filled in for each stage is checked against the backend's in pipeline.spec.ts.
test.beforeAll(loadSampleData)

const FORMS = [
  { address: '/organizations', one: 'organization', required: ['Name'], errors: { Name: 'Enter a name' } },
  { address: '/contacts', one: 'contact', required: ['Name', 'Status'], errors: { Name: 'Enter a name' } },
  {
    address: '/deals',
    one: 'deal',
    required: ['Name', 'Stage', 'Value, US dollars', 'Expected close date'],
    errors: {
      Name: 'Enter a name',
      'Value, US dollars': 'Enter a whole number of dollars, zero or more',
      'Expected close date': 'Choose a date',
    },
  },
]

for (const { address, one, required, errors } of FORMS) {
  test(`the ${one} form marks what is required, and shows each error beside its field`, async ({ page }) => {
    await page.goto(address)
    await page
      .getByRole('main')
      .getByRole('button', { name: `Add ${one}` })
      .click()
    const form = page.getByRole('dialog', { name: `Add ${one}` })
    await expect(form.locator('[aria-required=true]')).toHaveCount(required.length)
    for (const label of required) await expect(form.getByText(`${label} *`, { exact: true })).toBeVisible()

    await form.getByRole('button', { name: `Save ${one}` }).click()
    await expect(form.locator('[aria-invalid=true]')).toHaveCount(Object.keys(errors).length)
    for (const [label, message] of Object.entries(errors))
      await expect(form.getByLabel(label)).toHaveAccessibleDescription(message)
    await expect(form.getByLabel('Name')).toBeFocused()
  })
}

test('an email and a website are checked, and industries already in use are suggested', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').fill('Ada')
  await form.getByLabel('Email').fill('ada@nowhere')
  await form.getByRole('button', { name: 'Save contact' }).click()
  await expect(form.getByLabel('Email')).toHaveAccessibleDescription('Enter an email address, such as name@example.com')

  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await form.getByLabel('Name').fill('Ada Ltd')
  await form.getByLabel('Website').fill('ftp://ada.example.com')
  await form.getByRole('button', { name: 'Save organization' }).click()
  await expect(form.getByLabel('Website')).toHaveAccessibleDescription('Enter a web address, such as acme.com')
  const organizations = (await (await page.request.get('/api/organizations')).json()) as Organization[]
  const inUse = [...new Set(organizations.map(({ industry }) => industry!))].sort((a, b) => a.localeCompare(b))
  const suggested = await form
    .locator('datalist option')
    .evaluateAll((options) => (options as HTMLOptionElement[]).map(({ value }) => value))
  expect(suggested).toEqual(inUse)
})

test('a status changed elsewhere while a form was open is not undone by saving it', async ({ page }) => {
  await page.goto('/contacts?search=leon+marsh')
  await page.getByRole('button', { name: 'Edit Leon Marsh' }).click()
  const [leon] = ((await (await page.request.get('/api/contacts')).json()) as Contact[]).filter(
    ({ name }) => name === 'Leon Marsh',
  )
  await page.request.patch(`/api/contacts/${leon.id}`, { data: { status: 'customer' } })
  await page.getByRole('dialog').getByLabel('Job title').fill('Head of IT')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.locator('tbody tr')).toContainText('Leon MarshCustomerTarn LogisticsHead of IT')
})

test.describe('when a save fails', () => {
  test.use({ allowed: /status of (404|422|500)/ })

  for (const { address, one } of FORMS) {
    test(`the ${one} form stays open with what was typed`, async ({ page }) => {
      const typed = `Typed for the ${one}`
      await page.goto(address)
      await page
        .getByRole('button', { name: /^Edit / })
        .first()
        .click()
      const form = page.getByRole('dialog', { name: `Edit ${one}` })
      await form.getByLabel('Name').fill(typed)
      await page.route(`**/api${address}/*`, (route) => route.fulfill({ status: 500, json: null }))
      await form.getByRole('button', { name: `Save ${one}` }).click()
      await expect(form.getByRole('alert')).toContainText(`The ${one} wasn't saved.`)
      await expect(form.getByLabel('Name')).toHaveValue(typed)
      await page.unroute(`**/api${address}/*`)
      await form.getByRole('button', { name: `Save ${one}` }).click()
      await expect(form).toBeHidden()
      await page.getByRole('searchbox').fill(typed)
      await expect(page.locator('tbody tr')).toHaveCount(1)
    })
  }

  test('a record deleted elsewhere says so', async ({ page }) => {
    await page.goto('/contacts?search=hugo')
    await page.getByRole('button', { name: 'Edit Hugo Ferrand' }).click()
    const [hugo] = ((await (await page.request.get('/api/contacts')).json()) as Contact[]).filter(
      ({ name }) => name === 'Hugo Ferrand',
    )
    await page.request.delete(`/api/contacts/${hugo.id}`)
    await page.getByRole('dialog').getByLabel('Phone').fill('555 0199')
    await page.getByRole('button', { name: 'Save contact' }).click()
    await expect(page.getByRole('alert')).toContainText("That contact doesn't exist. It may have been deleted.")
    await expect(page.getByRole('dialog').getByLabel('Phone')).toHaveValue('555 0199')
  })
})

test('leaving with something typed asks first, and staying keeps it', async ({ page }) => {
  await page.goto('/deals')
  const open = page.locator('tbody tr').first().getByRole('link').first()
  const deal = (await open.textContent())!
  await open.click()
  for (const add of [
    page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }),
    page.getByRole('banner').getByRole('button', { name: 'Add deal' }),
  ]) {
    await expect(page.getByRole('heading', { level: 1, name: deal })).toBeVisible()
    await add.click()
    const name = page.getByRole('dialog').getByLabel('Name')
    await name.fill('Half typed')

    const asked: string[] = []
    page.once('dialog', (question) => (asked.push(question.type()), question.dismiss()))
    await page.evaluate(() => history.back())
    await expect.poll(() => asked).toEqual(['confirm'])
    await expect(page).toHaveURL(/deals\/\d+$/)
    await expect(name).toHaveValue('Half typed')

    page.once('dialog', (question) => (asked.push(question.type()), question.dismiss()))
    await page.evaluate(() => void setTimeout(() => location.reload()))
    await expect.poll(() => asked).toEqual(['confirm', 'beforeunload'])
    await expect(name).toHaveValue('Half typed')

    page.once('dialog', (question) => question.accept())
    await page.evaluate(() => history.back())
    await expect(page).toHaveURL('/deals')
    await expect(page.getByRole('dialog')).toBeHidden()
    await page.goForward()
  }

  // With nothing typed, nothing is asked.
  await page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }).click()
  await page.goBack()
  await expect(page).toHaveURL('/deals')
})
