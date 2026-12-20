# Capacitor / WebView
-keep class com.getcapacitor.** { *; }
-keep class cz.remindbylocation.app.** { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod public *;
    @com.getcapacitor.annotation.CapacitorPlugin public *;
}

# Room
-keep class androidx.room.** { *; }
-dontwarn androidx.room.**

# Play services
-keep class com.google.android.gms.** { *; }
