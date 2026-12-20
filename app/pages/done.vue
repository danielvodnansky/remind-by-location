<script setup lang="ts">
const tasks = useTasksStore()

onMounted(async () => {
  if (tasks.state.value.items.length === 0) await tasks.refresh()
})
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <h1>Splněné</h1>
    </header>
    <div class="stack">
      <p v-if="tasks.state.value.error" class="banner error">{{ tasks.state.value.error }}</p>
      <p v-if="tasks.state.value.loading" class="muted">Načítám úkoly…</p>
      <div v-else-if="tasks.completedItems.value.length === 0" class="empty card">
        Zatím žádný splněný úkol.
      </div>
      <article v-for="task in tasks.completedItems.value" :key="task.googleTaskId" class="card task-card">
        <h2>{{ task.title }}</h2>
        <p v-if="task.location" class="chip">{{ task.location.label || 'Místo' }} · {{ task.location.radiusM }} m</p>
        <p class="muted small">{{ task.notes || 'Bez poznámky' }}</p>
      </article>
    </div>
  </main>
</template>
