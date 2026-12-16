import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp, useWorld } from '../app/AppContext'
import { HelperCard } from '../components/HelperCard'
import { firstName } from '../components/ui'
import { SERVICES } from '../lib/catalog'
import { rankHelpers } from '../lib/matching'
import type { Profile } from '../lib/types'

export function Helpers() {
  const { api, me } = useApp()
  const w = useWorld()
  const [params, setParams] = useSearchParams()
  const service = params.get('service') ?? ''
  const [seniors, setSeniors] = useState<Profile[]>([])
  const [seniorId, setSeniorId] = useState(me!.id)
  useEffect(() => {
    if (me!.role === 'family') api.mySeniors().then((s) => { setSeniors(s); if (s[0]) setSeniorId(s[0].id) })
  }, [api, me])
  const senior = me!.role === 'senior' ? me! : seniors.find((s) => s.id === seniorId)
  const matches = useMemo(() => (w && senior ? rankHelpers(senior, w.profiles, w.stats, service || undefined) : []), [w, senior, service])

  if (!w) return <p>Loading…</p>
  if (!senior) return <div className="empty">Connect to the person you care for first, from your <Link to="/">home page</Link>.</div>
  const noInterests = senior.interests.length === 0

  return (
    <div>
      <div className="page-head">
        <h1>{me!.role === 'senior' ? 'Your matches' : `Matches for ${firstName(senior)}`}</h1>
        <p>Screened helpers, best match first. The score weighs shared interests most, then the help offered, your town and past ratings.</p>
      </div>
      {seniors.length > 1 && (
        <div className="pick" style={{ marginBottom: 16 }}>
          {seniors.map((s) => <label key={s.id}><input type="radio" name="s" checked={s.id === seniorId} onChange={() => setSeniorId(s.id)} /><span>{s.full_name}</span></label>)}
        </div>
      )}
      {noInterests && <div className="alert alert-warn" style={{ marginBottom: 20 }}>Add some interests to {me!.role === 'senior' ? <Link to="/profile">your profile</Link> : 'their profile'} for better matches.</div>}
      <label className="field" style={{ maxWidth: 420, marginBottom: 28 }}>
        <span>Kind of help</span>
        <select value={service} onChange={(e) => setParams(e.target.value ? { service: e.target.value } : {})}>
          <option value="">Any kind of help</option>
          {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      {matches.length ? (
        <div className="grid grid-2">
          {matches.map((m) => (
            <HelperCard key={m.helper.id} m={m} action={
              <Link className="btn btn-primary" to={`/ask?helper=${m.helper.id}${service ? `&service=${service}` : ''}`}>Ask {firstName(m.helper)} for help</Link>} />
          ))}
        </div>
      ) : <div className="empty">No screened helpers offer this yet.</div>}
    </div>
  )
}
