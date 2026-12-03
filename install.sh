#!/usr/bin/env bash
# Recomp installer for Linux and macOS.
# Checks Python, creates your account, can set up auto-start, then opens the app.
set -e
cd "$(dirname "$0")"

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
ask()  { local a; read -r -p "$1 [y/N] " a; [[ "$a" =~ ^[Yy] ]]; }

bold "Recomp installer"
echo

# 1. Python 3.9+ (the server uses only the standard library; nothing else to install)
if ! command -v python3 >/dev/null || ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))'; then
  echo "Recomp needs Python 3.9 or newer."
  case "$(uname -s)" in
    Darwin) echo "  Install it with:  brew install python   (or from https://www.python.org/downloads/)";;
    *)      echo "  Install it with your package manager, e.g.:  sudo apt install python3";;
  esac
  exit 1
fi
echo "Python:  $(python3 --version)"
command -v openssl >/dev/null && echo "OpenSSL: found (HTTPS on your home network)" \
                              || echo "OpenSSL: not found (optional: only needed for HTTPS on your home network)"
echo

# 2. Your account
mkdir -p data/users
if [ -n "$(ls -A data/users 2>/dev/null)" ]; then
  echo "Existing accounts found in data/users; keeping them."
else
  read -r -p "Your name (for your account): " NAME
  NAME="${NAME:-Me}"
  python3 server.py --create-account "$NAME" --admin >/dev/null
  echo "Created the account \"$NAME\". Your personal links are saved in data/links.txt (keep them private)."
fi
chmod +x run.sh scripts/*.sh tools/*.py 2>/dev/null || true
echo

# 3. Auto-start (Linux with systemd)
AUTO=0
if [ "$(uname -s)" = "Linux" ] && command -v systemctl >/dev/null && systemctl --user status >/dev/null 2>&1; then
  if ask "Start Recomp automatically when you log in?"; then
    scripts/autostart_linux.sh && AUTO=1
  fi
fi
echo

# 4. Open it
open_url() { if command -v xdg-open >/dev/null; then xdg-open "$1" >/dev/null 2>&1 & elif command -v open >/dev/null; then open "$1"; fi; }
if [ "$AUTO" = 1 ]; then
  sleep 2
  open_url "$(python3 server.py --local-link)"
  bold "Done. Recomp is running in the background and opened in your browser."
  echo "Later: open data/links.txt for your links, or run ./run.sh"
else
  bold "Done. Starting Recomp now; it opens in your browser. Press Ctrl+C to stop."
  echo "Next time, run ./run.sh"
  echo
  exec python3 server.py --open
fi
