<script setup lang="ts">
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { GeofenceBridge, type PermissionStatus } from '~/native/geofence-bridge'
import { TokenStore } from '~/native/token-store'
import { androidOAuthRedirectUri, createPkcePair, googleAuthUrl } from '@remind/core'

const tasks = useTasksStore()
const toast = useToast()
const config = useRuntimeConfig()
const permissions = ref<PermissionStatus | null>(null)
const error = ref('')
const busy = ref('')
const mcpHint = 'Nástroje MCP běží na počítači přes stdio, nebo na adrese LAN či VPN. Telefon MCP server nespouští. Bearer token se zde nezobrazuje.'

onMounted(async () => {
  await tasks.refresh()
  permissions.value = await GeofenceBridge.getPermissionsStatus()
  if (Capacitor.isNativePlatform()) {
    const { Browser: NativeBrowser } = await import('@capacitor/browser')
    await NativeBrowser.addListener('browserFinished', () => {
      window.setTimeout(() => {
        const waiting = sessionStorage.getItem('rbl.pkce.verifier')
        const returned = sessionStorage.getItem('rbl.pkce.returned')
        if (waiting && !returned && !tasks.state.value.signedIn) {
          sessionStorage.removeItem('rbl.pkce.verifier')
          sessionStorage.removeItem('rbl.pkce.state')
          sessionStorage.removeItem('rbl.pkce.redirect')
          toast.error('Přihlášení Google se nevrátilo do aplikace.')
        }
        busy.value = ''
      }, 1500)
    })
  }
})

async function run(name: string, action: () => Promise<void>, success?: string) {
  busy.value = name
  error.value = ''
  try {
    await action()
    if (success) toast.success(success)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Akce se nezdařila.'
    error.value = message
    toast.error(message)
  } finally {
    if (name !== 'signin' || !Capacitor.isNativePlatform()) busy.value = ''
  }
}

async function refreshPermissions() {
  await run('permissions', async () => {
    permissions.value = await GeofenceBridge.getPermissionsStatus()
  }, 'Stav oprávnění je obnovený.')
}

async function signIn() {
  await run('signin', async () => {
    const clientId = String(config.public.googleClientId || '')
    if (!clientId) throw new Error('Chybí NUXT_PUBLIC_GOOGLE_CLIENT_ID. Doplňte veřejné OAuth client ID.')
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
  })
}

async function signOut() {
  await run('signout', async () => {
    await TokenStore.clearSession()
    await tasks.refresh()
  }, 'Účet je odpojený.')
}

async function testAlarm() {
  await run('alarm', async () => {
    await GeofenceBridge.testAlarm({ title: 'Zkušební připomínka' })
  }, 'Zkušební alarm byl spuštěn.')
}

async function openFsi() {
  await run('fsi', async () => {
    await GeofenceBridge.openFullScreenIntentSettings()
  }, 'Otevřelo se nastavení full-screen intent.')
}

async function ask(permission: 'fineLocation' | 'backgroundLocation' | 'notifications') {
  await run(permission, async () => {
    await TokenStore.requestPermission({ permission })
    permissions.value = await GeofenceBridge.getPermissionsStatus()
  }, 'Žádost o oprávnění je vyřízená.')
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
        <button v-if="!tasks.state.value.signedIn" class="btn btn-primary" type="button" :disabled="busy !== ''" @click="signIn">
          <span v-if="busy === 'signin'" class="spinner" aria-hidden="true" />
          {{ busy === 'signin' ? 'Otevírám Google…' : 'Přihlásit Google' }}
        </button>
        <button v-else class="btn btn-ghost" type="button" :disabled="busy !== ''" @click="signOut">
          <span v-if="busy === 'signout'" class="spinner" aria-hidden="true" />
          {{ busy === 'signout' ? 'Odhlašuji…' : 'Odhlásit' }}
        </button>
      </section>

      <section class="card stack">
        <h2>Oprávnění</h2>
        <p v-if="permissions" class="muted">
          Poloha: {{ permissions.fineLocation }} · Pozadí: {{ permissions.backgroundLocation }} · Notifikace: {{ permissions.notifications }}
        </p>
        <p v-if="permissions" class="muted">
          Full-screen intent: {{ permissions.fullScreenIntent ? 'ano' : 'ne' }} · Přesné alarmy: {{ permissions.exactAlarm ? 'ano' : 'ne' }}
        </p>
        <button class="btn btn-ghost" type="button" :disabled="busy !== ''" @click="ask('fineLocation')">
          <span v-if="busy === 'fineLocation'" class="spinner" aria-hidden="true" />
          Požádat o polohu
        </button>
        <button class="btn btn-ghost" type="button" :disabled="busy !== ''" @click="ask('backgroundLocation')">
          <span v-if="busy === 'backgroundLocation'" class="spinner" aria-hidden="true" />
          Požádat o polohu na pozadí
        </button>
        <button class="btn btn-ghost" type="button" :disabled="busy !== ''" @click="ask('notifications')">
          <span v-if="busy === 'notifications'" class="spinner" aria-hidden="true" />
          Požádat o notifikace
        </button>
        <button class="btn btn-ghost" type="button" :disabled="busy !== ''" @click="openFsi">
          <span v-if="busy === 'fsi'" class="spinner" aria-hidden="true" />
          Otevřít nastavení full-screen intent
        </button>
        <button class="btn btn-ghost" type="button" :disabled="busy !== ''" @click="refreshPermissions">
          <span v-if="busy === 'permissions'" class="spinner" aria-hidden="true" />
          Obnovit stav
        </button>
      </section>

      <section class="card stack">
        <h2>MCP</h2>
        <p class="muted">{{ mcpHint }}</p>
      </section>

      <button class="btn btn-primary" type="button" :disabled="busy !== ''" @click="testAlarm">
        <span v-if="busy === 'alarm'" class="spinner" aria-hidden="true" />
        {{ busy === 'alarm' ? 'Spouštím…' : 'Vyzkoušet alarm' }}
      </button>
    </div>
  </main>
</template>
