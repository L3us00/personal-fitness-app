#!/usr/bin/env python3
"""
Optional: make Recomp reachable from anywhere (mobile data, other Wi-Fi) through a tunnel.
Works on Windows, macOS and Linux. Downloads the official tunnel program into ./bin
(nothing is installed system-wide) and writes ./tunnel.json. Restart Recomp afterwards.

  ngrok (recommended: free permanent address, uses normal port 443)
    1. Sign up free:          https://dashboard.ngrok.com/signup
    2. Copy your authtoken:   https://dashboard.ngrok.com/get-started/your-authtoken
    3. Claim a free domain:   https://dashboard.ngrok.com/domains
    4. python3 tools/setup_tunnel.py ngrok <authtoken> <your-domain.ngrok-free.app>

  Cloudflare quick tunnel (no account; random address that changes on every restart)
    python3 tools/setup_tunnel.py cloudflare

On Windows, type `py` instead of `python3`.
"""
import io
import json
import os
import platform
import shutil
import stat
import sys
import tarfile
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIN = os.path.join(ROOT, "bin")
CONF = os.path.join(ROOT, "tunnel.json")
EXE = ".exe" if os.name == "nt" else ""


def target():
    osname = {"Windows": "windows", "Darwin": "darwin", "Linux": "linux"}.get(platform.system())
    m = platform.machine().lower()
    arch = "amd64" if m in ("x86_64", "amd64") else "arm64" if m in ("aarch64", "arm64") else "arm" if m.startswith("arm") else None
    if not osname or not arch:
        sys.exit(f"Unsupported system: {platform.system()} {platform.machine()}")
    return osname, arch


def download(url):
    print(f"Downloading {url.rsplit('/', 1)[-1]} …", flush=True)
    req = urllib.request.Request(url, headers={"User-Agent": "recomp-setup"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def save_exe(data, name):
    os.makedirs(BIN, exist_ok=True)
    path = os.path.join(BIN, name + EXE)
    tmp = path + ".tmp"
    with open(tmp, "wb") as fh:
        fh.write(data)
    os.chmod(tmp, os.stat(tmp).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    os.replace(tmp, path)
    print(f"Saved {os.path.relpath(path, ROOT)}")
    return path


def extract_one(blob, kind, name):
    """Pull the single program `name` out of a .zip or .tgz download."""
    if kind == "zip":
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            member = next(n for n in z.namelist() if os.path.basename(n) in (name, name + ".exe"))
            return z.read(member)
    with tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz") as t:
        member = next(m for m in t.getmembers() if m.isfile() and os.path.basename(m.name) == name)
        return t.extractfile(member).read()


def get_ngrok():
    osname, arch = target()
    kind = "tgz" if osname == "linux" else "zip"
    url = f"https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-{osname}-{arch}.{kind}"
    return save_exe(extract_one(download(url), kind, "ngrok"), "ngrok")


def get_cloudflared():
    osname, arch = target()
    base = "https://github.com/cloudflare/cloudflared/releases/latest/download/"
    if osname == "darwin":
        return save_exe(extract_one(download(f"{base}cloudflared-darwin-{arch}.tgz"), "tgz", "cloudflared"), "cloudflared")
    return save_exe(download(f"{base}cloudflared-{osname}-{arch}{EXE}"), "cloudflared")


def write_conf(obj):
    if os.path.exists(CONF):
        shutil.copyfile(CONF, CONF + ".bak")
    fd = os.open(CONF, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, indent=1)
    links = os.path.join(ROOT, "data", "links.txt")
    if os.path.exists(links):
        os.remove(links)   # old public address; the server writes a fresh one


def main():
    args = sys.argv[1:]
    if not args or args[0] not in ("ngrok", "cloudflare"):
        print(__doc__)
        sys.exit(1)
    if args[0] == "ngrok":
        if len(args) < 2:
            sys.exit("Usage: setup_tunnel.py ngrok <authtoken> [<your-domain.ngrok-free.app>]")
        get_ngrok()
        conf = {"provider": "ngrok", "authtoken": args[1]}
        if len(args) > 2:
            conf["domain"] = args[2].replace("https://", "").strip("/")
        write_conf(conf)
        print("Saved tunnel.json. Keep it private: it contains your ngrok token.")
    else:
        get_cloudflared()
        write_conf({"provider": "quick"})
        print("Saved tunnel.json (Cloudflare quick tunnel).")
        print("Note: some networks block Cloudflare's port 7844. If it never connects, use ngrok instead.")
    print("\nRestart Recomp. The public links appear in data/links.txt once the tunnel connects.")


if __name__ == "__main__":
    main()
