import { normalizeMinAlertAt } from './alert-time.js'
import {
  DEFAULT_RADIUS_M,
  MAX_RADIUS_M,
  MIN_RADIUS_M,
  type TaskLocation,
} from './types.js'

const BLOCK_RE = /<!--rbl:v1\s+(\{[\s\S]*?\})\s*-->/

export function clampRadius(radiusM: number): number {
  if (!Number.isFinite(radiusM)) return DEFAULT_RADIUS_M
  return Math.min(MAX_RADIUS_M, Math.max(MIN_RADIUS_M, Math.round(radiusM)))
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

export function parseLocationBlock(notes: string | undefined | null): {
  text: string
  location: TaskLocation | null
} {
  const raw = notes ?? ''
  const match = raw.match(BLOCK_RE)
  if (!match) {
    return { text: raw.trimEnd(), location: null }
  }

  const text = raw.replace(BLOCK_RE, '').replace(/\n{3,}/g, '\n\n').trim()
  try {
    const parsed = JSON.parse(match[1] ?? '') as Partial<TaskLocation>
    const lat = Number(parsed.lat)
    const lng = Number(parsed.lng)
    const radiusM = clampRadius(Number(parsed.radiusM ?? DEFAULT_RADIUS_M))
    const label = typeof parsed.label === 'string' ? parsed.label.slice(0, 120) : ''
    const minAlertAt = normalizeMinAlertAt(parsed.minAlertAt)
    if (!isValidCoordinate(lat, lng)) {
      return { text, location: null }
    }
    return { text, location: minAlertAt ? { lat, lng, radiusM, label, minAlertAt } : { lat, lng, radiusM, label } }
  } catch {
    return { text, location: null }
  }
}

export function writeLocationBlock(userText: string, location: TaskLocation | null): string {
  const text = parseLocationBlock(userText).text.trim()
  if (!location) return text
  if (!isValidCoordinate(location.lat, location.lng)) {
    throw new Error('Neplatné souřadnice')
  }
  const minAlertAt = normalizeMinAlertAt(location.minAlertAt)
  const payload = {
    lat: location.lat,
    lng: location.lng,
    radiusM: clampRadius(location.radiusM),
    label: (location.label ?? '').slice(0, 120),
    ...(minAlertAt ? { minAlertAt } : {}),
  }
  const block = `<!--rbl:v1 ${JSON.stringify(payload)} -->`
  return text ? `${text}\n\n${block}` : block
}

export function stripLocationBlock(notes: string | undefined | null): string {
  return parseLocationBlock(notes).text
}
