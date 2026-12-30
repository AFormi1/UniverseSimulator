package at.iam.universesimulator

import org.json.JSONObject

// everything one published version of the page consists of: the path of each file with its SHA-256
data class SiteVersion(private val hashes: Map<String, String>) {
    val paths get() = hashes.keys

    // without these the page does not start, all others are loaded while it runs
    val codePaths get() = paths.filter { it.substringAfterLast('.') in CODE_EXTENSIONS }

    fun hashOf(path: String): String? = hashes[path]

    fun containsHash(hash: String): Boolean = hash in hashes.values

    fun toJson(): String = JSONObject().put(FILES, JSONObject(hashes)).toString()

    companion object {
        private const val FILES = "files"
        private val CODE_EXTENSIONS = setOf("html", "js", "css")
        private val SHA256 = Regex("[0-9a-f]{64}")

        // the list is written by site-files.mjs
        fun parse(json: String): SiteVersion {
            val files = JSONObject(json).getJSONObject(FILES)
            val hashes = files.keys().asSequence().associateWith(files::getString)
            // they become file names
            require(hashes.values.all(SHA256::matches)) { "Ungültige Prüfsumme in der Dateiliste" }
            return SiteVersion(hashes)
        }
    }
}
