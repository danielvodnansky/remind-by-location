<script setup lang="ts">
const tasks = useTasksStore()
const toast = useToast()
const title = ref('')
const notes = ref('')
const error = ref('')
const saving = ref(false)

async function save() {
  error.value = ''
  if (!title.value.trim()) {
    error.value = 'Zadejte název úkolu.'
    toast.error('Zadejte název úkolu.')
    return
  }
  saving.value = true
  try {
    const id = await tasks.createTask({ title: title.value.trim(), notes: notes.value })
    toast.success('Úkol je uložený.')
    await navigateTo(`/tasks/${id}`)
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
      <h1>Nový úkol</h1>
    </header>
    <form class="stack" novalidate @submit.prevent="save">
      <p v-if="error" class="banner error">{{ error }}</p>
      <label class="field">Název
        <input v-model="title" maxlength="1024" :disabled="saving">
      </label>
      <label class="field">Poznámka
        <textarea v-model="notes" rows="4" maxlength="7000" :disabled="saving" />
      </label>
      <button class="btn btn-primary" type="submit" :disabled="saving">
        <span v-if="saving" class="spinner" aria-hidden="true" />
        {{ saving ? 'Ukládám…' : 'Uložit a vybrat místo' }}
      </button>
    </form>
  </main>
</template>
