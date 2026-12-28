import { z } from 'zod'

/** What the forms' fields have in common. Fields hold text, as typed; checking one turns it into what's sent. */
export const name = z.string().trim().min(1, 'Enter a name')
export const optionalText = z.string().transform((typed) => typed.trim() || null)
export const link = z.string().transform((id) => (id ? Number(id) : null))

/** Only the fields that differ from the saved record, so a change made elsewhere in the meantime isn't undone. */
export function changed<Sent extends object>(saved: { [Field in keyof Sent]: unknown }, sent: Sent): Partial<Sent> {
  return Object.fromEntries(
    Object.entries(sent).filter(([field, value]) => value !== saved[field as keyof Sent]),
  ) as Partial<Sent>
}
