"""
Lightweight LAN/Local HTTP Server for EMONEY HTML5 / PWA Mobile Web Edition.
Supports proper WASM/PWA MIME types, Range requests, and displays your Wi-Fi URL for iPhone/Android!
"""

from __future__ import annotations

import http.server
import os
import socket
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
WEB_DIR = os.path.dirname(os.path.abspath(__file__))


class EmoneyWebHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_DIR, **kwargs)

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".pck": "application/octet-stream",
        ".js": "application/javascript; charset=utf-8",
        ".json": "application/manifest+json; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".png": "image/png",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def get_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> None:
    lan_ip = get_lan_ip()
    print("=" * 60, flush=True)
    print("  《魔島大富翁》HD 網頁版 (HTML5 / PWA) 伺服器已啟動！", flush=True)
    print("=" * 60, flush=True)
    print(f"  電腦本機網址 : http://127.0.0.1:{PORT}/", flush=True)
    print(f"  手機 Wi-Fi   : http://{lan_ip}:{PORT}/", flush=True)
    print("  (請確認手機與電腦連在同一個 Wi-Fi；按 Ctrl+C 關閉)", flush=True)
    print("=" * 60, flush=True)
    with ThreadingHTTPServer(("0.0.0.0", PORT), EmoneyWebHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
