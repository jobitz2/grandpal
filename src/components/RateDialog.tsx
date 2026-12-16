import { useEffect, useRef, useState } from 'react'
import { useApp } from '../app/AppContext'
import { RATING_TAGS } from '../lib/catalog'
import type { Profile, Visit } from '../lib/types'
import { Avatar, fmtDateTime, firstName } from './ui'

const WORDS = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Wonderful']

/** Uber/Lyft-style feedback after a visit: stars, quick tags, an optional note. */
export function RateDialog({ visit, helper, onClose }: { visit: Visit; helper?: Profile; onClose: () => void }) {
  const { api, act } = useApp()
  const ref = useRef<HTMLDialogElement>(null)
  const [stars, setStars] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { ref.current?.showModal() }, [])
  const toggle = (t: string) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))
  const positive = RATING_TAGS.slice(0, 6), negative = RATING_TAGS.slice(6)
  const shown = stars === 0 ? [] : stars >= 4 ? positive : stars <= 2 ? negative.concat(positive.slice(0, 2)) : RATING_TAGS

  async function submit() {
    setBusy(true)
    const ok = await act(() => api.rateVisit({ visit_id: visit.id, stars, tags, comment }),
      stars <= 2 ? 'Thank you. Our team will look into this visit.' : `Thanks! ${firstName(helper)} will see your rating.`)
    setBusy(false)
    if (ok) onClose()
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="rate-title">
      <div className="inner stack">
        <div className="person">
          <Avatar p={helper} size="lg" />
          <div>
            <h2 id="rate-title" style={{ marginBottom: 4 }}>How was your visit with {firstName(helper)}?</h2>
            <div className="muted small">{fmtDateTime(visit.starts_at)}</div>
          </div>
        </div>
        <fieldset>
          <legend>Your rating {stars > 0 && <span className="muted">· {WORDS[stars]}</span>}</legend>
          <div className="star-input" role="radiogroup" aria-label="Stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                className={n <= stars ? 'on' : ''} onClick={() => setStars(n)}>★</button>
            ))}
          </div>
        </fieldset>
        {stars > 0 && (
          <fieldset>
            <legend>{stars >= 4 ? 'What went well?' : 'What happened?'} <span className="hint">(optional)</span></legend>
            <div className="pick">
              {shown.map((t) => (
                <label key={t}><input type="checkbox" checked={tags.includes(t)} onChange={() => toggle(t)} /><span>{t}</span></label>
              ))}
            </div>
          </fieldset>
        )}
        <label className="field">
          <span>Anything else? <span className="hint">(optional, private to our team and {firstName(helper)})</span></span>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        {stars > 0 && stars <= 2 && <div className="alert alert-warn">Ratings of 2 stars or less go straight to a Grandpal screener, who will follow up with you.</div>}
        <div className="row">
          <button className="btn-primary" disabled={!stars || busy} onClick={submit}>Send rating</button>
          <button className="btn-secondary" onClick={() => ref.current?.close()}>Later</button>
        </div>
      </div>
    </dialog>
  )
}
