import { useQuery } from '@tanstack/react-query'
import { useRef } from 'react'
import { toast } from 'sonner'
import { linksTo, useDelete } from '@/api/queries'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { deleteMessage } from '@/lib/delete-message'
import { KINDS, sentence, type Kind } from '@/lib/kinds'

type DeleteDialogProps = { kind: Kind; record: { id: number; name: string }; onClose: () => void }

/** Asks before deleting a record, saying what else is affected. */
export function DeleteDialog({ kind, record, onClose }: DeleteDialogProps) {
  const { one } = KINDS[kind]
  const { mutateAsync, isPending, error } = useDelete(kind)
  const links = useQuery(linksTo(kind, record.id))
  const deleted = useRef(false)

  async function remove() {
    try {
      await mutateAsync(record.id)
    } catch {
      return // The message shows below.
    }
    deleted.current = true
    toast.success(sentence(`${one} deleted`))
    onClose()
  }

  return (
    <Dialog
      title={`Delete ${record.name}?`}
      description={
        links.data
          ? deleteMessage(kind, links.data)
          : links.isError
            ? `What's linked to this ${one} couldn't be checked. ${links.error.message}`
            : `Checking what's linked to this ${one}`
      }
      onClose={onClose}
      onCloseAutoFocus={(event) => {
        if (!deleted.current) return
        // The button that opened this has gone, along with its row.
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
        {links.isError && !links.data && (
          <Button className="mr-auto" onClick={() => void links.refetch()}>
            Try again
          </Button>
        )}
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="delete" disabled={!links.data || isPending} onClick={() => void remove()}>
          {isPending ? 'Deleting' : `Delete ${one}`}
        </Button>
      </div>
    </Dialog>
  )
}
