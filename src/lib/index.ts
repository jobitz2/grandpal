import type { Api } from './api'
import { makeDemoApi } from './demoApi'
import { makeSupabaseApi } from './supabaseApi'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const api: Api = url && key ? makeSupabaseApi(url, key) : makeDemoApi()
