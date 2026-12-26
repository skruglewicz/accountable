import { Clock } from 'lucide-react'
import { lateBy } from '@/lib/format'

export function LateBadge({ days }: { days: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-raspberry-tint px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-raspberry-ink">
      <Clock aria-hidden className="size-3" />
      {lateBy(days)}
    </span>
  )
}
