import { allOrganizations } from '@/api/queries'
import type { Organization } from '@/api/types'
import { number, text, type Column } from '@/components/records/columns'
import { OrganizationForm } from '@/components/records/organization-form'
import { RecordsPage } from '@/components/records/records-page'
import { formatMoney } from '@/lib/format'

/** acme.com, from https://acme.com/ */
const shortAddress = (website: string) => website.replace(/^https?:\/\//i, '').replace(/\/$/, '')

const columns: Column<Organization>[] = [
  text({ id: 'name', header: 'Name', value: ({ name }) => name, width: 'w-[24%]' }),
  text({ id: 'industry', header: 'Industry', value: ({ industry }) => industry, width: 'w-[18%]' }),
  text({
    id: 'website',
    header: 'Website',
    value: ({ website }) => website && shortAddress(website),
    cell: ({ website }) => (
      <a href={website!} target="_blank" rel="noreferrer" className="underline decoration-mist underline-offset-4 hover:decoration-midnight">
        {shortAddress(website!)}
      </a>
    ),
    width: 'w-[22%]',
  }),
  number({ id: 'contacts', header: 'Contacts', value: ({ contacts }) => contacts, width: 'w-[10%]' }),
  number({ id: 'open_deals', header: 'Open deals', value: ({ open_deals }) => open_deals, width: 'w-[12%]' }),
  number({
    id: 'open_value',
    header: 'Open value',
    value: ({ open_value }) => open_value,
    cell: ({ open_value }) => formatMoney(open_value),
    width: 'w-[14%]',
  }),
]
const firstSort = { id: 'name', desc: false }

export function Organizations() {
  return <RecordsPage kind="organizations" query={allOrganizations} columns={columns} firstSort={firstSort} Form={OrganizationForm} />
}
