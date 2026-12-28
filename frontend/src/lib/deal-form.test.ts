import { expect, test } from 'vitest'
import type { Deal } from '@/api/types'
import { blankDeal, chooseContact, chooseStage, dealChanges, dealFields, dealSchema, leaveStage } from './deal-form'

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
    name: 'Network upgrade',
    stage: 'New',
    value: 48500,
    probability: 10,
    close_date: '2027-01-31',
    organization_id: 3,
    contact_id: null,
  })
})

test('required fields', () => {
  expect(errors({ name: '  ', value: '', close_date: '' })).toEqual({
    name: 'Enter a name',
    value: 'Enter a whole number of dollars, zero or more',
    close_date: 'Choose a date',
  })
})

test.each([
  ['$48,500', 48500],
  [' 0 ', 0],
  ['1,000,000,000', 1_000_000_000],
])('%s is a good value', (typed, value) => {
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
  expect(errors({ stage: 'Won', probability: '100', close_date: '2026-12-27' })).toEqual({
    close_date: "A won deal can't close in the future",
  })
  expect(errors({ stage: 'Lost', probability: '0', close_date: TODAY })).toEqual({})
  expect(errors({ close_date: '2026-01-01' })).toEqual({})
})

test('choosing a stage fills in its probability', () => {
  expect(chooseStage({ ...good, probability: '33' }, 'Negotiation', TODAY)).toEqual({
    probability: '75',
    close_date: '2027-01-31',
  })
})

test('choosing Won or Lost fills in today, and going back to an open stage takes it out again', () => {
  expect(chooseStage(good, 'Won', TODAY)).toEqual({ probability: '100', close_date: TODAY })
  expect(chooseStage({ ...good, stage: 'Won', close_date: '2026-12-01' }, 'Lost', TODAY)).toEqual({
    probability: '0',
    close_date: '2026-12-01',
  })
  expect(chooseStage({ ...good, stage: 'Won', close_date: TODAY }, 'New', TODAY)).toEqual({
    probability: '10',
    close_date: '',
  })
})

test.each(['', '2027-01-31'])(
  'for a new deal, going between Won and Lost puts today in place of "%s"',
  (close_date) => {
    expect(chooseStage({ ...good, stage: 'Won', close_date }, 'Lost', TODAY).close_date).toBe(TODAY)
  },
)

test('choosing a main contact fills in an empty organization and leaves a filled one alone', () => {
  const contacts = [
    { id: 7, organization_id: 3 },
    { id: 8, organization_id: null },
  ]
  expect(chooseContact(good, '7', contacts)).toBe('3')
  expect(chooseContact({ ...good, organization_id: '5' }, '7', contacts)).toBe('5')
  expect(chooseContact(good, '8', contacts)).toBe('')
  expect(chooseContact(good, '', contacts)).toBe('')
})

const saved = {
  id: 9,
  name: 'Payroll',
  organization_id: 3,
  contact_id: 7,
  stage: 'Proposal',
  value: 20000,
  probability: 60,
  close_date: '2026-12-01',
} as Deal
const won = { ...saved, stage: 'Won', probability: 100, close_date: '2026-12-10' } as Deal

test('a saved deal fills in the form', () => {
  expect(dealFields(saved)).toEqual({
    name: 'Payroll',
    stage: 'Proposal',
    value: '20000',
    probability: '60',
    close_date: '2026-12-01',
    organization_id: '3',
    contact_id: '7',
  })
  expect(dealFields({ ...saved, organization_id: null }).organization_id).toBe('')
})

test('closing a saved deal in the form dates it today, even if it was late', () => {
  expect(chooseStage(dealFields(saved), 'Won', TODAY, saved)).toEqual({ probability: '100', close_date: TODAY })
  expect(chooseStage(dealFields(won), 'Lost', TODAY, won)).toEqual({ probability: '0', close_date: TODAY })
})

test('choosing the saved stage again brings back its own probability and date', () => {
  const chosen = { ...dealFields(saved), stage: 'Won' as const, probability: '100', close_date: TODAY }
  expect(chooseStage(chosen, 'Proposal', TODAY, saved)).toEqual({ probability: '60', close_date: '2026-12-01' })
  expect(chooseStage(chosen, 'New', TODAY, saved)).toEqual({ probability: '10', close_date: '2026-12-01' })
})

test('a stage chosen again brings back what was typed for it', () => {
  const typed = { ...dealFields(saved), probability: '65', close_date: '2027-03-01' }
  const left = leaveStage({}, typed)
  const won = { ...typed, stage: 'Won' as const, probability: '100', close_date: '2026-12-20' }
  expect(chooseStage(won, 'Proposal', TODAY, saved, left)).toEqual({ probability: '65', close_date: '2027-03-01' })
  expect(chooseStage(won, 'New', TODAY, saved, left)).toEqual({ probability: '10', close_date: '2027-03-01' })
  const reopened = { ...typed, stage: 'New' as const, probability: '10' }
  expect(chooseStage(reopened, 'Won', TODAY, saved, leaveStage(left, won)).close_date).toBe('2026-12-20')
})

test('an expected date typed at one open stage is kept at every other, including the saved one', () => {
  const moved = { ...dealFields(saved), stage: 'Negotiation' as const, probability: '75', close_date: '2027-03-01' }
  expect(chooseStage(moved, 'Proposal', TODAY, saved)).toEqual({ probability: '60', close_date: '2027-03-01' })
})

test('reopening a saved deal asks for a new date, today or later', () => {
  expect(chooseStage(dealFields(won), 'New', TODAY, won)).toEqual({ probability: '10', close_date: '' })
  const reopened = { ...dealFields(won), stage: 'New' as const, probability: '10' }
  // A date chosen since is kept when the stage is changed again.
  expect(chooseStage({ ...reopened, close_date: '2027-02-01' }, 'Qualified', TODAY, won).close_date).toBe('2027-02-01')
  const check = (close_date: string) =>
    dealSchema(TODAY, won).safeParse({ ...reopened, close_date }).error?.issues[0].message
  expect(check('2026-12-25')).toBe('Choose today or a later date')
  expect(check(TODAY)).toBeUndefined()
})

test("a closing date that isn't changing is left alone, even if today is now before it", () => {
  const check = (close_date: string) =>
    dealSchema('2026-12-09', won).safeParse({ ...dealFields(won), close_date }).success
  expect(check('2026-12-10')).toBe(true)
  expect(check('2026-12-11')).toBe(false)
})

test('editing sends what changed, and what the stage and main contact would otherwise fill in', () => {
  const sent = (fields: object) =>
    dealChanges(saved, dealSchema(TODAY, saved).parse({ ...dealFields(saved), ...fields }))
  expect(sent({})).toEqual({})
  expect(sent({ value: '$25,000' })).toEqual({ value: 25000 })
  expect(sent({ stage: 'Negotiation' })).toEqual({ stage: 'Negotiation', probability: 60 })
  expect(sent({ stage: 'Won', probability: '100' })).toEqual({
    stage: 'Won',
    probability: 100,
    close_date: '2026-12-01',
  })
})

test("a date or an organization that wasn't changed isn't sent, so a change made elsewhere is kept", () => {
  const sent = (from: Deal, fields: object) =>
    dealChanges(from, dealSchema(TODAY, from).parse({ ...dealFields(from), ...fields }))
  expect(sent(saved, { stage: 'Negotiation', probability: '75' })).not.toHaveProperty('close_date')
  expect(sent(saved, { contact_id: '8' })).toEqual({ contact_id: 8 })
  expect(sent(saved, { contact_id: '' })).toEqual({ contact_id: null })
  // The backend would fill in an empty one, so leaving it empty has to be said.
  expect(sent({ ...saved, organization_id: null }, { contact_id: '8' })).toEqual({
    contact_id: 8,
    organization_id: null,
  })
})
