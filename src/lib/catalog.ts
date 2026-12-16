import type { ScreeningStage } from './types'

export const SERVICES = [
  { id: 'companionship', label: 'Company and conversation', icon: '☕' },
  { id: 'rides', label: 'Rides to appointments', icon: '🚗' },
  { id: 'errands', label: 'Groceries and errands', icon: '🛒' },
  { id: 'housekeeping', label: 'Light housekeeping', icon: '🧹' },
  { id: 'meals', label: 'Meal prep', icon: '🍲' },
  { id: 'tech', label: 'Tech help', icon: '📱' },
  { id: 'yard', label: 'Yard work', icon: '🌿' },
  { id: 'walks', label: 'Walks and exercise', icon: '🚶' },
] as const

export type ServiceId = (typeof SERVICES)[number]['id']

export const serviceLabel = (id: string) => SERVICES.find((s) => s.id === id)?.label ?? id
export const serviceIcon = (id: string) => SERVICES.find((s) => s.id === id)?.icon ?? '•'

export const INTERESTS = [
  'Gardening', 'Baseball', 'Cooking', 'Baking', 'Card games', 'Crosswords', 'Chess',
  'Reading', 'History', 'Old movies', 'Jazz', 'Classical music', 'Birdwatching', 'Knitting',
  'Travel stories', 'Faith', 'Fishing', 'Cars', 'Painting', 'Photography', 'Dogs', 'Cats',
  'Football', 'Golf', 'Dancing', 'Woodworking', 'Puzzles', 'Board games',
]

export const SCREENING_STEPS: { stage: ScreeningStage; label: string; detail: string }[] = [
  { stage: 'applied', label: 'Application', detail: 'Profile, services and availability sent in.' },
  { stage: 'identity', label: 'ID check', detail: 'Government photo ID matched to a selfie.' },
  { stage: 'background', label: 'Background check', detail: 'Criminal and sex-offender registry search.' },
  { stage: 'references', label: 'References', detail: 'Two references contacted by our team.' },
  { stage: 'interview', label: 'Interview', detail: 'A video call with a Grandpal screener.' },
  { stage: 'approved', label: 'Approved', detail: 'Can accept requests and appear in matches.' },
]

export const nextStage = (s: ScreeningStage | null): ScreeningStage | null => {
  const order = SCREENING_STEPS.map((x) => x.stage)
  if (!s || s === 'rejected' || s === 'approved') return null
  return order[order.indexOf(s) + 1] ?? null
}

export const RATING_TAGS = [
  'On time', 'Friendly', 'Patient', 'Great conversation', 'Went above and beyond', 'Careful driver',
  'Late', 'Rushed', 'Didn’t finish the task',
]

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const ROLE_LABEL: Record<string, string> = {
  senior: 'Senior',
  family: 'Family or caregiver',
  helper: 'Helper',
  admin: 'Screener (admin)',
  org_admin: 'Organization',
}
