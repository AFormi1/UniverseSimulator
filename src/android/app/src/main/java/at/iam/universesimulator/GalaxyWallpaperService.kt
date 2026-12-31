package at.iam.universesimulator

import android.app.Presentation
import android.content.SharedPreferences
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebView

// shows the page at the chosen address behind the icons of the home screen, the turning Milky Way at first
class GalaxyWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine = GalaxyEngine()

    private inner class GalaxyEngine : Engine() {
        // a wallpaper offers only a surface, so the page is shown on a display of its own that draws there
        private var display: VirtualDisplay? = null
        private var presentation: Presentation? = null
        private var webView: WebView? = null
        private var isPageMissing = false
        private var client: WallpaperClient? = null
        private val settings = WallpaperSettings(this@GalaxyWallpaperService)
        private val addressListener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ ->
            closePage()
            // otherwise it opens when it is next seen
            if (isVisible) showPage()
        }

        override fun onCreate(surfaceHolder: SurfaceHolder) {
            super.onCreate(surfaceHolder)
            settings.addListener(addressListener)
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            val densityDpi = resources.displayMetrics.densityDpi
            val current = display
            if (current != null) {
                current.resize(width, height, densityDpi)
                current.surface = holder.surface
                return
            }
            display = getSystemService(DisplayManager::class.java)
                .createVirtualDisplay("GalaxyWallpaper", width, height, densityDpi, holder.surface, 0)
            showPage()
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            display?.surface = null
            super.onSurfaceDestroyed(holder)
        }

        // a paused page draws nothing, which saves the battery
        override fun onVisibilityChanged(visible: Boolean) {
            val view = webView
            when {
                !visible -> view?.onPause()
                view == null -> showPage()
                else -> {
                    view.onResume()
                    if (isPageMissing) loadPage(view)
                }
            }
        }

        override fun onDestroy() {
            settings.removeListener(addressListener)
            closePage()
            display?.release()
            display = null
            super.onDestroy()
        }

        private fun showPage() {
            val target = display?.display ?: return
            val shown = Presentation(this@GalaxyWallpaperService, target)
            val pageClient = WallpaperClient(settings.address)
            client = pageClient
            val view = createSimulatorWebView(shown.context, pageClient)
            shown.setContentView(view)
            shown.show()
            presentation = shown
            webView = view
            loadPage(view)
        }

        private fun closePage() {
            presentation?.dismiss()
            presentation = null
            webView?.destroy()
            webView = null
        }

        private fun loadPage(view: WebView) {
            isPageMissing = false
            client?.loadPage(view)
        }

        private inner class WallpaperClient(address: String) :
            SimulatorWebViewClient(this@GalaxyWallpaperService, address, onUnreachable = { isPageMissing = true }) {
            // nobody can tap a link here, and a wallpaper must not open the browser
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = false

            // Android removes a wallpaper that crashes, so the page starts again when it is next seen
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                closePage()
                if (isVisible) showPage()
                return true
            }
        }
    }
}
