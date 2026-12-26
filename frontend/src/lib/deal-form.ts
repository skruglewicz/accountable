import { z } from 'zod'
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

const link = z.string().transform((id) => (id ? Number(id) : null))

/** Checks the fields and turns them into what the backend expects. The messages match the backend's. */
export function dealSchema(today: string) {
  return z
    .object({
      name: z.string().trim().min(1, 'Enter a name'),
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
      if (!isOpen(deal.stage) && deal.close_date > today) {
        context.addIssue({
          code: 'custom',
          path: ['close_date'],
          message: `A ${deal.stage.toLowerCase()} deal can't close in the future`,
        })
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

/** What else changes in the form when a stage is chosen. */
export function chooseStage(fields: DealFields, stage: Stage, today: string) {
  let { close_date } = fields
  if (!isOpen(stage) && (!close_date || close_date > today)) close_date = today
  // Today was filled in for the closed stage, so it isn't anyone's choice of an expected date.
  if (isOpen(stage) && !isOpen(fields.stage) && close_date === today) close_date = ''
  return { probability: String(USUAL_PROBABILITY[stage]), close_date }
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
