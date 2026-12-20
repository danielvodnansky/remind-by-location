import {
  DEFAULT_MAP_CENTER,
  findControlTask,
  parseTestRing,
  selectGeofences,
  visibleTasks,
  parseLocationBlock,
  writeLocationBlock,
  type AppTask,
  type GoogleTask,
  type TaskLocation,
} from '@remind/core'
import { GeofenceBridge } from '~/native/geofence-bridge'
import { TokenStore } from '~/native/token-store'

const LOCAL_KEY = 'rbl.local.tasks.v1'
const NONCE_KEY = 'rbl.lastTestNonce'

interface StoreState {
  items: AppTask[]
  loading: boolean
  error: string | null
  lastSyncAt: string | null
  signedIn: boolean
  query: string
}

function loadLocal(): AppTask[] {
  if (!import.meta.client) return []
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as AppTask[]
  } catch {
    return []
  }
}

function saveLocal(items: AppTask[]) {
  if (!import.meta.client) return
  localStorage.setItem(LOCAL_KEY, JSON.stringify(items))
}

function parseNotes(notes: string): string {
  return parseLocationBlock(notes).text
}

export function useTasksStore() {
  const state = useState<StoreState>('tasks-store', () => ({
    items: [],
    loading: false,
    error: null,
    lastSyncAt: null,
    signedIn: false,
    query: '',
  }))

  const config = useRuntimeConfig()

  const openItems = computed(() => state.value.items.filter(task => task.status !== 'completed'))
  const completedItems = computed(() => state.value.items.filter(task => task.status === 'completed'))

  const filtered = computed(() => {
    const q = state.value.query.trim().toLocaleLowerCase('cs')
    if (!q) return openItems.value
    return openItems.value.filter(task =>
      task.title.toLocaleLowerCase('cs').includes(q)
      || (task.location?.label ?? '').toLocaleLowerCase('cs').includes(q),
    )
  })

  async function googleFetch(path: string, init: RequestInit = {}) {
    const token = await TokenStore.getAccessToken({ clientId: String(config.public.googleClientId || '') })
    if (!token.accessToken) throw new Error('Nejste přihlášeni ke Google.')
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${token.accessToken}`)
    headers.set('Accept', 'application/json')
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    const response = await fetch(`https://tasks.googleapis.com/tasks/v1${path}`, { ...init, headers })
    if (!response.ok) {
      throw new Error(`Google Tasks vrátil HTTP ${response.status}`)
    }
    if (response.status === 204) return null
    return await response.json()
  }

  async function listGoogle(): Promise<GoogleTask[]> {
    const listId = encodeURIComponent(String(config.public.googleTaskListId || '@default'))
    const items: GoogleTask[] = []
    let pageToken: string | undefined
    do {
      const params = new URLSearchParams({ showCompleted: 'true', showHidden: 'true', maxResults: '100' })
      if (pageToken) params.set('pageToken', pageToken)
      const data = await googleFetch(`/lists/${listId}/tasks?${params.toString()}`) as {
        items?: GoogleTask[]
        nextPageToken?: string
      }
      items.push(...(data.items ?? []))
      pageToken = data.nextPageToken
    } while (pageToken)
    return items
  }

  async function applyPendingCompletions(raw: GoogleTask[]) {
    const pending = await TokenStore.consumePendingCompletions()
    const listId = encodeURIComponent(String(config.public.googleTaskListId || '@default'))
    for (const id of pending.googleTaskIds) {
      if (id === 'test') continue
      await googleFetch(`/lists/${listId}/tasks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      })
      const found = raw.find(task => task.id === id)
      if (found) found.status = 'completed'
    }
  }

  async function handleControlTask(raw: GoogleTask[]) {
    const control = findControlTask(raw)
    const command = parseTestRing(control?.notes)
    if (!command) return
    const last = import.meta.client ? localStorage.getItem(NONCE_KEY) : null
    if (last === command.nonce) return
    await GeofenceBridge.testAlarm({ title: command.title })
    if (import.meta.client) localStorage.setItem(NONCE_KEY, command.nonce)
  }

  async function refresh() {
    state.value.loading = true
    state.value.error = null
    try {
      const session = await TokenStore.getAccessToken({ clientId: String(config.public.googleClientId || '') })
      state.value.signedIn = session.signedIn
      if (session.signedIn && session.accessToken) {
        const raw = await listGoogle()
        await applyPendingCompletions(raw)
        await handleControlTask(raw)
        state.value.items = visibleTasks(raw)
        saveLocal(state.value.items)
      } else {
        state.value.items = loadLocal()
      }
      state.value.lastSyncAt = new Date().toISOString()
    } catch (error) {
      state.value.error = error instanceof Error ? error.message : 'Synchronizace selhala'
      if (state.value.items.length === 0) state.value.items = loadLocal()
    } finally {
      state.value.loading = false
    }
  }

  async function pushGeofences() {
    const geofences = selectGeofences(state.value.items)
    await GeofenceBridge.syncGeofences({ geofences })
  }

  async function createTask(input: { title: string; notes?: string }): Promise<string> {
    const session = await TokenStore.getAccessToken({ clientId: String(config.public.googleClientId || '') })
    if (session.signedIn) {
      const listId = encodeURIComponent(String(config.public.googleTaskListId || '@default'))
      const created = await googleFetch(`/lists/${listId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({ title: input.title, notes: input.notes ?? '', status: 'needsAction' }),
      }) as { id?: string }
      await refresh()
      if (!created.id) throw new Error('Google nevrátil nový úkol.')
      return created.id
    }
    const local: AppTask = {
      googleTaskId: `local-${crypto.randomUUID()}`,
      title: input.title,
      notes: input.notes ?? '',
      status: 'needsAction',
      location: null,
    }
    state.value.items = [local, ...state.value.items]
    saveLocal(state.value.items)
    return local.googleTaskId
  }

  async function saveLocation(googleTaskId: string, input: { title: string; notes: string; location: TaskLocation | null }) {
    const session = await TokenStore.getAccessToken({ clientId: String(config.public.googleClientId || '') })
    const notes = writeLocationBlock(input.notes, input.location)
    if (session.signedIn && !googleTaskId.startsWith('local-')) {
      const listId = encodeURIComponent(String(config.public.googleTaskListId || '@default'))
      await googleFetch(`/lists/${listId}/tasks/${encodeURIComponent(googleTaskId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: input.title, notes }),
      })
      await refresh()
      return
    }
    state.value.items = state.value.items.map(task => task.googleTaskId === googleTaskId
      ? { ...task, title: input.title, notes: parseNotes(input.notes), location: input.location }
      : task)
    saveLocal(state.value.items)
  }

  async function complete(googleTaskId: string) {
    const session = await TokenStore.getAccessToken({ clientId: String(config.public.googleClientId || '') })
    if (session.signedIn && !googleTaskId.startsWith('local-')) {
      const listId = encodeURIComponent(String(config.public.googleTaskListId || '@default'))
      await googleFetch(`/lists/${listId}/tasks/${encodeURIComponent(googleTaskId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      })
      await refresh()
    } else {
      state.value.items = state.value.items.map(task => task.googleTaskId === googleTaskId
        ? { ...task, status: 'completed' }
        : task)
      saveLocal(state.value.items)
    }
    await pushGeofences()
  }

  function byId(googleTaskId: string) {
    return state.value.items.find(task => task.googleTaskId === googleTaskId) ?? null
  }

  const previewCenter = computed(() => {
    const located = openItems.value.find(task => task.location)
    return located?.location ?? { ...DEFAULT_MAP_CENTER, radiusM: 150, label: 'Praha' }
  })

  return {
    state,
    filtered,
    completedItems,
    previewCenter,
    refresh,
    pushGeofences,
    createTask,
    saveLocation,
    complete,
    byId,
  }
}
