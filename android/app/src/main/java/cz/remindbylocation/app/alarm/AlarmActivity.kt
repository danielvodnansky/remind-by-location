package cz.remindbylocation.app.alarm

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import cz.remindbylocation.app.R
import cz.remindbylocation.app.data.AppDatabase
import kotlinx.coroutines.runBlocking

class AlarmActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
            )
        }
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_alarm)
        val root = findViewById<View>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        ViewCompat.requestApplyInsets(root)

        val taskId = intent.getStringExtra(AlarmForegroundService.EXTRA_TASK_ID)
        val title = intent.getStringExtra(AlarmForegroundService.EXTRA_TITLE)
        val known = runBlocking {
            taskId != null && (taskId == "test" || AppDatabase.get(this@AlarmActivity).taskGeofences().byId(taskId) != null)
        }
        if (!AlarmIntentValidator.isAllowed(taskId, known) || title == null || taskId == null) {
            finish()
            return
        }

        findViewById<TextView>(R.id.alarmTitle).text = title
        findViewById<TextView>(R.id.alarmPlace).text = "Připomínka podle polohy"
        findViewById<Button>(R.id.done).setOnClickListener {
            confirmComplete(taskId)
        }
        findViewById<Button>(R.id.snooze).setOnClickListener {
            AlarmActions.snooze(this, taskId, title)
            finish()
        }
        findViewById<Button>(R.id.silence).setOnClickListener {
            AlarmActions.silence(this)
        }

        when (intent.action) {
            AlarmForegroundService.ACTION_DONE -> confirmComplete(taskId)
            AlarmForegroundService.ACTION_SNOOZE -> {
                AlarmActions.snooze(this, taskId, title)
                finish()
            }
            AlarmForegroundService.ACTION_SILENCE -> AlarmActions.silence(this)
        }
    }

    private fun confirmComplete(taskId: String) {
        AlertDialog.Builder(this)
            .setTitle(R.string.alarm_confirm_title)
            .setMessage(R.string.alarm_confirm_message)
            .setNegativeButton(R.string.alarm_confirm_no, null)
            .setPositiveButton(R.string.alarm_confirm_yes) { _, _ ->
                AlarmActions.complete(this, taskId)
                finish()
            }
            .show()
    }

    companion object {
        fun intent(context: Context, taskId: String, title: String): Intent {
            return Intent(context, AlarmActivity::class.java)
                .putExtra(AlarmForegroundService.EXTRA_TASK_ID, taskId)
                .putExtra(AlarmForegroundService.EXTRA_TITLE, title)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
    }
}
