/** What each kind of record is called on screen. The keys are also the paths in the API. */
export const KINDS = {
  organizations: { title: 'Organizations', one: 'organization' },
  contacts: { title: 'Contacts', one: 'contact' },
  deals: { title: 'Deals', one: 'deal' },
} as const
export type Kind = keyof typeof KINDS

/** "contact saved" as the start of a sentence. */
export function sentence(text: string) {
  return text[0].toUpperCase() + text.slice(1)
}
