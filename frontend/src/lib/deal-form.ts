import { z } from 'zod'
import type { Deal } from '@/api/types'
import { changed, link, name } from './fields'
import { formatMoney } from './format'
import { isOpen, STAGES, USUAL_PROBABILITY, type Stage } from './stages'

const MOST_DOLLARS = 1_000_000_000

/** What's in the form's fields: all text, as typed. */
export type DealFields = {
  name: string
  stage: Stage
  value: string
  probability: string
  close_date: string
  organization_id: string
  contact_id: string
}

/** Checks the fields and turns them into what the backend expects. The messages match the backend's. */
export function dealSchema(today: string, saved?: Deal) {
  return z
    .object({
      name,
      stage: z.enum(STAGES),
      value: z
        .string()
        .transform((typed) => typed.replace(/[$,\s]/g, ''))
        .pipe(
          z
            .string()
            .regex(/^\d+$/, 'Enter a whole number of dollars, zero or more')
            .transform(Number)
            .refine((dollars) => dollars <= MOST_DOLLARS, `Enter ${formatMoney(MOST_DOLLARS)} or less`),
        ),
      probability: z
        .string()
        .trim()
        .regex(/^(\d{1,2}|100)?$/, 'Enter a whole number from 0 to 100')
        .transform((typed) => (typed === '' ? null : Number(typed))),
      close_date: z.iso.date('Choose a date'),
      organization_id: link,
      contact_id: link,
    })
    .superRefine((deal, context) => {
      const refuse = (message: string) => context.addIssue({ code: 'custom', path: ['close_date'], message })
      if (!isOpen(deal.stage)) {
        // A date that isn't changing is left alone, as in the backend.
        const unchanged = deal.stage === saved?.stage && deal.close_date === saved.close_date
        if (deal.close_date > today && !unchanged) refuse(`A ${deal.stage.toLowerCase()} deal can't close in the future`)
      } else if (saved && !isOpen(saved.stage) && deal.close_date < today) {
        refuse('Choose today or a later date')
      }
    })
}

export type DealToSend = z.output<ReturnType<typeof dealSchema>>

export function blankDeal(stage: Stage, today: string): DealFields {
  return {
    name: '',
    stage,
    value: '',
    probability: String(USUAL_PROBABILITY[stage]),
    close_date: isOpen(stage) ? '' : today,
    organization_id: '',
    contact_id: '',
  }
}

export function dealFields(deal: Deal): DealFields {
  return {
    name: deal.name,
    stage: deal.stage,
    value: String(deal.value),
    probability: String(deal.probability),
    close_date: deal.close_date,
    organization_id: String(deal.organization_id ?? ''),
    contact_id: String(deal.contact_id ?? ''),
  }
}

/** What to send for a saved deal. */
export function dealChanges(saved: Deal, deal: DealToSend) {
  const changes = changed(saved, deal)
  // The backend fills these in when they're left out, so what the form shows is always sent.
  if (changes.stage) Object.assign(changes, { probability: deal.probability, close_date: deal.close_date })
  if (changes.contact_id !== undefined) changes.organization_id = deal.organization_id
  return changes
}

/** What else changes in the form when a stage is chosen. `saved` is the deal as it was, when editing one. */
export function chooseStage(fields: DealFields, stage: Stage, today: string, saved?: Deal) {
  if (stage === saved?.stage) return { probability: String(saved.probability), close_date: saved.close_date }
  const probability = String(USUAL_PROBABILITY[stage])
  let { close_date } = fields
  if (!isOpen(stage)) {
    // A saved deal closes today. For one being added, a past date already typed is when it closed.
    if (saved || !close_date || close_date > today) close_date = today
  } else if (!isOpen(fields.stage)) {
    if (saved) close_date = isOpen(saved.stage) ? saved.close_date : ''
    // Today was filled in for the closed stage, so it isn't anyone's choice of an expected date.
    else if (close_date === today) close_date = ''
  }
  return { probability, close_date }
}

/** The organization once a main contact is chosen: theirs if it was empty, otherwise unchanged. */
export function chooseContact(
  fields: DealFields,
  contactId: string,
  contacts: { id: number; organization_id: number | null }[],
) {
  if (fields.organization_id) return fields.organization_id
  return String(contacts.find(({ id }) => String(id) === contactId)?.organization_id ?? '')
}
