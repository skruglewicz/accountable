import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { allDeals, useMoves } from '@/api/queries'
import { Board } from '@/components/board/board'
import { useAddDealForm } from '@/components/layout'
import { Page } from '@/components/page'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { applyMove, openTotals } from '@/lib/board'
import { formatMoney, today } from '@/lib/format'

export function Pipeline() {
  const { data, isPending, refetch } = useQuery(allDeals)
  const { unsaved, move } = useMoves()
  const addDeal = useAddDealForm()
  const deals = useMemo(
    () => unsaved.reduce((found, made) => applyMove(found, made, today()), data ?? []),
    [data, unsaved],
  )

  if (!data) {
    return (
      <Page title="Pipeline">
        {isPending ? (
          <LoadingState label="Loading deals" />
        ) : (
          <ErrorState message="The deals couldn't be loaded." onRetry={() => void refetch()} />
        )}
      </Page>
    )
  }
  if (!deals.length) {
    return (
      <Page title="Pipeline">
        <EmptyState
          message="No deals yet."
          action={
            <Button onClick={() => addDeal('New')}>
              <Plus aria-hidden />
              Add deal
            </Button>
          }
        />
      </Page>
    )
  }
  const { count, value, expected } = openTotals(deals)
  return (
    <Page
      title="Pipeline"
      beside={
        <dl aria-label="Open deals" className="flex gap-[34px]">
          <Figure name="Open deals" value={String(count)} />
          <Figure name="Total value" value={formatMoney(value)} />
          <Figure name="Expected revenue" value={formatMoney(expected)} />
        </dl>
      }
    >
      <Board deals={deals} onMove={move} onAdd={addDeal} />
    </Page>
  )
}

function Figure({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt>{name}</dt>
      <dd className="font-mono text-[22px] leading-[1.45] font-bold tracking-tight">{value}</dd>
    </div>
  )
}
