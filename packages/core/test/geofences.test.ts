import { describe, expect, it } from 'vitest'
import { selectGeofences, visibleCompletedTasks, visibleOpenTasks } from '../src/geofences.js'
import type { AppTask, GoogleTask } from '../src/types.js'

function task(partial: Partial<AppTask> & Pick<AppTask, 'googleTaskId' | 'title'>): AppTask {
  return {
    notes: '',
    status: 'needsAction',
    location: { lat: 50, lng: 14, radiusM: 150, label: 'Místo' },
    ...partial,
  }
}

describe('geofence selection', () => {
  it('keeps at most 100 unfinished located tasks sorted by due then title', () => {
    const tasks: AppTask[] = []
    for (let i = 0; i < 120; i += 1) {
      tasks.push(task({
        googleTaskId: `id-${i}`,
        title: `Úkol ${String(i).padStart(3, '0')}`,
        due: i < 10 ? undefined : `2026-12-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
      }))
    }
    tasks.push(task({
      googleTaskId: 'done',
      title: 'Hotovo',
      status: 'completed',
    }))
    tasks.push(task({
      googleTaskId: 'noloc',
      title: 'Bez místa',
      location: null,
    }))

    const selected = selectGeofences(tasks)
    expect(selected).toHaveLength(100)
    expect(selected.some(item => item.googleTaskId === 'done')).toBe(false)
    expect(selected.some(item => item.googleTaskId === 'noloc')).toBe(false)
    const dues = selected.map(item => tasks.find(taskItem => taskItem.googleTaskId === item.googleTaskId)?.due)
    const firstUndefined = dues.findIndex(due => !due)
    if (firstUndefined !== -1) {
      expect(dues.slice(firstUndefined).every(due => !due)).toBe(true)
    }
  })

  it('hides the control task from the visible list', () => {
    const raw: GoogleTask[] = [
      { id: '1', title: 'Nákup', status: 'needsAction', notes: '' },
      { id: '2', title: '__rbl_control__', status: 'needsAction', notes: '{"cmd":"test_ring","title":"X","nonce":"n"}' },
    ]
    expect(visibleOpenTasks(raw).map(item => item.googleTaskId)).toEqual(['1'])
  })

  it('lists completed tasks separately from open tasks', () => {
    const raw: GoogleTask[] = [
      { id: '1', title: 'Otevřený', status: 'needsAction', notes: '' },
      { id: '2', title: 'Hotový', status: 'completed', notes: '' },
      { id: '3', title: '__rbl_control__', status: 'completed', notes: '' },
    ]
    expect(visibleCompletedTasks(raw).map(item => item.googleTaskId)).toEqual(['2'])
  })
})
