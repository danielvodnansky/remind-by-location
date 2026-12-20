import { describe, expect, it } from 'vitest'
import { parseLocationBlock, writeLocationBlock } from '../src/notes.js'

describe('rbl:v1 notes parser', () => {
  it('hides the machine block and keeps user text', () => {
    const notes = 'Koupit mléko\n\n<!--rbl:v1 {"lat":50.0875,"lng":14.4213,"radiusM":150,"label":"Albert"} -->'
    const parsed = parseLocationBlock(notes)
    expect(parsed.text).toBe('Koupit mléko')
    expect(parsed.location).toEqual({
      lat: 50.0875,
      lng: 14.4213,
      radiusM: 150,
      label: 'Albert',
    })
  })

  it('rewrites the block on save and clamps radius', () => {
    const written = writeLocationBlock('Koupit mléko', {
      lat: 50.0875,
      lng: 14.4213,
      radiusM: 90,
      label: 'Albert',
    })
    expect(written.startsWith('Koupit mléko')).toBe(true)
    expect(written).toContain('<!--rbl:v1 ')
    const parsed = parseLocationBlock(written)
    expect(parsed.location?.radiusM).toBe(100)
  })

  it('round-trips the minimum alert time in the same notes block', () => {
    const written = writeLocationBlock('Koupit mléko', {
      lat: 50.0875,
      lng: 14.4213,
      radiusM: 150,
      label: 'Albert',
      minAlertAt: '2026-12-21T09:30:00.000Z',
    })
    expect(written).toContain('"minAlertAt":"2026-12-21T09:30:00.000Z"')
    expect(parseLocationBlock(written).location?.minAlertAt).toBe('2026-12-21T09:30:00.000Z')
  })

  it('returns null location for invalid coordinates', () => {
    const parsed = parseLocationBlock('Text\n\n<!--rbl:v1 {"lat":120,"lng":14,"radiusM":150,"label":"X"} -->')
    expect(parsed.location).toBeNull()
    expect(parsed.text).toBe('Text')
  })
})
