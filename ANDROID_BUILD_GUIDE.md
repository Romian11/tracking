# Android APK Build Guide for FinTrack
$env:KEYSTORE_PASSWORD = "12345678"; $env:KEY_ALIAS = "fintrack"; $env:KEY_PASSWORD = "12345678"; cd android; .\gradlew.bat assembleRelease

This guide explains how to build and deploy your React app as an Android APK using Capacitor.

## Prerequisites

Before building the APK, ensure you have the following installed:
1. **Java Development Kit (JDK) 17+**
   - Download from: https://www.oracle.com/java/technologies/downloads/
   - Set `JAVA_HOME` environment variable to the JDK installation path

2. **Android SDK**
   - Download Android Studio from: https://developer.android.com/studio
   - Install Android SDK Platform 34 (or latest)
   - Install Android SDK Build-tools (latest)

3. **Environment Variables**
   Add to your Windows environment variables:
   ```
   JAVA_HOME = C:\Program Files\Java\jdk-17.0.x (adjust version)
   ANDROID_HOME = C:\Users\YourUsername\AppData\Local\Android\Sdk
   ```
   Add to PATH: `%JAVA_HOME%\bin;%ANDROID_HOME%\tools;%ANDROID_HOME%\platform-tools`

## Project Structure

After Capacitor setup, your project now has:
```
tracking/
├── android/                    # Android native project
│   ├── app/                   # Main app module
│   │   └── src/main/
│   │       ├── assets/        # Web assets (from dist folder)
│   │       ├── java/          # Java source code
│   │       └── AndroidManifest.xml
│   └── gradle/                # Gradle wrapper
├── dist/                      # Built web assets (created by vite build)
├── capacitor.config.ts        # Capacitor configuration
└── package.json               # NPM scripts
```

## Building Steps

### Step 1: Build the Web App
```bash
npm run build
```
This creates the `dist/` folder with your compiled React app.

### Step 2: Sync Web Assets to Android
```bash
npx cap sync android
```
This copies the web assets to the Android project.

### Step 3: Build APK (Debug)
For testing on devices:
```bash
cd android
./gradlew assembleDebug
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Step 4: Build APK (Release)
For distribution:
```bash
cd android
./gradlew assembleRelease
```
Output: `android/app/build/outputs/apk/release/app-release.apk`

> **Note:** Release builds require signing with a keystore. See "Signing Release APK" below.

### Step 5: Build AAB (Android App Bundle)
For Google Play Store distribution:
```bash
cd android
./gradlew bundleRelease
```
Output: `android/app/build/outputs/bundle/release/app-release.aab`

## Convenience Scripts

We've added npm scripts to simplify the process:

```bash
# Build web + sync + open Android Studio
npm run build:android
npm run open:android

# Build APK (requires signing for release)
npm run build:apk

# Build AAB (requires signing for release)
npm run build:aab
```

## Signing Release APK

To create a signed release APK for distribution:

### 1. Generate Keystore
```bash
keytool -genkey -v -keystore my-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias my-app
```

### 2. Configure Signing in Android Project
Edit `android/app/build.gradle`:

```gradle
android {
    ...
    signingConfigs {
        release {
            storeFile file('path/to/my-release-key.jks')
            storePassword 'your-password'
            keyAlias 'my-app'
            keyPassword 'your-password'
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

### 3. Build Signed APK
```bash
cd android
./gradlew assembleRelease
```

## Installing APK on Device

### Via USB (Debug APK):
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Via Android Studio:
1. Connect device via USB
2. Run `npm run open:android`
3. In Android Studio: Run > Run 'app'

## Testing Before Release

1. **Test on Emulator:**
   - Open Android Studio
   - Create/start emulator
   - Run `npm run open:android`
   - Click Run button

2. **Test on Physical Device:**
   - Enable USB debugging on phone
   - Connect via USB
   - Run the above steps

## App Configuration

Key files to customize:

### AndroidManifest.xml
Location: `android/app/src/main/AndroidManifest.xml`
- App permissions
- Activities and intent filters
- App name and icon

### Capacitor Config
Location: `capacitor.config.ts`
```typescript
{
  appId: 'com.fintrack.app',              // Unique app identifier
  appName: 'FinTrack',                     // Display name
  webDir: 'dist',                         // Web assets directory
  server: {
    androidScheme: 'https'
  }
}
```

### App Icon & Splash Screen
- Icons: `android/app/src/main/res/mipmap-*/`
- Splash: `android/app/src/main/res/drawable/`

## Troubleshooting

### Gradle Sync Failed
```bash
cd android
./gradlew clean
```

### Build Failed - JAVA_HOME not set
Set JAVA_HOME environment variable and restart terminal.

### App crashes on launch
Check Logcat in Android Studio for errors.

### Native modules needed
Install additional plugins:
```bash
npm install @capacitor/[module-name]
npx cap sync android
```

## Common Plugins

```bash
# Camera
npm install @capacitor/camera
npx cap sync android

# Geolocation
npm install @capacitor/geolocation
npx cap sync android

# SMS (not available in Capacitor, use custom plugins)
```

## Next Steps

1. Customize app icon and splash screen
2. Update `capacitor.config.ts` with your app details
3. Add required permissions to AndroidManifest.xml
4. Test thoroughly before release
5. Sign APK for distribution

## Resources

- [Capacitor Android Documentation](https://capacitorjs.com/docs/android)
- [Android Studio Setup Guide](https://developer.android.com/studio/intro)
- [Google Play Console](https://play.google.com/console)

---

**For SMS-based features**: The current SMS parsing is frontend-only. For production, consider:
- Native SMS receiver plugin
- Cloud backend for transaction processing
- Secure API integration
