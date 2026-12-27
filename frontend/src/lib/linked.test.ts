import { expect, test } from 'vitest'
import type { Contact, Deal } from '@/api/types'
import { byName, openFirst } from './linked'

test('open deals come first, soonest first, then closed ones, latest first', () => {
  const deal = (name: string, stage: string, close_date: string) => ({ name, stage, close_date }) as Deal
  const deals = [
    deal('old win', 'Won', '2026-01-10'),
    deal('later', 'New', '2027-03-01'),
    deal('recent loss', 'Lost', '2026-11-10'),
    deal('soon', 'Proposal', '2026-12-30'),
  ]
  expect(openFirst(deals).map(({ name }) => name)).toEqual(['soon', 'later', 'recent loss', 'old win'])
})

test('contacts are in order of their names', () => {
  const contacts = ['Zoe', 'émile', 'Dev'].map((name) => ({ name }) as Contact)
  expect(byName(contacts).map(({ name }) => name)).toEqual(['Dev', 'émile', 'Zoe'])
})
