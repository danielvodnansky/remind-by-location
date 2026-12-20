import { describe, expect, it } from 'vitest'
import { TasksClient } from '../src/tasks-client.js'

interface Call {
  url: string
  method: string
  body?: string
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('TasksClient mapping', () => {
  it('lists open tasks, writes location into notes and queues test_ring', async () => {
    const calls: Call[] = []
    const store = new Map<string, { id: string; title: string; notes: string; status: 'needsAction' | 'completed' }>()
    store.set('task-1', {
      id: 'task-1',
      title: 'Mléko',
      notes: 'Večer',
      status: 'needsAction',
    })

    const fetchImpl: typeof fetch = async (input, init) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      const body = typeof init?.body === 'string' ? init.body : init?.body?.toString()
      calls.push({ url, method, body })

      if (url.includes('oauth2.googleapis.com/token')) {
        return jsonResponse({ access_token: 'access', expires_in: 3600 })
      }
      if (method === 'GET' && url.includes('/tasks?')) {
        return jsonResponse({ items: [...store.values()] })
      }
      const taskMatch = url.match(/\/tasks\/([^/?]+)$/)
      if (method === 'GET' && taskMatch) {
        return jsonResponse(store.get(decodeURIComponent(taskMatch[1] ?? '')))
      }
      if (method === 'PATCH' && taskMatch) {
        const id = decodeURIComponent(taskMatch[1] ?? '')
        const current = store.get(id)!
        const patch = JSON.parse(String(init?.body ?? '{}')) as Partial<typeof current>
        const next = { ...current, ...patch }
        store.set(id, next)
        return jsonResponse(next)
      }
      if (method === 'POST' && url.endsWith('/tasks')) {
        const payload = JSON.parse(String(init?.body ?? '{}')) as { title: string; notes?: string }
        const created = {
          id: `task-${store.size + 1}`,
          title: payload.title,
          notes: payload.notes ?? '',
          status: 'needsAction' as const,
        }
        store.set(created.id, created)
        return jsonResponse(created)
      }
      return jsonResponse({ error: 'unhandled' }, 500)
    }

    const client = new TasksClient({
      clientId: 'client',
      refreshToken: 'refresh',
      fetchImpl,
    })

    const open = await client.listOpen()
    expect(open).toHaveLength(1)
    expect(open[0]?.title).toBe('Mléko')

    const located = await client.setLocation({
      googleTaskId: 'task-1',
      lat: 50.0875,
      lng: 14.4213,
      radiusM: 150,
      label: 'Albert',
    })
    expect(located.location?.label).toBe('Albert')
    expect(store.get('task-1')?.notes).toContain('<!--rbl:v1 ')
    expect(store.get('task-1')?.notes).toContain('Večer')

    const created = await client.create({ title: 'Nový' })
    expect(created.title).toBe('Nový')

    const queued = await client.enqueueTestRing('Zkušební připomínka')
    expect(queued.queued).toBe(true)
    const control = [...store.values()].find(item => item.title === '__rbl_control__')
    expect(control?.notes).toContain('"cmd":"test_ring"')

    await client.complete('task-1')
    expect(store.get('task-1')?.status).toBe('completed')
    expect(calls.some(call => call.url.includes('oauth2.googleapis.com/token'))).toBe(true)
  })
})
