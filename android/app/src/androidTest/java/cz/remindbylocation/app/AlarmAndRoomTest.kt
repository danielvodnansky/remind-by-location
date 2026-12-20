package cz.remindbylocation.app

import android.content.Intent
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import cz.remindbylocation.app.alarm.AlarmActivity
import cz.remindbylocation.app.alarm.AlarmForegroundService
import cz.remindbylocation.app.data.AppDatabase
import cz.remindbylocation.app.data.TaskGeofenceEntity
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AlarmAndRoomTest {
    @Test
    fun roomStoresRowByGoogleTaskId() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val dao = AppDatabase.get(context).taskGeofences()
        dao.deleteAll()
        dao.upsertAll(
            listOf(
                TaskGeofenceEntity(
                    googleTaskId = "abc",
                    title = "Mléko",
                    latitude = 50.0,
                    longitude = 14.0,
                    radiusM = 150f,
                    updatedAtEpochMs = 1L,
                    earliestAlertEpochMs = 1_800_000_000_000L,
                ),
            ),
        )
        val row = dao.byId("abc")
        assertNotNull(row)
        assertEquals("Mléko", row?.title)
    }

    @Test
    fun alarmActivityShowsThreeActions() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val intent = Intent(context, AlarmActivity::class.java)
            .putExtra(AlarmForegroundService.EXTRA_TASK_ID, "test")
            .putExtra(AlarmForegroundService.EXTRA_TITLE, "Zkouška")
        ActivityScenario.launch<AlarmActivity>(intent).use { scenario ->
            scenario.onActivity { activity ->
                assertNotNull(activity.findViewById(R.id.done))
                assertNotNull(activity.findViewById(R.id.snooze))
                assertNotNull(activity.findViewById(R.id.silence))
            }
        }
    }
}
