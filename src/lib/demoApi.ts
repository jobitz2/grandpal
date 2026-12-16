import { isoDate, visitDates, type Api } from './api'
import type {
  HelpRequest, Organization, Profile, Rating, ScreeningEvent, Visit,
} from './types'

/** Demo backend: the same rules as the SQL migration, kept in localStorage. */

interface DB {
  me: string | null
  profiles: Profile[]
  links: { caregiver_id: string; senior_id: string }[]
  orgs: Organization[]
  requests: HelpRequest[]
  visits: Visit[]
  ratings: Rating[]
  screening: ScreeningEvent[]
}

const KEY = 'grandpal-demo-v1'
const id = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const dayOffset = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDate(d) }

function person(p: Partial<Profile> & Pick<Profile, 'id' | 'role' | 'full_name'>): Profile {
  return { city: 'Chicago', bio: null, interests: [], services: [], org_id: null, screening_stage: null, ...p }
}

function seed(): DB {
  const org: Organization = { id: 'org-hp', name: 'Hyde Park Senior Center', city: 'Chicago', join_code: 'HPSC01' }
  const profiles: Profile[] = [
    person({ id: 'margaret', role: 'senior', full_name: 'Margaret Ellis', org_id: org.id,
      email: 'margaret@grandpal.example',
      bio: 'Retired schoolteacher. Cubs fan since 1958. My tomatoes are better than yours.',
      interests: ['Gardening', 'Baseball', 'Old movies', 'Baking', 'Crosswords'] }),
    person({ id: 'walter', role: 'senior', full_name: 'Walter Brooks', org_id: org.id,
      email: 'walter@grandpal.example',
      bio: 'Played trumpet for 40 years. Will beat you at chess.',
      interests: ['Jazz', 'Chess', 'History', 'Cars'] }),
    person({ id: 'rosa', role: 'senior', full_name: 'Rosa Delgado', city: 'Evanston',
      email: 'rosa@grandpal.example',
      bio: 'Grandmother of seven. Ask me about my tamales.',
      interests: ['Cooking', 'Faith', 'Knitting', 'Dancing', 'Dogs'] }),
    person({ id: 'dana', role: 'family', full_name: 'Dana Ellis', city: 'Denver',
      email: 'dana@grandpal.example', bio: 'Margaret’s daughter. I set things up from Denver.' }),
    person({ id: 'sam', role: 'helper', full_name: 'Sam Patel', screening_stage: 'approved',
      email: 'sam@grandpal.example',
      bio: 'Nursing student at UChicago. I grew up next door to my grandparents.',
      interests: ['Baseball', 'Gardening', 'Old movies', 'Cooking', 'Board games'],
      services: ['companionship', 'errands', 'rides', 'yard', 'walks'] }),
    person({ id: 'leah', role: 'helper', full_name: 'Leah Kim', screening_stage: 'approved',
      email: 'leah@grandpal.example',
      bio: 'Software developer by day. Patient explainer of phones and video calls.',
      interests: ['Jazz', 'Chess', 'Reading', 'Puzzles', 'Cats'],
      services: ['tech', 'companionship', 'errands'] }),
    person({ id: 'marcus', role: 'helper', full_name: 'Marcus Reed', city: 'Evanston', screening_stage: 'approved',
      email: 'marcus@grandpal.example',
      bio: 'Retired mechanic, 62. Happy to drive and fix what squeaks.',
      interests: ['Cars', 'Fishing', 'History', 'Woodworking', 'Faith'],
      services: ['rides', 'yard', 'housekeeping', 'companionship'] }),
    person({ id: 'priya', role: 'helper', full_name: 'Priya Shah', screening_stage: 'background',
      email: 'priya@grandpal.example', bio: 'Home cook and former hospice volunteer.',
      interests: ['Cooking', 'Baking', 'Knitting', 'Dancing'], services: ['meals', 'companionship', 'housekeeping'] }),
    person({ id: 'tom', role: 'helper', full_name: 'Tom Nguyen', screening_stage: 'applied',
      email: 'tom@grandpal.example', bio: 'High-school teacher with summers free.',
      interests: ['History', 'Golf', 'Photography'], services: ['rides', 'walks', 'tech'] }),
    person({ id: 'jordan', role: 'admin', full_name: 'Jordan Lee', email: 'jordan@grandpal.example',
      bio: 'Grandpal screener.' }),
    person({ id: 'ana', role: 'org_admin', full_name: 'Ana Torres', org_id: org.id,
      email: 'ana@grandpal.example', bio: 'Program director, Hyde Park Senior Center.' }),
  ]

  const routine: HelpRequest = {
    id: 'req-margaret-visits', senior_id: 'margaret', created_by: 'dana', service: 'companionship',
    details: 'Tuesday and Thursday afternoons: a walk around the garden, a crossword, and the Cubs on the radio if they’re playing.',
    schedule: 'routine', starts_on: dayOffset(-14), start_time: '14:00', duration_minutes: 90,
    days_of_week: [2, 4], end_on: dayOffset(42), preferred_helper_id: null, helper_id: 'sam',
    status: 'matched', created_at: now(),
  }
  const visits: Visit[] = visitDates(routine).map((d) => ({
    id: `v-${d}`, request_id: routine.id, senior_id: 'margaret', helper_id: 'sam',
    starts_at: new Date(`${d}T14:00:00`).toISOString(), duration_minutes: 90,
    status: d < dayOffset(0) ? 'completed' : 'scheduled',
    completed_at: d < dayOffset(0) ? new Date(`${d}T15:30:00`).toISOString() : null,
  }))
  const done = visits.filter((v) => v.status === 'completed')
  const ratings: Rating[] = done.slice(0, Math.max(0, done.length - 1)).map((v, i) => ({
    id: `r-${v.id}`, visit_id: v.id, senior_id: 'margaret', helper_id: 'sam', rated_by: 'margaret',
    stars: i === 1 ? 4 : 5, tags: i === 1 ? ['Friendly'] : ['On time', 'Great conversation'],
    comment: null, flagged: false, created_at: v.completed_at!,
  }))

  const requests: HelpRequest[] = [
    routine,
    { id: 'req-walter-tech', senior_id: 'walter', created_by: 'walter', service: 'tech',
      details: 'My grandson sent me a new tablet. I want to video-call him on Sundays.',
      schedule: 'once', starts_on: dayOffset(3), start_time: '10:00', duration_minutes: 60,
      days_of_week: [], end_on: null, preferred_helper_id: null, helper_id: null, status: 'open', created_at: now() },
    { id: 'req-rosa-ride', senior_id: 'rosa', created_by: 'rosa', service: 'rides',
      details: 'Eye doctor in Skokie. They dilate my eyes, so I can’t drive home.',
      schedule: 'once', starts_on: dayOffset(5), start_time: '09:30', duration_minutes: 120,
      days_of_week: [], end_on: null, preferred_helper_id: null, helper_id: null, status: 'open', created_at: now() },
    { id: 'req-rosa-groceries', senior_id: 'rosa', created_by: 'rosa', service: 'errands',
      details: 'Weekly groceries at Jewel. I’ll have the list ready.',
      schedule: 'routine', starts_on: dayOffset(1), start_time: '11:00', duration_minutes: 60,
      days_of_week: [6], end_on: null, preferred_helper_id: null, helper_id: null, status: 'open', created_at: now() },
  ]

  const screening: ScreeningEvent[] = [
    ...['sam', 'leah', 'marcus'].flatMap((h) =>
      (['applied', 'identity', 'background', 'references', 'interview', 'approved'] as const).map((stage, i) => ({
        id: id(), helper_id: h, stage, note: i === 0 ? 'Application received' : 'Passed',
        decided_by: i === 0 ? null : 'jordan', created_at: new Date(Date.now() - (60 - i * 5) * 864e5).toISOString(),
      }))),
    { id: id(), helper_id: 'priya', stage: 'applied', note: 'Application received', decided_by: null, created_at: dayOffset(-9) },
    { id: id(), helper_id: 'priya', stage: 'identity', note: 'ID matched', decided_by: 'jordan', created_at: dayOffset(-6) },
    { id: id(), helper_id: 'priya', stage: 'background', note: 'Check ordered', decided_by: 'jordan', created_at: dayOffset(-2) },
    { id: id(), helper_id: 'tom', stage: 'applied', note: 'Application received', decided_by: null, created_at: dayOffset(-1) },
  ]

  return {
    me: null, profiles, orgs: [org], requests, visits, ratings, screening,
    links: [{ caregiver_id: 'dana', senior_id: 'margaret' }],
  }
}

function load(): DB {
  const raw = localStorage.getItem(KEY)
  if (raw) { try { return JSON.parse(raw) } catch { /* fall through */ } }
  const db = seed()
  localStorage.setItem(KEY, JSON.stringify(db))
  return db
}

export function makeDemoApi(): Api {
  let db = load()
  const listeners = new Set<() => void>()
  const save = () => localStorage.setItem(KEY, JSON.stringify(db))
  const notify = () => listeners.forEach((l) => l())
  const delay = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 60))
  const me = () => {
    const p = db.profiles.find((x) => x.id === db.me)
    if (!p) throw new Error('Please sign in again')
    return p
  }
  const caresFor = (senior: string) => db.links.some((l) => l.caregiver_id === db.me && l.senior_id === senior)
  const inMyOrg = (personId: string) => {
    const m = me(); const p = db.profiles.find((x) => x.id === personId)
    return m.role === 'org_admin' && !!m.org_id && p?.org_id === m.org_id
  }
  const canSeeSenior = (senior: string) => {
    const m = me()
    return m.id === senior || caresFor(senior) || m.role === 'admin' || inMyOrg(senior)
  }

  return {
    mode: 'demo',

    async currentProfile() { return delay(db.profiles.find((p) => p.id === db.me) ?? null) },
    onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb) },
    async signIn(email) {
      const p = db.profiles.find((x) => x.email?.toLowerCase() === email.trim().toLowerCase())
      if (!p) throw new Error('No demo account with that email. Pick one of the sample people below.')
      db.me = p.id; save(); notify()
    },
    async signUp({ email, full_name, role, city }) {
      if (db.profiles.some((p) => p.email?.toLowerCase() === email.toLowerCase())) throw new Error('That email is already registered')
      const p = person({ id: id(), role, full_name, city, email, screening_stage: role === 'helper' ? 'applied' : null })
      db.profiles.push(p)
      if (role === 'helper') db.screening.push({ id: id(), helper_id: p.id, stage: 'applied', note: 'Application received', decided_by: null, created_at: now() })
      db.me = p.id; save(); notify()
      return { needsEmailConfirm: false }
    },
    async signOut() { db.me = null; save(); notify() },
    async demoAccounts() { return delay(db.profiles) },
    async signInAs(pid) { db.me = pid; save(); notify() },
    async resetDemo() { localStorage.removeItem(KEY); db = load(); notify() },

    async updateMyProfile(patch) {
      Object.assign(me(), patch); save(); notify()
    },
    async listProfiles() { me(); return delay(db.profiles) },
    async helperStats() {
      return delay(db.profiles.filter((p) => p.role === 'helper').map((h) => {
        const rs = db.ratings.filter((r) => r.helper_id === h.id)
        return {
          helper_id: h.id,
          avg_stars: rs.length ? Math.round((rs.reduce((a, r) => a + r.stars, 0) / rs.length) * 100) / 100 : null,
          rating_count: rs.length,
          visit_count: db.visits.filter((v) => v.helper_id === h.id && v.status === 'completed').length,
        }
      }))
    },
    async mySeniors() {
      const ids = db.links.filter((l) => l.caregiver_id === db.me).map((l) => l.senior_id)
      return delay(db.profiles.filter((p) => ids.includes(p.id)))
    },
    async linkSenior(email) {
      if (me().role !== 'family') throw new Error('Only family accounts can link a senior')
      const s = db.profiles.find((p) => p.role === 'senior' && p.email?.toLowerCase() === email.trim().toLowerCase())
      if (!s) throw new Error('No senior account with that email')
      if (!caresFor(s.id)) db.links.push({ caregiver_id: me().id, senior_id: s.id })
      save(); notify()
    },

    async listRequests() {
      const m = me()
      const approved = m.role === 'helper' && m.screening_stage === 'approved'
      return delay(db.requests
        .filter((r) => canSeeSenior(r.senior_id) || r.created_by === m.id || r.helper_id === m.id ||
          (r.status === 'open' && approved && (!r.preferred_helper_id || r.preferred_helper_id === m.id)))
        .sort((a, b) => a.starts_on.localeCompare(b.starts_on)))
    },
    async createRequest(input) {
      const m = me()
      if (input.senior_id !== m.id && !caresFor(input.senior_id)) throw new Error('You can only post for yourself or a senior you care for')
      if (input.schedule === 'routine' && !input.days_of_week.length) throw new Error('Pick at least one day of the week')
      const r: HelpRequest = { ...input, id: id(), created_by: m.id, helper_id: null, status: 'open', created_at: now() }
      db.requests.push(r); save(); notify()
      return r
    },
    async cancelRequest(rid) {
      const r = db.requests.find((x) => x.id === rid)
      if (!r || !(canSeeSenior(r.senior_id))) throw new Error('Request not found')
      r.status = 'cancelled'
      db.visits.filter((v) => v.request_id === rid && v.status === 'scheduled').forEach((v) => { v.status = 'cancelled' })
      save(); notify()
    },
    async acceptRequest(rid) {
      const m = me()
      if (m.role !== 'helper' || m.screening_stage !== 'approved') throw new Error('Only screened, approved helpers can accept requests')
      const r = db.requests.find((x) => x.id === rid)
      if (!r || r.status !== 'open') throw new Error('This request is no longer open')
      if (r.preferred_helper_id && r.preferred_helper_id !== m.id) throw new Error('This request was sent to a different helper')
      r.helper_id = m.id; r.status = 'matched'
      for (const d of visitDates(r)) {
        db.visits.push({ id: id(), request_id: r.id, senior_id: r.senior_id, helper_id: m.id,
          starts_at: new Date(`${d}T${r.start_time}:00`).toISOString(), duration_minutes: r.duration_minutes,
          status: 'scheduled', completed_at: null })
      }
      save(); notify()
    },
    async listVisits() {
      const m = me()
      return delay(db.visits.filter((v) => v.helper_id === m.id || canSeeSenior(v.senior_id))
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at)))
    },
    async completeVisit(vid) {
      const m = me()
      const v = db.visits.find((x) => x.id === vid)
      if (!v || v.status !== 'scheduled' || !(v.helper_id === m.id || v.senior_id === m.id || caresFor(v.senior_id))) throw new Error('Visit not found or already closed')
      v.status = 'completed'; v.completed_at = now()
      const r = db.requests.find((x) => x.id === v.request_id)
      if (r && !db.visits.some((x) => x.request_id === r.id && x.status === 'scheduled')) r.status = 'completed'
      save(); notify()
    },

    async listRatings() {
      const m = me()
      return delay(db.ratings.filter((r) => r.helper_id === m.id || r.rated_by === m.id || canSeeSenior(r.senior_id)))
    },
    async rateVisit({ visit_id, stars, tags, comment }) {
      const m = me()
      const v = db.visits.find((x) => x.id === visit_id)
      if (!v || v.status !== 'completed') throw new Error('You can rate a visit once it’s finished')
      if (v.senior_id !== m.id && !caresFor(v.senior_id)) throw new Error('Only the senior or their family can rate this visit')
      if (db.ratings.some((r) => r.visit_id === visit_id)) throw new Error('This visit already has a rating')
      db.ratings.push({ id: id(), visit_id, senior_id: v.senior_id, helper_id: v.helper_id, rated_by: m.id,
        stars, tags, comment: comment || null, flagged: stars <= 2, created_at: now() })
      save(); notify()
    },

    async screeningEvents(helperId) {
      const m = me()
      return delay(db.screening
        .filter((e) => (m.role === 'admin' || e.helper_id === m.id) && (!helperId || e.helper_id === helperId))
        .sort((a, b) => a.created_at.localeCompare(b.created_at)))
    },
    async advanceScreening(helperId, stage, note) {
      if (me().role !== 'admin') throw new Error('Only an admin can screen helpers')
      const h = db.profiles.find((p) => p.id === helperId && p.role === 'helper')
      if (!h) throw new Error('Helper not found')
      h.screening_stage = stage
      db.screening.push({ id: id(), helper_id: helperId, stage, note, decided_by: me().id, created_at: now() })
      save(); notify()
    },

    async myOrganization() {
      const m = me()
      return delay(db.orgs.find((o) => o.id === m.org_id) ?? null)
    },
    async joinOrganization(code) {
      const o = db.orgs.find((x) => x.join_code === code.trim().toUpperCase())
      if (!o) throw new Error('No organization with that code')
      me().org_id = o.id; save(); notify()
    },
  }
}
