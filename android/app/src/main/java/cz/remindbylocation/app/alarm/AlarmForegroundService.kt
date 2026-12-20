package cz.remindbylocation.app.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.IBinder
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import cz.remindbylocation.app.R

class AlarmForegroundService : Service() {
    private var player: MediaPlayer? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_SILENCE_INTERNAL -> {
                stopSoundAndVibration()
                return START_STICKY
            }
        }
        val taskId = intent?.getStringExtra(EXTRA_TASK_ID).orEmpty()
        val title = intent?.getStringExtra(EXTRA_TITLE).orEmpty().ifBlank { "Připomínka" }
        if (taskId.isBlank()) {
            stopSelf()
            return START_NOT_STICKY
        }
        ensureChannel()
        startForeground(NOTIFICATION_ID, buildNotification(taskId, title))
        startSound()
        startVibration()
        startActivity(AlarmActivity.intent(this, taskId, title))
        return START_STICKY
    }

    override fun onDestroy() {
        stopSoundAndVibration()
        super.onDestroy()
    }

    private fun buildNotification(taskId: String, title: String): Notification {
        val fullScreen = PendingIntent.getActivity(
            this,
            taskId.hashCode(),
            AlarmActivity.intent(this, taskId, title),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_alarm)
            .setContentTitle(title)
            .setContentText("Jste na místě připomínky")
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setOngoing(true)
            .setFullScreenIntent(fullScreen, true)
            .addAction(0, "Splněno", action(taskId, title, ACTION_DONE))
            .addAction(0, "Odložit 10 min", action(taskId, title, ACTION_SNOOZE))
            .addAction(0, "Ztišit", action(taskId, title, ACTION_SILENCE))
            .build()
    }

    private fun action(taskId: String, title: String, action: String): PendingIntent {
        val intent = AlarmActivity.intent(this, taskId, title).setAction(action)
        return PendingIntent.getActivity(
            this,
            (taskId + action).hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun startSound() {
        stopSoundAndVibration()
        val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
        player = MediaPlayer().apply {
            setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build(),
            )
            setDataSource(this@AlarmForegroundService, uri)
            isLooping = true
            prepare()
            start()
        }
    }

    private fun startVibration() {
        val pattern = longArrayOf(0, 600, 400)
        vibrator().vibrate(VibrationEffect.createWaveform(pattern, 0))
    }

    private fun stopSoundAndVibration() {
        player?.runCatching {
            stop()
            release()
        }
        player = null
        vibrator().cancel()
    }

    private fun vibrator(): Vibrator {
        return if (Build.VERSION.SDK_INT >= 31) {
            getSystemService(VibratorManager::class.java).defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(VIBRATOR_SERVICE) as Vibrator
        }
    }

    private fun ensureChannel() {
        val channel = NotificationChannel(CHANNEL_ID, "Připomínky", NotificationManager.IMPORTANCE_HIGH).apply {
            setSound(null, null)
            enableVibration(false)
        }
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    companion object {
        const val CHANNEL_ID = "location_alarm"
        const val NOTIFICATION_ID = 42
        const val EXTRA_TASK_ID = "googleTaskId"
        const val EXTRA_TITLE = "title"
        const val ACTION_DONE = "cz.remindbylocation.app.DONE"
        const val ACTION_SNOOZE = "cz.remindbylocation.app.SNOOZE"
        const val ACTION_SILENCE = "cz.remindbylocation.app.SILENCE"
        const val ACTION_STOP = "cz.remindbylocation.app.STOP"
        const val ACTION_SILENCE_INTERNAL = "cz.remindbylocation.app.SILENCE_INTERNAL"

        fun start(context: Context, googleTaskId: String, title: String) {
            val intent = Intent(context, AlarmForegroundService::class.java)
                .putExtra(EXTRA_TASK_ID, googleTaskId)
                .putExtra(EXTRA_TITLE, title)
            context.startForegroundService(intent)
        }

        fun stop(context: Context) {
            context.startService(Intent(context, AlarmForegroundService::class.java).setAction(ACTION_STOP))
            context.getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
        }

        fun silence(context: Context) {
            context.startService(
                Intent(context, AlarmForegroundService::class.java).setAction(ACTION_SILENCE_INTERNAL),
            )
        }
    }
}
