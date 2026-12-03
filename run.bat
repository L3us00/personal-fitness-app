@echo off
rem Start Recomp and open it in the browser. Close this window (or press Ctrl+C) to stop it.
setlocal EnableExtensions
title Recomp
cd /d "%~dp0"
call :find_python
if defined PY goto run
echo Python 3.9+ was not found. Double-click install.bat first.
pause
exit /b 1
:run
"%PY%" server.py --open %*
if errorlevel 1 pause
exit /b 0

rem ---------------------------------------------------------------- helpers
:find_python
rem Sets PY to the full path of a Python 3.9+ python.exe (skips the Microsoft Store stub).
set "PY="
call :try_python py
if not defined PY call :try_python python
for %%f in ("%LOCALAPPDATA%\Programs\Python\Python313\python.exe" "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" "%ProgramFiles%\Python313\python.exe" "%ProgramFiles%\Python312\python.exe") do if not defined PY if exist %%f call :try_python %%f
exit /b 0

:try_python
set "CAND=%~1"
set "OUT=%TEMP%\recomp_python.txt"
if exist "%OUT%" del "%OUT%"
if /i "%CAND%"=="py" goto try_launcher
"%CAND%" -c "import sys; assert sys.version_info >= (3, 9); print(sys.executable)" > "%OUT%" 2>nul
goto try_read
:try_launcher
py -3 -c "import sys; assert sys.version_info >= (3, 9); print(sys.executable)" > "%OUT%" 2>nul
:try_read
if errorlevel 1 exit /b 0
set /p PY=<"%OUT%"
del "%OUT%" 2>nul
exit /b 0
