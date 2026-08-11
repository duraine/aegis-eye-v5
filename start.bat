@echo off
title Aegis Eye v5
setlocal enabledelayedexpansion

echo ============================================
echo   AEGIS EYE v5 - Infrastructure Audit Engine
echo ============================================
echo.

:: Find Node.js: check PATH first, then portable bundle
set NODE_EXE=
for %%e in (node.exe) do set NODE_EXE=%%~$PATH:e
if defined NODE_EXE (
    echo [OK] Using Node.js from PATH
) else if exist "%~dp0node-portable\node.exe" (
    set "PATH=%~dp0node-portable;%PATH%"
    set NODE_EXE=%~dp0node-portable\node.exe
    echo [OK] Using bundled portable Node.js
) else (
    echo [ERROR] Node.js not found.
    echo Install Node.js from https://nodejs.org OR
    echo copy the node-portable\ folder next to this script.
    pause
    exit /b 1
)

:: Install dependencies if missing
if not exist "%~dp0node_modules\express" (
    echo [*] Installing dependencies...
    call "%NODE_EXE%" "%~dp0node-portable\npm.cmd" install --prefix "%~dp0"
    if errorlevel 1 (
        echo [ERROR] npm install failed
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed
)

echo [*] Building frontend...
call npx vite build --outDir dist 2>nul
if errorlevel 1 (
    :: build may have already been done, check for dist
    if not exist "%~dp0dist\index.html" (
        echo [ERROR] Build failed and no dist\ exists
        pause
        exit /b 1
    )
)
echo [OK] Frontend ready

echo.
echo [*] Starting Aegis Eye v5 on http://localhost:3001
echo [*] Press Ctrl+C to stop
echo.
start "" http://localhost:3001
call npx tsx server.ts
pause
