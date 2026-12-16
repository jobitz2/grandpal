import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, useWorld } from '../app/AppContext'
import { ScreeningSteps } from '../components/ScreeningSteps'
import { Avatar, HelperRating, Stars, firstName } from '../components/ui'
import { SCREENING_STEPS, nextStage, serviceLabel } from '../lib/catalog'
import type { Profile, ScreeningEvent } from '../lib/types'

export function AdminHome() {
  const w = useWorld()
  if (!w) return <p>Loading…</p>
  const helpers = w.profiles.filter((p) => p.role === 'helper')
  const inScreening = helpers.filter((h) => h.screening_stage !== 'approved' && h.screening_stage !== 'rejected')
  const flagged = w.ratings.filter((r) => r.flagged)
  const open = w.requests.filter((r) => r.status === 'open')
  return (
    <div>
      <div className="page-head"><h1>Overview</h1><p>What needs a screener’s attention today.</p></div>
      <div className="grid grid-3">
        <Link to="/screening" className="card stat"><b>{inScreening.length}</b>helpers waiting on screening</Link>
        <Link to="/feedback" className="card stat"><b>{flagged.length}</b>low ratings to follow up</Link>
        <div className="card stat"><b>{open.length}</b>requests still need a helper</div>
        <div className="card stat"><b>{helpers.filter((h) => h.screening_stage === 'approved').length}</b>approved helpers</div>
        <div className="card stat"><b>{w.profiles.filter((p) => p.role === 'senior').length}</b>seniors</div>
        <div className="card stat"><b>{w.visits.filter((v) => v.status === 'completed').length}</b>visits completed</div>
      </div>
      {open.length > 0 && (
        <section className="section">
          <h2>Requests with no helper yet</h2>
          <div className="table-wrap"><table>
            <thead><tr><th>Senior</th><th>Help</th><th>Starts</th><th>Type</th></tr></thead>
            <tbody>{open.map((r) => (
              <tr key={r.id}><td>{w.byId.get(r.senior_id)?.full_name}</td><td>{serviceLabel(r.service)}</td><td>{r.starts_on}</td><td>{r.schedule === 'routine' ? 'Weekly' : 'Once'}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </div>
  )
}

export function Screening() {
  const { api, act, version } = useApp()
  const w = useWorld()
  const [sel, setSel] = useState<string | null>(null)
  const [events, setEvents] = useState<ScreeningEvent[]>([])
  const [note, setNote] = useState('')
  useEffect(() => { api.screeningEvents().then(setEvents) }, [api, version])

  const helpers = useMemo(() => {
    const order = [...SCREENING_STEPS.map((s) => s.stage), 'rejected']
    return (w?.profiles.filter((p) => p.role === 'helper') ?? [])
      .sort((a, b) => order.indexOf(a.screening_stage!) - order.indexOf(b.screening_stage!))
  }, [w])
  if (!w) return <p>Loading…</p>
  const h = helpers.find((x) => x.id === sel) ?? helpers.find((x) => x.screening_stage !== 'approved' && x.screening_stage !== 'rejected') ?? helpers[0]

  return (
    <div>
      <div className="page-head"><h1>Helper screening</h1><p>Move each helper through ID, background, references and interview. Only approved helpers appear in matches.</p></div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', alignItems: 'start' }}>
        <div className="list">
          {helpers.map((p) => (
            <button key={p.id} className="item" style={{ textAlign: 'left', fontWeight: 400, flexWrap: 'nowrap', borderColor: p.id === h?.id ? 'var(--accent)' : undefined, boxShadow: p.id === h?.id ? 'inset 0 0 0 2px var(--accent)' : undefined }}
              aria-pressed={p.id === h?.id} onClick={() => { setSel(p.id); setNote('') }}>
              <Avatar p={p} />
              <span className="grow" style={{ minWidth: 0 }}><b>{p.full_name}</b><br /><span className="small muted">{p.city} · applied {new Date(events.find((e) => e.helper_id === p.id)?.created_at ?? Date.now()).toLocaleDateString()}</span></span>
              <StageBadge p={p} />
            </button>
          ))}
        </div>
        {h && <HelperPanel h={h} events={events.filter((e) => e.helper_id === h.id)} note={note} setNote={setNote}
          advance={(stage, n) => act(() => api.advanceScreening(h.id, stage, n), stage === 'rejected' ? 'Application declined' : stage === 'approved' ? `${firstName(h)} is approved` : 'Moved to the next check').then((ok) => ok && setNote(''))} />}
      </div>
    </div>
  )
}

function StageBadge({ p }: { p: Profile }) {
  const s = p.screening_stage
  const label = SCREENING_STEPS.find((x) => x.stage === s)?.label ?? 'Declined'
  return <span className={'badge ' + (s === 'approved' ? 'badge-green' : s === 'rejected' ? 'badge-danger' : 'badge-warn')}>{label}</span>
}

function HelperPanel({ h, events, note, setNote, advance }: {
  h: Profile; events: ScreeningEvent[]; note: string; setNote: (s: string) => void
  advance: (stage: Profile['screening_stage'] & string, note: string) => void
}) {
  const w = useWorld()
  const next = nextStage(h.screening_stage)
  const nextLabel = SCREENING_STEPS.find((s) => s.stage === next)?.label
  const current = SCREENING_STEPS.find((s) => s.stage === h.screening_stage)?.label
  return (
    <section className="card stack" aria-label={`Screening for ${h.full_name}`}>
      <div className="person"><Avatar p={h} size="lg" /><div><h2 style={{ margin: 0 }}>{h.full_name}</h2><div className="muted small">{h.email} · {h.city}</div><HelperRating s={w?.statsById.get(h.id)} /></div></div>
      {h.bio && <p style={{ margin: 0 }}>{h.bio}</p>}
      <div className="small"><b>Offers:</b> {h.services.map(serviceLabel).join(', ') || '—'}<br /><b>Interests:</b> {h.interests.join(', ') || '—'}</div>
      <ScreeningSteps stage={h.screening_stage} events={events} />
      {next && (
        <div className="panel stack">
          <label className="field"><span>Note for the record <span className="hint">(what you checked)</span></span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={`e.g. ${current} cleared on ${new Date().toLocaleDateString()}`} /></label>
          <div className="row">
            <button className="btn-primary" onClick={() => advance(next, note || `${current} passed`)}>{next === 'approved' ? 'Approve helper' : `Passed: move to ${nextLabel}`}</button>
            <button className="btn-danger" onClick={() => advance('rejected', note || 'Not approved')}>Decline</button>
          </div>
          <p className="small muted" style={{ margin: 0 }}>Background checks are recorded by hand for now. A provider like Checkr can fill this step in later.</p>
        </div>
      )}
      {h.screening_stage === 'approved' && <button className="btn-danger" onClick={() => advance('rejected', note || 'Approval removed')}>Remove approval</button>}
    </section>
  )
}

export function Feedback() {
  const w = useWorld()
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  if (!w) return <p>Loading…</p>
  const rows = w.ratings.filter((r) => !onlyFlagged || r.flagged).sort((a, b) => Number(b.flagged) - Number(a.flagged) || b.created_at.localeCompare(a.created_at))
  return (
    <div>
      <div className="page-head"><h1>Visit feedback</h1><p>Ratings of 2 stars or less are flagged for a follow-up call.</p></div>
      <div className="seg" style={{ marginBottom: 24 }}>
        <label><input type="radio" checked={!onlyFlagged} onChange={() => setOnlyFlagged(false)} /><span>All ratings ({w.ratings.length})</span></label>
        <label><input type="radio" checked={onlyFlagged} onChange={() => setOnlyFlagged(true)} /><span>Flagged ({w.ratings.filter((r) => r.flagged).length})</span></label>
      </div>
      {rows.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Rating</th><th>Helper</th><th>Senior</th><th>Notes</th><th>Date</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} style={r.flagged ? { background: 'var(--danger-soft)' } : undefined}>
              <td><Stars value={r.stars} />{r.flagged && <><br /><span className="badge badge-danger">Follow up</span></>}</td>
              <td>{w.byId.get(r.helper_id)?.full_name}</td>
              <td>{w.byId.get(r.senior_id)?.full_name}</td>
              <td>{r.tags.join(', ')}{r.comment && <div className="small">“{r.comment}”</div>}</td>
              <td className="small">{new Date(r.created_at).toLocaleDateString()}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <div className="empty">No ratings yet.</div>}
    </div>
  )
}
