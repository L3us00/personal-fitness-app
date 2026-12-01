#!/usr/bin/env bash
# Make Recomp reachable from anywhere through ngrok (works on networks that block Cloudflare's port 7844).
#
# 1. Sign up free at https://dashboard.ngrok.com/signup
# 2. Copy your authtoken:      https://dashboard.ngrok.com/get-started/your-authtoken
# 3. Claim your free domain:   https://dashboard.ngrok.com/domains   (looks like something.ngrok-free.app)
# 4. Run:   ./setup_ngrok.sh <authtoken> <your-domain.ngrok-free.app>
#
# Your link then NEVER changes: https://<your-domain>/?u=<id>&k=<key>
set -e
cd "$(dirname "$0")"
TOKEN="$1"; DOMAIN="${2#https://}"; DOMAIN="${DOMAIN%/}"
if [ -z "$TOKEN" ]; then sed -n '2,10p' "$0"; exit 1; fi

case "$(uname -m)" in
  x86_64|amd64) ARCH=amd64 ;;
  aarch64|arm64) ARCH=arm64 ;;
  armv7l|armhf) ARCH=arm ;;
  *) echo "Unsupported CPU: $(uname -m)"; exit 1 ;;
esac

mkdir -p bin
if [ ! -x bin/ngrok ]; then
  echo "Downloading ngrok ($ARCH) …"
  curl -fL --progress-bar -o bin/ngrok.tgz "https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-$ARCH.tgz"
  tar -xzf bin/ngrok.tgz -C bin && rm bin/ngrok.tgz && chmod +x bin/ngrok
fi
bin/ngrok version

umask 077
python3 - "$TOKEN" "$DOMAIN" <<'PY'
import json, sys
json.dump({"provider": "ngrok", "authtoken": sys.argv[1], "domain": sys.argv[2]}, open("tunnel.json", "w"), indent=1)
PY
rm -f data/links.txt
echo "Saved tunnel.json (keep it private — it contains your ngrok token)."

if systemctl --user is-enabled recomp.service >/dev/null 2>&1; then
  systemctl --user restart recomp.service
else
  pkill -f "python3 .*server.py" 2>/dev/null || true
  pkill -f "bin/cloudflared" 2>/dev/null || true
  sleep 1
  nohup python3 server.py > data/server.log 2>&1 &
fi
echo "Waiting for ngrok to connect…"
for i in $(seq 1 30); do
  sleep 2
  if grep -q "Anywhere (internet)" data/links.txt 2>/dev/null; then echo; cat data/links.txt; exit 0; fi
done
echo "Not connected yet — check data/server.log, then run:  python3 server.py --links"
