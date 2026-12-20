package cz.remindbylocation.app.auth

import android.content.Context

class PendingCompletions(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("remind_pending", Context.MODE_PRIVATE)

    fun add(googleTaskId: String) {
        val next = ids().toMutableSet()
        next += googleTaskId
        prefs.edit().putStringSet("ids", next).apply()
    }

    fun consume(): List<String> {
        val current = ids()
        prefs.edit().remove("ids").apply()
        return current
    }

    private fun ids(): List<String> = prefs.getStringSet("ids", emptySet())?.toList().orEmpty()
}
