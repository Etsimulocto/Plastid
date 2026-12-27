#!/usr/bin/env python3
"""Windows Plastid host. Full app, Web Serial, no Pi or automatic COM access."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import sys
import threading
import webbrowser

ROOT = Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        print("[Plastid PC] " + fmt % args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path == "/":
            self.send_response(302)
            self.send_header("Location", "/plastid_lab.html")
            self.end_headers()
            return
        return super().do_GET()

def main():
    parser = argparse.ArgumentParser(description="Run the full Plastid Lab on Windows")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    if not (ROOT / "plastid_lab.html").is_file():
        print("Full Plastid app missing: plastid_lab.html")
        return 1
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except OSError as exc:
        print(f"Cannot start Plastid on port {args.port}: {exc}")
        print("Close any other Plastid server or SSH tunnel using that port.")
        return 1
    url = f"http://127.0.0.1:{args.port}/plastid_lab.html"
    print(f"Plastid PC ready: {url}")
    print("Uses Edge / Chrome Web Serial. No COM port opens automatically.")
    print("HappyJarz is separate: identify the correct ESP32 before selecting a port.")
    print("No firmware flashing. Stop with Ctrl+C.")
    threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0

if __name__ == "__main__":
    sys.exit(main())
