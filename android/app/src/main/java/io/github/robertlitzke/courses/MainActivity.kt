package io.github.robertlitzke.courses

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.lifecycleScope
import io.github.robertlitzke.courses.data.Site
import io.github.robertlitzke.courses.ui.CoursesTheme
import io.github.robertlitzke.courses.ui.Screen
import io.github.robertlitzke.courses.web.Bridge
import kotlinx.coroutines.launch

/** The site in a WebView, with the player bar under it and the playlist sheet over it. */
class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private val sheetOpen = mutableStateOf(false)
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val pickFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        fileCallback?.onReceiveValue(uri?.let { arrayOf(it) })
        fileCallback = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val app = application as App

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val url = request.url.toString()
                    if (url.startsWith(Site.BASE)) return false
                    // Anything off the site (a photo's source, Wikipedia) opens in the browser.
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = callback
                    return runCatching { pickFile.launch(arrayOf("*/*")) }.isSuccess.also { if (!it) fileCallback = null }
                }
            }
        }
        Bridge(app, lifecycleScope) { sheetOpen.value = true }.install(webView)

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(startUrl(intent))
        }

        lifecycleScope.launch {
            app.open.collect { path ->
                sheetOpen.value = false
                webView.loadUrl(Site.BASE + path)
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })

        setContent {
            CoursesTheme {
                Screen(app = app, webView = webView, sheetOpen = sheetOpen)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.data?.let { webView.loadUrl(startUrl(intent)) }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    /** A link to the site opened from elsewhere, or the catalog. */
    private fun startUrl(intent: Intent?): String =
        intent?.data?.toString()?.takeIf { it.startsWith(Site.BASE) } ?: Site.BASE
}
