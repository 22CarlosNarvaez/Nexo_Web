"""Servidor local del sitio Nexo con compresión y caché.

Uso:

    python3 server.py [puerto]        # por defecto, 8000

Se usa solo para desarrollo y para medir Lighthouse en las mismas condiciones
en que se publicaría el sitio (HTTP/1.1, gzip y caché de larga duración).
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import gzip
import sys

ROOT = Path(__file__).resolve().parent
COMPRESSIBLE = {
    "text/html",
    "text/css",
    "text/plain",
    "text/markdown",
    "application/javascript",
    "text/javascript",
    "application/json",
    "image/svg+xml",
}


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        if getattr(self, "_nexo_compress", False):
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        self.send_header("Cache-Control", getattr(self, "_nexo_cache", "no-cache"))
        super().end_headers()

    def do_GET(self):
        self._nexo_compress = False
        self._nexo_cache = "no-cache"
        if self.path.startswith("/assets/"):
            self._nexo_cache = "public, max-age=31536000, immutable"
        accepts_gzip = "gzip" in self.headers.get("Accept-Encoding", "").lower()
        if accepts_gzip:
            original = self.send_header

            def send_header(key, value):
                if key.lower() == "content-type":
                    self._nexo_type = value.split(";")[0].strip().lower()
                original(key, value)

            self.send_header = send_header
        try:
            return super().do_GET()
        finally:
            if accepts_gzip:
                self.send_header = original

    def send_head(self):
        path = self.translate_path(self.path)
        if Path(path).is_file() and getattr(self, "_nexo_type", "") not in COMPRESSIBLE:
            self._nexo_type = self.guess_type(path).split(";")[0].strip().lower()
        if Path(path).is_file() and self._nexo_type in COMPRESSIBLE:
            body = Path(path).read_bytes()
            if len(body) > 1024:
                compressed = gzip.compress(body, compresslevel=6)
                self._nexo_compress = True
                self.send_response(200)
                self.send_header("Content-Type", self.guess_type(path))
                self.send_header("Content-Length", str(len(compressed)))
                self.end_headers()
                self.wfile.write(compressed)
                return None
        return super().send_head()

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Sitio Nexo en http://127.0.0.1:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
