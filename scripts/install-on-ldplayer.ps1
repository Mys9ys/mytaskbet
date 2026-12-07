# First install of myTaskBet on LDPlayer (run in PowerShell on your PC)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\set-android-env.ps1"

$adb = 'D:\LDPlayer\LDPlayer9\adb.exe'
& $adb connect 127.0.0.1:5555 | Out-Null
& $adb -s 127.0.0.1:5555 reverse tcp:8000 tcp:8000
& $adb -s 127.0.0.1:5555 reverse tcp:8081 tcp:8081

$backend = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
if (-not $backend) {
  Start-Process -WindowStyle Minimized -FilePath 'd:\OSPanel\home\mytaskbet\backend\venv\Scripts\python.exe' -ArgumentList 'd:\OSPanel\home\mytaskbet\backend\main.py'
  Start-Sleep -Seconds 2
}

Set-Location 'd:\OSPanel\home\mytaskbet\myTaskBet'
Start-Process powershell -ArgumentList '-NoExit','-Command','npm start'
Start-Sleep -Seconds 8
npm run android

Write-Host 'Done. Open myTaskBet on LDPlayer.' -ForegroundColor Green
