import type { Stage } from '@/lib/stages'

export type Organization = {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contacts: number
  open_deals: number
  open_value: number
  created_at: string
  updated_at: string
}

export type Contact = {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: 'lead' | 'qualified' | 'customer'
  organization_id: number | null
  organization_name: string | null
  created_at: string
  updated_at: string
}

export type Deal = {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  value: number
  probability: number
  close_date: string
  position: number
  furthest_stage: Stage
  /** Null unless the deal is open and past its close date. */
  late_days: number | null
  created_at: string
  updated_at: string
}

/** How many records are linked to one, for the question asked before deleting it. */
export type Links = {
  organizations: { contacts: number; deals: number }
  contacts: { deals: number; activities: number }
  deals: { activities: number; stage_changes: number }
}
