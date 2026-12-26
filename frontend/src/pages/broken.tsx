import { Page } from '@/components/page'
import { ErrorState } from '@/components/states'

/** Shown in place of a page that fails to draw. The menu stays, so there's a way out. */
export function Broken() {
  return (
    <Page title="Something went wrong">
      <ErrorState message="This page couldn't be shown." onRetry={() => window.location.reload()} />
    </Page>
  )
}
