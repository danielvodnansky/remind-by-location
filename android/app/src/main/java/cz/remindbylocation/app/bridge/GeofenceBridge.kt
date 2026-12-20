package cz.remindbylocation.app.bridge

import android.Manifest
import android.app.NotificationManager
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import cz.remindbylocation.app.alarm.AlarmForegroundService
import cz.remindbylocation.app.data.GeofenceValidator
import cz.remindbylocation.app.data.TaskGeofenceEntity
import cz.remindbylocation.app.geofence.GeofenceRegistrar
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "GeofenceBridge")
class GeofenceBridge : Plugin() {
    private val scope = CoroutineScope(Dispatchers.IO)

    @PluginMethod
    fun syncGeofences(call: PluginCall) {
        val raw = call.getArray("geofences") ?: JSArray()
        val rows = mutableListOf<TaskGeofenceEntity>()
        for (i in 0 until raw.length()) {
            val item = raw.getJSONObject(i)
            val id = item.optString("googleTaskId")
            val lat = item.optDouble("latitude")
            val lng = item.optDouble("longitude")
            val radius = item.optDouble("radiusM").toFloat()
            val error = GeofenceValidator.validate(id, lat, lng, radius)
            if (error != null) {
                call.reject("Neplatná geofence na indexu $i")
                return
            }
            val earliest = if (item.has("earliestAlertEpochMs") && !item.isNull("earliestAlertEpochMs")) {
                item.optLong("earliestAlertEpochMs")
            } else {
                null
            }
            rows += TaskGeofenceEntity(
                googleTaskId = id,
                title = item.optString("title").ifBlank { "Připomínka" },
                latitude = lat,
                longitude = lng,
                radiusM = radius,
                updatedAtEpochMs = System.currentTimeMillis(),
                earliestAlertEpochMs = earliest,
            )
        }
        if (rows.size > 100) {
            call.reject("Android dovolí nejvýše 100 geofencí")
            return
        }
        scope.launch {
            try {
                GeofenceRegistrar.replaceAll(context, rows)
                val result = JSObject()
                result.put("registered", rows.size)
                call.resolve(result)
            } catch (error: Exception) {
                call.reject(error.message ?: "Registrace geofencí selhala")
            }
        }
    }

    @PluginMethod
    fun testAlarm(call: PluginCall) {
        val title = call.getString("title") ?: "Zkušební připomínka"
        AlarmForegroundService.start(context, googleTaskId = "test", title = title)
        val result = JSObject()
        result.put("started", true)
        call.resolve(result)
    }

    @PluginMethod
    fun getPermissionsStatus(call: PluginCall) {
        val result = JSObject()
        result.put("fineLocation", permissionState(Manifest.permission.ACCESS_FINE_LOCATION))
        result.put(
            "backgroundLocation",
            if (Build.VERSION.SDK_INT >= 29) {
                permissionState(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
            } else {
                permissionState(Manifest.permission.ACCESS_FINE_LOCATION)
            },
        )
        result.put(
            "notifications",
            if (Build.VERSION.SDK_INT >= 33) permissionState(Manifest.permission.POST_NOTIFICATIONS) else "granted",
        )
        val notifications = context.getSystemService(NotificationManager::class.java)
        result.put(
            "fullScreenIntent",
            if (Build.VERSION.SDK_INT >= 34) notifications.canUseFullScreenIntent() else true,
        )
        val alarmManager = context.getSystemService(android.app.AlarmManager::class.java)
        result.put(
            "exactAlarm",
            if (Build.VERSION.SDK_INT >= 31) alarmManager.canScheduleExactAlarms() else true,
        )
        call.resolve(result)
    }

    @PluginMethod
    fun openFullScreenIntentSettings(call: PluginCall) {
        val intent = if (Build.VERSION.SDK_INT >= 34) {
            android.content.Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT).apply {
                data = android.net.Uri.parse("package:${context.packageName}")
            }
        } else {
            android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = android.net.Uri.parse("package:${context.packageName}")
            }
        }
        activity.startActivity(intent)
        val result = JSObject()
        result.put("opened", true)
        call.resolve(result)
    }

    private fun permissionState(permission: String): String {
        return if (ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED) {
            "granted"
        } else {
            "prompt"
        }
    }
}
