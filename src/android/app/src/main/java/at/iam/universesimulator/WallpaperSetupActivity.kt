package at.iam.universesimulator

import android.app.Activity
import android.app.AlertDialog
import android.app.WallpaperManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.os.Bundle
import android.text.InputType
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.Toast

// Asks for the address of the live wallpaper and opens its preview. Many phones hide such wallpapers deep in their
// settings.
class WallpaperSetupActivity : Activity() {
    private val settings by lazy { WallpaperSettings(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val addressInput = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI or
                InputType.TYPE_TEXT_FLAG_MULTI_LINE
            contentDescription = getString(R.string.wallpaper_address)
            // the field saves its own text when the phone is turned
            id = R.id.wallpaper_address
            // so that a pasted address replaces the old one
            setSelectAllOnFocus(true)
            showAddress(settings.address)
        }
        val margin = (DIALOG_MARGIN_DP * resources.displayMetrics.density).toInt()
        val content = FrameLayout(this).apply {
            setPadding(margin, 0, margin, 0)
            addView(addressInput)
        }
        val dialog = AlertDialog.Builder(this)
            .setTitle(R.string.wallpaper_address)
            .setMessage(R.string.wallpaper_address_hint)
            .setView(content)
            .setPositiveButton(R.string.apply, null)
            .setNeutralButton(R.string.reset, null)
            .setNegativeButton(android.R.string.cancel) { _, _ -> finish() }
            .setOnCancelListener { finish() }
            .show()
        // set here, because the ones of the builder would always close the dialog
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val address = WallpaperSettings.completeAddress(addressInput.text.toString().trim())
            if (address == null) {
                addressInput.error = getString(R.string.wallpaper_address_invalid, WallpaperSettings.DEFAULT_ADDRESS)
            } else {
                dialog.dismiss()
                apply(address)
            }
        }
        dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener {
            addressInput.error = null
            addressInput.showAddress(WallpaperSettings.DEFAULT_ADDRESS)
        }
    }

    private fun EditText.showAddress(address: String) {
        setText(address)
        setSelection(text.length)
    }

    private fun apply(address: String) {
        settings.address = address
        val wallpaper = ComponentName(this, GalaxyWallpaperService::class.java)
        val isInUse = WallpaperManager.getInstance(this).wallpaperInfo?.component == wallpaper
        // the one in use changes by itself
        if (isInUse) Toast.makeText(this, R.string.wallpaper_changed, Toast.LENGTH_SHORT).show()
        else openPreview(wallpaper)
        finish()
    }

    private fun openPreview(wallpaper: ComponentName) {
        try {
            startActivity(
                Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                    .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, wallpaper),
            )
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, R.string.wallpaper_unsupported, Toast.LENGTH_LONG).show()
        }
    }

    private companion object {
        const val DIALOG_MARGIN_DP = 20
    }
}
