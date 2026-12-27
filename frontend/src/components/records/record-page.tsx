import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import { oneRecord } from '@/api/queries'
import type { Records } from '@/api/types'
import { Page } from '@/components/page'
import { EmptyState, Loaded } from '@/components/states'
import { Button } from '@/components/ui/button'
import { KINDS, sentence, type Kind } from '@/lib/kinds'
import { DeleteDialog } from './delete-dialog'

type RecordPageProps<K extends Kind> = {
  kind: K
  Form: ComponentType<{ record?: Records[K]; onClose: () => void }>
  children: (record: Records[K]) => ReactNode
}

/** A page about the record in the address, where it can be edited and deleted. */
export function RecordPage<K extends Kind>(props: RecordPageProps<K>) {
  const { id = '' } = useParams()
  // Anything but a plain number can't be a record, so the backend isn't asked.
  if (!/^[1-9]\d{0,14}$/.test(id)) return <Missing kind={props.kind} />
  // Going straight from one record to another starts afresh, so a form never stays open over a different one.
  return <Found key={id} id={Number(id)} {...props} />
}

function Found<K extends Kind>({ kind, id, Form, children }: RecordPageProps<K> & { id: number }) {
  const query = useQuery(oneRecord(kind, id) as UseQueryOptions<Records[K]>)
  // As it was when the form opened. It may be read again meanwhile, and the form sends only what differs from this.
  const [editing, setEditing] = useState<Records[K]>()
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()
  const { one } = KINDS[kind]
  // Checked before what was loaded earlier, in case it has been deleted since.
  if (query.error instanceof ApiError && query.error.status === 404) return <Missing kind={kind} />
  const record = query.data

  return (
    <Page
      title={record?.name ?? sentence(one)}
      beside={
        record && (
          <div className="flex shrink-0 gap-2.5">
            <Button className="bg-white" onClick={() => setEditing(record)}>
              <Pencil aria-hidden />
              Edit
            </Button>
            <Button className="bg-white" onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              Delete
            </Button>
          </div>
        )
      }
    >
      <Loaded query={query} what={one}>
        {children}
      </Loaded>
      {editing && <Form record={editing} onClose={() => setEditing(undefined)} />}
      {record && deleting && (
        <DeleteDialog
          kind={kind}
          record={record}
          onClose={() => setDeleting(false)}
          // In place of this page, so Back doesn't return to a record that's gone.
          onDeleted={() => void navigate(`/${kind}`, { replace: true })}
        />
      )}
    </Page>
  )
}

function Missing({ kind }: { kind: Kind }) {
  const { title, one } = KINDS[kind]
  return (
    <Page title={sentence(`${one} not found`)}>
      <EmptyState
        message={`This ${one} doesn't exist. It may have been deleted.`}
        action={
          <Button asChild>
            <Link to={`/${kind}`}>{`Go to ${title.toLowerCase()}`}</Link>
          </Button>
        }
      />
    </Page>
  )
}
