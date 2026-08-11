# ============================================================
# Aegis Eye v5 — GitHub Deploy Script
# ------------------------------------------------------------
# Pulls the latest from GitHub and installs on any Windows Server.
# Run as Administrator on the target server:
#   powershell -ExecutionPolicy Bypass -File deploy.ps1
#
# Or with a specific branch/tag:
#   powershell -ExecutionPolicy Bypass -File deploy.ps1 -Branch main
# ============================================================

param(
    [string]$RepoUrl = "https://github.com/YOUR_USER/aegis-eye-v5.git",
    [string]$Branch = "main",
    [string]$InstallPath = "C:\AegisEye",
    [int]$Port = 3001,
    [switch]$SkipBuild,
    [switch]$NoFirewall,
    [switch]$NoService
)

$ErrorActionPreference = "Stop"
$startTime = Get-Date

Write-Host @"
╔══════════════════════════════════════════════╗
║   AEGIS EYE v5 — Server Deployment Script    ║
╚══════════════════════════════════════════════╝
"@ -ForegroundColor Cyan
Write-Host "  Install Path : $InstallPath"
Write-Host "  Port         : $Port"
Write-Host "  Repo         : $RepoUrl"
Write-Host "  Branch       : $Branch"
Write-Host ""

# ── Step 0: Prerequisites check ──
Write-Host "[0/6] Checking prerequisites..." -ForegroundColor Yellow

# Git check
$gitExe = Get-Command git.exe -ErrorAction SilentlyContinue
if (-not $gitExe) {
    Write-Host "[ERROR] Git is not installed. Install from https://git-scm.com/download/win" -ForegroundColor Red
    exit 1
}
Write-Host "  Git: $($gitExe.Source)" -ForegroundColor Gray

# Node.js check
$nodeExe = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeExe) {
    Write-Host "[INFO] Node.js not found on PATH — will use portable Node from repo if available" -ForegroundColor Yellow
}
Write-Host "[OK] Prerequisites met" -ForegroundColor Green

# ── Step 1: Clone/Update repo ──
Write-Host "[1/6] Syncing repository..." -ForegroundColor Yellow
if (Test-Path (Join-Path $InstallPath ".git")) {
    Write-Host "  Existing install found, pulling updates..." -ForegroundColor Gray
    Push-Location $InstallPath
    git fetch origin 2>&1 | ForEach-Object { Write-Host "    git: $_" -ForegroundColor Gray }
    git checkout $Branch 2>&1 | ForEach-Object { Write-Host "    git: $_" -ForegroundColor Gray }
    git pull origin $Branch 2>&1 | ForEach-Object { Write-Host "    git: $_" -ForegroundColor Gray }
    Pop-Location
} else {
    Write-Host "  Cloning fresh..." -ForegroundColor Gray
    if (Test-Path $InstallPath) {
        Write-Host "  Removing existing directory..." -ForegroundColor Yellow
        Remove-Item -Recurse -Force $InstallPath
    }
    git clone --branch $Branch --single-branch $RepoUrl $InstallPath 2>&1 | ForEach-Object { Write-Host "    git: $_" -ForegroundColor Gray }
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Git clone failed. Check the repo URL and branch name." -ForegroundColor Red
        exit 1
    }
}
Write-Host "[OK] Repository synced" -ForegroundColor Green

# ── Step 2: Configure .env ──
Write-Host "[2/6] Configuring environment..." -ForegroundColor Yellow
Push-Location $InstallPath

$envPath = Join-Path $InstallPath ".env"
if (-not (Test-Path $envPath)) {
    $apiKey = Read-Host "  Enter Gemini API key (press Enter to skip AI features)"
    if ($apiKey) {
        "GEMINI_API_KEY=$apiKey" | Out-File -FilePath $envPath -Encoding utf8
        Write-Host "  .env created with API key" -ForegroundColor Gray
    } else {
        Write-Host "  No API key provided — AI features will be disabled" -ForegroundColor Yellow
    }
} else {
    Write-Host "  .env already exists — preserved" -ForegroundColor Gray
}

# ── Step 3: Install dependencies ──
Write-Host "[3/6] Installing dependencies..." -ForegroundColor Yellow
if (Test-Path (Join-Path $InstallPath "node-portable\npm.cmd")) {
    Write-Host "  Using bundled portable Node.js" -ForegroundColor Gray
    $env:Path = "$(Join-Path $InstallPath 'node-portable');$env:Path"
}

# Use npm ci if package-lock exists, otherwise npm install
if (Test-Path (Join-Path $InstallPath "package-lock.json")) {
    npm ci --omit=dev 2>&1 | ForEach-Object { Write-Host "    npm: $_" -ForegroundColor Gray }
} else {
    npm install --omit=dev 2>&1 | ForEach-Object { Write-Host "    npm: $_" -ForegroundColor Gray }
}

if ($LASTEXITCODE -ne 0) {
    Write-Host "[WARN] npm install had issues, trying full install..." -ForegroundColor Yellow
    npm install 2>&1 | ForEach-Object { Write-Host "    npm: $_" -ForegroundColor Gray }
}
Write-Host "[OK] Dependencies installed" -ForegroundColor Green

# ── Step 4: Build frontend ──
if (-not $SkipBuild) {
    Write-Host "[4/6] Building frontend..." -ForegroundColor Yellow
    npx vite build 2>&1 | ForEach-Object { Write-Host "    vite: $_" -ForegroundColor Gray }
    if ($LASTEXITCODE -ne 0 -and -not (Test-Path (Join-Path $InstallPath "dist\index.html"))) {
        Write-Host "[ERROR] Frontend build failed" -ForegroundColor Red
        exit 1
    }
    Write-Host "[OK] Frontend built" -ForegroundColor Green
} else {
    Write-Host "[4/6] Build skipped (--SkipBuild)" -ForegroundColor Gray
}

# ── Step 5: Firewall ──
if (-not $NoFirewall) {
    Write-Host "[5/6] Configuring firewall..." -ForegroundColor Yellow
    $existingRule = Get-NetFirewallRule -DisplayName "Aegis Eye v5" -ErrorAction SilentlyContinue
    if ($existingRule) {
        Remove-NetFirewallRule -DisplayName "Aegis Eye v5" -Confirm:$false
    }
    New-NetFirewallRule -DisplayName "Aegis Eye v5" `
        -Direction Inbound -Protocol TCP -LocalPort $Port `
        -Action Allow -Profile Any | Out-Null
    Write-Host "[OK] Firewall opened on port $Port" -ForegroundColor Green
} else {
    Write-Host "[5/6] Firewall skipped (--NoFirewall)" -ForegroundColor Gray
}

# ── Step 6: Install as Windows Service ──
if (-not $NoService) {
    Write-Host "[6/6] Installing as Windows service..." -ForegroundColor Yellow

    $taskName = "AegisEye-v5"

    # Remove existing
    $existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if ($existingTask) {
        Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
    }

    $npxPath = if (Test-Path (Join-Path $InstallPath "node-portable\npx.cmd")) {
        Join-Path $InstallPath "node-portable\npx.cmd"
    } else {
        (Get-Command npx.cmd -ErrorAction Stop).Source
    }

    $action = New-ScheduledTaskAction `
        -WorkingDirectory $InstallPath `
        -Execute "cmd.exe" `
        -Argument "/c `"`"$npxPath`" tsx server.ts`""

    $trigger = New-ScheduledTaskTrigger -AtStartup
    $principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

    $settings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -StartWhenAvailable `
        -RestartCount 5 `
        -RestartInterval (New-TimeSpan -Minutes 1) `
        -ExecutionTimeLimit (New-TimeSpan -Days 0)

    Register-ScheduledTask -TaskName $taskName `
        -Action $action -Trigger $trigger -Principal $principal `
        -Settings $settings -Description "Aegis Eye v5 — Infrastructure Audit & Security Engine" `
        -Force | Out-Null

    Write-Host "[OK] Service installed — auto-starts on boot" -ForegroundColor Green

    # Start it now
    Start-ScheduledTask -TaskName $taskName
    Start-Sleep -Seconds 3
    Write-Host "  Service started" -ForegroundColor Gray
} else {
    Write-Host "[6/6] Service skipped (--NoService)" -ForegroundColor Gray
}

Pop-Location

# ── Done ──
$elapsed = (Get-Date) - $startTime
$networkIPs = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.PrefixOrigin -ne 'WellKnown'
}).IPAddress

Write-Host ""
Write-Host "╔══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║   AEGIS EYE v5 — Deployment Complete!        ║" -ForegroundColor Green
Write-Host "╚══════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "  Time elapsed : $($elapsed.TotalSeconds.ToString('F0'))s"
Write-Host "  Install path : $InstallPath"
Write-Host "  Web UI       : http://localhost:$Port"
Write-Host ""

if ($networkIPs) {
    Write-Host "  Network URLs:" -ForegroundColor Cyan
    foreach ($ip in $networkIPs) {
        Write-Host "    http://${ip}:$Port" -ForegroundColor Cyan
    }
}

Write-Host ""
Write-Host "  ── Management ──" -ForegroundColor Gray
Write-Host "  Stop service  : Stop-ScheduledTask -TaskName 'AegisEye-v5'" -ForegroundColor Gray
Write-Host "  Start service : Start-ScheduledTask -TaskName 'AegisEye-v5'" -ForegroundColor Gray
Write-Host "  View logs     : Get-WinEvent -LogName 'Microsoft-Windows-TaskScheduler/Operational' | Where-Object {`$_.Message -like '*AegisEye*' } -MaxEvents 10" -ForegroundColor Gray
Write-Host "  Uninstall     : Unregister-ScheduledTask -TaskName 'AegisEye-v5' -Confirm:`$false; Remove-NetFirewallRule -DisplayName 'Aegis Eye v5'" -ForegroundColor Gray
Write-Host "  Update        : Run this script again — it pulls latest from GitHub" -ForegroundColor Gray
Write-Host ""
