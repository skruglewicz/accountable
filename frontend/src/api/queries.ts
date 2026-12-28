import { notifyManager, queryOptions, useMutation } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { applyMove, type Move } from '@/lib/board'
import { byDueDate } from '@/lib/dashboard'
import { today } from '@/lib/format'
import type { AnyKind, Kind } from '@/lib/kinds'
import { request } from './client'
import type { Activity, Contact, DashboardData, Deal, Links, Organization, Records, StageChange } from './types'

export const allDeals = queryOptions({ queryKey: ['deals'], queryFn: () => request<Deal[]>('GET', '/deals') })
export const allContacts = queryOptions({
  queryKey: ['contacts'],
  queryFn: () => request<Contact[]>('GET', '/contacts'),
})
export const allOrganizations = queryOptions({
  queryKey: ['organizations'],
  queryFn: () => request<Organization[]>('GET', '/organizations'),
})

export const dashboard = queryOptions({
  queryKey: ['dashboard'],
  queryFn: () => request<DashboardData>('GET', '/dashboard'),
})

export const oneRecord = <K extends Kind>(kind: K, id: number) =>
  queryOptions({ queryKey: ['record', kind, id], queryFn: () => request<Records[K]>('GET', `/${kind}/${id}`) })

/** Newest first. A contact's also has everything on the deals where they're the main contact. */
export const timelineOf = (kind: 'contacts' | 'deals', id: number) =>
  queryOptions({
    queryKey: ['timeline', kind, id],
    queryFn: () => request<(Activity | StageChange)[]>('GET', `/${kind}/${id}/timeline`),
  })

/** Read again each time it's needed, so the counts in a delete message are never old ones. */
export const linksTo = <K extends Kind>(kind: K, id: number) =>
  queryOptions({
    queryKey: ['links', kind, id],
    queryFn: () => request<Links[K]>('GET', `/${kind}/${id}/links`),
    gcTime: 0,
  })

/** Adds a record, or changes one if there's an id. That can change other kinds too, so everything is read again. */
export function useSave<Sent>(kind: AnyKind) {
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Sent }) =>
      id === undefined ? request('POST', `/${kind}`, values) : request('PATCH', `/${kind}/${id}`, values),
    onSuccess: (_saved, _sent, _result, { client }) => void client.invalidateQueries(),
  })
}

/** Marks a follow-up done or not done, from the dashboard's lists. */
export function useMarkDone() {
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      request<Activity>('PATCH', `/activities/${id}`, { done }),
    onSuccess: async (saved, { done }, _result, { client }) => {
      // It changes lists at once. A dashboard asked for before the save would put it back for a moment.
      await client.cancelQueries({ queryKey: dashboard.queryKey })
      client.setQueryData(dashboard.queryKey, (data) => {
        if (!data) return data
        const without = (list: Activity[]) => list.filter(({ id }) => id !== saved.id)
        const [waiting, finished] = [without(data.follow_ups), without(data.recently_done)]
        return done
          ? { ...data, follow_ups: waiting, recently_done: [saved, ...finished] }
          : { ...data, follow_ups: [...waiting, saved].sort(byDueDate), recently_done: finished }
      })
      void client.invalidateQueries()
    },
    onError: (error) => toast.error(`The follow-up wasn't changed. ${error.message}`),
  })
}

export function useDelete(kind: AnyKind) {
  return useMutation({
    mutationFn: (id: number) => request<void>('DELETE', `/${kind}/${id}`),
    onSuccess: async (_nothing, id, _result, { client }) => {
      // Its row goes at once. A list asked for before the deletion would bring it back for a moment.
      await client.cancelQueries({ queryKey: [kind] })
      client.setQueryData<{ id: number }[]>([kind], (records) => records?.filter((record) => record.id !== id))
      // What's about the record itself may still be on screen, and can't be read again.
      void client.invalidateQueries({ predicate: ({ queryKey }) => !(queryKey[1] === kind && queryKey[2] === id) })
    },
  })
}

const MOVING = ['move deal']

/**
 * Saves cards' moves. `unsaved` has each one from the moment it lands until it's saved, for the board to draw on top of
 * the saved deals. So a failed move goes back by itself, without undoing others made since.
 */
export function useMoves() {
  const [unsaved, setUnsaved] = useState<Move[]>([])
  const { mutateAsync } = useMutation({
    mutationKey: MOVING,
    // One at a time, in the order they were made.
    scope: { id: 'board' },
    mutationFn: ({ dealId, stage, beforeId, closeDate }: Move) =>
      request<Deal>('POST', `/deals/${dealId}/move`, {
        stage,
        before_deal_id: beforeId,
        ...(closeDate && { close_date: closeDate }),
      }),
    onSuccess: async (saved, move, _result, { client }) => {
      // A list asked for before the save would put the card back for a moment.
      await client.cancelQueries({ queryKey: allDeals.queryKey })
      client.setQueryData(
        allDeals.queryKey,
        (deals) => deals && applyMove(deals, move, today()).map((deal) => (deal.id === saved.id ? saved : deal)),
      )
    },
    onError: (error) => toast.error(`The card went back. ${error.message}`),
    onSettled: (_saved, _error, _move, _result, { client }) => {
      if (client.isMutating({ mutationKey: MOVING }) === 1) void client.invalidateQueries()
    },
  })
  const move = useCallback(
    (made: Move) => {
      setUnsaved((moves) => [...moves, made])
      // In the queue behind the saved deals, so they're drawn first and the card doesn't jump back between the two.
      const forget = () => notifyManager.schedule(() => setUnsaved((moves) => moves.filter((each) => each !== made)))
      mutateAsync(made).then(forget, forget)
    },
    [mutateAsync],
  )
  return { unsaved, move }
}
