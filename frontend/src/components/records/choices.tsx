type Choice = { id: number; name: string }

/** The records to choose from in a dropdown. `current` is the saved one, offered even before the rest have loaded. */
export function Choices({
  from,
  current,
}: {
  from: Choice[] | undefined
  current?: { id: number | null; name: string | null }
}) {
  const known = from ?? []
  const missing =
    current?.id && !known.some(({ id }) => id === current.id) ? [{ id: current.id, name: current.name ?? '' }] : []
  return (
    <>
      <option value="">{from ? 'None' : 'Loading…'}</option>
      {[...known, ...missing]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
    </>
  )
}

/** The message for a dropdown whose choices didn't load. */
export function failed({ isError }: { isError: boolean }, what: string) {
  return isError ? `The ${what} couldn't be loaded. Close this and try again.` : undefined
}
