@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
rem keeps the window open so that an error can be read
if errorlevel 1 pause
