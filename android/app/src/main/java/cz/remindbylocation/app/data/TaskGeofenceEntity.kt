package cz.remindbylocation.app.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "task_geofences")
data class TaskGeofenceEntity(
    @PrimaryKey val googleTaskId: String,
    val title: String,
    val latitude: Double,
    val longitude: Double,
    val radiusM: Float,
    val updatedAtEpochMs: Long,
    val earliestAlertEpochMs: Long? = null,
    val waitingForEarliest: Boolean = false,
)
