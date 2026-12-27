import type { ReactNode } from 'react'
import { Panel } from '@/components/panel'

/** A record's own fields. Empty ones show a dash. */
export function Details({ children }: { children: ReactNode }) {
  return (
    <Panel title="Details">
      <dl className="flex flex-col gap-4">{children}</dl>
    </Panel>
  )
}

export function Detail({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-slate">{name}</dt>
      <dd className="mt-0.5 wrap-anywhere">{children || '–'}</dd>
    </div>
  )
}
