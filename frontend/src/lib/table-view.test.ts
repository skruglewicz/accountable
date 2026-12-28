import { expect, test } from 'vitest'
import { readView, writeView, type ViewRules } from './table-view'

const RULES: ViewRules = {
  columns: ['name', 'value'],
  firstSort: { id: 'name', desc: false },
  statuses: ['lead', 'customer'],
}
const read = (address: string, rules = RULES) => readView(new URLSearchParams(address), rules)
const FIRST = { search: '', status: '', sort: { id: 'name', desc: false }, page: 1 }

test('a plain address is the first view, and the first view is a plain address', () => {
  expect(read('')).toEqual(FIRST)
  expect(writeView(FIRST, RULES).toString()).toBe('')
})

test('a view survives being written in the address', () => {
  const view = { search: 'R&D = 50% ', status: 'customer', sort: { id: 'value', desc: true }, page: 3 }
  const address = writeView(view, RULES).toString()
  expect(read(address)).toEqual(view)
  expect(read(writeView({ ...FIRST, sort: { id: 'name', desc: true } }, RULES).toString()).sort).toEqual({
    id: 'name',
    desc: true,
  })
})

test.each(['sort=nonsense', 'sort=-', 'status=boss', 'page=0', 'page=-2', 'page=1.5', 'page=lots', 'page=1e9999'])(
  '%s in the address is ignored',
  (address) => expect(read(address)).toEqual(FIRST),
)

test('a status means nothing to a table without that filter', () => {
  expect(read('status=lead', { ...RULES, statuses: undefined }).status).toBe('')
})
