import { expect, test } from 'vitest'
import { changed } from './fields'

test('only the fields that changed are sent', () => {
  const saved = { id: 1, name: 'Priya', phone: null, email: 'p@example.com' }
  expect(changed(saved, { name: 'Priya', phone: '555', email: null })).toEqual({ phone: '555', email: null })
  expect(changed(saved, { name: 'Priya', phone: null })).toEqual({})
})
