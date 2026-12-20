import { registerPlugin } from '@capacitor/core'

export interface PermissionStatus {
  fineLocation: 'granted' | 'denied' | 'prompt'
  backgroundLocation: 'granted' | 'denied' | 'prompt'
  notifications: 'granted' | 'denied' | 'prompt'
  fullScreenIntent: boolean
  exactAlarm: boolean
}

export interface GeofenceBridgePlugin {
  syncGeofences(options: {
    geofences: Array<{
      googleTaskId: string
      title: string
      latitude: number
      longitude: number
      radiusM: number
      earliestAlertEpochMs: number | null
    }>
  }): Promise<{ registered: number }>
  testAlarm(options: { title?: string }): Promise<{ started: true }>
  getPermissionsStatus(): Promise<PermissionStatus>
  openFullScreenIntentSettings(): Promise<{ opened: true }>
}

const webFallback: GeofenceBridgePlugin = {
  async syncGeofences(options) {
    return { registered: options.geofences.length }
  },
  async testAlarm() {
    if (typeof window !== 'undefined') {
      window.alert('Zkušební alarm lze spustit jen v aplikaci na telefonu.')
    }
    return { started: true }
  },
  async getPermissionsStatus() {
    return {
      fineLocation: 'prompt',
      backgroundLocation: 'prompt',
      notifications: 'prompt',
      fullScreenIntent: false,
      exactAlarm: false,
    }
  },
  async openFullScreenIntentSettings() {
    return { opened: true }
  },
}

export const GeofenceBridge = registerPlugin<GeofenceBridgePlugin>('GeofenceBridge', {
  web: webFallback,
})
