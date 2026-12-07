# myTaskBet Metro — dedicated host port 8088, reverse to emulator as 8081
# so other projects can keep using 8081 without stealing our bundle.
$ErrorActionPreference = 'Continue'
$HostPort = 8088
$DevicePort = 8081
$sdkAdb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
$adb = if (Test-Path $sdkAdb) { $sdkAdb } else { 'D:\LDPlayer\LDPlayer9\adb.exe' }
$appDir = 'd:\OSPanel\home\mytaskbet\myTaskBet'

# free our host port if something else holds it
$owners = Get-NetTCPConnection -LocalPort $HostPort -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique
foreach ($id in $owners) {
  $p = Get-Process -Id $id -ErrorAction SilentlyContinue
  if ($p -and $p.ProcessName -match 'node|java') {
    Write-Host "Stopping PID $id ($($p.ProcessName)) on port $HostPort"
    Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
  }
}

& $adb connect 127.0.0.1:5555 | Out-Null
& $adb -s 127.0.0.1:5555 reverse --remove-all 2>$null
& $adb -s 127.0.0.1:5555 reverse "tcp:$DevicePort" "tcp:$HostPort"
& $adb -s 127.0.0.1:5555 reverse tcp:8000 tcp:8000
Write-Host "adb reverse device:$DevicePort -> host:$HostPort (and 8000)"
Write-Host "Starting Metro in $appDir on port $HostPort ..."
Set-Location $appDir
npm start -- --port $HostPort
