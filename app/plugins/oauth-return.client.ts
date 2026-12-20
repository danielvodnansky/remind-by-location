import { Capacitor } from '@capacitor/core'

export default defineNuxtPlugin(async () => {
  if (!Capacitor.isNativePlatform()) return
  const { App } = await import('@capacitor/app')
  const { Browser } = await import('@capacitor/browser')
  await App.addListener('appUrlOpen', async ({ url }) => {
    if (!url.includes('oauth2redirect')) return
    const queryIndex = url.indexOf('?')
    const query = queryIndex >= 0 ? url.slice(queryIndex) : ''
    try {
      await Browser.close()
    } catch {
      // Custom Tabs may already be closed when the redirect returns.
    }
    sessionStorage.setItem('rbl.pkce.returned', '1')
    await navigateTo(`/oauth/callback${query}`)
  })
})
