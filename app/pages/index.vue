<script setup lang="ts">
const tasks = useTasksStore()

onMounted(async () => {
  await tasks.refresh()
  await tasks.pushGeofences()
})

async function syncNow() {
  await tasks.refresh()
  await tasks.pushGeofences()
}

async function complete(googleTaskId: string) {
  await tasks.complete(googleTaskId)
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
          <p v-else class="chip dim">Geofence není nastavená</p>
        </NuxtLink>
        <div class="row">
          <span class="muted small">{{ task.notes || 'Bez poznámky' }}</span>
          <button class="btn btn-ghost btn-small" type="button" @click="complete(task.googleTaskId)">Splněno</button>
        </div>
      </article>
    </div>

    <NuxtLink class="fab" to="/tasks/new" aria-label="Nový úkol">+</NuxtLink>
  </main>
</template>
