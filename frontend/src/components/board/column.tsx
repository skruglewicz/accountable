import { useDraggable, useDroppable } from '@dnd-kit/core'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Plus } from 'lucide-react'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import type { Deal } from '@/api/types'
import { totalsOf } from '@/lib/board'
import { formatMoney } from '@/lib/format'
import { STAGE_COLORS, type Stage } from '@/lib/stages'
import { cn } from '@/lib/utils'
import { Card } from './card'

/** Pixels between cards. */
export const GAP = 10
const SPACE = 'space'

/** What the board needs to know about a column to work out where a card would land. */
export type ColumnHandle = {
  section: HTMLElement
  scroller: HTMLElement
  /** The height of each card, drawn or not, without the space for the one being moved. */
  heights: () => number[]
  scrollTo: (index: number) => void
}

type ColumnProps = {
  stage: Stage
  /** Every deal in the column, for its totals. They change once a card lands, not while it's in the air. */
  all: Deal[]
  /** The cards to draw: all of them, without the one being moved. */
  deals: Deal[]
  /** Where the card being moved would land, and how tall it is. */
  space: { index: number; height: number; deal: Deal; showCard: boolean } | null
  register: (stage: Stage, handle: ColumnHandle | null) => void
  onAdd: (stage: Stage) => void
}

export const Column = memo(function Column({ stage, all, deals, space, register, onAdd }: ColumnProps) {
  const section = useRef<HTMLElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const { setNodeRef } = useDroppable({ id: stage })

  const spaceIndex = space?.index
  const rows = useMemo<(Deal | typeof SPACE)[]>(
    () => (spaceIndex === undefined ? deals : deals.toSpliced(spaceIndex, 0, SPACE as never)),
    [deals, spaceIndex],
  )
  // Only the cards in view are drawn, with a few either side.
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    getItemKey: (index) => {
      const row = rows[index]
      return row === SPACE ? SPACE : (row as Deal).id
    },
    estimateSize: (index) => (rows[index] === SPACE ? (space?.height ?? 0) : 156),
    gap: GAP,
    overscan: 3,
    paddingEnd: 20,
  })

  useLayoutEffect(() => {
    register(stage, {
      section: section.current!,
      scroller: scroller.current!,
      heights: () => virtualizer.measurementsCache.filter(({ key }) => key !== SPACE).map(({ size }) => size),
      scrollTo: (index) => virtualizer.scrollToIndex(index, { align: 'auto' }),
    })
    return () => register(stage, null)
  }, [stage, register, virtualizer])

  // A card moved by keyboard stays on screen, and keeps the keyboard, wherever it goes.
  const showCard = space?.showCard
  useEffect(() => {
    if (!showCard || spaceIndex === undefined) return
    section.current!.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    virtualizer.scrollToIndex(spaceIndex, { align: 'auto' })
  }, [showCard, spaceIndex, virtualizer])

  const { fill, on } = STAGE_COLORS[stage]
  const { count, value, expected } = totalsOf(all)

  return (
    <section ref={section} aria-label={stage} className="flex min-h-0 flex-col">
      <header className={cn('rounded-[18px] px-4 pt-3.5 pb-3', fill, on)}>
        <h2 className="flex justify-between text-[19px] leading-[1.3] font-bold">
          {stage}
          <span className="font-mono tracking-tighter">
            {count}
            <span className="sr-only">{count === 1 ? ' deal' : ' deals'}</span>
          </span>
        </h2>
        <p className="font-mono text-2xl leading-[1.45] font-bold tracking-tighter">{formatMoney(value)}</p>
      </header>
      <div className="flex items-center justify-between px-1 py-2.5 text-[13px]">
        <span>
          <span className="font-mono tracking-tight">{formatMoney(expected)}</span> expected
        </span>
        <button
          type="button"
          aria-label={`Add deal to ${stage}`}
          onClick={() => onAdd(stage)}
          className="grid size-[30px] place-items-center rounded-full bg-panel transition-colors hover:bg-soft"
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 [scrollbar-width:none] overflow-y-auto rounded-t-2xl">
        <ul ref={setNodeRef} className="relative min-h-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map(({ index, key, start }) => {
            const row = rows[index]
            return (
              <li
                key={key}
                aria-setsize={rows.length}
                aria-posinset={index + 1}
                data-index={index}
                ref={row === SPACE ? undefined : virtualizer.measureElement}
                className="absolute inset-x-0 top-0"
                style={{ transform: `translateY(${start}px)` }}
              >
                {row === SPACE ? (
                  <div className="rounded-2xl bg-soft" style={{ height: space!.height }}>
                    {space!.showCard && (
                      <Card deal={space!.deal} className="h-full bg-lifted ring-3 ring-cerulean ring-inset" />
                    )}
                  </div>
                ) : (
                  <DraggableCard deal={row as Deal} />
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
})

const DraggableCard = memo(function DraggableCard({ deal }: { deal: Deal }) {
  const { setNodeRef, attributes, listeners } = useDraggable({ id: deal.id, attributes: { roleDescription: 'card' } })
  const navigate = useNavigate()
  const open = () => void navigate(`/deals/${deal.id}`)
  return (
    <div
      ref={setNodeRef}
      data-deal={deal.id}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      // dnd-kit keeps the click at the end of a drag to itself, so this is only ever a click.
      onClick={open}
      onKeyDown={(event: KeyboardEvent) => {
        // Not while Enter is still held down from dropping the card.
        if (event.key === 'Enter' && !event.repeat) open()
        else listeners?.onKeyDown?.(event)
      }}
      className="cursor-grab rounded-2xl -outline-offset-3 focus-visible:-outline-offset-3"
    >
      <Card
        deal={deal}
        className="transition-[background-color,box-shadow] hover:bg-lifted hover:shadow-[0_4px_14px_rgb(7_59_76/0.14)]"
      />
    </div>
  )
})
