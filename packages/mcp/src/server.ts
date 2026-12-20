import { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { TasksClient } from '@remind/core'

export const TOOL_NAMES = [
  'list_tasks',
  'create_task',
  'set_task_location',
  'complete_task',
  'test_ring',
] as const

function text(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value) }] }
}

export function createServerInstance(tasks: TasksClient): McpServer {
  const server = new McpServer({ name: 'remind-by-location', version: '0.1.0' })

  server.registerTool('list_tasks', {
    description: 'Vrátí otevřené úkoly včetně polohy z poznámky.',
    inputSchema: z.object({}),
  }, async () => text(await tasks.listOpen()))

  server.registerTool('create_task', {
    description: 'Založí úkol v Google Tasks.',
    inputSchema: z.object({
      title: z.string().min(1).max(1024),
      notes: z.string().max(7000).optional(),
    }),
  }, async ({ title, notes }) => text(await tasks.create({ title, notes })))

  server.registerTool('set_task_location', {
    description: 'Zapíše polohu úkolu do notes.',
    inputSchema: z.object({
      googleTaskId: z.string().min(1),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      radiusM: z.number().min(100).max(500).default(150),
      label: z.string().max(120).default(''),
    }),
  }, async input => text(await tasks.setLocation(input)))

  server.registerTool('complete_task', {
    description: 'Označí úkol jako splněný.',
    inputSchema: z.object({ googleTaskId: z.string().min(1) }),
  }, async ({ googleTaskId }) => text(await tasks.complete(googleTaskId)))

  server.registerTool('test_ring', {
    description: 'Požádá telefon, aby při příštím sync spustil zkušební alarm.',
    inputSchema: z.object({ title: z.string().max(120).optional() }),
  }, async ({ title }) => text(await tasks.enqueueTestRing(title ?? 'Zkušební připomínka')))

  return server
}

export function requiredEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Chybí ${name}`)
  return value
}

export function createTasksClientFromEnv(): TasksClient {
  return new TasksClient({
    clientId: requiredEnv('GOOGLE_CLIENT_ID'),
    refreshToken: requiredEnv('GOOGLE_REFRESH_TOKEN'),
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    taskListId: process.env.GOOGLE_TASK_LIST_ID ?? '@default',
  })
}
