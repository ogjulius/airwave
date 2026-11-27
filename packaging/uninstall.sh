#!/usr/bin/env bash
# Remove the Airwave installation from this machine.
set -euo pipefail

APP_DIR="$HOME/.local/share/airwave"

echo "Removing Airwave..."

systemctl --user disable --now airwave.service 2>/dev/null || true
rm -f "$HOME/.config/systemd/user/airwave.service"
systemctl --user daemon-reload 2>/dev/null || true

rm -f "$HOME/.local/bin/airwave"
rm -f "$HOME/.local/share/applications/airwave.desktop"
rm -f "$HOME"/.local/share/icons/hicolor/*/apps/airwave.png
rm -f "$HOME/.local/share/icons/hicolor/scalable/apps/airwave.svg"
gtk-update-icon-cache -q -f -t "$HOME/.local/share/icons/hicolor" 2>/dev/null || true
update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true

rm -rf "$APP_DIR/web" "$APP_DIR/serve.mjs" "$APP_DIR/README.txt"

if [ -d "$APP_DIR/profile" ]; then
  echo
  echo "The Firefox profile at $APP_DIR/profile holds your Airwave library"
  echo "(likes, playlists, history). Export it first if you want to keep it."
  read -r -p "Delete the profile too? [y/N] " answer
  case "$answer" in
    [yY]*) rm -rf "$APP_DIR/profile"; echo "Profile deleted." ;;
    *) echo "Profile kept at $APP_DIR/profile" ;;
  esac
fi

rmdir "$APP_DIR" 2>/dev/null || true
rm -f "$0" 2>/dev/null || true
echo "Done. The source tree at ~/airwave was left alone."
