import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, useWorld } from '../app/AppContext'
import { RequestItem, VisitItem } from '../components/Items'
import { RateDialog } from '../components/RateDialog'
import { firstName } from '../components/ui'
import type { Profile, Visit } from '../lib/types'

/** Home for a senior, and for family viewing a senior they care for. */
export function SeniorHome({ senior, asFamily }: { senior: Profile; asFamily?: boolean }) {
  const { api, act } = useApp()
  const w = useWorld()
  const [rating, setRating] = useState<Visit | null>(null)

  const data = useMemo(() => {
    if (!w) return null
    const reqs = w.requests.filter((r) => r.senior_id === senior.id)
    const visits = w.visits.filter((v) => v.senior_id === senior.id)
    const rated = new Set(w.ratings.map((r) => r.visit_id))
    const now = new Date().toISOString()
    return {
      open: reqs.filter((r) => r.status === 'open'),
      routines: reqs.filter((r) => r.status === 'matched'),
      upcoming: visits.filter((v) => v.status === 'scheduled' && v.starts_at >= now).slice(0, 5),
      toRate: visits.filter((v) => v.status === 'completed' && !rated.has(v.id)).slice(-3).reverse(),
      overdue: visits.filter((v) => v.status === 'scheduled' && v.starts_at < now),
      serviceOf: new Map(reqs.map((r) => [r.id, r.service])),
    }
  }, [w, senior.id])

  if (!w || !data) return <p>Loading…</p>
  const who = asFamily ? firstName(senior) : 'you'
  return (
    <div>
      {!asFamily && (
        <div className="page-head row between" style={{ alignItems: 'flex-end' }}>
          <div>
            <h1>Hello, {firstName(senior)}.</h1>
            <p>{data.upcoming[0] ? `Your next visit is with ${firstName(w.byId.get(data.upcoming[0].helper_id))}.` : 'What can we help with this week?'}</p>
          </div>
          <Link to="/ask" className="btn btn-primary btn-big">＋ Ask for help</Link>
        </div>
      )}

      {data.toRate.length > 0 && (
        <section className="panel stack" style={{ marginBottom: 32 }} aria-labelledby="rate-h">
          <h2 id="rate-h" style={{ margin: 0 }}>How did it go?</h2>
          <div className="list">
            {data.toRate.map((v) => (
              <VisitItem key={v.id} v={v} other={w.byId.get(v.helper_id)} label="With" service={data.serviceOf.get(v.request_id)}>
                <button className="btn-primary" onClick={() => setRating(v)}>Rate {firstName(w.byId.get(v.helper_id))}</button>
              </VisitItem>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="up-h">
        <div className="row between"><h2 id="up-h">Coming up</h2><Link to="/schedule">See full schedule</Link></div>
        {data.upcoming.length ? (
          <div className="list">
            {data.upcoming.map((v) => (
              <VisitItem key={v.id} v={v} other={w.byId.get(v.helper_id)} label="With" service={data.serviceOf.get(v.request_id)} />
            ))}
          </div>
        ) : <div className="empty">No visits booked for {who} yet.</div>}
        {data.overdue.length > 0 && (
          <div className="list" style={{ marginTop: 12 }}>
            {data.overdue.map((v) => (
              <VisitItem key={v.id} v={v} other={w.byId.get(v.helper_id)} label="Did this visit happen? With" service={data.serviceOf.get(v.request_id)}>
                <button className="btn-secondary" onClick={() => act(() => api.completeVisit(v.id), 'Marked as done')}>Yes, it happened</button>
              </VisitItem>
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="open-h">
        <h2 id="open-h">Waiting for a helper</h2>
        {data.open.length ? (
          <div className="list">
            {data.open.map((r) => (
              <RequestItem key={r.id} r={r}>
                <Link className="btn btn-secondary" to={`/helpers?service=${r.service}`}>See matches</Link>
                <button className="btn-danger" onClick={() => act(() => api.cancelRequest(r.id), 'Request cancelled')}>Cancel</button>
              </RequestItem>
            ))}
          </div>
        ) : <div className="empty">Nothing waiting. <Link to="/ask">Ask for help</Link> any time.</div>}
      </section>

      {data.routines.length > 0 && (
        <section className="section" aria-labelledby="rt-h">
          <h2 id="rt-h">Confirmed help</h2>
          <div className="list">
            {data.routines.map((r) => (
              <RequestItem key={r.id} r={r} helper={w.byId.get(r.helper_id!)}>
                <button className="btn-danger" onClick={() => { if (confirm('Cancel this and all its upcoming visits?')) act(() => api.cancelRequest(r.id), 'Cancelled') }}>Cancel</button>
              </RequestItem>
            ))}
          </div>
        </section>
      )}

      {rating && <RateDialog visit={rating} helper={w.byId.get(rating.helper_id)} onClose={() => setRating(null)} />}
    </div>
  )
}
