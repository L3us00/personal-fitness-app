#!/usr/bin/env bash
# Start Recomp automatically when you log in (Linux, systemd user service; no sudo needed).
# Undo:  systemctl --user disable --now recomp && rm ~/.config/systemd/user/recomp.service
set -e
DIR="$(cd "$(dirname "$0")/.." && pwd)"
PY="$(command -v python3)"
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/recomp.service <<UNIT
[Unit]
Description=Recomp body-recomposition web app
After=network-online.target

[Service]
WorkingDirectory=$DIR
ExecStart=$PY $DIR/server.py
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now recomp.service
echo "Recomp will now start automatically when you log in."
echo "To keep it running while you are logged out:  sudo loginctl enable-linger $USER"
