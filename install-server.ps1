# Aegis Eye v5 — Server Deployment Script
# Run this on the target Windows server to install Aegis Eye as a background service
# Usage: powershell -ExecutionPolicy Bypass -File install-server.ps1

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "╔══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   AEGIS EYE v5 — Server Installation         ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── Step 1: Check/install Node.js ──
$nodeExe = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeExe) {
    $portableNode = Join-Path $scriptDir "node-portable\node.exe"
    if (Test-Path $portableNode) {
        Write-Host "[1/5] Using bundled portable Node.js" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Node.js not found. Install from https://nodejs.org" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[1/5] Node.js found: $($nodeExe.Source)" -ForegroundColor Green
}

# ── Step 2: Install dependencies ──
Write-Host "[2/5] Installing dependencies..." -ForegroundColor Yellow
Push-Location $scriptDir
npm install --omit=dev 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[WARN] npm install had warnings, continuing..." -ForegroundColor Yellow
}
Pop-Location
Write-Host "[2/5] Dependencies ready" -ForegroundColor Green

# ── Step 3: Build frontend ──
Write-Host "[3/5] Building frontend..." -ForegroundColor Yellow
Push-Location $scriptDir
npx vite build 2>$null
if ($LASTEXITCODE -ne 0 -and -not (Test-Path (Join-Path $scriptDir "dist\index.html"))) {
    Write-Host "[ERROR] Frontend build failed. Check TypeScript errors." -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host "[3/5] Frontend ready" -ForegroundColor Green

# ── Step 4: Firewall rule ──
Write-Host "[4/5] Configuring firewall..." -ForegroundColor Yellow
$existingRule = Get-NetFirewallRule -DisplayName "Aegis Eye v5" -ErrorAction SilentlyContinue
if (-not $existingRule) {
    New-NetFirewallRule -DisplayName "Aegis Eye v5" `
        -Direction Inbound `
        -Protocol TCP `
        -LocalPort 3001 `
        -Action Allow `
        -Profile Any 2>$null
    Write-Host "[4/5] Firewall rule created for port 3001" -ForegroundColor Green
} else {
    Write-Host "[4/5] Firewall rule already exists" -ForegroundColor Green
}

# ── Step 5: Windows Scheduled Task (auto-start on boot) ──
Write-Host "[5/5] Setting up auto-start on boot..." -ForegroundColor Yellow
$taskName = "AegisEye-v5"
$existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($existingTask) {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
    Write-Host "  Removed existing task" -ForegroundColor Gray
}

$nodePath = if (Test-Path (Join-Path $scriptDir "node-portable\node.exe")) {
    Join-Path $scriptDir "node-portable\npx.cmd"
} else {
    (Get-Command npx.cmd).Source
}

$action = New-ScheduledTaskAction `
    -WorkingDirectory $scriptDir `
    -Execute "cmd.exe" `
    -Argument "/c `"`"$nodePath`" tsx server.ts`""

$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -ExecutionTimeLimit (New-TimeSpan -Days 0)

Register-ScheduledTask -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description "Aegis Eye v5 — Infrastructure Audit & Security Intelligence Engine" `
    -Force 2>$null

Write-Host "[5/5] Scheduled task '$taskName' created — starts on boot" -ForegroundColor Green

# ── Start the service now ──
Write-Host ""
Write-Host "Starting Aegis Eye v5 now..." -ForegroundColor Yellow
Start-ScheduledTask -TaskName $taskName
Start-Sleep -Seconds 3

# ── Verify ──
$svc = Get-ScheduledTask -TaskName $taskName
Write-Host ""
Write-Host "╔══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║   AEGIS EYE v5 — Installation Complete!      ║" -ForegroundColor Green
Write-Host "╚══════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "  Task Status : $($svc.State)"
Write-Host "  Web UI      : http://localhost:3001"
Write-Host ""

$networkIPs = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.PrefixOrigin -ne 'WellKnown'
}).IPAddress

if ($networkIPs) {
    Write-Host "  Network URLs:" -ForegroundColor Cyan
    foreach ($ip in $networkIPs) {
        Write-Host "    http://${ip}:3001" -ForegroundColor Cyan
    }
}

Write-Host ""
Write-Host "  To uninstall:" -ForegroundColor Gray
Write-Host "    Unregister-ScheduledTask -TaskName 'AegisEye-v5' -Confirm:`$false" -ForegroundColor Gray
Write-Host "    Remove-NetFirewallRule -DisplayName 'Aegis Eye v5'" -ForegroundColor Gray
Write-Host ""
