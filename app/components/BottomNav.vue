<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <nav class="bottom-nav" aria-label="Hlavní navigace">
    <NuxtLink to="/" :class="{ active: route.path === '/' }">
      <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
      Úkoly
    </NuxtLink>
    <NuxtLink to="/map" :class="{ active: route.path === '/map' }">
      <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z" />
        <circle cx="12" cy="10" r="2.4" />
      </svg>
      Mapa
    </NuxtLink>
    <NuxtLink to="/done" :class="{ active: route.path === '/done' }">
      <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12.5 9.5 17 19 7.5" />
      </svg>
      Splněné
    </NuxtLink>
    <NuxtLink to="/settings" :class="{ active: route.path.startsWith('/settings') }">
      <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6.1 6.1l1.6 1.6M16.3 16.3l1.6 1.6M17.9 6.1l-1.6 1.6M7.7 16.3l-1.6 1.6" />
      </svg>
      Nastavení
    </NuxtLink>
  </nav>
</template>
