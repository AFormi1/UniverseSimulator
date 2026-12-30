package at.iam.universesimulator

import android.app.AlertDialog
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : ComponentActivity() {
    private lateinit var root: FrameLayout
    private lateinit var webView: WebView
    private val client = SimulatorWebViewClient(this, BuildConfig.SITE_URL, ::offerRetry)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val transparentBars = SystemBarStyle.dark(Color.TRANSPARENT)
        enableEdgeToEdge(transparentBars, transparentBars)

        webView = createSimulatorWebView(this, client)
        webView.webChromeClient = SimulatorChromeClient(this, ::showFullScreen, ::hideFullScreen)
        root = FrameLayout(this).apply { addView(webView) }
        setContentView(root)
        keepClearOfSystemBars(webView)
        onBackPressedDispatcher.addCallback(this) { goBack() }
        client.loadPage(webView)
    }

    // the app often stays open for days, so opening it again looks for a new version too
    override fun onRestart() {
        super.onRestart()
        client.reloadIfOutdated(webView)
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        root.removeAllViews()
        webView.destroy()
        super.onDestroy()
    }

    private fun keepClearOfSystemBars(view: View) {
        ViewCompat.setOnApplyWindowInsetsListener(view) { _, windowInsets ->
            val covered = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime(),
            )
            view.layoutParams = (view.layoutParams as FrameLayout.LayoutParams).apply {
                setMargins(covered.left, covered.top, covered.right, covered.bottom)
            }
            WindowInsetsCompat.CONSUMED
        }
    }

    // the page closes what is open there, otherwise the app goes to the background and keeps its state
    private fun goBack() {
        webView.evaluateJavascript("window.SIM?.goBack() ?? false") { hasGoneBack ->
            if (hasGoneBack != "true") moveTaskToBack(true)
        }
    }

    private fun offerRetry(view: WebView) {
        AlertDialog.Builder(this)
            .setMessage(R.string.page_unreachable)
            .setPositiveButton(R.string.retry) { _, _ -> client.loadPage(view) }
            .setCancelable(false)
            .show()
    }

    private fun showFullScreen(picture: View) {
        picture.keepScreenOn = true
        root.addView(picture)
        WindowCompat.getInsetsController(window, root).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }

    private fun hideFullScreen(picture: View) {
        root.removeView(picture)
        WindowCompat.getInsetsController(window, root).show(WindowInsetsCompat.Type.systemBars())
    }
}
