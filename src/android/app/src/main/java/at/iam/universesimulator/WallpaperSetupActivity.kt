package at.iam.universesimulator

import android.app.Activity
import android.app.WallpaperManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

// Opens the preview of the live wallpaper. Many phones hide such wallpapers deep in their settings.
class WallpaperSetupActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val wallpaper = ComponentName(this, GalaxyWallpaperService::class.java)
        try {
            startActivity(
                Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                    .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, wallpaper),
            )
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, R.string.wallpaper_unsupported, Toast.LENGTH_LONG).show()
        }
        finish()
    }
}
