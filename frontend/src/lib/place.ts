import { STAGES, type Stage } from './stages'

/** A gap in a column that a card can land in. 0 is above the first card. */
export type Place = { stage: Stage; index: number }

/**
 * Where a dragged card would land, from how far its top edge is below the start of the column.
 * `heights` are the other cards', in order. It passes a card once its top edge is past that card's middle.
 */
export function indexAt(top: number, heights: number[], gap: number) {
  let start = 0
  for (const [index, height] of heights.entries()) {
    if (top <= start + height / 2) return index
    start += height + gap
  }
  return heights.length
}

/** The next place for a key, or null for a key that doesn't move cards. `counts` leaves out the card being moved. */
export function step(key: string, { stage, index }: Place, counts: Record<Stage, number>): Place | null {
  const sideways = (by: number) => {
    const next = STAGES[STAGES.indexOf(stage) + by]
    return next ? { stage: next, index: Math.min(index, counts[next]) } : { stage, index }
  }
  switch (key) {
    case 'ArrowUp':
      return { stage, index: Math.max(0, index - 1) }
    case 'ArrowDown':
      return { stage, index: Math.min(counts[stage], index + 1) }
    case 'Home':
      return { stage, index: 0 }
    case 'End':
      return { stage, index: counts[stage] }
    case 'ArrowLeft':
      return sideways(-1)
    case 'ArrowRight':
      return sideways(1)
    default:
      return null
  }
}
