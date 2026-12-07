# Source before npm run android (Windows):
#   . d:\OSPanel\home\mytaskbet\scripts\set-android-env.ps1
# Gradle 8.x needs JDK 17 (Studio D:\AS\jbr is JDK 25 — too new for RN 0.73 build)
$env:JAVA_HOME = 'd:\OSPanel\home\mytaskbet\tools\jdk17'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:GRADLE_USER_HOME = 'd:\OSPanel\home\mytaskbet\.gradle-user-home'
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"
Write-Host "JAVA_HOME=$env:JAVA_HOME"
Write-Host "ANDROID_HOME=$env:ANDROID_HOME"
