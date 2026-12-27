import type { Links } from '@/api/types'

function counts(...found: [number, string, string][]) {
  const some = found.filter(([count]) => count)
  return {
    any: some.length > 0,
    text: some.map(([count, one, many]) => `${count} ${count === 1 ? one : many}`).join(' and '),
  }
}

const DEAL = ['deal', 'deals'] as const
const ACTIVITY = ['activity', 'activities'] as const

/** What else a deletion affects, with the real counts. Kinds of record with none are left out. */
export function deleteMessage<Kind extends keyof Links>(kind: Kind, links: Links[Kind]) {
  const { contacts = 0, deals = 0, activities = 0, stage_changes = 0 } = links as Record<string, number | undefined>
  const stay = counts([contacts, 'contact', 'contacts'], [deals, ...DEAL])
  const go = counts([activities, ...ACTIVITY], [stage_changes, 'stage change', 'stage changes'])
  return [
    stay.any && `${stay.text} will stay, with no ${kind === 'organizations' ? 'organization' : 'main contact'}.`,
    go.any && `${go.text} will be deleted.`,
    "This can't be undone.",
  ]
    .filter(Boolean)
    .join(' ')
}
