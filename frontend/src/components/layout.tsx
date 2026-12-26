import { NavLink, Outlet } from 'react-router'
import { Toaster } from './ui/toaster'

const sections = [
  { to: '/', name: 'Dashboard' },
  { to: '/organizations', name: 'Organizations' },
  { to: '/contacts', name: 'Contacts' },
  { to: '/deals', name: 'Deals' },
  { to: '/pipeline', name: 'Pipeline' },
]

export function Layout() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-9 focus:z-10 focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="flex items-center gap-8 px-9 pt-5">
        <span className="text-[21px] font-bold tracking-tight">Accountable</span>
        <nav aria-label="Main" className="flex gap-1">
          {sections.map(({ to, name }) => (
            <NavLink
              key={to}
              to={to}
              className="rounded-full px-4 py-2.5 font-medium transition-colors hover:bg-white aria-[current]:bg-midnight aria-[current]:text-white"
            >
              {name}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="px-9 pt-7 pb-9 outline-none">
        <Outlet />
      </main>
      <Toaster />
    </>
  )
}
