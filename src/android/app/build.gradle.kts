plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val webRoot = rootDir.resolveSibling("UniverseSimulator.Core")

val buildWeb by tasks.registering(Exec::class) {
    description = "Builds the web version that the app shows"
    workingDir = webRoot
    val npm = if (System.getProperty("os.name").startsWith("Windows")) "npm.cmd" else "npm"
    commandLine(npm, "run", "build")
    inputs.files("$webRoot/index.html", "$webRoot/package-lock.json", "$webRoot/tsconfig.json", "$webRoot/vite.config.ts")
    inputs.dir("$webRoot/src")
    inputs.dir("$webRoot/public")
    outputs.dir("$webRoot/dist")
}

android {
    namespace = "at.iam.universesimulator"
    compileSdk = 35

    defaultConfig {
        applicationId = "at.iam.universesimulator"
        minSdk = 29
        targetSdk = 35
        versionCode = 3
        versionName = "1.2"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Personal use only: the debug key keeps release builds installable without a keystore.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }

    sourceSets["main"].assets.srcDir("$webRoot/dist")
}

tasks.named("preBuild") {
    dependsOn(buildWeb)
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
