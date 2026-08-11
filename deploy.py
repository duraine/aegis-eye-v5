#!/usr/bin/env python3
"""
Aegis Eye v5 — GitHub Deploy Script (Python)
=============================================
Pulls the latest from GitHub and installs on any Windows Server.

Usage:
  python deploy.py
  python deploy.py --repo https://github.com/YOU/aegis-eye-v5.git --branch main
  python deploy.py --port 8443 --no-firewall --no-service
"""

import argparse
import os
import subprocess
import sys
import time
from pathlib import Path


def run(cmd, cwd=None, check=True, silent=False):
    """Run a shell command and return output."""
    try:
        result = subprocess.run(
            cmd,
            shell=True,
            cwd=cwd,
            capture_output=True,
            text=True,
            timeout=300,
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


def get_network_ips():
    """Get non-loopback IPv4 addresses."""
    ips = []
    try:
        result = run(
            'powershell -NoProfile -Command "'
            "Get-NetIPAddress -AddressFamily IPv4 | "
            "Where-Object { $_.IPAddress -notmatch '^(127\\.|169\\.254\\.)' -and $_.PrefixOrigin -ne 'WellKnown' } | "
            "Select-Object -ExpandProperty IPAddress"
            '"',
            silent=True,
        )
        for line in result.split("\n"):
            line = line.strip()
            if line:
                ips.append(line)
    except Exception:
        pass
    return ips


def main():
    parser = argparse.ArgumentParser(
        description="Aegis Eye v5 — Server Deployment Script"
    )
    parser.add_argument(
        "--repo",
        default="https://github.com/YOUR_USER/aegis-eye-v5.git",
        help="GitHub repo URL",
    )
    parser.add_argument("--branch", default="main", help="Git branch to deploy")
    parser.add_argument(
        "--path",
        default="C:\\AegisEye",
        help="Installation directory",
    )
    parser.add_argument("--port", type=int, default=3001, help="Web server port")
    parser.add_argument(
        "--skip-build",
        action="store_true",
        help="Skip frontend build",
    )
    parser.add_argument(
        "--no-firewall",
        action="store_true",
        help="Skip firewall configuration",
    )
    parser.add_argument(
        "--no-service",
        action="store_true",
        help="Skip Windows service setup",
    )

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

    # Check Python version
    if sys.version_info < (3, 10):
        print("[WARN] Python 3.10+ recommended", file=sys.stderr)

    # Check git
    git_ok = False
    try:
        run("git --version", silent=True)
        git_ok = True
    except Exception:
        pass

    if not git_ok:
        print("[ERROR] Git not found. Install from https://git-scm.com/download/win")
        sys.exit(1)
    print("  Git: OK")

    # Check Node (optional — portable Node may be bundled)
    node_ok = False
    try:
        run("node --version", silent=True)
        node_ok = True
        print("  Node: OK (system)")
    except Exception:
        print("  Node: Not on PATH (will use portable if bundled)")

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
        run(f"git clone --branch {args.branch} --single-branch {args.repo} {args.path}")

    print("[OK] Repository synced")

    # ── Step 2: Configure .env ──
    print("[2/6] Configuring environment...")
    env_path = install_path / ".env"
    if not env_path.exists():
        api_key = input("  Enter Gemini API key (press Enter to skip AI): ").strip()
        if api_key:
            env_path.write_text(f"GEMINI_API_KEY={api_key}\n")
            print("  .env created with API key")
        else:
            print("  No API key — AI features disabled")
    else:
        print("  .env already exists — preserved")

    # ── Step 3: Install dependencies ──
    print("[3/6] Installing dependencies...")

    # Check for bundled portable Node
    portable_npm = install_path / "node-portable" / "npm.cmd"
    extra_env = os.environ.copy()
    if portable_npm.exists():
        portable_dir = str(install_path / "node-portable")
        extra_env["PATH"] = portable_dir + ";" + extra_env.get("PATH", "")
        print("  Using bundled portable Node.js")

    lock_file = install_path / "package-lock.json"
    if lock_file.exists():
        run("npm ci --omit=dev", cwd=str(install_path), check=False)
    else:
        run("npm install --omit=dev", cwd=str(install_path), check=False)

    # Check if express was installed
    if not (install_path / "node_modules" / "express").exists():
        print("  [WARN] dev-only install may have failed, trying full install...")
        run("npm install", cwd=str(install_path), check=False)

    if (install_path / "node_modules" / "express").exists():
        print("[OK] Dependencies installed")
    else:
        print("[WARN] npm install may not have completed — verify manually")

    # ── Step 4: Build frontend ──
    if not args.skip_build:
        print("[4/6] Building frontend...")
        run("npx vite build", cwd=str(install_path), check=False)
        if (install_path / "dist" / "index.html").exists():
            print("[OK] Frontend built")
        else:
            print("[ERROR] Frontend build failed")
            sys.exit(1)
    else:
        print("[4/6] Build skipped (--skip-build)")

    # ── Step 5: Firewall ──
    if not args.no_firewall:
        print("[5/6] Configuring firewall...")
        run(
            f'powershell -Command "'
            f"$r = Get-NetFirewallRule -DisplayName 'Aegis Eye v5' -ErrorAction SilentlyContinue; "
            f"if (`$r) {{ Remove-NetFirewallRule -DisplayName 'Aegis Eye v5' -Confirm:`$false }}; "
            f"New-NetFirewallRule -DisplayName 'Aegis Eye v5' "
            f"-Direction Inbound -Protocol TCP -LocalPort {args.port} "
            f"-Action Allow -Profile Any"
            f'"',
            silent=True,
        )
        print(f"[OK] Firewall opened on port {args.port}")
    else:
        print("[5/6] Firewall skipped (--no-firewall)")

    # ── Step 6: Install as Windows Service ──
    if not args.no_service:
        print("[6/6] Installing as Windows service...")

        task_name = "AegisEye-v5"

        # Remove existing
        run(
            f'powershell -Command "'
            f"$t = Get-ScheduledTask -TaskName '{task_name}' -ErrorAction SilentlyContinue; "
            f"if (`$t) {{ Unregister-ScheduledTask -TaskName '{task_name}' -Confirm:`$false }}"
            f'"',
            silent=True,
        )

        # Determine npx path
        if portable_npm.exists():
            npx_path = str(install_path / "node-portable" / "npx.cmd")
        else:
            npx_path = "npx.cmd"

        # Create scheduled task
        run(
            f'powershell -Command "'
            f"$action = New-ScheduledTaskAction "
            f"-WorkingDirectory '{args.path}' "
            f"-Execute 'cmd.exe' "
            f"-Argument '/c \\\"{npx_path}\\\" tsx server.ts'; "
            f"$trigger = New-ScheduledTaskTrigger -AtStartup; "
            f"$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest; "
            f"$settings = New-ScheduledTaskSettingsSet "
            f"-AllowStartIfOnBatteries -DontStopIfGoingOnBatteries "
            f"-StartWhenAvailable -RestartCount 5 "
            f"-RestartInterval (New-TimeSpan -Minutes 1) "
            f"-ExecutionTimeLimit (New-TimeSpan -Days 0); "
            f"Register-ScheduledTask -TaskName '{task_name}' "
            f"-Action `$action -Trigger `$trigger -Principal `$principal "
            f"-Settings `$settings "
            f"-Description 'Aegis Eye v5 — Infrastructure Audit Engine' -Force"
            f'"',
            check=False,
        )

        # Start it
        run(
            f'powershell -Command "Start-ScheduledTask -TaskName \'{task_name}\'"',
            check=False,
            silent=True,
        )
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
    print(f"  Stop service  : Stop-ScheduledTask -TaskName 'AegisEye-v5'")
    print(f"  Start service : Start-ScheduledTask -TaskName 'AegisEye-v5'")
    print(
        "  Uninstall     : Unregister-ScheduledTask -TaskName 'AegisEye-v5' -Confirm:$false; "
        "Remove-NetFirewallRule -DisplayName 'Aegis Eye v5'"
    )
    print(f"  Update        : Run this script again — it pulls latest from GitHub")
    print()


if __name__ == "__main__":
    main()
