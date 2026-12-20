<script setup lang="ts">
import { exchangeAuthCode } from '@remind/core'
import { TokenStore } from '~/native/token-store'

const route = useRoute()
const config = useRuntimeConfig()
const error = ref('')
const done = ref(false)

onMounted(async () => {
  try {
    const code = String(route.query.code || '')
    const state = String(route.query.state || '')
    const expected = sessionStorage.getItem('rbl.pkce.state')
    const verifier = sessionStorage.getItem('rbl.pkce.verifier')
    if (!code || !verifier || !expected || state !== expected) {
      throw new Error('OAuth odpověď není platná.')
    }
    const tokens = await exchangeAuthCode({
      clientId: String(config.public.googleClientId || ''),
      code,
      verifier,
      redirectUri: sessionStorage.getItem('rbl.pkce.redirect') || `${window.location.origin}/oauth/callback`,
    })
    await TokenStore.saveSession({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAtEpochMs: Date.now() + tokens.expiresIn * 1000,
    })
    sessionStorage.removeItem('rbl.pkce.verifier')
    sessionStorage.removeItem('rbl.pkce.state')
    sessionStorage.removeItem('rbl.pkce.redirect')
    done.value = true
    await navigateTo('/')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Přihlášení selhalo.'
  }
})
</script>

<template>
  <main class="app-shell">
    <h1>Přihlášení</h1>
    <p v-if="error" class="banner error">{{ error }}</p>
    <p v-else-if="!done" class="muted">Dokončuji přihlášení…</p>
  </main>
</template>
