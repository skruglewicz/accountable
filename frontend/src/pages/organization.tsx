import { Detail, Details } from '@/components/records/details'
import { LinkedContacts, LinkedDeals } from '@/components/records/linked'
import { OrganizationForm } from '@/components/records/organization-form'
import { RecordPage } from '@/components/records/record-page'
import { WebsiteLink } from '@/components/records/values'
import { formatMoney } from '@/lib/format'

export function OrganizationPage() {
  return (
    <RecordPage kind="organizations" Form={OrganizationForm}>
      {({ id, industry, website, open_value, notes }) => (
        <div className="grid grid-cols-[340px_1fr_1fr] items-start gap-5">
          <Details>
            <Detail name="Open value">
              <span className="font-mono text-[22px] leading-snug font-semibold tracking-tight">
                {formatMoney(open_value)}
              </span>
            </Detail>
            <Detail name="Industry">{industry}</Detail>
            <Detail name="Website">{website && <WebsiteLink website={website} />}</Detail>
            <Detail name="Notes">{notes && <span className="whitespace-pre-wrap">{notes}</span>}</Detail>
          </Details>
          <LinkedContacts which={({ organization_id }) => organization_id === id} />
          <LinkedDeals which={({ organization_id }) => organization_id === id} />
        </div>
      )}
    </RecordPage>
  )
}
