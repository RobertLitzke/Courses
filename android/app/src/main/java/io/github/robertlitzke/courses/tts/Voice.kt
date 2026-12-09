package io.github.robertlitzke.courses.tts

import com.k2fsa.sherpa.onnx.GenerationConfig
import com.k2fsa.sherpa.onnx.OfflineTts
import com.k2fsa.sherpa.onnx.OfflineTtsConfig
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig
import com.k2fsa.sherpa.onnx.OfflineTtsSupertonicModelConfig
import io.github.robertlitzke.courses.data.Segment
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

/** The Supertonic voices by sid, as Copiosa names them: 0 to 4 female, 5 to 9 male. */
object Voices {
    val NAMES = listOf("Sofía", "Aria", "Lena", "Mia", "Nora", "Leo", "Max", "Theo", "Marco", "Hugo")
}

/**
 * Speaks one part of an episode into an .m4a, the way Copiosa renders an article: sentence by
 * sentence with our own pauses, encoded as it goes so a long part never sits in memory as PCM.
 *
 * Pacing by segment kind: the opening and headings a little slower and louder, a longer pause between
 * paragraphs, and an aside (an "Interesting" footnote) set off by a short rising chime before it and
 * a falling one after, so the ear hears where the digression starts and ends.
 */
class Voice(private val model: VoiceModel) {
    private val mutex = Mutex()

    @Volatile
    private var engine: OfflineTts? = null

    /** Renders [segments] to [outFile]; returns the duration in ms. Deletes a partial file on failure. */
    suspend fun renderPart(segments: List<Segment>, sid: Int, outFile: File, onProgress: (Float) -> Unit = {}): Long =
        withContext(Dispatchers.Default) {
            val tts = engine()
            val rate = tts.sampleRate()
            val total = segments.sumOf { Sentences.split(it.text).size }.coerceAtLeast(1)
            var done = 0
            outFile.parentFile?.mkdirs()
            val tmp = File(outFile.parentFile, outFile.name + ".part")
            var ok = false
            try {
                val ms = M4aEncoder(tmp, rate).use { enc ->
                    enc.write(silence(rate, LEAD_IN))
                    for ((i, seg) in segments.withIndex()) {
                        ensureActive()
                        val emphasis = seg.kind == "opening" || seg.kind == "heading"
                        if (i > 0) enc.write(silence(rate, gapBefore(seg.kind)))
                        if (seg.kind == "aside") {
                            enc.write(cue(rate, rising = true))
                            enc.write(silence(rate, CUE_GAP))
                        }
                        for ((j, sentence) in Sentences.split(seg.text).withIndex()) {
                            ensureActive()
                            if (j > 0) enc.write(silence(rate, SENTENCE_GAP))
                            val speed = if (emphasis) TITLE_SPEED else 1f
                            val audio = tts.generateWithConfig(sentence, config(sid, speed)).samples
                            enc.write(if (emphasis) amplify(audio, TITLE_GAIN) else audio)
                            done++
                            onProgress(done.toFloat() / total)
                        }
                        if (seg.kind == "aside") {
                            enc.write(silence(rate, CUE_GAP))
                            enc.write(cue(rate, rising = false))
                        }
                        if (seg.kind == "close") {
                            enc.write(silence(rate, 0.6))
                            enc.write(chime(rate))
                        }
                    }
                    enc.write(silence(rate, TAIL))
                    enc.finish()
                }
                if (!tmp.renameTo(outFile)) error("Could not save ${outFile.name}")
                ok = true
                ms
            } finally {
                if (!ok) tmp.delete()
            }
        }

    suspend fun release() = mutex.withLock {
        engine?.release()
        engine = null
    }

    private fun gapBefore(kind: String): Double = when (kind) {
        "heading" -> 1.0
        "aside" -> 0.7
        "recap", "close" -> 1.1
        else -> PARAGRAPH_GAP
    }

    private fun config(sid: Int, speed: Float) =
        GenerationConfig(speed = speed, sid = sid, extra = mapOf("lang" to "en"))

    private fun amplify(samples: FloatArray, gain: Float): FloatArray =
        FloatArray(samples.size) { (samples[it] * gain).coerceIn(-1f, 1f) }

    private fun silence(rate: Int, seconds: Double) = FloatArray((rate * seconds).toInt())

    /** Two short soft notes, a fifth apart: rising before an aside, falling after it. */
    private fun cue(rate: Int, rising: Boolean): FloatArray {
        val low = 587.33
        val high = 880.0
        val first = tone(rate, if (rising) low else high, 0.16, 0.22)
        val second = tone(rate, if (rising) high else low, 0.32, 0.22)
        return first + silence(rate, 0.04) + second
    }

    /** Copiosa's end-of-article bell. */
    private fun chime(rate: Int): FloatArray {
        val n = (rate * 0.7).toInt()
        return FloatArray(n) { i ->
            val t = i.toDouble() / rate
            val env = exp(-t / 0.18) * (1.0 - exp(-t / 0.006))
            (0.28 * env * (sin(2 * PI * 880.0 * t) + 0.5 * sin(2 * PI * 1320.0 * t))).toFloat()
        }
    }

    private fun tone(rate: Int, hz: Double, seconds: Double, amplitude: Double): FloatArray {
        val n = (rate * seconds).toInt()
        return FloatArray(n) { i ->
            val t = i.toDouble() / rate
            val env = exp(-t / (seconds / 3)) * (1.0 - exp(-t / 0.005))
            (amplitude * env * (sin(2 * PI * hz * t) + 0.3 * sin(2 * PI * hz * 2 * t))).toFloat()
        }
    }

    private suspend fun engine(): OfflineTts = mutex.withLock {
        engine ?: build().also { engine = it }
    }

    private fun build(): OfflineTts {
        val p = model.paths() ?: error("The voice is not downloaded")
        val config = OfflineTtsConfig(
            model = OfflineTtsModelConfig(
                supertonic = OfflineTtsSupertonicModelConfig(
                    durationPredictor = p.durationPredictor,
                    textEncoder = p.textEncoder,
                    vectorEstimator = p.vectorEstimator,
                    vocoder = p.vocoder,
                    ttsJson = p.ttsJson,
                    unicodeIndexer = p.unicodeIndexer,
                    voiceStyle = p.voiceStyle,
                ),
                numThreads = 2,
                provider = "cpu",
            ),
        )
        return OfflineTts(config = config)
    }

    private companion object {
        const val LEAD_IN = 0.3
        const val TAIL = 0.8
        const val SENTENCE_GAP = 0.32
        const val PARAGRAPH_GAP = 0.65
        const val CUE_GAP = 0.35
        const val TITLE_GAIN = 1.2f
        const val TITLE_SPEED = 0.95f
    }
}
