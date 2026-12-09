package io.github.robertlitzke.courses.tts

import android.content.Context
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import okhttp3.OkHttpClient
import okhttp3.Request
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream
import org.apache.commons.compress.compressors.bzip2.BZip2CompressorInputStream
import java.io.BufferedInputStream
import java.io.File
import java.io.FilterInputStream
import java.io.IOException
import java.io.InputStream

/** Where the on-device voice is: not yet fetched, downloading, ready, or failed. */
sealed interface VoiceState {
    data object NotDownloaded : VoiceState
    /** [progress] is 0..1, or -1 when the server gives no length. */
    data class Downloading(val progress: Float) : VoiceState
    data object Ready : VoiceState
    data class Failed(val message: String) : VoiceState
}

/** Absolute paths of the seven Supertonic files that sherpa-onnx loads. */
data class SupertonicPaths(
    val durationPredictor: String,
    val textEncoder: String,
    val vectorEstimator: String,
    val vocoder: String,
    val ttsJson: String,
    val unicodeIndexer: String,
    val voiceStyle: String,
)

/**
 * The Supertonic 3 voice (sherpa-onnx), as Copiosa keeps it: a ~100 MB archive fetched only when the
 * listener taps Download, unpacked into filesDir/tts_supertonic.
 */
class VoiceModel(context: Context, private val http: OkHttpClient, private val scope: CoroutineScope) {
    private val dir = File(context.filesDir, "tts_supertonic")
    private val mutex = Mutex()

    private val _state = MutableStateFlow<VoiceState>(if (isComplete()) VoiceState.Ready else VoiceState.NotDownloaded)
    val state: StateFlow<VoiceState> = _state.asStateFlow()

    fun isReady(): Boolean = _state.value is VoiceState.Ready

    fun paths(): SupertonicPaths? {
        if (!isComplete()) return null
        fun f(name: String) = File(dir, name).absolutePath
        return SupertonicPaths(
            durationPredictor = f("duration_predictor.int8.onnx"),
            textEncoder = f("text_encoder.int8.onnx"),
            vectorEstimator = f("vector_estimator.int8.onnx"),
            vocoder = f("vocoder.int8.onnx"),
            ttsJson = f("tts.json"),
            unicodeIndexer = f("unicode_indexer.bin"),
            voiceStyle = f("voice.bin"),
        )
    }

    fun download() {
        if (_state.value is VoiceState.Downloading) return
        scope.launch(Dispatchers.IO) {
            mutex.withLock {
                if (isComplete()) {
                    _state.value = VoiceState.Ready
                    return@withLock
                }
                _state.value = VoiceState.Downloading(0f)
                try {
                    downloadAndExtract { p -> _state.value = VoiceState.Downloading(p) }
                    if (isComplete()) {
                        _state.value = VoiceState.Ready
                    } else {
                        cleanup()
                        _state.value = VoiceState.Failed("The download was incomplete")
                    }
                } catch (e: CancellationException) {
                    cleanup()
                    _state.value = VoiceState.NotDownloaded
                    throw e
                } catch (e: Exception) {
                    cleanup()
                    _state.value = VoiceState.Failed(e.message ?: "The download failed")
                }
            }
        }
    }

    private fun isComplete(): Boolean =
        REQUIRED_FILES.all { File(dir, it).let { f -> f.exists() && f.length() > 0 } }

    private fun cleanup() {
        runCatching { dir.deleteRecursively() }
    }

    private fun downloadAndExtract(onProgress: (Float) -> Unit) {
        dir.mkdirs()
        http.newCall(Request.Builder().url(MODEL_URL).build()).execute().use { resp ->
            if (!resp.isSuccessful) throw IOException("HTTP ${resp.code}")
            val body = resp.body ?: throw IOException("Empty response")
            val total = body.contentLength()
            val counting = CountingInputStream(body.byteStream()) { read ->
                onProgress(if (total > 0) (read.toFloat() / total).coerceIn(0f, 1f) else -1f)
            }
            BZip2CompressorInputStream(BufferedInputStream(counting)).use { bz ->
                TarArchiveInputStream(bz).use { tar ->
                    var entry = tar.nextEntry
                    while (entry != null) {
                        val name = File(entry.name).name
                        if (!entry.isDirectory && name in REQUIRED_FILES) {
                            File(dir, name).outputStream().use { out -> tar.copyTo(out) }
                        }
                        entry = tar.nextEntry
                    }
                }
            }
        }
    }

    private class CountingInputStream(delegate: InputStream, private val onRead: (Long) -> Unit) : FilterInputStream(delegate) {
        private var count = 0L
        private var lastReported = 0L

        override fun read(): Int = super.read().also { if (it >= 0) bump(1) }

        override fun read(b: ByteArray, off: Int, len: Int): Int =
            super.read(b, off, len).also { if (it > 0) bump(it.toLong()) }

        private fun bump(n: Long) {
            count += n
            if (count - lastReported >= 512L * 1024L) {
                lastReported = count
                onRead(count)
            }
        }
    }

    private companion object {
        const val MODEL_URL =
            "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/" +
                "sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2"

        val REQUIRED_FILES = setOf(
            "duration_predictor.int8.onnx",
            "text_encoder.int8.onnx",
            "vector_estimator.int8.onnx",
            "vocoder.int8.onnx",
            "tts.json",
            "unicode_indexer.bin",
            "voice.bin",
        )
    }
}
