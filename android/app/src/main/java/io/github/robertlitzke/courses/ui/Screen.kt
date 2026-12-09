package io.github.robertlitzke.courses.ui

import android.webkit.WebView
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.QueueMusic
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.robertlitzke.courses.App
import io.github.robertlitzke.courses.tts.VoiceState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Screen(app: App, webView: WebView, sheetOpen: MutableState<Boolean>) {
    val welcome = remember { mutableStateOf(!app.settings.welcomed) }
    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.surface)
            .windowInsetsPadding(WindowInsets.safeDrawing),
    ) {
        AndroidView(factory = { webView }, modifier = Modifier.weight(1f).fillMaxWidth())
        MiniBar(app) { sheetOpen.value = true }
    }
    if (sheetOpen.value) {
        ModalBottomSheet(
            onDismissRequest = { sheetOpen.value = false },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        ) {
            PlayerSheet(app)
        }
    }
    if (welcome.value) {
        AlertDialog(
            onDismissRequest = {},
            confirmButton = {
                TextButton(onClick = {
                    app.settings.welcomed = true
                    welcome.value = false
                }) { Text("OK") }
            },
            title = { Text("Listening to lessons") },
            text = {
                Text(
                    "Each lesson here has Listen and + Playlist at the top. Its episode is the lesson read aloud " +
                        "by a voice on this phone; the figures and the check wait in the lesson's Lab for later.\n\n" +
                        "The app keeps its own progress, apart from Chrome's. To bring over what you have done, " +
                        "copy the progress code from a course's Settings in Chrome and paste it into the same " +
                        "course's Settings here.",
                )
            },
        )
    }
}

/** The bar under the page: what is playing or being prepared, play and pause, and the playlist. */
@Composable
private fun MiniBar(app: App, onOpen: () -> Unit) {
    val entries by app.playlist.entries.collectAsStateWithLifecycle()
    val ui by app.player.ui.collectAsStateWithLifecycle()
    val render by app.renderer.state.collectAsStateWithLifecycle()
    val model by app.model.state.collectAsStateWithLifecycle()
    val current = entries.firstOrNull { it.key == ui.key } ?: entries.firstOrNull()
    if (current == null && ui.key == null) return

    val line = when {
        model !is VoiceState.Ready -> "Download the voice to listen"
        current == null -> ""
        render.failed.containsKey(current.key) -> "Could not prepare this episode"
        ui.waiting && render.key == current.key ->
            "Preparing part ${render.part + 1} of ${current.info.parts}, ${(render.progress * 100).toInt()}%"
        ui.waiting -> "Preparing the next part"
        else -> "${current.info.courseTitle} · part ${ui.part + 1} of ${current.info.parts}"
    }
    Surface(tonalElevation = 3.dp) {
        Column {
            if (ui.durationMs > 0) {
                LinearProgressIndicator(
                    progress = { (ui.positionMs.toFloat() / ui.durationMs).coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            Row(
                Modifier.fillMaxWidth().clickable(onClick = onOpen).padding(start = 16.dp, end = 4.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text(current?.info?.title ?: "Playlist", style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(line, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                IconButton(onClick = { app.player.toggle() }, enabled = model is VoiceState.Ready) {
                    Icon(if (ui.isPlaying) Icons.Filled.Pause else Icons.Filled.PlayArrow, contentDescription = if (ui.isPlaying) "Pause" else "Play")
                }
                IconButton(onClick = onOpen) {
                    Icon(Icons.AutoMirrored.Filled.QueueMusic, contentDescription = "Playlist")
                }
            }
        }
    }
}
