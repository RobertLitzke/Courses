package io.github.robertlitzke.courses

import android.app.Application
import io.github.robertlitzke.courses.data.Catalog
import io.github.robertlitzke.courses.data.Playlist
import io.github.robertlitzke.courses.data.Settings
import io.github.robertlitzke.courses.playback.Player
import io.github.robertlitzke.courses.tts.Renderer
import io.github.robertlitzke.courses.tts.Voice
import io.github.robertlitzke.courses.tts.VoiceModel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import java.util.concurrent.TimeUnit

/** The app's few long-lived parts, made once. The main-thread scope keeps Media3 calls on its thread. */
class App : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    val http: OkHttpClient by lazy {
        OkHttpClient.Builder().connectTimeout(20, TimeUnit.SECONDS).readTimeout(60, TimeUnit.SECONDS).build()
    }
    val settings by lazy { Settings(this) }
    val catalog by lazy { Catalog(this, http) }
    val playlist by lazy { Playlist(this) }
    val model by lazy { VoiceModel(this, http, scope) }
    val voice by lazy { Voice(model) }
    val renderer by lazy { Renderer(this, scope, catalog, model, voice, playlist, settings) }
    val player by lazy { Player(this, scope, playlist, renderer, settings) }

    /** Addresses for the WebView to open, relative to the site (an episode's lab, say). */
    val open = MutableSharedFlow<String>(extraBufferCapacity = 4)

    override fun onCreate() {
        super.onCreate()
        renderer.start()
        player.start()
        scope.launch { catalog.refresh() }
    }
}
