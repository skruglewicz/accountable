import { expect, test } from 'vitest'
import type { Contact } from '@/api/types'
import { blankContact, contactFields, contactSchema } from './contact-form'

function errors(values: object) {
  const result = contactSchema.safeParse({ ...blankContact, name: 'Priya Shah', ...values })
  return result.success ? {} : Object.fromEntries(result.error.issues.map(({ path, message }) => [path[0], message]))
}

test('a new contact starts as a lead, and blanks are sent as empty', () => {
  expect(contactSchema.parse({ ...blankContact, name: ' Priya Shah ', phone: ' 555 0101 ', email: '  ' })).toEqual({
    name: 'Priya Shah',
    status: 'lead',
    email: null,
    phone: '555 0101',
    job_title: null,
    organization_id: null,
  })
})

test('a name is required', () => expect(errors({ name: ' ' })).toEqual({ name: 'Enter a name' }))

test.each(['priya@tarn.example.com', ' p.shah+work@example.co.uk ', ''])('"%s" is a good email', (email) => {
  expect(errors({ email })).toEqual({})
})

// The same as in the backend's test_records.py.
test.each(['priya', 'priya@', '@example.com', 'priya@example', 'a b@example.com', 'a@b@example.com', 'a@example..com'])(
  '"%s" is not an email',
  (email) => expect(errors({ email })).toEqual({ email: 'Enter an email address, such as name@example.com' }),
)

test('a saved contact fills in the form, and comes back unchanged', () => {
  const contact = {
    id: 1,
    name: 'Priya Shah',
    email: null,
    phone: '555',
    job_title: 'Director',
    status: 'qualified',
    organization_id: 3,
    organization_name: 'Tarn',
  } as Contact
  expect(contactFields(contact)).toEqual({
    name: 'Priya Shah',
    email: '',
    phone: '555',
    job_title: 'Director',
    status: 'qualified',
    organization_id: '3',
  })
  expect(contact).toMatchObject(contactSchema.parse(contactFields(contact)))
})
