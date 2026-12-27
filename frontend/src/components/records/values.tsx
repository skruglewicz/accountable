import { Link } from 'react-router'
import type { Contact, Deal } from '@/api/types'
import { LateBadge } from '@/components/late-badge'
import { STATUS_NAMES } from '@/lib/contact-form'
import { formatDate } from '@/lib/format'
import type { Kind } from '@/lib/kinds'
import { STAGE_COLORS, type Stage } from '@/lib/stages'
import { cn } from '@/lib/utils'

// How a record's values look, in tables and on pages.

const link = 'underline decoration-mist underline-offset-4 transition-colors hover:decoration-midnight'

/** A record's name, which opens its page. `quiet` underlines it only when pointed at, for the dashboard's lists. */
export function RecordLink({ to, id, name, quiet }: { to: Kind; id: number; name: string; quiet?: boolean }) {
  return (
    <Link to={`/${to}/${id}`} className={quiet ? 'underline-offset-3 hover:underline' : link}>
      {name}
    </Link>
  )
}

/** acme.com, from https://acme.com/ */
export const shortAddress = (website: string) => website.replace(/^https?:\/\//i, '').replace(/\/$/, '')

export function WebsiteLink({ website }: { website: string }) {
  return (
    <a href={website} target="_blank" rel="noreferrer" className={link}>
      {shortAddress(website)}
    </a>
  )
}

export function EmailLink({ email }: { email: string }) {
  return (
    <a href={`mailto:${email}`} className={link}>
      {email}
    </a>
  )
}

export function Phone({ phone }: { phone: string }) {
  return <span className="font-mono text-[13px] tracking-tight">{phone}</span>
}

const STATUS_COLORS: Record<Contact['status'], string> = {
  lead: 'bg-page',
  qualified: 'bg-marigold/30',
  customer: 'bg-sea/25',
}

export function StatusBadge({ status }: Pick<Contact, 'status'>) {
  return (
    <span className={cn('rounded-md px-2 py-0.5 text-[13px] font-medium whitespace-nowrap', STATUS_COLORS[status])}>
      {STATUS_NAMES[status]}
    </span>
  )
}

export function StageName({ stage }: { stage: Stage }) {
  return (
    <span className="flex items-center gap-[7px] whitespace-nowrap">
      <span aria-hidden className={cn('size-[11px] shrink-0 rounded-[3px]', STAGE_COLORS[stage].fill)} />
      {stage}
    </span>
  )
}

/** With a badge if the deal is late. */
export function CloseDate({ deal: { close_date, late_days } }: { deal: Deal }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-mono tracking-tight whitespace-nowrap">{formatDate(close_date)}</span>
      {late_days !== null && <LateBadge days={late_days} />}
    </span>
  )
}
