import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { allContacts, allDeals } from '@/api/queries'
import type { Contact, Deal } from '@/api/types'
import { Panel } from '@/components/panel'
import { Loaded } from '@/components/states'
import { formatMoney } from '@/lib/format'
import { byName, openFirst } from '@/lib/linked'
import { CloseDate, RecordLink, StageName, StatusBadge } from './values'

/** The contacts linked to a record. */
export function LinkedContacts({ which }: { which: (contact: Contact) => boolean }) {
  const contacts = useQuery(allContacts)
  return (
    <Panel title="Contacts">
      <Loaded query={contacts} what="contacts">
        {(all) => (
          <Rows none="No contacts yet.">
            {byName(all.filter(which)).map((contact) => (
              <Row
                key={contact.id}
                name={<RecordLink to="contacts" {...contact} />}
                beside={<StatusBadge status={contact.status} />}
                below={contact.job_title}
              />
            ))}
          </Rows>
        )}
      </Loaded>
    </Panel>
  )
}

/** The deals linked to a record. */
export function LinkedDeals({ which }: { which: (deal: Deal) => boolean }) {
  const deals = useQuery(allDeals)
  return (
    <Panel title="Deals">
      <Loaded query={deals} what="deals">
        {(all) => (
          <Rows none="No deals yet.">
            {openFirst(all.filter(which)).map((deal) => (
              <Row
                key={deal.id}
                name={<RecordLink to="deals" {...deal} />}
                beside={<span className="font-mono font-medium tracking-tight">{formatMoney(deal.value)}</span>}
                below={
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <StageName stage={deal.stage} />
                    <CloseDate deal={deal} />
                  </span>
                }
              />
            ))}
          </Rows>
        )}
      </Loaded>
    </Panel>
  )
}

function Rows({ none, children }: { none: string; children: ReactNode[] }) {
  return children.length ? <ul className="flex flex-col gap-4">{children}</ul> : <p className="text-slate">{none}</p>
}

function Row({ name, beside, below }: { name: ReactNode; beside: ReactNode; below: ReactNode }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-semibold wrap-anywhere">{name}</span>
        {beside}
      </div>
      {below && <div className="mt-1 text-[13px] text-slate">{below}</div>}
    </li>
  )
}
