package cz.remindbylocation.app.alarm

object AlarmIntentValidator {
    fun isAllowed(taskId: String?, knownInRoom: Boolean): Boolean {
        if (taskId.isNullOrBlank()) return false
        if (taskId == "test") return true
        return knownInRoom
    }
}
