import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, type FormEvent, type ReactNode } from 'react'
import { useForm, type DefaultValues, type FieldValues, type Path, type UseFormReturn } from 'react-hook-form'
import { useBlocker } from 'react-router'
import { toast } from 'sonner'
import type { z } from 'zod'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { KINDS, sentence, type AnyKind } from '@/lib/kinds'

type Options<Fields, Sent> = {
  kind: AnyKind
  /** True when it's a new record. */
  adding: boolean
  /** What the fields hold when the form opens. */
  start: Fields
  /** Asked for at each check, in case it depends on the date and the form is left open past midnight. */
  schema: () => z.ZodType<Sent, Fields>
  save: (values: Sent) => Promise<unknown>
  onClose: () => void
}

/** A form for any kind of record. If a save fails, it stays open with what was typed and a message. */
export function useRecordForm<Fields extends FieldValues, Sent>({
  kind,
  adding,
  start,
  schema,
  save,
  onClose,
}: Options<Fields, Sent>) {
  const { one } = KINDS[kind]
  const form = useForm<Fields, unknown, Sent>({
    defaultValues: start as DefaultValues<Fields>,
    resolver: (...input) => zodResolver(schema())(...input),
  })
  useWarning(form.formState.isDirty)
  const send = form.handleSubmit(async (values) => {
    try {
      await save(values)
    } catch (error) {
      const fields = error instanceof ApiError ? Object.entries(error.fields).filter(([name]) => name in start) : []
      fields.forEach(([name, message], i) => form.setError(name as Path<Fields>, { message }, { shouldFocus: i === 0 }))
      if (!fields.length) form.setError('root', { message: `The ${one} wasn't saved. ${(error as Error).message}` })
      return
    }
    toast.success(sentence(`${one} ${adding ? 'added' : 'saved'}`))
    onClose()
  })
  return {
    form,
    dialog: { title: `${adding ? 'Add' : 'Edit'} ${one}`, save: `Save ${one}`, state: form.formState, send, onClose },
  }
}

/** Asks before Back, a refresh or closing the tab loses what was typed. */
function useWarning(typed: boolean) {
  useBlocker(() => typed && !window.confirm('Leave this page? What you typed will be lost.'))
  useEffect(() => {
    if (!typed) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [typed])
}

type RecordFormProps = {
  title: string
  save: string
  state: Pick<UseFormReturn['formState'], 'isSubmitting'> & { errors: { root?: { message?: string } } }
  send: (event: FormEvent) => Promise<void>
  onClose: () => void
  children: ReactNode
}

/** The dialog around a form's fields, which sit in two columns. */
export function RecordForm({ title, save, state, send, onClose, children }: RecordFormProps) {
  const { errors, isSubmitting } = state
  return (
    <Dialog title={title} onClose={onClose}>
      <form
        noValidate
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault()
          if (!isSubmitting) void send(event)
        }}
        className="grid grid-cols-2 gap-x-4 gap-y-4"
      >
        {children}
        {errors.root && (
          <p role="alert" className="col-span-2 rounded-[10px] bg-raspberry-tint px-3.5 py-2.5 text-raspberry-ink">
            {errors.root.message}
          </p>
        )}
        <div className="col-span-2 mt-2 flex items-center gap-2.5">
          <span className="mr-auto text-[13px] text-slate">* Required</span>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" busy={isSubmitting}>
            {isSubmitting ? 'Saving…' : save}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
