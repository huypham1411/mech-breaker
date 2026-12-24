import http.server
import os
import sys
import webbrowser

ARGS = [a for a in sys.argv[1:] if a != "--open"]
PORT = int(ARGS[0]) if ARGS else 8780
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # the app fetches 24 model files at once
    allow_reuse_address = False  # on Windows, reuse would let two servers share the port silently


def start():
    """Use PORT, or the next free port when another program (or an older server) holds it."""
    for port in range(PORT, PORT + 1 if ARGS else PORT + 10):
        try:
            return Server(("127.0.0.1", port), QuietHandler)
        except OSError:
            print(f"Port {port} is busy", flush=True)
    sys.exit("No free port")


if __name__ == "__main__":
    with start() as httpd:
        url = f"http://127.0.0.1:{httpd.server_port}"
        print(f"Mech Breaker Studio running at {url}", flush=True)
        if "--open" in sys.argv:
            webbrowser.open(url)
        httpd.serve_forever()
