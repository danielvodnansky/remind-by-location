package cz.remindbylocation.app.geofence

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import cz.remindbylocation.app.alarm.AlarmForegroundService
import cz.remindbylocation.app.alarm.DeferredAlertScheduler
import cz.remindbylocation.app.data.AlertGate
import cz.remindbylocation.app.data.AppDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                GeofenceRegistrar.restoreFromRoom(context)
                val dao = AppDatabase.get(context).taskGeofences()
                for (row in dao.waiting()) {
                    if (AlertGate.mayRing(System.currentTimeMillis(), row.earliestAlertEpochMs)) {
                        dao.setWaiting(row.googleTaskId, false)
                        AlarmForegroundService.start(context, row.googleTaskId, row.title)
                    } else {
                        val earliest = row.earliestAlertEpochMs ?: continue
                        DeferredAlertScheduler.schedule(context, row.googleTaskId, row.title, earliest)
                    }
                }
            } finally {
                pending.finish()
            }
        }
    }
}
