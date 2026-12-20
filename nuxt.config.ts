export default defineNuxtConfig({
  ssr: false,
  compatibilityDate: '2026-12-01',
  nitro: {
    preset: 'static',
  },
  typescript: {
    strict: true,
    typeCheck: true,
  },
  modules: ['@nuxt/eslint'],
  css: ['~/assets/css/main.css', 'leaflet/dist/leaflet.css'],
  runtimeConfig: {
    public: {
      googleClientId: '',
      googleTaskListId: '@default',
    },
  },
  app: {
    head: {
      title: 'Remind by location',
      htmlAttrs: { lang: 'cs' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#0B1220' },
      ],
    },
  },
})
