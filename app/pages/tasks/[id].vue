<script setup lang="ts">
import { TokenStore } from '~/native/token-store'
import { GeofenceBridge } from '~/native/geofence-bridge'
import { DEFAULT_MAP_CENTER, DEFAULT_RADIUS_M } from '@remind/core'

const route = useRoute()
const tasks = useTasksStore()
const id = computed(() => String(route.params.id))
const error = ref('')
const locating = ref(false)

const draft = reactive({
  title: '',
  notes: '',
  lat: DEFAULT_MAP_CENTER.lat,
  lng: DEFAULT_MAP_CENTER.lng,
  radiusM: DEFAULT_RADIUS_M,
  label: '',
})

onMounted(async () => {
  if (tasks.state.value.items.length === 0) await tasks.refresh()
  const task = tasks.byId(id.value)
  if (!task) {
    error.value = 'Úkol se nenašel.'
    return
  }
  draft.title = task.title
  draft.notes = task.notes
  if (task.location) {
    draft.lat = task.location.lat
    draft.lng = task.location.lng
    draft.radiusM = task.location.radiusM
    draft.label = task.location.label
  }
})

async function ensurePermissions() {
  const status = await GeofenceBridge.getPermissionsStatus()
  if (status.fineLocation !== 'granted') await TokenStore.requestPermission({ permission: 'fineLocation' })
  const afterFine = await GeofenceBridge.getPermissionsStatus()
  if (afterFine.backgroundLocation !== 'granted') await TokenStore.requestPermission({ permission: 'backgroundLocation' })
  if (afterFine.notifications !== 'granted') await TokenStore.requestPermission({ permission: 'notifications' })
  if (!afterFine.fullScreenIntent) await GeofenceBridge.openFullScreenIntentSettings()
}

async function useCurrentLocation() {
  locating.value = true
  error.value = ''
  try {
    await ensurePermissions()
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Prohlížeč nepodporuje polohu.'))
        return
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 })
    })
    draft.lat = position.coords.latitude
    draft.lng = position.coords.longitude
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Aktuální polohu se nepodařilo zjistit.'
  } finally {
    locating.value = false
  }
}

async function save() {
  error.value = ''
  try {
    await ensurePermissions()
    await tasks.saveLocation(id.value, {
      title: draft.title.trim() || 'Bez názvu',
      notes: draft.notes,
      location: {
        lat: draft.lat,
        lng: draft.lng,
        radiusM: Number(draft.radiusM),
        label: draft.label,
      },
    })
    await tasks.pushGeofences()
    await navigateTo('/')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Uložení se nezdařilo.'
  }
}
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <NuxtLink to="/">← Zpět</NuxtLink>
      <h1>Místo připomínky</h1>
    </header>
    <div class="stack">
      <p v-if="error" class="banner error">{{ error }}</p>
      <p class="banner">Před uložením místa aplikace požádá o polohu, polohu na pozadí, notifikace a full-screen intent, aby připomínka zazněla i se zavřenou aplikací.</p>
      <label class="field">Název
        <input v-model="draft.title">
      </label>
      <label class="field">Poznámka
        <textarea v-model="draft.notes" rows="3" />
      </label>
      <label class="field">Popisek místa
        <input v-model="draft.label" maxlength="120" placeholder="Např. Albert">
      </label>
      <ClientOnly>
        <LocationMap
          v-model:lat="draft.lat"
          v-model:lng="draft.lng"
          :radius-m="draft.radiusM"
          :label="draft.label || `${draft.radiusM} m`"
        />
      </ClientOnly>
      <p class="chip">{{ draft.radiusM }} m</p>
      <label class="field">Poloměr (m)
        <input v-model.number="draft.radiusM" type="range" min="100" max="500" step="10">
      </label>
      <button class="btn btn-ghost" type="button" :disabled="locating" @click="useCurrentLocation">
        {{ locating ? 'Zjišťuji polohu…' : 'Použít aktuální polohu' }}
      </button>
      <button class="btn btn-primary" type="button" @click="save">Uložit místo</button>
    </div>
  </main>
</template>
