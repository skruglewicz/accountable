import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createClient } from './api/client'
import { matchBrowserBar } from './lib/mode'
import { routes } from './routes'

matchBrowserBar()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={createClient()}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </QueryClientProvider>
  </StrictMode>,
)
