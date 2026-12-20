export interface ToastMessage {
  id: number
  text: string
  kind: 'success' | 'error'
}

export function useToast() {
  const toasts = useState<ToastMessage[]>('app-toasts', () => [])

  function show(text: string, kind: 'success' | 'error') {
    const id = Date.now() + Math.random()
    toasts.value = [...toasts.value, { id, text, kind }]
    window.setTimeout(() => {
      toasts.value = toasts.value.filter(toast => toast.id !== id)
    }, 4200)
  }

  return {
    toasts,
    success: (text: string) => show(text, 'success'),
    error: (text: string) => show(text, 'error'),
  }
}
