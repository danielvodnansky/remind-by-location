export interface PkcePair {
  verifier: string
  challenge: string
}

function base64Url(bytes: ArrayBuffer | Uint8Array): string {
  const buffer = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let binary = ''
  for (const byte of buffer) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export async function createPkcePair(): Promise<PkcePair> {
  const verifierBytes = crypto.getRandomValues(new Uint8Array(32))
  const verifier = base64Url(verifierBytes)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return { verifier, challenge: base64Url(digest) }
}

const GOOGLE_CLIENT_SUFFIX = '.apps.googleusercontent.com'

export function androidOAuthRedirectUri(clientId: string): string {
  const trimmed = clientId.trim()
  const prefix = trimmed.endsWith(GOOGLE_CLIENT_SUFFIX)
    ? trimmed.slice(0, -GOOGLE_CLIENT_SUFFIX.length)
    : trimmed
  return `com.googleusercontent.apps.${prefix}:/oauth2redirect`
}

export function googleAuthUrl(input: {
  clientId: string
  redirectUri: string
  challenge: string
  state: string
}): string {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/tasks',
    code_challenge: input.challenge,
    code_challenge_method: 'S256',
    access_type: 'offline',
    prompt: 'consent',
    state: input.state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export async function exchangeAuthCode(input: {
  clientId: string
  code: string
  verifier: string
  redirectUri: string
  fetchImpl?: typeof fetch
}): Promise<{ accessToken: string; refreshToken?: string; expiresIn: number }> {
  const fetchImpl = input.fetchImpl ?? fetch
  const body = new URLSearchParams({
    client_id: input.clientId,
    code: input.code,
    code_verifier: input.verifier,
    grant_type: 'authorization_code',
    redirect_uri: input.redirectUri,
  })
  const response = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  if (!response.ok) {
    throw new Error(`Výměna autorizačního kódu selhala: HTTP ${response.status}`)
  }
  const json = await response.json() as {
    access_token: string
    refresh_token?: string
    expires_in?: number
  }
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresIn: json.expires_in ?? 3600,
  }
}
