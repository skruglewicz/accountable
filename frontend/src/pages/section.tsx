import { Page } from '@/components/page'
import { EmptyState } from '@/components/states'

/** Holds a section's address until the section is built. */
export function Section({ title }: { title: string }) {
  return (
    <Page title={title}>
      <EmptyState message="This section isn't built yet." />
    </Page>
  )
}
