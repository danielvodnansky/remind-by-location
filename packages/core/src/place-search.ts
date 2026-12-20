export interface PlaceSearchHit {
  lat: number
  lng: number
  label: string
}

export function nominatimSearchUrl(query: string): string {
  const params = new URLSearchParams({
    q: query.trim(),
    format: 'json',
    limit: '1',
    'accept-language': 'cs',
  })
  return `https://nominatim.openstreetmap.org/search?${params.toString()}`
}

export function parseNominatimHit(payload: unknown): PlaceSearchHit | null {
  if (!Array.isArray(payload) || payload.length === 0) return null
  const first = payload[0] as { lat?: unknown; lon?: unknown; display_name?: unknown; name?: unknown }
  const lat = Number(first.lat)
  const lng = Number(first.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  const label = String(first.name || first.display_name || '').trim()
  return { lat, lng, label }
}
