# Courses for Android

The courses site in a WebView, with each lesson's episode spoken on the phone by
an offline voice, a playlist that plays in the background, and the lab (the
lesson's figures and check) left for later on the site's Lab page.

The site does not change for a plain browser. Pages learn they are inside the
app only from the `coursesNative` object this app injects (Didactics'
`native.ts`); without it the Listen buttons, Listened marks and lab links are
never drawn.

## How it fits together

- **Scripts.** The site build writes `audio/index.json` and
  `<course>/audio/<lesson>.json` (Didactics' `episode.ts`, run by
  `tools/audio-script.mjs`). The app reads both from the live site and keeps a
  copy.
- **Voice.** Supertonic 3 through sherpa-onnx, as in
  [Copiosa](https://github.com/RobertLitzke/Copiosa): a one-time download of
  about 100 MB, chosen by the listener. `tts/Voice.kt` speaks a part of an
  episode into an AAC `.m4a`, sentence by sentence, with a rising chime before
  an Interesting footnote and a falling one after it.
- **Playlist.** `data/Playlist.kt`; the first entry is the one playing.
  `tts/Renderer.kt` speaks the playlist ahead of the listener, one part at a
  time. `playback/Player.kt` queues the ready parts in a Media3 session
  (`PlaybackService`), so playback goes on with the screen off.
- **Listened.** When an episode's last part ends, it moves to the Listened list
  with an Open lab button, and the app hands it to the page (`listened`
  message), which keeps it in the site's `didactics.listening` record.
- **Bridge.** `web/Bridge.kt`: pages send hello, listen, enqueue, enqueueMany
  and openPlayer; the app sends status and listened. Only pages from
  `https://robertlitzke.github.io` get the object.

## Building

GitHub Actions builds it (`.github/workflows/android.yml`) on every push that
touches `android/`; a build of `main` replaces `courses.apk` on the
`android-latest` release:

https://github.com/RobertLitzke/Courses/releases/download/android-latest/courses.apk

Locally: Android Studio, or `./gradlew assembleRelease` with the Android SDK
installed. The build downloads the sherpa-onnx AAR into `app/libs`.

Every build is signed with `app/courses.keystore`, kept in the repository so a
new APK installs over the old one without losing the app's saved progress. That
suits a family app passed round by link; a Play Store build would need a
private key.
