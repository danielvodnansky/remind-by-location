package cz.remindbylocation.app.bridge

import android.Manifest
import android.os.Build
import androidx.core.app.ActivityCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import cz.remindbylocation.app.auth.PendingCompletions
import cz.remindbylocation.app.auth.TokenRefresher
import cz.remindbylocation.app.auth.TokenStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "TokenStore")
class TokenStorePlugin : Plugin() {
    private val scope = CoroutineScope(Dispatchers.IO)

    @PluginMethod
    fun saveSession(call: PluginCall) {
        val access = call.getString("accessToken").orEmpty()
        if (access.isBlank()) {
            call.reject("Chybí accessToken")
            return
        }
        TokenStore(context).saveSession(
            accessToken = access,
            refreshToken = call.getString("refreshToken"),
            expiresAtEpochMs = call.getLong("expiresAtEpochMs") ?: (System.currentTimeMillis() + 3600_000),
        )
        call.resolve()
    }

    @PluginMethod
    fun getAccessToken(call: PluginCall) {
        scope.launch {
            val store = TokenStore(context)
            var access = store.accessToken()
            val expiresAt = store.expiresAt()
            val refresh = store.refreshToken()
            if ((access.isNullOrBlank() || System.currentTimeMillis() > expiresAt - 30_000) && !refresh.isNullOrBlank()) {
                val clientId = call.getString("clientId")
                    ?: context.packageManager.getApplicationInfo(context.packageName, android.content.pm.PackageManager.GET_META_DATA)
                        .metaData?.getString("googleClientId").orEmpty()
                val refreshed = TokenRefresher.refresh(clientId.ifBlank { "" }, refresh)
                if (refreshed != null) {
                    store.saveSession(refreshed.first, refresh, refreshed.second)
                    access = refreshed.first
                }
            }
            val result = JSObject()
            result.put("accessToken", access)
            result.put("signedIn", store.signedIn())
            call.resolve(result)
        }
    }

    @PluginMethod
    fun clearSession(call: PluginCall) {
        TokenStore(context).clear()
        call.resolve()
    }

    @PluginMethod
    fun consumePendingCompletions(call: PluginCall) {
        val ids = PendingCompletions(context).consume()
        val array = JSArray()
        ids.forEach { array.put(it) }
        val result = JSObject()
        result.put("googleTaskIds", array)
        call.resolve(result)
    }

    @PluginMethod
    fun requestPermission(call: PluginCall) {
        val permission = when (call.getString("permission")) {
            "fineLocation" -> Manifest.permission.ACCESS_FINE_LOCATION
            "backgroundLocation" -> if (Build.VERSION.SDK_INT >= 29) {
                Manifest.permission.ACCESS_BACKGROUND_LOCATION
            } else {
                Manifest.permission.ACCESS_FINE_LOCATION
            }
            "notifications" -> if (Build.VERSION.SDK_INT >= 33) Manifest.permission.POST_NOTIFICATIONS else null
            else -> null
        }
        if (permission == null || ActivityCompat.checkSelfPermission(context, permission) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            call.resolve()
            return
        }
        bridge.saveCall(call)
        pendingPermissionCall = call
        ActivityCompat.requestPermissions(activity, arrayOf(permission), PERMISSION_REQUEST)
    }

    override fun handleRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray,
    ) {
        super.handleRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != PERMISSION_REQUEST) return
        val call = pendingPermissionCall ?: return
        pendingPermissionCall = null
        call.resolve()
        bridge.releaseCall(call)
    }

    companion object {
        private const val PERMISSION_REQUEST = 7101
        private var pendingPermissionCall: PluginCall? = null
    }
}
