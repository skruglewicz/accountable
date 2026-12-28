import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, expect, test, vi } from 'vitest'
import { fakeBackend } from '@/test-app'
import { createClient } from './client'
import { allDeals, useMoves } from './queries'
import type { Deal } from './types'

const deal = (id: number, stage: Deal['stage'], position: number) =>
  ({ id, name: `Deal ${id}`, stage, position, value: 1000, probability: 10, close_date: '2027-01-31' }) as Deal

const DEALS = [deal(1, 'New', 0), deal(2, 'New', 1), deal(3, 'Lost', 0)]

function board() {
  const client = createClient()
  client.setQueryData(allDeals.queryKey, DEALS)
  const { result } = renderHook(useMoves, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  })
  const stageOf = (id: number) => client.getQueryData(allDeals.queryKey)!.find((each) => each.id === id)!.stage
  return { result, stageOf }
}

afterEach(() => vi.restoreAllMocks())

test('a move shows as unsaved until it is saved, then the saved deal takes its place', async () => {
  const { sent } = fakeBackend({ 'POST /deals/1/move': { body: deal(1, 'Qualified', 0) } })
  const { result, stageOf } = board()
  const move = { dealId: 1, stage: 'Qualified', beforeId: null } as const
  act(() => result.current.move(move))
  expect(result.current.unsaved).toEqual([move])
  await waitFor(() => expect(result.current.unsaved).toEqual([]))
  expect(stageOf(1)).toBe('Qualified')
  expect(sent).toEqual([{ request: 'POST /deals/1/move', body: { stage: 'Qualified', before_deal_id: null } }])
})

test('a move that fails goes back, says why, and leaves the next one alone', async () => {
  const says = vi.spyOn(toast, 'error')
  fakeBackend({
    'POST /deals/1/move': { status: 422, body: { detail: 'Some fields need changing', fields: {} } },
    'POST /deals/2/move': { body: deal(2, 'Proposal', 0) },
  })
  const { result, stageOf } = board()
  act(() => {
    result.current.move({ dealId: 1, stage: 'Won', beforeId: null })
    result.current.move({ dealId: 2, stage: 'Proposal', beforeId: null })
  })
  await waitFor(() => expect(result.current.unsaved).toEqual([]))
  expect([stageOf(1), stageOf(2)]).toEqual(['New', 'Proposal'])
  expect(says).toHaveBeenCalledExactlyOnceWith('The card went back. Some fields need changing')
})

test('reopening a deal sends its new close date', async () => {
  const { sent } = fakeBackend({ 'POST /deals/3/move': { body: deal(3, 'New', 0) } })
  const { result } = board()
  act(() => result.current.move({ dealId: 3, stage: 'New', beforeId: 1, closeDate: '2027-02-28' }))
  await waitFor(() => expect(result.current.unsaved).toEqual([]))
  expect(sent[0].body).toEqual({ stage: 'New', before_deal_id: 1, close_date: '2027-02-28' })
})
