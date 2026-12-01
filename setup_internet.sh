#!/usr/bin/env bash
# Make Recomp reachable from anywhere (mobile data, any Wi-Fi) through a free Cloudflare tunnel.
# - Downloads Cloudflare's official `cloudflared` into ./bin (no sudo, nothing installed system-wide)
# - The server starts the tunnel automatically and prints your personal links (also saved in data/links.txt)
# Turn it off any time: delete ./bin/cloudflared, or run the server with --no-tunnel.
set -e
cd "$(dirname "$0")"
mkdir -p bin

case "$(uname -m)" in
  x86_64|amd64) ARCH=amd64 ;;
  aarch64|arm64) ARCH=arm64 ;;
  armv7l|armhf) ARCH=arm ;;
  *) echo "Unsupported CPU: $(uname -m)"; exit 1 ;;
esac

if [ ! -x bin/cloudflared ]; then
  echo "Downloading cloudflared ($ARCH) from github.com/cloudflare/cloudflared …"
  curl -fL --progress-bar -o bin/cloudflared.tmp \
    "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-$ARCH"
  chmod +x bin/cloudflared.tmp && mv bin/cloudflared.tmp bin/cloudflared
fi
bin/cloudflared --version

echo
if systemctl --user is-enabled recomp.service >/dev/null 2>&1; then
  systemctl --user restart recomp.service
  echo "Restarted the Recomp service. Waiting for the public address…"
else
  pkill -f "python3 .*server.py" 2>/dev/null || true
  nohup python3 server.py > data/server.log 2>&1 &
  echo "Started Recomp in the background (log: data/server.log). Waiting for the public address…"
  echo "Tip: run ./install_service.sh so it also starts automatically after a reboot."
fi

for i in $(seq 1 30); do
  sleep 2
  if grep -q "Anywhere (internet)" data/links.txt 2>/dev/null; then
    echo; cat data/links.txt; exit 0
  fi
done
echo "Tunnel is still starting — run:  python3 server.py --links   in a minute."
