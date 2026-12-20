<script setup lang="ts">
import { googleDueEarliestMs } from '@remind/core'

const tasks = useTasksStore()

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
  await tasks.refresh()
  await tasks.pushGeofences()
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
  pendingComplete.value = null
  if (!pending) return
  await tasks.complete(pending.googleTaskId)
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
      <button class="btn btn-ghost btn-small" type="button" @click="syncNow">Sync</button>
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
          <p v-else class="chip dim">Geofence není nastavená</p>
        </NuxtLink>
        <div class="row">
          <span class="muted small">{{ task.notes || 'Bez poznámky' }}</span>
          <button class="btn btn-ghost btn-small" type="button" @click="askComplete(task.googleTaskId, task.title)">Splněno</button>
        </div>
      </article>
    </div>

    <NuxtLink class="fab" to="/tasks/new" aria-label="Nový úkol">+</NuxtLink>
    <ConfirmComplete
      :open="pendingComplete != null"
      :title="pendingComplete?.title ?? ''"
      @cancel="cancelComplete"
      @confirm="confirmComplete"
    />
  </main>
</template>
