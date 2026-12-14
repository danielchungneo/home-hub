#!/usr/bin/env bash
# Apply kiosk reliability + memory hardenings. Safe to re-run.
# Run as the kiosk user (uses sudo where needed), from the pi/ folder or after scp to /tmp.
set -euo pipefail

if [ "$(id -u)" -eq 0 ]; then
  echo "Run this as the kiosk user (it uses sudo where needed), not as root." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
KIOSK_USER="$(id -un)"
TOOLS="$HOME/hub-kiosk-tools"
mkdir -p "$TOOLS"

echo "==> Packages (iw already common; watchdog userspace optional — we use systemd RuntimeWatchdog)"
sudo apt-get update -qq
sudo apt-get install -y -qq iw wireless-tools >/dev/null

echo "==> Wi-Fi power save off (NetworkManager + dispatcher)"
sudo install -m 644 "$SCRIPT_DIR/network/wifi-powersave-off.conf" \
  /etc/NetworkManager/conf.d/wifi-powersave-off.conf
sudo install -m 755 "$SCRIPT_DIR/network/99-wifi-powersave-off" \
  /etc/NetworkManager/dispatcher.d/99-wifi-powersave-off
# Apply immediately
if command -v iw >/dev/null 2>&1; then
  sudo iw dev wlan0 set power_save off || true
elif [ -x /usr/sbin/iw ]; then
  sudo /usr/sbin/iw dev wlan0 set power_save off || true
fi
sudo systemctl reload NetworkManager 2>/dev/null || sudo systemctl restart NetworkManager || true

echo "==> Persistent journal"
sudo mkdir -p /var/log/journal
sudo install -m 644 "$SCRIPT_DIR/systemd/journald-persistent.conf" \
  /etc/systemd/journald.conf.d/persistent.conf 2>/dev/null \
  || {
    sudo mkdir -p /etc/systemd/journald.conf.d
    sudo install -m 644 "$SCRIPT_DIR/systemd/journald-persistent.conf" \
      /etc/systemd/journald.conf.d/persistent.conf
  }
sudo systemd-tmpfiles --create --prefix /var/log/journal >/dev/null || true
sudo systemctl restart systemd-journald

echo "==> Hardware watchdog (systemd pets /dev/watchdog)"
sudo mkdir -p /etc/systemd/system.conf.d
sudo install -m 644 "$SCRIPT_DIR/systemd/system-watchdog.conf" \
  /etc/systemd/system.conf.d/watchdog.conf
# system.conf.d changes need a daemon-reexec (not a full reboot) to take effect.
sudo systemctl daemon-reexec

echo "==> Kiosk tools + sudoers (wifi + soft browser restart)"
install -m 755 "$SCRIPT_DIR/restart-wifi.sh" "$TOOLS/restart-wifi.sh" 2>/dev/null \
  || install -m 755 "$SCRIPT_DIR/hub-device/restart-wifi.sh" "$TOOLS/restart-wifi.sh"
install -m 755 "$SCRIPT_DIR/restart-kiosk.sh" "$TOOLS/restart-kiosk.sh"
install -m 755 "$SCRIPT_DIR/ensure-hub-ready.sh" "$TOOLS/ensure-hub-ready.sh"
install -m 755 "$SCRIPT_DIR/kiosk-watchdog.py" "$TOOLS/kiosk-watchdog.py"
install -m 644 "$SCRIPT_DIR/kiosk-chromium-flags.txt" "$TOOLS/kiosk-chromium-flags.txt"

# Combined sudoers: wifi bounce + kiosk soft-restart
TMP_SUDOERS="$(mktemp)"
cat >"$TMP_SUDOERS" <<EOF
# Hub kiosk device helpers — installed by harden-kiosk.sh / setup.sh
$KIOSK_USER ALL=(root) NOPASSWD: $TOOLS/restart-wifi.sh
$KIOSK_USER ALL=(root) NOPASSWD: $TOOLS/restart-kiosk.sh
EOF
sudo install -m 440 "$TMP_SUDOERS" /etc/sudoers.d/hub-device
rm -f "$TMP_SUDOERS"
sudo visudo -cf /etc/sudoers.d/hub-device >/dev/null

if [ ! -x "$TOOLS/venv/bin/python" ]; then
  python3 -m venv "$TOOLS/venv"
  "$TOOLS/venv/bin/pip" install -q websockets
fi

echo "==> Chromium launcher flags (low-memory) in ~/.bash_profile"
if apt-cache policy chromium 2>/dev/null | grep -q 'Candidate: [0-9]'; then
  CHROMIUM=chromium
else
  CHROMIUM=chromium-browser
fi
command -v chromium >/dev/null 2>&1 && CHROMIUM=chromium
command -v chromium-browser >/dev/null 2>&1 && [ "$CHROMIUM" != chromium ] && CHROMIUM=chromium-browser

FLAGS_FILE="$TOOLS/kiosk-chromium-flags.txt"
PROFILE="$HOME/.bash_profile"
if [ ! -f "$PROFILE" ]; then
  echo '[ -f "$HOME/.profile" ] && . "$HOME/.profile"' >"$PROFILE"
fi
python3 "$SCRIPT_DIR/lib/write-kiosk-profile.py" "$PROFILE" "$CHROMIUM" "$FLAGS_FILE"

echo "==> Verify"
echo -n "wifi power_save: "
iw dev wlan0 get power_save 2>/dev/null || /usr/sbin/iw dev wlan0 get power_save 2>/dev/null || echo "(check after NM settles)"
echo -n "journal storage: "
systemd-analyze cat-config systemd/journald.conf 2>/dev/null | grep -E '^Storage=' | tail -1 || true
echo -n "RuntimeWatchdogSec: "
systemctl show -p RuntimeWatchdogSec --value
echo "sudoers:"
sudo cat /etc/sudoers.d/hub-device

echo
echo "Done. Soft-restart the browser to pick up Chromium flags:"
echo "  sudo $TOOLS/restart-kiosk.sh"
echo "Hardware watchdog + journald are active now; a full reboot is optional."
