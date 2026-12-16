import type {
  HelperStats, HelpRequest, NewRequest, Organization, Profile, Rating, ScreeningEvent,
  ScreeningStage, SignUpInput, Visit,
} from './types'

/**
 * Everything the screens need. Two implementations:
 *  - supabaseApi: real accounts and Postgres with row-level security (supabase/migrations)
 *  - demoApi: the same rules in the browser's localStorage, seeded with sample people,
 *    used when VITE_SUPABASE_URL is not set
 */
export interface Api {
  mode: 'demo' | 'supabase'

  // auth
  currentProfile(): Promise<Profile | null>
  onAuthChange(cb: () => void): () => void
  signIn(email: string, password: string): Promise<void>
  signUp(input: SignUpInput): Promise<{ needsEmailConfirm: boolean }>
  signOut(): Promise<void>
  /** demo only: sample accounts you can step into */
  demoAccounts?(): Promise<Profile[]>
  signInAs?(id: string): Promise<void>
  resetDemo?(): Promise<void>

  // people
  updateMyProfile(patch: Partial<Pick<Profile, 'full_name' | 'city' | 'bio' | 'interests' | 'services'>>): Promise<void>
  listProfiles(): Promise<Profile[]>
  helperStats(): Promise<HelperStats[]>
  mySeniors(): Promise<Profile[]>
  linkSenior(emailOrId: string): Promise<void>

  // requests and visits
  listRequests(): Promise<HelpRequest[]>
  createRequest(r: NewRequest): Promise<HelpRequest>
  cancelRequest(id: string): Promise<void>
  acceptRequest(id: string): Promise<void>
  listVisits(): Promise<Visit[]>
  completeVisit(id: string): Promise<void>

  // ratings
  listRatings(): Promise<Rating[]>
  rateVisit(input: { visit_id: string; stars: number; tags: string[]; comment: string }): Promise<void>

  // screening
  screeningEvents(helperId?: string): Promise<ScreeningEvent[]>
  advanceScreening(helperId: string, stage: ScreeningStage, note: string): Promise<void>

  // organizations
  myOrganization(): Promise<Organization | null>
  joinOrganization(code: string): Promise<void>
}

/** Days a request's visits fall on: the one date, or each chosen weekday until end_on (8 weeks by default). */
export function visitDates(r: Pick<HelpRequest, 'schedule' | 'starts_on' | 'days_of_week' | 'end_on'>): string[] {
  const start = new Date(r.starts_on + 'T00:00:00')
  if (r.schedule === 'once') return [r.starts_on]
  const end = r.end_on ? new Date(r.end_on + 'T00:00:00') : new Date(start.getTime() + 55 * 864e5)
  const out: string[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (r.days_of_week.includes(d.getDay())) out.push(isoDate(d))
  }
  return out
}

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
