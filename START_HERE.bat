@echo off
echo ========================================================
echo   Tarkakosha (Ultimate Freedom CMS) - Starting Server...
echo ========================================================
powershell.exe -ExecutionPolicy Bypass -NoProfile -WindowStyle Normal -File "%~dp0Data\server.ps1"
