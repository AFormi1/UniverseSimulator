package at.iam.universesimulator

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import android.webkit.MimeTypeMap
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.IOException
import java.io.InputStream

// keeps the view on the page and gives it the files of one version, from the web server or from the phone
open class SimulatorWebViewClient(
    private val context: Context,
    private val address: String,
    private val onUnreachable: (WebView) -> Unit,
) : WebViewClient() {
    private val site by lazy { Site.of(context) }

    @Volatile
    private var shownVersion: SiteVersion? = null

    // links must not replace the simulator, it would start from the beginning afterwards
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val isReload = findSitePath(request.url) == PAGE_FILE
        if (isReload) return false
        openInBrowser(request.url)
        return true
    }

    // Runs in the background. Null leaves the request to the view, e.g. for a server without a list of its files.
    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
        val path = findSitePath(request.url) ?: return null
        // also when the page reloads itself
        if (request.isForMainFrame) shownVersion = site.findVersion()
        val version = shownVersion ?: return null
        return try {
            site.open(version, path)?.let { createResponse(path, it) }
        } catch (error: IOException) {
            Log.w(TAG, "$path ist nicht erreichbar", error)
            WebResourceResponse(null, null, 503, "Service Unavailable", null, null)
        }
    }

    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
        if (request.isForMainFrame) onUnreachable(view)
    }

    override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
        if (request.isForMainFrame) onUnreachable(view)
    }

    fun loadPage(view: WebView) = view.loadUrl(address)

    fun reloadIfOutdated(view: WebView) {
        val shown = shownVersion ?: return
        site.updateFrom(shown) { view.post { loadPage(view) } }
    }

    private fun findSitePath(url: Uri): String? {
        val bareUrl = url.buildUpon().clearQuery().fragment(null).build().toString()
        if (!bareUrl.startsWith(BuildConfig.SITE_URL)) return null
        val path = Uri.decode(bareUrl.removePrefix(BuildConfig.SITE_URL))
        return if (path in PAGE_PATHS) PAGE_FILE else path
    }

    private fun createResponse(path: String, content: InputStream): WebResourceResponse {
        val extension = path.substringAfterLast('.')
        val type = MIME_TYPES[extension]
            ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension)
            ?: "application/octet-stream"
        // the files are on the phone already
        return WebResourceResponse(type, "utf-8", 200, "OK", mapOf("Cache-Control" to "no-store"), content)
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

        const val PAGE_FILE = "index.html"

        // the server gives out the page at both, see Program.cs
        val PAGE_PATHS = setOf("", "dynamicBackground")

        // a script with another type would not run
        val MIME_TYPES = mapOf(
            "js" to "text/javascript",
            "json" to "application/json",
            "webmanifest" to "application/manifest+json",
            "woff2" to "font/woff2",
        )
    }
}
