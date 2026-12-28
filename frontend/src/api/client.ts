import { focusManager, QueryClient } from '@tanstack/react-query'

/** A request that didn't work, with a plain message, and one for each field if the input was the problem. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
  }
}

const UNREACHABLE = "Accountable couldn't be reached. Check that it's still running."

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let reply: Response
  try {
    reply = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(UNREACHABLE, 0)
  }
  if (reply.status === 204) return undefined as T
  // Only the backend's own replies are JSON. Without it, the frontend's server answers with an empty error.
  const found = await reply.json().catch(() => null)
  if (reply.ok && found !== null) return found
  throw new ApiError(
    found?.detail ?? (reply.status < 500 || found ? 'Something went wrong.' : UNREACHABLE),
    reply.status,
    found?.fields,
  )
}

// By itself, the library only notices a tab being hidden and shown. Coming back from another window counts too.
focusManager.setEventListener((onFocus) => {
  const refocused = () => onFocus()
  window.addEventListener('visibilitychange', refocused)
  window.addEventListener('focus', refocused)
  return () => {
    window.removeEventListener('visibilitychange', refocused)
    window.removeEventListener('focus', refocused)
  }
})

export function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Everything is on this computer, so being offline makes no difference.
        networkMode: 'always',
        // Covers the moment when the page is ready before the backend. A clear "no" isn't asked again.
        retry: (failures, error) =>
          failures < 3 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        retryDelay: (failures) => 400 * 2 ** failures,
      },
      mutations: { networkMode: 'always' },
    },
  })
}
