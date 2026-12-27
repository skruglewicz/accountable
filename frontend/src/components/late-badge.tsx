import { Clock } from 'lucide-react'
import { lateBy, overdueBy } from '@/lib/format'

/** For a deal that's open after its close date. */
export function LateBadge({ days }: { days: number }) {
  return <AlertBadge text={lateBy(days)} />
}

/** For a follow-up that isn't done after its date. */
export function OverdueBadge({ days }: { days: number }) {
  return <AlertBadge text={overdueBy(days)} />
}

function AlertBadge({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-raspberry-tint px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-raspberry-ink">
      <Clock aria-hidden className="size-3" />
      {text}
    </span>
  )
}
