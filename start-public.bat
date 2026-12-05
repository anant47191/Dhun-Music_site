@echo off
title Tunewave - Public Link
cd /d "%~dp0"

echo Checking dependencies...
python -m pip install --quiet --upgrade -r requirements.txt

rem ---- find cloudflared (install once with winget if missing)
set "CF="
where cloudflared >nul 2>nul && set "CF=cloudflared"
if not defined CF if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
if not defined CF if exist "%ProgramFiles%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles%\cloudflared\cloudflared.exe"
if not defined CF (
    echo Installing cloudflared ^(sirf pehli baar^)...
    winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements
    if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
    if exist "%ProgramFiles%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles%\cloudflared\cloudflared.exe"
)
if not defined CF (
    echo cloudflared nahi mila. Is window ko band karke dobara chalao.
    pause
    exit /b 1
)

rem ---- music server in its own window
start "Tunewave Server" cmd /k python server.py --no-browser

echo.
echo  Neeche "https://....trycloudflare.com" wala link aayega.
echo  Wahi link phone / kisi bhi device pe kholo.
echo  Dono windows band mat karna jab tak gaane sun rahe ho.
echo.
"%CF%" tunnel --url http://localhost:5000
pause
