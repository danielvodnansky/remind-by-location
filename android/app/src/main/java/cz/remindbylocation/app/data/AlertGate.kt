package cz.remindbylocation.app.data

object AlertGate {
    fun mayRing(nowMs: Long, earliestAlertEpochMs: Long?): Boolean {
        return earliestAlertEpochMs == null || nowMs >= earliestAlertEpochMs
    }
}
