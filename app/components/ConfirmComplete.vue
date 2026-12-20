<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <div v-if="props.open" class="confirm-backdrop" role="presentation" @click.self="emit('cancel')">
    <div class="confirm-dialog card" role="dialog" aria-modal="true" aria-labelledby="confirm-complete-title">
      <h2 id="confirm-complete-title">Označit jako splněné?</h2>
      <p class="muted">Úkol „{{ props.title }}“ se přesune mezi splněné. Tuto akci lze zrušit.</p>
      <div class="confirm-actions">
        <button class="btn btn-ghost" type="button" @click="emit('cancel')">Zrušit</button>
        <button class="btn btn-primary" type="button" @click="emit('confirm')">Splněno</button>
      </div>
    </div>
  </div>
</template>
