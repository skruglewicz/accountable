import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Mail, NotebookText, Pencil, Phone, Plus, Trash2, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { timelineOf, useSave } from '@/api/queries'
import type { Activity, StageChange } from '@/api/types'
import { OverdueBadge } from '@/components/late-badge'
import { Panel } from '@/components/panel'
import { EmptyState, Loaded } from '@/components/states'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { brief, TYPE_NAMES } from '@/lib/activity-form'
import { formatDate, formatMoment } from '@/lib/format'
import { ActivityForm } from './activity-form'
import { DeleteActivityDialog } from './delete-dialog'
import { RecordLink } from './values'

const ICONS: Record<Activity['type'], LucideIcon> = { note: NotebookText, call: Phone, email: Mail }

/** How many entries a long timeline starts with. Drawing hundreds at once would be slow. */
const FIRST = 50

/** Everything that has happened with a contact or a deal, newest first, where activities are logged and changed. */
export function Timeline({ kind, id }: { kind: 'contacts' | 'deals'; id: number }) {
  const timeline = useQuery(timelineOf(kind, id))
  const [form, setForm] = useState<{ record?: Activity }>()
  const [deleting, setDeleting] = useState<Activity>()
  const [showAll, setShowAll] = useState(false)
  const add = (
    <Button onClick={() => setForm({})}>
      <Plus aria-hidden />
      Add activity
    </Button>
  )
  return (
    <Panel title="Timeline" beside={timeline.data?.length ? add : undefined}>
      <Loaded query={timeline} what="timeline">
        {(entries) =>
          entries.length ? (
            <>
              <ol aria-label="Timeline" className="flex flex-col gap-1">
                {(showAll ? entries : entries.slice(0, FIRST)).map((entry) => (
                  <Entry
                    key={`${entry.kind} ${entry.id}`}
                    entry={entry}
                    // A deal's own page needn't say which deal.
                    nameDeal={kind === 'contacts'}
                    onEdit={(record) => setForm({ record })}
                    onDelete={setDeleting}
                  />
                ))}
              </ol>
              {entries.length > FIRST && (
                <Button className="mt-4" onClick={() => setShowAll(!showAll)}>
                  {showAll ? `Show the latest ${FIRST}` : `Show all ${entries.length} entries`}
                </Button>
              )}
            </>
          ) : (
            <EmptyState message="No activity yet." action={add} />
          )
        }
      </Loaded>
      {form && <ActivityForm {...form} about={kind === 'contacts' ? { contact_id: id } : { deal_id: id }} onClose={() => setForm(undefined)} />}
      {deleting && <DeleteActivityDialog activity={deleting} onClose={() => setDeleting(undefined)} />}
    </Panel>
  )
}

type EntryProps = {
  entry: Activity | StageChange
  nameDeal: boolean
  onEdit: (activity: Activity) => void
  onDelete: (activity: Activity) => void
}

function Entry({ entry, nameDeal, onEdit, onDelete }: EntryProps) {
  const activity = entry.kind === 'activity' ? entry : null
  const Icon = activity ? ICONS[activity.type] : ArrowRight
  const name = brief(entry.description)
  return (
    <li className="flex gap-3.5 rounded-xl py-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-page">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium whitespace-pre-wrap wrap-anywhere">{entry.description}</p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-slate">
          <span>{activity ? TYPE_NAMES[activity.type] : 'Stage change'}</span>
          {nameDeal && entry.deal_id !== null && <RecordLink to="deals" id={entry.deal_id} name={entry.deal_name!} />}
          <time dateTime={entry.occurred_at} className="font-mono tracking-tight">
            {formatMoment(entry.occurred_at)}
          </time>
        </p>
        {activity?.follow_up_date && <FollowUp activity={activity} date={activity.follow_up_date} name={name} />}
      </div>
      {activity && (
        <div className="shrink-0 whitespace-nowrap">
          <IconButton aria-label={`Edit ${name}`} title="Edit" onClick={() => onEdit(activity)}>
            <Pencil aria-hidden />
          </IconButton>
          <IconButton aria-label={`Delete ${name}`} title="Delete" onClick={() => onDelete(activity)}>
            <Trash2 aria-hidden />
          </IconButton>
        </div>
      )}
    </li>
  )
}

function FollowUp({ activity, date, name }: { activity: Activity; date: string; name: string }) {
  const { mutate, isPending } = useSave<{ done: boolean }>('activities')
  const done = activity.done_at !== null
  const label = done ? 'Mark not done' : 'Mark done'

  function mark() {
    // Not disabled meanwhile, or the keyboard would lose its place.
    if (isPending) return
    mutate(
      { id: activity.id, values: { done: !done } },
      { onError: (error) => toast.error(`The follow-up wasn't changed. ${error.message}`) },
    )
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
      <span className="flex items-center gap-1.5">
        {done && <Check aria-hidden className="size-3.5 text-sea-ink" />}
        {done ? 'Follow-up done, due' : 'Follow up'}
        <span className="font-mono tracking-tight">{formatDate(date)}</span>
      </span>
      {activity.overdue_days !== null && <OverdueBadge days={activity.overdue_days} />}
      <Button aria-label={`${label}: ${name}`} className="px-3 py-1 text-[13px]" onClick={mark}>
        {label}
      </Button>
    </div>
  )
}
