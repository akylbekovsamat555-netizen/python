"""Serve the local Python Lab and open it in the default browser."""

import argparse
import functools
import http.client
import os
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer


PROJECT_ROOT = Path(__file__).resolve().parent
WEB_ROOT = PROJECT_ROOT / "web" if (PROJECT_ROOT / "web" / "index.html").is_file() else PROJECT_ROOT
SIGNATURE = b"python-lab-kg"


class CourseHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript",
        ".mjs": "application/javascript",
        ".wasm": "application/wasm",
    }

    def do_GET(self):
        if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
            self.send_error(400)
            return
        if self.path == "/healthz":
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(SIGNATURE)
            return
        super().do_GET()

    def send_head(self):
        target = Path(self.translate_path(self.path)).relative_to(WEB_ROOT)
        if any(part.startswith(".") for part in target.parts):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; "
            "frame-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
        )
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def log_message(self, format, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)


def already_running(port):
    client = http.client.HTTPConnection("127.0.0.1", port, timeout=1)
    try:
        client.request("GET", "/healthz")
        response = client.getresponse()
        return response.status == 200 and response.read(len(SIGNATURE) + 1) == SIGNATURE
    except (OSError, http.client.HTTPException):
        return False
    finally:
        client.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    options = parser.parse_args()
    url = f"http://127.0.0.1:{options.port}/"
    handler = functools.partial(CourseHandler, directory=os.fspath(WEB_ROOT))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", options.port), handler)
    except OSError as error:
        if not already_running(options.port):
            parser.exit(1, f"Port {options.port} is unavailable. Use --port to choose another. {error}\n")
        if not options.no_browser:
            webbrowser.open(url)
        return
    with server:
        print(f"Python Lab: {url}", flush=True)
        print("Keep this window open while studying. Press Ctrl+C to stop.", flush=True)
        if not options.no_browser:
            browser = Timer(0.2, webbrowser.open, [url])
            browser.daemon = True
            browser.start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
