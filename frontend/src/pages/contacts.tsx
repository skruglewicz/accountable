import { allContacts } from '@/api/queries'
import type { Contact } from '@/api/types'
import { ordered, text, type Column } from '@/components/records/columns'
import { ContactForm } from '@/components/records/contact-form'
import { RecordsPage } from '@/components/records/records-page'
import { EmailLink, Phone, RecordLink, StatusBadge } from '@/components/records/values'
import { STATUS_NAMES, STATUSES } from '@/lib/contact-form'

const columns: Column<Contact>[] = [
  text({
    id: 'name',
    header: 'Name',
    value: ({ name }) => name,
    cell: (contact) => <RecordLink to="contacts" {...contact} />,
    width: 'w-[14%]',
  }),
  ordered(STATUSES, {
    id: 'status',
    header: 'Status',
    value: ({ status }) => status,
    cell: ({ status }) => <StatusBadge status={status} />,
    width: 'w-[9%]',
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
  text({ id: 'job_title', header: 'Job title', value: ({ job_title }) => job_title, width: 'w-[17%]' }),
  text({
    id: 'email',
    header: 'Email',
    value: ({ email }) => email,
    cell: ({ email }) => <EmailLink email={email!} />,
    width: 'w-[24.5%]',
  }),
  text({
    id: 'phone',
    header: 'Phone',
    value: ({ phone }) => phone,
    cell: ({ phone }) => <Phone phone={phone!} />,
    width: 'w-[12%]',
  }),
]
const firstSort = { id: 'name', desc: false }

export function Contacts() {
  return (
    <RecordsPage
      kind="contacts"
      query={allContacts}
      columns={columns}
      firstSort={firstSort}
      statuses={STATUS_NAMES}
      Form={ContactForm}
    />
  )
}
