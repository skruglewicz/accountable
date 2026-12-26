import { render, screen } from '@testing-library/react'
import { act } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { toast } from 'sonner'
import { expect, test, vi } from 'vitest'
import { routes } from './routes'

function open(address: string) {
  return render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [address] })} />)
}

test.each([
  ['/', 'Dashboard'],
  ['/organizations', 'Organizations'],
  ['/contacts', 'Contacts'],
  ['/deals', 'Deals'],
  ['/pipeline', 'Pipeline'],
])('%s opens %s and marks it in the menu', (address, name) => {
  open(address)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(name)
  expect(document.title).toBe(`${name} · Accountable`)
  const current = screen.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page')
  expect(current.map((link) => link.textContent)).toEqual([name])
})

test('an address that leads nowhere says so, and offers a way back', () => {
  open('/nowhere')
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Page not found')
  expect(screen.getByRole('link', { name: 'Go to the dashboard' }).getAttribute('href')).toBe('/')
})

test('a page that breaks shows a plain message, and keeps the menu', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const [layout] = routes
  const Broken = () => {
    throw new Error('boom')
  }
  const router = createMemoryRouter(
    [{ ...layout, children: [{ ...layout.children![0], children: [{ path: '/broken', Component: Broken }] }] }] as typeof routes,
    { initialEntries: ['/broken'] },
  )
  render(<RouterProvider router={router} />)
  expect(screen.getByRole('alert').textContent).toContain("This page couldn't be shown.")
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
})

test('messages appear on any page', async () => {
  open('/deals')
  act(() => void toast.success('Deal saved'))
  expect(await screen.findByText('Deal saved')).toBeTruthy()
})
