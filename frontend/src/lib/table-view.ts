/** What a table is showing: kept in the address, so refresh, Back and bookmarks return to it. */
export type View = {
  search: string
  /** Empty for all. Only contacts have this filter. */
  status: string
  sort: Sort
  /** Counted from 1. */
  page: number
}
export type Sort = { id: string; desc: boolean }

export type ViewRules = { columns: readonly string[]; firstSort: Sort; statuses?: readonly string[] }

/** The view an address asks for. Anything in it that makes no sense is ignored. */
export function readView(address: URLSearchParams, { columns, firstSort, statuses = [] }: ViewRules): View {
  const status = address.get('status') ?? ''
  const page = address.get('page') ?? ''
  const [, minus, id] = /^(-?)(.*)$/.exec(address.get('sort') ?? '') ?? []
  return {
    search: address.get('search') ?? '',
    status: statuses.includes(status) ? status : '',
    sort: columns.includes(id) ? { id, desc: minus === '-' } : firstSort,
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  }
}

/** Only what differs from the first view, to keep addresses short. */
export function writeView({ search, status, sort, page }: View, { firstSort }: ViewRules) {
  const address = new URLSearchParams()
  if (search) address.set('search', search)
  if (status) address.set('status', status)
  if (sort.id !== firstSort.id || sort.desc !== firstSort.desc) address.set('sort', `${sort.desc ? '-' : ''}${sort.id}`)
  if (page > 1) address.set('page', String(page))
  return address
}
