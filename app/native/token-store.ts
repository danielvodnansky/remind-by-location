import { registerPlugin } from '@capacitor/core'

export interface TokenStorePlugin {
  saveSession(options: {
    accessToken: string
    refreshToken?: string
    expiresAtEpochMs: number
  }): Promise<void>
  getAccessToken(options?: { clientId?: string }): Promise<{ accessToken: string | null; signedIn: boolean }>
  clearSession(): Promise<void>
  consumePendingCompletions(): Promise<{ googleTaskIds: string[] }>
  requestPermission(options: { permission: 'fineLocation' | 'backgroundLocation' | 'notifications' }): Promise<void>
}

const memory = {
  accessToken: null as string | null,
  signedIn: false,
}

const webFallback: TokenStorePlugin = {
  async saveSession(options) {
    memory.accessToken = options.accessToken
    memory.signedIn = true
  },
  async getAccessToken() {
    return { accessToken: memory.accessToken, signedIn: memory.signedIn }
  },
  async clearSession() {
    memory.accessToken = null
    memory.signedIn = false
  },
  async consumePendingCompletions() {
    return { googleTaskIds: [] }
  },
  async requestPermission() {
    // Browser preview cannot grant Android runtime permissions.
  },
}

export const TokenStore = registerPlugin<TokenStorePlugin>('TokenStore', {
  web: webFallback,
})
