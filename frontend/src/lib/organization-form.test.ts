import { expect, test } from 'vitest'
import type { Organization } from '@/api/types'
import { blankOrganization, industriesIn, organizationFields, organizationSchema } from './organization-form'

function errors(values: object) {
  const result = organizationSchema.safeParse({ ...blankOrganization, name: 'Acme', ...values })
  return result.success ? {} : Object.fromEntries(result.error.issues.map(({ path, message }) => [path[0], message]))
}

test('blanks are sent as empty, and a name is required', () => {
  expect(organizationSchema.parse({ ...blankOrganization, name: ' Acme ', website: ' ' })).toEqual({
    name: 'Acme',
    website: null,
    industry: null,
    notes: null,
  })
  expect(errors({ name: '' })).toEqual({ name: 'Enter a name' })
})

// Both lists are the same as in the backend's test_records.py.
test.each([
  'acme.com',
  ' www.acme.com/about?a=b ',
  'acme.com:8080',
  'acme.com/?next=http://other.com',
  'http://acme.com',
  'HTTPS://acme.com',
])('"%s" is a good website', (website) => expect(errors({ website })).toEqual({}))

test.each([
  'acme',
  'ftp://acme.com',
  'javascript:alert(1)',
  'javascript://acme.com/%0aalert(1)',
  'mailto:a@acme.com',
  'https://',
  'https://acme',
  'two words.com',
  'acme.com:port',
  'https://acme..com',
  'http://[acme.com',
])('"%s" is not a website', (website) => {
  expect(errors({ website })).toEqual({ website: 'Enter a web address, such as acme.com' })
})

test('a saved organization fills in the form', () => {
  const saved = { id: 1, name: 'Acme', website: 'https://acme.com', industry: null, notes: 'Two sites' } as Organization
  expect(organizationFields(saved)).toEqual({
    name: 'Acme',
    website: 'https://acme.com',
    industry: '',
    notes: 'Two sites',
  })
})

test('industries are suggested once each, in order', () => {
  const using = (...industries: (string | null)[]) => industriesIn(industries.map((industry) => ({ industry })))
  expect(using('Retail', null, 'Finance', 'Retail')).toEqual(['Finance', 'Retail'])
})
