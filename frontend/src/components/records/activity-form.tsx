import { useState } from 'react'
import { useSave } from '@/api/queries'
import type { Activity } from '@/api/types'
import { Field } from '@/components/ui/field'
import {
  activityFields,
  activitySchema,
  blankActivity,
  localMinute,
  TYPE_NAMES,
  TYPES,
  type ActivityToSend,
} from '@/lib/activity-form'
import { changed } from '@/lib/fields'
import { RecordForm, useRecordForm } from './record-form'

/** The contact or the deal an activity is about. */
export type About = { contact_id: number } | { deal_id: number }

/** Logs an activity about a contact or a deal, or edits `record`. */
export function ActivityForm({ record, about, onClose }: { record?: Activity; about: About; onClose: () => void }) {
  const [start] = useState(() => record?.occurred_at ?? new Date().toISOString())
  const { mutateAsync } = useSave<Partial<ActivityToSend>>('activities')
  const { form, dialog } = useRecordForm({
    kind: 'activities',
    adding: !record,
    start: record ? activityFields(record) : blankActivity(start),
    schema: () => activitySchema(start, new Date()),
    save: (activity) =>
      mutateAsync(
        record ? { id: record.id, values: changed(record, activity) } : { values: { ...activity, ...about } },
      ),
    onClose,
  })
  const { register } = form
  const { errors } = form.formState

  return (
    <RecordForm {...dialog}>
      <Field label="Type" required error={errors.type?.message}>
        {(input) => (
          <select {...input} {...register('type')}>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPE_NAMES[type]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="When it happened" required mono error={errors.occurred_at?.message}>
        {(input) => (
          <input
            type="datetime-local"
            max={localMinute(new Date().toISOString())}
            {...input}
            {...register('occurred_at')}
          />
        )}
      </Field>
      <Field label="Description" required error={errors.description?.message} className="col-span-2">
        {(input) => <textarea rows={4} {...input} {...register('description')} />}
      </Field>
      <Field label="Follow-up date" mono error={errors.follow_up_date?.message}>
        {(input) => <input type="date" max="9999-12-31" {...input} {...register('follow_up_date')} />}
      </Field>
    </RecordForm>
  )
}
