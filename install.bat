@echo off
rem Recomp installer for Windows.
rem Checks Python (installs it with winget if missing), creates your account,
rem adds a desktop shortcut, can start Recomp when you log in, then opens the app.
setlocal EnableExtensions
title Recomp installer
cd /d "%~dp0"
echo.
echo  Recomp installer
echo  ================
echo.

rem ---------------------------------------------------------------- 1. Python 3.9+
call :find_python
if defined PY goto have_python
echo Recomp needs Python 3.9 or newer, and it was not found.
where winget >nul 2>nul
if errorlevel 1 goto no_winget
choice /c YN /m "Install Python 3.12 now with winget"
if errorlevel 2 goto no_python
winget install -e --id Python.Python.3.12 --scope user --accept-package-agreements --accept-source-agreements
if errorlevel 1 goto no_python
call :find_python
if defined PY goto have_python
echo.
echo Python was installed. Close this window and double-click install.bat again.
goto fail
:no_winget
echo Download it from https://www.python.org/downloads/
echo Tick "Add python.exe to PATH" in its installer, then run install.bat again.
goto fail
:no_python
echo Install Python from https://www.python.org/downloads/ and run install.bat again.
goto fail

:have_python
"%PY%" --version
where openssl >nul 2>nul
if errorlevel 1 goto no_openssl
echo OpenSSL found: HTTPS on your home network is on.
goto python_done
:no_openssl
echo OpenSSL not found: that is fine, it is only needed for HTTPS on your home network.
:python_done
echo.

rem ---------------------------------------------------------------- 2. Your account
if not exist "data\users" mkdir "data\users"
dir /b "data\users" 2>nul | findstr "." >nul
if errorlevel 1 goto new_account
echo Existing accounts found in data\users, keeping them.
goto account_done
:new_account
set "NAME="
set /p "NAME=Your name (for your account): "
if not defined NAME set "NAME=Me"
"%PY%" server.py --create-account "%NAME%" --admin >nul
if errorlevel 1 goto fail
echo Created your account. Your personal links are in data\links.txt - keep them private.
:account_done
echo.

rem ---------------------------------------------------------------- 3. Shortcuts
set "HERE=%~dp0"
if "%HERE:~-1%"=="\" set "HERE=%HERE:~0,-1%"
"%PY%" -c "import sys, os; print(os.path.join(os.path.dirname(sys.executable), 'pythonw.exe'))" > "%TEMP%\recomp_pythonw.txt"
set /p PYW=<"%TEMP%\recomp_pythonw.txt"
del "%TEMP%\recomp_pythonw.txt" 2>nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Recomp.lnk'); $s.TargetPath = $env:HERE + '\run.bat'; $s.WorkingDirectory = $env:HERE; $s.IconLocation = $env:SystemRoot + '\System32\shell32.dll,43'; $s.Description = 'Recomp body recomposition app'; $s.Save()" >nul 2>nul
if errorlevel 1 goto no_desktop
echo Added a "Recomp" shortcut to your desktop.
goto desktop_done
:no_desktop
echo Could not add a desktop shortcut; use run.bat instead.
:desktop_done

choice /c YN /m "Start Recomp automatically in the background when you log in"
if errorlevel 2 goto start_now
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup') + '\Recomp.lnk'); $s.TargetPath = $env:PYW; $s.Arguments = 'server.py'; $s.WorkingDirectory = $env:HERE; $s.WindowStyle = 7; $s.Save()" >nul 2>nul
if errorlevel 1 goto no_autostart
echo Recomp will start when you log in. To undo: Win+R, type shell:startup, delete "Recomp".
goto start_now
:no_autostart
echo Could not set up auto-start.

rem ---------------------------------------------------------------- 4. Start it
:start_now
echo.
echo Done. Starting Recomp; it opens in your browser.
echo If Windows Firewall asks, allow Python on Private networks so your phone can connect over home Wi-Fi.
echo Keep this window open while you use the app. Next time, use the Recomp shortcut or run.bat.
echo.
"%PY%" server.py --open
if errorlevel 1 pause
exit /b 0

:fail
echo.
pause
exit /b 1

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
