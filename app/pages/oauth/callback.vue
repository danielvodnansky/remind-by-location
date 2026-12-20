<script setup lang="ts">
import { exchangeAuthCode } from '@remind/core'
import { TokenStore } from '~/native/token-store'

const route = useRoute()
const config = useRuntimeConfig()
const toast = useToast()
const error = ref('')
const done = ref(false)

onMounted(async () => {
  try {
    const oauthError = String(route.query.error || '')
    if (oauthError) {
      throw new Error(oauthError === 'access_denied'
        ? 'Přihlášení Google bylo zrušeno.'
        : `Google vrátil chybu: ${oauthError}`)
    }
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
    sessionStorage.removeItem('rbl.pkce.returned')
    done.value = true
    toast.success('Google účet je připojený.')
    await navigateTo('/')
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Přihlášení selhalo.'
    error.value = message
    sessionStorage.removeItem('rbl.pkce.returned')
    toast.error(message)
  }
})
</script>

<template>
  <main class="app-shell">
    <h1>Přihlášení</h1>
    <p v-if="error" class="banner error">{{ error }}</p>
    <p v-else-if="!done" class="muted">
      <span class="spinner" aria-hidden="true" />
      Dokončuji přihlášení…
    </p>
    <NuxtLink v-if="error" class="btn btn-ghost" to="/settings">Zpět do nastavení</NuxtLink>
  </main>
</template>
