package cz.remindbylocation.app.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query

@Dao
interface TaskGeofenceDao {
    @Query("SELECT * FROM task_geofences")
    suspend fun all(): List<TaskGeofenceEntity>

    @Query("SELECT * FROM task_geofences WHERE googleTaskId = :googleTaskId")
    suspend fun byId(googleTaskId: String): TaskGeofenceEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(rows: List<TaskGeofenceEntity>)

    @Query("DELETE FROM task_geofences")
    suspend fun deleteAll()

    @Query("DELETE FROM task_geofences WHERE googleTaskId = :googleTaskId")
    suspend fun deleteById(googleTaskId: String)

    @Query("UPDATE task_geofences SET waitingForEarliest = :waiting WHERE googleTaskId = :googleTaskId")
    suspend fun setWaiting(googleTaskId: String, waiting: Boolean)

    @Query("SELECT * FROM task_geofences WHERE waitingForEarliest = 1")
    suspend fun waiting(): List<TaskGeofenceEntity>
}
