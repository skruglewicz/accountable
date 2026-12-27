import { notifyManager, queryOptions, useMutation } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { applyMove, type Move } from '@/lib/board'
import { today } from '@/lib/format'
import type { Kind } from '@/lib/kinds'
import { request } from './client'
import type { Contact, Deal, Links, Organization } from './types'

export const allDeals = queryOptions({ queryKey: ['deals'], queryFn: () => request<Deal[]>('GET', '/deals') })
export const allContacts = queryOptions({ queryKey: ['contacts'], queryFn: () => request<Contact[]>('GET', '/contacts') })
export const allOrganizations = queryOptions({
  queryKey: ['organizations'],
  queryFn: () => request<Organization[]>('GET', '/organizations'),
})

/** Read again each time it's needed, so the counts in a delete message are never old ones. */
export const linksTo = <K extends Kind>(kind: K, id: number) =>
  queryOptions({ queryKey: ['links', kind, id], queryFn: () => request<Links[K]>('GET', `/${kind}/${id}/links`), gcTime: 0 })

/** Adds a record, or changes one if there's an id. That can change other kinds too, so everything is read again. */
export function useSave<Sent>(kind: Kind) {
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Sent }) =>
      id === undefined ? request('POST', `/${kind}`, values) : request('PATCH', `/${kind}/${id}`, values),
    onSuccess: (_saved, _sent, _result, { client }) => void client.invalidateQueries(),
  })
}

export function useDelete(kind: Kind) {
  return useMutation({
    mutationFn: (id: number) => request<void>('DELETE', `/${kind}/${id}`),
    onSuccess: async (_nothing, id, _result, { client }) => {
      // Its row goes at once. A list asked for before the deletion would bring it back for a moment.
      await client.cancelQueries({ queryKey: [kind] })
      client.setQueryData<{ id: number }[]>([kind], (records) => records?.filter((record) => record.id !== id))
      // Its own links are still on screen in the question, and can't be read again.
      void client.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'links' })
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
      client.setQueryData(allDeals.queryKey, (deals) =>
        deals && applyMove(deals, move, today()).map((deal) => (deal.id === saved.id ? saved : deal)),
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
