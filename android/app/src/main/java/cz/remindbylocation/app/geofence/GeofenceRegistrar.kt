package cz.remindbylocation.app.geofence

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import com.google.android.gms.location.Geofence
import com.google.android.gms.location.GeofencingRequest
import com.google.android.gms.location.LocationServices
import cz.remindbylocation.app.data.AppDatabase
import cz.remindbylocation.app.data.TaskGeofenceEntity
import kotlinx.coroutines.tasks.await

object GeofenceRegistrar {
    suspend fun replaceAll(context: Context, rows: List<TaskGeofenceEntity>) {
        val dao = AppDatabase.get(context).taskGeofences()
        removeAll(context)
        dao.deleteAll()
        if (rows.isNotEmpty()) {
            dao.upsertAll(rows)
            register(context, rows)
        }
    }

    suspend fun restoreFromRoom(context: Context) {
        val rows = AppDatabase.get(context).taskGeofences().all()
        removeAll(context)
        if (rows.isNotEmpty()) register(context, rows)
    }

    suspend fun removeOne(context: Context, googleTaskId: String) {
        AppDatabase.get(context).taskGeofences().deleteById(googleTaskId)
        LocationServices.getGeofencingClient(context).removeGeofences(listOf(googleTaskId)).await()
    }

    private suspend fun removeAll(context: Context) {
        runCatching {
            LocationServices.getGeofencingClient(context).removeGeofences(pendingIntent(context)).await()
        }
    }

    @SuppressLint("MissingPermission")
    private suspend fun register(context: Context, rows: List<TaskGeofenceEntity>) {
        val geofences = rows.map { row ->
            Geofence.Builder()
                .setRequestId(row.googleTaskId)
                .setCircularRegion(row.latitude, row.longitude, row.radiusM)
                .setExpirationDuration(Geofence.NEVER_EXPIRE)
                .setTransitionTypes(
                    Geofence.GEOFENCE_TRANSITION_ENTER or Geofence.GEOFENCE_TRANSITION_EXIT,
                )
                .build()
        }
        val request = GeofencingRequest.Builder()
            .setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER)
            .addGeofences(geofences)
            .build()
        LocationServices.getGeofencingClient(context)
            .addGeofences(request, pendingIntent(context))
            .await()
    }

    private fun pendingIntent(context: Context): PendingIntent {
        val intent = Intent(context, GeofenceBroadcastReceiver::class.java)
        return PendingIntent.getBroadcast(
            context,
            1001,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE,
        )
    }
}
