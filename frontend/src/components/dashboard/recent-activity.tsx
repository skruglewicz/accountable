import type { DashboardData } from '@/api/types'
import { Panel } from '@/components/panel'
import { EntryIcon } from '@/components/records/entry-icon'
import { formatWhen } from '@/lib/format'
import { AboutLink } from './about-link'

/** The latest activities and stage changes, on every record. */
export function RecentActivity({ data: { recent, today } }: { data: DashboardData }) {
  return (
    <Panel title="Recent activity" className="flex-1">
      {recent.length ? (
        <ol>
          {recent.map((entry) => (
            <li key={`${entry.kind} ${entry.id}`} className="flex gap-3 py-[9px]">
              <EntryIcon entry={entry} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 wrap-anywhere">{entry.description}</p>
                <p className="flex flex-wrap items-baseline gap-x-2.5 text-slate">
                  <AboutLink entry={entry} />
                  <time dateTime={entry.occurred_at} className="font-mono text-xs tracking-tight">
                    {formatWhen(entry.occurred_at, today)}
                  </time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-slate">No activity yet.</p>
      )}
    </Panel>
  )
}
