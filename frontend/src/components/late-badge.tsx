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
    <span className="inline-flex items-center gap-[5px] rounded-md bg-raspberry-tint px-2 py-[3px] text-[12px] font-semibold whitespace-nowrap text-raspberry-ink">
      <Clock aria-hidden className="size-[13px]" />
      {text}
    </span>
  )
}
