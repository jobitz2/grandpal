import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../app/AppContext'
import { Avatar } from '../components/ui'
import type { Profile } from '../lib/types'
import { SeniorHome } from './SeniorHome'

export function FamilyHome() {
  const { api, me, act, version } = useApp()
  const [seniors, setSeniors] = useState<Profile[] | null>(null)
  const [email, setEmail] = useState('')
  useEffect(() => { api.mySeniors().then(setSeniors) }, [api, version])
  if (!seniors) return <p>Loading…</p>

  return (
    <div>
      <div className="page-head row between" style={{ alignItems: 'flex-end' }}>
        <div>
          <h1>Hi, {me!.full_name.split(' ')[0]}.</h1>
          <p>Post requests and keep an eye on visits for the people you look after.</p>
        </div>
        {seniors.length > 0 && <Link to="/ask" className="btn btn-primary btn-big">＋ Ask for help</Link>}
      </div>

      {seniors.map((s) => (
        <section key={s.id} className="section" style={{ marginTop: 0, marginBottom: 56 }}>
          <div className="person" style={{ alignItems: 'center', marginBottom: 20 }}>
            <Avatar p={s} size="lg" />
            <div><h2 style={{ margin: 0 }}>{s.full_name}</h2><div className="muted">{s.city}</div></div>
          </div>
          <SeniorHome senior={s} asFamily />
        </section>
      ))}

      <section className="card stack" style={{ maxWidth: 640 }}>
        <h2>{seniors.length ? 'Add another person' : 'Connect to your parent or loved one'}</h2>
        <p className="muted" style={{ margin: 0 }}>They need their own Grandpal account. Enter the email they signed up with.</p>
        <form className="row" onSubmit={(e) => { e.preventDefault(); act(() => api.linkSenior(email), 'Connected').then((ok) => ok && setEmail('')) }}>
          <label className="field" style={{ flex: 1, minWidth: 240 }}>
            <span>Their email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={api.mode === 'demo' ? 'walter@grandpal.example' : ''} />
          </label>
          <button className="btn-primary" style={{ alignSelf: 'flex-end' }}>Connect</button>
        </form>
      </section>
    </div>
  )
}
