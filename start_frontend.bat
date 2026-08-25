@echo off
setlocal
REM ===========================================================================
REM MediScan AI - Frontend launcher (Windows)
REM Installs node deps (first run), then starts the React dev server on :3000.
REM Make sure the backend (start_backend.bat) is running first.
REM
REM This window stays open on error so you can read the message.
REM ===========================================================================

cd /d "%~dp0frontend"
if errorlevel 1 goto nofolder
if not exist "package.json" goto nofolder

echo [MediScan] Working folder: %CD%
echo.

REM --- Is Node.js available? -------------------------------------------------
where node >nul 2>nul
if errorlevel 1 goto nonode

where npm >nul 2>nul
if errorlevel 1 goto nonpm

for /f "delims=" %%v in ('node -v') do echo [MediScan] Node.js %%v detected.
for /f "delims=" %%v in ('npm -v') do echo [MediScan] npm %%v detected.
echo.

REM --- Dependencies ---------------------------------------------------------
if not exist "node_modules\react-scripts\" (
  echo [MediScan] Installing frontend dependencies. This runs only once and may take a few minutes...
  call npm install
  if errorlevel 1 goto npmfail
  echo.
)

REM --- Start the dev server -------------------------------------------------
echo [MediScan] Starting frontend on http://localhost:3000
echo [MediScan] Keep this window OPEN. Press Ctrl+C to stop the server.
echo.
call npm start

echo.
echo ===========================================================================
echo [MediScan] The dev server has stopped.
echo   If there is an error message above, copy it - that is the real problem.
echo   A common one is "address already in use" = something already uses port 3000.
echo ===========================================================================
pause
exit /b 0

REM ===========================================================================
:nofolder
echo.
echo [MediScan] ERROR: Could not find the "frontend" folder next to this file.
echo   Expected: %~dp0frontend
echo   Keep start_frontend.bat in the same folder that contains "frontend".
echo.
pause
exit /b 1

:nonode
echo.
echo [MediScan] ERROR: Node.js was not found.
echo   Install the LTS version from https://nodejs.org/
echo   During install, leave "Add to PATH" ticked, then RESTART this window.
echo.
pause
exit /b 1

:nonpm
echo.
echo [MediScan] ERROR: npm was not found, although Node.js is installed.
echo   Reinstall Node.js LTS from https://nodejs.org/ and restart your PC.
echo.
pause
exit /b 1

:npmfail
echo.
echo [MediScan] ERROR: npm install failed. Check the message above.
echo   Usual causes: no internet connection, or a very old Node.js version.
echo   Node.js 18 or newer is recommended.
echo.
pause
exit /b 1
