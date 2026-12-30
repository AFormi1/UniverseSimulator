package at.iam.universesimulator

import android.content.Context
import android.net.Uri
import android.util.Log
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Callable
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import java.util.concurrent.Future
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

// The page of the web server and its copy on the phone. All functions but updateFrom wait for the network.
class Site private constructor(private val store: SiteStore) {
    private val executor = Executors.newCachedThreadPool()
    private val downloadLocks = ConcurrentHashMap<String, Any>()

    // The newest version if the server answers in time, otherwise the stored one. Null if there is neither.
    fun findVersion(): SiteVersion? {
        val search = executor.submit(Callable { fetchLatest() })
        val stored = store.complete ?: return resultOf(search, FIRST_START_SECONDS)
        // a search that takes longer goes on and helps the next start
        return resultOf(search, PATIENCE_SECONDS) ?: stored
    }

    // null if the version has no such file
    fun open(version: SiteVersion, path: String): InputStream? {
        val hash = version.hashOf(path) ?: return null
        download(path, hash)
        return store.open(hash)
    }

    fun updateFrom(shown: SiteVersion, onNewVersion: () -> Unit) {
        executor.execute {
            val latest = resultOf(executor.submit(Callable { fetchLatest() }), FIRST_START_SECONDS)
            if (latest != null && latest != shown) onNewVersion()
        }
    }

    private fun resultOf(search: Future<SiteVersion>, seconds: Long): SiteVersion? =
        try {
            search.get(seconds, TimeUnit.SECONDS)
        } catch (_: TimeoutException) {
            null
        } catch (error: ExecutionException) {
            Log.w(TAG, "Keine Version vom Server", error)
            null
        }

    private fun fetchLatest(): SiteVersion {
        val latest = SiteVersion.parse(request(LIST_PATH) { it.readBytes().decodeToString() })
        if (latest != store.complete) {
            store.begin(latest)
            downloadAll(latest, latest.codePaths)
            executor.execute { complete(latest) }
        }
        return latest
    }

    private fun complete(version: SiteVersion) {
        try {
            downloadAll(version, version.paths)
            store.finish(version)
            Log.i(TAG, "Seite vollständig gespeichert")
        } catch (error: IOException) {
            Log.w(TAG, "Seite nicht vollständig gespeichert", error)
        }
    }

    private fun downloadAll(version: SiteVersion, paths: Collection<String>) =
        paths.forEach { path -> version.hashOf(path)?.let { hash -> download(path, hash) } }

    // the page and the download in the background may want the same file at once
    private fun download(path: String, hash: String) =
        synchronized(downloadLocks.computeIfAbsent(hash) { Any() }) {
            if (!store.contains(hash)) request(path) { store.save(hash, it) }
        }

    private fun <Result> request(path: String, read: (InputStream) -> Result): Result {
        val connection = URL(BuildConfig.SITE_URL + Uri.encode(path, "/")).openConnection() as HttpURLConnection
        connection.connectTimeout = TIMEOUT_MS
        connection.readTimeout = TIMEOUT_MS
        try {
            if (connection.responseCode != HttpURLConnection.HTTP_OK) {
                throw IOException("${connection.responseCode} für $path")
            }
            return connection.inputStream.use(read)
        } finally {
            connection.disconnect()
        }
    }

    companion object {
        private const val TAG = "UniverseSimulator"
        private const val LIST_PATH = "site-files.json"
        private const val PATIENCE_SECONDS = 3L
        private const val FIRST_START_SECONDS = 60L
        private const val TIMEOUT_MS = 10_000
        private var instance: Site? = null

        // the app and the live wallpaper share one, so that neither deletes what the other shows
        @Synchronized
        fun of(context: Context): Site =
            instance ?: Site(SiteStore(File(context.filesDir, "site"))).also { instance = it }
    }
}
