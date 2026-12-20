package cz.remindbylocation.app.auth

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

class TokenStore(context: Context) {
    private val prefs = EncryptedSharedPreferences.create(
        context,
        "remind_tokens",
        MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
    )

    fun saveSession(accessToken: String, refreshToken: String?, expiresAtEpochMs: Long) {
        prefs.edit()
            .putString("access_token", accessToken)
            .putLong("expires_at", expiresAtEpochMs)
            .apply()
        if (!refreshToken.isNullOrBlank()) {
            saveRefreshToken(refreshToken)
        }
    }

    fun saveRefreshToken(token: String) {
        prefs.edit().putString("refresh_token", token).apply()
    }

    fun refreshToken(): String? = prefs.getString("refresh_token", null)

    fun accessToken(): String? = prefs.getString("access_token", null)

    fun expiresAt(): Long = prefs.getLong("expires_at", 0L)

    fun signedIn(): Boolean = !refreshToken().isNullOrBlank() || !accessToken().isNullOrBlank()

    fun clear() {
        prefs.edit().clear().apply()
    }
}
