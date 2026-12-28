import type { DashboardData } from '@/api/types'

/** For tests: what the dashboard gets when there are no records. */
export const EMPTY_DASHBOARD: DashboardData = {
  today: '2026-12-26',
  months: Array.from({ length: 12 }, (_, i) => ({
    month: `2026-${String(i + 1).padStart(2, '0')}`,
    revenue: 0,
    deals: 0,
  })),
  open: { count: 0, value: 0, expected: 0 },
  stages: (['New', 'Qualified', 'Proposal', 'Negotiation'] as const).map((stage) => ({
    stage,
    count: 0,
    value: 0,
    expected: 0,
  })),
  funnel: (['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'] as const).map((stage) => ({
    stage,
    count: 0,
    value: 0,
  })),
  follow_ups: [],
  recently_done: [],
  recent: [],
}
