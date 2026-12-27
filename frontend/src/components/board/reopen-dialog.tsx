import { useRef, useState } from 'react'
import type { Deal } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { today } from '@/lib/format'
import type { Stage } from '@/lib/stages'

type ReopenDialogProps = {
  deal: Deal
  stage: Stage
  onReopen: (closeDate: string) => void
  onCancel: () => void
}

/** Asked when a won or lost deal goes back to an open stage: its close date is no longer the day it closed. */
export function ReopenDialog({ deal, stage, onReopen, onCancel }: ReopenDialogProps) {
  const [date, setDate] = useState('')
  const [error, setError] = useState<string>()

  const input = useRef<HTMLInputElement>(null)

  function send() {
    if (date >= today()) return onReopen(date)
    setError(date ? 'Choose today or a later date' : 'Choose a new expected close date')
    input.current?.focus()
  }

  return (
    <Dialog
      title={`Reopen ${deal.name}?`}
      description={`It moves from ${deal.stage} to ${stage}. When do you now expect it to close?`}
      onClose={onCancel}
      // The board puts the keyboard back on the card.
      onCloseAutoFocus={(event) => event.preventDefault()}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <Field label="Expected close date" required mono error={error}>
          {(field) => (
            <input
              ref={input}
              type="date"
              name="close_date"
              autoComplete="off"
              min={today()}
              max="9999-12-31"
              value={date}
              onChange={({ target }) => setDate(target.value)}
              {...field}
            />
          )}
        </Field>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="primary">
            Reopen deal
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
