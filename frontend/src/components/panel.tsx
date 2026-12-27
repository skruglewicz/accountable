import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type PanelProps = { title: string; beside?: ReactNode; className?: string; children: ReactNode }

/** A titled white panel. `beside` goes at the right of the title. */
export function Panel({ title, beside, className, children }: PanelProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('min-w-0 rounded-2xl bg-white px-6 py-[22px]', className)}>
      {/* Tall enough for a button beside the title, and moved up so the title is where it would be without one. */}
      <div className="-mt-[9px] mb-1 flex min-h-10 items-center justify-between gap-4">
        <h2 id={id} className="text-base leading-[1.3] font-semibold">
          {title}
        </h2>
        {beside}
      </div>
      {children}
    </section>
  )
}
