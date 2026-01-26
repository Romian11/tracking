# ✅ Capacitor Android Setup - Verification Checklist

Use this checklist to verify everything is ready to build your APK.

## Pre-Build Checklist

### Step 1: Prerequisites Installed
- [ ] **Java JDK 17+** installed
  - Download: https://www.oracle.com/java/technologies/downloads/
  - Verify: Run `java -version` in terminal

- [ ] **Android SDK** installed via Android Studio
  - Download: https://developer.android.com/studio
  - Verify: SDK Platform 34+ installed
  - Verify: Build-tools installed

- [ ] **Environment Variables Set**
  - [ ] `JAVA_HOME` points to JDK installation
  - [ ] `ANDROID_HOME` points to SDK location
  - [ ] Both added to system PATH
  - Verify: Close and reopen terminal, run `java -version`

### Step 2: Project Setup Verified
- [ ] No syntax errors in React code
  - Verify: `npm run build` completes successfully
  
- [ ] Capacitor configured
  - File exists: `capacitor.config.ts`
  - Check: `appId` is unique (com.fintrack.app)
  - Check: `webDir` points to `dist`

- [ ] Android project created
  - Folder exists: `android/`
  - Verify: `android/app/build.gradle` exists
  - Verify: `android/gradlew.bat` exists

- [ ] Web assets built
  - Folder exists: `dist/`
  - Verify: `dist/index.html` exists
  - Verify: `dist/assets/` folder populated

- [ ] Assets synced to Android
  - Run: `npx cap sync android`
  - Folder check: `android/app/src/main/assets/public/` has files

## Build Checklist

### Option A: Using Build Script
- [ ] Run: `.\build-apk.bat` (Windows)
  - OR: `.\build-apk.ps1` (PowerShell)
  
- [ ] Wait for completion
  - Step 1: Web build ✓
  - Step 2: Capacitor sync ✓
  - Step 3: Gradle build ✓

- [ ] Check output
  - APK location: `android/app/build/outputs/apk/debug/app-debug.apk`
  - File size should be 50-100MB+

### Option B: Manual Build
- [ ] Build web assets
  ```bash
  npm run build
  ```
  - Status: ✓ built in 12.57s

- [ ] Sync to Android
  ```bash
  npx cap sync android
  ```
  - Status: ✓ Sync finished

- [ ] Build APK
  ```bash
  cd android
  ./gradlew assembleDebug
  ```
  - Status: ✓ BUILD SUCCESSFUL

## Post-Build Checklist

- [ ] APK file created
  - Path: `android/app/build/outputs/apk/debug/app-debug.apk`
  - Size: > 50 MB

- [ ] Ready for testing
  - [ ] On Android Emulator
  - [ ] On physical Android device

- [ ] Next step decisions
  - [ ] Test app first
  - [ ] Then customize (icons, name, etc.)
  - [ ] Then prepare for release

## Testing Checklist

### On Emulator
- [ ] Android Studio installed
- [ ] Emulator created (Android 10+)
- [ ] Run: `npm run open:android`
- [ ] Click "Run 'app'" button
- [ ] Wait for app to load (2-3 minutes first time)
- [ ] Test: Navigation works
- [ ] Test: Add transaction works
- [ ] Test: Dark mode toggle works

### On Physical Device
- [ ] USB Debugging enabled on phone
- [ ] Phone connected via USB
- [ ] Run: `adb install android/app/build/outputs/apk/debug/app-debug.apk`
- [ ] App appears on home screen
- [ ] App launches and works correctly

## Customization Checklist (Optional)

Before releasing, customize:

- [ ] App name
  - Edit: `capacitor.config.ts` → `appName`
  - Edit: `android/app/src/main/res/values/strings.xml`

- [ ] App icon (192x192 and 512x512)
  - Replace: `android/app/src/main/res/mipmap-*/ic_launcher.png`

- [ ] App ID (package name)
  - Change: `capacitor.config.ts` → `appId`
  - Must be unique (reverse domain format)

- [ ] App permissions
  - Edit: `android/app/src/main/AndroidManifest.xml`
  - Add: `<uses-permission android:name="..." />`

## Troubleshooting Checklist

If build fails:

- [ ] Clear Gradle cache
  ```bash
  cd android && ./gradlew clean
  ```

- [ ] Verify Java version
  ```bash
  java -version
  ```
  Should be 17 or higher

- [ ] Rebuild web assets
  ```bash
  rm -r dist
  npm run build
  ```

- [ ] Resync to Android
  ```bash
  npx cap sync android
  ```

- [ ] Check error messages in terminal
  - Scroll up for full error context
  - Search error message online

- [ ] For persistent issues
  - See: `ANDROID_BUILD_GUIDE.md` Troubleshooting section

## Release Preparation Checklist

For production release:

- [ ] Create signing keystore
  ```bash
  keytool -genkey -v -keystore my-release-key.jks -keyalg RSA -keysize 2048 -validity 10000
  ```

- [ ] Configure signing in build.gradle
  - Edit: `android/app/build.gradle`
  - Add signing config section

- [ ] Build release APK
  ```bash
  cd android && ./gradlew assembleRelease
  ```

- [ ] Test release APK on device
  ```bash
  adb install -r android/app/build/outputs/apk/release/app-release.apk
  ```

- [ ] Create Google Play account
  - Link: https://play.google.com/console

- [ ] Upload to Play Store
  - Or distribute via other channels

---

## 📝 Notes

**Build Times:**
- First build: 2-5 minutes (Gradle downloads dependencies)
- Subsequent builds: 30-60 seconds

**File Sizes:**
- Debug APK: ~70-100 MB
- Release APK (unsigned): ~60-90 MB
- Release APK (signed & optimized): ~40-70 MB

**Storage Needed:**
- Android SDK: 5-8 GB
- Project build files: 2-3 GB

---

## ✅ All Set!

Once you've completed this checklist, your app is ready to be tested and distributed as an Android APK.

**Questions?** Check the detailed guides:
- `README_ANDROID_SETUP.md` - Quick reference
- `ANDROID_BUILD_GUIDE.md` - Comprehensive guide
- `CAPACITOR_SETUP_SUMMARY.md` - Full setup details
