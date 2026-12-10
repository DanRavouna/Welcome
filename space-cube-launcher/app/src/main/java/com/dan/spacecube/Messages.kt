package com.dan.spacecube

import android.app.Notification
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap

/**
 * Messages on the home screen (APK 1.7+). With notification access (granted once in Android's settings), the messages
 * of the apps in [APPS] that arrive as notifications are saved here, so each conversation builds up from the day
 * access is given (text only), and can be answered through the notification's own Reply action while it is there.
 * The page reads it all as JSON; message text comes from other people: the page only ever shows it as text.
 */
object MessageStore {
    /** The apps whose messages show, and the colour each one's name is shown in (one list: add one here). */
    val APPS = mapOf("com.instagram.android" to "#ff7ab8", "com.facebook.orca" to "#5aa9ff", "com.whatsapp" to "#5ee08a")
    /** The app's own name, as the phone shows it. */
    fun appName(ctx: Context, pkg: String): String = try { ctx.packageManager.getApplicationLabel(ctx.packageManager.getApplicationInfo(pkg, 0)).toString() } catch (e: Exception) { pkg }
    private fun app(ctx: Context, pkg: String) = JSONObject().put("pkg", pkg).put("name", appName(ctx, pkg)).put("color", APPS[pkg] ?: "#9fe8c8")
    private const val PREFS = "messages"
    private const val MAX_MSGS = 400                     // per conversation
    private const val MAX_CHATS = 80

    /** What can be done with a conversation while its notification is up: answer it, open it. */
    class Live(val pkg: String, val sbnKey: String, val reply: Notification.Action?, val open: PendingIntent?)
    val live = ConcurrentHashMap<String, Live>()          // chat id -> its notification right now

    fun hasAccess(ctx: Context) = NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.packageName)
    fun askAccess(ctx: Context) {
        try { ctx.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { }
    }

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    @Synchronized private fun all(ctx: Context): JSONObject = try { JSONObject(prefs(ctx).getString("chats", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
    @Synchronized private fun put(ctx: Context, o: JSONObject) { prefs(ctx).edit().putString("chats", o.toString()).apply() }
    fun since(ctx: Context): Long = prefs(ctx).getLong("since", 0L)

    /** Adds messages to a conversation (each once); returns true if anything new came in from the other side. */
    @Synchronized fun add(ctx: Context, id: String, pkg: String, title: String, msgs: List<JSONObject>): Boolean {
        if (since(ctx) == 0L) prefs(ctx).edit().putLong("since", System.currentTimeMillis()).apply()
        val o = all(ctx)
        val c = o.optJSONObject(id) ?: JSONObject().put("pkg", pkg).put("messages", JSONArray()).put("unread", 0)
        c.put("title", title)
        val a = c.getJSONArray("messages")
        // Only what has not been read is kept (Dan, 2026-12-10: an instant answer tool, no history). A message is taken once:
        // nothing from before the chat was last opened here, nothing with the same time and text as one kept, nothing with the
        // same sender and text as one of the last 10 seen (an app re-posting its notification can stamp a message with a new time).
        val seen = HashSet<String>(); val recent = HashSet<String>()
        val rk = c.optJSONArray("recent") ?: JSONArray(); for (i in 0 until rk.length()) recent.add(rk.optString(i))
        for (i in 0 until a.length()) a.getJSONObject(i).let { seen.add(it.optLong("t").toString() + "|" + it.optString("text")) }
        val seenAt = c.optLong("seenAt")
        var fresh = 0; var added = 0
        for (m in msgs) {
            if (m.optLong("t") <= seenAt) continue
            if (!seen.add(m.optLong("t").toString() + "|" + m.optString("text"))) continue
            val key = m.optString("from") + "|" + m.optBoolean("me") + "|" + m.optString("text")
            if (!recent.add(key)) continue
            rk.put(key)
            a.put(m); added++; if (!m.optBoolean("me")) fresh++
        }
        val rkTrim = JSONArray(); for (i in maxOf(0, rk.length() - 10) until rk.length()) rkTrim.put(rk.get(i))
        c.put("recent", rkTrim)
        if (added == 0 && o.has(id)) return false
        val trimmed = if (a.length() > MAX_MSGS) JSONArray().also { n -> for (i in a.length() - MAX_MSGS until a.length()) n.put(a.get(i)) } else a
        c.put("messages", trimmed).put("unread", c.optInt("unread") + fresh).put("last", System.currentTimeMillis())
        o.put(id, c)
        if (o.length() > MAX_CHATS) {                    // forget the conversation quiet the longest
            var oldest: String? = null; var t = Long.MAX_VALUE
            o.keys().forEach { k -> val l = o.getJSONObject(k).optLong("last"); if (l < t) { t = l; oldest = k } }
            oldest?.let { o.remove(it) }
        }
        put(ctx, o)
        return fresh > 0
    }

    /** [{id, title, app, last (text), t, unread, canReply}], most recent first: only the chats with something unread */
    fun chats(ctx: Context): JSONArray {
        val o = all(ctx); val list = ArrayList<JSONObject>()
        o.keys().forEach { id ->
            val c = o.getJSONObject(id); val a = c.optJSONArray("messages") ?: JSONArray()
            if (c.optInt("unread") <= 0 || a.length() == 0) return@forEach
            val last = if (a.length() > 0) a.getJSONObject(a.length() - 1) else null
            list.add(JSONObject().put("id", id).put("title", c.optString("title")).put("app", app(ctx, c.optString("pkg")))
                .put("last", last?.optString("text") ?: "").put("t", c.optLong("last")).put("unread", c.optInt("unread"))
                .put("canReply", live[id]?.reply != null))
        }
        return JSONArray(list.sortedByDescending { it.optLong("t") })
    }

    /** {id, title, app, since, canReply, messages:[{t, from, text, me}]} */
    fun chat(ctx: Context, id: String): JSONObject? {
        val c = all(ctx).optJSONObject(id) ?: return null
        return JSONObject().put("id", id).put("title", c.optString("title")).put("app", app(ctx, c.optString("pkg"))).put("since", since(ctx))
            .put("canReply", live[id]?.reply != null).put("messages", c.optJSONArray("messages") ?: JSONArray())
    }

    @Synchronized fun seen(ctx: Context, id: String) {
        // read: its messages are forgotten (only what keeps them from coming back stays: when, and the last few seen)
        val o = all(ctx); o.optJSONObject(id)?.let { it.put("unread", 0).put("seenAt", System.currentTimeMillis()).put("messages", JSONArray()); put(ctx, o) }
    }

    /** Answers through the notification's Reply action. Returns false if the conversation can't be answered now. */
    fun reply(ctx: Context, id: String, text: String): Boolean {
        val l = live[id] ?: return false; val act = l.reply ?: return false
        val inputs = act.remoteInputs ?: return false
        return try {
            val res = Bundle(); inputs.forEach { res.putCharSequence(it.resultKey, text) }
            val fill = Intent(); RemoteInput.addResultsToIntent(inputs, fill, res)
            act.actionIntent.send(ctx, 0, fill)
            add(ctx, id, l.pkg, all(ctx).optJSONObject(id)?.optString("title") ?: "", listOf(JSONObject().put("t", System.currentTimeMillis()).put("from", "").put("text", text).put("me", true)))
            seen(ctx, id); true
        } catch (e: Exception) { false }
    }

    /** Opens the conversation in its app (through its notification while it is there), else the app itself. */
    fun open(ctx: Context, id: String) {
        val l = live[id]
        try { if (l?.open != null) { l.open.send(); return } } catch (e: Exception) { }
        val pkg = l?.pkg ?: all(ctx).optJSONObject(id)?.optString("pkg") ?: APPS.keys.first()
        ctx.packageManager.getLaunchIntentForPackage(pkg)?.let { try { ctx.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { } }
    }
}

/** Android hands every notification to this service once notification access is given; it keeps the messages of [MessageStore.APPS]. */
class MessageListener : NotificationListenerService() {
    override fun onListenerConnected() { try { activeNotifications?.forEach { take(it, quiet = true) } } catch (e: Exception) { } }

    override fun onNotificationPosted(sbn: StatusBarNotification) { take(sbn, quiet = false) }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        MessageStore.live.entries.removeIf { it.value.sbnKey == sbn.key }
        MainActivity.onScreen?.js("window.onMessagesChanged && window.onMessagesChanged(false)")
    }

    private fun take(sbn: StatusBarNotification, quiet: Boolean) {
        if (sbn.packageName !in MessageStore.APPS.keys) return
        val n = sbn.notification ?: return
        if ((n.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return
        val ex = n.extras ?: return
        val style = try { NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n) } catch (e: Exception) { null }
        val title = (style?.conversationTitle ?: ex.getCharSequence(Notification.EXTRA_TITLE) ?: "").toString()
        val id = sbn.packageName + "/" + (n.shortcutId ?: title)
        if (title.isBlank() && n.shortcutId == null) return
        val msgs = ArrayList<JSONObject>()
        if (style != null && style.messages.isNotEmpty()) {
            style.messages.forEach { m ->
                val text = m.text?.toString() ?: return@forEach
                msgs.add(JSONObject().put("t", m.timestamp).put("from", m.person?.name?.toString() ?: "").put("text", text).put("me", m.person == null))
            }
        } else {
            val text = ex.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: return
            msgs.add(JSONObject().put("t", sbn.postTime).put("from", title).put("text", text).put("me", false))
        }
        val reply = n.actions?.firstOrNull { !it.remoteInputs.isNullOrEmpty() }
        MessageStore.live[id] = MessageStore.Live(sbn.packageName, sbn.key, reply, n.contentIntent)
        val fresh = MessageStore.add(this, id, sbn.packageName, title, msgs)
        if (fresh && !quiet) MainActivity.onScreen?.js("window.onMessagesChanged && window.onMessagesChanged(true)")
    }

    companion object {
        fun component(ctx: Context) = ComponentName(ctx, MessageListener::class.java)
    }
}
