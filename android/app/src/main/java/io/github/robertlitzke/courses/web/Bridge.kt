package io.github.robertlitzke.courses.web

import android.annotation.SuppressLint
import android.webkit.WebView
import android.widget.Toast
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import io.github.robertlitzke.courses.App
import io.github.robertlitzke.courses.data.At
import io.github.robertlitzke.courses.data.Site
import io.github.robertlitzke.courses.tts.VoiceState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

/**
 * The page side of the app: one object, `coursesNative`, injected into pages of the site's origin
 * only, through which pages and app swap JSON strings (Didactics' native.ts is the other end).
 *
 * Pages ask: hello, listen, enqueue, enqueueMany, openPlayer.
 * The app tells: status (voice ready, what is playing, how much is queued) and listened (episodes
 * heard, which the page writes into the site's listening record).
 */
class Bridge(private val app: App, private val scope: CoroutineScope, private val openPlayer: () -> Unit) {

    /** The page that said hello last; the WebView shows one page at a time. */
    private var page: JavaScriptReplyProxy? = null

    @SuppressLint("RequiresFeature")
    fun install(webView: WebView): Boolean {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return false
        WebViewCompat.addWebMessageListener(webView, "coursesNative", setOf(Site.ORIGIN)) { _, message, _, isMainFrame, reply ->
            // The origin rule above already keeps every other site out.
            if (isMainFrame) receive(message, reply)
        }
        scope.launch {
            combine(app.model.state, app.player.ui, app.playlist.entries) { model, ui, entries ->
                Triple(model is VoiceState.Ready, ui.key, entries.size to entries.sumOf { it.info.minutes })
            }.distinctUntilChanged().collect { sendStatus() }
        }
        scope.launch {
            app.playlist.outbox.collect { if (it.isNotEmpty()) sendListened() }
        }
        return true
    }

    private fun receive(message: WebMessageCompat, reply: JavaScriptReplyProxy) {
        val m = runCatching { JSONObject(message.data ?: return) }.getOrNull() ?: return
        when (m.optString("type")) {
            "hello" -> {
                page = reply
                sendStatus()
                sendListened()
            }
            "listen" -> withLesson(m) { info ->
                app.playlist.add(info, At.NOW)
                app.player.play("${info.course}/${info.lesson}")
                if (!app.model.isReady()) openPlayer()
            }
            "enqueue" -> withLesson(m) { info ->
                val next = m.optString("at") == "next"
                app.playlist.add(info, if (next) At.NEXT else At.END)
                toast(if (next) "Playing next: ${info.title}" else "Added to the playlist: ${info.title}")
            }
            "enqueueMany" -> {
                val course = m.optString("course")
                val lessons = m.optJSONArray("lessons") ?: JSONArray()
                scope.launch {
                    var added = 0
                    for (i in 0 until lessons.length()) {
                        val info = app.catalog.find(course, lessons.optString(i)) ?: continue
                        if (!app.playlist.contains("${info.course}/${info.lesson}")) added++
                        app.playlist.add(info, At.END)
                    }
                    toast(if (added == 1) "Added 1 lesson to the playlist" else "Added $added lessons to the playlist")
                }
            }
            "openPlayer" -> openPlayer()
        }
    }

    private fun withLesson(m: JSONObject, then: (io.github.robertlitzke.courses.data.LessonInfo) -> Unit) {
        val course = m.optString("course")
        val lesson = m.optString("lesson")
        scope.launch {
            val info = app.catalog.find(course, lesson)
            if (info == null) toast("This lesson has no episode yet") else then(info)
        }
    }

    private fun sendStatus() {
        val p = page ?: return
        val ui = app.player.ui.value
        val entries = app.playlist.entries.value
        val playing = ui.key?.let { key ->
            JSONObject().put("course", key.substringBefore('/')).put("lesson", key.substringAfter('/'))
        }
        val status = JSONObject()
            .put("type", "status")
            .put("ready", app.model.isReady())
            .put("playing", playing ?: JSONObject.NULL)
            .put("queued", entries.size)
            .put("minutes", Math.round(entries.sumOf { it.info.minutes }))
        runCatching { p.postMessage(status.toString()) }
    }

    /** Hands over listened episodes the site has not heard of yet. */
    private fun sendListened() {
        val p = page ?: return
        val out = app.playlist.outbox.value
        if (out.isEmpty()) return
        val msg = JSONObject().put("type", "listened").put("heard", JSONArray(out.map { it.heard() }))
        if (runCatching { p.postMessage(msg.toString()) }.isSuccess) app.playlist.delivered(out.map { it.key }.toSet())
    }

    private fun toast(text: String) = Toast.makeText(app, text, Toast.LENGTH_SHORT).show()
}
