package com.dan.spacecube

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.util.Base64
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

/**
 * Everything the 3D page can ask the phone for. In the page it's `window.Launcher`.
 * All methods are called from JavaScript on a background thread.
 */
class LauncherBridge(private val activity: MainActivity) {

    private val pm = activity.packageManager
    @Volatile private var cachedApps: String? = null

    fun invalidateCache() { cachedApps = null }

    /** Running inside the real phone (so the page stops using placeholder apps). */
    @JavascriptInterface
    fun isNative(): Boolean = true

    /**
     * Every app that has a home-screen icon, as JSON:
     * [{ "pkg", "activity", "name", "icon" (PNG data URL), "category" }, ...]
     */
    @JavascriptInterface
    fun getApps(): String {
        cachedApps?.let { return it }
        // Every profile's apps (personal + work), the way the built-in home screen lists them
        val la = activity.getSystemService(Context.LAUNCHER_APPS_SERVICE) as android.content.pm.LauncherApps
        val um = activity.getSystemService(Context.USER_SERVICE) as android.os.UserManager
        val me = android.os.Process.myUserHandle()
        val out = JSONArray()
        val seen = HashSet<String>()
        for (user in la.profiles) {
            val work = user != me
            val serial = um.getSerialNumberForUser(user)
            val list = try { la.getActivityList(null, user) } catch (e: Exception) { emptyList() }
            for (lai in list) {
                val cn = lai.componentName
                if (!work && cn.packageName == activity.packageName) continue   // don't list ourselves
                val key = cn.packageName + "/" + cn.className + (if (work) "@$serial" else "")
                if (!seen.add(key)) continue
                out.put(JSONObject().apply {
                    put("pkg", cn.packageName)
                    put("activity", cn.className)
                    put("name", lai.label.toString())
                    put("icon", iconDataUrl(if (work) lai.getBadgedIcon(0) else lai.getIcon(0)))   // work apps keep their briefcase badge
                    put("category", categoryName(lai.applicationInfo))
                    if (work) { put("work", true); put("user", serial) }
                })
            }
        }
        return out.toString().also { cachedApps = it }
    }

    /** Opens an app in another profile (work apps). If work apps are paused, asks Android to turn them on first. */
    @JavascriptInterface
    fun launchAs(pkg: String, activityName: String, serial: Double): Boolean {
        val la = activity.getSystemService(Context.LAUNCHER_APPS_SERVICE) as android.content.pm.LauncherApps
        val um = activity.getSystemService(Context.USER_SERVICE) as android.os.UserManager
        val user = um.getUserForSerialNumber(serial.toLong()) ?: return false
        val cn = android.content.ComponentName(pkg, activityName)
        activity.runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= 28 && um.isQuietModeEnabled(user)) {
                    um.requestQuietModeEnabled(false, user)                 // "turn on work apps"
                    android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
                        try { la.startMainActivity(cn, user, null, null) } catch (e: Exception) { }
                    }, 1500)
                } else la.startMainActivity(cn, user, null, null)
            } catch (e: Exception) { }
        }
        return true
    }

    /** Opens an app. Returns false if it couldn't be started (e.g. it was just uninstalled). */
    @JavascriptInterface
    fun launch(pkg: String, activityName: String?): Boolean {
        val intent = if (!activityName.isNullOrEmpty())
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName(pkg, activityName)
        else pm.getLaunchIntentForPackage(pkg)
        intent ?: return false
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        return try {
            activity.runOnUiThread { activity.startActivity(intent) }; true
        } catch (e: ActivityNotFoundException) { false }
    }

    /** Opens the system "App info" page for an app. */
    @JavascriptInterface
    fun appInfo(pkg: String) {
        val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.runOnUiThread { activity.startActivity(i) }
    }

    /** Asks the system to uninstall an app (the phone shows its own confirmation). */
    @JavascriptInterface
    fun uninstall(pkg: String) {
        val i = Intent(Intent.ACTION_DELETE, Uri.parse("package:$pkg")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.runOnUiThread { activity.startActivity(i) }
    }

    /** The page's picture of the fly-in's first frame (JPEG data URL): becomes the cover, so they match. */
    @JavascriptInterface
    fun setCover(dataUrl: String) {
        val comma = dataUrl.indexOf(',')
        if (comma < 0) return
        val bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT)
        val bmp = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return
        activity.setCoverBitmap(bmp)
        Thread { try { java.io.File(activity.filesDir, MainActivity.COVER_FILE).writeBytes(bytes) } catch (e: Exception) { } }.start()   // for a start from scratch
    }

    /** The page has drawn its first fly-in frame: fade out the native cover. */
    // ---- apps in use: Android's usage history (needs "Usage access", granted by the user in Settings) ----
    @JavascriptInterface
    fun hasUsageAccess(): Boolean {
        val ops = activity.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= 29)
            ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), activity.packageName)
        else @Suppress("DEPRECATION")
            ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), activity.packageName)
        return mode == AppOpsManager.MODE_ALLOWED
    }

    @JavascriptInterface
    fun openUsageAccess() {
        val i = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.runOnUiThread { try { activity.startActivity(i) } catch (e: ActivityNotFoundException) { } }
    }

    /** Apps brought to the foreground since [sinceMs]: JSON [{pkg, t}], newest first, one entry per app. */
    @JavascriptInterface
    fun getRecentApps(sinceMs: Double): String {
        val out = JSONArray()
        if (!hasUsageAccess()) return out.toString()
        val usm = activity.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val home = homePackages()
        val last = HashMap<String, Long>()
        val events = usm.queryEvents(sinceMs.toLong(), System.currentTimeMillis())
        val e = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(e)
            if (e.eventType != UsageEvents.Event.MOVE_TO_FOREGROUND) continue   // = ACTIVITY_RESUMED (1)
            val p = e.packageName ?: continue
            if (p == activity.packageName || p in home) continue
            last[p] = maxOf(last[p] ?: 0L, e.timeStamp)
        }
        last.entries.sortedByDescending { it.value }.forEach {
            out.put(JSONObject().put("pkg", it.key).put("t", it.value))
        }
        return out.toString()
    }

    private fun homePackages(): Set<String> {
        val i = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        return activity.packageManager.queryIntentActivities(i, 0).map { it.activityInfo.packageName }.toSet()
    }

    /** Sleep / wake-up checklist times from the page: {"sleep":{"on":true,"h":23,"m":0}, "wake":{...}} */
    @JavascriptInterface
    fun setRoutineAlarms(json: String) { RoutineAlarms.save(activity, json) }

    // ---- the phone's calendars (APK 1.5+). JSON strings in, JSON strings out; times in milliseconds ----
    /** {"read": bool, "write": bool} */
    @JavascriptInterface
    fun calAccess(): String = JSONObject().put("read", PhoneCalendars.canRead(activity)).put("write", PhoneCalendars.canWrite(activity)).toString()

    /** Asks Android for calendar access; the page hears back through window.calendarAccessChanged(). */
    @JavascriptInterface
    fun calAsk() {
        activity.runOnUiThread { activity.requestPermissions(arrayOf(android.Manifest.permission.READ_CALENDAR, android.Manifest.permission.WRITE_CALENDAR), MainActivity.CAL_REQUEST) }
    }

    /** {"calendars": how many the phone shows, "error": the last thing that went wrong, or ""} */
    @JavascriptInterface
    fun calStatus(): String = JSONObject().put("calendars", PhoneCalendars.calendars(activity).length()).put("error", PhoneCalendars.lastError).toString()

    @JavascriptInterface
    fun calCalendars(): String = PhoneCalendars.calendars(activity).toString()

    @JavascriptInterface
    fun calEvents(from: Double, to: Double): String = PhoneCalendars.events(activity, from.toLong(), to.toLong()).toString()

    @JavascriptInterface
    fun calEvent(id: Double, begin: Double): String = PhoneCalendars.event(activity, id.toLong(), begin.toLong())?.toString() ?: ""

    @JavascriptInterface
    fun calSearch(q: String): String = PhoneCalendars.search(activity, q).toString()

    /** Returns the new event's id, or -1. */
    @JavascriptInterface
    fun calAdd(cal: Double, title: String, begin: Double, end: Double, allDay: Boolean): Double =
        PhoneCalendars.add(activity, cal.toLong(), title, begin.toLong(), end.toLong(), allDay).toDouble()

    // ---- the music tray (APK 1.8+): the phone's music files, album by album ----
    // Album ids cross the bridge as TEXT both ways (1.10): Android's ids are 64-bit and the page's numbers are not, and a
    // text id passed into a number parameter did not arrive (Dan, 2026-12-10: an album showed no songs).
    /** {"read": bool, "error": the last thing that went wrong, or ""} */
    @JavascriptInterface
    fun musAccess(): String = JSONObject().put("read", MusicLibrary.canRead(activity))
        .put("error", (MusicLibrary.lastError + " " + MusicPlayer.lastError).trim()).toString()

    @JavascriptInterface
    fun musAsk() { activity.runOnUiThread { activity.requestPermissions(arrayOf(MusicLibrary.permission), MainActivity.MUS_REQUEST) } }

    /** [{id, title, artist, songs}] */
    @JavascriptInterface
    fun musAlbums(): String = MusicLibrary.albums(activity).toString()

    /** [{id, title, track, duration}] */
    @JavascriptInterface
    fun musSongs(albumId: String): String = albumId.toLongOrNull()?.let { MusicLibrary.albumSongsJson(activity, it).toString() } ?: "[]"

    /** the album's cover as a JPEG data URL, or "" */
    @JavascriptInterface
    fun musArt(albumId: String): String = albumId.toLongOrNull()?.let { MusicLibrary.art(activity, it) } ?: ""

    @JavascriptInterface
    fun musPlay(albumId: String, index: Double) { albumId.toLongOrNull()?.let { MusicPlayer.playAlbum(activity, it, index.toInt()) } }

    @JavascriptInterface
    fun musToggle() { MusicPlayer.toggle(activity) }

    @JavascriptInterface
    fun musNext() { MusicPlayer.next(activity) }

    @JavascriptInterface
    fun musPrev() { MusicPlayer.prev(activity) }

    /** {connected, playing, ended, album, index, count, position, duration, at, title, artist, albumTitle} */
    @JavascriptInterface
    fun musState(): String { activity.runOnUiThread { MusicPlayer.connect(activity) }; return MusicPlayer.state }

    // ---- messages (APK 1.7+): the messages of MessageStore.APPS, kept from their notifications ----
    /** {"access": bool} (notification access, given in Android's settings) */
    @JavascriptInterface
    fun msgAccess(): String = JSONObject().put("access", MessageStore.hasAccess(activity)).toString()

    // ---- the weather's place (APK 1.17). The page fetches the forecast itself ----
    /** {"location": bool} */
    @JavascriptInterface
    fun wxAccess(): String = JSONObject().put("location", WeatherPlace.canRead(activity)).toString()

    /** Asks Android for the approximate location; the page hears back through window.weatherAccessChanged(). */
    @JavascriptInterface
    fun wxAsk() { activity.runOnUiThread { activity.requestPermissions(arrayOf(WeatherPlace.permission), MainActivity.WX_REQUEST) } }

    /** {"lat", "lon", "at"} rounded to 2 decimals, or "" */
    @JavascriptInterface
    fun wxWhere(): String = WeatherPlace.where(activity)

    /** Opens Android's notification access page. */
    @JavascriptInterface
    fun msgAsk() { activity.runOnUiThread { MessageStore.askAccess(activity) } }

    @JavascriptInterface
    fun msgChats(): String = MessageStore.chats(activity).toString()

    @JavascriptInterface
    fun msgChat(id: String): String = MessageStore.chat(activity, id)?.toString() ?: ""

    @JavascriptInterface
    fun msgSeen(id: String) { MessageStore.seen(activity, id) }

    /** true if the answer went out through the notification's Reply action */
    @JavascriptInterface
    fun msgReply(id: String, text: String): Boolean = MessageStore.reply(activity, id, text)

    @JavascriptInterface
    fun msgOpen(id: String) { activity.runOnUiThread { MessageStore.open(activity, id) } }

    // ---- the battery test (APK 1.6+): Settings > Battery test ----
    @JavascriptInterface
    fun batStart() { BatteryLog.start(activity) }

    @JavascriptInterface
    fun batStop() { BatteryLog.stop(activity) }

    /** {running, start, stop, samples:[{t, level, charge, now, plugged, on}]} */
    @JavascriptInterface
    fun batStatus(): String = BatteryLog.status(activity)

    /** One reading now (not stored): {t, level, charge, now, plugged, on} */
    @JavascriptInterface
    fun batNow(): String = BatteryLog.reading(activity).toString()

    /** Ask once for permission to show notifications (Android 13+). */
    @JavascriptInterface
    fun askNotifications() {
        if (Build.VERSION.SDK_INT >= 33 &&
            activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            activity.runOnUiThread { activity.requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 7) }
        }
    }

    /** Open Android's live wallpaper preview for Space Cube (then "Set wallpaper" -> Home and lock screens). */
    @JavascriptInterface
    fun setLiveWallpaper() {
        activity.runOnUiThread {
            val i = Intent(android.app.WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                .putExtra(android.app.WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                    android.content.ComponentName(activity, SpaceWallpaper::class.java))
            try { activity.startActivity(i) }
            catch (e: Exception) {
                try { activity.startActivity(Intent(android.app.WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER)) } catch (e2: Exception) { }
            }
        }
    }

    /** Is the Space Cube live wallpaper the current wallpaper? */
    @JavascriptInterface
    fun isLiveWallpaperOn(): Boolean {
        val info = android.app.WallpaperManager.getInstance(activity).wallpaperInfo ?: return false
        return info.packageName == activity.packageName
    }

    /** Settings > Reload: fetch the newest screen from the website. */
    @JavascriptInterface
    fun reloadLive() { activity.runOnUiThread { activity.loadLive(fresh = true) } }

    /** Settings > Restarts: {own: [{t, what}], exits: [{t, reason, description}]} (app 1.12+) */
    @JavascriptInterface
    fun appNote(what: String, ms: Double) { Restarts.note(activity, what, ms.toLong()) }

    @JavascriptInterface
    fun appExits(): String = Restarts.json(activity).toString()

    /** where the page on screen came from: "saved" (the copy kept on the phone), "website", or "" (app 1.12+) */
    @JavascriptInterface
    fun pageSource(): String = LivePage.source

    /** App version, shown in Settings. */
    @JavascriptInterface
    fun appVersion(): String =
        try { activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: "" } catch (e: Exception) { "" }

    @JavascriptInterface
    fun hideCover() { activity.hideCover() }

    /** Short haptic buzz (milliseconds). */
    @JavascriptInterface
    fun vibrate(ms: Int) {
        vibrator()?.vibrate(VibrationEffect.createOneShot(ms.toLong().coerceIn(1, 200), VibrationEffect.DEFAULT_AMPLITUDE))
    }

    @Suppress("DEPRECATION")
    private fun vibrator(): Vibrator? =
        if (Build.VERSION.SDK_INT >= 31)
            (activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        else
            activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator

    // ---- helpers ----

    private fun iconDataUrl(d: android.graphics.drawable.Drawable): String {
        val size = 128
        val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        d.setBounds(0, 0, size, size)
        d.draw(c)
        val bytes = ByteArrayOutputStream().also { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
        bmp.recycle()
        return "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
    }

    /** The app's own category (set by its developer), used to pre-sort apps on first launch. */
    private fun categoryName(ai: ApplicationInfo): String = when (ai.category) {
        ApplicationInfo.CATEGORY_GAME -> "game"
        ApplicationInfo.CATEGORY_AUDIO -> "audio"
        ApplicationInfo.CATEGORY_VIDEO -> "video"
        ApplicationInfo.CATEGORY_IMAGE -> "image"
        ApplicationInfo.CATEGORY_SOCIAL -> "social"
        ApplicationInfo.CATEGORY_NEWS -> "news"
        ApplicationInfo.CATEGORY_MAPS -> "maps"
        ApplicationInfo.CATEGORY_PRODUCTIVITY -> "productivity"
        else -> "other"
    }
}
