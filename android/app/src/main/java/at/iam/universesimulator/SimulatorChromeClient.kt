package at.iam.universesimulator

import android.Manifest.permission.ACCESS_COARSE_LOCATION
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.view.View
import android.webkit.GeolocationPermissions
import android.webkit.WebChromeClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts

// answers what the page asks the browser for: the full screen and the location
class SimulatorChromeClient(
    private val activity: ComponentActivity,
    private val showFullScreen: (View) -> Unit,
    private val hideFullScreen: (View) -> Unit,
) : WebChromeClient() {
    private var fullScreenView: View? = null
    private var answerLocationRequest: ((Boolean) -> Unit)? = null

    private val locationPermission =
        activity.registerForActivityResult(ActivityResultContracts.RequestPermission()) { isGranted ->
            answerLocationRequest?.invoke(isGranted)
            answerLocationRequest = null
        }

    override fun onShowCustomView(view: View, callback: CustomViewCallback) {
        fullScreenView = view
        showFullScreen(view)
    }

    override fun onHideCustomView() {
        fullScreenView?.let(hideFullScreen)
        fullScreenView = null
    }

    override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
        val answer = { isGranted: Boolean -> callback.invoke(origin, isGranted, false) }
        if (activity.checkSelfPermission(ACCESS_COARSE_LOCATION) == PERMISSION_GRANTED) {
            answer(true)
        } else {
            answerLocationRequest = answer
            locationPermission.launch(ACCESS_COARSE_LOCATION)
        }
    }
}
