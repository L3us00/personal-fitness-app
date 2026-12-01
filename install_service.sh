#!/usr/bin/env bash
# Install Recomp as a systemd *user* service so it starts automatically when you log in.
# Undo with:  systemctl --user disable --now recomp && rm ~/.config/systemd/user/recomp.service
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/recomp.service <<UNIT
[Unit]
Description=Recomp body-recomposition web app
After=network-online.target

[Service]
WorkingDirectory=$DIR
ExecStart=/usr/bin/python3 $DIR/server.py
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now recomp.service
echo
echo "Recomp service installed and started."
echo "Tip: to keep it running while you're logged out:  sudo loginctl enable-linger $USER"
systemctl --user --no-pager status recomp.service | head -5
