import { z } from 'zod'
import type { Contact } from '@/api/types'
import { link, name, optionalText } from './fields'

export const STATUSES = ['lead', 'qualified', 'customer'] as const
export const STATUS_NAMES: Record<Contact['status'], string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

// The same check as in the backend's schemas.py.
const EMAIL = /^[^\s@]+@[^\s@.:/]+(\.[^\s@.:/]+)+$/

export const contactSchema = z.object({
  name,
  status: z.enum(STATUSES),
  organization_id: link,
  job_title: optionalText,
  email: optionalText.refine(
    (email) => !email || EMAIL.test(email),
    'Enter an email address, such as name@example.com',
  ),
  phone: optionalText,
})

export type ContactFields = z.input<typeof contactSchema>
export type ContactToSend = z.output<typeof contactSchema>

export const blankContact: ContactFields = {
  name: '',
  status: 'lead',
  organization_id: '',
  job_title: '',
  email: '',
  phone: '',
}

export function contactFields(contact: Contact): ContactFields {
  return {
    name: contact.name,
    status: contact.status,
    organization_id: String(contact.organization_id ?? ''),
    job_title: contact.job_title ?? '',
    email: contact.email ?? '',
    phone: contact.phone ?? '',
  }
}
