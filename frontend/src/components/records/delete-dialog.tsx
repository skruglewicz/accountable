import { useQuery } from '@tanstack/react-query'
import { useRef } from 'react'
import { toast } from 'sonner'
import { linksTo, useDelete } from '@/api/queries'
import type { Activity } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { TYPE_NAMES } from '@/lib/activity-form'
import { deleteActivityMessage, deleteMessage } from '@/lib/delete-message'
import { KINDS, sentence, type AnyKind, type Kind } from '@/lib/kinds'

type DeleteDialogProps = {
  kind: Kind
  record: { id: number; name: string }
  onClose: () => void
  onDeleted?: () => void
}

/** Asks before deleting a record, saying what else is affected. */
export function DeleteDialog({ kind, record, onClose, onDeleted }: DeleteDialogProps) {
  const { one } = KINDS[kind]
  const links = useQuery(linksTo(kind, record.id))
  return (
    <DeleteQuestion
      kind={kind}
      id={record.id}
      title={`Delete ${record.name}?`}
      description={
        links.data
          ? deleteMessage(kind, links.data)
          : links.isError
            ? `What's linked to this ${one} couldn't be checked. ${links.error.message}`
            : `Checking what's linked to this ${one}…`
      }
      ready={!!links.data}
      onRetry={links.isError && !links.data ? () => void links.refetch() : undefined}
      onClose={onClose}
      onDeleted={onDeleted}
    />
  )
}

/** Asks before deleting an activity. Everything it affects is already known. */
export function DeleteActivityDialog({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  return (
    <DeleteQuestion
      kind="activities"
      id={activity.id}
      title={`Delete this ${TYPE_NAMES[activity.type].toLowerCase()}?`}
      description={deleteActivityMessage(activity)}
      ready
      onClose={onClose}
    />
  )
}

type DeleteQuestionProps = {
  kind: AnyKind
  id: number
  title: string
  description: string
  /** False until it's known what else is affected. */
  ready: boolean
  /** Given if finding that out failed. */
  onRetry?: () => void
  onClose: () => void
  onDeleted?: () => void
}

function DeleteQuestion({ kind, id, title, description, ready, onRetry, onClose, onDeleted }: DeleteQuestionProps) {
  const { one } = KINDS[kind]
  const { mutateAsync, isPending, error } = useDelete(kind)
  const deleted = useRef(false)

  async function remove() {
    if (isPending) return
    try {
      await mutateAsync(id)
    } catch {
      return // The message shows below.
    }
    deleted.current = true
    toast.success(sentence(`${one} deleted`))
    onClose()
    onDeleted?.()
  }

  return (
    <Dialog
      title={title}
      description={description}
      onClose={onClose}
      onCloseAutoFocus={(event) => {
        if (!deleted.current) return
        // The button that opened this has gone, along with what was deleted.
        event.preventDefault()
        document.getElementById('main')?.focus({ preventScroll: true })
      }}
    >
      {error && (
        <p role="alert" className="mb-5 rounded-[10px] bg-raspberry-tint px-3.5 py-2.5 text-raspberry-ink">
          {`The ${one} wasn't deleted. ${error.message}`}
        </p>
      )}
      <div className="flex justify-end gap-2.5">
        {onRetry && (
          <Button className="mr-auto" onClick={onRetry}>
            Try again
          </Button>
        )}
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="delete" disabled={!ready} busy={isPending} onClick={() => void remove()}>
          {isPending ? 'Deleting…' : `Delete ${one}`}
        </Button>
      </div>
    </Dialog>
  )
}
