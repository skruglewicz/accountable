import { useQuery } from '@tanstack/react-query'
import { useId } from 'react'
import { allOrganizations, useSave } from '@/api/queries'
import type { Organization } from '@/api/types'
import { Field } from '@/components/ui/field'
import { changed } from '@/lib/fields'
import {
  blankOrganization,
  industriesIn,
  organizationFields,
  organizationSchema,
  type OrganizationToSend,
} from '@/lib/organization-form'
import { RecordForm, useRecordForm } from './record-form'

/** Adds an organization, or edits `record`. */
export function OrganizationForm({ record, onClose }: { record?: Organization; onClose: () => void }) {
  const { data: organizations = [] } = useQuery(allOrganizations)
  const { mutateAsync } = useSave<Partial<OrganizationToSend>>('organizations')
  const { form, dialog } = useRecordForm({
    kind: 'organizations',
    adding: !record,
    start: record ? organizationFields(record) : blankOrganization,
    schema: () => organizationSchema,
    save: (organization) =>
      mutateAsync(record ? { id: record.id, values: changed(record, organization) } : { values: organization }),
    onClose,
  })
  const { register } = form
  const { errors } = form.formState
  const industries = useId()

  return (
    <RecordForm {...dialog}>
      <Field label="Name" required error={errors.name?.message} className="col-span-2">
        {(input) => <input type="text" autoComplete="off" {...input} {...register('name')} />}
      </Field>
      <Field label="Website" error={errors.website?.message}>
        {(input) => (
          <input
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            {...input}
            {...register('website')}
          />
        )}
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        {(input) => (
          <>
            <input type="text" autoComplete="off" list={industries} {...input} {...register('industry')} />
            <datalist id={industries}>
              {industriesIn(organizations).map((industry) => (
                <option key={industry} value={industry} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field label="Notes" error={errors.notes?.message} className="col-span-2">
        {(input) => <textarea rows={4} {...input} {...register('notes')} />}
      </Field>
    </RecordForm>
  )
}
