import { SCREENING_STEPS } from '../lib/catalog'
import type { ScreeningEvent, ScreeningStage } from '../lib/types'

export function ScreeningSteps({ stage, events }: { stage: ScreeningStage | null; events: ScreeningEvent[] }) {
  const order = SCREENING_STEPS.map((s) => s.stage)
  const rejected = stage === 'rejected'
  const reached = rejected
    ? Math.max(...events.filter((e) => e.stage !== 'rejected').map((e) => order.indexOf(e.stage)), 0)
    : order.indexOf(stage ?? 'applied')
  return (
    <ol className="steps">
      {SCREENING_STEPS.map((s, i) => {
        const ev = [...events].reverse().find((e) => e.stage === s.stage)
        const done = !rejected && (i < reached || (i === reached && stage === 'approved'))
        const now = !rejected && i === reached && stage !== 'approved'
        const bad = rejected && i === reached + 1
        return (
          <li key={s.stage} className={done ? 'done' : now ? 'now' : bad ? 'bad' : ''} aria-current={now ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">{done ? '✓' : bad ? '✕' : i + 1}</span>
            <div>
              <b>{s.label}</b> {done && <span className="badge badge-green">Passed</span>}
              {now && <span className="badge badge-warn">{i === 0 ? 'Received' : 'In progress'}</span>}
              {bad && <span className="badge badge-danger">Not approved</span>}
              <div className="small muted">{s.detail}</div>
              {ev?.note && (done || now) && <div className="small">“{ev.note}” · {new Date(ev.created_at).toLocaleDateString()}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
