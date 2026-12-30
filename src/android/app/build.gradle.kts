plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "at.iam.universesimulator"
    compileSdk = 35

    defaultConfig {
        applicationId = "at.iam.universesimulator"
        minSdk = 29
        targetSdk = 35
        versionCode = 6
        versionName = "1.5"
        // a debug build can show a local server instead: -PsiteUrl=http://10.0.2.2:5110/universesimulator/
        val siteUrl = providers.gradleProperty("siteUrl").getOrElse("https://example.org/universesimulator/")
        buildConfigField("String", "SITE_URL", "\"$siteUrl\"")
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
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
}
