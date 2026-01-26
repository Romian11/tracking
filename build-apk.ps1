# Quick Android APK Build Script for FinTrack (PowerShell)
# Run: .\build-apk.ps1

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "FinTrack - Android APK Build Script" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    Write-Host "Error: package.json not found. Please run this from the project root." -ForegroundColor Red
    exit 1
}

# Step 1: Build web assets
Write-Host "[1/3] Building web assets..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Web build failed" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Web build complete" -ForegroundColor Green

# Step 2: Sync to Android
Write-Host ""
Write-Host "[2/3] Syncing web assets to Android project..." -ForegroundColor Yellow
npx cap sync android
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Sync failed" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Sync complete" -ForegroundColor Green

# Step 3: Build APK
Write-Host ""
Write-Host "[3/3] Building Android APK (Debug)..." -ForegroundColor Yellow
Push-Location android
if ($IsWindows) {
    .\gradlew.bat assembleDebug
} else {
    ./gradlew assembleDebug
}
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: APK build failed" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

Write-Host ""
Write-Host "=====================================" -ForegroundColor Green
Write-Host "✓ Build Complete!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Green
Write-Host ""
Write-Host "APK Location:" -ForegroundColor Cyan
Write-Host "  android\app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor White
Write-Host ""
Write-Host "Install on device:" -ForegroundColor Cyan
Write-Host "  adb install android\app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor White
Write-Host ""
Write-Host "Or open in Android Studio:" -ForegroundColor Cyan
Write-Host "  npm run open:android" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to continue..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
