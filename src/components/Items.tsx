import type { ReactNode } from 'react'
import type { HelpRequest, Profile, Visit } from '../lib/types'
import { firstVisitDate, RequestBadge, ServiceTitle, VisitBadge, WhenBox, firstName, fmtDateTime, fmtDuration, scheduleText } from './ui'

export function RequestItem({ r, senior, helper, children, showSenior }: {
  r: HelpRequest; senior?: Profile; helper?: Profile; children?: ReactNode; showSenior?: boolean
}) {
  return (
    <article className="item">
      <WhenBox iso={firstVisitDate(r) + 'T' + r.start_time} />
      <div className="grow">
        <div className="row" style={{ gap: 8, marginBottom: 4 }}>
          <h3 style={{ margin: 0 }}><ServiceTitle id={r.service} /></h3>
          <RequestBadge s={r.status} />
          {r.schedule === 'routine' && <span className="badge">Routine</span>}
        </div>
        <div>{scheduleText(r)} · {fmtDuration(r.duration_minutes)}</div>
        {showSenior && senior && <div className="small"><b>For {senior.full_name}</b>{senior.city ? `, ${senior.city}` : ''}</div>}
        {helper && <div className="small">Helper: <b>{helper.full_name}</b></div>}
        {r.details && <div className="small muted" style={{ marginTop: 4 }}>“{r.details}”</div>}
      </div>
      {children && <div className="actions">{children}</div>}
    </article>
  )
}

export function VisitItem({ v, other, label, service, children }: {
  v: Visit; other?: Profile; label: string; service?: string; children?: ReactNode
}) {
  return (
    <article className="item">
      <WhenBox iso={v.starts_at} />
      <div className="grow">
        <div className="row" style={{ gap: 8, marginBottom: 4 }}>
          <h3 style={{ margin: 0 }}>{service ? <ServiceTitle id={service} /> : 'Visit'}</h3>
          <VisitBadge s={v.status} />
        </div>
        <div>{fmtDateTime(v.starts_at)} · {fmtDuration(v.duration_minutes)}</div>
        <div className="small">{label} <b>{other?.full_name ?? firstName(other)}</b></div>
      </div>
      {children && <div className="actions">{children}</div>}
    </article>
  )
}
