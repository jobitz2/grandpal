import { useEffect, useState } from 'react'
import { useApp, useWorld } from '../app/AppContext'
import { Avatar } from '../components/ui'
import { ROLE_LABEL } from '../lib/catalog'
import type { Organization } from '../lib/types'

export function OrgHome() {
  const { api, me, version } = useApp()
  const w = useWorld()
  const [org, setOrg] = useState<Organization | null>(null)
  useEffect(() => { api.myOrganization().then(setOrg) }, [api, version])
  if (!w) return <p>Loading…</p>
  if (!org) return <div className="empty">Your account isn’t linked to an organization yet. Ask a Grandpal admin to set it up.</div>

  const members = w.profiles.filter((p) => p.org_id === org.id && p.id !== me!.id)
  const seniorIds = new Set(members.filter((m) => m.role === 'senior').map((m) => m.id))
  const visits = w.visits.filter((v) => seniorIds.has(v.senior_id))
  const now = new Date().toISOString()
  const weekAhead = new Date(Date.now() + 7 * 864e5).toISOString()
  const open = w.requests.filter((r) => seniorIds.has(r.senior_id) && r.status === 'open')

  return (
    <div>
      <div className="page-head">
        <h1>{org.name}</h1>
        <p>Members join with code <b>{org.join_code}</b>. Share it with your seniors and volunteers.</p>
      </div>
      <div className="grid grid-3">
        <div className="card stat"><b>{seniorIds.size}</b>seniors</div>
        <div className="card stat"><b>{visits.filter((v) => v.status === 'scheduled' && v.starts_at >= now && v.starts_at <= weekAhead).length}</b>visits in the next 7 days</div>
        <div className="card stat"><b>{open.length}</b>requests waiting for a helper</div>
      </div>
      <section className="section">
        <h2>Members</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Role</th><th>Town</th><th>Visits done</th><th>Next visit</th></tr></thead>
          <tbody>{members.map((m) => {
            const mv = visits.filter((v) => v.senior_id === m.id)
            const next = mv.find((v) => v.status === 'scheduled' && v.starts_at >= now)
            return (
              <tr key={m.id}>
                <td><span className="row" style={{ flexWrap: 'nowrap' }}><Avatar p={m} /> {m.full_name}</span></td>
                <td>{ROLE_LABEL[m.role]}</td><td>{m.city}</td>
                <td>{m.role === 'senior' ? mv.filter((v) => v.status === 'completed').length : '—'}</td>
                <td>{next ? new Date(next.starts_at).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'}</td>
              </tr>
            )
          })}</tbody>
        </table></div>
      </section>
    </div>
  )
}
