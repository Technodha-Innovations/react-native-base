// created by Lakshit Desai
package com.technodha.xtensoft

import android.net.Uri
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import java.util.concurrent.Executors

class WorkspaceDownloadsPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(WorkspaceDownloadsModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class WorkspaceDownloadsModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private val worker = Executors.newSingleThreadExecutor()
  private val root get() = File(reactApplicationContext.cacheDir, "review-downloads")
  override fun getName() = "WorkspaceDownloads"

  private fun sameOrigin(a: URL, b: URL) =
    a.protocol.equals(b.protocol, true) && a.host.equals(b.host, true) &&
      (if (a.port == -1) a.defaultPort else a.port) == (if (b.port == -1) b.defaultPort else b.port)

  @ReactMethod
  fun download(uri: String, headers: ReadableMap, fileName: String, fallbackMime: String, promise: Promise) {
    // Read bridge values before handing work to a background thread.
    val authorization = if (headers.hasKey("Authorization")) headers.getString("Authorization") else null
    worker.execute {
      var temporary: File? = null
      try {
        val origin = URL(uri)
        var target = origin
        var redirects = 0
        while (true) {
          require(target.protocol == "https" || target.protocol == "http") { "Unsupported download address." }
          val connection = target.openConnection() as HttpURLConnection
          connection.instanceFollowRedirects = false
          connection.connectTimeout = 30000
          connection.readTimeout = 120000
          connection.setRequestProperty("Accept", "image/*,video/*,application/octet-stream")
          if (authorization != null && sameOrigin(origin, target)) connection.setRequestProperty("Authorization", authorization)
          try {
            val status = connection.responseCode
            if (status in listOf(301, 302, 303, 307, 308)) {
              require(redirects++ < 8) { "Too many download redirects." }
              val location = connection.getHeaderField("Location") ?: error("The download address is missing.")
              target = URL(target, location)
              continue
            }
            if (status == 401) {
              promise.reject("DOWNLOAD_UNAUTHORIZED", "Your download session expired.")
              return@execute
            }
            require(status in 200..299) { "Unable to download this file (HTTP $status). Please refresh the output and try again." }
            val type = connection.contentType?.substringBefore(';')?.lowercase().orEmpty()
            require(!type.startsWith("text/") && !type.contains("json")) { "The server returned a page instead of a media file." }
            val mime = if (type.startsWith("image/") || type.startsWith("video/")) type else fallbackMime
            val extension = mapOf("image/jpeg" to "jpg", "image/png" to "png", "image/webp" to "webp", "image/gif" to "gif", "video/mp4" to "mp4", "video/quicktime" to "mov", "video/webm" to "webm")[mime]
            val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").take(120).ifBlank { "Sneezeit-output" }
            val name = if (extension != null) safeName.substringBeforeLast('.', safeName) + ".$extension" else safeName
            val directory = File(root, UUID.randomUUID().toString())
            check(directory.mkdirs()) { "Unable to prepare download storage." }
            val file = File(directory, name)
            temporary = file
            connection.inputStream.use { input -> file.outputStream().use { output -> input.copyTo(output) } }
            check(file.length() > 0) { "The downloaded file is empty. Please try again." }
            promise.resolve(Arguments.createMap().apply {
              putString("uri", Uri.fromFile(file).toString())
              putString("fileName", name)
              putString("mimeType", mime)
            })
            return@execute
          } finally {
            connection.disconnect()
          }
        }
      } catch (failure: Exception) {
        temporary?.delete()
        temporary?.parentFile?.delete()
        promise.reject("DOWNLOAD_FAILED", failure.message ?: "Unable to download this file.", failure)
      }
    }
  }

  @ReactMethod
  fun remove(uri: String, promise: Promise) {
    worker.execute {
      try {
        val file = File(Uri.parse(uri).path ?: error("Invalid temporary file." )).canonicalFile
        require(file.path.startsWith(root.canonicalPath + File.separator)) { "Invalid temporary file." }
        if (file.exists()) check(file.delete()) { "Unable to remove the temporary file." }
        file.parentFile?.delete() // Only the now-empty per-download directory.
        promise.resolve(null)
      } catch (failure: Exception) {
        promise.reject("DOWNLOAD_CLEANUP_FAILED", failure.message, failure)
      }
    }
  }
}
