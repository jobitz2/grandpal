import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Api } from './api'
import type { HelperStats, HelpRequest, Organization, Profile, Rating, ScreeningEvent, Visit } from './types'

export function makeSupabaseApi(url: string, anonKey: string): Api {
  const sb: SupabaseClient = createClient(url, anonKey)

  const uid = async () => {
    const { data } = await sb.auth.getUser()
    if (!data.user) throw new Error('Please sign in again')
    return data.user.id
  }
  const check = <R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> => {
    if (res.error) throw new Error(res.error.message)
    return res.data as NonNullable<R['data']>
  }

  return {
    mode: 'supabase',

    async currentProfile() {
      const { data } = await sb.auth.getUser()
      if (!data.user) return null
      const p = check(await sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle())
      return p ? { ...(p as Profile), email: data.user.email } : null
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange(() => cb())
      return () => data.subscription.unsubscribe()
    },
    async signIn(email, password) {
      check(await sb.auth.signInWithPassword({ email, password }))
    },
    async signUp({ email, password, full_name, role, city }) {
      const data = check(await sb.auth.signUp({
        email, password,
        options: { data: { full_name, role, city }, emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
      }))
      return { needsEmailConfirm: !data.session }
    },
    async signOut() {
      await sb.auth.signOut()
    },

    async updateMyProfile(patch) {
      check(await sb.from('profiles').update(patch).eq('id', await uid()))
    },
    async listProfiles() {
      return check(await sb.from('profiles').select('*')) as Profile[]
    },
    async helperStats() {
      const rows = check(await sb.rpc('helper_stats')) as HelperStats[]
      return rows.map((r) => ({ ...r, avg_stars: r.avg_stars == null ? null : Number(r.avg_stars),
        rating_count: Number(r.rating_count), visit_count: Number(r.visit_count) }))
    },
    async mySeniors() {
      const me = await uid()
      const links = check(await sb.from('caregiver_links').select('senior_id').eq('caregiver_id', me)) as { senior_id: string }[]
      if (!links.length) return []
      return check(await sb.from('profiles').select('*').in('id', links.map((l) => l.senior_id))) as Profile[]
    },
    async linkSenior(email) {
      check(await sb.rpc('link_senior', { senior_email: email }))
    },

    async listRequests() {
      return check(await sb.from('help_requests').select('*').order('starts_on')) as HelpRequest[]
    },
    async createRequest(r) {
      const row = check(await sb.from('help_requests')
        .insert({ ...r, created_by: await uid(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }).select().single())
      return row as HelpRequest
    },
    async cancelRequest(id) {
      check(await sb.from('help_requests').update({ status: 'cancelled' }).eq('id', id))
    },
    async acceptRequest(id) {
      check(await sb.rpc('accept_request', { req: id }))
    },
    async listVisits() {
      return check(await sb.from('visits').select('*').order('starts_at')) as Visit[]
    },
    async completeVisit(id) {
      check(await sb.rpc('complete_visit', { v: id }))
    },

    async listRatings() {
      return check(await sb.from('ratings').select('*').order('created_at', { ascending: false })) as Rating[]
    },
    async rateVisit({ visit_id, stars, tags, comment }) {
      const v = check(await sb.from('visits').select('senior_id, helper_id').eq('id', visit_id).single()) as
        { senior_id: string; helper_id: string }
      check(await sb.from('ratings').insert({
        visit_id, stars, tags, comment: comment || null,
        senior_id: v.senior_id, helper_id: v.helper_id, rated_by: await uid(),
      }))
    },

    async screeningEvents(helperId) {
      let q = sb.from('screening_events').select('*').order('created_at')
      if (helperId) q = q.eq('helper_id', helperId)
      return check(await q) as ScreeningEvent[]
    },
    async advanceScreening(helper, stage, note) {
      check(await sb.rpc('advance_screening', { helper, stage, note }))
    },

    async myOrganization() {
      const me = (await this.currentProfile()) as Profile | null
      if (!me?.org_id) return null
      return check(await sb.from('organizations').select('*').eq('id', me.org_id).maybeSingle()) as Organization
    },
    async joinOrganization(code) {
      check(await sb.rpc('join_org', { code }))
    },
  }
}
