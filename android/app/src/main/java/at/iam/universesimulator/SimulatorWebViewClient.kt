package at.iam.universesimulator

import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

// serves the page from the assets of the app, under an address that the browser treats like a real website
class SimulatorWebViewClient(private val context: Context) : WebViewClient() {
    private val assetLoader = WebViewAssetLoader.Builder()
        .addPathHandler(ASSETS_PATH, WebViewAssetLoader.AssetsPathHandler(context))
        .build()

    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
        assetLoader.shouldInterceptRequest(request.url)

    // links must not replace the simulator, it would start from the beginning afterwards
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val url = request.url
        if (url.host == WebViewAssetLoader.DEFAULT_DOMAIN) showLicense(url) else openInBrowser(url)
        return true
    }

    private fun showLicense(url: Uri) {
        val text = context.assets.open(url.path.orEmpty().removePrefix(ASSETS_PATH)).bufferedReader().use { it.readText() }
        AlertDialog.Builder(context).setMessage(text).setPositiveButton(R.string.close, null).show()
    }

    private fun openInBrowser(url: Uri) {
        try {
            context.startActivity(Intent(Intent.ACTION_VIEW, url))
        } catch (error: ActivityNotFoundException) {
            Log.w(TAG, "Kein Browser für $url", error)
        }
    }

    companion object {
        private const val TAG = "UniverseSimulator"
        private const val ASSETS_PATH = "/assets/"
        const val START_URL = "https://${WebViewAssetLoader.DEFAULT_DOMAIN}${ASSETS_PATH}index.html"
    }
}
