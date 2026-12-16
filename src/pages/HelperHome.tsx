import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, useWorld } from '../app/AppContext'
import { RequestItem, VisitItem } from '../components/Items'
import { ScreeningSteps } from '../components/ScreeningSteps'
import { HelperRating, Stars, firstName } from '../components/ui'
import { scoreHelper } from '../lib/matching'
import type { ScreeningEvent } from '../lib/types'

export function HelperHome() {
  const { api, me, act, version } = useApp()
  const w = useWorld()
  const [events, setEvents] = useState<ScreeningEvent[]>([])
  useEffect(() => { api.screeningEvents(me!.id).then(setEvents) }, [api, me, version])
  const approved = me!.screening_stage === 'approved'

  const data = useMemo(() => {
    if (!w) return null
    const now = new Date().toISOString()
    const mine = w.visits.filter((v) => v.helper_id === me!.id)
    return {
      upcoming: mine.filter((v) => v.status === 'scheduled' && v.starts_at >= now).slice(0, 5),
      overdue: mine.filter((v) => v.status === 'scheduled' && v.starts_at < now),
      open: w.requests.filter((r) => r.status === 'open'),
      serviceOf: new Map(w.requests.map((r) => [r.id, r.service])),
      myRatings: w.ratings.filter((r) => r.helper_id === me!.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3),
    }
  }, [w, me])

  if (!w || !data) return <p>Loading…</p>

  if (!approved) {
    return (
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div>
          <div className="page-head">
            <h1>{me!.screening_stage === 'rejected' ? 'Your application' : `Thanks for applying, ${firstName(me!)}.`}</h1>
            <p>{me!.screening_stage === 'rejected'
              ? 'We weren’t able to approve your application. Email our team if you think this is a mistake.'
              : 'Every helper passes these checks before their first visit. We’ll email you as each one clears; most finish within a week.'}</p>
          </div>
          {me!.screening_stage !== 'rejected' && (
            <div className="card stack">
              <h2>While you wait</h2>
              <p style={{ margin: 0 }}>Seniors are matched with helpers who share their interests. A full profile gets you better matches.</p>
              <div className="row">
                <span className={'badge ' + (me!.interests.length >= 3 ? 'badge-green' : 'badge-warn')}>{me!.interests.length} interests</span>
                <span className={'badge ' + (me!.services.length ? 'badge-green' : 'badge-warn')}>{me!.services.length} services</span>
                <span className={'badge ' + (me!.bio ? 'badge-green' : 'badge-warn')}>{me!.bio ? 'Bio written' : 'No bio yet'}</span>
              </div>
              <Link to="/profile" className="btn btn-primary">Finish my profile</Link>
            </div>
          )}
        </div>
        <div className="card">
          <h2>Your screening</h2>
          <ScreeningSteps stage={me!.screening_stage} events={events} />
        </div>
      </div>
    )
  }

  const ranked = data.open
    .map((r) => ({ r, s: w.byId.get(r.senior_id) }))
    .map((x) => ({ ...x, m: x.s ? scoreHelper(x.s, me!, x.r.service, w.statsById.get(me!.id)) : null }))
    .sort((a, b) => (b.m?.score ?? 0) - (a.m?.score ?? 0))

  return (
    <div>
      <div className="page-head row between" style={{ alignItems: 'flex-end' }}>
        <div>
          <h1>Hi, {firstName(me!)}.</h1>
          <p><span className="badge badge-green">✓ Screened and approved</span> <HelperRating s={w.statsById.get(me!.id)} /></p>
        </div>
        <Link to="/requests" className="btn btn-primary btn-big">See open requests ({data.open.length})</Link>
      </div>

      <section aria-labelledby="h-up">
        <h2 id="h-up">Your next visits</h2>
        {data.overdue.map((v) => (
          <div key={v.id} style={{ marginBottom: 12 }}>
            <VisitItem v={v} other={w.byId.get(v.senior_id)} label="Did you finish this visit with" service={data.serviceOf.get(v.request_id)}>
              <button className="btn-primary" onClick={() => act(() => api.completeVisit(v.id), 'Marked as done. They’ll be asked to rate it.')}>Mark as done</button>
            </VisitItem>
          </div>
        ))}
        {data.upcoming.length ? (
          <div className="list">
            {data.upcoming.map((v) => (
              <VisitItem key={v.id} v={v} other={w.byId.get(v.senior_id)} label="With" service={data.serviceOf.get(v.request_id)}>
                {new Date(v.starts_at) <= new Date(Date.now() + 864e5) &&
                  <button className="btn-secondary" onClick={() => act(() => api.completeVisit(v.id), 'Marked as done')}>Mark as done</button>}
              </VisitItem>
            ))}
          </div>
        ) : <div className="empty">No visits booked. Accept an open request to get started.</div>}
      </section>

      <section className="section" aria-labelledby="h-best">
        <h2 id="h-best">Best matches for you</h2>
        {ranked.length ? (
          <div className="list">
            {ranked.slice(0, 3).map(({ r, s, m }) => (
              <RequestItem key={r.id} r={r} senior={s} showSenior>
                {r.preferred_helper_id === me!.id && <span className="badge badge-warn">Asked for you</span>}
                <span className="badge badge-green">{m?.score}% match{m?.shared.length ? ` · ${m.shared.slice(0, 2).join(', ')}` : ''}</span>
                <button className="btn-primary" onClick={() => act(() => api.acceptRequest(r.id), `Accepted. ${firstName(s)} will be told you’re coming.`)}>Accept</button>
              </RequestItem>
            ))}
          </div>
        ) : <div className="empty">No open requests right now.</div>}
      </section>

      {data.myRatings.length > 0 && (
        <section className="section" aria-labelledby="h-fb">
          <h2 id="h-fb">Recent feedback</h2>
          <div className="grid grid-3">
            {data.myRatings.map((r) => (
              <div key={r.id} className="card">
                <Stars value={r.stars} />
                <div className="chips" style={{ marginTop: 10 }}>{r.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>
                {r.comment && <p className="small" style={{ marginTop: 10 }}>“{r.comment}”</p>}
                <div className="small muted" style={{ marginTop: 8 }}>{new Date(r.created_at).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
