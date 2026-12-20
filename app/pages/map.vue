<script setup lang="ts">
const tasks = useTasksStore()

onMounted(async () => {
  if (tasks.state.value.items.length === 0) await tasks.refresh()
})

const located = computed(() => tasks.state.value.items.filter(task => task.location && task.status !== 'completed'))
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <h1>Mapa</h1>
    </header>
    <div class="stack">
      <p class="muted">Mapa otevírá stejný výběr polohy jako karta úkolu. Splněné úkoly jsou na obrazovce Splněné.</p>
      <div v-if="located.length === 0" class="empty card">Žádný úkol zatím nemá místo.</div>
      <article v-for="task in located" :key="task.googleTaskId" class="card task-card">
        <ClientOnly>
          <LocationMap
            :lat="task.location!.lat"
            :lng="task.location!.lng"
            :radius-m="task.location!.radiusM"
            :label="task.location!.label || task.title"
            :interactive="false"
          />
        </ClientOnly>
        <NuxtLink :to="`/tasks/${task.googleTaskId}`">
          <h2>{{ task.title }}</h2>
          <p class="chip">{{ task.location?.label || 'Místo' }} · {{ task.location?.radiusM }} m</p>
        </NuxtLink>
      </article>
    </div>
  </main>
</template>
