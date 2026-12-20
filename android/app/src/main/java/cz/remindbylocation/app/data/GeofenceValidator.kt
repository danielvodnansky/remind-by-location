package cz.remindbylocation.app.data

object GeofenceValidator {
    fun validate(
        googleTaskId: String,
        latitude: Double,
        longitude: Double,
        radiusM: Float,
    ): String? {
        if (googleTaskId.isBlank()) return "Chybí googleTaskId"
        if (latitude !in -90.0..90.0) return "Neplatná zeměpisná šířka"
        if (longitude !in -180.0..180.0) return "Neplatná zeměpisná délka"
        if (radiusM !in 100f..500f) return "Poloměr musí být 100–500 m"
        return null
    }
}
