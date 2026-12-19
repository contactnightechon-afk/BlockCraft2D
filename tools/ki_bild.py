"""KI-Bilder für Musterbögen und Konzeptblätter (OpenAI gpt-image), BlockCraft: A Pocket Adventure.
  python tools/ki_bild.py auftraege.json        → je Auftrag art/gen/<name>.png, Kosten nach art/gen/_kosten.log
Auftrag (JSON-Liste): {"name": "...", "prompt": "...", "ref": ["pfad.png", ...] (optional, dann Bild-Bearbeitung mit Vorlage),
                       "size": "1536x1024" | "1024x1024", "quality": "low" | "medium" | "high"}
Der Schlüssel kommt NUR aus der Umgebungsvariable OPENAI_API_KEY und NIE in eine Projektdatei.
Baut nichts ins Spiel ein – assets/ bleibt unberührt."""
import os, sys, json, base64, uuid, time, mimetypes, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN = os.path.join(BASE, 'art', 'gen')
LOG = os.path.join(GEN, '_kosten.log')
MODEL = os.environ.get('KI_MODEL', 'gpt-image-2.6-flare')


def multipart(fields, files):
    b = uuid.uuid4().hex; out = []
    for k, v in fields.items():
        out += [f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()]
    for k, p in files:
        mt = mimetypes.guess_type(p)[0] or 'image/png'
        with open(p, 'rb') as f: data = f.read()
        out += [f'--{b}\r\nContent-Disposition: form-data; name="{k}"; filename="{os.path.basename(p)}"\r\nContent-Type: {mt}\r\n\r\n'.encode(), data, b'\r\n']
    out.append(f'--{b}--\r\n'.encode())
    return b''.join(out), 'multipart/form-data; boundary=' + b


def one(job, key):
    name, size, q = job['name'], job.get('size', '1024x1024'), job.get('quality', 'medium')
    dst = os.path.join(GEN, name + '.png')
    if os.path.exists(dst) and not job.get('force'): return name + ': schon da'
    refs = [os.path.join(BASE, r) if not os.path.isabs(r) else r for r in job.get('ref', [])]
    for attempt in range(3):
        try:
            if refs:
                body, ct = multipart({'model': MODEL, 'prompt': job['prompt'], 'size': size, 'quality': q, 'n': '1'}, [('image[]', r) for r in refs])
                rq = urllib.request.Request('https://api.openai.com/v1/images/edits', data=body, headers={'Authorization': 'Bearer ' + key, 'Content-Type': ct})
            else:
                body = json.dumps({'model': MODEL, 'prompt': job['prompt'], 'size': size, 'quality': q, 'output_format': 'png', 'n': 1}).encode()
                rq = urllib.request.Request('https://api.openai.com/v1/images/generations', data=body, headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
            with urllib.request.urlopen(rq, timeout=600) as r: d = json.load(r)
            with open(dst, 'wb') as f: f.write(base64.b64decode(d['data'][0]['b64_json']))
            u = d.get('usage', {})
            with open(LOG, 'a', encoding='utf-8') as f: f.write(f"{time.strftime('%Y-%m-%dT%H:%M:%S')} {name}.png {q} {size} out={u.get('output_tokens')} in={u.get('input_tokens')}\n")
            return name + ': ok'
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='replace')[:300]
            if e.code in (429, 500, 502, 503) and attempt < 2: time.sleep(8 * (attempt + 1)); continue
            return f'{name}: FEHLER {e.code} {msg}'
        except Exception as e:
            if attempt < 2: time.sleep(5); continue
            return f'{name}: FEHLER {e}'


def main():
    key = os.environ.get('OPENAI_API_KEY')
    if not key: sys.exit('OPENAI_API_KEY fehlt (nur als Umgebungsvariable setzen)')
    jobs = json.load(open(sys.argv[1], encoding='utf-8')); os.makedirs(GEN, exist_ok=True)
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(lambda j: one(j, key), jobs): print(r, flush=True)


if __name__ == '__main__': main()
