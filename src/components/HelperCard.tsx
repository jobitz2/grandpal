import type { Match } from '../lib/matching'
import { serviceLabel } from '../lib/catalog'
import { Avatar, HelperRating, firstName } from './ui'
import type { ReactNode } from 'react'

export function HelperCard({ m, action }: { m: Match; action?: ReactNode }) {
  const h = m.helper
  return (
    <article className="card stack">
      <div className="person">
        <Avatar p={h} size="lg" />
        <div style={{ flex: 1 }}>
          <h3>{h.full_name}</h3>
          <div className="small muted">{h.city} · <span className="badge badge-green">✓ Screened</span></div>
          <div style={{ marginTop: 6 }}><HelperRating s={m.stats} /></div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="score">{m.score}%</div>
          <div className="small muted">match</div>
        </div>
      </div>
      <div className="meter" aria-hidden="true"><i style={{ width: `${m.score}%` }} /></div>
      {h.bio && <p style={{ margin: 0 }}>{h.bio}</p>}
      <div>
        <div className="small" style={{ fontWeight: 600, marginBottom: 6 }}>
          {m.shared.length ? `You both like ${m.shared.length === 1 ? 'this' : `these ${m.shared.length}`}:` : `${firstName(h)} likes:`}
        </div>
        <div className="chips">
          {(m.shared.length ? m.shared : h.interests.slice(0, 4)).map((i) => (
            <span key={i} className={'chip' + (m.shared.length ? ' chip-match' : '')}>{i}</span>
          ))}
          {m.shared.length > 0 && h.interests.filter((i) => !m.shared.includes(i)).slice(0, 3).map((i) => (
            <span key={i} className="chip">{i}</span>
          ))}
        </div>
      </div>
      <div className="small muted">Helps with: {h.services.map(serviceLabel).join(', ')}</div>
      {m.stats && m.stats.visit_count > 0 && <div className="small muted">{m.stats.visit_count} visits completed on Grandpal</div>}
      {action}
    </article>
  )
}
