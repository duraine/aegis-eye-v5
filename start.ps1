# Aegis Eye v5 - USB Portable Launcher (PowerShell)
$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  AEGIS EYE v5 - Infrastructure Audit Engine" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Find Node.js: check PATH first, then portable bundle
$nodeExe = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeExe) {
    $portableNode = Join-Path $scriptDir "node-portable\node.exe"
    if (Test-Path $portableNode) {
        $env:Path = "$(Join-Path $scriptDir 'node-portable');$env:Path"
        Write-Host "[OK] Using bundled portable Node.js" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Node.js not found." -ForegroundColor Red
        Write-Host "Install Node.js from https://nodejs.org OR"
        Write-Host "copy the node-portable\ folder next to this script."
        Read-Host "Press Enter to exit"
        exit 1
    }
} else {
    Write-Host "[OK] Using Node.js from PATH" -ForegroundColor Green
}

# Install deps if missing
if (-not (Test-Path (Join-Path $scriptDir "node_modules\express"))) {
    Write-Host "[*] Installing dependencies..." -ForegroundColor Yellow
    Push-Location $scriptDir
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] npm install failed" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    Pop-Location
    Write-Host "[OK] Dependencies installed" -ForegroundColor Green
}

# Build frontend
Write-Host "[*] Checking frontend build..." -ForegroundColor Yellow
Push-Location $scriptDir
npx vite build --outDir dist 2>$null
if ($LASTEXITCODE -ne 0 -and -not (Test-Path (Join-Path $scriptDir "dist\index.html"))) {
    Write-Host "[ERROR] Build failed" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Pop-Location
Write-Host "[OK] Frontend ready" -ForegroundColor Green

# Launch
Write-Host ""
Write-Host "[*] Starting Aegis Eye v5 on http://localhost:3001" -ForegroundColor Yellow
Write-Host "[*] Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""
Start-Process "http://localhost:3001"
Push-Location $scriptDir
npx tsx server.ts
Pop-Location
