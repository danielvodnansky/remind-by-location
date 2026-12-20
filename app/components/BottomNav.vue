<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <nav class="bottom-nav" aria-label="Hlavní navigace">
    <NuxtLink to="/" :class="{ active: route.path === '/' }">
      <span aria-hidden="true">☰</span>
      Úkoly
    </NuxtLink>
    <NuxtLink to="/map" :class="{ active: route.path === '/map' }">
      <span aria-hidden="true">⌖</span>
      Mapa
    </NuxtLink>
    <NuxtLink to="/done" :class="{ active: route.path === '/done' }">
      <span aria-hidden="true">✓</span>
      Splněné
    </NuxtLink>
    <NuxtLink to="/settings" :class="{ active: route.path.startsWith('/settings') }">
      <span aria-hidden="true">⚙</span>
      Nastavení
    </NuxtLink>
  </nav>
</template>
