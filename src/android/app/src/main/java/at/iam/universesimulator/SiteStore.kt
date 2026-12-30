package at.iam.universesimulator

import android.util.AtomicFile
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.security.DigestInputStream
import java.security.MessageDigest

// Keeps the page on the phone. Files are named after their content, so versions share what has not changed.
class SiteStore(folder: File) {
    private val contents = File(folder, "contents").apply { mkdirs() }
    private val completeFile = AtomicFile(File(folder, "complete.json"))
    private val pendingFile = AtomicFile(File(folder, "pending.json"))

    // the newest version that can be shown without a network
    @Volatile
    var complete: SiteVersion? = read(completeFile)
        private set

    init {
        // Only now nothing is shown yet that could still need an old file. An interrupted download goes on later.
        val needed = listOfNotNull(complete, read(pendingFile))
        contents.listFiles()?.filter { file -> needed.none { it.containsHash(file.name) } }?.forEach(File::delete)
    }

    fun contains(hash: String): Boolean = File(contents, hash).exists()

    fun open(hash: String): InputStream = File(contents, hash).inputStream()

    fun save(hash: String, content: InputStream) {
        val partFile = File.createTempFile("part", null, contents)
        try {
            val digest = MessageDigest.getInstance("SHA-256")
            partFile.outputStream().use { output ->
                DigestInputStream(content, digest).copyTo(output)
                output.fd.sync()
            }
            val actualHash = digest.digest().joinToString("") { "%02x".format(it) }
            if (actualHash != hash) throw IOException("Prüfsumme stimmt nicht")
            if (!partFile.renameTo(File(contents, hash))) throw IOException("Datei nicht gespeichert")
        } finally {
            partFile.delete()
        }
    }

    @Synchronized
    fun begin(version: SiteVersion) = write(pendingFile, version)

    @Synchronized
    fun finish(version: SiteVersion) {
        write(completeFile, version)
        complete = version
        pendingFile.delete()
    }

    private fun read(file: AtomicFile): SiteVersion? =
        runCatching { SiteVersion.parse(file.readFully().decodeToString()) }.getOrNull()

    private fun write(file: AtomicFile, version: SiteVersion) {
        val output = file.startWrite()
        try {
            output.write(version.toJson().encodeToByteArray())
            file.finishWrite(output)
        } catch (error: IOException) {
            file.failWrite(output)
            throw error
        }
    }
}
