@echo off
title Tunewave Music Server
cd /d "%~dp0"
echo Checking dependencies...
python -m pip install --quiet --upgrade -r requirements.txt
python server.py
pause
