package cz.remindbylocation.app.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import cz.remindbylocation.app.data.AlertGate
import cz.remindbylocation.app.data.AppDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class DeferredAlertReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION_FIRE) return
        val taskId = intent.getStringExtra(AlarmForegroundService.EXTRA_TASK_ID) ?: return
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val dao = AppDatabase.get(context).taskGeofences()
                val row = dao.byId(taskId) ?: return@launch
                if (!row.waitingForEarliest) return@launch
                if (!AlertGate.mayRing(System.currentTimeMillis(), row.earliestAlertEpochMs)) {
                    val earliest = row.earliestAlertEpochMs ?: return@launch
                    DeferredAlertScheduler.schedule(context, row.googleTaskId, row.title, earliest)
                    return@launch
                }
                dao.setWaiting(taskId, false)
                AlarmForegroundService.start(context, row.googleTaskId, row.title)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        const val ACTION_FIRE = "cz.remindbylocation.app.DEFERRED_ALERT"
    }
}
