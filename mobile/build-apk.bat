@echo off
title Dhun - Build APK
cd /d "%~dp0"

rem ---- Android Studio ka Java aur SDK
rem Java 24 (Android Studio ka Java 25 abhi Gradle 8.14 ke saath nahi chalta)
set "JAVA_HOME=C:\Program Files\Java\jdk-24"
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not exist "%ANDROID_HOME%\platforms" (
    echo Android SDK nahi mila: %ANDROID_HOME%
    echo Android Studio kholo aur setup wizard pura karo ^(Standard install^).
    pause & exit /b 1
)
if not exist "android\app\google-services.json" (
    echo NOTE: google-services.json nahi mili - app BINA LOGIN ke banega.
    echo       Login chahiye to Firebase se file download karke android\app\ me rakho aur dobara chalao.
    echo.
)
> android\local.properties echo sdk.dir=%ANDROID_HOME:\=/%

echo [1/3] Website files app me copy...
call npm install --silent || (pause & exit /b 1)
call node copy-web.js || (pause & exit /b 1)
call npx cap sync android || (pause & exit /b 1)

echo [2/3] APK build ho raha hai (pehli baar 5-10 min)...
cd android
call gradlew.bat assembleRelease || (cd .. & pause & exit /b 1)
cd ..

echo [3/3] Ho gaya!
copy /y "android\app\build\outputs\apk\release\app-release.apk" "Dhun.apk" >nul
echo.
echo   APK: %~dp0Dhun.apk
echo   Isko phone pe bhejo (WhatsApp/USB/Drive) aur install karo.
echo.
pause
