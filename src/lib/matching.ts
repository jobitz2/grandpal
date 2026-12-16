import type { HelperStats, Profile } from './types'

export interface Match {
  helper: Profile
  score: number // 0–100
  shared: string[] // shared interests
  offersService: boolean
  sameCity: boolean
  stats?: HelperStats
}

/**
 * Score a screened helper for a senior, Match.com style: shared interests carry most of the weight,
 * then whether they offer the service asked for, then town, then their track record.
 *
 *   interests  50  (share of the senior's interests the helper also has, with a bonus per overlap)
 *   service    25
 *   same city  10
 *   rating     15  (average stars, pulled toward 4.0 until a helper has 5 ratings)
 */
export function scoreHelper(senior: Profile, helper: Profile, service?: string, stats?: HelperStats): Match {
  const mine = new Set(senior.interests.map((i) => i.toLowerCase()))
  const shared = helper.interests.filter((i) => mine.has(i.toLowerCase()))
  const coverage = mine.size ? shared.length / mine.size : 0
  const interestPts = Math.min(50, coverage * 40 + shared.length * 4)

  const offersService = service ? helper.services.includes(service) : true
  const servicePts = service ? (offersService ? 25 : 0) : 25

  const sameCity = !!senior.city && !!helper.city &&
    senior.city.trim().toLowerCase() === helper.city.trim().toLowerCase()
  const cityPts = sameCity ? 10 : 0

  const n = stats?.rating_count ?? 0
  const avg = stats?.avg_stars ?? 4
  const smoothed = (avg * n + 4 * Math.max(0, 5 - n)) / Math.max(5, n)
  const ratingPts = (smoothed / 5) * 15

  return {
    helper,
    score: Math.round(interestPts + servicePts + cityPts + ratingPts),
    shared,
    offersService,
    sameCity,
    stats,
  }
}

export function rankHelpers(
  senior: Profile, helpers: Profile[], stats: HelperStats[], service?: string,
): Match[] {
  const byId = new Map(stats.map((s) => [s.helper_id, s]))
  return helpers
    .filter((h) => h.role === 'helper' && h.screening_stage === 'approved')
    .map((h) => scoreHelper(senior, h, service, byId.get(h.id)))
    .filter((m) => m.offersService)
    .sort((a, b) => b.score - a.score)
}
