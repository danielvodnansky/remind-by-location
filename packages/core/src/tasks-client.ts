import { encodeTestRing, findControlTask } from './control.js'
import { parseLocationBlock, writeLocationBlock } from './notes.js'
import { toAppTask, visibleOpenTasks } from './geofences.js'
import type { AppTask, GoogleTask, TaskLocation } from './types.js'

export interface TasksClientOptions {
  clientId: string
  refreshToken: string
  clientSecret?: string
  taskListId?: string
  fetchImpl?: typeof fetch
  tokenUrl?: string
  apiBase?: string
}

interface TokenResponse {
  access_token: string
  expires_in?: number
}

export class TasksClient {
  private readonly clientId: string
  private readonly refreshToken: string
  private readonly clientSecret?: string
  private readonly taskListId: string
  private readonly fetchImpl: typeof fetch
  private readonly tokenUrl: string
  private readonly apiBase: string
  private accessToken: string | null = null
  private accessTokenExpiresAt = 0

  constructor(options: TasksClientOptions) {
    this.clientId = options.clientId
    this.refreshToken = options.refreshToken
    this.clientSecret = options.clientSecret
    this.taskListId = options.taskListId ?? '@default'
    this.fetchImpl = options.fetchImpl ?? fetch
    this.tokenUrl = options.tokenUrl ?? 'https://oauth2.googleapis.com/token'
    this.apiBase = options.apiBase ?? 'https://tasks.googleapis.com/tasks/v1'
  }

  async listOpen(): Promise<AppTask[]> {
    const tasks = await this.listRaw()
    return visibleOpenTasks(tasks)
  }

  async listRaw(): Promise<GoogleTask[]> {
    const items: GoogleTask[] = []
    let pageToken: string | undefined
    do {
      const params = new URLSearchParams({
        showCompleted: 'true',
        showHidden: 'true',
        maxResults: '100',
      })
      if (pageToken) params.set('pageToken', pageToken)
      const data = await this.request<{ items?: GoogleTask[]; nextPageToken?: string }>(
        'GET',
        `/lists/${encodeURIComponent(this.taskListId)}/tasks?${params.toString()}`,
      )
      items.push(...(data.items ?? []))
      pageToken = data.nextPageToken
    } while (pageToken)
    return items
  }

  async create(input: { title: string; notes?: string; due?: string }): Promise<AppTask> {
    const created = await this.request<GoogleTask>(
      'POST',
      `/lists/${encodeURIComponent(this.taskListId)}/tasks`,
      {
        title: input.title,
        notes: input.notes ?? '',
        due: input.due,
        status: 'needsAction',
      },
    )
    return toAppTask(created)
  }

  async update(googleTaskId: string, patch: { title?: string; notes?: string; due?: string; status?: GoogleTask['status'] }): Promise<AppTask> {
    const updated = await this.request<GoogleTask>(
      'PATCH',
      `/lists/${encodeURIComponent(this.taskListId)}/tasks/${encodeURIComponent(googleTaskId)}`,
      patch,
    )
    return toAppTask(updated)
  }

  async setLocation(input: {
    googleTaskId: string
    lat: number
    lng: number
    radiusM?: number
    label?: string
  }): Promise<AppTask> {
    const current = await this.request<GoogleTask>(
      'GET',
      `/lists/${encodeURIComponent(this.taskListId)}/tasks/${encodeURIComponent(input.googleTaskId)}`,
    )
    const parsed = parseLocationBlock(current.notes)
    const location: TaskLocation = {
      lat: input.lat,
      lng: input.lng,
      radiusM: input.radiusM ?? 150,
      label: input.label ?? parsed.location?.label ?? '',
      minAlertAt: parsed.location?.minAlertAt,
    }
    return this.update(input.googleTaskId, {
      notes: writeLocationBlock(parsed.text, location),
    })
  }

  async complete(googleTaskId: string): Promise<AppTask> {
    return this.update(googleTaskId, { status: 'completed' })
  }

  async enqueueTestRing(title = 'Zkušební připomínka'): Promise<{ queued: true; nonce: string; googleTaskId: string }> {
    const nonce = crypto.randomUUID()
    const notes = encodeTestRing(title, nonce)
    const existing = findControlTask(await this.listRaw())
    if (existing) {
      const updated = await this.request<GoogleTask>(
        'PATCH',
        `/lists/${encodeURIComponent(this.taskListId)}/tasks/${encodeURIComponent(existing.id)}`,
        { title: '__rbl_control__', notes, status: 'needsAction', hidden: false },
      )
      return { queued: true, nonce, googleTaskId: updated.id }
    }
    const created = await this.request<GoogleTask>(
      'POST',
      `/lists/${encodeURIComponent(this.taskListId)}/tasks`,
      { title: '__rbl_control__', notes, status: 'needsAction' },
    )
    return { queued: true, nonce, googleTaskId: created.id }
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = await this.getAccessToken()
    const response = await this.fetchImpl(`${this.apiBase}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Google Tasks ${method} ${path} selhalo: HTTP ${response.status} ${text}`)
    }
    if (response.status === 204) return undefined as T
    return await response.json() as T
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.accessTokenExpiresAt - 30_000) {
      return this.accessToken
    }
    const body = new URLSearchParams({
      client_id: this.clientId,
      refresh_token: this.refreshToken,
      grant_type: 'refresh_token',
    })
    if (this.clientSecret) body.set('client_secret', this.clientSecret)
    const response = await this.fetchImpl(this.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    if (!response.ok) {
      throw new Error(`Obnova přístupového tokenu selhala: HTTP ${response.status}`)
    }
    const json = await response.json() as TokenResponse
    this.accessToken = json.access_token
    this.accessTokenExpiresAt = Date.now() + (json.expires_in ?? 3600) * 1000
    return this.accessToken
  }
}
