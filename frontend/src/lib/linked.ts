import type { Contact, Deal } from '@/api/types'
import { isOpen } from './stages'

/** Open deals, soonest to close first, then won and lost ones, latest first. */
export function openFirst(deals: Deal[]) {
  const soonest = deals.toSorted((a, b) => a.close_date.localeCompare(b.close_date))
  return [...soonest.filter(({ stage }) => isOpen(stage)), ...soonest.filter(({ stage }) => !isOpen(stage)).reverse()]
}

export function byName(contacts: Contact[]) {
  return contacts.toSorted((a, b) => a.name.localeCompare(b.name))
}
