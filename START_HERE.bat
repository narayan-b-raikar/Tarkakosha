@echo off
rem Tarkakosha: open the site on this computer with direct saving.
rem Needs Python 3 (https://www.python.org/downloads/). Nothing else to install.
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 tools\serve.py %*
  goto end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python tools\serve.py %*
  goto end
)
echo Python 3 was not found on this computer.
echo Python 3 ee computeralli sikkilla.
echo Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH".
:end
pause
