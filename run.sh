#!/usr/bin/env bash
# Run Recomp in this terminal and open it in the browser (Ctrl+C to stop).
cd "$(dirname "$0")"
command -v python3 >/dev/null || { echo "Python 3 is not installed. Run ./install.sh first."; exit 1; }
exec python3 server.py --open "$@"
