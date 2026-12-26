import { notifyManager, queryOptions, useMutation } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { applyMove, type Move } from '@/lib/board'
import type { DealToSend } from '@/lib/deal-form'
import { today } from '@/lib/format'
import { request } from './client'
import type { Contact, Deal, Organization } from './types'

export const allDeals = queryOptions({ queryKey: ['deals'], queryFn: () => request<Deal[]>('GET', '/deals') })
export const allContacts = queryOptions({ queryKey: ['contacts'], queryFn: () => request<Contact[]>('GET', '/contacts') })
export const allOrganizations = queryOptions({
  queryKey: ['organizations'],
  queryFn: () => request<Organization[]>('GET', '/organizations'),
})

export function useAddDeal() {
  return useMutation({
    mutationFn: (deal: DealToSend) => request<Deal>('POST', '/deals', deal),
    // Adding a deal can change contacts and organizations too, so everything is read again.
    onSuccess: (_deal, _sent, _result, { client }) => void client.invalidateQueries(),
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
