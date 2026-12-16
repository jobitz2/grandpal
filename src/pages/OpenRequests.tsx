import { useMemo, useState } from 'react'
import { useApp, useWorld } from '../app/AppContext'
import { RequestItem } from '../components/Items'
import { firstName } from '../components/ui'
import { SERVICES } from '../lib/catalog'
import { scoreHelper } from '../lib/matching'

export function OpenRequests() {
  const { api, me, act } = useApp()
  const w = useWorld()
  const [mineOnly, setMineOnly] = useState(true)
  const list = useMemo(() => {
    if (!w) return []
    return w.requests.filter((r) => r.status === 'open')
      .map((r) => { const s = w.byId.get(r.senior_id); return { r, s, m: s ? scoreHelper(s, me!, r.service, w.statsById.get(me!.id)) : null } })
      .filter((x) => !mineOnly || me!.services.includes(x.r.service))
      .sort((a, b) => (b.m?.score ?? 0) - (a.m?.score ?? 0))
  }, [w, me, mineOnly])

  if (me!.screening_stage !== 'approved') return <div className="empty">You can see requests once your screening is approved.</div>
  if (!w) return <p>Loading…</p>
  return (
    <div>
      <div className="page-head">
        <h1>Open requests</h1>
        <p>Sorted by how well you match each senior. Accepting a weekly request books every visit on its schedule.</p>
      </div>
      <div className="seg" style={{ marginBottom: 24 }}>
        <label><input type="radio" checked={mineOnly} onChange={() => setMineOnly(true)} /><span>Help I offer</span></label>
        <label><input type="radio" checked={!mineOnly} onChange={() => setMineOnly(false)} /><span>Everything</span></label>
      </div>
      {mineOnly && <p className="small muted">You offer: {me!.services.map((s) => SERVICES.find((x) => x.id === s)?.label).join(', ') || 'nothing yet'}.</p>}
      {list.length ? (
        <div className="list">
          {list.map(({ r, s, m }) => (
            <RequestItem key={r.id} r={r} senior={s} showSenior>
              {r.preferred_helper_id === me!.id && <span className="badge badge-warn">Asked for you</span>}
              <span className="badge badge-green">{m?.score}% match</span>
              <button className="btn-primary" onClick={() => act(() => api.acceptRequest(r.id), `Accepted. ${firstName(s)} will be told you’re coming.`)}>Accept</button>
            </RequestItem>
          ))}
        </div>
      ) : <div className="empty">No open requests {mineOnly ? 'for the help you offer' : ''} right now.</div>}
    </div>
  )
}
