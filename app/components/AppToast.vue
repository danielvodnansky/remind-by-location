<script setup lang="ts">
const toast = useToast()
</script>

<template>
  <div class="toast-stack" aria-live="polite">
    <p
      v-for="item in toast.toasts.value"
      :key="item.id"
      class="toast"
      :class="item.kind"
    >
      {{ item.text }}
    </p>
  </div>
</template>
