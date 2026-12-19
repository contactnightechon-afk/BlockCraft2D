# BlockCraft 2D – kleiner Entwicklungs-Server
# Dient den Ordner Downloads\blockcraft_0.8 (Blockcraft unter /blockcraft_0.8/, das 2D-Spiel unter /blockcraft2d/)
# und nimmt Exporte an: POST /__save/<pfad>  (Body = Text, oder "data:...;base64," für Binärdateien)
# → schreibt nach blockcraft2d/<pfad>. Nur innerhalb von blockcraft2d.
import base64, http.server, os, sys

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(GAME)
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8871


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods', 'POST, GET')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    def do_POST(self):
        if not self.path.startswith('/__save/'):
            self.send_error(404); return
        rel = self.path[len('/__save/'):].split('?')[0]
        dst = os.path.normpath(os.path.join(GAME, rel))
        if not dst.startswith(GAME + os.sep):
            self.send_error(403); return
        n = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(n)
        if body[:5] == b'data:':
            body = base64.b64decode(body.split(b',', 1)[1])
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, 'wb') as f:
            f.write(body)
        self.send_response(200); self.end_headers()
        self.wfile.write(('ok %d bytes -> %s' % (len(body), rel)).encode())

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
