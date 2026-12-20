<script setup lang="ts">
import { nominatimSearchUrl, parseNominatimHit } from '@remind/core'

const emit = defineEmits<{
  found: [place: { lat: number; lng: number; label: string }]
}>()

const toast = useToast()
const query = ref('')
const searching = ref(false)

async function search() {
  const text = query.value.trim()
  if (!text) {
    toast.error('Zadejte místo k vyhledání.')
    return
  }
  searching.value = true
  try {
    const response = await fetch(nominatimSearchUrl(text), {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error('Vyhledání místa selhalo.')
    const hit = parseNominatimHit(await response.json())
    if (!hit) {
      toast.error('Místo se nenašlo.')
      return
    }
    emit('found', hit)
    toast.success(`Mapa je na místě ${hit.label || text}.`)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Vyhledání místa selhalo.')
  } finally {
    searching.value = false
  }
}
</script>

<template>
  <form class="place-search" @submit.prevent="search">
    <input
      v-model="query"
      class="search"
      type="search"
      placeholder="Hledat místo"
      aria-label="Hledat místo"
      :disabled="searching"
    >
    <button class="btn btn-primary" type="submit" :disabled="searching">
      <span v-if="searching" class="spinner" aria-hidden="true" />
      {{ searching ? 'Hledám…' : 'Najít' }}
    </button>
  </form>
</template>
