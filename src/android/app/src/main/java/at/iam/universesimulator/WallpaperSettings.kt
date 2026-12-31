package at.iam.universesimulator

import android.content.Context
import android.content.SharedPreferences

// the address that the live wallpaper opens, its parameters decide what it shows
class WallpaperSettings(context: Context) {
    private val preferences = context.getSharedPreferences("wallpaper", Context.MODE_PRIVATE)

    var address: String
        get() = preferences.getString(ADDRESS_KEY, null) ?: DEFAULT_ADDRESS
        set(value) = preferences.edit().putString(ADDRESS_KEY, value).apply()

    // Android only keeps a weak reference to the listener
    fun addListener(listener: SharedPreferences.OnSharedPreferenceChangeListener) =
        preferences.registerOnSharedPreferenceChangeListener(listener)

    fun removeListener(listener: SharedPreferences.OnSharedPreferenceChangeListener) =
        preferences.unregisterOnSharedPreferenceChangeListener(listener)

    companion object {
        // the page shows itself there without sound and controls
        private const val BACKGROUND_PAGE = BuildConfig.SITE_URL + "dynamicBackground"
        const val DEFAULT_ADDRESS = "$BACKGROUND_PAGE?target=milky-way"
        private const val ADDRESS_KEY = "address"

        // the parameters alone are enough, null for an address of something else
        fun completeAddress(input: String): String? {
            val address = if (input.startsWith("?")) BACKGROUND_PAGE + input else input
            return address.takeIf { it == BACKGROUND_PAGE || it.startsWith("$BACKGROUND_PAGE?") }
        }
    }
}
