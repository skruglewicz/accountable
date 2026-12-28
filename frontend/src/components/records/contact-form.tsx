import { useQuery } from '@tanstack/react-query'
import { allOrganizations, useSave } from '@/api/queries'
import type { Contact } from '@/api/types'
import { Field } from '@/components/ui/field'
import {
  blankContact,
  contactFields,
  contactSchema,
  STATUS_NAMES,
  STATUSES,
  type ContactToSend,
} from '@/lib/contact-form'
import { changed } from '@/lib/fields'
import { Choices, failed } from './choices'
import { RecordForm, useRecordForm } from './record-form'

/** Adds a contact, or edits `record`. */
export function ContactForm({ record, onClose }: { record?: Contact; onClose: () => void }) {
  const organizations = useQuery(allOrganizations)
  const { mutateAsync } = useSave<Partial<ContactToSend>>('contacts')
  const { form, dialog } = useRecordForm({
    kind: 'contacts',
    adding: !record,
    start: record ? contactFields(record) : blankContact,
    schema: () => contactSchema,
    save: (contact) => mutateAsync(record ? { id: record.id, values: changed(record, contact) } : { values: contact }),
    onClose,
  })
  const { register } = form
  const { errors } = form.formState

  return (
    <RecordForm {...dialog}>
      <Field label="Name" required error={errors.name?.message} className="col-span-2">
        {(input) => <input type="text" autoComplete="off" {...input} {...register('name')} />}
      </Field>
      <Field label="Status" required error={errors.status?.message}>
        {(input) => (
          <select {...input} {...register('status')}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_NAMES[status]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Organization" error={errors.organization_id?.message ?? failed(organizations, 'organizations')}>
        {(input) => (
          <select {...input} {...register('organization_id')}>
            <Choices
              from={organizations.data}
              current={record && { id: record.organization_id, name: record.organization_name }}
            />
          </select>
        )}
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        {(input) => <input type="text" autoComplete="off" {...input} {...register('job_title')} />}
      </Field>
      <Field label="Phone" error={errors.phone?.message}>
        {(input) => <input type="tel" autoComplete="off" {...input} {...register('phone')} />}
      </Field>
      <Field label="Email" error={errors.email?.message} className="col-span-2">
        {(input) => <input type="email" autoComplete="off" spellCheck={false} {...input} {...register('email')} />}
      </Field>
    </RecordForm>
  )
}
