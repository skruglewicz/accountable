import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { allContacts, allOrganizations, useAddDeal } from '@/api/queries'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { blankDeal, chooseContact, chooseStage, dealSchema, type DealFields, type DealToSend } from '@/lib/deal-form'
import { today } from '@/lib/format'
import { isOpen, STAGES, type Stage } from '@/lib/stages'

export function DealForm({ stage, onClose }: { stage: Stage; onClose: () => void }) {
  const organizations = useQuery(allOrganizations)
  const contacts = useQuery(allContacts)
  const { mutateAsync: add } = useAddDeal()
  const form = useForm<DealFields, unknown, DealToSend>({
    defaultValues: blankDeal(stage, today()),
    // Read at each check, in case the form is left open past midnight.
    resolver: (...input) => zodResolver(dealSchema(today()))(...input),
  })
  const { register, setValue, getValues, setError, clearErrors, watch } = form
  const { errors, isSubmitting } = form.formState
  const closed = !isOpen(watch('stage'))

  const send = form.handleSubmit(async (deal) => {
    try {
      await add(deal)
    } catch (error) {
      const fields = error instanceof ApiError ? Object.entries(error.fields) : []
      for (const [name, message] of fields) setError(name as keyof DealFields, { message })
      if (!fields.length) setError('root', { message: `The deal wasn't saved. ${(error as Error).message}` })
      return
    }
    toast.success('Deal added')
    onClose()
  })

  return (
    <Dialog title="Add deal" onClose={onClose}>
      <form noValidate onSubmit={(event) => void send(event)} className="grid grid-cols-2 gap-x-4 gap-y-4">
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
              <Choices from={contacts.data} />
            </select>
          )}
        </Field>
        <Field label="Organization" error={errors.organization_id?.message ?? failed(organizations, 'organizations')}>
          {(input) => (
            <select {...input} {...register('organization_id')}>
              <Choices from={organizations.data} />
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
                  const next = chooseStage(getValues(), event.target.value as Stage, today())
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
            <input type="text" inputMode="numeric" autoComplete="off" readOnly={closed} {...input} {...register('probability')} />
          )}
        </Field>
        <Field label="Value, US dollars" required mono error={errors.value?.message}>
          {(input) => <input type="text" inputMode="numeric" autoComplete="off" {...input} {...register('value')} />}
        </Field>
        <Field label={closed ? 'Closed on' : 'Expected close date'} required mono error={errors.close_date?.message}>
          {(input) => <input type="date" max={closed ? today() : '9999-12-31'} {...input} {...register('close_date')} />}
        </Field>
        {errors.root && (
          <p role="alert" className="col-span-2 rounded-[10px] bg-raspberry-tint px-3.5 py-2.5 text-raspberry-ink">
            {errors.root.message}
          </p>
        )}
        <div className="col-span-2 mt-2 flex items-center gap-2.5">
          <span className="mr-auto text-[13px] text-slate">* Required</span>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving' : 'Save deal'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function failed({ isError }: { isError: boolean }, what: string) {
  return isError ? `The ${what} couldn't be loaded. Close this and try again.` : undefined
}

function Choices({ from }: { from: { id: number; name: string }[] | undefined }) {
  return (
    <>
      <option value="">{from ? 'None' : 'Loading'}</option>
      {from
        ?.toSorted((a, b) => a.name.localeCompare(b.name))
        .map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
    </>
  )
}
