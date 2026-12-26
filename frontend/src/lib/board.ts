import type { Deal } from '@/api/types'
import { isOpen, STAGES, USUAL_PROBABILITY, type Stage } from './stages'

/** Puts a deal in a column, just above another one or last. `closeDate` is for reopening a won or lost deal. */
export type Move = { dealId: number; stage: Stage; beforeId: number | null; closeDate?: string }

export type Columns = Record<Stage, Deal[]>

export function columnsOf(deals: Deal[]): Columns {
  const columns = Object.fromEntries(STAGES.map((stage) => [stage, [] as Deal[]])) as Columns
  for (const deal of deals) columns[deal.stage].push(deal)
  for (const stage of STAGES) columns[stage].sort((a, b) => a.position - b.position || a.id - b.id)
  return columns
}

export function totalsOf(deals: Deal[]) {
  let value = 0
  let hundredths = 0
  for (const deal of deals) {
    value += deal.value
    hundredths += deal.value * deal.probability
  }
  return { count: deals.length, value, expected: Math.round(hundredths / 100) }
}

export function openTotals(deals: Deal[]) {
  return totalsOf(deals.filter(({ stage }) => isOpen(stage)))
}

/** The deals as they'll be once a move is saved, so the board can show it at once. Safe to apply twice. */
export function applyMove(deals: Deal[], { dealId, stage, beforeId, closeDate }: Move, today: string): Deal[] {
  const deal = deals.find(({ id }) => id === dealId)
  if (!deal) return deals

  let moved = deal
  if (deal.stage !== stage) {
    moved = {
      ...deal,
      stage,
      probability: USUAL_PROBABILITY[stage],
      close_date: isOpen(stage) ? (closeDate ?? deal.close_date) : today,
      late_days: isOpen(stage) && isOpen(deal.stage) ? deal.late_days : null,
    }
  }
  const column = columnsOf(deals)[stage].filter(({ id }) => id !== dealId)
  const found = beforeId === null ? -1 : column.findIndex(({ id }) => id === beforeId)
  column.splice(found === -1 ? column.length : found, 0, moved)

  const places = new Map(column.map(({ id }, place) => [id, place]))
  return deals.map((each) => {
    const next = each.id === dealId ? moved : each
    const position = places.get(each.id)
    return position === undefined || position === next.position ? next : { ...next, position }
  })
}
