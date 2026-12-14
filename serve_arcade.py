"""
Local Web Server for Classic Remake Collection (EMONEY + REKO3).
Double-click start_local_arcade.bat or run: python serve_arcade.py [port]
"""

from __future__ import annotations

import http.server
import os
import socket
import socketserver
import sys
import threading
import webbrowser

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))


class ArcadeWebHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".pck": "application/octet-stream",
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".png": "image/png",
        ".svg": "image/svg+xml",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def get_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def create_server(preferred_port: int) -> tuple[ThreadingHTTPServer, int]:
    for port in range(preferred_port, preferred_port + 20):
        try:
            httpd = ThreadingHTTPServer(("0.0.0.0", port), ArcadeWebHandler)
            return httpd, port
        except OSError:
            continue
    raise RuntimeError(f"找不到可用的埠號（嘗試範圍 {preferred_port}-{preferred_port + 19}）。")


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--no-open"]
    auto_open = "--no-open" not in sys.argv[1:]
    preferred_port = int(args[0]) if args else 8080

    httpd, port = create_server(preferred_port)
    lan_ip = get_lan_ip()
    local_url = f"http://127.0.0.1:{port}/"
    lan_url = f"http://{lan_ip}:{port}/"

    print("=" * 62, flush=True)
    print("  經典重製遊戲館（EMONEY + REKO3）本機測試伺服器已啟動！", flush=True)
    print("=" * 62, flush=True)
    print(f"  電腦本機網址 : {local_url}", flush=True)
    print(f"  手機 Wi-Fi   : {lan_url}", flush=True)
    print("  (手機與電腦連同一個 Wi-Fi 即可測試；按 Ctrl+C 關閉伺服器)", flush=True)
    print("=" * 62, flush=True)

    if auto_open:
        threading.Timer(0.5, lambda: webbrowser.open(local_url)).start()

    with httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n伺服器已關閉。")


if __name__ == "__main__":
    main()
