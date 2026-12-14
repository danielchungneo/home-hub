#!/usr/bin/env python3
"""Rewrite the Chung Family Hub kiosk block in ~/.bash_profile."""
from __future__ import annotations

import sys
from pathlib import Path


def load_flags(flags_path: Path) -> str:
    flags: list[str] = []
    for line in flags_path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        flags.append(line)
    if not flags:
        raise SystemExit(f"no flags in {flags_path}")
    return " \\\n    ".join(flags)


def main() -> None:
    if len(sys.argv) != 4:
        raise SystemExit(f"usage: {sys.argv[0]} <bash_profile> <chromium> <flags_file>")
    path = Path(sys.argv[1])
    chromium = sys.argv[2]
    flag_str = load_flags(Path(sys.argv[3]))

    text = path.read_text() if path.exists() else ""
    markers = ("# Chung Family Hub kiosk", 'if [ "$(tty)" = "/dev/tty1" ]')
    start = -1
    for marker in markers:
        start = text.find(marker)
        if start >= 0:
            break
    prefix = (
        (text[:start].rstrip() + "\n\n")
        if start >= 0
        else (text.rstrip() + "\n\n" if text.strip() else "")
    )
    block = f'''# Chung Family Hub kiosk: autologin on tty1 starts the browser (restart: sudo systemctl restart getty@tty1).
if [ "$(tty)" = "/dev/tty1" ]; then
  # Avoid duplicate monitors after a soft getty restart.
  pkill -f 'hub-kiosk-tools/kiosk-watchdog.py' >/dev/null 2>&1 || true
  # chmod hub (Windows scp leaves 700) and wait until Caddy serves real JS, not HTML fallback.
  [ -x "$HOME/hub-kiosk-tools/ensure-hub-ready.sh" ] && "$HOME/hub-kiosk-tools/ensure-hub-ready.sh"
  # CDP watchdog: fix blank #root, then keep monitoring / soft-restart getty if needed.
  if [ -x "$HOME/hub-kiosk-tools/venv/bin/python" ] && [ -f "$HOME/hub-kiosk-tools/kiosk-watchdog.py" ]; then
    nohup "$HOME/hub-kiosk-tools/venv/bin/python" "$HOME/hub-kiosk-tools/kiosk-watchdog.py" \\
      >/tmp/hub-kiosk-watchdog.log 2>&1 &
    disown || true
  fi
  exec cage -- {chromium} {flag_str} \\
    http://127.0.0.1/
fi
'''
    path.write_text(prefix + block)
    print("Updated", path)


if __name__ == "__main__":
    main()
