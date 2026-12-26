import type { RouteObject } from 'react-router'
import { Layout } from './components/layout'
import { Broken } from './pages/broken'
import { NotFound } from './pages/not-found'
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
          { path: '/organizations', element: <Section title="Organizations" /> },
          { path: '/contacts', element: <Section title="Contacts" /> },
          { path: '/deals', element: <Section title="Deals" /> },
          { path: '/pipeline', Component: Pipeline },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
]
