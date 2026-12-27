import { ArrowRight, Mail, NotebookText, Phone, type LucideIcon } from 'lucide-react'
import type { Activity, StageChange } from '@/api/types'

const ICONS: Record<Activity['type'], LucideIcon> = { note: NotebookText, call: Phone, email: Mail }

/** Shows whether an entry is a note, a call, an email or a stage change. */
export function EntryIcon({ entry }: { entry: Activity | StageChange }) {
  const Icon = entry.kind === 'activity' ? ICONS[entry.type] : ArrowRight
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-page">
      <Icon className="size-4" />
    </span>
  )
}
