import { expect, test } from 'vitest'
import { blankDeal, chooseContact, chooseStage, dealSchema } from './deal-form'

const TODAY = '2026-12-26'
const good = { ...blankDeal('New', TODAY), name: ' Network upgrade ', value: '48500', close_date: '2027-01-31' }

function errors(values: object) {
  const result = dealSchema(TODAY).safeParse({ ...good, ...values })
  return result.success ? {} : Object.fromEntries(result.error.issues.map(({ path, message }) => [path[0], message]))
}

test('a new deal starts at its stage and usual probability', () => {
  expect(blankDeal('Proposal', TODAY)).toMatchObject({ stage: 'Proposal', probability: '50', close_date: '' })
  expect(blankDeal('Won', TODAY)).toMatchObject({ stage: 'Won', probability: '100', close_date: TODAY })
})

test('a good deal is ready to send', () => {
  expect(dealSchema(TODAY).parse({ ...good, organization_id: '3' })).toEqual({
    name: 'Network upgrade', stage: 'New', value: 48500, probability: 10, close_date: '2027-01-31', organization_id: 3, contact_id: null,
  })
})

test('required fields', () => {
  expect(errors({ name: '  ', value: '', close_date: '' })).toEqual({
    name: 'Enter a name',
    value: 'Enter a whole number of dollars, zero or more',
    close_date: 'Choose a date',
  })
})

test.each([['$48,500', 48500], [' 0 ', 0], ['1,000,000,000', 1_000_000_000]])('%s is a good value', (typed, value) => {
  expect(dealSchema(TODAY).parse({ ...good, value: typed }).value).toBe(value)
})

test.each(['-1', '1.5', 'lots', '1e3'])('%s is not a value', (value) => {
  expect(errors({ value })).toEqual({ value: 'Enter a whole number of dollars, zero or more' })
})

test('a value has an upper limit', () => {
  expect(errors({ value: '1000000001' })).toEqual({ value: 'Enter $1,000,000,000 or less' })
})

test.each(['-1', '101', '33.3', 'half'])('%s is not a probability', (probability) => {
  expect(errors({ probability })).toEqual({ probability: 'Enter a whole number from 0 to 100' })
})

test('an empty probability means the usual one', () => {
  expect(dealSchema(TODAY).parse({ ...good, probability: '' }).probability).toBeNull()
})

test("a closed deal can't close in the future, and an open one may be late", () => {
  expect(errors({ stage: 'Won', probability: '100', close_date: '2026-12-27' })).toEqual({ close_date: "A won deal can't close in the future" })
  expect(errors({ stage: 'Lost', probability: '0', close_date: TODAY })).toEqual({})
  expect(errors({ close_date: '2026-01-01' })).toEqual({})
})

test('choosing a stage fills in its probability', () => {
  expect(chooseStage({ ...good, probability: '33' }, 'Negotiation', TODAY)).toEqual({ probability: '75', close_date: '2027-01-31' })
})

test('choosing Won or Lost fills in today, and going back to an open stage takes it out again', () => {
  expect(chooseStage(good, 'Won', TODAY)).toEqual({ probability: '100', close_date: TODAY })
  expect(chooseStage({ ...good, stage: 'Won', close_date: '2026-12-01' }, 'Lost', TODAY)).toEqual({ probability: '0', close_date: '2026-12-01' })
  expect(chooseStage({ ...good, stage: 'Won', close_date: TODAY }, 'New', TODAY)).toEqual({ probability: '10', close_date: '' })
})

test('choosing a main contact fills in an empty organization and leaves a filled one alone', () => {
  const contacts = [{ id: 7, organization_id: 3 }, { id: 8, organization_id: null }]
  expect(chooseContact(good, '7', contacts)).toBe('3')
  expect(chooseContact({ ...good, organization_id: '5' }, '7', contacts)).toBe('5')
  expect(chooseContact(good, '8', contacts)).toBe('')
  expect(chooseContact(good, '', contacts)).toBe('')
})
