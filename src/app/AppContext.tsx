import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../lib'
import type { Api } from '../lib/api'
import type { HelperStats, HelpRequest, Profile, Rating, Visit } from '../lib/types'

interface Ctx {
  api: Api
  me: Profile | null
  loading: boolean
  version: number
  reload: () => void
  toast: (msg: string, err?: boolean) => void
  /** run a change, show a message, refresh every screen */
  act: (fn: () => Promise<unknown>, okMsg?: string) => Promise<boolean>
}

const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  const [note, setNote] = useState<{ msg: string; err: boolean } | null>(null)

  // Re-read who is signed in first, then bump the version, so no screen reloads with a stale user.
  const reload = useCallback(() => {
    api.currentProfile().catch(() => null).then((p) => {
      setMe(p); setLoading(false); setVersion((v) => v + 1)
    })
  }, [])
  useEffect(() => api.onAuthChange(reload), [reload])
  useEffect(() => { reload() }, [reload])

  const toast = useCallback((msg: string, err = false) => {
    setNote({ msg, err })
    window.setTimeout(() => setNote(null), err ? 6000 : 3500)
  }, [])

  const act = useCallback(async (fn: () => Promise<unknown>, okMsg?: string) => {
    try {
      await fn()
      if (okMsg) toast(okMsg)
      reload()
      return true
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong', true)
      return false
    }
  }, [toast, reload])

  const value = useMemo(() => ({ api, me, loading, version, reload, toast, act }), [me, loading, version, reload, toast, act])
  return (
    <AppCtx.Provider value={value}>
      {children}
      {note && <div className={'toast' + (note.err ? ' err' : '')} role={note.err ? 'alert' : 'status'}>{note.msg}</div>}
    </AppCtx.Provider>
  )
}

export function useApp() {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}

export interface World {
  profiles: Profile[]
  byId: Map<string, Profile>
  requests: HelpRequest[]
  visits: Visit[]
  ratings: Rating[]
  stats: HelperStats[]
  statsById: Map<string, HelperStats>
}

/** Everything the signed-in person can see, reloaded after each change. */
export function useWorld(): World | null {
  const { api, me, version } = useApp()
  const [w, setW] = useState<World | null>(null)
  useEffect(() => {
    if (!me) return
    let live = true
    Promise.all([api.listProfiles(), api.listRequests(), api.listVisits(), api.listRatings(), api.helperStats()])
      .then(([profiles, requests, visits, ratings, stats]) => {
        if (!live) return
        setW({ profiles, byId: new Map(profiles.map((p) => [p.id, p])), requests, visits, ratings, stats,
          statsById: new Map(stats.map((s) => [s.helper_id, s])) })
      })
      .catch(() => { /* signed out mid-load; the next profile refresh clears the screen */ })
    return () => { live = false }
  }, [api, me, version])
  return w
}
