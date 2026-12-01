#!/usr/bin/env bash
# Restart Recomp (server + internet tunnel) in the background. Log: data/server.log
cd "$(dirname "$0")"
if systemctl --user is-enabled recomp.service >/dev/null 2>&1; then
  systemctl --user restart recomp.service
else
  pkill -f "python3 server.py" 2>/dev/null
  pkill -f "$(pwd)/bin/ngrok" 2>/dev/null
  pkill -f "$(pwd)/bin/cloudflared" 2>/dev/null
  sleep 1
  nohup python3 server.py > data/server.log 2>&1 &
fi
for i in $(seq 1 30); do
  sleep 1
  grep -q "tunnel connected" data/server.log 2>/dev/null && break
done
grep -E "\[internet\]" data/server.log | tail -2
echo "Links: python3 server.py --links"
