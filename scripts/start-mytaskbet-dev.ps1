# myTaskBet dev stack (LDPlayer) — dedicated Metro port to avoid other RN projects on 8081
$ErrorActionPreference = 'Stop'
$MetroPort = 8088
$ApiPort = 8000

. "$PSScriptRoot\set-android-env.ps1"

$adb = 'D:\LDPlayer\LDPlayer9\adb.exe'
& $adb connect 127.0.0.1:5555 | Out-Null
& $adb -s 127.0.0.1:5555 reverse "tcp:$ApiPort" "tcp:$ApiPort" | Out-Null
& $adb -s 127.0.0.1:5555 reverse "tcp:$MetroPort" "tcp:$MetroPort" | Out-Null

if (-not (Get-NetTCPConnection -LocalPort $ApiPort -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process -WindowStyle Minimized -FilePath 'd:\OSPanel\home\mytaskbet\backend\venv\Scripts\python.exe' `
    -ArgumentList 'd:\OSPanel\home\mytaskbet\backend\main.py'
  Start-Sleep -Seconds 2
}

$metroListen = Get-NetTCPConnection -LocalPort $MetroPort -State Listen -ErrorAction SilentlyContinue
if (-not $metroListen) {
  Start-Process -WindowStyle Minimized powershell -ArgumentList @(
    '-NoExit', '-Command',
    "cd d:\OSPanel\home\mytaskbet\myTaskBet; npx react-native start --port $MetroPort"
  )
  Write-Host "Metro starting on port $MetroPort (separate window)..."
  Start-Sleep -Seconds 10
} else {
  Write-Host "Metro already on port $MetroPort"
}

Write-Host "API:  http://127.0.0.1:$ApiPort/health"
Write-Host "Metro: http://127.0.0.1:$MetroPort/status"
Write-Host ""
Write-Host "If red screen after switching port, reinstall debug once:"
Write-Host "  cd myTaskBet; npm run android -- --port $MetroPort"
