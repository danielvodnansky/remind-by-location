<script setup lang="ts">
const tasks = useTasksStore()
const title = ref('')
const notes = ref('')
const error = ref('')

async function save() {
  error.value = ''
  if (!title.value.trim()) {
    error.value = 'Zadejte název úkolu.'
    return
  }
  await tasks.createTask({ title: title.value.trim(), notes: notes.value })
  const created = tasks.state.value.items.find(task => task.title === title.value.trim())
  if (created) await navigateTo(`/tasks/${created.googleTaskId}`)
  else await navigateTo('/')
}
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <NuxtLink to="/">← Zpět</NuxtLink>
      <h1>Nový úkol</h1>
    </header>
    <form class="stack" novalidate @submit.prevent="save">
      <p v-if="error" class="banner error">{{ error }}</p>
      <label class="field">Název
        <input v-model="title" maxlength="1024">
      </label>
      <label class="field">Poznámka
        <textarea v-model="notes" rows="4" maxlength="7000" />
      </label>
      <button class="btn btn-primary" type="submit">Uložit a vybrat místo</button>
    </form>
  </main>
</template>
