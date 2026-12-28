package at.iam.universesimulator

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

// keeps the view on the page of the web server and falls back to the copy on the phone when that is out of reach
open class SimulatorWebViewClient(
    private val context: Context,
    private val address: String,
    private val onUnreachable: (WebView) -> Unit,
) : WebViewClient() {
    // links must not replace the simulator, it would start from the beginning afterwards
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        openInBrowser(request.url)
        return true
    }

    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
        if (request.isForMainFrame) useCopy(view)
    }

    override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
        if (request.isForMainFrame) useCopy(view)
    }

    fun loadPage(view: WebView) = load(view, WebSettings.LOAD_DEFAULT)

    private fun useCopy(view: WebView) {
        if (view.settings.cacheMode == WebSettings.LOAD_CACHE_ELSE_NETWORK) {
            onUnreachable(view)
        } else {
            load(view, WebSettings.LOAD_CACHE_ELSE_NETWORK)
        }
    }

    private fun load(view: WebView, cacheMode: Int) {
        view.settings.cacheMode = cacheMode
        view.loadUrl(address)
    }

    private fun openInBrowser(url: Uri) {
        try {
            context.startActivity(Intent(Intent.ACTION_VIEW, url))
        } catch (error: ActivityNotFoundException) {
            Log.w(TAG, "Kein Browser für $url", error)
        }
    }

    private companion object {
        const val TAG = "UniverseSimulator"
    }
}
