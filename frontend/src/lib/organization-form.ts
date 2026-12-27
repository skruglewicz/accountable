import { z } from 'zod'
import type { Organization } from '@/api/types'
import { name, optionalText } from './fields'

// The backend has the last word, and adds the https:// to an address typed without it.
const WEBSITE = /^(https?:\/\/)?[^\s@.:/?#[\]]+(\.[^\s@.:/?#[\]]+)+(:\d+)?([/?#]\S*)?$/i

export const organizationSchema = z.object({
  name,
  website: optionalText.refine((website) => !website || WEBSITE.test(website), 'Enter a web address, such as acme.com'),
  industry: optionalText,
  notes: optionalText,
})

export type OrganizationFields = z.input<typeof organizationSchema>
export type OrganizationToSend = z.output<typeof organizationSchema>

export const blankOrganization: OrganizationFields = { name: '', website: '', industry: '', notes: '' }

export function organizationFields(organization: Organization): OrganizationFields {
  return {
    name: organization.name,
    website: organization.website ?? '',
    industry: organization.industry ?? '',
    notes: organization.notes ?? '',
  }
}

/** The industries already in use, to suggest. */
export function industriesIn(organizations: { industry: string | null }[]) {
  return [...new Set(organizations.flatMap(({ industry }) => industry ?? []))].sort((a, b) => a.localeCompare(b))
}
