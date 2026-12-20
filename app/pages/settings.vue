<script setup lang="ts">
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { GeofenceBridge, type PermissionStatus } from '~/native/geofence-bridge'
import { TokenStore } from '~/native/token-store'
import { androidOAuthRedirectUri, createPkcePair, googleAuthUrl } from '@remind/core'

const tasks = useTasksStore()
const config = useRuntimeConfig()
const permissions = ref<PermissionStatus | null>(null)
const error = ref('')
const mcpHint = 'Nástroje MCP běží na počítači přes stdio, nebo na adrese LAN či VPN. Telefon MCP server nespouští. Bearer token se zde nezobrazuje.'

onMounted(async () => {
  await tasks.refresh()
  permissions.value = await GeofenceBridge.getPermissionsStatus()
})

async function refreshPermissions() {
  permissions.value = await GeofenceBridge.getPermissionsStatus()
}

async function signIn() {
  error.value = ''
  const clientId = String(config.public.googleClientId || '')
  if (!clientId) {
    error.value = 'Chybí NUXT_PUBLIC_GOOGLE_CLIENT_ID. Doplňte veřejné OAuth client ID.'
    return
  }
  const pkce = await createPkcePair()
  const state = crypto.randomUUID()
  sessionStorage.setItem('rbl.pkce.verifier', pkce.verifier)
  sessionStorage.setItem('rbl.pkce.state', state)
  const native = Capacitor.isNativePlatform()
  const redirectUri = native
    ? androidOAuthRedirectUri(clientId)
    : `${window.location.origin}/oauth/callback`
  sessionStorage.setItem('rbl.pkce.redirect', redirectUri)
  const url = googleAuthUrl({ clientId, redirectUri, challenge: pkce.challenge, state })
  if (native) await Browser.open({ url })
  else window.location.assign(url)
}

async function signOut() {
  await TokenStore.clearSession()
  await tasks.refresh()
}

async function testAlarm() {
  await GeofenceBridge.testAlarm({ title: 'Zkušební připomínka' })
}

async function openFsi() {
  await GeofenceBridge.openFullScreenIntentSettings()
}

async function ask(permission: 'fineLocation' | 'backgroundLocation' | 'notifications') {
  await TokenStore.requestPermission({ permission })
  await refreshPermissions()
}
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <h1>Nastavení</h1>
    </header>
    <div class="stack">
      <p v-if="error" class="banner error">{{ error }}</p>

      <section class="card stack">
        <h2>Google účet</h2>
        <p class="muted">{{ tasks.state.value.signedIn ? 'Účet je připojený.' : 'Účet není připojený. Úkoly lze zatím ukládat jen v tomto prohlížeči.' }}</p>
        <p v-if="tasks.state.value.lastSyncAt" class="muted small">Poslední synchronizace: {{ new Date(tasks.state.value.lastSyncAt).toLocaleString('cs') }}</p>
        <p v-if="tasks.state.value.error" class="banner error">{{ tasks.state.value.error }}</p>
        <button v-if="!tasks.state.value.signedIn" class="btn btn-primary" type="button" @click="signIn">Přihlásit Google</button>
        <button v-else class="btn btn-ghost" type="button" @click="signOut">Odhlásit</button>
      </section>

      <section class="card stack">
        <h2>Oprávnění</h2>
        <p v-if="permissions" class="muted">
          Poloha: {{ permissions.fineLocation }} · Pozadí: {{ permissions.backgroundLocation }} · Notifikace: {{ permissions.notifications }}
        </p>
        <p v-if="permissions" class="muted">
          Full-screen intent: {{ permissions.fullScreenIntent ? 'ano' : 'ne' }} · Přesné alarmy: {{ permissions.exactAlarm ? 'ano' : 'ne' }}
        </p>
        <button class="btn btn-ghost" type="button" @click="ask('fineLocation')">Požádat o polohu</button>
        <button class="btn btn-ghost" type="button" @click="ask('backgroundLocation')">Požádat o polohu na pozadí</button>
        <button class="btn btn-ghost" type="button" @click="ask('notifications')">Požádat o notifikace</button>
        <button class="btn btn-ghost" type="button" @click="openFsi">Otevřít nastavení full-screen intent</button>
        <button class="btn btn-ghost" type="button" @click="refreshPermissions">Obnovit stav</button>
      </section>

      <section class="card stack">
        <h2>MCP</h2>
        <p class="muted">{{ mcpHint }}</p>
      </section>

      <button class="btn btn-primary" type="button" @click="testAlarm">Vyzkoušet alarm</button>
    </div>
  </main>
</template>
