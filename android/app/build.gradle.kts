import java.net.URI

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

// The sherpa-onnx Android AAR (~57 MB, with onnxruntime inside) is not on a Maven repository, so the
// build downloads it into app/libs (ignored by git), as Copiosa does.
val sherpaOnnxVersion = "1.13.3"
val downloadSherpaOnnxAar by tasks.registering {
    val aar = layout.projectDirectory.file("libs/sherpa-onnx-$sherpaOnnxVersion.aar").asFile
    outputs.file(aar)
    doLast {
        if (aar.exists() && aar.length() > 0) return@doLast
        aar.parentFile.mkdirs()
        val url = "https://github.com/k2-fsa/sherpa-onnx/releases/download/" +
            "v$sherpaOnnxVersion/sherpa-onnx-$sherpaOnnxVersion.aar"
        logger.lifecycle("Downloading sherpa-onnx AAR: $url")
        URI(url).toURL().openStream().use { input ->
            aar.outputStream().use { output -> input.copyTo(output) }
        }
    }
}
tasks.named("preBuild") { dependsOn(downloadSherpaOnnxAar) }

android {
    namespace = "io.github.robertlitzke.courses"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.robertlitzke.courses"
        minSdk = 26
        targetSdk = 36
        // CI passes its run number, so each build installs over the last.
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
        // Phones only: the voice's native libraries for other ABIs would add tens of MB.
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
    }

    // One key for every build, kept in the repository, so a new APK installs over the old one and
    // the WebView's saved progress survives. Fine for a family app passed round by link; a Play
    // Store build would need a private key instead.
    signingConfigs {
        create("courses") {
            storeFile = file("courses.keystore")
            storePassword = "courses-app"
            keyAlias = "courses"
            keyPassword = "courses-app"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("courses")
        }
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("courses")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(files("libs/sherpa-onnx-$sherpaOnnxVersion.aar"))

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.webkit)
    implementation(libs.okhttp)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.androidx.media3.exoplayer)
    implementation(libs.androidx.media3.session)
    implementation(libs.commons.compress)

    testImplementation(libs.junit)
}
