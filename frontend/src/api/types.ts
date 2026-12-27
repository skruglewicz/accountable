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

export type Activity = {
  kind: 'activity'
  id: number
  type: 'note' | 'call' | 'email'
  description: string
  occurred_at: string
  follow_up_date: string | null
  done_at: string | null
  /** Null unless there's a follow-up that isn't done and is past its date. */
  overdue_days: number | null
  /** It belongs to one contact or one deal, never both. */
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
}

/** Written by the app when a deal's stage changes. It can't be edited or deleted. */
export type StageChange = {
  kind: 'stage_change'
  id: number
  from_stage: Stage
  to_stage: Stage
  /** "Moved from New to Qualified" */
  description: string
  occurred_at: string
  deal_id: number
  deal_name: string
}

/** What a page about one record of each kind shows. */
export type Records = { organizations: Organization; contacts: Contact; deals: Deal }

/** How many records are linked to one, for the question asked before deleting it. */
export type Links = {
  organizations: { contacts: number; deals: number }
  contacts: { deals: number; activities: number }
  deals: { activities: number; stage_changes: number }
}

type Totals = { count: number; value: number; expected: number }

/** Everything on the dashboard, worked out by the backend. */
export type DashboardData = {
  /** The date the backend treats as today. */
  today: string
  /** Deals won in each of the last twelve months, such as 2026-12, ending with this one. */
  months: { month: string; revenue: number; deals: number }[]
  open: Totals
  stages: ({ stage: Stage } & Totals)[]
  /** All deals that reached each stage. */
  funnel: { stage: Stage; count: number; value: number }[]
  /** Not done yet, soonest first. */
  follow_ups: Activity[]
  /** The last ten marked done, latest first. */
  recently_done: Activity[]
  recent: (Activity | StageChange)[]
}
