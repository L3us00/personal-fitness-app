#!/usr/bin/env python3
"""
Recomp — personal body-recomposition web app server.

Zero dependencies (Python 3 standard library + the `openssl` CLI; optional `cloudflared`).

  * Serves the PWA in ./public
  * Accounts in ./data/users/<id>/ (state.json, daily backups, photos). Personal link: /?u=<id>&k=<secret key>
  * HTTP 8080 + HTTPS 8443 on the home network (self-made certificate in ./certs)
  * Internet access from anywhere via a Cloudflare tunnel when bin/cloudflared exists (./setup_internet.sh)

Usage:  python3 server.py [--links] [--create-account NAME] [--no-tunnel]
"""
import argparse
import base64
import datetime as dt
import hmac
import ipaddress
import json
import mimetypes
import os
import re
import shutil
import socket
import secrets
import ssl
import subprocess
import sys
import tempfile
import threading
import time
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote, parse_qs, quote

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(ROOT, "public")
DATA = os.path.join(ROOT, "data")
PHOTOS = os.path.join(DATA, "photos")
BACKUPS = os.path.join(DATA, "backups")
CERTS = os.path.join(ROOT, "certs")
STATE_FILE = os.path.join(DATA, "state.json")

MAX_BODY = 25 * 1024 * 1024  # 25 MB
state_lock = threading.Lock()

mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("image/svg+xml", ".svg")


# --------------------------------------------------------------------------- network / certs

def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))  # no packets are sent for UDP connect
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        out = subprocess.run(["hostname", "-I"], capture_output=True, text=True, timeout=3).stdout
        for ip in out.split():
            if re.match(r"^\d+\.\d+\.\d+\.\d+$", ip) and not ip.startswith(("172.17.", "172.18.", "172.19.", "172.2")):
                ips.add(ip)
    except Exception:
        pass
    return sorted(ips)


def primary_ip():
    ips = lan_ips()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return ips[0] if ips else "127.0.0.1"


def run(cmd):
    subprocess.run(cmd, check=True, capture_output=True)


def ensure_certs():
    """Create a local CA (once) and a server cert covering the current LAN IPs."""
    if not shutil.which("openssl"):
        return None
    os.makedirs(CERTS, exist_ok=True)
    ca_key, ca_crt = os.path.join(CERTS, "ca.key"), os.path.join(CERTS, "ca.crt")
    srv_key, srv_crt = os.path.join(CERTS, "server.key"), os.path.join(CERTS, "server.crt")
    san_file = os.path.join(CERTS, "san.txt")

    if not (os.path.exists(ca_key) and os.path.exists(ca_crt)):
        print("[certs] creating local certificate authority …")
        run(["openssl", "req", "-x509", "-new", "-nodes", "-newkey", "rsa:2048",
             "-keyout", ca_key, "-out", ca_crt, "-days", "3650", "-sha256",
             "-subj", "/CN=Recomp Local CA/O=Recomp Home Server",
             "-addext", "basicConstraints=critical,CA:TRUE",
             "-addext", "keyUsage=critical,keyCertSign,cRLSign"])
        os.chmod(ca_key, 0o600)
        for f in (srv_crt, san_file):
            if os.path.exists(f):
                os.remove(f)

    host = socket.gethostname()
    ips = set(lan_ips()) | {"127.0.0.1"}
    wanted = sorted([f"IP:{i}" for i in ips] + ["DNS:localhost", f"DNS:{host}", f"DNS:{host}.local"])
    have = open(san_file).read().split(",") if os.path.exists(san_file) else []

    if not os.path.exists(srv_crt) or not set(wanted).issubset(set(have)):
        print("[certs] issuing server certificate for:", ", ".join(wanted))
        with tempfile.TemporaryDirectory() as td:
            csr = os.path.join(td, "server.csr")
            ext = os.path.join(td, "ext.cnf")
            with open(ext, "w") as fh:
                fh.write("basicConstraints=CA:FALSE\n"
                         "keyUsage=critical,digitalSignature,keyEncipherment\n"
                         "extendedKeyUsage=serverAuth\n"
                         f"subjectAltName={','.join(wanted)}\n")
            run(["openssl", "req", "-new", "-nodes", "-newkey", "rsa:2048",
                 "-keyout", srv_key, "-out", csr, "-subj", f"/CN={host}.local"])
            run(["openssl", "x509", "-req", "-in", csr, "-CA", ca_crt, "-CAkey", ca_key,
                 "-CAcreateserial", "-out", srv_crt, "-days", "800", "-sha256", "-extfile", ext])
        os.chmod(srv_key, 0o600)
        with open(san_file, "w") as fh:
            fh.write(",".join(wanted))
    return srv_crt, srv_key


# --------------------------------------------------------------------------- storage (per account)
# Each account lives in data/users/<slug>/ : state.json, account.json, backups/, photos/
USERS = os.path.join(DATA, "users")
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")


def slugify(name):
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s[:40] or "me"


def user_paths(slug):
    """Return (state_file, photos_dir, backups_dir). slug=None -> legacy single-user files."""
    base = os.path.join(USERS, slug) if slug else DATA
    return os.path.join(base, "state.json"), os.path.join(base, "photos"), os.path.join(base, "backups")


def read_account(slug):
    f = os.path.join(USERS, slug, "account.json")
    if not os.path.exists(f):
        return None
    with open(f, encoding="utf-8") as fh:
        return json.load(fh)


def create_account(name, invited_by=None):
    """Create (or return existing) account for a display name. Returns (slug, created)."""
    slug = slugify(name)
    if read_account(slug):
        return slug, False
    if slug in {"api", "admin", "photos"}:
        slug += "-1"
    os.makedirs(os.path.join(USERS, slug, "photos"), exist_ok=True)
    with open(os.path.join(USERS, slug, "account.json"), "w", encoding="utf-8") as fh:
        json.dump({"name": name, "slug": slug, "created": dt.datetime.now().isoformat(timespec="seconds"),
                   "invitedBy": invited_by, "key": secrets.token_urlsafe(18)}, fh, ensure_ascii=False)
    state_file = user_paths(slug)[0]
    if not os.path.exists(state_file):
        # seed: profile name only; the app fills in all programme defaults
        with open(state_file, "w", encoding="utf-8") as fh:
            json.dump({"version": 1, "updatedAt": 1, "profile": {"name": name}}, fh, ensure_ascii=False)
    return slug, True


def read_state(slug=None):
    f = user_paths(slug)[0]
    if not os.path.exists(f):
        return {}
    with open(f, "r", encoding="utf-8") as fh:
        return json.load(fh)


def write_state(obj, slug=None):
    state_file, _, backups = user_paths(slug)
    os.makedirs(backups, exist_ok=True)
    tmp = state_file + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, state_file)
    # one backup per day, keep the last 60
    shutil.copyfile(state_file, os.path.join(backups, f"state-{dt.date.today().isoformat()}.json"))
    files = sorted(f for f in os.listdir(backups) if f.startswith("state-"))
    for old in files[:-60]:
        os.remove(os.path.join(backups, old))


# --------------------------------------------------------------------------- access keys + public URL

def ensure_key(slug):
    """Every account has a secret key; the personal link is ?u=<slug>&k=<key>."""
    acc = read_account(slug)
    if acc is None:
        return None
    if not acc.get("key"):
        acc["key"] = secrets.token_urlsafe(18)
        with open(os.path.join(USERS, slug, "account.json"), "w", encoding="utf-8") as fh:
            json.dump(acc, fh, ensure_ascii=False)
    return acc["key"]


def all_accounts():
    if not os.path.isdir(USERS):
        return []
    out = []
    for slug in sorted(os.listdir(USERS)):
        acc = read_account(slug)
        if acc:
            out.append({**acc, "key": ensure_key(slug)})
    return out


PUBLIC_URL = {"url": None}           # set by the tunnel thread or tunnel.json
TUNNEL_CONF = os.path.join(ROOT, "tunnel.json")
LINKS_FILE = os.path.join(DATA, "links.txt")


def personal_link(acc, base):
    return f"{base.rstrip('/')}/?u={acc['slug']}&k={acc['key']}"


def write_links(http_port, https_port):
    ip = primary_ip()
    lines = ["Recomp personal links (keep private: anyone with a link can open that account)", ""]
    for acc in all_accounts():
        lines.append(f"{acc['name']}")
        if PUBLIC_URL["url"]:
            lines.append(f"  Anywhere (internet): {personal_link(acc, PUBLIC_URL['url'])}")
        lines.append(f"  Home Wi-Fi (HTTPS):  {personal_link(acc, f'https://{ip}:{https_port}')}")
        lines.append("")
    os.makedirs(DATA, exist_ok=True)
    with open(LINKS_FILE, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    return "\n".join(lines)


# --------------------------------------------------------------------------- HTTP handler

PROXY_HEADERS = ("Cf-Connecting-Ip", "Cf-Ray", "X-Forwarded-For", "X-Forwarded-Host", "Forwarded", "Tailscale-Funnel-Request", "Ngrok-Trace-Id")


class Handler(SimpleHTTPRequestHandler):
    server_version = "Recomp/1.1"

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=PUBLIC, **kw)

    def log_message(self, fmt, *args):
        if "/api/" in (self.path or "") and self.command != "GET":
            msg = re.sub(r"([?&]k=)[^&\s]+", r"\1***", fmt % args)  # never log keys
            sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), msg))

    def list_directory(self, path):  # no folder listings
        self.send_error(404)
        return None

    def end_headers(self):
        path = urlparse(self.path).path
        if path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        elif path.startswith("/photos/"):
            self.send_header("Cache-Control", "private, max-age=604800")
        elif path.startswith(("/img/", "/icons/", "/data/")):
            self.send_header("Cache-Control", "public, max-age=604800")
        else:  # app code: always revalidate (cheap 304s) so updates show up immediately
            self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")   # keys in the URL never leak to other sites
        self.send_header("X-Frame-Options", "DENY")
        super().end_headers()

    # -- helpers
    def direct_local(self):
        """True only for direct connections from this PC or the home network (not via a tunnel)."""
        if any(self.headers.get(h) for h in PROXY_HEADERS):
            return False
        try:
            ip = ipaddress.ip_address(self.client_address[0])
        except ValueError:
            return False
        return ip.is_private or ip.is_loopback

    def user(self):
        """Account slug from ?u=<slug>&k=<key>. None = legacy single-user mode (home network only)."""
        q = parse_qs(urlparse(self.path).query)
        u = q.get("u", [""])[0].strip().lower()
        k = q.get("k", [""])[0].strip()
        if not u:
            if self.direct_local():
                return None
            raise PermissionError("personal link required")
        key = ensure_key(u) if SLUG_RE.match(u) else None
        if not key or not hmac.compare_digest(k, key):
            raise PermissionError("invalid or incomplete personal link")
        return u

    def is_admin(self, u):
        acc = read_account(u) if u else None
        return bool(acc and acc.get("admin"))

    def link_base(self):
        if PUBLIC_URL["url"]:
            return PUBLIC_URL["url"]
        return f"https://{primary_ip()}:{self.server.app_ports[1]}"

    def uq(self, u):
        return f"?u={u}&k={ensure_key(u)}" if u else ""

    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY:
            raise ValueError("body too large")
        return self.rfile.read(length) if length else b""

    def send_file(self, path, ctype):
        with open(path, "rb") as fh:
            data = fh.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    # -- routes
    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/ping":
            return self.send_json({"ok": True, "time": dt.datetime.now().isoformat()})
        if path == "/api/info":
            info = {"publicUrl": PUBLIC_URL["url"], "http": self.server.app_ports[0], "https": self.server.app_ports[1]}
            if self.direct_local():
                info.update({"ips": lan_ips(), "primary": primary_ip(), "local": True})
            return self.send_json(info)
        if path == "/manifest.webmanifest" and "u=" in (urlparse(self.path).query or ""):
            try:
                u = self.user()
            except PermissionError:
                u = None
            if u:
                with open(os.path.join(PUBLIC, "manifest.webmanifest"), encoding="utf-8") as fh:
                    man = json.load(fh)
                man["id"] = f"/?u={u}"
                man["start_url"] = f"./{self.uq(u)}#/today"
                for sc in man.get("shortcuts", []):
                    sc["url"] = sc["url"].replace("./#", f"./{self.uq(u)}#")
                body = json.dumps(man).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/manifest+json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        if path.startswith(("/api/state", "/api/photos", "/api/account", "/photos/")):  # (/api/accounts too)
            try:
                u = self.user()
            except PermissionError as e:
                return self.send_json({"error": str(e)}, 403)
            if path == "/api/account":
                acc = read_account(u) if u else None
                return self.send_json({"name": acc["name"], "slug": u, "admin": bool(acc.get("admin"))} if acc else {"name": None, "slug": None})
            if path == "/api/accounts":
                if not self.is_admin(u):
                    return self.send_json({"error": "admin only"}, 403)
                base = self.link_base()
                return self.send_json([{"name": a["name"], "slug": a["slug"], "admin": bool(a.get("admin")),
                                        "link": personal_link(a, base)} for a in all_accounts()])
            if path == "/api/state":
                with state_lock:
                    return self.send_json(read_state(u))
            if path == "/api/photos":
                photos_dir = user_paths(u)[1]
                os.makedirs(photos_dir, exist_ok=True)
                items = []
                for f in sorted(os.listdir(photos_dir), reverse=True):
                    if f.endswith(".jpg"):
                        meta_path = os.path.join(photos_dir, f[:-4] + ".json")
                        meta = {}
                        if os.path.exists(meta_path):
                            with open(meta_path) as fh:
                                meta = json.load(fh)
                        items.append({"name": f, "url": f"/photos/{f}{self.uq(u)}", **meta})
                return self.send_json(items)
            if path.startswith("/photos/"):
                name = os.path.basename(unquote(path))
                full = os.path.join(user_paths(u)[1], name)
                if re.match(r"^[\w\-]+\.jpg$", name) and os.path.exists(full):
                    return self.send_file(full, "image/jpeg")
                return self.send_error(404)
            return self.send_error(404)
        if path in ("/ca.crt", "/ca.pem"):
            ca = os.path.join(CERTS, "ca.crt")
            if os.path.exists(ca):
                with open(ca, "rb") as fh:
                    data = fh.read()
                self.send_response(200)
                self.send_header("Content-Type", "application/x-x509-ca-cert")
                self.send_header("Content-Disposition", 'attachment; filename="recomp-ca.crt"')
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            return self.send_error(404)
        if path.startswith("/api/"):
            return self.send_error(404)
        if path.startswith("/data/") and path.endswith(".json"):  # big food database: send pre-gzipped copy
            local = os.path.realpath(os.path.join(PUBLIC, path.lstrip("/")))
            if local.startswith(os.path.realpath(PUBLIC) + os.sep) and os.path.exists(local):
                gz = local + ".gz"
                use_gz = "gzip" in (self.headers.get("Accept-Encoding") or "") and os.path.exists(gz) \
                    and os.path.getmtime(gz) >= os.path.getmtime(local)
                with open(gz if use_gz else local, "rb") as fh:
                    data = fh.read()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                if use_gz:
                    self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            return self.send_error(404)
        # SPA: any unknown non-file route serves index.html
        local = os.path.join(PUBLIC, path.lstrip("/"))
        if path != "/" and not os.path.exists(local) and "." not in os.path.basename(path):
            self.path = "/index.html"
        return super().do_GET()

    def do_PUT(self):
        path = urlparse(self.path).path
        if path == "/api/state":
            try:
                u = self.user()
                obj = json.loads(self.read_body() or b"{}")
                if not isinstance(obj, dict):
                    raise ValueError("expected object")
            except PermissionError as e:
                return self.send_json({"error": str(e)}, 403)
            except Exception as e:
                return self.send_json({"error": str(e)}, 400)
            with state_lock:
                current = read_state(u)
                if current.get("updatedAt", 0) > obj.get("updatedAt", 0) and not self.headers.get("X-Force"):
                    return self.send_json({"error": "stale", "updatedAt": current.get("updatedAt")}, 409)
                write_state(obj, u)
            return self.send_json({"ok": True, "updatedAt": obj.get("updatedAt")})
        return self.send_error(404)

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/state":
            return self.do_PUT()
        if path == "/api/accounts":
            try:
                inviter = self.user() if "u=" in (urlparse(self.path).query or "") else None
            except PermissionError:
                inviter = None
            if not (self.direct_local() or self.is_admin(inviter)):
                return self.send_json({"error": "Only the app owner can invite people."}, 403)
            try:
                name = str(json.loads(self.read_body()).get("name", "")).strip()[:60]
                if not name:
                    raise ValueError("name required")
                slug, created = create_account(name, invited_by=inviter)
                acc = {**read_account(slug), "key": ensure_key(slug)}
                return self.send_json({"slug": slug, "key": acc["key"], "name": acc["name"], "created": created,
                                       "link": personal_link(acc, self.link_base())})
            except Exception as e:
                return self.send_json({"error": str(e)}, 400)
        if path == "/api/photos":
            try:
                u = self.user()
                photos_dir = user_paths(u)[1]
                obj = json.loads(self.read_body())
                m = re.match(r"^data:image/jpeg;base64,(.+)$", obj["dataUrl"])
                if not m:
                    raise ValueError("expected a JPEG data URL")
                raw = base64.b64decode(m.group(1))
                if not raw.startswith(b"\xff\xd8"):
                    raise ValueError("not a JPEG")
                date = re.sub(r"[^\d\-]", "", obj.get("date") or dt.date.today().isoformat())[:10]
                name = f"{date}_{dt.datetime.now().strftime('%H%M%S')}"
                os.makedirs(photos_dir, exist_ok=True)
                with open(os.path.join(photos_dir, name + ".jpg"), "wb") as fh:
                    fh.write(raw)
                meta = {"date": date, "pose": str(obj.get("pose", ""))[:40],
                        "note": str(obj.get("note", ""))[:300], "weight": obj.get("weight")}
                with open(os.path.join(photos_dir, name + ".json"), "w") as fh:
                    json.dump(meta, fh)
                return self.send_json({"ok": True, "name": name + ".jpg", "url": f"/photos/{name}.jpg{self.uq(u)}", **meta})
            except PermissionError as e:
                return self.send_json({"error": str(e)}, 403)
            except Exception as e:
                return self.send_json({"error": str(e)}, 400)
        return self.send_error(404)

    def do_DELETE(self):
        path = urlparse(self.path).path
        m = re.match(r"^/api/photos/([\w\-]+)\.jpg$", path)
        if m:
            try:
                photos_dir = user_paths(self.user())[1]
            except PermissionError as e:
                return self.send_json({"error": str(e)}, 403)
            for ext in (".jpg", ".json"):
                f = os.path.join(photos_dir, m.group(1) + ext)
                if os.path.exists(f):
                    os.remove(f)
            return self.send_json({"ok": True})
        return self.send_error(404)


# --------------------------------------------------------------------------- internet tunnel (Cloudflare)

def find_bin(name):
    local = os.path.join(ROOT, "bin", name)
    if os.path.isfile(local) and os.access(local, os.X_OK):
        return local
    return shutil.which(name)


def load_tunnel_conf():
    if os.path.exists(TUNNEL_CONF):
        with open(TUNNEL_CONF, encoding="utf-8") as fh:
            return json.load(fh)
    return {}


def set_public_url(url, http_port, https_port):
    if url and PUBLIC_URL["url"] != url:
        PUBLIC_URL["url"] = url
        print("\n  [internet] Public address: " + url, flush=True)
        print("  [internet] Personal links saved to data/links.txt\n", flush=True)
        write_links(http_port, https_port)


def run_tunnel(http_port, https_port):
    """Keep an internet tunnel open so the app is reachable from anywhere over valid HTTPS.

    tunnel.json chooses the provider:
      {"provider": "ngrok", "authtoken": "...", "domain": "your-name.ngrok-free.app"}   permanent free address, uses port 443
      {"provider": "cloudflare", "token": "...", "public_url": "https://..."}           Cloudflare named tunnel (own domain)
      (no file) -> Cloudflare quick tunnel: random *.trycloudflare.com, changes on restart, needs outbound port 7844
    """
    conf = load_tunnel_conf()
    provider = conf.get("provider") or ("cloudflare" if conf.get("token") else ("ngrok" if conf.get("authtoken") else "quick"))
    exe = find_bin("ngrok" if provider == "ngrok" else "cloudflared")
    if not exe:
        print(f"  [internet] {'ngrok' if provider == 'ngrok' else 'cloudflared'} not installed — see README (Use it from anywhere).", flush=True)
        return
    backoff = 5
    while True:
        env = dict(os.environ)
        if provider == "ngrok":
            env["NGROK_AUTHTOKEN"] = conf["authtoken"]
            cmd = [exe, "http", f"{http_port}", "--log", "stderr", "--log-format", "logfmt"]
            if conf.get("domain"):
                cmd += ["--url", "https://" + conf["domain"].replace("https://", "").strip("/")]
        elif provider == "cloudflare":
            cmd = [exe, "tunnel", "--no-autoupdate", "run", "--token", conf["token"]]
        else:
            cmd = [exe, "tunnel", "--no-autoupdate", "--url", f"http://localhost:{http_port}"]
        proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, env=env)
        for line in proc.stderr:
            if provider == "quick":
                m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line)
                if m:
                    set_public_url(m.group(0), http_port, https_port)
                if "Registered tunnel connection" in line:
                    print("  [internet] tunnel connected ✓", flush=True)
                    backoff = 5
            elif provider == "ngrok":
                m = re.search(r"url=(https://\S+)", line)
                if m and "started tunnel" in line:
                    set_public_url(m.group(1), http_port, https_port)
                    print("  [internet] tunnel connected ✓", flush=True)
                    backoff = 5
                elif "lvl=eror" in line or "ERR_NGROK" in line:
                    print("  [internet] ngrok: " + line.strip()[:300], flush=True)
            elif provider == "cloudflare" and "Registered tunnel connection" in line:
                set_public_url(conf.get("public_url"), http_port, https_port)
                backoff = 5
        proc.wait()
        print(f"  [internet] tunnel stopped (code {proc.returncode}); retrying in {backoff}s", flush=True)
        time.sleep(backoff)
        backoff = min(backoff * 2, 300)


# --------------------------------------------------------------------------- main

def serve(port, ports, ssl_ctx=None, host="0.0.0.0"):
    httpd = ThreadingHTTPServer((host, port), Handler)
    httpd.app_ports = ports
    if ssl_ctx:
        httpd.socket = ssl_ctx.wrap_socket(httpd.socket, server_side=True)
    httpd.serve_forever()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--http-port", type=int, default=int(os.environ.get("RECOMP_HTTP_PORT", 8080)))
    ap.add_argument("--https-port", type=int, default=int(os.environ.get("RECOMP_HTTPS_PORT", 8443)))
    ap.add_argument("--create-account", metavar="NAME", help="create an account and print its personal links, then exit")
    ap.add_argument("--links", action="store_true", help="print everyone's personal links, then exit")
    ap.add_argument("--make-admin", metavar="ID", help="let this account invite people from anywhere, then exit")
    ap.add_argument("--no-tunnel", action="store_true", help="don't open the internet tunnel")
    args = ap.parse_args()
    if os.path.exists(LINKS_FILE):  # remember last public address for --links
        m = re.search(r"Anywhere \(internet\): (https://[^/\s]+)", open(LINKS_FILE, encoding="utf-8").read())
        if m:
            PUBLIC_URL["url"] = m.group(1)
    if args.create_account:
        slug, created = create_account(args.create_account.strip())
        ensure_key(slug)
        print(("Created" if created else "Already exists") + f": {read_account(slug)['name']}\n")
        print(write_links(args.http_port, args.https_port))
        return
    if args.make_admin:
        acc = read_account(args.make_admin)
        if not acc:
            sys.exit("no such account: " + args.make_admin)
        acc["admin"] = True
        with open(os.path.join(USERS, args.make_admin, "account.json"), "w", encoding="utf-8") as fh:
            json.dump(acc, fh, ensure_ascii=False)
        print(f"{acc['name']} can now invite people.")
        return
    if args.links:
        print(write_links(args.http_port, args.https_port))
        return
    PUBLIC_URL["url"] = None
    os.makedirs(USERS, exist_ok=True)
    for acc in all_accounts():
        pass  # make sure every account has a key
    ports = (args.http_port, args.https_port)

    ssl_ctx = None
    try:
        pair = ensure_certs()
        if pair:
            ssl_ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ssl_ctx.load_cert_chain(*pair)
    except Exception as e:
        print("[certs] HTTPS disabled:", e)

    threads = [threading.Thread(target=serve, args=(args.http_port, ports), daemon=True)]
    if ssl_ctx:
        threads.append(threading.Thread(target=serve, args=(args.https_port, ports, ssl_ctx), daemon=True))
    if not args.no_tunnel:
        threads.append(threading.Thread(target=run_tunnel, args=(args.http_port, args.https_port), daemon=True))
    for t in threads:
        t.start()

    ip = primary_ip()
    print("\n  Recomp is running\n")
    print(f"  On this PC:        http://localhost:{args.http_port}")
    print(f"  Home Wi-Fi:        http://{ip}:{args.http_port}  ·  https://{ip}:{args.https_port}")
    print(f"  Personal links:    python3 server.py --links   (also in data/links.txt)\n", flush=True)
    write_links(args.http_port, args.https_port)
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        print("\nbye")


if __name__ == "__main__":
    main()
