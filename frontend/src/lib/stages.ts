export const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] as const
export type Stage = (typeof STAGES)[number]

/** The same as in the backend's rules.py, so the form can fill them in. A browser test checks that they match. */
export const USUAL_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
}

export function isOpen(stage: Stage) {
  return stage !== 'Won' && stage !== 'Lost'
}

/** `fill` is for headers and bars, with `on` for text over it, and `tint` is the unfilled part of a bar. */
export const STAGE_COLORS: Record<Stage, { fill: string; on: string; tint: string }> = {
  New: { fill: 'bg-sea', on: 'text-midnight', tint: 'bg-sea/20' },
  Qualified: { fill: 'bg-marigold', on: 'text-midnight', tint: 'bg-marigold/25' },
  Proposal: { fill: 'bg-coral', on: 'text-midnight', tint: 'bg-coral/25' },
  Negotiation: { fill: 'bg-cerulean', on: 'text-white', tint: 'bg-cerulean/20' },
  Won: { fill: 'bg-midnight', on: 'text-white', tint: 'bg-midnight/15' },
  Lost: { fill: 'bg-slate', on: 'text-white', tint: 'bg-slate/15' },
}
