@echo off
REM Quick Android APK Build Script for FinTrack
REM This script builds the APK in one command

echo.
echo =====================================
echo FinTrack - Android APK Build Script
echo =====================================
echo.

REM Check if we're in the right directory
if not exist package.json (
    echo Error: package.json not found. Please run this from the project root.
    exit /b 1
)

REM Step 1: Build web assets
echo [1/3] Building web assets...
call npm run build
if errorlevel 1 (
    echo Error: Web build failed
    exit /b 1
)
echo ✓ Web build complete

REM Step 2: Sync to Android
echo.
echo [2/3] Syncing web assets to Android project...
call npx cap sync android
if errorlevel 1 (
    echo Error: Sync failed
    exit /b 1
)
echo ✓ Sync complete

REM Step 3: Build APK
echo.
echo [3/3] Building Android APK (Debug)...
cd android
call ./gradlew assembleDebug
if errorlevel 1 (
    echo Error: APK build failed
    cd ..
    exit /b 1
)
cd ..

echo.
echo =====================================
echo ✓ Build Complete!
echo =====================================
echo.
echo APK Location:
echo   android\app\build\outputs\apk\debug\app-debug.apk
echo.
echo Install on device:
echo   adb install android\app\build\outputs\apk\debug\app-debug.apk
echo.
echo Or open in Android Studio:
echo   npm run open:android
echo.
pause
