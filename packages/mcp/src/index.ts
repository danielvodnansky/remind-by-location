import { createServer as createHttpServer } from 'node:http'
import { createMcpHandler } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { toNodeHandler } from '@modelcontextprotocol/node'
import { assertHttpConfig, authorizeBearer } from './http-guard.js'
import { createServerInstance, createTasksClientFromEnv } from './server.js'

function startHttp(): void {
  const { bind, token } = assertHttpConfig(process.env.MCP_BIND_ADDRESS, process.env.MCP_BEARER_TOKEN)
  const tasks = createTasksClientFromEnv()
  const handler = createMcpHandler(() => createServerInstance(tasks))
  const nodeHandler = toNodeHandler(handler)
  const port = Number(process.env.MCP_PORT ?? '8743')

  createHttpServer((req, res) => {
    if (!authorizeBearer(req.headers.authorization, token)) {
      res.writeHead(401).end('Unauthorized')
      return
    }
    void nodeHandler(req, res)
  }).listen(port, bind)
}

const mode = process.env.MCP_TRANSPORT ?? 'stdio'
if (mode === 'stdio') {
  const tasks = createTasksClientFromEnv()
  serveStdio(() => createServerInstance(tasks))
} else {
  startHttp()
}
