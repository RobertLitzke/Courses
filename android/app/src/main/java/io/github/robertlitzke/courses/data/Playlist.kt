package io.github.robertlitzke.courses.data

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant

/** A lesson in the playlist, with where the listener got to in it. */
data class Entry(
    val info: LessonInfo,
    val resumePart: Int = 0,
    val resumeMs: Long = 0,
) {
    val key: String get() = "${info.course}/${info.lesson}"

    /** The lesson's address relative to the site root, as listening.ts keeps it. */
    val href: String get() = "${info.folder}/#${info.lessonPath}/${info.lesson}"
}

/** An episode heard to the end, kept for the Listened list and handed to the site's listening record. */
data class Listened(val info: LessonInfo, val at: String) {
    val key: String get() = "${info.course}/${info.lesson}"
    val href: String get() = "${info.folder}/#${info.lessonPath}/${info.lesson}"
    val labHref: String get() = "$href/lab"

    /** The `Heard` shape of Didactics' listening.ts. */
    fun heard(): JSONObject = JSONObject()
        .put("course", info.course)
        .put("lesson", info.lesson)
        .put("at", at)
        .put("title", info.title)
        .put("courseTitle", info.courseTitle)
        .put("href", href)
        .put("labMinutes", info.labMinutes)
        .put("labs", info.labs)
}

enum class At { NOW, NEXT, END }

/**
 * The playlist and the listened list, kept in SharedPreferences as JSON. The first entry is the one
 * playing (or paused). `outbox` holds listened episodes no page has been told about yet: the site
 * keeps its own record in the WebView's storage, so the app hands each over once, when a page says
 * hello or right away if one is open.
 */
class Playlist(context: Context) {
    private val prefs = context.getSharedPreferences("playlist", Context.MODE_PRIVATE)

    private val _entries = MutableStateFlow(readEntries("entries"))
    val entries: StateFlow<List<Entry>> = _entries.asStateFlow()

    private val _listened = MutableStateFlow(readListened("listened"))
    val listened: StateFlow<List<Listened>> = _listened.asStateFlow()

    private val _outbox = MutableStateFlow(readListened("outbox"))
    val outbox: StateFlow<List<Listened>> = _outbox.asStateFlow()

    fun contains(key: String) = _entries.value.any { it.key == key }

    @Synchronized
    fun add(info: LessonInfo, at: At) {
        val key = "${info.course}/${info.lesson}"
        val old = _entries.value.firstOrNull { it.key == key }
        val rest = _entries.value.filter { it.key != key }
        val entry = (old ?: Entry(info)).copy(info = info).let {
            // A newer script restarts the episode.
            if (old != null && old.info.hash != info.hash) it.copy(resumePart = 0, resumeMs = 0) else it
        }
        val list = when (at) {
            At.NOW -> listOf(entry) + rest
            At.NEXT -> if (rest.isEmpty()) listOf(entry) else listOf(rest[0], entry) + rest.drop(1)
            At.END -> if (old != null) _entries.value.map { if (it.key == key) entry else it } else rest + entry
        }
        setEntries(list)
    }

    @Synchronized
    fun remove(key: String) = setEntries(_entries.value.filter { it.key != key })

    /** Moves an entry up (-1) or down (+1); the first entry, the one playing, stays put. */
    @Synchronized
    fun move(key: String, delta: Int) {
        val list = _entries.value.toMutableList()
        val i = list.indexOfFirst { it.key == key }
        val j = i + delta
        if (i < 1 || j < 1 || j >= list.size) return
        list.add(j, list.removeAt(i))
        setEntries(list)
    }

    /** Sends the first entry to the end, for skipping a lesson without finishing it. */
    @Synchronized
    fun skipFirst() {
        val list = _entries.value
        if (list.size < 2) return
        setEntries(list.drop(1) + list[0])
    }

    @Synchronized
    fun setResume(key: String, part: Int, ms: Long) {
        val list = _entries.value
        if (list.none { it.key == key && (it.resumePart != part || it.resumeMs != ms) }) return
        setEntries(list.map { if (it.key == key) it.copy(resumePart = part, resumeMs = ms) else it })
    }

    @Synchronized
    fun markListened(key: String) {
        val entry = _entries.value.firstOrNull { it.key == key } ?: return
        val heard = Listened(entry.info, Instant.now().toString())
        setEntries(_entries.value.filter { it.key != key })
        _listened.value = (listOf(heard) + _listened.value.filter { it.key != key }).take(MAX_LISTENED)
        _outbox.value = _outbox.value.filter { it.key != key } + heard
        write("listened", _listened.value)
        write("outbox", _outbox.value)
    }

    @Synchronized
    fun forgetListened(key: String) {
        _listened.value = _listened.value.filter { it.key != key }
        write("listened", _listened.value)
    }

    /** The page took these; don't send them again. */
    @Synchronized
    fun delivered(keys: Set<String>) {
        _outbox.value = _outbox.value.filter { it.key !in keys }
        write("outbox", _outbox.value)
    }

    private fun setEntries(list: List<Entry>) {
        _entries.value = list
        prefs.edit().putString("entries", JSONArray(list.map { e ->
            info(e.info).put("resumePart", e.resumePart).put("resumeMs", e.resumeMs)
        }).toString()).apply()
    }

    private fun write(name: String, list: List<Listened>) {
        prefs.edit().putString(name, JSONArray(list.map { info(it.info).put("at", it.at) }).toString()).apply()
    }

    private fun readEntries(name: String): List<Entry> = readArray(name).map { o ->
        Entry(info(o), o.optInt("resumePart"), o.optLong("resumeMs"))
    }

    private fun readListened(name: String): List<Listened> = readArray(name).map { o -> Listened(info(o), o.optString("at")) }

    private fun readArray(name: String): List<JSONObject> = runCatching {
        val a = JSONArray(prefs.getString(name, "[]"))
        (0 until a.length()).map { a.getJSONObject(it) }
    }.getOrDefault(emptyList())

    private fun info(i: LessonInfo): JSONObject = JSONObject()
        .put("course", i.course).put("folder", i.folder).put("courseTitle", i.courseTitle)
        .put("lessonPath", i.lessonPath).put("lesson", i.lesson).put("title", i.title)
        .put("minutes", i.minutes).put("parts", i.parts).put("labMinutes", i.labMinutes)
        .put("labs", i.labs).put("hash", i.hash)

    private fun info(o: JSONObject) = LessonInfo(
        course = o.getString("course"),
        folder = o.getString("folder"),
        courseTitle = o.optString("courseTitle"),
        lessonPath = o.optString("lessonPath", "/lesson"),
        lesson = o.getString("lesson"),
        title = o.optString("title"),
        minutes = o.optDouble("minutes", 0.0),
        parts = o.optInt("parts", 1),
        labMinutes = o.optDouble("labMinutes", 0.0),
        labs = o.optInt("labs", 0),
        hash = o.optString("hash", "0"),
    )

    private companion object {
        const val MAX_LISTENED = 60
    }
}

/** The listener's choices: voice and playback speed. */
class Settings(context: Context) {
    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    private val _voice = MutableStateFlow(prefs.getInt("voice", 0))
    val voice: StateFlow<Int> = _voice.asStateFlow()

    private val _speed = MutableStateFlow(prefs.getFloat("speed", 1f))
    val speed: StateFlow<Float> = _speed.asStateFlow()

    var welcomed: Boolean
        get() = prefs.getBoolean("welcomed", false)
        set(v) = prefs.edit().putBoolean("welcomed", v).apply()

    fun setVoice(sid: Int) {
        _voice.value = sid
        prefs.edit().putInt("voice", sid).apply()
    }

    fun setSpeed(speed: Float) {
        _speed.value = speed
        prefs.edit().putFloat("speed", speed).apply()
    }
}
