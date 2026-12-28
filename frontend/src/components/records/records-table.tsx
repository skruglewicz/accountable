import { useTable } from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { KINDS, type Kind } from '@/lib/kinds'
import { readView, writeView, type Sort, type View } from '@/lib/table-view'
import { cn } from '@/lib/utils'
import { features, type Column } from './columns'

const PAGE_ROWS = 50

type RecordsTableProps<Record extends { id: number; name: string }> = {
  kind: Kind
  records: Record[]
  /** These, `firstSort` and `statuses` must stay the same objects from one drawing to the next. */
  columns: Column<Record>[]
  firstSort: Sort
  /** The filter's choices and what each is called, for a table with a status column. */
  statuses?: Readonly<{ [status: string]: string }>
  onAdd: () => void
  onEdit: (record: Record) => void
  onDelete: (record: Record) => void
}

/** Every record of one kind, with search, sorting and pages. What it's showing is kept in the address. */
export function RecordsTable<Record extends { id: number; name: string }>({
  kind,
  records,
  columns,
  firstSort,
  statuses,
  onAdd,
  onEdit,
  onDelete,
}: RecordsTableProps<Record>) {
  const [address, setAddress] = useSearchParams()
  const rules = useMemo(
    () => ({ columns: columns.map(({ id }) => id!), firstSort, statuses: statuses && Object.keys(statuses) }),
    [columns, firstSort, statuses],
  )
  const view = useMemo(() => readView(address, rules), [address, rules])
  const state = useMemo(
    () => ({
      globalFilter: view.search.trim() || undefined,
      columnFilters: view.status ? [{ id: 'status', value: view.status }] : [],
      // Records with the same value are in order of their names.
      sorting: view.sort.id === 'name' ? [view.sort] : [view.sort, { id: 'name', desc: false }],
    }),
    [view],
  )
  const table = useTable({
    features,
    columns,
    data: records,
    state,
    globalFilterFn: 'includesString',
    // Every column says for itself whether it's searched, rather than the first record's values deciding.
    getColumnCanGlobalFilter: () => true,
    getRowId: ({ id }) => String(id),
  })

  /**
   * Anything but a new page starts again from the first one. Drawn at once, because the next change builds on the view
   * that's drawn: a quick second click would otherwise undo the first, and the cursor would jump as a search is typed.
   */
  function show(change: Partial<View>, options?: Parameters<typeof setAddress>[1]) {
    setAddress(writeView({ ...view, page: 1, ...change }, rules), {
      preventScrollReset: true,
      flushSync: true,
      ...options,
    })
  }

  const rows = table.getRowModel().rows
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_ROWS))
  const page = Math.min(view.page, pages)
  const start = (page - 1) * PAGE_ROWS
  const shown = rows.slice(start, start + PAGE_ROWS)
  const { title, one } = KINDS[kind]
  const plural = title.toLowerCase()

  return (
    <div className="rounded-2xl bg-white p-5">
      <div className="flex items-center gap-5">
        <div className="relative w-80">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate"
          />
          <input
            type="search"
            aria-label={`Search ${plural}`}
            name="search"
            placeholder={`Search ${plural}…`}
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-[10px] bg-page py-2.5 pr-3 pl-10 placeholder:text-slate"
            value={view.search}
            // One step for Back however much is typed.
            onChange={({ target }) => show({ search: target.value }, { replace: true })}
          />
        </div>
        {statuses && (
          <StatusFilter
            statuses={statuses}
            chosen={view.status}
            counts={table.getColumn('status')!.getFacetedUniqueValues()}
            onChoose={(status) => show({ status })}
          />
        )}
        <Button className="ml-auto" onClick={onAdd}>
          <Plus aria-hidden />
          {`Add ${one}`}
        </Button>
      </div>

      {rows.length ? (
        <table className="mt-4 w-full table-fixed">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr>
              {table.getFlatHeaders().map(({ id, column }) => {
                const sorted = view.sort.id === id && (view.sort.desc ? 'descending' : 'ascending')
                const Arrow = sorted ? (view.sort.desc ? ArrowDown : ArrowUp) : ChevronsUpDown
                const { width, right } = column.columnDef.meta!
                return (
                  <th key={id} scope="col" aria-sort={sorted || undefined} className={cn('p-0 pb-1', width)}>
                    <button
                      type="button"
                      onClick={() =>
                        show({ sort: { id, desc: sorted ? !view.sort.desc : !!column.columnDef.sortDescFirst } })
                      }
                      className={cn(
                        'group flex w-full items-center gap-1 rounded-md px-3 py-2 text-left text-[13px] font-medium text-slate transition-colors hover:text-midnight',
                        right && 'flex-row-reverse text-right',
                        sorted && 'font-semibold text-midnight',
                      )}
                    >
                      {column.columnDef.header as string}
                      <Arrow
                        aria-hidden
                        className={cn(
                          'size-3.5 shrink-0',
                          !sorted && 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
                        )}
                      />
                    </button>
                  </th>
                )
              })}
              <th scope="col" className="w-24">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.id} className="border-t border-page transition-colors hover:bg-page/60">
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      'px-3 py-2.5 wrap-anywhere',
                      cell.column.columnDef.meta!.right && 'text-right font-mono tracking-tight',
                      cell.column.id === 'name' && 'font-semibold',
                    )}
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
                <td className="px-2 py-1 text-right whitespace-nowrap">
                  <IconButton
                    aria-label={`Edit ${row.original.name}`}
                    title="Edit"
                    onClick={() => onEdit(row.original)}
                  >
                    <Pencil aria-hidden />
                  </IconButton>
                  <IconButton
                    aria-label={`Delete ${row.original.name}`}
                    title="Delete"
                    onClick={() => onDelete(row.original)}
                  >
                    <Trash2 aria-hidden />
                  </IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-slate">
          <p>{`No ${plural} match.`}</p>
          <Button onClick={() => show({ search: '', status: '' })}>Clear search</Button>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2.5 px-3">
        <p role="status" className="mr-auto font-mono text-[13px] tracking-tight text-slate">
          {rows.length ? `${start + 1} to ${start + shown.length} of ${rows.length}` : `0 of ${records.length}`}
        </p>
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center gap-2.5">
            <PageButton
              label="Previous page"
              available={page > 1}
              onClick={() => show({ page: page - 1 }, { preventScrollReset: false })}
            >
              <ChevronLeft aria-hidden />
            </PageButton>
            <span className="font-mono text-[13px] tracking-tight">{`Page ${page} of ${pages}`}</span>
            <PageButton
              label="Next page"
              available={page < pages}
              onClick={() => show({ page: page + 1 }, { preventScrollReset: false })}
            >
              <ChevronRight aria-hidden />
            </PageButton>
          </nav>
        )}
      </div>
    </div>
  )
}

type StatusFilterProps = {
  statuses: Readonly<{ [status: string]: string }>
  chosen: string
  counts: Map<string, number>
  onChoose: (status: string) => void
}

/** Each count is how many that choice would show, so it follows the search. */
function StatusFilter({ statuses, chosen, counts, onChoose }: StatusFilterProps) {
  const all = [...counts.values()].reduce((sum, count) => sum + count, 0)
  return (
    <div role="group" aria-label="Status" className="flex gap-1">
      {[['', 'All'], ...Object.entries(statuses)].map(([status, name]) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === chosen}
          onClick={() => onChoose(status)}
          className="rounded-full px-3.5 py-2 font-medium transition-colors hover:bg-page aria-pressed:bg-midnight aria-pressed:text-white"
        >
          {name}{' '}
          <span className="font-mono text-[13px] tracking-tight">{status ? (counts.get(status) ?? 0) : all}</span>
        </button>
      ))}
    </div>
  )
}

type PageButtonProps = { label: string; available: boolean; onClick: () => void; children: ReactNode }

/** On the last page it does nothing but stays reachable, so the keyboard doesn't lose its place. */
function PageButton({ label, available, onClick, children }: PageButtonProps) {
  return (
    <Button
      aria-label={label}
      busy={!available}
      className="px-2.5 aria-disabled:opacity-40 aria-disabled:hover:bg-page"
      onClick={() => available && onClick()}
    >
      {children}
    </Button>
  )
}
