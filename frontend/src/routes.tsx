import type { RouteObject } from 'react-router'
import { Layout } from './components/layout'
import { Broken } from './pages/broken'
import { ContactPage } from './pages/contact'
import { Contacts } from './pages/contacts'
import { DealPage } from './pages/deal'
import { Deals } from './pages/deals'
import { NotFound } from './pages/not-found'
import { OrganizationPage } from './pages/organization'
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
          { path: '/organizations/:id', Component: OrganizationPage },
          { path: '/contacts', Component: Contacts },
          { path: '/contacts/:id', Component: ContactPage },
          { path: '/deals', Component: Deals },
          { path: '/deals/:id', Component: DealPage },
          { path: '/pipeline', Component: Pipeline },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
]
