import { Plus } from 'lucide-react'
import type { DashboardData } from '@/api/types'
import { useAddDealForm } from '@/components/layout'
import { Panel } from '@/components/panel'
import { StageName } from '@/components/records/values'
import { Button } from '@/components/ui/button'
import { formatMoney, plural } from '@/lib/format'
import { STAGE_COLORS } from '@/lib/stages'
import { cn } from '@/lib/utils'

/** The value of open deals in each stage, with their expected revenue drawn to the same scale. */
export function StagesChart({ data: { open, stages } }: { data: DashboardData }) {
  return (
    <Panel title="Open pipeline by stage">
      {open.count ? (
        <>
          <p className="text-muted">Total value</p>
          <Segments stages={stages} of="value" share={1} />
          <p className="text-muted">Expected revenue, same scale</p>
          <Segments stages={stages} of="expected" share={open.value ? open.expected / open.value : 0} />
          <table className="w-full">
            <thead className="text-[13px] text-muted">
              <tr>
                <th className="pb-1 text-left font-medium">Stage</th>
                <th className="pb-1 text-right font-medium">Total</th>
                <th className="pb-1 text-right font-medium">Expected</th>
              </tr>
            </thead>
            <tbody>
              {stages.map(({ stage, value, expected }) => (
                <tr key={stage}>
                  <td className="py-1.5 text-[13px]">
                    <StageName stage={stage} />
                  </td>
                  <td className="py-1.5 text-right font-mono tracking-tight">{formatMoney(value)}</td>
                  <td className="py-1.5 text-right font-mono tracking-tight">{formatMoney(expected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className="text-muted">No open deals.</p>
      )}
    </Panel>
  )
}

/** One bar split between the stages. The table under it gives the figures, so it isn't read out. */
function Segments({ stages, of, share }: { stages: DashboardData['stages']; of: 'value' | 'expected'; share: number }) {
  return (
    <div aria-hidden className="mt-1.5 mb-3.5 flex h-[34px] gap-0.5" style={{ width: `${share * 100}%` }}>
      {stages
        .filter((stage) => stage[of])
        .map((stage) => (
          <span
            key={stage.stage}
            className={cn('min-w-0 basis-0 rounded', STAGE_COLORS[stage.stage].fill)}
            style={{ flexGrow: stage[of] }}
          />
        ))}
    </div>
  )
}

/** The value of every deal that got as far as each stage. */
export function FunnelChart({ funnel }: { funnel: DashboardData['funnel'] }) {
  const addDeal = useAddDealForm()
  const [{ count, value: largest }] = funnel
  if (!count) {
    return (
      <Panel title="Sales funnel" className="col-span-2">
        <p className="mb-4 text-muted">No deals yet.</p>
        <Button onClick={() => addDeal('New')}>
          <Plus aria-hidden />
          Add deal
        </Button>
      </Panel>
    )
  }
  return (
    // It fills the space beside the lists, up to a point: "Show all" can make those very long.
    <Panel
      title="Sales funnel"
      beside={<span className="text-muted">Value of all deals that reached each stage</span>}
      className="col-span-2 flex max-h-[900px] flex-col"
    >
      <ol className="flex flex-1 flex-col gap-2.5">
        {funnel.map(({ stage, count, value }) => (
          <li key={stage} className="flex min-h-9 flex-1 items-center">
            <span className="w-[102px] shrink-0">{stage}</span>
            <span
              aria-hidden
              className={cn('h-full shrink-0 rounded-r-md', STAGE_COLORS[stage].fill)}
              // The longest takes 72% of the space, or less where the figures at its end need the room.
              style={{
                width: `calc(min((100% - 102px) * 0.72, 100% - 102px - 14rem) * ${largest ? value / largest : 0})`,
              }}
            />
            <span className="ml-2.5 font-mono font-bold tracking-tight">{formatMoney(value)}</span>
            <span className="ml-2.5 font-mono tracking-tight whitespace-nowrap text-muted">
              {plural(count, 'deal')}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
