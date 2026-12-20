import { CONTROL_TASK_TITLE, type GoogleTask, type TestRingCommand } from './types.js'
import { isControlTask } from './geofences.js'

export function encodeTestRing(title: string, nonce = crypto.randomUUID()): string {
  const command: TestRingCommand = {
    cmd: 'test_ring',
    title: title.slice(0, 120) || 'Zkušební připomínka',
    nonce,
  }
  return JSON.stringify(command)
}

export function parseTestRing(notes: string | undefined | null): TestRingCommand | null {
  if (!notes) return null
  try {
    const parsed = JSON.parse(notes) as Partial<TestRingCommand>
    if (parsed.cmd !== 'test_ring' || typeof parsed.nonce !== 'string' || !parsed.nonce) {
      return null
    }
    return {
      cmd: 'test_ring',
      title: typeof parsed.title === 'string' && parsed.title ? parsed.title.slice(0, 120) : 'Zkušební připomínka',
      nonce: parsed.nonce,
    }
  } catch {
    return null
  }
}

export function findControlTask(tasks: GoogleTask[]): GoogleTask | undefined {
  return tasks.find(task => isControlTask(task) && !task.deleted)
}

export function controlTaskTitle(): string {
  return CONTROL_TASK_TITLE
}
