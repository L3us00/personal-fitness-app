#!/usr/bin/env bash
# Run Recomp in the foreground (Ctrl+C to stop).
cd "$(dirname "$0")" && exec python3 server.py "$@"
