import { describe, expect, it } from 'vitest'
import { googleDueEarliestMs, mayRingAt, resolveEarliestAlertMs } from '../src/alert-time.js'
import { selectGeofences } from '../src/geofences.js'
import type { AppTask } from '../src/types.js'

describe('earliest alert time', () => {
  it('uses Google due when the task has a due value', () => {
    const due = '2026-12-21T00:00:00.000Z'
    const earliest = resolveEarliestAlertMs({
      due,
      location: { minAlertAt: '2026-12-20T08:00:00.000Z' },
    })
    expect(earliest).toBe(googleDueEarliestMs(due))
    expect(earliest).toBe(new Date(2026, 11, 21, 0, 0, 0, 0).getTime())
  })

  it('uses the task minimum time when Google due is missing', () => {
    const minAlertAt = '2026-12-21T09:30:00.000Z'
    expect(resolveEarliestAlertMs({
      location: { minAlertAt },
    })).toBe(Date.parse(minAlertAt))
  })

  it('does not ring before the earliest time', () => {
    const earliest = Date.parse('2026-12-21T09:30:00.000Z')
    expect(mayRingAt(earliest - 1, earliest)).toBe(false)
    expect(mayRingAt(earliest, earliest)).toBe(true)
    expect(mayRingAt(earliest + 1, null)).toBe(true)
  })

  it('puts the resolved earliest time on the geofence payload', () => {
    const tasks: AppTask[] = [{
      googleTaskId: 'a',
      title: 'Lékárna',
      notes: '',
      status: 'needsAction',
      location: {
        lat: 50,
        lng: 14,
        radiusM: 150,
        label: 'Lékárna',
        minAlertAt: '2026-12-21T09:30:00.000Z',
      },
    }]
    expect(selectGeofences(tasks)[0]?.earliestAlertEpochMs).toBe(Date.parse('2026-12-21T09:30:00.000Z'))
  })
})
