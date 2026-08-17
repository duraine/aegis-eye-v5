#!/usr/bin/env python3
"""
Aegis Eye v5 — GitHub Deploy Script (Python)
=============================================
Pulls the latest from GitHub and installs on any Windows Server.

Usage:
  python deploy.py
  python deploy.py --repo https://github.com/duraine/aegis-eye-v5.git --branch main
  python deploy.py --port 8443 --no-firewall --no-service

Requirements on the target server:
  - Git (https://git-scm.com/download/win)
  - Node.js 18+ (https://nodejs.org)  — OR a node-portable/ folder in the repo
  - Run from an elevated (Administrator) shell so firewall + service steps work
"""

import argparse
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPO_URL = "https://github.com/duraine/aegis-eye-v5.git"


def run(cmd, cwd=None, check=True, silent=False, timeout=900):
    """Run a shell command and return output."""
    try:
        result = subprocess.run(
            cmd,
            shell=True,
            cwd=cwd,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        if not silent and result.stdout.strip():
            for line in result.stdout.strip().split("\n"):
                print(f"    {line}")
        if check and result.returncode != 0:
            if result.stderr.strip():
                print(f"  [ERR] {result.stderr.strip()}", file=sys.stderr)
            raise subprocess.CalledProcessError(result.returncode, cmd)
        return result.stdout.strip()
    except subprocess.TimeoutExpired:
        print(f"  [ERR] Command timed out: {cmd}", file=sys.stderr)
        raise


def run_ps(script, silent=False):
    """Write a PowerShell snippet to a temp .ps1 and execute it (Bypass policy)."""
    fd, tmp = tempfile.mkstemp(suffix=".ps1")
    try:
        with os.fdopen(fd, "w", encoding="utf-8-sig") as f:
            f.write(script)
        return run(
            f'powershell -NoProfile -ExecutionPolicy Bypass -File "{tmp}"',
            silent=silent,
            check=False,
        )
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass


def find_node(install_path):
    """Return absolute path to node.exe, preferring bundled portable Node."""
    portable = install_path / "node-portable" / "node.exe"
    if portable.exists():
        return str(portable)
    try:
        out = run("where node", silent=True)
        for line in out.splitlines():
            line = line.strip().lower()
            if line.endswith("node.exe"):
                return line
    except Exception:
        pass
    return None


def get_network_ips():
    """Return non-loopback IPv4 addresses for the summary banner."""
    script = (
        "Get-NetIPAddress -AddressFamily IPv4 | "
        "Where-Object { $_.IPAddress -notmatch '^(127\\.|169\\.254\\.)' "
        "-and $_.PrefixOrigin -ne 'WellKnown' } | "
        "Select-Object -ExpandProperty IPAddress"
    )
    try:
        out = run_ps(script, silent=True)
        return [line.strip() for line in out.splitlines() if line.strip()]
    except Exception:
        return []


def main():
    parser = argparse.ArgumentParser(
        description="Aegis Eye v5 — Server Deployment Script"
    )
    parser.add_argument(
        "--repo",
        default=REPO_URL,
        help="GitHub repo URL (default: duraine/aegis-eye-v5)",
    )
    parser.add_argument("--branch", default="main", help="Git branch to deploy")
    parser.add_argument(
        "--path",
        default="C:\\AegisEye",
        help="Installation directory",
    )
    parser.add_argument("--port", type=int, default=3001, help="Web server port")
    parser.add_argument("--skip-build", action="store_true", help="Skip frontend build")
    parser.add_argument("--no-firewall", action="store_true", help="Skip firewall rule")
    parser.add_argument("--no-service", action="store_true", help="Skip service setup")

    args = parser.parse_args()
    start_time = time.time()

    print("╔══════════════════════════════════════════════╗")
    print("║   AEGIS EYE v5 — Server Deployment Script    ║")
    print("╚══════════════════════════════════════════════╝")
    print(f"  Install Path : {args.path}")
    print(f"  Port         : {args.port}")
    print(f"  Repo         : {args.repo}")
    print(f"  Branch       : {args.branch}")
    print()

    # ── Step 0: Prerequisites ──
    print("[0/6] Checking prerequisites...")

    if sys.version_info < (3, 8):
        print("[ERROR] Python 3.8+ required", file=sys.stderr)
        sys.exit(1)

    try:
        run("git --version", silent=True)
    except Exception:
        print("[ERROR] Git not found. Install from https://git-scm.com/download/win")
        sys.exit(1)
    print("  Git: OK")

    if find_node(Path(args.path)) is None:
        print(
            "[ERROR] Node.js not found on PATH and no bundled node-portable/ present.\n"
            "        Install Node.js 18+ from https://nodejs.org and re-run.",
            file=sys.stderr,
        )
        sys.exit(1)
    print("  Node: OK")

    print("[OK] Prerequisites met")

    # ── Step 1: Clone/Update repo ──
    print("[1/6] Syncing repository...")
    install_path = Path(args.path)

    if (install_path / ".git").exists():
        print("  Existing install found, pulling updates...")
        run(f"git fetch origin", cwd=str(install_path))
        run(f"git checkout {args.branch}", cwd=str(install_path))
        run(f"git pull origin {args.branch}", cwd=str(install_path))
    else:
        print("  Cloning fresh...")
        if install_path.exists():
            import shutil

            shutil.rmtree(str(install_path))
        run(
            f"git clone --branch {args.branch} --single-branch {args.repo} "
            f"\"{args.path}\""
        )

    print("[OK] Repository synced")

    # ── Step 2: Configure .env ──
    print("[2/6] Configuring environment...")
    env_path = install_path / ".env"
    if not env_path.exists():
        api_key = input("  Enter Gemini API key (press Enter to skip AI): ").strip()
        if api_key:
            env_path.write_text(f"GEMINI_API_KEY={api_key}\n", encoding="utf-8")
            print("  .env created with API key")
        else:
            print("  No API key — AI features disabled")
    else:
        print("  .env already exists — preserved")

    # ── Step 3: Install dependencies ──
    print("[3/6] Installing dependencies...")
    print("  (Full install: tsx + vite are dev deps needed at runtime/build)")

    lock_file = install_path / "package-lock.json"
    if lock_file.exists():
        run("npm ci", cwd=str(install_path), check=False)
    else:
        run("npm install", cwd=str(install_path), check=False)

    missing = []
    for pkg in ("express", "tsx", "vite"):
        if not (install_path / "node_modules" / pkg).exists():
            missing.append(pkg)
    if missing:
        print(
            f"  [ERROR] Dependencies missing after install: {', '.join(missing)}",
            file=sys.stderr,
        )
        sys.exit(1)
    print("[OK] Dependencies installed")

    # ── Step 4: Build frontend ──
    if not args.skip_build:
        print("[4/6] Building frontend...")
        run("npx --no-install vite build", cwd=str(install_path), check=False)
        if (install_path / "dist" / "index.html").exists():
            print("[OK] Frontend built")
        else:
            print("[ERROR] Frontend build failed", file=sys.stderr)
            sys.exit(1)
    else:
        print("[4/6] Build skipped (--skip-build)")

    # ── Step 5: Firewall ──
    if not args.no_firewall:
        print("[5/6] Configuring firewall...")
        fw = (
            "$r = Get-NetFirewallRule -DisplayName 'Aegis Eye v5' "
            "-ErrorAction SilentlyContinue; "
            "if ($r) { Remove-NetFirewallRule -DisplayName 'Aegis Eye v5' "
            "-Confirm:$false }; "
            f"New-NetFirewallRule -DisplayName 'Aegis Eye v5' "
            f"-Direction Inbound -Protocol TCP -LocalPort {args.port} "
            f"-Action Allow -Profile Any | Out-Null"
        )
        run_ps(fw, silent=True)
        print(f"[OK] Firewall opened on port {args.port}")
    else:
        print("[5/6] Firewall skipped (--no-firewall)")

    # ── Step 6: Install as Windows Service (Scheduled Task) ──
    if not args.no_service:
        print("[6/6] Installing as Windows service...")

        node_exe = find_node(install_path)
        tsx_cli = str(install_path / "node_modules" / "tsx" / "dist" / "cli.mjs")
        server_ts = str(install_path / "server.ts")

        if not Path(tsx_cli).exists():
            print("[ERROR] tsx runtime not found — cannot set up service", file=sys.stderr)
            sys.exit(1)

        svc = f"""
$ErrorActionPreference = 'Stop'
$taskName = 'AegisEye-v5'
$existing = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($existing) {{ Unregister-ScheduledTask -TaskName $taskName -Confirm:$false }}
$arg = '"{tsx_cli}" "{server_ts}"'
$action = New-ScheduledTaskAction -WorkingDirectory '{args.path}' -Execute '{node_exe}' -Argument $arg
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit (New-TimeSpan -Days 0)
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Aegis Eye v5 - Infrastructure Audit Engine' -Force | Out-Null
Start-ScheduledTask -TaskName $taskName
"""
        run_ps(svc, silent=True)
        time.sleep(3)
        print("[OK] Service installed — auto-starts on boot")
        print("  Service started")
    else:
        print("[6/6] Service skipped (--no-service)")

    # ── Done ──
    elapsed = time.time() - start_time
    ips = get_network_ips()

    print()
    print("╔══════════════════════════════════════════════╗")
    print("║   AEGIS EYE v5 — Deployment Complete!        ║")
    print("╚══════════════════════════════════════════════╝")
    print()
    print(f"  Time elapsed : {elapsed:.0f}s")
    print(f"  Install path : {args.path}")
    print(f"  Web UI       : http://localhost:{args.port}")
    print()
    if ips:
        print("  Network URLs:")
        for ip in ips:
            print(f"    http://{ip}:{args.port}")
        print()
    print("  ── Management ──")
    print("  Stop service  : Stop-ScheduledTask -TaskName 'AegisEye-v5'")
    print("  Start service : Start-ScheduledTask -TaskName 'AegisEye-v5'")
    print(
        "  Uninstall     : Unregister-ScheduledTask -TaskName 'AegisEye-v5' -Confirm:$false; "
        "Remove-NetFirewallRule -DisplayName 'Aegis Eye v5'"
    )
    print("  Update        : Run this script again — it pulls latest from GitHub")
    print()


if __name__ == "__main__":
    main()
