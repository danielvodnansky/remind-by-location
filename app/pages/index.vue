<script setup lang="ts">
import { googleDueEarliestMs } from '@remind/core'

const tasks = useTasksStore()
const toast = useToast()
const syncing = ref(false)
const completing = ref(false)

function earliestLabel(task: { due?: string; location: { minAlertAt?: string } | null }) {
  const dueMs = googleDueEarliestMs(task.due)
  if (dueMs != null) return `Nejdříve ${new Date(dueMs).toLocaleString('cs')} · termín Google`
  if (task.location?.minAlertAt) return `Nejdříve ${new Date(task.location.minAlertAt).toLocaleString('cs')}`
  return ''
}

onMounted(async () => {
  await tasks.refresh()
  await tasks.pushGeofences()
})

async function syncNow() {
  syncing.value = true
  try {
    await tasks.refresh()
    if (tasks.state.value.error) throw new Error(tasks.state.value.error)
    await tasks.pushGeofences()
    toast.success('Úkoly jsou synchronizované.')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Synchronizace selhala.')
  } finally {
    syncing.value = false
  }
}

const pendingComplete = ref<{ googleTaskId: string; title: string } | null>(null)

function askComplete(googleTaskId: string, title: string) {
  pendingComplete.value = { googleTaskId, title }
}

function cancelComplete() {
  pendingComplete.value = null
}

async function confirmComplete() {
  const pending = pendingComplete.value
  if (!pending || completing.value) return
  completing.value = true
  try {
    await tasks.complete(pending.googleTaskId)
    pendingComplete.value = null
    toast.success('Úkol je splněný.')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Úkol se nepodařilo dokončit.')
  } finally {
    completing.value = false
  }
}
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <div>
        <h1>Úkoly</h1>
        <p class="muted small">
          {{ tasks.state.value.signedIn ? 'Google Tasks připojeno' : 'Místní režim bez Google účtu' }}
          <span v-if="tasks.state.value.lastSyncAt"> · sync {{ new Date(tasks.state.value.lastSyncAt).toLocaleTimeString('cs') }}</span>
        </p>
      </div>
      <button class="btn btn-ghost btn-small" type="button" :disabled="syncing" @click="syncNow">
        <span v-if="syncing" class="spinner" aria-hidden="true" />
        {{ syncing ? 'Sync…' : 'Sync' }}
      </button>
    </header>

    <div class="stack">
      <p v-if="tasks.state.value.error" class="banner error">{{ tasks.state.value.error }}</p>
      <input v-model="tasks.state.value.query" class="search" type="search" placeholder="Hledat úkol nebo místo">

      <ClientOnly>
        <LocationMap
          :lat="tasks.previewCenter.value.lat"
          :lng="tasks.previewCenter.value.lng"
          :radius-m="tasks.previewCenter.value.radiusM"
          :label="tasks.previewCenter.value.label"
          :interactive="false"
        />
      </ClientOnly>

      <p v-if="tasks.state.value.loading" class="muted">Načítám úkoly…</p>
      <div v-else-if="tasks.filtered.value.length === 0" class="empty card">
        Žádný otevřený úkol.
      </div>
      <article v-for="task in tasks.filtered.value" :key="task.googleTaskId" class="card task-card">
        <NuxtLink :to="`/tasks/${task.googleTaskId}`">
          <h2>{{ task.title }}</h2>
          <p v-if="task.location" class="chip">{{ task.location.label || 'Místo' }} · {{ task.location.radiusM }} m</p>
          <p v-if="earliestLabel(task)" class="chip dim">{{ earliestLabel(task) }}</p>
          <p v-else-if="!task.location" class="chip dim">Geofence není nastavená</p>
        </NuxtLink>
        <div class="row">
          <span class="muted small">{{ task.notes || 'Bez poznámky' }}</span>
          <button class="btn btn-ghost btn-small" type="button" :disabled="completing" @click="askComplete(task.googleTaskId, task.title)">Splněno</button>
        </div>
      </article>
    </div>

    <NuxtLink class="fab" to="/tasks/new" aria-label="Nový úkol">+</NuxtLink>
    <ConfirmComplete
      :open="pendingComplete != null"
      :title="pendingComplete?.title ?? ''"
      :busy="completing"
      @cancel="cancelComplete"
      @confirm="confirmComplete"
    />
  </main>
</template>
