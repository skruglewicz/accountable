import { useQuery } from '@tanstack/react-query'
import { dashboard } from '@/api/queries'
import type { DashboardData } from '@/api/types'
import { Figures } from '@/components/dashboard/figures'
import { FollowUps } from '@/components/dashboard/follow-ups'
import { RevenueChart, WinsChart } from '@/components/dashboard/month-charts'
import { RecentActivity } from '@/components/dashboard/recent-activity'
import { FunnelChart, StagesChart } from '@/components/dashboard/stage-charts'
import { Loaded } from '@/components/states'
import { openingSentence } from '@/lib/dashboard'
import { formatDate } from '@/lib/format'

export function Dashboard() {
  const query = useQuery(dashboard)
  return (
    <>
      <title>Dashboard · Accountable</title>
      {/* The sentence takes the place of a title on screen. */}
      <h1 className="sr-only">Dashboard</h1>
      <Loaded query={query} what="dashboard">
        {(data) => <Overview data={data} />}
      </Loaded>
    </>
  )
}

function Overview({ data }: { data: DashboardData }) {
  const { today, follow_ups, months, funnel } = data
  const overdue = follow_ups.filter(({ overdue_days }) => overdue_days !== null).length
  const dueToday = follow_ups.filter(({ follow_up_date }) => follow_up_date === today).length
  return (
    <>
      <div className="mb-6">
        <p className="font-mono tracking-tight text-muted">{formatDate(today)}</p>
        <p className="mt-1 font-serif text-[44px] leading-[1.08] tracking-[-0.01em]">
          {openingSentence(overdue, dueToday)}
        </p>
      </div>
      <div className="grid flex-1 grid-cols-[400px_minmax(0,1fr)] gap-5">
        <div className="flex min-w-0 flex-col gap-5">
          <FollowUps data={data} />
          <RecentActivity data={data} />
        </div>
        <div className="grid grid-cols-2 grid-rows-[auto_auto_auto_1fr] gap-5">
          <div className="col-span-2">
            <Figures data={data} />
          </div>
          <div className="col-span-2 min-w-0">
            <RevenueChart months={months} />
          </div>
          <WinsChart months={months} />
          <StagesChart data={data} />
          <FunnelChart funnel={funnel} />
        </div>
      </div>
    </>
  )
}
