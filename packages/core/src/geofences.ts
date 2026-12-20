import { resolveEarliestAlertMs } from './alert-time.js'
import { parseLocationBlock } from './notes.js'
import {
  CONTROL_TASK_TITLE,
  MAX_GEOFENCES,
  type AppTask,
  type GeofencePayload,
  type GoogleTask,
} from './types.js'

export function isControlTask(task: Pick<GoogleTask, 'title'>): boolean {
  return (task.title ?? '').trim() === CONTROL_TASK_TITLE
}

export function toAppTask(task: GoogleTask): AppTask {
  const parsed = parseLocationBlock(task.notes)
  return {
    googleTaskId: task.id,
    title: task.title || 'Bez názvu',
    notes: parsed.text,
    status: task.status === 'completed' ? 'completed' : 'needsAction',
    due: task.due,
    location: parsed.location,
  }
}

export function visibleOpenTasks(tasks: GoogleTask[]): AppTask[] {
  return tasks
    .filter(task => !task.deleted && !task.hidden && task.status !== 'completed' && !isControlTask(task))
    .map(toAppTask)
}

export function visibleCompletedTasks(tasks: GoogleTask[]): AppTask[] {
  return tasks
    .filter(task => !task.deleted && !task.hidden && task.status === 'completed' && !isControlTask(task))
    .map(toAppTask)
}

export function visibleTasks(tasks: GoogleTask[]): AppTask[] {
  return [...visibleOpenTasks(tasks), ...visibleCompletedTasks(tasks)]
}

function dueValue(due: string | undefined): number {
  if (!due) return Number.POSITIVE_INFINITY
  const value = Date.parse(due)
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY
}

export function selectGeofences(tasks: AppTask[], limit = MAX_GEOFENCES): GeofencePayload[] {
  return tasks
    .filter(task => task.status !== 'completed' && task.location)
    .slice()
    .sort((a, b) => {
      const dueDiff = dueValue(a.due) - dueValue(b.due)
      if (dueDiff !== 0) return dueDiff
      return a.title.localeCompare(b.title, 'cs')
    })
    .slice(0, limit)
    .map(task => ({
      googleTaskId: task.googleTaskId,
      title: task.title,
      latitude: task.location!.lat,
      longitude: task.location!.lng,
      radiusM: task.location!.radiusM,
      earliestAlertEpochMs: resolveEarliestAlertMs(task),
    }))
}

export function validateGeofence(input: GeofencePayload): string | null {
  if (!input.googleTaskId.trim()) return 'Chybí googleTaskId'
  if (input.latitude < -90 || input.latitude > 90) return 'Neplatná zeměpisná šířka'
  if (input.longitude < -180 || input.longitude > 180) return 'Neplatná zeměpisná délka'
  if (input.radiusM < 100 || input.radiusM > 500) return 'Poloměr musí být 100–500 m'
  return null
}
