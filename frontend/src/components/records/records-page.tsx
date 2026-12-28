import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import { Page } from '@/components/page'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { KINDS, type Kind } from '@/lib/kinds'
import type { Sort } from '@/lib/table-view'
import type { Column } from './columns'
import { DeleteDialog } from './delete-dialog'
import { RecordsTable } from './records-table'

type RecordsPageProps<Record extends { id: number; name: string }> = {
  kind: Kind
  query: UseQueryOptions<Record[], Error, Record[], string[]>
  columns: Column<Record>[]
  firstSort: Sort
  statuses?: Readonly<{ [status: string]: string }>
  /** Adds a record, or edits the one it's given. */
  Form: ComponentType<{ record?: Record; onClose: () => void }>
}

/** A page with a table of every record of one kind, where they can be added, edited and deleted. */
export function RecordsPage<Record extends { id: number; name: string }>({
  kind,
  query,
  Form,
  ...table
}: RecordsPageProps<Record>) {
  const { data, isPending, refetch } = useQuery(query)
  const [form, setForm] = useState<{ record?: Record }>()
  const [deleting, setDeleting] = useState<Record>()
  const { title, one } = KINDS[kind]
  const plural = title.toLowerCase()

  return (
    <Page title={title}>
      {data?.length ? (
        <RecordsTable
          kind={kind}
          records={data}
          {...table}
          onAdd={() => setForm({})}
          onEdit={(record) => setForm({ record })}
          onDelete={setDeleting}
        />
      ) : data ? (
        <EmptyState
          message={`No ${plural} yet.`}
          action={
            <Button onClick={() => setForm({})}>
              <Plus aria-hidden />
              {`Add ${one}`}
            </Button>
          }
        />
      ) : isPending ? (
        <LoadingState label={`Loading ${plural}`} />
      ) : (
        <ErrorState message={`The ${plural} couldn't be loaded.`} onRetry={() => void refetch()} />
      )}
      {form && <Form {...form} onClose={() => setForm(undefined)} />}
      {deleting && <DeleteDialog kind={kind} record={deleting} onClose={() => setDeleting(undefined)} />}
    </Page>
  )
}
