import { Check } from 'lucide-react'
import { useState } from 'react'
import { useMarkDone } from '@/api/queries'
import type { Activity, DashboardData } from '@/api/types'
import { OverdueBadge } from '@/components/late-badge'
import { Panel } from '@/components/panel'
import { brief } from '@/lib/activity-form'
import { byDoneAt, byDueDate, withKept } from '@/lib/dashboard'
import { formatDate, formatWhen } from '@/lib/format'
import { cn } from '@/lib/utils'
import { AboutLink } from './about-link'

/** How many show before "Show all". */
const FIRST = 8

const quiet = 'py-1 font-medium underline decoration-soft underline-offset-4 transition-colors hover:decoration-ink'

/** What to do next, and what was done lately. One marked in either list keeps its place there until it's left. */
export function FollowUps({ data: { today, follow_ups, recently_done } }: { data: DashboardData }) {
  const [view, setView] = useState<'waiting' | 'done'>('waiting')
  const [showAll, setShowAll] = useState(false)
  const [marked, setMarked] = useState<Record<typeof view, Activity[]>>({ waiting: [], done: [] })

  const waiting = view === 'waiting'
  const entries = waiting
    ? withKept(follow_ups, marked.waiting, byDueDate)
    : withKept(recently_done, marked.done, byDoneAt)
  const stillThere = new Set((waiting ? follow_ups : recently_done).map(({ id }) => id))
  const others = (list: Activity[], { id }: Activity) => list.filter((each) => each.id !== id)

  function change() {
    setView(waiting ? 'done' : 'waiting')
    setMarked({ ...marked, done: [] })
  }

  return (
    <Panel
      title={waiting ? 'Follow-ups' : 'Recently done'}
      // A little more space than other panels, for the button beside the title.
      className="pt-[25px]"
      beside={
        <button type="button" className={quiet} onClick={change}>
          {waiting ? 'Recently done' : 'Back to follow-ups'}
        </button>
      }
    >
      {entries.length ? (
        <ul className="pt-1">
          {(waiting && !showAll ? entries.slice(0, FIRST) : entries).map((entry) => (
            <FollowUp
              key={entry.id}
              entry={entry}
              today={today}
              done={waiting !== stillThere.has(entry.id)}
              // Remembered as it was, before the change, so it never leaves the list even for a moment.
              onMark={() => setMarked((lists) => ({ ...lists, [view]: [...others(lists[view], entry), entry] }))}
              // One that had already gone from the saved list is only here because it's remembered.
              onFailed={() =>
                stillThere.has(entry.id) && setMarked((lists) => ({ ...lists, [view]: others(lists[view], entry) }))
              }
            />
          ))}
        </ul>
      ) : (
        <p className="text-muted">
          {waiting
            ? "No follow-ups to do. Add one with an activity, on a contact's or a deal's page."
            : 'Nothing marked done yet.'}
        </p>
      )}
      {waiting && entries.length > FIRST && (
        <button type="button" className={cn(quiet, 'mt-2')} onClick={() => setShowAll(!showAll)}>
          {showAll ? `Show the first ${FIRST}` : `Show all ${entries.length} follow-ups`}
        </button>
      )}
    </Panel>
  )
}

type FollowUpProps = { entry: Activity; today: string; done: boolean; onMark: () => void; onFailed: () => void }

function FollowUp({ entry, today, done, onMark, onFailed }: FollowUpProps) {
  const { mutate, isPending } = useMarkDone()

  function mark() {
    // Not disabled meanwhile, or the keyboard would lose its place.
    if (isPending) return
    onMark()
    mutate({ id: entry.id, done: !done }, { onError: onFailed })
  }

  return (
    <li className="flex items-start gap-3 py-[13px]">
      {/* Larger than the box itself, so it's easier to click. */}
      <label className="relative -m-1.5 shrink-0 cursor-pointer p-1.5">
        <input
          type="checkbox"
          aria-label={`Mark done: ${brief(entry.description)}`}
          checked={done}
          onChange={mark}
          className="peer mt-px block size-5 cursor-pointer appearance-none rounded-md bg-panel inset-ring-2 inset-ring-muted/70 checked:bg-sea checked:inset-ring-0"
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute top-[9px] left-2 hidden size-4 text-midnight peer-checked:block"
        />
      </label>
      <div className="ml-0.5 min-w-0 flex-1">
        <p className={cn('line-clamp-4 text-[15px] font-medium wrap-anywhere', done && 'text-muted line-through')}>
          {entry.description}
        </p>
        <p className="text-muted">
          <AboutLink entry={entry} />
        </p>
      </div>
      <Due entry={entry} done={done} today={today} />
    </li>
  )
}

function Due({
  entry: { follow_up_date, overdue_days, done_at },
  done,
  today,
}: Pick<FollowUpProps, 'entry' | 'done' | 'today'>) {
  if (!done && overdue_days !== null) return <OverdueBadge days={overdue_days} />
  if (!done && follow_up_date === today) return <strong className="text-[13px] font-bold">Today</strong>
  return (
    <span className="font-mono text-[13px] tracking-tight whitespace-nowrap text-muted">
      {done && done_at ? formatWhen(done_at, today) : formatDate(follow_up_date!)}
    </span>
  )
}
