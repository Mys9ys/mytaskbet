# myTaskBet environment check (Windows + LDPlayer)
$ErrorActionPreference = 'Continue'
Write-Host ""
Write-Host "=== myTaskBet env check ===" -ForegroundColor Cyan
Write-Host ""

$adbCandidates = @(
  "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe",
  "D:\LDPlayer\LDPlayer9\adb.exe",
  "C:\LDPlayer\LDPlayer9\adb.exe"
)
$adb = $adbCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if ($adb) {
  Write-Host "ADB: $adb" -ForegroundColor Green
  & $adb devices
} else {
  Write-Host "ADB not found." -ForegroundColor Red
}

$sdk = $env:ANDROID_HOME
if (-not $sdk -and (Test-Path "$env:LOCALAPPDATA\Android\Sdk")) {
  $sdk = "$env:LOCALAPPDATA\Android\Sdk"
}
if ($sdk -and (Test-Path $sdk)) {
  Write-Host "Android SDK: $sdk" -ForegroundColor Green
} else {
  Write-Host "Android SDK missing - npm run android will fail until Android Studio SDK is installed." -ForegroundColor Red
}

$java = Get-Command java -ErrorAction SilentlyContinue
if ($java) {
  Write-Host "Java: $($java.Source)" -ForegroundColor Green
} else {
  Write-Host "Java/JDK not in PATH (install Android Studio)." -ForegroundColor Red
}

Write-Host ""
Write-Host "Backend http://127.0.0.1:8000/health :" -ForegroundColor Cyan
try {
  $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/health' -UseBasicParsing -TimeoutSec 3
  Write-Host "  OK $($r.Content)" -ForegroundColor Green
} catch {
  Write-Host "  not running" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "LDPlayer: start emulator, enable ADB, then: adb connect 127.0.0.1:5555 ; adb reverse tcp:8000 tcp:8000"
Write-Host "Docs: docs/START-SIMPLE.md"
Write-Host ""
