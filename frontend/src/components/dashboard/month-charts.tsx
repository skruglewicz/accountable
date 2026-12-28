import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts'
import type { DashboardData } from '@/api/types'
import { Panel } from '@/components/panel'
import { isLow, monthSpan } from '@/lib/dashboard'
import { formatAxisMoney, formatMoney, formatShortMoney, monthShort, plural } from '@/lib/format'

type Months = DashboardData['months']

const tick = { fill: 'var(--color-slate)', fontFamily: 'var(--font-mono)', fontSize: 12 }
const mark = 'fill-midnight font-mono text-xs font-semibold'
const monthAxis = {
  dataKey: 'month',
  tickFormatter: monthShort,
  tick,
  tickLine: false,
  axisLine: false,
  interval: 0,
  height: 28,
  tickMargin: 7,
} as const
const fullMonth = (month: string) => `${monthShort(month)} ${month.slice(0, 4)}`

/** Revenue won in each of the last twelve months, as a line. */
export function RevenueChart({ months }: { months: Months }) {
  const values = months.map(({ revenue }) => revenue)
  return (
    <MonthPanel
      title="Revenue won by month"
      beside={`${monthSpan(months.map(({ month }) => month))}, US dollars`}
      months={months}
      measure="Revenue won"
      show={({ revenue }) => formatMoney(revenue)}
      height={270}
    >
      <LineChart
        data={months}
        margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
        aria-label="Revenue won by month. The arrow keys show each month's amount."
      >
        <CartesianGrid vertical={false} stroke="var(--color-mist)" strokeOpacity={0.55} />
        {/* The padding keeps the first and last labels clear of the money axis and the panel's edge. */}
        <XAxis {...monthAxis} padding={{ left: 26, right: 30 }} />
        <YAxis
          tickFormatter={formatAxisMoney}
          tick={tick}
          tickLine={false}
          axisLine={false}
          width={56}
          allowDecimals={false}
        />
        <Tooltip
          isAnimationActive={false}
          cursor={{ stroke: 'var(--color-mist)' }}
          content={(props) => <Tip {...props} show={({ revenue }) => formatMoney(revenue)} />}
        />
        <Line
          dataKey="revenue"
          stroke="var(--color-sea)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={{ r: 5, fill: 'var(--color-midnight)', fillOpacity: 1, stroke: 'var(--color-white)', strokeWidth: 2 }}
          activeDot={{ r: 7, fill: 'var(--color-midnight)', stroke: 'var(--color-white)', strokeWidth: 2 }}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="revenue"
            content={({ x, y, index = 0 }) => (
              <text
                x={Number(x)}
                y={Number(y) + (isLow(values, index) ? 22 : -12)}
                textAnchor="middle"
                className={mark}
              >
                {formatShortMoney(values[index])}
              </text>
            )}
          />
        </Line>
      </LineChart>
    </MonthPanel>
  )
}

/** Above this many in a month, one block for each deal would be too thin to count. */
const MOST_BLOCKS = 24

/** Deals won in each of the last twelve months, as bars built from a block for each deal. */
export function WinsChart({ months }: { months: Months }) {
  const most = Math.max(...months.map(({ deals }) => deals))
  const blocks = most <= MOST_BLOCKS
  return (
    <MonthPanel
      title="Deals won by month"
      beside={blocks ? 'One block per deal' : undefined}
      months={months}
      measure="Deals won"
      show={({ deals }) => String(deals)}
      height={290}
    >
      {/* Every value is written on the chart, so the keyboard needn't stop here. */}
      <BarChart data={months} margin={{ top: 24, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
        <XAxis {...monthAxis} />
        <YAxis hide domain={[0, most]} />
        <Tooltip
          isAnimationActive={false}
          cursor={false}
          content={(props) => <Tip {...props} show={({ deals }) => `${plural(deals, 'deal')} won`} />}
        />
        <Bar
          dataKey="deals"
          fill="var(--color-midnight)"
          maxBarSize={28}
          isAnimationActive={false}
          shape={(props: BarShapeProps) => <Stack {...props} blocks={blocks} />}
        >
          <LabelList dataKey="deals" position="top" offset={7} fill="var(--color-midnight)" className={mark} />
        </Bar>
      </BarChart>
    </MonthPanel>
  )
}

function Stack({ x, y, width, height, payload, blocks }: BarShapeProps & { blocks: boolean }) {
  const deals: number = payload.deals
  if (!deals) return null
  const count = blocks ? deals : 1
  const each = height / count
  return Array.from({ length: count }, (_, i) => (
    <rect
      key={i}
      x={x}
      y={y + i * each}
      width={width}
      height={each - (blocks ? 3 : 0)}
      rx={Math.min(5, each / 3)}
      className="fill-midnight"
    />
  ))
}

type MonthPanelProps = {
  title: string
  beside?: string
  months: Months
  /** What the chart shows, and how to write one month's, for the table read out in its place. */
  measure: string
  show: (month: Months[number]) => string
  height: number
  children: ReactNode
}

function MonthPanel({ title, beside, months, measure, show, height, children }: MonthPanelProps) {
  if (!months.some(({ deals }) => deals)) {
    return (
      <Panel title={title}>
        <p className="text-slate">No deals won in these months.</p>
      </Panel>
    )
  }
  return (
    <Panel title={title} beside={beside && <span className="text-slate">{beside}</span>}>
      <div className="relative">
        <ResponsiveContainer width="100%" height={height}>
          {children}
        </ResponsiveContainer>
        <table className="sr-only">
          <thead>
            <tr>
              <th>Month</th>
              <th>{measure}</th>
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr key={month.month}>
                <td>{fullMonth(month.month)}</td>
                <td>{show(month)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

type TipProps = {
  active?: boolean
  payload?: readonly { payload?: Months[number] }[]
  show: (month: Months[number]) => string
}

/** What appears when a month is pointed at. */
function Tip({ active, payload, show }: TipProps) {
  const month = payload?.[0]?.payload
  if (!active || !month) return null
  return (
    <div className="rounded-lg bg-midnight px-3 py-2 text-[13px] text-white">
      {fullMonth(month.month)}
      <div className="font-mono font-medium tracking-tight">{show(month)}</div>
    </div>
  )
}
