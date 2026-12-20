<script setup lang="ts">
import { TokenStore } from '~/native/token-store'
import { GeofenceBridge } from '~/native/geofence-bridge'
import { DEFAULT_MAP_CENTER, DEFAULT_RADIUS_M, googleDueEarliestMs } from '@remind/core'

const route = useRoute()
const tasks = useTasksStore()
const toast = useToast()
const id = computed(() => String(route.params.id))
const error = ref('')
const locating = ref(false)
const saving = ref(false)

const due = ref<string | undefined>()
const draft = reactive({
  title: '',
  notes: '',
  lat: DEFAULT_MAP_CENTER.lat,
  lng: DEFAULT_MAP_CENTER.lng,
  radiusM: DEFAULT_RADIUS_M,
  label: '',
  minAlertLocal: '',
})

const dueEarliestMs = computed(() => googleDueEarliestMs(due.value))
const dueLabel = computed(() => {
  if (dueEarliestMs.value == null) return ''
  return new Date(dueEarliestMs.value).toLocaleString('cs')
})

function toDatetimeLocal(iso: string | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromDatetimeLocal(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString()
}

onMounted(async () => {
  if (tasks.state.value.items.length === 0) await tasks.refresh()
  const task = tasks.byId(id.value)
  if (!task) {
    error.value = 'Úkol se nenašel.'
    return
  }
  draft.title = task.title
  draft.notes = task.notes
  due.value = task.due
  if (task.location) {
    draft.lat = task.location.lat
    draft.lng = task.location.lng
    draft.radiusM = task.location.radiusM
    draft.label = task.location.label
    draft.minAlertLocal = toDatetimeLocal(task.location.minAlertAt)
  }
})

async function ensurePermissions() {
  const status = await GeofenceBridge.getPermissionsStatus()
  if (status.fineLocation !== 'granted') await TokenStore.requestPermission({ permission: 'fineLocation' })
  const afterFine = await GeofenceBridge.getPermissionsStatus()
  if (afterFine.fineLocation === 'granted' && afterFine.backgroundLocation !== 'granted') {
    await TokenStore.requestPermission({ permission: 'backgroundLocation' })
  }
  const afterBackground = await GeofenceBridge.getPermissionsStatus()
  if (afterBackground.notifications !== 'granted') await TokenStore.requestPermission({ permission: 'notifications' })
}

function applyPlace(place: { lat: number; lng: number; label: string }) {
  draft.lat = place.lat
  draft.lng = place.lng
  if (place.label) draft.label = place.label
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
    toast.success('Mapa je na aktuální poloze.')
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Aktuální polohu se nepodařilo zjistit.'
    error.value = message
    toast.error(message)
  } finally {
    locating.value = false
  }
}

async function save() {
  error.value = ''
  saving.value = true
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
        minAlertAt: fromDatetimeLocal(draft.minAlertLocal),
      },
    })
    try {
      await tasks.pushGeofences()
      toast.success('Místo je uložené.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Geofence se nepodařilo zaregistrovat.'
      toast.error(`Místo je uložené, ale ${message}`)
    }
    await navigateTo('/')
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Uložení se nezdařilo.'
    error.value = message
    toast.error(message)
  } finally {
    saving.value = false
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
      <p class="banner">Před uložením místa aplikace požádá o polohu, polohu na pozadí a notifikace. Full-screen intent lze povolit v Nastavení.</p>
      <label class="field">Název
        <input v-model="draft.title">
      </label>
      <label class="field">Poznámka
        <textarea v-model="draft.notes" rows="3" />
      </label>
      <label class="field">Popisek místa
        <input v-model="draft.label" maxlength="120" placeholder="Např. Albert">
      </label>
      <PlaceSearch @found="applyPlace" />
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
      <p v-if="dueEarliestMs != null" class="banner">
        Úkol má termín z Google: {{ dueLabel }}. Připomínka podle polohy nezazní dřív. Vlastní minimální čas se použije jen tehdy, když úkol termín nemá.
      </p>
      <label v-else class="field">Nejdříve upozornit
        <input v-model="draft.minAlertLocal" type="datetime-local">
        <span class="muted small">Když úkol nemá čas z Google, vstup do oblasti před tímto časem alarm nespustí. Po něm už ano. Prázdné pole znamená kdykoli.</span>
      </label>
      <button class="btn btn-ghost" type="button" :disabled="locating || saving" @click="useCurrentLocation">
        <span v-if="locating" class="spinner" aria-hidden="true" />
        {{ locating ? 'Zjišťuji polohu…' : 'Použít aktuální polohu' }}
      </button>
      <button class="btn btn-primary" type="button" :disabled="saving || locating" @click="save">
        <span v-if="saving" class="spinner" aria-hidden="true" />
        {{ saving ? 'Ukládám…' : 'Uložit místo' }}
      </button>
    </div>
  </main>
</template>
