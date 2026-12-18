package com.dan.spacecube

import android.app.ActivityManager
import android.content.Context
import android.net.Uri
import android.os.Build
import android.webkit.WebResourceResponse
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * Starting without a wait (app 1.12, Dan 2026-12-10: "I want no freeze whatsoever").
 * The page from the website is kept on the phone and the app starts from that copy at once, at the website's own address
 * (so its saves are the same); a newer one is fetched in the background for the next start. Settings > Reload fetches
 * the newest right away. three.js and the fonts are the same files in the app and on the website, so they come from the app.
 */
object LivePage {
    private const val BASE = "/Welcome/space-cube/"
    @Volatile private var refreshing = false
    /** where the page on screen came from: "saved" (the copy on the phone) or "website" */
    @Volatile var source = ""

    private fun file(ctx: Context) = File(File(ctx.filesDir, "live").apply { mkdirs() }, "index.html")

    /** Answers the WebView's requests to the website; null = let the WebView fetch it itself. */
    fun intercept(ctx: Context, url: Uri, fresh: Boolean): WebResourceResponse? {
        if (url.host != MainActivity.LIVE_HOST) return null
        val path = url.path ?: return null
        if (!path.startsWith(BASE)) return null
        val rel = path.removePrefix(BASE)
        return if (rel == "" || rel == "index.html") page(ctx, fresh) else asset(ctx, rel)
    }

    private fun asset(ctx: Context, rel: String): WebResourceResponse? {
        if (rel.contains("..")) return null
        val mime = when {
            rel.endsWith(".js") -> "application/javascript"
            rel.endsWith(".woff2") -> "font/woff2"
            rel.endsWith(".jpg") -> "image/jpeg"
            rel.endsWith(".otf") -> "font/otf"
            else -> return null
        }
        return try { WebResourceResponse(mime, null, ctx.assets.open(rel)) } catch (e: Exception) { null }
    }

    private fun page(ctx: Context, fresh: Boolean): WebResourceResponse? {
        val f = file(ctx)
        if (!fresh && f.length() > 0) { source = "saved"; refreshLater(ctx); return html(f) }
        if (download(ctx)) { source = "website"; return html(f) }
        if (f.length() > 0) { source = "saved"; return html(f) }
        return null                                         // the WebView tries the website itself; failing that, the built-in copy
    }

    private fun html(f: File) = WebResourceResponse("text/html", "utf-8", FileInputStream(f))

    private fun refreshLater(ctx: Context) {
        if (refreshing) return
        refreshing = true
        Thread { try { download(ctx.applicationContext) } finally { refreshing = false } }.start()
    }

    /** Fetches the newest page (a new address each time skips GitHub's 10-minute cache); keeps it only if it is whole. */
    @Synchronized private fun download(ctx: Context): Boolean {
        val f = file(ctx); val tmp = File(f.parentFile, "index.tmp")
        return try {
            val c = URL(MainActivity.LIVE_URL + "?v=" + System.currentTimeMillis()).openConnection() as HttpURLConnection
            c.connectTimeout = 6000; c.readTimeout = 12000; c.useCaches = false
            try {
                if (c.responseCode != 200) return false
                val bytes = c.inputStream.use { it.readBytes() }
                if (bytes.size < 10000 || !String(bytes, Charsets.UTF_8).trimEnd().endsWith("</html>")) return false
                tmp.writeBytes(bytes)
                tmp.renameTo(f)
            } finally { c.disconnect() }
        } catch (e: Exception) { false }
    }
}

/**
 * Settings > Restarts: when Space Cube started from scratch, and why Android ended it before (its own record of app deaths),
 * plus the times the WebView's drawing process went away (that process is not Space Cube's, so Android's record misses it).
 */
object Restarts {
    private const val PREFS = "restarts"

    private val WORDS = setOf("start", "renderer-crash", "renderer-killed", "gl-lost", "slow-resume")

    /** "start" (the app started from scratch), "renderer-crash", "renderer-killed"; from the page: "gl-lost", "slow-resume" (ms) */
    fun note(ctx: Context, what: String, ms: Long = 0) {
        if (what !in WORDS) return                          // only fixed words are kept
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val a = try { JSONArray(p.getString("log", "[]")) } catch (e: Exception) { JSONArray() }
        a.put(JSONObject().put("t", System.currentTimeMillis()).put("what", what).put("ms", ms.coerceIn(0L, 600_000L)))
        val keep = JSONArray(); for (i in maxOf(0, a.length() - 20) until a.length()) keep.put(a.get(i))
        p.edit().putString("log", keep.toString()).commit()                // commit: the process may be about to go
    }

    /** {own: [{t, what, ms}], exits: [{t, reason (Android's code), description}]} */
    fun json(ctx: Context): JSONObject {
        val own = try { JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("log", "[]")) } catch (e: Exception) { JSONArray() }
        val exits = JSONArray()
        if (Build.VERSION.SDK_INT >= 30) {
            try {
                val am = ctx.getSystemService(ActivityManager::class.java)
                am.getHistoricalProcessExitReasons(ctx.packageName, 0, 10).forEach { e ->
                    exits.put(JSONObject().put("t", e.timestamp).put("reason", e.reason).put("description", e.description ?: ""))
                }
            } catch (e: Throwable) { }                     // (older Android, or the record can't be read: the list just stays empty)
        }
        return JSONObject().put("own", own).put("exits", exits)
    }
}
