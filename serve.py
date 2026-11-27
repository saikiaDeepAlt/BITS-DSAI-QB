"""Serve the Quiz Bank so your iPad (same Wi-Fi) can open it.

Usage:  python serve.py        then open the printed http://<ip>:8000 address on the iPad.
Windows may ask to allow Python through the firewall the first time - allow "Private networks".
"""
import http.server, os, socket, functools

PORT = 8000
ROOT = os.path.dirname(os.path.abspath(__file__))


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


if __name__ == "__main__":
    handler = functools.partial(NoCache, directory=ROOT)
    with http.server.ThreadingHTTPServer(("0.0.0.0", PORT), handler) as srv:
        print(f"Quiz Bank running.\n  On this PC : http://localhost:{PORT}\n  On iPad    : http://{lan_ip()}:{PORT}\nCtrl+C to stop.")
        srv.serve_forever()
