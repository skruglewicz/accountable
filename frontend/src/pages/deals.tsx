import { allDeals } from '@/api/queries'
import type { Deal } from '@/api/types'
import { LateBadge } from '@/components/late-badge'
import { date, number, ordered, text, type Column } from '@/components/records/columns'
import { DealForm } from '@/components/records/deal-form'
import { RecordsPage } from '@/components/records/records-page'
import { formatDate, formatMoney } from '@/lib/format'
import { STAGE_COLORS, STAGES } from '@/lib/stages'
import { cn } from '@/lib/utils'

const columns: Column<Deal>[] = [
  text({ id: 'name', header: 'Name', value: ({ name }) => name, width: 'w-[19%]' }),
  text({ id: 'organization', header: 'Organization', value: ({ organization_name }) => organization_name, width: 'w-[16%]' }),
  text({ id: 'contact', header: 'Main contact', value: ({ contact_name }) => contact_name, width: 'w-[13%]' }),
  ordered(STAGES, {
    id: 'stage',
    header: 'Stage',
    value: ({ stage }) => stage,
    cell: ({ stage }) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        <span aria-hidden className={cn('size-2.5 shrink-0 rounded-[3px]', STAGE_COLORS[stage].fill)} />
        {stage}
      </span>
    ),
    width: 'w-[11%]',
  }),
  number({ id: 'value', header: 'Value', value: ({ value }) => value, cell: ({ value }) => formatMoney(value), width: 'w-[10%]' }),
  number({
    id: 'probability',
    header: 'Probability',
    value: ({ probability }) => probability,
    cell: ({ probability }) => `${probability}%`,
    width: 'w-[10%]',
  }),
  date({
    id: 'close_date',
    header: 'Close date',
    value: ({ close_date }) => close_date,
    cell: ({ close_date, late_days }) => (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono tracking-tight whitespace-nowrap">{formatDate(close_date)}</span>
        {late_days !== null && <LateBadge days={late_days} />}
      </span>
    ),
    width: 'w-[21%]',
  }),
]
const firstSort = { id: 'close_date', desc: false }

export function Deals() {
  return <RecordsPage kind="deals" query={allDeals} columns={columns} firstSort={firstSort} Form={DealForm} />
}
