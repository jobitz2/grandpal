import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../app/AppContext'
import { Avatar } from '../components/ui'
import { ROLE_LABEL } from '../lib/catalog'
import type { Profile, SignUpInput } from '../lib/types'

export function Welcome() {
  const { api } = useApp()
  return (
    <div className="welcome">
      <section>
        <h1>Screened helpers for seniors, matched by what you love.</h1>
        <p className="lede">Post what you need: a ride, groceries, a hand with the phone, or just good company. A helper who passed a background check and shares your interests takes it.</p>
        <ul className="points">
          <li><b aria-hidden="true">1</b><span><strong>Every helper is screened:</strong> ID check, background check, two references and an interview before their first visit.</span></li>
          <li><b aria-hidden="true">2</b><span><strong>Matched like friends:</strong> we pair you with helpers who share your interests, so visits feel like company.</span></li>
          <li><b aria-hidden="true">3</b><span><strong>Once or every week:</strong> book a single visit, or the same helper every Tuesday and Thursday.</span></li>
          <li><b aria-hidden="true">4</b><span><strong>You rate every visit:</strong> low ratings go straight to our screeners.</span></li>
        </ul>
      </section>
      <section className="card">
        {api.mode === 'demo' ? <DemoPicker /> : <AuthForms />}
      </section>
    </div>
  )
}

function DemoPicker() {
  const { api, act } = useApp()
  const [people, setPeople] = useState<Profile[]>([])
  useEffect(() => { api.demoAccounts!().then(setPeople) }, [api])
  const groups: [string, Profile[]][] = (['senior', 'family', 'helper', 'admin', 'org_admin'] as const)
    .map((r) => [ROLE_LABEL[r], people.filter((p) => p.role === r)])
  return (
    <div className="stack">
      <h2>Try it as someone</h2>
      <p className="muted">This is a demo with sample people. Pick anyone to see Grandpal from their side.</p>
      {groups.map(([label, list]) => list.length > 0 && (
        <div key={label}>
          <div className="small" style={{ fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</div>
          <div className="people-pick">
            {list.map((p) => (
              <button key={p.id} onClick={() => act(() => api.signInAs!(p.id))}>
                <Avatar p={p} />
                <span><b>{p.full_name}</b><br /><span className="small muted">
                  {p.role === 'helper' ? (p.screening_stage === 'approved' ? 'Approved helper' : `In screening: ${p.screening_stage}`) : p.bio?.split(/(?<=[.!?])\s/)[0]}
                </span></span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <details>
        <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Or create a new account</summary>
        <div style={{ marginTop: 16 }}><AuthForms startOn="signup" /></div>
      </details>
    </div>
  )
}

function AuthForms({ startOn = 'signin' }: { startOn?: 'signin' | 'signup' }) {
  const { api, act } = useApp()
  const [tab, setTab] = useState<'signin' | 'signup'>(startOn)
  const [form, setForm] = useState<SignUpInput>({ email: '', password: '', full_name: '', role: 'senior', city: '' })
  const [msg, setMsg] = useState<string | null>(null)
  const set = (k: keyof SignUpInput) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg(null)
    if (tab === 'signin') await act(() => api.signIn(form.email, form.password))
    else await act(async () => {
      const { needsEmailConfirm } = await api.signUp(form)
      if (needsEmailConfirm) setMsg('Check your email for a link to confirm your account, then sign in.')
    })
  }

  return (
    <form onSubmit={submit} className="stack">
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'signin'} onClick={() => setTab('signin')}>Sign in</button>
        <button type="button" role="tab" aria-selected={tab === 'signup'} onClick={() => setTab('signup')}>Create account</button>
      </div>
      {tab === 'signup' && (
        <>
          <fieldset>
            <legend>I am…</legend>
            <div className="pick">
              {([['senior', 'A senior looking for help'], ['family', 'Family or a caregiver'], ['helper', 'Someone who wants to help']] as const).map(([v, l]) => (
                <label key={v}><input type="radio" name="role" checked={form.role === v} onChange={() => setForm({ ...form, role: v })} /><span>{l}</span></label>
              ))}
            </div>
          </fieldset>
          {form.role === 'helper' && <div className="alert alert-warn small">Helpers go through an ID check, background check, references and an interview before they can take visits.</div>}
          <label className="field"><span>Full name</span><input type="text" required autoComplete="name" value={form.full_name} onChange={set('full_name')} /></label>
          <label className="field"><span>Town or city</span><input type="text" required autoComplete="address-level2" value={form.city} onChange={set('city')} /></label>
        </>
      )}
      <label className="field"><span>Email</span><input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
      <label className="field"><span>Password</span><input type="password" required={api.mode === 'supabase'} minLength={api.mode === 'supabase' ? 8 : undefined} autoComplete={tab === 'signin' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} /></label>
      {msg && <div className="alert alert-ok" role="status">{msg}</div>}
      <button className="btn-primary btn-big btn-block" type="submit">{tab === 'signin' ? 'Sign in' : 'Create my account'}</button>
    </form>
  )
}
