import { expect, test } from 'vitest'
import { deleteMessage } from './delete-message'

test.each([
  [
    'contacts',
    { deals: 2, activities: 4 },
    "2 deals will stay, with no main contact. 4 activities will be deleted. This can't be undone.",
  ],
  [
    'contacts',
    { deals: 1, activities: 1 },
    "1 deal will stay, with no main contact. 1 activity will be deleted. This can't be undone.",
  ],
  ['contacts', { deals: 0, activities: 0 }, "This can't be undone."],
  [
    'organizations',
    { contacts: 3, deals: 1 },
    "3 contacts and 1 deal will stay, with no organization. This can't be undone.",
  ],
  ['organizations', { contacts: 0, deals: 2 }, "2 deals will stay, with no organization. This can't be undone."],
  [
    'deals',
    { activities: 5, stage_changes: 1 },
    "5 activities and 1 stage change will be deleted. This can't be undone.",
  ],
  ['deals', { activities: 0, stage_changes: 3 }, "3 stage changes will be deleted. This can't be undone."],
] as const)('deleting from %s with %o', (kind, links, message) => {
  expect(deleteMessage(kind, links)).toBe(message)
})
