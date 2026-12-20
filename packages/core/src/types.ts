export type TaskStatus = 'needsAction' | 'completed'

export interface TaskLocation {
  lat: number
  lng: number
  radiusM: number
  label: string
  minAlertAt?: string
}

export interface GoogleTask {
  id: string
  title: string
  notes?: string
  status: TaskStatus
  due?: string
  updated?: string
  hidden?: boolean
  deleted?: boolean
}

export interface AppTask {
  googleTaskId: string
  title: string
  notes: string
  status: TaskStatus
  due?: string
  location: TaskLocation | null
}

export interface GeofencePayload {
  googleTaskId: string
  title: string
  latitude: number
  longitude: number
  radiusM: number
  earliestAlertEpochMs: number | null
}

export interface TestRingCommand {
  cmd: 'test_ring'
  title: string
  nonce: string
}

export const CONTROL_TASK_TITLE = '__rbl_control__'
export const DEFAULT_RADIUS_M = 150
export const MIN_RADIUS_M = 100
export const MAX_RADIUS_M = 500
export const MAX_GEOFENCES = 100
export const DEFAULT_MAP_CENTER = { lat: 50.0875, lng: 14.4213 }
