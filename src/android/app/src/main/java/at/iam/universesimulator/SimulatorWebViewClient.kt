package at.iam.universesimulator

import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient

// keeps the app on the page of the web server and offers another try when that is out of reach
class SimulatorWebViewClient(private val context: Context) : WebViewClient() {
    // links must not replace the simulator, it would start from the beginning afterwards
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        openInBrowser(request.url)
        return true
    }

    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
        if (request.isForMainFrame) offerRetry(view)
    }

    override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
        if (request.isForMainFrame) offerRetry(view)
    }

    private fun offerRetry(view: WebView) {
        AlertDialog.Builder(context)
            .setMessage(R.string.page_unreachable)
            .setPositiveButton(R.string.retry) { _, _ -> view.loadUrl(START_URL) }
            .setCancelable(false)
            .show()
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
        const val START_URL = "https://example.org/universesimulator/"
    }
}
