import { useMemo, useState } from 'react'
import { useApp, useWorld } from '../app/AppContext'
import { VisitItem } from '../components/Items'
import { RateDialog } from '../components/RateDialog'
import { Stars, firstName } from '../components/ui'
import type { Visit } from '../lib/types'

export function Schedule() {
  const { api, me, act } = useApp()
  const w = useWorld()
  const [tab, setTab] = useState<'up' | 'past'>('up')
  const [rating, setRating] = useState<Visit | null>(null)
  const isHelper = me!.role === 'helper'
  const canRate = me!.role === 'senior' || me!.role === 'family'

  const data = useMemo(() => {
    if (!w) return null
    const now = new Date().toISOString()
    const ratingOf = new Map(w.ratings.map((r) => [r.visit_id, r]))
    const serviceOf = new Map(w.requests.map((r) => [r.id, r.service]))
    const up = w.visits.filter((v) => v.status === 'scheduled')
    const past = w.visits.filter((v) => v.status !== 'scheduled').reverse()
    // group upcoming by week
    const weeks = new Map<string, Visit[]>()
    for (const v of up) {
      const d = new Date(v.starts_at); d.setDate(d.getDate() - d.getDay()); d.setHours(0, 0, 0, 0)
      const k = d.toISOString(); weeks.set(k, [...(weeks.get(k) ?? []), v])
    }
    return { now, up, past, weeks: [...weeks.entries()], ratingOf, serviceOf }
  }, [w])

  if (!w || !data) return <p>Loading…</p>
  const other = (v: Visit) => w.byId.get(isHelper ? v.senior_id : v.helper_id)
  const label = (v: Visit) => {
    if (isHelper) return 'With'
    if (me!.role === 'senior') return 'With'
    return `${firstName(w.byId.get(v.senior_id))} with`
  }

  return (
    <div>
      <div className="page-head">
        <h1>{me!.role === 'org_admin' ? 'Visits for your members' : 'Schedule'}</h1>
        <p>{data.up.length} visits coming up.</p>
      </div>
      <div className="tabs" role="tablist" style={{ maxWidth: 520 }}>
        <button role="tab" aria-selected={tab === 'up'} onClick={() => setTab('up')}>Coming up ({data.up.length})</button>
        <button role="tab" aria-selected={tab === 'past'} onClick={() => setTab('past')}>Past ({data.past.length})</button>
      </div>

      {tab === 'up' && (data.weeks.length ? data.weeks.map(([week, vs]) => (
        <section key={week} style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: '1.2rem' }}>Week of {new Date(week).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</h2>
          <div className="list">
            {vs.map((v) => (
              <VisitItem key={v.id} v={v} other={other(v)} label={label(v)} service={data.serviceOf.get(v.request_id)}>
                {(isHelper || canRate) && v.starts_at < new Date(Date.now() + 864e5).toISOString() &&
                  <button className="btn-secondary" onClick={() => act(() => api.completeVisit(v.id), 'Marked as done')}>Mark as done</button>}
              </VisitItem>
            ))}
          </div>
        </section>
      )) : <div className="empty">Nothing booked yet.</div>)}

      {tab === 'past' && (data.past.length ? (
        <div className="list">
          {data.past.map((v) => {
            const r = data.ratingOf.get(v.id)
            return (
              <VisitItem key={v.id} v={v} other={other(v)} label={label(v)} service={data.serviceOf.get(v.request_id)}>
                {r ? <Stars value={r.stars} /> : v.status === 'completed' && canRate
                  ? <button className="btn-primary" onClick={() => setRating(v)}>Rate this visit</button>
                  : v.status === 'completed' && <span className="muted small">Not rated yet</span>}
              </VisitItem>
            )
          })}
        </div>
      ) : <div className="empty">No past visits yet.</div>)}

      {rating && <RateDialog visit={rating} helper={w.byId.get(rating.helper_id)} onClose={() => setRating(null)} />}
    </div>
  )
}
