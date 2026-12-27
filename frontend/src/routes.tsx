import type { RouteObject } from 'react-router'
import { Layout } from './components/layout'
import { Broken } from './pages/broken'
import { Contacts } from './pages/contacts'
import { Deals } from './pages/deals'
import { NotFound } from './pages/not-found'
import { Organizations } from './pages/organizations'
import { Pipeline } from './pages/pipeline'
import { Section } from './pages/section'

export const routes: RouteObject[] = [
  {
    Component: Layout,
    children: [
      {
        ErrorBoundary: Broken,
        children: [
          { path: '/', element: <Section title="Dashboard" /> },
          { path: '/organizations', Component: Organizations },
          { path: '/contacts', Component: Contacts },
          { path: '/deals', Component: Deals },
          { path: '/pipeline', Component: Pipeline },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
]
