import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp, useWorld } from '../app/AppContext'
import { HelperCard } from '../components/HelperCard'
import { firstName, fmtDuration } from '../components/ui'
import { DAYS, SERVICES } from '../lib/catalog'
import { isoDate } from '../lib/api'
import { rankHelpers } from '../lib/matching'
import type { Profile, ScheduleKind } from '../lib/types'

export function Ask() {
  const { api, me, act } = useApp()
  const w = useWorld()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [seniors, setSeniors] = useState<Profile[]>([])
  const tomorrow = isoDate(new Date(Date.now() + 864e5))

  const [seniorId, setSeniorId] = useState(me!.role === 'senior' ? me!.id : '')
  const [service, setService] = useState(params.get('service') ?? '')
  const [schedule, setSchedule] = useState<ScheduleKind>('once')
  const [date, setDate] = useState(tomorrow)
  const [time, setTime] = useState('10:00')
  const [duration, setDuration] = useState(60)
  const [days, setDays] = useState<number[]>([])
  const [endOn, setEndOn] = useState('')
  const [details, setDetails] = useState('')
  const [helperId, setHelperId] = useState(params.get('helper') ?? '')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (me!.role === 'family') api.mySeniors().then((s) => { setSeniors(s); if (s.length === 1) setSeniorId(s[0].id) })
  }, [api, me])

  const senior = me!.role === 'senior' ? me! : seniors.find((s) => s.id === seniorId)
  const matches = useMemo(() => (w && senior && service ? rankHelpers(senior, w.profiles, w.stats, service).slice(0, 3) : []),
    [w, senior, service])
  const preferred = helperId ? w?.byId.get(helperId) : undefined

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(null)
    if (!seniorId) return setError('Choose who the help is for.')
    if (!service) return setError('Choose what kind of help you need.')
    if (schedule === 'routine' && !days.length) return setError('Choose at least one day of the week.')
    const ok = await act(() => api.createRequest({
      senior_id: seniorId, service, details, schedule, starts_on: date, start_time: time,
      duration_minutes: duration, days_of_week: schedule === 'routine' ? days : [],
      end_on: schedule === 'routine' && endOn ? endOn : null, preferred_helper_id: helperId || null,
    }), preferred ? `Sent to ${firstName(preferred)}. We'll let you know when they accept.` : 'Posted. Matched helpers can see it now.')
    if (ok) nav('/')
  }

  if (me!.role === 'family' && w && !seniors.length) {
    return <div className="empty">Connect to the person you care for first, from your <Link to="/">home page</Link>.</div>
  }

  return (
    <div style={{ maxWidth: 860 }}>
      <div className="page-head">
        <h1>Ask for help</h1>
        <p>Tell us what you need and when. Only screened helpers can see it.</p>
      </div>
      <form onSubmit={submit} noValidate>
        {me!.role === 'family' && seniors.length > 1 && (
          <fieldset className="form-section">
            <legend>Who is this for?</legend>
            <div className="pick">
              {seniors.map((s) => <label key={s.id}><input type="radio" name="senior" checked={seniorId === s.id} onChange={() => setSeniorId(s.id)} /><span>{s.full_name}</span></label>)}
            </div>
          </fieldset>
        )}

        <fieldset className="form-section">
          <legend>What do you need help with?</legend>
          <div className="tiles">
            {SERVICES.map((s) => (
              <label key={s.id}>
                <input type="radio" name="service" value={s.id} checked={service === s.id} onChange={() => setService(s.id)} />
                <span><b aria-hidden="true">{s.icon}</b>{s.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-section stack">
          <legend>How often?</legend>
          <div className="seg">
            <label><input type="radio" name="sched" checked={schedule === 'once'} onChange={() => setSchedule('once')} /><span>Just once<small>A single visit</small></span></label>
            <label><input type="radio" name="sched" checked={schedule === 'routine'} onChange={() => setSchedule('routine')} /><span>Every week<small>Same days, same helper</small></span></label>
          </div>
          {schedule === 'routine' && (
            <fieldset>
              <legend style={{ fontSize: '1rem' }}>Which days?</legend>
              <div className="pick">
                {DAYS.map((d, i) => (
                  <label key={d}><input type="checkbox" checked={days.includes(i)} onChange={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])} /><span>{d}</span></label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="grid grid-3">
            <label className="field"><span>{schedule === 'once' ? 'Date' : 'Starting'}</span><input type="date" min={isoDate(new Date())} value={date} onChange={(e) => setDate(e.target.value)} required /></label>
            <label className="field"><span>Time</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></label>
            <label className="field"><span>How long</span>
              <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                {[30, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{fmtDuration(m)}</option>)}
              </select>
            </label>
            {schedule === 'routine' && (
              <label className="field"><span>Until <span className="hint">(optional, 8 weeks if empty)</span></span><input type="date" min={date} value={endOn} onChange={(e) => setEndOn(e.target.value)} /></label>
            )}
          </div>
        </fieldset>

        <label className="field form-section">
          <span>Anything the helper should know? <span className="hint">(optional)</span></span>
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="For example: I use a walker, so I need help getting into the car." />
        </label>

        {service && senior && (
          <fieldset className="form-section stack">
            <legend>Who should we ask?</legend>
            <div className="pick">
              <label><input type="radio" name="helper" checked={!helperId} onChange={() => setHelperId('')} /><span>Any screened helper</span></label>
              {matches.map((m) => (
                <label key={m.helper.id}><input type="radio" name="helper" checked={helperId === m.helper.id} onChange={() => setHelperId(m.helper.id)} /><span>{m.helper.full_name} · {m.score}% match</span></label>
              ))}
              {preferred && !matches.some((m) => m.helper.id === preferred.id) && (
                <label><input type="radio" name="helper" checked readOnly /><span>{preferred.full_name}</span></label>
              )}
            </div>
            {matches.length > 0 && !helperId && <p className="muted small" style={{ margin: 0 }}>Your best matches for this are below. Pick one to send it only to them.</p>}
            {matches.length === 0 && <div className="alert alert-warn">No screened helpers offer this yet. Post it anyway and we'll notify new helpers as they're approved.</div>}
            <div className="grid grid-3">
              {matches.map((m) => (
                <HelperCard key={m.helper.id} m={m} action={
                  <button type="button" className={helperId === m.helper.id ? 'btn-primary' : 'btn-secondary'} onClick={() => setHelperId(m.helper.id)}>
                    {helperId === m.helper.id ? '✓ Chosen' : `Choose ${firstName(m.helper)}`}
                  </button>} />
              ))}
            </div>
          </fieldset>
        )}

        <div className="form-section stack">
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <div className="alert alert-warn small">Pricing isn’t set yet. You won’t be charged in this version.</div>
          <button className="btn-primary btn-big" type="submit">{preferred ? `Send request to ${firstName(preferred)}` : 'Post my request'}</button>
        </div>
      </form>
    </div>
  )
}
