package cz.remindbylocation.app.auth

import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

object TokenRefresher {
    fun refresh(clientId: String, refreshToken: String): Pair<String, Long>? {
        if (clientId.isBlank() || refreshToken.isBlank()) return null
        val body = listOf(
            "client_id" to clientId,
            "refresh_token" to refreshToken,
            "grant_type" to "refresh_token",
        ).joinToString("&") { (key, value) ->
            "${URLEncoder.encode(key, Charsets.UTF_8.name())}=${URLEncoder.encode(value, Charsets.UTF_8.name())}"
        }
        val connection = (URL("https://oauth2.googleapis.com/token").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            setRequestProperty("Content-Type", "application/x-www-form-urlencoded")
        }
        return try {
            OutputStreamWriter(connection.outputStream).use { it.write(body) }
            if (connection.responseCode !in 200..299) return null
            val json = JSONObject(connection.inputStream.bufferedReader().readText())
            val access = json.optString("access_token")
            val expiresIn = json.optLong("expires_in", 3600L)
            if (access.isBlank()) null else access to (System.currentTimeMillis() + expiresIn * 1000)
        } finally {
            connection.disconnect()
        }
    }
}
