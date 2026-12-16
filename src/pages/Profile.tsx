import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../app/AppContext'
import { Avatar } from '../components/ui'
import { INTERESTS, ROLE_LABEL, SERVICES } from '../lib/catalog'
import type { Organization } from '../lib/types'

export function Profile() {
  const { api, me, act, version } = useApp()
  const [full_name, setName] = useState(me!.full_name)
  const [city, setCity] = useState(me!.city ?? '')
  const [bio, setBio] = useState(me!.bio ?? '')
  const [interests, setInterests] = useState<string[]>(me!.interests)
  const [services, setServices] = useState<string[]>(me!.services)
  const [extra, setExtra] = useState('')
  const [org, setOrg] = useState<Organization | null>(null)
  const [code, setCode] = useState('')
  useEffect(() => { api.myOrganization().then(setOrg) }, [api, version])

  const showInterests = me!.role === 'senior' || me!.role === 'helper'
  const toggle = (list: string[], set: (x: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const allInterests = [...new Set([...INTERESTS, ...interests])]

  function save(e: FormEvent) {
    e.preventDefault()
    act(() => api.updateMyProfile({ full_name, city, bio, interests, services }), 'Profile saved')
  }

  return (
    <div style={{ maxWidth: 860 }}>
      <div className="page-head person" style={{ alignItems: 'center' }}>
        <Avatar p={me!} size="lg" />
        <div><h1 style={{ margin: 0 }}>Your profile</h1><span className="badge">{ROLE_LABEL[me!.role]}</span></div>
      </div>
      <form onSubmit={save}>
        <div className="form-section grid grid-2">
          <label className="field"><span>Full name</span><input type="text" value={full_name} onChange={(e) => setName(e.target.value)} required /></label>
          <label className="field"><span>Town or city</span><input type="text" value={city} onChange={(e) => setCity(e.target.value)} /></label>
        </div>
        <label className="field form-section">
          <span>About you <span className="hint">{me!.role === 'helper' ? '(seniors see this on your match card)' : me!.role === 'senior' ? '(helpers see this when you ask for help)' : ''}</span></span>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder={me!.role === 'senior' ? 'For example: Retired nurse, love my garden and the Cubs.' : ''} />
        </label>
        {showInterests && (
          <fieldset className="form-section">
            <legend>Interests <span className="hint">(pick as many as you like, the more the better your matches)</span></legend>
            <div className="pick">
              {allInterests.map((i) => <label key={i}><input type="checkbox" checked={interests.includes(i)} onChange={() => toggle(interests, setInterests, i)} /><span>{i}</span></label>)}
            </div>
            <div className="row" style={{ marginTop: 16 }}>
              <label className="field" style={{ flex: 1, minWidth: 220 }}><span>Add your own</span><input type="text" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="For example: Bowling" /></label>
              <button type="button" className="btn-secondary" style={{ alignSelf: 'flex-end' }} disabled={!extra.trim()}
                onClick={() => { const v = extra.trim(); if (v && !interests.includes(v)) setInterests([...interests, v]); setExtra('') }}>Add</button>
            </div>
          </fieldset>
        )}
        {me!.role === 'helper' && (
          <fieldset className="form-section">
            <legend>Help I can offer</legend>
            <div className="pick">
              {SERVICES.map((s) => <label key={s.id}><input type="checkbox" checked={services.includes(s.id)} onChange={() => toggle(services, setServices, s.id)} /><span>{s.icon} {s.label}</span></label>)}
            </div>
          </fieldset>
        )}
        <div className="form-section"><button className="btn-primary btn-big" type="submit">Save profile</button></div>
      </form>

      {me!.role !== 'admin' && (
        <section className="card stack" style={{ marginTop: 16 }}>
          <h2>Organization</h2>
          {org ? (
            <p style={{ margin: 0 }}>You’re part of <b>{org.name}</b>{me!.role === 'org_admin' && <> · join code <b>{org.join_code}</b></>}.</p>
          ) : (
            <>
              <p className="muted" style={{ margin: 0 }}>If a senior center, church or community group gave you a code, enter it here.</p>
              <form className="row" onSubmit={(e) => { e.preventDefault(); act(() => api.joinOrganization(code), 'Joined') }}>
                <label className="field" style={{ flex: 1, minWidth: 200 }}><span>Join code</span><input type="text" value={code} onChange={(e) => setCode(e.target.value)} placeholder={api.mode === 'demo' ? 'HPSC01' : ''} /></label>
                <button className="btn-secondary" style={{ alignSelf: 'flex-end' }} disabled={!code.trim()}>Join</button>
              </form>
            </>
          )}
        </section>
      )}
    </div>
  )
}
