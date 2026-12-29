import { Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation, useOutletContext } from 'react-router'
import type { Stage } from '@/lib/stages'
import { ModeSwitch } from './mode-switch'
import { DealForm } from './records/deal-form'
import { Button } from './ui/button'
import { Toaster } from './ui/toaster'

const sections = [
  { to: '/', name: 'Dashboard' },
  { to: '/organizations', name: 'Organizations' },
  { to: '/contacts', name: 'Contacts' },
  { to: '/deals', name: 'Deals' },
  { to: '/pipeline', name: 'Pipeline' },
]

type LayoutContext = { addDeal: (stage: Stage) => void }

/** Opens the "Add deal" form from any page, at a stage. */
export function useAddDealForm() {
  return useOutletContext<LayoutContext>().addDeal
}

export function Layout() {
  const { key: page } = useLocation()
  // Only for the page it was opened on, so Back closes it.
  const [adding, setAdding] = useState<{ stage: Stage; page: string } | null>(null)
  if (adding && adding.page !== page) setAdding(null)
  const addDeal = useCallback((stage: Stage) => setAdding({ stage, page }), [page])
  return (
    // A page marked data-fill, such as the board, takes the window's height and scrolls inside itself.
    <div className="flex min-h-dvh flex-col has-data-fill:h-[max(100dvh,560px)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-9 focus:z-10 focus:rounded-full focus:bg-panel focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="flex items-center gap-[34px] px-9 pt-5">
        <span translate="no" className="text-[21px] font-bold tracking-tight">
          Accountable
        </span>
        <nav aria-label="Main" className="flex gap-1">
          {sections.map(({ to, name }) => (
            <NavLink
              key={to}
              to={to}
              className="rounded-full px-[15px] py-[9px] font-medium transition-colors hover:bg-panel aria-[current]:bg-selected aria-[current]:text-on-selected"
            >
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <ModeSwitch />
          <Button variant="primary" onClick={() => addDeal('New')}>
            <Plus aria-hidden />
            Add deal
          </Button>
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col px-9 pt-[26px] pb-9 outline-none has-data-fill:pb-0"
      >
        <Outlet context={{ addDeal } satisfies LayoutContext} />
      </main>
      {adding && <DealForm stage={adding.stage} onClose={() => setAdding(null)} />}
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}
