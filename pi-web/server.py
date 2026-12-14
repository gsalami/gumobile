"""Lokaler Test der GuOS-Oberfläche auf dem Pi. Kein Zugriff auf das Benutzerprofil."""
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent
EMU = ROOT.parent / "emulator-lokal"
PORT = 8792
HOSTS = {f"{host}:{PORT}" for host in ("localhost", "127.0.0.1")}
CAMERA = threading.Lock()


def ui():
    page = (EMU / "index.html").read_text(encoding="utf-8")
    # Keine externen Schriften laden. Der normale Emulator und die VM bleiben unverändert.
    page = re.sub(r'<link [^>]*href="https://fonts\.googleapis\.com[^>]*>', "", page)
    return page.replace("</head>", '<link rel="stylesheet" href="/pi.css">'
                        '<script src="/assistant.js"></script><script src="/pi.js"></script></head>')


def status():
    def read(path):
        return Path(path).read_text().strip("\0\n ")

    disk = shutil.disk_usage("/")
    mem = dict(re.findall(r"^(MemTotal|MemAvailable):\s+(\d+)", read("/proc/meminfo"), re.M))
    return {
        "host": socket.gethostname(),
        "model": read("/proc/device-tree/model").split(" Rev")[0],
        "os": re.search(r'^PRETTY_NAME="(.*)"', read("/etc/os-release"), re.M)[1],
        "uptime": int(float(read("/proc/uptime").split()[0])),
        "temperature": round(int(read("/sys/class/thermal/thermal_zone0/temp")) / 1000, 1),
        "free": round(disk.free / 2**30, 1),
        "memory": round(int(mem["MemAvailable"]) / 1024),
        "wifi": read("/sys/class/net/wlan0/operstate") == "up",
    }


def camera_command(live, rotation):
    common = ["--nopreview", "--rotation", str(rotation), "--output", "-"]
    if live:
        return ["rpicam-vid", "--codec", "mjpeg", "--width", "800", "--height", "450",
                "--framerate", "10", "--quality", "72", "--timeout", "120000",
                "--autofocus-mode", "continuous", *common]
    return ["rpicam-still", "--timeout", "1800", "--autofocus-mode", "auto",
            "--autofocus-on-capture", "--encoding", "jpg", "--quality", "95", *common]


class Handler(BaseHTTPRequestHandler):
    def headers_for(self, code, mime, length=None):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(self)")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob: data:; "
                         "connect-src 'self' http://127.0.0.1:8793; media-src blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                         "frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
        if length is not None:
            self.send_header("Content-Length", str(length))
        self.end_headers()

    def reply(self, body, mime="application/json", code=200):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.headers_for(code, mime, len(body))
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") not in HOSTS:
            return self.send_error(403)
        if self.path.split("?")[0] in ("/", "/index.html"):
            return self.reply(ui().encode(), "text/html; charset=utf-8")
        if self.path in ("/pi.js", "/pi.css", "/assistant.js"):
            mime = "text/javascript" if self.path.endswith("js") else "text/css"
            return self.reply((ROOT / self.path[1:]).read_bytes(), mime + "; charset=utf-8")
        if self.path == "/status":
            try:
                return self.reply(status())
            except (OSError, KeyError, ValueError, TypeError):
                return self.reply({"error": "Pi-Daten fehlen"}, code=503)
        if self.path == "/demo":
            return self.reply({k: json.loads((EMU / "beispieldaten" / (k + ".json")).read_bytes())
                               for k in ("kontakte", "mails", "signal")})
        if self.path == "/favicon.ico":
            return self.reply(b"", code=204)
        self.send_error(404)

    def do_POST(self):
        host = self.headers.get("Host")
        if (host not in HOSTS or self.headers.get("Origin") != "http://" + host
                or self.headers.get("X-GuOS") != "camera"):
            return self.send_error(403)
        match = re.fullmatch(r"/(live|photo)/(0|180)", self.path)
        if not match:
            return self.send_error(404)
        live = match[1] == "live"
        if not CAMERA.acquire(timeout=2):
            return self.reply({"error": "Kamera ist belegt."}, code=409)
        try:
            cmd = camera_command(live, match[2])
            if live:
                self.stream(cmd)
            else:
                data = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, timeout=15)
                if not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9"):
                    raise ValueError("JPEG")
                self.reply(data, "image/jpeg")
        except (ConnectionError, TimeoutError):
            pass
        except (OSError, subprocess.SubprocessError, ValueError):
            self.reply({"error": "Kamera antwortet nicht. Anschluss und Strom prüfen."}, code=503)
        finally:
            CAMERA.release()

    def stream(self, cmd):
        # Ein POST liefert aneinandergereihte JPEGs. Ende bei Tabwechsel, Abbruch oder nach 2 min.
        with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
            try:
                self.connection.settimeout(6)
                block = proc.stdout.read1(32768)
                if not block:
                    raise ValueError("Kein Bild")
                self.headers_for(200, "application/octet-stream")
                while block:
                    self.wfile.write(block)
                    block = proc.stdout.read1(32768)
            finally:
                if proc.poll() is None:
                    proc.terminate()
                    try:
                        proc.wait(2)
                    except subprocess.TimeoutExpired:
                        proc.kill()


if __name__ == "__main__":
    os.umask(0o077)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
