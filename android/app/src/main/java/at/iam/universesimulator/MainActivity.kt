package at.iam.universesimulator

import android.annotation.SuppressLint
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

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val transparentBars = SystemBarStyle.dark(Color.TRANSPARENT)
        enableEdgeToEdge(transparentBars, transparentBars)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        webView = WebView(this).apply {
            setBackgroundColor(getColor(R.color.space))
            settings.javaScriptEnabled = true
            // the place for "Mein Himmel" is kept there
            settings.domStorageEnabled = true
            // the system font size would break the layout of the bars
            settings.textZoom = 100
            webViewClient = SimulatorWebViewClient(this@MainActivity)
            webChromeClient = SimulatorChromeClient(this@MainActivity, ::showFullScreen, ::hideFullScreen)
        }
        root = FrameLayout(this).apply { addView(webView) }
        setContentView(root)
        keepClearOfSystemBars(webView)
        onBackPressedDispatcher.addCallback(this) { goBack() }
        webView.loadUrl(SimulatorWebViewClient.START_URL)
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
