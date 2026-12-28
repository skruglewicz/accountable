import { allDeals } from '@/api/queries'
import type { Deal } from '@/api/types'
import { date, number, ordered, text, type Column } from '@/components/records/columns'
import { DealForm } from '@/components/records/deal-form'
import { RecordsPage } from '@/components/records/records-page'
import { CloseDate, RecordLink, StageName } from '@/components/records/values'
import { formatMoney } from '@/lib/format'
import { STAGES } from '@/lib/stages'

const columns: Column<Deal>[] = [
  text({
    id: 'name',
    header: 'Name',
    value: ({ name }) => name,
    cell: (deal) => <RecordLink to="deals" {...deal} />,
    width: 'w-[19%]',
  }),
  text({
    id: 'organization',
    header: 'Organization',
    value: ({ organization_name }) => organization_name,
    cell: ({ organization_id, organization_name }) => (
      <RecordLink to="organizations" id={organization_id!} name={organization_name!} />
    ),
    width: 'w-[16%]',
  }),
  text({
    id: 'contact',
    header: 'Main contact',
    value: ({ contact_name }) => contact_name,
    cell: ({ contact_id, contact_name }) => <RecordLink to="contacts" id={contact_id!} name={contact_name!} />,
    width: 'w-[13%]',
  }),
  ordered(STAGES, {
    id: 'stage',
    header: 'Stage',
    value: ({ stage }) => stage,
    cell: ({ stage }) => <StageName stage={stage} />,
    width: 'w-[11%]',
  }),
  number({
    id: 'value',
    header: 'Value',
    value: ({ value }) => value,
    cell: ({ value }) => formatMoney(value),
    width: 'w-[10%]',
  }),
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
    cell: (deal) => <CloseDate deal={deal} />,
    width: 'w-[21%]',
  }),
]
const firstSort = { id: 'close_date', desc: false }

export function Deals() {
  return <RecordsPage kind="deals" query={allDeals} columns={columns} firstSort={firstSort} Form={DealForm} />
}
