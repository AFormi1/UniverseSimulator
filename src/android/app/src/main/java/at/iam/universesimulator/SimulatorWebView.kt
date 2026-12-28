package at.iam.universesimulator

import android.annotation.SuppressLint
import android.content.Context
import android.webkit.WebView

// the app and the live wallpaper show the same page
@SuppressLint("SetJavaScriptEnabled")
fun createSimulatorWebView(context: Context, client: SimulatorWebViewClient): WebView {
    WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
    return WebView(context).apply {
        setBackgroundColor(context.getColor(R.color.space))
        settings.javaScriptEnabled = true
        // the place for "Mein Himmel" is kept there
        settings.domStorageEnabled = true
        // the system font size would break the layout of the bars
        settings.textZoom = 100
        webViewClient = client
    }
}
