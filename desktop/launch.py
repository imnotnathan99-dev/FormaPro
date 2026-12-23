"""Start Forma Desktop locally. No external packages required."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import webbrowser

ROOT = Path(__file__).resolve().parent
HOST = '127.0.0.1:48141'
URL = 'http://' + HOST
PAGES = {
    '/': ('text/html; charset=utf-8', (ROOT / 'index.html').read_bytes()),
    '/icon.webp': ('image/webp', (ROOT / '../assets/forma.webp').read_bytes()),
    '/login.js': ('text/javascript', (ROOT / 'login.js').read_bytes()),
    '/sw.js': ('text/javascript', (ROOT / 'sw.js').read_bytes()),
    '/desktop': ('application/json', json.dumps({
        'js': '\n'.join((ROOT / name).read_text(encoding='utf-8')
                        for name in ['dock.js', 'studio.js']),
        'css': (ROOT / 'studio.css').read_text(encoding='utf-8')
    }).encode())
}


class LocalStudio(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if (self.headers.get('Host') != HOST or
                self.headers.get('Origin', URL) != URL or
                self.headers.get('Sec-Fetch-Site') in ('cross-site', 'same-site')):
            self.send_error(403)
            return
        if self.path not in PAGES:
            self.send_error(404)
            return
        mime, data = PAGES[self.path]
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'SAMEORIGIN')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 48141), LocalStudio) as server:
        print('Forma Desktop  |  ' + URL)
        print('Keep this window open while editing. Press Ctrl+C to stop.')
        webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
