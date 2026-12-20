package cz.remindbylocation.app.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import cz.remindbylocation.app.auth.PendingCompletions
import cz.remindbylocation.app.geofence.GeofenceRegistrar
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

object AlarmActions {
    fun complete(context: Context, taskId: String) {
        AlarmForegroundService.stop(context)
        if (taskId != "test") {
            PendingCompletions(context).add(taskId)
            CoroutineScope(Dispatchers.IO).launch {
                GeofenceRegistrar.removeOne(context, taskId)
            }
        }
    }

    fun snooze(context: Context, taskId: String, title: String) {
        AlarmForegroundService.stop(context)
        val intent = Intent(context, SnoozeReceiver::class.java)
            .setAction(SnoozeReceiver.ACTION_FIRE)
            .putExtra(AlarmForegroundService.EXTRA_TASK_ID, taskId)
            .putExtra(AlarmForegroundService.EXTRA_TITLE, title)
        val pending = PendingIntent.getBroadcast(
            context,
            taskId.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val triggerAt = System.currentTimeMillis() + 10 * 60 * 1000
        val alarmManager = context.getSystemService(AlarmManager::class.java)
        if (Build.VERSION.SDK_INT >= 31 && !alarmManager.canScheduleExactAlarms()) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending)
        } else if (Build.VERSION.SDK_INT >= 23) {
            alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending)
        } else {
            alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pending)
        }
    }

    fun silence(context: Context) {
        AlarmForegroundService.silence(context)
    }
}
