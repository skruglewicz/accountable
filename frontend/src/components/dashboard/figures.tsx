import type { DashboardData } from '@/api/types'
import { compared } from '@/lib/dashboard'
import { formatMoney, plural } from '@/lib/format'

/** The four headline figures. The first two compare this month with the last. */
export function Figures({ data: { months, open } }: { data: DashboardData }) {
  const [last, now] = months.slice(-2)
  return (
    <section aria-label="Headline figures" className="rounded-2xl bg-white px-6 py-[22px]">
      <dl className="flex flex-wrap justify-between gap-x-6 gap-y-4">
        <Figure
          name="Revenue won this month"
          value={formatMoney(now.revenue)}
          note={compared(now.revenue, last.revenue, last.month, { show: formatMoney, less: 'less' })}
        />
        <Figure
          name="Deals won this month"
          value={String(now.deals)}
          note={compared(now.deals, last.deals, last.month, { show: String, less: 'fewer' })}
        />
        <Figure name="Open pipeline" value={formatMoney(open.value)} note={plural(open.count, 'open deal')} />
        <Figure name="Expected revenue" value={formatMoney(open.expected)} note="Value times probability" />
      </dl>
    </section>
  )
}

function Figure({ name, value, note }: { name: string; value: string; note: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd className="font-mono text-[23px] leading-[1.4] font-semibold tracking-tight">{value}</dd>
      <dd className="text-[13px] text-slate">{note}</dd>
    </div>
  )
}
