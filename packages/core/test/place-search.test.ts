import { describe, expect, it } from 'vitest'
import { nominatimSearchUrl, parseNominatimHit } from '../src/place-search.js'

describe('place search', () => {
  it('asks Nominatim in Czech and reads the first hit', () => {
    expect(nominatimSearchUrl(' Brno ')).toContain('accept-language=cs')
    expect(parseNominatimHit([
      { lat: '49.19', lon: '16.61', name: 'Brno', display_name: 'Brno, Česko' },
    ])).toEqual({ lat: 49.19, lng: 16.61, label: 'Brno' })
    expect(parseNominatimHit([])).toBeNull()
  })
})
