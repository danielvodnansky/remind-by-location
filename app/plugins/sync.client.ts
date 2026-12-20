export default defineNuxtPlugin(() => {
  const tasks = useTasksStore()
  const run = async () => {
    await tasks.refresh()
    await tasks.pushGeofences()
  }

  const interval = window.setInterval(() => {
    if (document.visibilityState === 'visible') void run()
  }, 60_000)

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void run()
  })

  if (import.meta.hot) {
    import.meta.hot.dispose(() => window.clearInterval(interval))
  }
})
