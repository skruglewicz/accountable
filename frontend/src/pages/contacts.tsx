import { allContacts } from '@/api/queries'
import type { Contact } from '@/api/types'
import { ordered, text, type Column } from '@/components/records/columns'
import { ContactForm } from '@/components/records/contact-form'
import { RecordsPage } from '@/components/records/records-page'
import { STATUS_NAMES, STATUSES } from '@/lib/contact-form'
import { cn } from '@/lib/utils'

const STATUS_COLORS: Record<Contact['status'], string> = {
  lead: 'bg-page',
  qualified: 'bg-marigold/30',
  customer: 'bg-sea/25',
}

const columns: Column<Contact>[] = [
  text({ id: 'name', header: 'Name', value: ({ name }) => name, width: 'w-[14%]' }),
  ordered(STATUSES, {
    id: 'status',
    header: 'Status',
    value: ({ status }) => status,
    cell: ({ status }) => (
      <span className={cn('rounded-md px-2 py-0.5 text-[13px] font-medium whitespace-nowrap', STATUS_COLORS[status])}>
        {STATUS_NAMES[status]}
      </span>
    ),
    width: 'w-[9%]',
  }),
  text({ id: 'organization', header: 'Organization', value: ({ organization_name }) => organization_name, width: 'w-[16%]' }),
  text({ id: 'job_title', header: 'Job title', value: ({ job_title }) => job_title, width: 'w-[17%]' }),
  text({
    id: 'email',
    header: 'Email',
    value: ({ email }) => email,
    cell: ({ email }) => (
      <a href={`mailto:${email}`} className="underline decoration-mist underline-offset-4 hover:decoration-midnight">
        {email}
      </a>
    ),
    width: 'w-[24.5%]',
  }),
  text({
    id: 'phone',
    header: 'Phone',
    value: ({ phone }) => phone,
    cell: ({ phone }) => <span className="font-mono text-[13px] tracking-tight">{phone}</span>,
    width: 'w-[12%]',
  }),
]
const firstSort = { id: 'name', desc: false }

export function Contacts() {
  return (
    <RecordsPage kind="contacts" query={allContacts} columns={columns} firstSort={firstSort} statuses={STATUS_NAMES} Form={ContactForm} />
  )
}
