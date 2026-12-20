import { describe, expect, it } from 'vitest'
import { assertHttpConfig, authorizeBearer } from '../src/http-guard.js'
import { TOOL_NAMES } from '../src/server.js'

describe('MCP HTTP guard', () => {
  it('rejects wildcard bind addresses', () => {
    expect(() => assertHttpConfig('0.0.0.0', 'x'.repeat(32))).toThrow(/LAN nebo VPN/)
    expect(() => assertHttpConfig('::', 'x'.repeat(32))).toThrow(/LAN nebo VPN/)
    expect(() => assertHttpConfig(undefined, 'x'.repeat(32))).toThrow(/LAN nebo VPN/)
  })

  it('requires a bearer token of at least 32 characters', () => {
    expect(() => assertHttpConfig('192.168.1.20', 'short')).toThrow(/32/)
    expect(assertHttpConfig('192.168.1.20', 'a'.repeat(32)).bind).toBe('192.168.1.20')
  })

  it('accepts only the exact Bearer header', () => {
    const token = 'b'.repeat(32)
    expect(authorizeBearer(`Bearer ${token}`, token)).toBe(true)
    expect(authorizeBearer(undefined, token)).toBe(false)
    expect(authorizeBearer(`Bearer ${token}x`, token)).toBe(false)
  })

  it('exposes exactly the five planned tools', () => {
    expect([...TOOL_NAMES]).toEqual([
      'list_tasks',
      'create_task',
      'set_task_location',
      'complete_task',
      'test_ring',
    ])
  })
})
