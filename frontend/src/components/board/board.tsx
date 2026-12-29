import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Deal } from '@/api/types'
import { columnsOf, type Columns, type Move } from '@/lib/board'
import { indexAt, step, type Place } from '@/lib/place'
import { isOpen, STAGES, type Stage } from '@/lib/stages'
import { Card } from './card'
import { Column, GAP, type ColumnHandle } from './column'
import { ReopenDialog } from './reopen-dialog'

/** `asking` is after a won or lost deal is dropped on an open stage, until there's a new close date. */
type Moving = { deal: Deal; place: Place; height: number; how: 'pointer' | 'keyboard' | 'asking' }

const NOTHING = () => undefined
const silent = {
  onDragStart: NOTHING,
  onDragMove: NOTHING,
  onDragOver: NOTHING,
  onDragEnd: NOTHING,
  onDragCancel: NOTHING,
}

const INSTRUCTIONS =
  'Press Enter to open a deal, or Space to pick up its card. Move it with the arrow keys, or Home and End, then press Space to drop it or Escape to cancel.'

/** How many cards each column has, without the one being moved. */
function othersIn(columns: Columns, { id }: Deal) {
  return Object.fromEntries(
    STAGES.map((stage) => [stage, columns[stage].filter((deal) => deal.id !== id).length]),
  ) as Record<Stage, number>
}

function describe({ stage, index }: Place, others: Record<Stage, number>) {
  return `${stage}, place ${index + 1} of ${others[stage] + 1}.`
}

/** Only tells dnd-kit which column to scroll. The place in it is worked out below. */
const nearestColumn: CollisionDetection = ({ pointerCoordinates, droppableRects }) => {
  if (!pointerCoordinates) return []
  const { x } = pointerCoordinates
  const distance = (id: Stage) => {
    const rect = droppableRects.get(id)
    return rect ? Math.max(rect.left - x, x - rect.right, 0) : Infinity
  }
  return [{ id: STAGES.reduce((best, id) => (distance(id) < distance(best) ? id : best)) }]
}

type BoardProps = { deals: Deal[]; onMove: (move: Move) => void; onAdd: (stage: Stage) => void }

export function Board({ deals, onMove, onAdd }: BoardProps) {
  const columns = useMemo(() => columnsOf(deals), [deals])
  const [moving, setMovingState] = useState<Moving | null>(null)
  // The sensors keep the functions they started with, so the latest state is read from here.
  const latest = useRef({ columns, moving })
  latest.current.columns = columns
  const setMoving = useCallback((next: Moving | null) => {
    latest.current.moving = next
    setMovingState(next)
  }, [])
  const setPlace = useCallback(
    (place: Place) => {
      const now = latest.current.moving
      if (now && (now.place.stage !== place.stage || now.place.index !== place.index)) setMoving({ ...now, place })
    },
    [setMoving],
  )

  const handles = useRef(new Map<Stage, ColumnHandle>())
  const register = useCallback((stage: Stage, handle: ColumnHandle | null) => {
    if (handle) handles.current.set(stage, handle)
    else handles.current.delete(stage)
  }, [])

  // Follows the pointer. dnd-kit moves the card; this moves the space it would land in, also when a column scrolls.
  const pointer = useRef({ x: 0, y: 0, grabbed: 0 })
  const followPointer = useCallback(() => {
    const { x, y, grabbed } = pointer.current
    let nearest: { stage: Stage; distance: number } | null = null
    for (const [stage, { section }] of handles.current) {
      const { left, right } = section.getBoundingClientRect()
      const distance = Math.max(left - x, x - right, 0)
      if (!nearest || distance < nearest.distance) nearest = { stage, distance }
    }
    if (!nearest) return
    const { scroller, heights } = handles.current.get(nearest.stage)!
    const top = y - grabbed - scroller.getBoundingClientRect().top + scroller.scrollTop
    setPlace({ stage: nearest.stage, index: indexAt(top, heights(), GAP) })
  }, [setPlace])

  const byPointer = moving?.how === 'pointer'
  useEffect(() => {
    if (!byPointer) return
    let frame = 0
    const soon = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(followPointer)
    }
    const onPointerMove = ({ clientX, clientY }: PointerEvent) => {
      Object.assign(pointer.current, { x: clientX, y: clientY })
      soon()
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('scroll', soon, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', soon, true)
    }
  }, [byPointer, followPointer])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ['Space'], cancel: ['Escape', 'Tab'], end: ['Space', 'Enter'] },
      coordinateGetter: (event) => {
        const { columns, moving } = latest.current
        if (!moving) return undefined
        const places = othersIn(columns, moving.deal)
        const place = step(event.code, moving.place, places)
        if (place) {
          event.preventDefault()
          setPlace(place)
          say(describe(place, places))
        }
        return undefined
      },
    }),
  )

  const [said, say] = useState('')
  /** Puts the keyboard back on a card, scrolling to it first because it may not be drawn yet. */
  function focusCard({ id }: Deal) {
    // After React has drawn the card in its place.
    requestAnimationFrame(() => {
      for (const stage of STAGES) {
        const index = latest.current.columns[stage].findIndex((deal) => deal.id === id)
        if (index !== -1) handles.current.get(stage)?.scrollTo(index)
      }
      let tries = 20
      const focus = () => {
        const card = document.querySelector<HTMLElement>(`[data-deal="${id}"]`)
        if (card) card.focus()
        else if (tries--) requestAnimationFrame(focus)
      }
      focus()
    })
  }

  function start({ active, activatorEvent }: DragStartEvent) {
    const deal = deals.find(({ id }) => id === active.id)
    if (!deal) return
    const element = document.querySelector(`[data-deal="${deal.id}"]`)!.getBoundingClientRect()
    if (activatorEvent instanceof PointerEvent) {
      pointer.current = {
        x: activatorEvent.clientX,
        y: activatorEvent.clientY,
        grabbed: activatorEvent.clientY - element.top,
      }
    }
    const place = { stage: deal.stage, index: columns[deal.stage].indexOf(deal) }
    say(`Picked up ${deal.name}. ${describe(place, othersIn(columns, deal))}`)
    setMoving({
      deal,
      place,
      height: element.height,
      how: activatorEvent instanceof KeyboardEvent ? 'keyboard' : 'pointer',
    })
  }

  function drop() {
    if (latest.current.moving?.how === 'pointer') followPointer()
    const { moving } = latest.current
    if (!moving) return
    const { deal, place, how } = moving
    if (!isOpen(deal.stage) && isOpen(place.stage)) return setMoving({ ...moving, how: 'asking' })
    finish(moving)
    if (how === 'keyboard') focusCard(deal)
  }

  function finish({ deal, place }: Moving, closeDate?: string) {
    setMoving(null)
    say(`Dropped ${deal.name}. ${describe(place, othersIn(columns, deal))}`)
    if (place.stage === deal.stage && place.index === columns[deal.stage].findIndex(({ id }) => id === deal.id)) return
    const others = columns[place.stage].filter(({ id }) => id !== deal.id)
    onMove({ dealId: deal.id, stage: place.stage, beforeId: others[place.index]?.id ?? null, closeDate })
  }

  function cancel() {
    const { moving } = latest.current
    setMoving(null)
    if (!moving) return
    say(`${moving.deal.name} is back where it was.`)
    if (moving.how !== 'pointer') focusCard(moving.deal)
  }

  const lifted = moving?.deal
  const shown = useMemo(() => {
    if (!lifted) return columns
    const { id, stage } = lifted
    return { ...columns, [stage]: columns[stage].filter((deal) => deal.id !== id) }
  }, [columns, lifted])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={nearestColumn}
      autoScroll={{ enabled: byPointer, layoutShiftCompensation: false }}
      accessibility={{
        announcements: silent,
        screenReaderInstructions: { draggable: INSTRUCTIONS },
        restoreFocus: false,
      }}
      onDragStart={start}
      onDragEnd={drop}
      onDragCancel={cancel}
    >
      <div data-fill className="grid min-h-0 flex-1 grid-cols-[repeat(6,minmax(188px,1fr))] gap-3.5 overflow-x-auto">
        {STAGES.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            all={columns[stage]}
            deals={shown[stage]}
            space={
              moving?.place.stage === stage
                ? {
                    index: moving.place.index,
                    height: moving.height,
                    deal: moving.deal,
                    showCard: moving.how !== 'pointer',
                  }
                : null
            }
            register={register}
            onAdd={onAdd}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {byPointer && (
          <Card deal={moving.deal} className="cursor-grabbing bg-lifted shadow-[0_12px_32px_rgb(7_59_76/0.28)]" />
        )}
      </DragOverlay>
      <div aria-live="assertive" className="sr-only">
        {said}
      </div>
      {moving?.how === 'asking' && (
        <ReopenDialog
          deal={moving.deal}
          stage={moving.place.stage}
          onCancel={cancel}
          onReopen={(closeDate) => {
            finish(moving, closeDate)
            focusCard(moving.deal)
          }}
        />
      )}
    </DndContext>
  )
}
