export type Role = 'senior' | 'family' | 'helper' | 'admin' | 'org_admin'
export type ScreeningStage =
  | 'applied' | 'identity' | 'background' | 'references' | 'interview' | 'approved' | 'rejected'
export type RequestStatus = 'open' | 'matched' | 'completed' | 'cancelled'
export type ScheduleKind = 'once' | 'routine'
export type VisitStatus = 'scheduled' | 'completed' | 'missed' | 'cancelled'

export interface Profile {
  id: string
  role: Role
  full_name: string
  city: string | null
  bio: string | null
  interests: string[]
  services: string[]
  org_id: string | null
  screening_stage: ScreeningStage | null
  email?: string
}

export interface HelperStats {
  helper_id: string
  avg_stars: number | null
  rating_count: number
  visit_count: number
}

export interface HelpRequest {
  id: string
  senior_id: string
  created_by: string
  service: string
  details: string
  schedule: ScheduleKind
  starts_on: string // YYYY-MM-DD
  start_time: string // HH:MM
  duration_minutes: number
  days_of_week: number[]
  end_on: string | null
  timezone?: string
  preferred_helper_id: string | null
  helper_id: string | null
  status: RequestStatus
  created_at: string
}

export type NewRequest = Pick<
  HelpRequest,
  'senior_id' | 'service' | 'details' | 'schedule' | 'starts_on' | 'start_time' |
  'duration_minutes' | 'days_of_week' | 'end_on' | 'preferred_helper_id'
>

export interface Visit {
  id: string
  request_id: string
  senior_id: string
  helper_id: string
  starts_at: string
  duration_minutes: number
  status: VisitStatus
  completed_at: string | null
}

export interface Rating {
  id: string
  visit_id: string
  senior_id: string
  helper_id: string
  rated_by: string
  stars: number
  tags: string[]
  comment: string | null
  flagged: boolean
  created_at: string
}

export interface ScreeningEvent {
  id: string
  helper_id: string
  stage: ScreeningStage
  note: string | null
  decided_by: string | null
  created_at: string
}

export interface Organization {
  id: string
  name: string
  city: string | null
  join_code: string
}

export interface SignUpInput {
  email: string
  password: string
  full_name: string
  role: 'senior' | 'family' | 'helper'
  city: string
}
