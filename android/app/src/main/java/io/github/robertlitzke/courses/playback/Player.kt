package io.github.robertlitzke.courses.playback

import android.content.ComponentName
import android.content.Context
import androidx.core.content.ContextCompat
import androidx.core.net.toUri
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player.Listener
import androidx.media3.common.Player.MEDIA_ITEM_TRANSITION_REASON_AUTO
import androidx.media3.common.Player.STATE_ENDED
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.ListenableFuture
import io.github.robertlitzke.courses.data.Entry
import io.github.robertlitzke.courses.data.Playlist
import io.github.robertlitzke.courses.data.Settings
import io.github.robertlitzke.courses.tts.Renderer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/** What the screens show of the player. */
data class PlayerUi(
    val key: String? = null,
    val part: Int = 0,
    val isPlaying: Boolean = false,
    val positionMs: Long = 0,
    val durationMs: Long = 0,
    /** The listener reached the end of what is ready; the next part is still being spoken. */
    val waiting: Boolean = false,
)

/**
 * The app's handle on [PlaybackService], after Copiosa's PlaybackController. The player's queue is
 * every ready part of the playlist's lessons in order, and [sync] extends it as the renderer finishes
 * parts. An episode counts as listened when its last part plays to the end (or is left with less
 * than a tenth to go); it then leaves the playlist for the Listened list.
 */
class Player(
    private val context: Context,
    private val scope: CoroutineScope,
    private val playlist: Playlist,
    private val renderer: Renderer,
    private val settings: Settings,
) {
    private var controller: MediaController? = null
    private var future: ListenableFuture<MediaController>? = null

    private val _ui = MutableStateFlow(PlayerUi())
    val ui: StateFlow<PlayerUi> = _ui.asStateFlow()

    /** The item playing, and how far into it, as of the last tick; read when a skip leaves it. */
    private var lastId: String? = null
    private var lastPosition = 0L
    private var lastDuration = 0L

    /** A lesson to start as soon as its first part is ready. */
    private var request: String? = null

    /** Playing ran into the end of the ready parts; carry on when more arrive. */
    private var waiting = false
    private var ticker: Job? = null

    private val listener = object : Listener {
        override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
            val left = lastId
            if (left != null) {
                val finished = reason == MEDIA_ITEM_TRANSITION_REASON_AUTO ||
                    (lastDuration > 0 && lastPosition >= lastDuration * 0.9)
                if (finished && isLastPart(left)) playlist.markListened(keyOf(left))
            }
            lastId = mediaItem?.mediaId
            lastPosition = 0
            lastDuration = 0
            mediaItem?.mediaId?.let { id ->
                val key = keyOf(id)
                renderer.holding = key
                // The lesson playing is always first in the playlist.
                if (playlist.entries.value.firstOrNull()?.key != key) playlist.entries.value.firstOrNull { it.key == key }?.let {
                    playlist.add(it.info, io.github.robertlitzke.courses.data.At.NOW)
                }
            }
            push()
        }

        override fun onPlaybackStateChanged(state: Int) {
            if (state == STATE_ENDED) {
                val id = controller?.currentMediaItem?.mediaId
                if (id != null && isLastPart(id)) playlist.markListened(keyOf(id))
                waiting = true
                // A part might have become ready while this one finished.
                sync()
            }
            push()
        }

        override fun onIsPlayingChanged(isPlaying: Boolean) {
            if (isPlaying) {
                waiting = false
                startTicker()
            } else {
                stopTicker()
                saveResume()
            }
            push()
        }
    }

    fun start() {
        scope.launch {
            combine(playlist.entries, renderer.ready) { _, _ -> }.collect { sync() }
        }
        scope.launch {
            settings.speed.collect { s -> controller?.setPlaybackSpeed(s) }
        }
    }

    /** Plays [key] now, from where the listener left it, once its first part is ready. */
    fun play(key: String) {
        request = key
        sync()
    }

    fun toggle() = withController { c ->
        when {
            c.isPlaying -> c.pause()
            c.mediaItemCount == 0 -> playlist.entries.value.firstOrNull()?.let { play(it.key) }
            c.playbackState == STATE_ENDED -> { waiting = true; sync() }
            else -> c.play()
        }
    }

    fun seekBy(ms: Long) = withController { c ->
        if (c.mediaItemCount == 0) return@withController
        val target = c.currentPosition + ms
        when {
            target < 0 && c.currentMediaItemIndex > 0 && sameLesson(c, c.currentMediaItemIndex - 1) -> {
                val prev = c.currentMediaItemIndex - 1
                c.seekTo(prev, 0)
            }
            c.duration > 0 && target > c.duration -> {
                if (c.currentMediaItemIndex + 1 < c.mediaItemCount) c.seekTo(c.currentMediaItemIndex + 1, 0)
                else c.seekTo(c.duration - 1000)
            }
            else -> c.seekTo(target.coerceAtLeast(0))
        }
    }

    /** Leaves the lesson playing for later (it goes to the end of the playlist) and plays the next. */
    fun skipLesson() {
        val entries = playlist.entries.value
        if (entries.size < 2) return
        saveResume()
        val next = entries[1].key
        playlist.skipFirst()
        play(next)
    }

    /** Takes [key] out of the playlist; if it is playing, the next lesson starts. */
    fun remove(key: String) {
        val playing = _ui.value.key == key
        val next = playlist.entries.value.firstOrNull { it.key != key }?.key
        playlist.remove(key)
        if (playing) {
            if (next != null) play(next) else withController { it.stop(); it.clearMediaItems() }
        }
    }

    private fun sync() = withController { c ->
        val entries = playlist.entries.value
        val keys = entries.map { it.key }.toSet()
        val desired = entries.flatMap { e -> (0 until renderer.readyParts(e)).map { e to it } }
        val desiredIds = desired.map { (e, p) -> idOf(e, p) }

        request?.let { key ->
            val e = entries.firstOrNull { it.key == key }
            if (e == null) {
                request = null
                return@let
            }
            val resume = desiredIds.indexOf(idOf(e, e.resumePart))
            val index = if (resume >= 0) resume else desiredIds.indexOf(idOf(e, 0))
            if (index >= 0) {
                // Load the whole queue afresh from the asked-for lesson.
                request = null
                saveResume()
                c.setMediaItems(desired.map { (en, p) -> item(en, p) }, index, if (resume >= 0) e.resumeMs else 0)
                c.setPlaybackSpeed(settings.speed.value)
                c.prepare()
                c.play()
                push()
                return@withController
            }
            if (c.isPlaying && c.currentMediaItem?.mediaId?.let { keyOf(it) } != key) {
                // Hold the lesson playing while the asked-for one is being spoken.
                c.pause()
            }
        }

        if (c.mediaItemCount == 0) {
            if (desired.isEmpty()) return@withController
            val first = entries.first()
            val start = desiredIds.indexOf(idOf(first, first.resumePart)).coerceAtLeast(0)
            val pos = if (start > 0 || first.resumePart == 0) first.resumeMs else 0
            c.setMediaItems(desired.map { (e, p) -> item(e, p) }, start, pos)
            c.setPlaybackSpeed(settings.speed.value)
            c.prepare()
            lastId = desiredIds[start]
            renderer.holding = keyOf(lastId!!)
        } else {
            // Parts of lessons gone from the playlist, before the one playing, go too.
            for (i in c.currentMediaItemIndex - 1 downTo 0) {
                if (keyOf(c.getMediaItemAt(i).mediaId) !in keys) c.removeMediaItem(i)
            }
            val cur = c.currentMediaItemIndex
            val ids = (0 until c.mediaItemCount).map { c.getMediaItemAt(it).mediaId }
            val after = ids.drop(cur + 1)
            val at = desiredIds.indexOf(ids[cur])
            val want = if (at >= 0) desired.drop(at + 1) else desired.filter { (e, _) -> e.key != keyOf(ids[cur]) }
            val wantIds = want.map { (e, p) -> idOf(e, p) }
            if (after != wantIds) {
                if (wantIds.take(after.size) == after) {
                    c.addMediaItems(want.drop(after.size).map { (e, p) -> item(e, p) })
                } else {
                    if (after.isNotEmpty()) c.removeMediaItems(cur + 1, ids.size)
                    c.addMediaItems(want.map { (e, p) -> item(e, p) })
                }
            }
            if (waiting && c.playbackState == STATE_ENDED && c.currentMediaItemIndex + 1 < c.mediaItemCount) {
                waiting = false
                c.seekTo(c.currentMediaItemIndex + 1, 0)
                c.play()
            }
        }

        push()
    }

    private fun saveResume() {
        val c = controller ?: return
        val id = c.currentMediaItem?.mediaId ?: return
        val pos = c.currentPosition
        val nearEnd = c.duration > 0 && pos >= c.duration - 5_000
        playlist.setResume(keyOf(id), partOf(id), if (pos < 5_000 || nearEnd) 0 else pos)
    }

    private fun startTicker() {
        if (ticker?.isActive == true) return
        ticker = scope.launch {
            var n = 0
            while (isActive) {
                delay(1_000)
                push()
                if (++n % 10 == 0) saveResume()
            }
        }
    }

    private fun stopTicker() {
        ticker?.cancel()
        ticker = null
    }

    private fun push() {
        val c = controller ?: return
        val id = c.currentMediaItem?.mediaId
        if (id != null && id == lastId) {
            lastPosition = c.currentPosition
            lastDuration = c.duration.coerceAtLeast(0)
        }
        _ui.value = PlayerUi(
            key = id?.let { keyOf(it) },
            part = id?.let { partOf(it) } ?: 0,
            isPlaying = c.isPlaying,
            positionMs = c.currentPosition,
            durationMs = c.duration.coerceAtLeast(0),
            waiting = request != null || (waiting && c.playbackState == STATE_ENDED && playlist.entries.value.isNotEmpty()),
        )
    }

    private fun withController(action: (MediaController) -> Unit) {
        controller?.let { action(it); return }
        val f = future ?: MediaController.Builder(
            context,
            SessionToken(context, ComponentName(context, PlaybackService::class.java)),
        ).buildAsync().also { future = it }
        f.addListener({
            val c = f.get()
            if (controller == null) {
                controller = c
                c.addListener(listener)
            }
            action(c)
        }, ContextCompat.getMainExecutor(context))
    }

    private fun isLastPart(id: String): Boolean {
        val key = keyOf(id)
        val parts = playlist.entries.value.firstOrNull { it.key == key }?.info?.parts ?: return false
        return partOf(id) >= parts - 1
    }

    private fun sameLesson(c: MediaController, index: Int) =
        keyOf(c.getMediaItemAt(index).mediaId) == keyOf(c.currentMediaItem?.mediaId ?: "")

    private fun idOf(e: Entry, part: Int) = "${e.key}|$part|${renderer.dir(e).name}"

    private fun item(e: Entry, part: Int): MediaItem = MediaItem.Builder()
        .setMediaId(idOf(e, part))
        .setUri(renderer.partFile(e, part).toUri())
        .setMediaMetadata(
            MediaMetadata.Builder()
                .setTitle(e.info.title)
                .setArtist(e.info.courseTitle)
                .setAlbumTitle(e.info.courseTitle)
                .setSubtitle("Part ${part + 1} of ${e.info.parts}")
                .build(),
        )
        .build()

    companion object {
        fun keyOf(id: String) = id.substringBefore('|')
        fun partOf(id: String) = id.split('|').getOrNull(1)?.toIntOrNull() ?: 0
    }
}
