# Сборка сайта у нас на ПК → deploy/beget/www (коммитим в git).
# На Beget npm НЕ нужен: git pull + cp -a deploy/beget/www/. public_html/

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location "$root\web"
npm run build
$www = "$root\deploy\beget\www"
if (Test-Path $www) { Remove-Item -Recurse -Force $www }
New-Item -ItemType Directory -Force -Path $www | Out-Null
Copy-Item -Recurse -Force "$root\web\dist\*" $www
Write-Host "OK: $www — закоммить и на боевом: git pull && cp -a deploy/beget/www/. ."
