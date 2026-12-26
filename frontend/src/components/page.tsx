import type { ReactNode } from 'react'

/** A page's name, as its heading and in the browser tab, above its content. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <title>{`${title} · Accountable`}</title>
      <h1 className="mb-5 text-[26px] leading-tight font-semibold tracking-tight">{title}</h1>
      {children}
    </>
  )
}
