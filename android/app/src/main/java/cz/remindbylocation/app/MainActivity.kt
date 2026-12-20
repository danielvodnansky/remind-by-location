package cz.remindbylocation.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import cz.remindbylocation.app.bridge.GeofenceBridge
import cz.remindbylocation.app.bridge.TokenStorePlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(GeofenceBridge::class.java)
        registerPlugin(TokenStorePlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
