import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Not in jsdom. The router uses it to put the page back where it was.
if (typeof window !== 'undefined') window.scrollTo = () => {}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
