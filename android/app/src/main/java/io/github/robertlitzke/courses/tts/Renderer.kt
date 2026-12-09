package io.github.robertlitzke.courses.tts

import android.content.Context
import io.github.robertlitzke.courses.data.Catalog
import io.github.robertlitzke.courses.data.Entry
import io.github.robertlitzke.courses.data.Playlist
import io.github.robertlitzke.courses.data.Settings
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch
import java.io.File

/** What the renderer is doing, for the playlist screen. */
data class RenderState(
    val key: String? = null,
    val part: Int = 0,
    val progress: Float = 0f,
    /** Lessons whose script could not be fetched or spoken, with why. */
    val failed: Map<String, String> = emptyMap(),
)

/**
 * Speaks the playlist's lessons ahead of the listener, one part at a time, in playlist order. Each
 * part is a file `episodes/<course>/<lesson>/<hash>-v<voice>/part-<n>.m4a`; the script's hash and
 * the voice are in the name, so a changed lesson or a new voice renders afresh. Files of lessons that
 * left the playlist are deleted, except the one the player still holds.
 */
class Renderer(
    context: Context,
    private val scope: CoroutineScope,
    private val catalog: Catalog,
    private val model: VoiceModel,
    private val voice: Voice,
    private val playlist: Playlist,
    private val settings: Settings,
) {
    private val root = File(context.filesDir, "episodes")
    private var job: Job? = null

    private val _state = MutableStateFlow(RenderState())
    val state: StateFlow<RenderState> = _state.asStateFlow()

    /** Bumps whenever a part is ready, so the player can extend its queue. */
    private val _ready = MutableStateFlow(0L)
    val ready: StateFlow<Long> = _ready.asStateFlow()

    /** The key of the lesson the player holds, kept on disk even after it leaves the playlist. */
    @Volatile
    var holding: String? = null

    fun start() {
        scope.launch {
            combine(model.state, playlist.entries, settings.voice) { _, entries, _ -> entries }.collect { entries ->
                val current = _state.value.key
                val wanted = entries.firstOrNull()?.takeIf { readyParts(it) < it.info.parts && it.key !in _state.value.failed }
                // Stop for a lesson that left the playlist, or to start on the one the listener just asked for.
                if (current != null && (entries.none { it.key == current } || (wanted != null && wanted.key != current))) {
                    job?.cancel()
                    job = null
                }
                kick()
                prune(entries)
            }
        }
    }

    fun dir(e: Entry): File = File(root, "${e.info.course}/${e.info.lesson}/${e.info.hash}-v${settings.voice.value}")

    fun partFile(e: Entry, part: Int): File = File(dir(e), "part-$part.m4a")

    /** How many parts from the start are ready to play. */
    fun readyParts(e: Entry): Int {
        var n = 0
        while (n < e.info.parts && partFile(e, n).exists()) n++
        return n
    }

    fun retry(key: String) {
        _state.value = _state.value.copy(failed = _state.value.failed - key)
        kick()
    }

    private fun kick() {
        if (job?.isActive == true || !model.isReady()) return
        job = scope.launch {
            while (model.isReady()) {
                val failed = _state.value.failed
                val entry = playlist.entries.value.firstOrNull { it.key !in failed && readyParts(it) < it.info.parts } ?: break
                renderNext(entry)
            }
            _state.value = _state.value.copy(key = null, progress = 0f)
        }
    }

    private suspend fun renderNext(e: Entry) {
        val part = readyParts(e)
        _state.value = _state.value.copy(key = e.key, part = part, progress = 0f)
        try {
            val episode = catalog.episode(e.info)
            if (part >= episode.parts.size) {
                // The index and the script disagree on the part count; take the script's word.
                playlist.add(e.info.copy(parts = episode.parts.size), io.github.robertlitzke.courses.data.At.END)
                return
            }
            voice.renderPart(episode.parts[part].segments, settings.voice.value, partFile(e, part)) { p ->
                _state.value = _state.value.copy(progress = p)
            }
            dir(e).parentFile?.listFiles()?.filter { it != dir(e) }?.forEach { it.deleteRecursively() }
            _ready.value = _ready.value + 1
        } catch (c: CancellationException) {
            throw c
        } catch (x: Exception) {
            _state.value = _state.value.copy(failed = _state.value.failed + (e.key to (x.message ?: "Could not prepare it")))
        }
    }

    private fun prune(entries: List<Entry>) {
        val keep = entries.map { it.key }.toSet() + listOfNotNull(holding)
        root.listFiles()?.forEach { course ->
            course.listFiles()?.forEach { lesson ->
                if ("${course.name}/${lesson.name}" !in keep) lesson.deleteRecursively()
            }
        }
    }
}
