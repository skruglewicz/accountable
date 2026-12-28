import { useQuery } from '@tanstack/react-query'
import { useRef } from 'react'
import { allContacts, allOrganizations, useSave } from '@/api/queries'
import type { Deal } from '@/api/types'
import { Field } from '@/components/ui/field'
import {
  blankDeal,
  chooseContact,
  chooseStage,
  dealChanges,
  dealFields,
  dealSchema,
  leaveStage,
  type DealToSend,
  type Left,
} from '@/lib/deal-form'
import { today } from '@/lib/format'
import { isOpen, STAGES, type Stage } from '@/lib/stages'
import { Choices, failed } from './choices'
import { RecordForm, useRecordForm } from './record-form'

/** Adds a deal at a stage, or edits `record`. */
export function DealForm({ record, stage = 'New', onClose }: { record?: Deal; stage?: Stage; onClose: () => void }) {
  const organizations = useQuery(allOrganizations)
  const contacts = useQuery(allContacts)
  const { mutateAsync } = useSave<Partial<DealToSend>>('deals')
  const { form, dialog } = useRecordForm({
    kind: 'deals',
    adding: !record,
    start: record ? dealFields(record) : blankDeal(stage, today()),
    schema: () => dealSchema(today(), record),
    save: (deal) => mutateAsync(record ? { id: record.id, values: dealChanges(record, deal) } : { values: deal }),
    onClose,
  })
  const { register, setValue, getValues, clearErrors, watch } = form
  const { errors } = form.formState
  const left = useRef<Partial<Left>>({})
  const closed = !isOpen(watch('stage'))
  const reopening = !closed && !!record && !isOpen(record.stage)

  return (
    <RecordForm {...dialog}>
      <Field label="Name" required error={errors.name?.message} className="col-span-2">
        {(input) => <input type="text" autoComplete="off" {...input} {...register('name')} />}
      </Field>
      <Field label="Main contact" error={errors.contact_id?.message ?? failed(contacts, 'contacts')}>
        {(input) => (
          <select
            {...input}
            {...register('contact_id', {
              onChange: ({ target }) =>
                setValue('organization_id', chooseContact(getValues(), target.value, contacts.data ?? [])),
            })}
          >
            <Choices from={contacts.data} current={record && { id: record.contact_id, name: record.contact_name }} />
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
      <Field label="Stage" required error={errors.stage?.message}>
        {(input) => {
          const { onChange, ...stageField } = register('stage')
          return (
            <select
              {...input}
              {...stageField}
              onChange={(event) => {
                // Worked out before the form takes the new stage, because it depends on the old one.
                const fields = getValues()
                const next = chooseStage(
                  fields,
                  event.target.value as Stage,
                  today(),
                  record,
                  (left.current = leaveStage(left.current, fields)),
                )
                void onChange(event)
                setValue('probability', next.probability)
                setValue('close_date', next.close_date)
                clearErrors(['probability', 'close_date'])
              }}
            >
              {STAGES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          )
        }}
      </Field>
      <Field label="Probability, %" mono error={errors.probability?.message}>
        {(input) => (
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            readOnly={closed}
            {...input}
            {...register('probability')}
          />
        )}
      </Field>
      <Field label="Value, US dollars" required mono error={errors.value?.message}>
        {(input) => <input type="text" inputMode="numeric" autoComplete="off" {...input} {...register('value')} />}
      </Field>
      <Field label={closed ? 'Closed on' : 'Expected close date'} required mono error={errors.close_date?.message}>
        {(input) => (
          <input
            type="date"
            min={reopening ? today() : undefined}
            max={closed ? today() : '9999-12-31'}
            {...input}
            {...register('close_date')}
          />
        )}
      </Field>
    </RecordForm>
  )
}
