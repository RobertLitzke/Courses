package io.github.robertlitzke.courses.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Forward30
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay10
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material3.Button
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.robertlitzke.courses.App
import io.github.robertlitzke.courses.data.Entry
import io.github.robertlitzke.courses.tts.RenderState
import io.github.robertlitzke.courses.tts.Voices
import io.github.robertlitzke.courses.tts.VoiceState
import kotlin.math.roundToInt

private val SPEEDS = listOf(0.9f, 1f, 1.15f, 1.3f, 1.5f)

/** The playlist: the voice download, the lesson playing, up next, and the Listened list with its labs. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PlayerSheet(app: App) {
    val entries by app.playlist.entries.collectAsStateWithLifecycle()
    val listened by app.playlist.listened.collectAsStateWithLifecycle()
    val ui by app.player.ui.collectAsStateWithLifecycle()
    val render by app.renderer.state.collectAsStateWithLifecycle()
    val model by app.model.state.collectAsStateWithLifecycle()
    val speed by app.settings.speed.collectAsStateWithLifecycle()
    val voice by app.settings.voice.collectAsStateWithLifecycle()
    val current = entries.firstOrNull()

    LazyColumn(Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
        if (model !is VoiceState.Ready) item { VoiceDownload(model) { app.model.download() } }

        item {
            Heading("Now playing")
            if (current == null) {
                Text(
                    "Nothing yet. Tap Listen or + Playlist at the top of a lesson, or add a whole course from its home page.",
                    style = MaterialTheme.typography.bodyMedium,
                )
            } else {
                NowPlaying(app, current, ui.isPlaying, ui.key == current.key, ui.part, ui.positionMs, ui.durationMs, ui.waiting, render)
                Spacer(Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SPEEDS.forEach { s ->
                        FilterChip(selected = speed == s, onClick = { app.settings.setSpeed(s) }, label = { Text(speedLabel(s)) })
                    }
                }
            }
        }

        if (entries.size > 1) {
            item { Heading("Up next · ${entries.drop(1).sumOf { it.info.minutes }.roundToInt()} min") }
            items(entries.drop(1), key = { it.key }) { e -> UpNext(app, e, render) }
        }

        if (listened.isNotEmpty()) {
            item { Heading("Listened") }
            items(listened.take(20), key = { "heard:" + it.key }) { h ->
                Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(h.info.title, style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(
                            h.info.courseTitle + if (h.info.labMinutes > 0) " · lab ${h.info.labMinutes.roundToInt().coerceAtLeast(1)} min" else "",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    TextButton(onClick = { app.open.tryEmit(h.labHref) }) { Text("Open lab") }
                    IconButton(onClick = { app.playlist.forgetListened(h.key) }) {
                        Icon(Icons.Filled.Close, contentDescription = "Clear from this list")
                    }
                }
            }
        }

        item {
            Heading("Voice")
            Text("A new voice applies to episodes not yet prepared.", style = MaterialTheme.typography.bodySmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Voices.NAMES.forEachIndexed { sid, name ->
                    FilterChip(selected = voice == sid, onClick = { app.settings.setVoice(sid) }, label = { Text(name) })
                }
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun Heading(text: String) {
    Text(text, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 20.dp, bottom = 8.dp))
}

@Composable
private fun VoiceDownload(state: VoiceState, onDownload: () -> Unit) {
    Column(Modifier.padding(top = 12.dp)) {
        Text("The voice", style = MaterialTheme.typography.titleMedium)
        Text(
            "Episodes are spoken on this phone, offline, by a voice that is a one-time download of about 100 MB.",
            style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(Modifier.height(8.dp))
        when (state) {
            is VoiceState.Downloading -> {
                if (state.progress >= 0) LinearProgressIndicator(progress = { state.progress }, modifier = Modifier.fillMaxWidth())
                else LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                Text("Downloading the voice…", style = MaterialTheme.typography.bodySmall)
            }
            is VoiceState.Failed -> {
                Text("The download failed: ${state.message}", style = MaterialTheme.typography.bodySmall)
                Button(onClick = onDownload) { Text("Try again") }
            }
            else -> Button(onClick = onDownload) { Text("Download the voice") }
        }
    }
}

@Composable
private fun NowPlaying(
    app: App,
    e: Entry,
    isPlaying: Boolean,
    loaded: Boolean,
    part: Int,
    positionMs: Long,
    durationMs: Long,
    waiting: Boolean,
    render: RenderState,
) {
    Text(e.info.title, style = MaterialTheme.typography.titleLarge)
    val status = when {
        render.failed.containsKey(e.key) -> "Could not prepare it: ${render.failed[e.key]}"
        waiting && render.key == e.key -> "Preparing part ${render.part + 1} of ${e.info.parts}, ${(render.progress * 100).toInt()}%"
        loaded -> "Part ${part + 1} of ${e.info.parts} · ${time(positionMs)} of ${time(durationMs)}"
        else -> "${e.info.minutes.roundToInt()} min"
    }
    Text("${e.info.courseTitle} · $status", style = MaterialTheme.typography.bodyMedium)
    if (render.failed.containsKey(e.key)) TextButton(onClick = { app.renderer.retry(e.key) }) { Text("Try again") }
    if (loaded && durationMs > 0) {
        LinearProgressIndicator(
            progress = { (positionMs.toFloat() / durationMs).coerceIn(0f, 1f) },
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
        )
    }
    Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = { app.player.seekBy(-10_000) }) { Icon(Icons.Filled.Replay10, contentDescription = "Back 10 seconds") }
        FilledIconButton(onClick = { if (loaded) app.player.toggle() else app.player.play(e.key) }) {
            Icon(if (isPlaying) Icons.Filled.Pause else Icons.Filled.PlayArrow, contentDescription = if (isPlaying) "Pause" else "Play")
        }
        IconButton(onClick = { app.player.seekBy(30_000) }) { Icon(Icons.Filled.Forward30, contentDescription = "Forward 30 seconds") }
        IconButton(onClick = { app.player.skipLesson() }) { Icon(Icons.Filled.SkipNext, contentDescription = "Next lesson; this one goes to the end of the playlist") }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedButton(onClick = { app.open.tryEmit(e.href) }) { Text("Open lesson") }
        OutlinedButton(onClick = { app.player.remove(e.key) }) { Text("Remove") }
    }
}

@Composable
private fun UpNext(app: App, e: Entry, render: RenderState) {
    val ready = app.renderer.readyParts(e)
    val state = when {
        render.failed.containsKey(e.key) -> "could not prepare it"
        render.key == e.key -> "preparing part ${render.part + 1} of ${e.info.parts}"
        ready == e.info.parts -> "ready"
        ready > 0 -> "$ready of ${e.info.parts} parts ready"
        else -> "waiting"
    }
    Column {
        Row(Modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(e.info.title, style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${e.info.courseTitle} · ${e.info.minutes.roundToInt()} min · $state", style = MaterialTheme.typography.bodySmall)
            }
            IconButton(onClick = { app.playlist.add(e.info, io.github.robertlitzke.courses.data.At.NOW); app.player.play(e.key) }) {
                Icon(Icons.Filled.PlayArrow, contentDescription = "Play now")
            }
            IconButton(onClick = { app.playlist.move(e.key, -1) }) { Icon(Icons.Filled.KeyboardArrowUp, contentDescription = "Move up") }
            IconButton(onClick = { app.playlist.move(e.key, 1) }) { Icon(Icons.Filled.KeyboardArrowDown, contentDescription = "Move down") }
            IconButton(onClick = { app.player.remove(e.key) }) { Icon(Icons.Filled.Close, contentDescription = "Remove") }
        }
        HorizontalDivider()
    }
}

private fun speedLabel(s: Float) = if (s == 1f) "1×" else "${"%.2f".format(s).trimEnd('0').trimEnd('.')}×"

private fun time(ms: Long): String {
    val s = (ms / 1000).toInt()
    return "%d:%02d".format(s / 60, s % 60)
}
