#!/usr/bin/env bash
# Install Airwave as a local app: background static server (systemd user
# service), app-menu entry, icons, and a dedicated Firefox app window.
#
#   ./install.sh            build + install
#   ./install.sh --no-build use the existing dist/
#
# Everything lands under $HOME — no root, nothing on the network.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$HOME/.local/share/airwave"
BIN_DIR="$HOME/.local/bin"
PORT="${AIRWAVE_PORT:-7577}"

[ "${1:-}" = "--no-build" ] || { echo "==> building"; ( cd "$SRC" && npm run build ); }
[ -d "$SRC/dist" ] || { echo "install.sh: no dist/ — run without --no-build" >&2; exit 1; }

echo "==> publishing to $APP_DIR"
mkdir -p "$APP_DIR" "$BIN_DIR"
rm -rf "$APP_DIR/web"
cp -r "$SRC/dist" "$APP_DIR/web"
install -m 644 "$SRC/packaging/serve.mjs" "$APP_DIR/serve.mjs"
install -m 644 "$SRC/packaging/README.txt" "$APP_DIR/README.txt"
install -m 755 "$SRC/packaging/uninstall.sh" "$APP_DIR/uninstall.sh"
install -m 755 "$SRC/packaging/airwave" "$BIN_DIR/airwave"

echo "==> firefox app profile"
mkdir -p "$APP_DIR/profile/chrome"
install -m 644 "$SRC/packaging/profile/user.js" "$APP_DIR/profile/user.js"
install -m 644 "$SRC/packaging/profile/chrome/userChrome.css" "$APP_DIR/profile/chrome/userChrome.css"

echo "==> icons"
if command -v rsvg-convert >/dev/null; then
  for s in 48 64 128 192 256 512; do
    install -d "$HOME/.local/share/icons/hicolor/${s}x${s}/apps"
    rsvg-convert -w "$s" -h "$s" "$SRC/public/icon.svg" \
      -o "$HOME/.local/share/icons/hicolor/${s}x${s}/apps/airwave.png"
  done
fi
install -Dm644 "$SRC/public/icon.svg" "$HOME/.local/share/icons/hicolor/scalable/apps/airwave.svg"
gtk-update-icon-cache -q -f -t "$HOME/.local/share/icons/hicolor" 2>/dev/null || true

echo "==> desktop entry"
sed "s|@HOME@|$HOME|g" "$SRC/packaging/airwave.desktop.in" \
  > "$HOME/.local/share/applications/airwave.desktop"
update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true

echo "==> systemd user service"
mkdir -p "$HOME/.config/systemd/user"
sed -e "s|@HOME@|$HOME|g" -e "s|@PORT@|$PORT|g" "$SRC/packaging/airwave.service.in" \
  > "$HOME/.config/systemd/user/airwave.service"
systemctl --user daemon-reload
systemctl --user enable --now airwave.service
systemctl --user restart airwave.service

printf '==> waiting for http://127.0.0.1:%s/ ' "$PORT"
for _ in $(seq 1 50); do
  if curl -sf -o /dev/null --max-time 1 "http://127.0.0.1:$PORT/"; then echo "ok"; break; fi
  sleep 0.2
done

case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *) echo "note: $BIN_DIR is not on your PATH — add it to use the 'airwave' command" ;;
esac

cat <<EOF

Airwave installed.
  launch:     airwave        (or pick "Airwave" in your app menu)
  url:        http://127.0.0.1:$PORT/
  update:     airwave --update
  uninstall:  $APP_DIR/uninstall.sh
EOF
