import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { vi } from 'vitest'
import { createClient } from './api/client'
import { EMPTY_DASHBOARD } from './lib/empty-dashboard'
import { routes } from './routes'

type Reply = { status?: number; body: unknown } | (() => Promise<never>)

/** Stands in for the backend. `replies` is by request, such as "GET /deals"; anything else gets an empty list. */
export function fakeBackend(replies: Record<string, Reply> = {}) {
  const sent: { request: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (address: string, { method = 'GET', body }: RequestInit = {}) => {
    const request = `${method} ${address.replace('/api', '')}`
    sent.push({ request, body: body ? JSON.parse(body as string) : undefined })
    const reply = replies[request] ?? { body: request === 'GET /dashboard' ? EMPTY_DASHBOARD : [] }
    if (typeof reply === 'function') return reply()
    return new Response(reply.status === 204 ? null : JSON.stringify(reply.body), { status: reply.status ?? 200 })
  })
  return { sent, replies }
}

export function open(address: string, router = createMemoryRouter(routes, { initialEntries: [address] })) {
  const client = createClient()
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retryDelay: 0 } })
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

/** What each cell in the table says, row by row, without the headings. */
export function tableRows() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent))
}
