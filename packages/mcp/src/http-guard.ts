export function assertHttpConfig(bind: string | undefined, token: string | undefined): { bind: string; token: string } {
  if (!bind || bind === '0.0.0.0' || bind === '::') {
    throw new Error('MCP_BIND_ADDRESS musí být konkrétní adresa LAN nebo VPN')
  }
  if (!token || token.length < 32) {
    throw new Error('MCP_BEARER_TOKEN musí mít alespoň 32 znaků')
  }
  return { bind, token }
}

export function authorizeBearer(header: string | undefined, token: string): boolean {
  return (header ?? '') === `Bearer ${token}`
}
