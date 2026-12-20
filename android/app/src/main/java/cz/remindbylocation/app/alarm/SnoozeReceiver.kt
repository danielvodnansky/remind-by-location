package cz.remindbylocation.app.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import cz.remindbylocation.app.data.AppDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class SnoozeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION_FIRE) return
        val taskId = intent.getStringExtra(AlarmForegroundService.EXTRA_TASK_ID)
        val title = intent.getStringExtra(AlarmForegroundService.EXTRA_TITLE) ?: "Připomínka"
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val known = taskId != null && (
                    taskId == "test" || AppDatabase.get(context).taskGeofences().byId(taskId) != null
                    )
                if (AlarmIntentValidator.isAllowed(taskId, known) && taskId != null) {
                    AlarmForegroundService.start(context, taskId, title)
                }
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        const val ACTION_FIRE = "cz.remindbylocation.app.SNOOZE_FIRE"
    }
}
