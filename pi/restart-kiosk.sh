#!/usr/bin/env bash
# Soft-restart the kiosk browser (tty1 autologin → cage → chromium).
# Invoked via sudo from kiosk-watchdog.py only.
set -euo pipefail
systemctl restart getty@tty1
