const DATE_ONLY_DUE = /^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.0+)?Z)?$/

export function parseInstantMs(value: string | undefined | null): number | null {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : null
}

export function normalizeMinAlertAt(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined
  const ms = parseInstantMs(value.trim())
  if (ms == null) return undefined
  return new Date(ms).toISOString()
}

export function googleDueEarliestMs(due: string | undefined | null): number | null {
  if (!due) return null
  const trimmed = due.trim()
  const dateOnly = trimmed.match(DATE_ONLY_DUE)
  if (dateOnly) {
    const [year, month, day] = dateOnly[1].split('-').map(Number)
    return new Date(year, month - 1, day, 0, 0, 0, 0).getTime()
  }
  return parseInstantMs(trimmed)
}

export function resolveEarliestAlertMs(task: {
  due?: string
  location?: { minAlertAt?: string } | null
}): number | null {
  const dueMs = googleDueEarliestMs(task.due)
  if (dueMs != null) return dueMs
  return parseInstantMs(task.location?.minAlertAt)
}

export function mayRingAt(nowMs: number, earliestMs: number | null): boolean {
  return earliestMs == null || nowMs >= earliestMs
}
