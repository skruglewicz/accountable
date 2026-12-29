import type { Deal } from '@/api/types'
import { LateBadge } from '@/components/late-badge'
import { formatDate, formatMoney } from '@/lib/format'
import { STAGE_COLORS } from '@/lib/stages'
import { cn } from '@/lib/utils'

/** How a card looks. The column makes it one that can be moved. */
export function Card({ deal, className }: { deal: Deal; className?: string }) {
  const { fill, tint } = STAGE_COLORS[deal.stage]
  return (
    <div className={cn('rounded-2xl bg-panel px-4 py-3.5 text-left', className)}>
      <strong className="block text-[15px] leading-tight font-semibold wrap-anywhere">{deal.name}</strong>
      <span className="block truncate text-muted">{deal.organization_name ?? 'No organization'}</span>
      <span className="mt-2.5 mb-1.5 block font-mono text-[19px] leading-[1.45] font-semibold tracking-tight">
        {formatMoney(deal.value)}
      </span>
      <span className="flex items-center gap-2">
        <span aria-hidden className={cn('h-1.5 flex-1 overflow-hidden rounded-full', tint)}>
          <span className={cn('block h-full', fill)} style={{ width: `${deal.probability}%` }} />
        </span>
        <span className="font-mono text-[13px] tracking-tight">{deal.probability}%</span>
      </span>
      <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">
        <span className="font-mono tracking-tight text-muted">{formatDate(deal.close_date)}</span>
        {deal.late_days !== null && <LateBadge days={deal.late_days} />}
      </span>
    </div>
  )
}
