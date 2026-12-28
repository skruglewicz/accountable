import { expect, test } from 'vitest'
import type { Activity } from '@/api/types'
import { activityFields, activitySchema, blankActivity, brief } from './activity-form'

// Local times, as typed, so these pass in any time zone.
const NOW = new Date(2026, 11, 26, 14, 30, 45, 123)
const OPENED = NOW.toISOString()
const good = { ...blankActivity(OPENED), description: ' Talked through the plan ' }
const parse = (values: object, unchanged = OPENED) => activitySchema(unchanged, NOW).safeParse({ ...good, ...values })

function errors(values: object) {
  const result = parse(values)
  return result.success ? {} : Object.fromEntries(result.error.issues.map(({ path, message }) => [path[0], message]))
}

test('a new activity starts as a note that happened now, with no follow-up', () => {
  expect(blankActivity(OPENED)).toEqual({
    type: 'note',
    description: '',
    occurred_at: '2026-12-26T14:30',
    follow_up_date: '',
  })
})

test('a time left alone keeps its seconds, so entries stay in the order they happened', () => {
  expect(parse({}).data).toEqual({
    type: 'note',
    description: 'Talked through the plan',
    occurred_at: OPENED,
    follow_up_date: null,
  })
})

test('a time that was typed is sent as that moment', () => {
  expect(parse({ occurred_at: '2026-12-24T09:05' }).data!.occurred_at).toBe(new Date(2026, 11, 24, 9, 5).toISOString())
})

test('a description and a time are required', () => {
  expect(errors({ description: '  ', occurred_at: '' })).toEqual({
    description: 'Enter a description',
    occurred_at: 'Enter when it happened',
  })
})

test("an activity can't have happened in the future, but its follow-up can be any day", () => {
  expect(errors({ occurred_at: '2026-12-26T14:31' })).toEqual({
    occurred_at: "This can't be in the future. Use the follow-up date for what comes next",
  })
  expect(errors({ occurred_at: '2026-12-26T14:29', follow_up_date: '2027-01-05' })).toEqual({})
  expect(errors({ follow_up_date: '2026-12-01' })).toEqual({})
})

test("a saved time that isn't changing is left alone, even if the computer's clock has gone back", () => {
  const later = new Date(2026, 11, 28, 10, 0, 5).toISOString()
  expect(parse({ occurred_at: '2026-12-28T10:00' }, later).data!.occurred_at).toBe(later)
})

test('a saved activity fills in the form', () => {
  const saved = {
    type: 'call',
    description: 'Called back',
    occurred_at: OPENED,
    follow_up_date: '2027-01-05',
  } as Activity
  expect(activityFields(saved)).toEqual({
    type: 'call',
    description: 'Called back',
    occurred_at: '2026-12-26T14:30',
    follow_up_date: '2027-01-05',
  })
  expect(activityFields({ ...saved, follow_up_date: null }).follow_up_date).toBe('')
})

test('a long description is shortened to name the activity', () => {
  expect(brief('Called back')).toBe('Called back')
  expect(brief('First line\nand a second')).toBe('First line…')
  expect(brief('word '.repeat(30))).toBe(`${'word '.repeat(12).trim()}…`)
})
