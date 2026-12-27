/** What each kind of record is called on screen. The keys are also the paths in the API and, but for activities, the pages. */
export const KINDS = {
  organizations: { title: 'Organizations', one: 'organization' },
  contacts: { title: 'Contacts', one: 'contact' },
  deals: { title: 'Deals', one: 'deal' },
  activities: { title: 'Activities', one: 'activity' },
} as const
export type AnyKind = keyof typeof KINDS
/** The kinds with a table and pages of their own. An activity is always part of a contact's or a deal's. */
export type Kind = Exclude<AnyKind, 'activities'>

/** "contact saved" as the start of a sentence. */
export function sentence(text: string) {
  return text[0].toUpperCase() + text.slice(1)
}
