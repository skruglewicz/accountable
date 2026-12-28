import { DealForm } from '@/components/records/deal-form'
import { Detail, Details } from '@/components/records/details'
import { RecordPage } from '@/components/records/record-page'
import { Timeline } from '@/components/records/timeline'
import { CloseDate, RecordLink, StageName } from '@/components/records/values'
import { formatMoney } from '@/lib/format'
import { isOpen, STAGE_COLORS } from '@/lib/stages'
import { cn } from '@/lib/utils'

export function DealPage() {
  return (
    <RecordPage kind="deals" Form={DealForm}>
      {(deal) => (
        <div className="grid grid-cols-[400px_1fr] items-start gap-5">
          <Details>
            <Detail name="Value">
              <span className="font-mono text-[22px] leading-snug font-semibold tracking-tight">
                {formatMoney(deal.value)}
              </span>
            </Detail>
            <Detail name="Stage">
              <StageName stage={deal.stage} />
            </Detail>
            <Detail name="Probability">
              <span className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={cn('h-1.5 flex-1 overflow-hidden rounded-full', STAGE_COLORS[deal.stage].tint)}
                >
                  <span
                    className={cn('block h-full', STAGE_COLORS[deal.stage].fill)}
                    style={{ width: `${deal.probability}%` }}
                  />
                </span>
                <span className="font-mono tracking-tight">{deal.probability}%</span>
              </span>
            </Detail>
            <Detail name={isOpen(deal.stage) ? 'Expected close date' : 'Closed on'}>
              <CloseDate deal={deal} />
            </Detail>
            <Detail name="Organization">
              {deal.organization_id && (
                <RecordLink to="organizations" id={deal.organization_id} name={deal.organization_name!} />
              )}
            </Detail>
            <Detail name="Main contact">
              {deal.contact_id && <RecordLink to="contacts" id={deal.contact_id} name={deal.contact_name!} />}
            </Detail>
          </Details>
          <Timeline kind="deals" id={deal.id} />
        </div>
      )}
    </RecordPage>
  )
}
