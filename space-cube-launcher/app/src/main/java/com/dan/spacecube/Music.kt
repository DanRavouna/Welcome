package com.dan.spacecube

import android.Manifest
import android.app.PendingIntent
import android.content.ComponentName
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Base64
import android.util.Size
import androidx.core.content.ContextCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaController
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.ListenableFuture
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

/**
 * The music tray (APK 1.8+): the phone's own music files, album by album. The library comes from Android's media store
 * (songs marked as music, grouped by album); playback runs in [PlaybackService] (Media3), so it goes on with the screen off,
 * with Android's own notification and lock-screen controls. The page talks to [MusicPlayer] through the bridge.
 * Song and album names come from the files' tags: the page only ever shows them as text.
 */
object MusicLibrary {
    @Volatile var lastError: String = ""
    private fun fail(e: Exception) { lastError = (e.javaClass.simpleName + ": " + (e.message ?: "")).take(200) }

    val permission: String get() = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO else Manifest.permission.READ_EXTERNAL_STORAGE
    fun canRead(ctx: Context) = ctx.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    class Song(val id: Long, val title: String, val artist: String, val album: String, val albumId: Long, val track: Int, val duration: Long)

    /** Every file marked as music (not ringtones, notifications or voice notes), by album then track. */
    fun songs(ctx: Context): List<Song> {
        val out = ArrayList<Song>()
        if (!canRead(ctx)) return out
        val proj = arrayOf(MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE, MediaStore.Audio.Media.ARTIST, MediaStore.Audio.Media.ALBUM,
            MediaStore.Audio.Media.ALBUM_ID, MediaStore.Audio.Media.TRACK, MediaStore.Audio.Media.DURATION)
        try {
            ctx.contentResolver.query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, proj, "${MediaStore.Audio.Media.IS_MUSIC} != 0", null,
                "${MediaStore.Audio.Media.ALBUM} COLLATE NOCASE, ${MediaStore.Audio.Media.TRACK}")?.use { c ->
                while (c.moveToNext()) out.add(Song(c.getLong(0), c.getString(1) ?: "", c.getString(2) ?: "", c.getString(3) ?: "", c.getLong(4), c.getInt(5), c.getLong(6)))
            }
        } catch (e: Exception) { fail(e) }
        return out
    }

    /** [{id (text), title, artist, songs}] by album name */
    fun albums(ctx: Context): JSONArray {
        val out = JSONArray()
        songs(ctx).groupBy { it.albumId }.values.sortedBy { it[0].album.lowercase() }.forEach { s ->
            val artists = s.map { it.artist }.filter { it.isNotBlank() && it != "<unknown>" }.distinct()
            out.put(JSONObject().put("id", s[0].albumId.toString()).put("title", s[0].album).put("artist", if (artists.size == 1) artists[0] else if (artists.isEmpty()) "" else "Various artists")
                .put("songs", s.size))
        }
        return out
    }

    fun albumSongs(ctx: Context, albumId: Long): List<Song> = songs(ctx).filter { it.albumId == albumId }.sortedBy { it.track }

    /** [{id, title, track, duration}] */
    fun albumSongsJson(ctx: Context, albumId: Long): JSONArray {
        val out = JSONArray()
        albumSongs(ctx, albumId).forEachIndexed { i, s -> out.put(JSONObject().put("id", s.id).put("title", s.title).put("track", if (s.track % 1000 > 0) s.track % 1000 else i + 1).put("duration", s.duration)) }
        return out
    }

    fun albumArtUri(albumId: Long): Uri = ContentUris.withAppendedId(MediaStore.Audio.Albums.EXTERNAL_CONTENT_URI, albumId)

    private val artCache = HashMap<Long, String>()
    /** The album's cover as a small JPEG data URL, or "" (Android 10+; older phones show a coloured square). */
    fun art(ctx: Context, albumId: Long): String {
        synchronized(artCache) { artCache[albumId]?.let { return it } }
        var url = ""
        if (Build.VERSION.SDK_INT >= 29 && canRead(ctx)) {
            try {
                val bmp = ctx.contentResolver.loadThumbnail(albumArtUri(albumId), Size(256, 256), null)
                val bytes = ByteArrayOutputStream().also { bmp.compress(Bitmap.CompressFormat.JPEG, 82, it) }.toByteArray()
                url = "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
            } catch (e: Exception) { }                       // (no cover in the files)
        }
        synchronized(artCache) { artCache[albumId] = url }
        return url
    }
}

/** Plays the music (Media3): its own notification and lock-screen controls, audio focus, pauses when headphones come out. */
class PlaybackService : MediaSessionService() {
    private var session: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_LOCAL)
            .build()
        player.repeatMode = Player.REPEAT_MODE_OFF                         // album by album: it stops at the end of the album
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        session = MediaSession.Builder(this, player).setSessionActivity(open).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    override fun onTaskRemoved(rootIntent: Intent?) {
        val p = session?.player
        if (p == null || !p.playWhenReady || p.mediaItemCount == 0) stopSelf()
    }

    override fun onDestroy() {
        session?.run { player.release(); release() }
        session = null
        super.onDestroy()
    }
}

/**
 * The launcher's side of the player: a Media3 controller, used on the main thread only. Commands from the page are posted
 * to the main thread and queued until the controller is connected; the page reads a snapshot ([state]) refreshed on every change.
 */
object MusicPlayer {
    private var future: ListenableFuture<MediaController>? = null
    private var controller: MediaController? = null
    private val pending = ArrayList<(MediaController) -> Unit>()
    @Volatile var state: String = JSONObject().put("connected", false).put("playing", false).toString()
    @Volatile var lastError: String = ""

    fun connect(act: MainActivity) {
        if (future != null) return
        try {
            val f = MediaController.Builder(act, SessionToken(act, ComponentName(act, PlaybackService::class.java))).buildAsync()
            future = f
            f.addListener({
                try {
                    val c = f.get(); controller = c
                    c.addListener(object : Player.Listener {
                        override fun onEvents(player: Player, events: Player.Events) { snapshot(); act.js("window.onMusicChanged && window.onMusicChanged()") }
                    })
                    pending.forEach { it(c) }; pending.clear(); snapshot()
                    act.js("window.onMusicChanged && window.onMusicChanged()")
                } catch (e: Exception) { lastError = (e.javaClass.simpleName + ": " + (e.message ?: "")).take(200); future = null }
            }, ContextCompat.getMainExecutor(act))
        } catch (e: Exception) { lastError = (e.javaClass.simpleName + ": " + (e.message ?: "")).take(200); future = null }
    }

    fun release() { future?.let { MediaController.releaseFuture(it) }; future = null; controller = null }

    private fun run(act: MainActivity, block: (MediaController) -> Unit) {
        act.runOnUiThread {
            val c = controller
            if (c != null) { try { block(c) } catch (e: Exception) { lastError = (e.javaClass.simpleName + ": " + (e.message ?: "")).take(200) } }
            else { pending.add(block); connect(act) }
        }
    }

    /** {connected, playing, ended, album (id as text, "" when none), index, count, position, duration, at (when position was read), title, artist, albumTitle} */
    private fun snapshot() {
        val c = controller ?: return
        val item = c.currentMediaItem
        val albumId = item?.mediaId?.substringBefore('/') ?: ""
        state = JSONObject().put("connected", true).put("playing", c.isPlaying).put("ended", c.playbackState == Player.STATE_ENDED)
            .put("album", albumId).put("index", c.currentMediaItemIndex).put("count", c.mediaItemCount)
            .put("position", c.currentPosition).put("duration", if (c.duration == C.TIME_UNSET) 0 else c.duration).put("at", System.currentTimeMillis())
            .put("title", item?.mediaMetadata?.title?.toString() ?: "").put("artist", item?.mediaMetadata?.artist?.toString() ?: "")
            .put("albumTitle", item?.mediaMetadata?.albumTitle?.toString() ?: "").toString()
    }

    /** Plays an album from one of its songs, to its end. */
    fun playAlbum(act: MainActivity, albumId: Long, index: Int) {
        val songs = MusicLibrary.albumSongs(act, albumId)
        if (songs.isEmpty()) return
        val items = songs.map { s ->
            MediaItem.Builder().setMediaId("${s.albumId}/${s.id}")
                .setUri(ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, s.id))
                .setMediaMetadata(MediaMetadata.Builder().setTitle(s.title).setArtist(s.artist).setAlbumTitle(s.album)
                    .setArtworkUri(MusicLibrary.albumArtUri(s.albumId)).build()).build()
        }
        run(act) { c ->
            c.setMediaItems(items, index.coerceIn(0, items.size - 1), 0L)
            c.repeatMode = Player.REPEAT_MODE_OFF; c.shuffleModeEnabled = false
            c.prepare(); c.play()
        }
    }

    /** Play / pause. After the album has ended, Play starts it again from its first song. */
    fun toggle(act: MainActivity) = run(act) { c ->
        when {
            c.isPlaying -> c.pause()
            c.playbackState == Player.STATE_ENDED -> { c.seekTo(0, 0L); c.play() }
            else -> { if (c.playbackState == Player.STATE_IDLE) c.prepare(); c.play() }
        }
    }

    /** Next song; on the last one it does nothing (the album ends where it ends). */
    fun next(act: MainActivity) = run(act) { c -> if (c.hasNextMediaItem()) c.seekToNextMediaItem() }

    /** Back to the start of the song, or the song before if it has only just begun. */
    fun prev(act: MainActivity) = run(act) { c -> if (c.currentPosition > 3000 || !c.hasPreviousMediaItem()) c.seekTo(0L) else c.seekToPreviousMediaItem() }
}
