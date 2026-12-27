import type { ReactNode } from 'react'

/** A page's name, as its heading and in the browser tab, above its content. `beside` goes at the right of the name. */
export function Page({ title, beside, children }: { title: string; beside?: ReactNode; children: ReactNode }) {
  return (
    <>
      <title>{`${title} · Accountable`}</title>
      <div className="mb-[18px] flex items-baseline justify-between gap-8">
        <h1 className="text-[26px] leading-[1.2] font-semibold tracking-[-0.015em] wrap-anywhere">{title}</h1>
        {beside}
      </div>
      {children}
    </>
  )
}
