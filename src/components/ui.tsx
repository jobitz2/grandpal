import type { HelperStats, HelpRequest, Profile, RequestStatus, VisitStatus } from '../lib/types'
import { DAYS_LONG, serviceIcon, serviceLabel } from '../lib/catalog'
import { visitDates } from '../lib/api'

const TINTS = ['#d9e5dc', '#f2dcc6', '#dfe1ea', '#ead9d4', '#e3e2c8', '#d5e3e4']
export function Avatar({ p, size }: { p: Pick<Profile, 'full_name' | 'id'> | undefined; size?: 'lg' }) {
  const name = p?.full_name || '?'
  const initials = name.split(' ').map((s) => s[0]).slice(0, 2).join('')
  const n = [...(p?.id ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0)
  return <span className={'avatar' + (size === 'lg' ? ' avatar-lg' : '')} style={{ background: TINTS[n % TINTS.length] }} aria-hidden="true">{initials}</span>
}

export function Stars({ value, count }: { value: number | null; count?: number }) {
  if (value == null) return <span className="muted small">New helper, no ratings yet</span>
  const full = Math.round(value)
  return (
    <span className="small" aria-label={`${value.toFixed(1)} out of 5 stars${count != null ? `, ${count} ratings` : ''}`}>
      <span className="stars" aria-hidden="true">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>{' '}
      <b>{value.toFixed(1)}</b>{count != null && <span className="muted"> ({count})</span>}
    </span>
  )
}

export function HelperRating({ s }: { s?: HelperStats }) {
  return <Stars value={s?.avg_stars ?? null} count={s?.rating_count} />
}

const REQ: Record<RequestStatus, [string, string]> = {
  open: ['Looking for a helper', 'badge-warn'],
  matched: ['Helper confirmed', 'badge-green'],
  completed: ['Finished', ''],
  cancelled: ['Cancelled', 'badge-danger'],
}
export const RequestBadge = ({ s }: { s: RequestStatus }) => <span className={'badge ' + REQ[s][1]}>{REQ[s][0]}</span>

const VIS: Record<VisitStatus, [string, string]> = {
  scheduled: ['Coming up', 'badge-green'],
  completed: ['Done', ''],
  missed: ['Missed', 'badge-danger'],
  cancelled: ['Cancelled', 'badge-danger'],
}
export const VisitBadge = ({ s }: { s: VisitStatus }) => <span className={'badge ' + VIS[s][1]}>{VIS[s][0]}</span>

export function WhenBox({ iso }: { iso: string }) {
  const d = new Date(iso)
  return (
    <div className="when" aria-hidden="true">
      <span>{d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
      <b>{d.getDate()}</b>
      <span>{d.toLocaleDateString(undefined, { month: 'short' })}</span>
    </div>
  )
}

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtTime = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(); d.setHours(h, m)
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
export const fmtDate = (ymd: string) =>
  new Date(ymd + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
export const fmtDuration = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`)

export function scheduleText(r: HelpRequest) {
  if (r.schedule === 'once') return `${fmtDate(r.starts_on)} at ${fmtTime(r.start_time)}`
  const days = [...r.days_of_week].sort().map((d) => DAYS_LONG[d])
  const list = days.length > 1 ? days.slice(0, -1).join(', ') + ' and ' + days.at(-1) : days[0]
  const first = firstVisitDate(r)
  return `Every ${list} at ${fmtTime(r.start_time)}${first ? `, starting ${fmtDate(first)}` : ''}`
}

export const ServiceTitle = ({ id }: { id: string }) => (
  <><span aria-hidden="true">{serviceIcon(id)}</span> {serviceLabel(id)}</>
)

export const firstName = (p?: Profile) => p?.full_name.split(' ')[0] ?? 'Someone'

/** The first day a visit actually happens (a weekly request may be posted on another weekday). */
export const firstVisitDate = (r: HelpRequest) => visitDates(r)[0] ?? r.starts_on
