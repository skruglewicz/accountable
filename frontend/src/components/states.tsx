import type { UseQueryResult } from '@tanstack/react-query'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './ui/button'

const panel = 'flex flex-col items-center gap-4 rounded-2xl bg-white px-6 py-16 text-center text-slate'

/** `label` is without the dots at the end, such as "Loading deals". */
export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className={panel}>
      <LoaderCircle aria-hidden className="size-6 animate-spin" />
      {`${label}…`}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className={panel}>
      <CircleAlert aria-hidden className="size-6 text-raspberry-ink" />
      <p className="text-midnight">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  )
}

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className={panel}>
      <p>{message}</p>
      {action}
    </div>
  )
}

type LoadedProps<Data> = {
  query: Pick<UseQueryResult<Data>, 'data' | 'isPending' | 'refetch'>
  /** What's being loaded, such as "deals". */
  what: string
  children: (data: Data) => ReactNode
}

/** Shows what was loaded, or how that's going. */
export function Loaded<Data>({ query: { data, isPending, refetch }, what, children }: LoadedProps<Data>) {
  if (data !== undefined) return children(data)
  if (isPending) return <LoadingState label={`Loading ${what}`} />
  return <ErrorState message={`The ${what} couldn't be loaded.`} onRetry={() => void refetch()} />
}
