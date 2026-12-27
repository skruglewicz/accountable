import { z } from 'zod'
import type { Activity } from '@/api/types'

export const TYPES = ['note', 'call', 'email'] as const
export const TYPE_NAMES: Record<Activity['type'], string> = { note: 'Note', call: 'Call', email: 'Email' }

/**
 * Checks the fields and turns them into what the backend expects. The messages match the backend's. `start` is the moment
 * the form opened with. The field only shows minutes, so a time left alone is sent as that exact moment.
 */
export function activitySchema(start: string, now: Date) {
  return z.object({
    type: z.enum(TYPES),
    description: z.string().trim().min(1, 'Enter a description'),
    occurred_at: z.string().transform((typed, context) => {
      if (typed === localMinute(start)) return start
      const moment = new Date(typed)
      const refuse = (message: string) => {
        context.addIssue({ code: 'custom', message })
        return z.NEVER
      }
      if (Number.isNaN(moment.getTime())) return refuse('Enter when it happened')
      if (moment > now) return refuse("This can't be in the future. Use the follow-up date for what comes next")
      return moment.toISOString()
    }),
    follow_up_date: z.union([z.literal('').transform(() => null), z.iso.date('Choose a date')]),
  })
}

export type ActivityFields = z.input<ReturnType<typeof activitySchema>>
export type ActivityToSend = z.output<ReturnType<typeof activitySchema>>

/** A new activity, which happened just now unless told otherwise. */
export function blankActivity(now: string): ActivityFields {
  return { type: 'note', description: '', occurred_at: localMinute(now), follow_up_date: '' }
}

export function activityFields(activity: Activity): ActivityFields {
  return {
    type: activity.type,
    description: activity.description,
    occurred_at: localMinute(activity.occurred_at),
    follow_up_date: activity.follow_up_date ?? '',
  }
}

/** 2026-12-26T14:30 in local time, as a date and time field holds it. */
export function localMinute(moment: string) {
  const at = new Date(moment)
  const [month, day, hours, minutes] = [at.getMonth() + 1, at.getDate(), at.getHours(), at.getMinutes()].map((part) =>
    String(part).padStart(2, '0'),
  )
  return `${String(at.getFullYear()).padStart(4, '0')}-${month}-${day}T${hours}:${minutes}`
}

const MOST_LETTERS = 60

/** An activity has no name, so the start of its description stands in for one. */
export function brief(description: string) {
  const [first] = description.split('\n')
  const short = first.length > MOST_LETTERS ? first.slice(0, MOST_LETTERS) : first
  return short === description ? description : `${short.trim()}…`
}
