import {
  columnFacetingFeature,
  columnFilteringFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_equals,
  filterFn_includesString,
  globalFilteringFeature,
  metaHelper,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
} from '@tanstack/react-table'
import type { ReactNode } from 'react'

type Look = {
  /** Its share of the table's width, as a class. */
  width: string
  /** For numbers, which line up on the right. */
  right?: boolean
}

export const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { equals: filterFn_equals, includesString: filterFn_includesString },
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnMeta: metaHelper<Look>(),
})

export type Column<Record extends object> = ColumnDef<typeof features, Record>

type Details<Record extends object, Value> = Look & {
  id: string
  header: string
  value: (record: Record) => Value | null
  /** How it looks, if not just as its value. */
  cell?: (record: Record) => ReactNode
}

function column<Record extends object, Value extends string | number>(
  { id, header, value, cell, width, right }: Details<Record, Value>,
  compare: (a: Value, b: Value) => number,
): Column<Record> {
  return {
    id,
    header,
    // Blanks are undefined, which stay last whichever way the table is sorted.
    accessorFn: (record) => value(record) ?? undefined,
    sortUndefined: 'last',
    sortFn: (a, b) => compare(value(a.original)!, value(b.original)!),
    cell: ({ row: { original } }) => (value(original) === null ? '–' : cell ? cell(original) : value(original)),
    meta: { width, right },
  }
}

const words = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** Text is searched, and sorts by the alphabet, ignoring case and accents. */
export function text<Record extends object>(details: Details<Record, string>): Column<Record> {
  return { ...column(details, words.compare), sortDescFirst: false }
}

/** Text with an order of its own, such as stages. */
export function ordered<Record extends object, Value extends string>(
  order: readonly Value[],
  details: Details<Record, Value>,
): Column<Record> {
  return { ...column(details, (a, b) => order.indexOf(a) - order.indexOf(b)), sortDescFirst: false, filterFn: 'equals' }
}

/** Dates are written so that they sort as text. They aren't searched. */
export function date<Record extends object>(details: Details<Record, string>): Column<Record> {
  return { ...column(details, (a, b) => (a < b ? -1 : Number(a > b))), sortDescFirst: false, enableGlobalFilter: false }
}

/** Numbers sort largest first to begin with. They aren't searched. */
export function number<Record extends object>(details: Details<Record, number>): Column<Record> {
  return { ...column({ ...details, right: true }, (a, b) => a - b), sortDescFirst: true, enableGlobalFilter: false }
}
