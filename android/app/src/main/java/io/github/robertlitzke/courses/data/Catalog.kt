package io.github.robertlitzke.courses.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.File
import java.io.IOException

/** The site the app shows, and the only origin its pages may talk to the app from. */
object Site {
    const val ORIGIN = "https://robertlitzke.github.io"
    const val BASE = "$ORIGIN/Courses/"
}

/** One lesson's episode, as the site's audio index lists it. */
data class LessonInfo(
    val course: String,
    val folder: String,
    val courseTitle: String,
    val lessonPath: String,
    val lesson: String,
    val title: String,
    val minutes: Double,
    val parts: Int,
    val labMinutes: Double,
    val labs: Int,
    val hash: String,
)

data class Segment(val kind: String, val text: String)
data class EpisodePart(val title: String, val segments: List<Segment>)
data class Episode(val course: String, val lesson: String, val title: String, val parts: List<EpisodePart>)

/**
 * The site's episode scripts: `audio/index.json` lists every lesson that has one, and
 * `<folder>/audio/<lesson>.json` is the script itself (Didactics' episode.ts writes both at build
 * time). Both are kept in filesDir, so a lesson already queued still renders offline.
 */
class Catalog(context: Context, private val http: OkHttpClient) {
    private val indexFile = File(context.filesDir, "audio-index.json")
    private val scripts = File(context.filesDir, "scripts")

    @Volatile
    private var lessons: Map<String, LessonInfo> = emptyMap()

    init {
        runCatching { if (indexFile.exists()) lessons = parseIndex(indexFile.readText()) }
    }

    fun lesson(course: String, lesson: String): LessonInfo? = lessons["$course/$lesson"]

    /** Fetches the index again; keeps the cached copy when offline. */
    suspend fun refresh(): Boolean = withContext(Dispatchers.IO) {
        runCatching {
            val text = get(Site.BASE + "audio/index.json")
            lessons = parseIndex(text)
            indexFile.writeText(text)
        }.isSuccess
    }

    /** The lesson, refreshing the index once if it isn't known yet (a lesson newer than the cache). */
    suspend fun find(course: String, lesson: String): LessonInfo? =
        lesson(course, lesson) ?: run { refresh(); lesson(course, lesson) }

    suspend fun episode(info: LessonInfo): Episode = withContext(Dispatchers.IO) {
        val file = File(scripts, "${info.course}/${info.lesson}-${info.hash}.json")
        val text = if (file.exists()) file.readText() else {
            get("${Site.BASE}${info.folder}/audio/${info.lesson}.json").also {
                file.parentFile?.mkdirs()
                file.parentFile?.listFiles { f -> f.name.startsWith("${info.lesson}-") }?.forEach(File::delete)
                file.writeText(it)
            }
        }
        parseEpisode(text)
    }

    private fun get(url: String): String =
        http.newCall(Request.Builder().url(url).build()).execute().use { resp ->
            if (!resp.isSuccessful) throw IOException("HTTP ${resp.code} for $url")
            resp.body?.string() ?: throw IOException("Empty response from $url")
        }

    companion object {
        fun parseIndex(text: String): Map<String, LessonInfo> {
            val out = HashMap<String, LessonInfo>()
            val courses = JSONObject(text).getJSONArray("courses")
            for (i in 0 until courses.length()) {
                val c = courses.getJSONObject(i)
                val list = c.getJSONArray("lessons")
                for (j in 0 until list.length()) {
                    val l = list.getJSONObject(j)
                    val info = LessonInfo(
                        course = c.getString("id"),
                        folder = c.getString("folder"),
                        courseTitle = c.getString("title"),
                        lessonPath = c.optString("lessonPath", "/lesson"),
                        lesson = l.getString("id"),
                        title = l.getString("title"),
                        minutes = l.optDouble("minutes", 0.0),
                        parts = l.optInt("parts", 1),
                        labMinutes = l.optDouble("labMinutes", 0.0),
                        labs = l.optInt("labs", 0),
                        hash = l.optString("hash", "0"),
                    )
                    out["${info.course}/${info.lesson}"] = info
                }
            }
            return out
        }

        fun parseEpisode(text: String): Episode {
            val o = JSONObject(text)
            val parts = o.getJSONArray("parts")
            return Episode(
                course = o.getString("course"),
                lesson = o.getString("lesson"),
                title = o.getString("title"),
                parts = (0 until parts.length()).map { i ->
                    val p = parts.getJSONObject(i)
                    val segs = p.getJSONArray("segments")
                    EpisodePart(
                        title = p.optString("title"),
                        segments = (0 until segs.length()).map { j ->
                            val s = segs.getJSONObject(j)
                            Segment(s.getString("kind"), s.getString("text"))
                        },
                    )
                },
            )
        }
    }
}
