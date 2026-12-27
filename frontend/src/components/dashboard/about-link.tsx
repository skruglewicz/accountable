import type { Activity, StageChange } from '@/api/types'
import { RecordLink } from '@/components/records/values'

/** Opens the contact or deal that an entry is about. */
export function AboutLink({ entry }: { entry: Activity | StageChange }) {
  if (entry.deal_id !== null) return <RecordLink to="deals" id={entry.deal_id} name={entry.deal_name!} quiet />
  if (entry.kind === 'stage_change') return null
  return <RecordLink to="contacts" id={entry.contact_id!} name={entry.contact_name!} quiet />
}
