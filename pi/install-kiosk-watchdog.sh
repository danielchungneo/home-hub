#!/bin/bash
# Install boot readiness (chmod + asset wait) and a CDP watchdog for blank tabs.
set -euo pipefail

TOOLS="$HOME/hub-kiosk-tools"
mkdir -p "$TOOLS"

# Prefer files shipped next to this script; fall back to /tmp copies from a laptop scp.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "$SCRIPT_DIR/ensure-hub-ready.sh" ]; then
  install -m 755 "$SCRIPT_DIR/ensure-hub-ready.sh" "$TOOLS/ensure-hub-ready.sh"
elif [ -f /tmp/ensure-hub-ready.sh ]; then
  install -m 755 /tmp/ensure-hub-ready.sh "$TOOLS/ensure-hub-ready.sh"
fi

if [ -f "$SCRIPT_DIR/kiosk-watchdog.py" ]; then
  install -m 755 "$SCRIPT_DIR/kiosk-watchdog.py" "$TOOLS/kiosk-watchdog.py"
elif [ -f /tmp/kiosk-watchdog.py ]; then
  install -m 755 /tmp/kiosk-watchdog.py "$TOOLS/kiosk-watchdog.py"
fi

if [ -f "$SCRIPT_DIR/restart-kiosk.sh" ]; then
  install -m 755 "$SCRIPT_DIR/restart-kiosk.sh" "$TOOLS/restart-kiosk.sh"
elif [ -f /tmp/restart-kiosk.sh ]; then
  install -m 755 /tmp/restart-kiosk.sh "$TOOLS/restart-kiosk.sh"
fi

if [ -f "$SCRIPT_DIR/kiosk-chromium-flags.txt" ]; then
  install -m 644 "$SCRIPT_DIR/kiosk-chromium-flags.txt" "$TOOLS/kiosk-chromium-flags.txt"
elif [ -f /tmp/kiosk-chromium-flags.txt ]; then
  install -m 644 /tmp/kiosk-chromium-flags.txt "$TOOLS/kiosk-chromium-flags.txt"
fi

if [ ! -x "$TOOLS/venv/bin/python" ]; then
  python3 -m venv "$TOOLS/venv"
  "$TOOLS/venv/bin/pip" install -q websockets
fi

if apt-cache policy chromium 2>/dev/null | grep -q 'Candidate: [0-9]'; then
  CHROMIUM=chromium
else
  CHROMIUM=chromium-browser
fi
if command -v chromium >/dev/null 2>&1; then
  CHROMIUM=chromium
elif command -v chromium-browser >/dev/null 2>&1; then
  CHROMIUM=chromium-browser
fi

PROFILE="$HOME/.bash_profile"
if [ ! -f "$PROFILE" ]; then
  echo '[ -f "$HOME/.profile" ] && . "$HOME/.profile"' >"$PROFILE"
fi

FLAGS="$TOOLS/kiosk-chromium-flags.txt"
if [ -f "$SCRIPT_DIR/lib/write-kiosk-profile.py" ]; then
  python3 "$SCRIPT_DIR/lib/write-kiosk-profile.py" "$PROFILE" "$CHROMIUM" "$FLAGS"
elif [ -f /tmp/write-kiosk-profile.py ]; then
  python3 /tmp/write-kiosk-profile.py "$PROFILE" "$CHROMIUM" "$FLAGS"
else
  echo "Missing write-kiosk-profile.py" >&2
  exit 1
fi

echo "Readiness helper + watchdog installed."
echo "Restart the kiosk with: sudo ~/hub-kiosk-tools/restart-kiosk.sh"
