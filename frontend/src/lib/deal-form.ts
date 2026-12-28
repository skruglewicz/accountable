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
        if (deal.close_date > today && !unchanged)
          refuse(`A ${deal.stage.toLowerCase()} deal can't close in the future`)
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
  // What the backend would fill in if it were left out is sent as the form shows it. Anything else is sent only if it
  // was changed, so a change made elsewhere in the meantime isn't undone.
  if (changes.stage) {
    changes.probability = deal.probability
    if (!isOpen(saved.stage) || !isOpen(deal.stage)) changes.close_date = deal.close_date
  }
  if (changes.contact_id && !deal.organization_id) changes.organization_id = null
  return changes
}

/** What the form held at each stage before another was chosen. The open stages share one expected close date. */
export type Left = {
  probability: Partial<Record<Stage, string>>
  close_date: Partial<Record<Stage | 'open', string>>
}
const NOTHING_LEFT: Left = { probability: {}, close_date: {} }

/** Remembers what the fields hold, before another stage is chosen. */
export function leaveStage(left: Partial<Left>, { stage, probability, close_date }: DealFields): Left {
  return {
    probability: { ...left.probability, [stage]: probability },
    close_date: { ...left.close_date, [isOpen(stage) ? 'open' : stage]: close_date },
  }
}

/**
 * What else changes in the form when a stage is chosen. `saved` is the deal as it was, when editing one. `left` is what
 * was typed at the stages chosen before, which comes back with them.
 */
export function chooseStage(fields: DealFields, stage: Stage, today: string, saved?: Deal, left = NOTHING_LEFT) {
  const usual = stage === saved?.stage ? saved.probability : USUAL_PROBABILITY[stage]
  return {
    probability: left.probability[stage] ?? String(usual),
    close_date: closeDateAt(fields, stage, today, saved, left),
  }
}

function closeDateAt(
  { stage: before, close_date }: DealFields,
  stage: Stage,
  today: string,
  saved: Deal | undefined,
  left: Left,
) {
  if (isOpen(stage)) {
    if (isOpen(before)) return close_date
    if (left.close_date.open) return left.close_date.open
    if (saved) return isOpen(saved.stage) ? saved.close_date : ''
    // Today was filled in for the closed stage, so it isn't anyone's choice of an expected date.
    return close_date === today ? '' : close_date
  }
  // A deal being added keeps its date between Won and Lost, so what was left there before doesn't matter.
  if ((saved || isOpen(before)) && left.close_date[stage]) return left.close_date[stage]
  if (stage === saved?.stage) return saved.close_date
  // A saved deal closes today. For one being added, a past date already typed is when it closed.
  return saved || !close_date || close_date > today ? today : close_date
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
