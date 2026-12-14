#!/usr/bin/env python3
"""Keep the kiosk tab alive: fix blank #root on boot, and recover from freezes.

Important: the static index.html always sets <title>Chung Family Hub</title>, so a
title check alone cannot detect the white-screen case where /assets/* fall back to
HTML because of bad directory modes. We check #root content length instead.

If CDP reloads cannot paint the hub, soft-restart getty@tty1 (cage + chromium)
via restart-kiosk.sh (NOPASSWD sudo). Rate-limited so a broken deploy cannot loop.
"""
from __future__ import annotations

import asyncio
import json
import os
import subprocess
import time
import urllib.request

import websockets

CDP = "http://127.0.0.1:9222"
TARGET = "http://127.0.0.1/"
# Empty React root is tiny; a painted hub shell is tens of KB of HTML.
MIN_ROOT_LEN = 500
# After cold boot the Pi 3 can take a long time before React mounts.
BOOT_GRACE_S = 12
CDP_WAIT_S = 90
RELOAD_WAIT_S = 8
# Keep watching after boot so a later blank/crash recovers without a wall power cycle.
MONITOR_INTERVAL_S = 120
# Soft-restart getty at most this often.
RESTART_COOLDOWN_S = 600
STAMP = "/tmp/hub-kiosk-restart.stamp"
RESTART_KIOSK = os.path.expanduser("~/hub-kiosk-tools/restart-kiosk.sh")


def log(msg: str) -> None:
    print(msg, flush=True)


def wait_for_cdp(timeout_s: float = CDP_WAIT_S) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            urllib.request.urlopen(f"{CDP}/json/version", timeout=2).read()
            return
        except Exception:
            time.sleep(1)
    raise SystemExit("CDP never came up")


def chromium_running() -> bool:
    try:
        out = subprocess.check_output(["pgrep", "-x", "chromium"], text=True)
        return bool(out.strip())
    except subprocess.CalledProcessError:
        return False


def can_restart() -> bool:
    try:
        age = time.time() - os.path.getmtime(STAMP)
        if age < RESTART_COOLDOWN_S:
            log(f"skip restart — cooldown {int(RESTART_COOLDOWN_S - age)}s left")
            return False
    except FileNotFoundError:
        pass
    return True


def restart_kiosk(reason: str) -> None:
    if not can_restart():
        return
    if not os.path.isfile(RESTART_KIOSK):
        log(f"cannot restart ({reason}): missing {RESTART_KIOSK}")
        return
    log(f"restarting getty@tty1 — {reason}")
    try:
        open(STAMP, "w").close()
        subprocess.run(
            ["sudo", "--non-interactive", RESTART_KIOSK],
            check=False,
            timeout=60,
        )
    except Exception as err:
        log(f"restart failed: {err}")
        return
    # Login shell starts a fresh watchdog; exit so we don't double-monitor.
    raise SystemExit(0)


async def root_len(ws) -> int:
    async def call(method: str, params: dict | None = None, id: int = 1):
        await ws.send(json.dumps({"id": id, "method": method, "params": params or {}}))
        while True:
            raw = json.loads(await ws.recv())
            if raw.get("id") == id:
                return raw

    expr = (
        "((document.getElementById('root') && document.getElementById('root').innerHTML) || '').length"
    )
    result = await call(
        "Runtime.evaluate",
        {"expression": expr, "returnByValue": True},
        id=10,
    )
    # CDP shape: { result: { result: { type, value } } } — not { result: { value } }.
    remote = (result.get("result") or {}).get("result") or {}
    value = remote.get("value")
    try:
        return int(value or 0)
    except (TypeError, ValueError):
        return 0


async def ensure_page(allow_restart: bool) -> bool:
    """Return True if #root looks painted."""
    pages = json.load(urllib.request.urlopen(f"{CDP}/json/list", timeout=5))
    page = next((p for p in pages if p.get("type") == "page"), None)
    if not page:
        raise RuntimeError("no page target")

    uri = page["webSocketDebuggerUrl"]
    async with websockets.connect(uri, max_size=8_000_000) as ws:

        async def call(method: str, params: dict | None = None, id: int = 1):
            await ws.send(json.dumps({"id": id, "method": method, "params": params or {}}))
            while True:
                raw = json.loads(await ws.recv())
                if raw.get("id") == id:
                    return raw

        await call("Page.enable", id=1)
        length = await root_len(ws)
        if length >= MIN_ROOT_LEN:
            log(f"ok rootLen={length}")
            return True

        # Give a slow first paint more time before we touch navigation.
        for wait in (10, 15, 20):
            log(f"blank rootLen={length} — waiting {wait}s")
            await asyncio.sleep(wait)
            length = await root_len(ws)
            if length >= MIN_ROOT_LEN:
                log(f"ok rootLen={length} after wait")
                return True

        log(f"blank tab rootLen={length} — navigating")
        await call("Page.navigate", {"url": TARGET}, id=2)
        await asyncio.sleep(RELOAD_WAIT_S)
        length = await root_len(ws)
        if length >= MIN_ROOT_LEN:
            log(f"ok rootLen={length} after navigate")
            return True

        log(f"still blank rootLen={length} — hard reload")
        await call("Page.reload", {"ignoreCache": True}, id=3)
        await asyncio.sleep(RELOAD_WAIT_S)
        length = await root_len(ws)
        if length >= MIN_ROOT_LEN:
            log(f"ok rootLen={length} after reload")
            return True

        log(f"after rootLen={length}")
        if allow_restart:
            restart_kiosk(f"blank tab rootLen={length}")
        return False


def run_ensure(allow_restart: bool) -> bool:
    for attempt in range(3):
        try:
            return asyncio.run(ensure_page(allow_restart=allow_restart))
        except Exception as err:
            log(f"attempt {attempt + 1} failed: {err}")
            time.sleep(4)
    if allow_restart:
        restart_kiosk("CDP ensure failed repeatedly")
    return False


def main() -> None:
    time.sleep(BOOT_GRACE_S)
    wait_for_cdp()
    run_ensure(allow_restart=True)

    blank_streak = 0
    while True:
        time.sleep(MONITOR_INTERVAL_S)
        if not chromium_running():
            log("chromium missing")
            restart_kiosk("chromium not running")
            # getty restart kills this process; if it didn't, keep looping.
            wait_for_cdp(timeout_s=60)
            run_ensure(allow_restart=False)
            blank_streak = 0
            continue
        try:
            ok = asyncio.run(ensure_page(allow_restart=False))
        except Exception as err:
            log(f"monitor check failed: {err}")
            blank_streak += 1
            ok = False
        if ok:
            blank_streak = 0
            continue
        blank_streak += 1
        log(f"blank streak={blank_streak}")
        if blank_streak >= 2:
            restart_kiosk("blank streak")
            blank_streak = 0
            try:
                wait_for_cdp(timeout_s=60)
                run_ensure(allow_restart=False)
            except Exception as err:
                log(f"post-restart ensure failed: {err}")


if __name__ == "__main__":
    main()
