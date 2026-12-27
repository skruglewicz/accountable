import { ContactForm } from '@/components/records/contact-form'
import { Detail, Details } from '@/components/records/details'
import { LinkedDeals } from '@/components/records/linked'
import { RecordPage } from '@/components/records/record-page'
import { Timeline } from '@/components/records/timeline'
import { EmailLink, Phone, RecordLink, StatusBadge } from '@/components/records/values'

export function ContactPage() {
  return (
    <RecordPage kind="contacts" Form={ContactForm}>
      {({ id, status, organization_id, organization_name, job_title, email, phone }) => (
        <div className="grid grid-cols-[400px_1fr] items-start gap-5">
          <div className="grid gap-5">
            <Details>
              <Detail name="Status">
                <StatusBadge status={status} />
              </Detail>
              <Detail name="Organization">
                {organization_id && <RecordLink to="organizations" id={organization_id} name={organization_name!} />}
              </Detail>
              <Detail name="Job title">{job_title}</Detail>
              <Detail name="Email">{email && <EmailLink email={email} />}</Detail>
              <Detail name="Phone">{phone && <Phone phone={phone} />}</Detail>
            </Details>
            <LinkedDeals which={({ contact_id }) => contact_id === id} />
          </div>
          <Timeline kind="contacts" id={id} />
        </div>
      )}
    </RecordPage>
  )
}
