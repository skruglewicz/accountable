import { useId, type ReactNode } from 'react'

/** A titled white panel. `beside` goes at the right of the title. */
export function Panel({ title, beside, children }: { title: string; beside?: ReactNode; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl bg-white p-6">
      <div className="mb-4 flex min-h-10 items-center justify-between gap-4">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        {beside}
      </div>
      {children}
    </section>
  )
}
