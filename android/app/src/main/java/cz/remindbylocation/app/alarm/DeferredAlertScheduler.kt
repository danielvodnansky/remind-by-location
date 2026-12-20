package cz.remindbylocation.app.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

object DeferredAlertScheduler {
    fun schedule(context: Context, taskId: String, title: String, triggerAtEpochMs: Long) {
        val pending = pendingIntent(context, taskId, title)
        val alarmManager = context.getSystemService(AlarmManager::class.java)
        if (Build.VERSION.SDK_INT >= 31 && !alarmManager.canScheduleExactAlarms()) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtEpochMs, pending)
        } else if (Build.VERSION.SDK_INT >= 23) {
            alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtEpochMs, pending)
        } else {
            alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtEpochMs, pending)
        }
    }

    fun cancel(context: Context, taskId: String, title: String) {
        val alarmManager = context.getSystemService(AlarmManager::class.java)
        alarmManager.cancel(pendingIntent(context, taskId, title))
    }

    private fun pendingIntent(context: Context, taskId: String, title: String): PendingIntent {
        val intent = Intent(context, DeferredAlertReceiver::class.java)
            .setAction(DeferredAlertReceiver.ACTION_FIRE)
            .putExtra(AlarmForegroundService.EXTRA_TASK_ID, taskId)
            .putExtra(AlarmForegroundService.EXTRA_TITLE, title)
        return PendingIntent.getBroadcast(
            context,
            ("deferred-$taskId").hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }
}
