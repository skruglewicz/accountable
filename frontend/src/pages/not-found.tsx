import { Link } from 'react-router'
import { Page } from '@/components/page'
import { EmptyState } from '@/components/states'
import { Button } from '@/components/ui/button'

export function NotFound() {
  return (
    <Page title="Page not found">
      <EmptyState
        message="There's nothing at this address."
        action={
          <Button asChild variant="primary">
            <Link to="/">Go to the dashboard</Link>
          </Button>
        }
      />
    </Page>
  )
}
