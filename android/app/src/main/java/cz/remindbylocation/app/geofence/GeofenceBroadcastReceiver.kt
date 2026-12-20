package cz.remindbylocation.app.geofence

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.google.android.gms.location.Geofence
import com.google.android.gms.location.GeofencingEvent
import cz.remindbylocation.app.alarm.AlarmForegroundService
import cz.remindbylocation.app.alarm.DeferredAlertScheduler
import cz.remindbylocation.app.data.AlertGate
import cz.remindbylocation.app.data.AppDatabase
import cz.remindbylocation.app.data.TaskGeofenceDao
import cz.remindbylocation.app.data.TaskGeofenceEntity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class GeofenceBroadcastReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val event = GeofencingEvent.fromIntent(intent) ?: return
        if (event.hasError()) return
        val ids = event.triggeringGeofences?.map { it.requestId }.orEmpty()
        if (ids.isEmpty()) return
        val transition = event.geofenceTransition
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val dao = AppDatabase.get(context).taskGeofences()
                for (id in ids) {
                    val row = dao.byId(id) ?: continue
                    if (transition == Geofence.GEOFENCE_TRANSITION_ENTER) {
                        onEnter(context, dao, row)
                    } else if (transition == Geofence.GEOFENCE_TRANSITION_EXIT) {
                        onExit(context, dao, row)
                    }
                }
            } finally {
                pending.finish()
            }
        }
    }

    private suspend fun onEnter(context: Context, dao: TaskGeofenceDao, row: TaskGeofenceEntity) {
        if (AlertGate.mayRing(System.currentTimeMillis(), row.earliestAlertEpochMs)) {
            dao.setWaiting(row.googleTaskId, false)
            DeferredAlertScheduler.cancel(context, row.googleTaskId, row.title)
            AlarmForegroundService.start(context, row.googleTaskId, row.title)
            return
        }
        val earliest = row.earliestAlertEpochMs ?: return
        dao.setWaiting(row.googleTaskId, true)
        DeferredAlertScheduler.schedule(context, row.googleTaskId, row.title, earliest)
    }

    private suspend fun onExit(context: Context, dao: TaskGeofenceDao, row: TaskGeofenceEntity) {
        dao.setWaiting(row.googleTaskId, false)
        DeferredAlertScheduler.cancel(context, row.googleTaskId, row.title)
    }
}
