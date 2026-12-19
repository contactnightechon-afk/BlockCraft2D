"""KI-Bogen (art/gen/<name>.png, 4×4 Raster) → Spiel-Sprite (assets/sprites/<name>.png) + Eintrag in meta.json.
  python tools/backe_bogen.py mg_herz1:4::m mg_herz2:4 mg_raetsel:4::m mg_geoden:7:32:g
  name:f[:cell[:key[:CxR]]]  CxR = Raster (Standard 4x4); f = Quell-Pixel je Spiel-Pixel; cell = feste Zellgröße (dann wird das Motiv je Zelle unten mittig eingepasst,
  bei Bedarf kleiner); key = Schlüsselfarbe des Hintergrunds (g Grün, m Magenta, leer = nur Verlauf, d = dunkler Glühverlauf: Füllung folgt nur weichen Übergängen,
  auch ins Dunkle, und stoppt an der Umrisslinie – für Bögen, bei denen ChatGPT statt Grün einen glühenden Hintergrund gemalt hat).
Hintergrund: Flutfüllung von jedem Zellrand aus. Erkennt Schlüsselfarbe (reines Grün/Magenta) und auch weiche Verläufe
(gpt hält sich nicht immer an die Farbe); die dunkle Umrisslinie der Motive stoppt die Füllung.
Verkleinern wie tools/bake.html: je Block die häufigste Farbe, Block nur deckend, wenn ≥ 42 % der Quell-Pixel Motiv sind."""
import sys, os, json
from collections import deque
from PIL import Image

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DTOL = int(os.environ.get('DTOL', '16'))  # Toleranz für key d (Summe der Farbabstände zum Nachbarpixel)


def cutout(im, key, C=4, R=4):
    W, H = im.size; px = im.load(); bg = bytearray(W * H); cw, ch = W // C, H // R
    def keyish(c):
        r, g, b = c[:3]
        if key == 'g': return g - max(r, b) > 70
        if key == 'm': return min(r, b) - g > 70 and r > 150 and b > 150
        return False
    q = deque(); seed_all = key == 'd'
    for j in range(R):
        for i in range(C):
            x0, y0 = i * cw, j * ch
            for k in range(max(cw, ch)):
                for (x, y) in ((x0 + min(k, cw - 1), y0), (x0 + min(k, cw - 1), y0 + ch - 1), (x0, y0 + min(k, ch - 1)), (x0 + cw - 1, y0 + min(k, ch - 1))):
                    if not bg[y * W + x] and (not key or seed_all or keyish(px[x, y])): bg[y * W + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft(); c = px[x, y]
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if nx < 0 or ny < 0 or nx >= W or ny >= H or bg[ny * W + nx]: continue
            if key in ('', 'd') and (nx // cw != x // cw or ny // ch != y // ch): continue
            d = px[nx, ny]
            if key == 'd':
                if sum(abs(d[t] - c[t]) for t in range(3)) < DTOL and max(d[:3]) < 235: bg[ny * W + nx] = 1; q.append((nx, ny))
                continue
            if keyish(d) or (not key and sum(abs(d[t] - c[t]) for t in range(3)) < 22 and max(d[:3]) > 48):
                bg[ny * W + nx] = 1; q.append((nx, ny))
    # Saum und eingeschlossene Lücken: alles mit Farbstich der Schlüsselfarbe (auch Mischtöne mit dem Umriss) fliegt raus
    def tinted(c):
        r, g, b = c[:3]
        if key == 'g': return g - max(r, b) > 45
        if key == 'm': return min(r, b) - g > 35 and r > 70 and b > 70
        return False
    if key:
        for y in range(H):
            for x in range(W):
                if not bg[y * W + x] and tinted(px[x, y]): bg[y * W + x] = 1
    return bg


def shrink(im, bg, f0, cell, C=4, R=4):
    f = f0; W, H = im.size; px = im.load(); cw = W // C; chh = H // R
    if cell: out = Image.new('RGBA', (cell * C, cell * R), (0, 0, 0, 0))
    else: out = Image.new('RGBA', (int(W / f), int(H / f)), (0, 0, 0, 0))
    op = out.load(); meta = []
    if cell:  # zusammenhängende Motive gehören der Zelle ihres Schwerpunkts (GPT hält die Zellgrenzen nicht immer ein)
        lab = [0] * (W * H); owner = {}; n = 0
        for s in range(W * H):
            if bg[s] or lab[s]: continue
            n += 1; lab[s] = n; st = [s]; sx = sy = cnt = 0
            while st:
                k = st.pop(); x, y = k % W, k // W; sx += x; sy += y; cnt += 1
                for nk in (k + 1 if x < W - 1 else -1, k - 1 if x else -1, k + W if y < H - 1 else -1, k - W if y else -1):
                    if nk >= 0 and not bg[nk] and not lab[nk]: lab[nk] = n; st.append(nk)
            owner[n] = (int(sx / cnt) // cw, int(sy / cnt) // chh)
        mine = lambda x, y, i, j: lab[y * W + x] and owner[lab[y * W + x]] == (i, j)
    for j in range(R):
        for i in range(C):
            x0, y0 = i * cw, j * chh
            if cell:  # Motiv-Kasten der Zelle, unten mittig in die feste Zelle
                ry0, ry1, rx0, rx1 = max(0, y0 - chh // 3), min(H, y0 + chh + chh // 3), max(0, x0 - cw // 3), min(W, x0 + cw + cw // 3)
                pts = [(x, y) for y in range(ry0, ry1) for x in range(rx0, rx1) if mine(x, y, i, j)]
                if not pts: meta.append(None); continue
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                bx0, bx1, by0, by1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
                f = max(f0, (by1 - by0) / (cell - 1), (bx1 - bx0) / cell)  # passt immer in die Zelle
                ow, oh = max(1, round((bx1 - bx0) / f)), max(1, round((by1 - by0) / f))
                ox0, oy0 = i * cell + (cell - ow) // 2, j * cell + cell - 1 - oh
                src = lambda ox, oy: (bx0 + ox * f, by0 + oy * f)
                rng_w, rng_h = ow, oh
            else:
                cs = int(cw / f); ox0, oy0 = i * cs, j * cs
                src = lambda ox, oy: (x0 + ox * f, y0 + oy * f)
                rng_w = rng_h = cs
            for oy in range(rng_h):
                for ox in range(rng_w):
                    sx, sy = src(ox, oy); sx0, sy0, sx1, sy1 = int(sx), int(sy), int(sx + f), int(sy + f)
                    B = {}; n = 0; tot = 0
                    for y in range(sy0, min(sy1, H)):
                        for x in range(sx0, min(sx1, W)):
                            tot += 1
                            if bg[y * W + x] or (cell and not mine(x, y, i, j)): continue
                            n += 1; c = px[x, y]; k = (c[0] >> 4, c[1] >> 4, c[2] >> 4); e = B.setdefault(k, [0, 0, 0, 0]); e[0] += 1; e[1] += c[0]; e[2] += c[1]; e[3] += c[2]
                    if not tot or n < tot * 0.42: continue
                    e = max(B.values(), key=lambda v: v[0]); op[ox0 + ox, oy0 + oy] = (e[1] // e[0], e[2] // e[0], e[3] // e[0], 255)
            if not cell: meta.append(None)
    # lose Krümel weg: zusammenhängende Flecken unter 6 Pixeln (8er-Nachbarschaft)
    OW, OH = out.size; seen = set()
    for y in range(OH):
        for x in range(OW):
            if (x, y) in seen or not op[x, y][3]: continue
            comp, st = [], [(x, y)]; seen.add((x, y))
            while st:
                a, b = st.pop(); comp.append((a, b))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        n = (a + dx, b + dy)
                        if 0 <= n[0] < OW and 0 <= n[1] < OH and n not in seen and op[n][3]: seen.add(n); st.append(n)
            if len(comp) < 6:
                for p in comp: op[p] = (0, 0, 0, 0)
    cs = OW // C; meta = []
    for j in range(R):
        for i in range(C):
            pts = [(x - i * cs, y - j * cs) for y in range(j * cs, j * cs + cs) for x in range(i * cs, i * cs + cs) if op[x, y][3]]
            meta.append([min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)] if pts else None)
    return out, {'cols': C, 'rows': R, 'cw': cs, 'ch': cs, 'meta': meta}


def main():
    mp = os.path.join(BASE, 'assets', 'sprites', 'meta.json'); M = json.load(open(mp, encoding='utf-8'))
    for arg in sys.argv[1:]:
        p = arg.split(':'); name, f, cell, key = p[0], float(p[1]), int(p[2] or 0) if len(p) > 2 else 0, p[3] if len(p) > 3 else ''
        C, R = (int(v) for v in p[4].split('x')) if len(p) > 4 and p[4] else (4, 4)  # Raster Spalten x Zeilen, z. B. 3x2
        im = Image.open(os.path.join(BASE, 'art', 'gen', name + '.png')).convert('RGB')
        out, meta = shrink(im, cutout(im, key, C, R), f, cell, C, R)
        out.save(os.path.join(BASE, 'assets', 'sprites', name + '.png')); M[name] = meta
        z = max(2, 384 // meta['cw']); pv = Image.new('RGBA', out.size, (58, 64, 80, 255)); pv.alpha_composite(out)
        pv.resize((out.width * z, out.height * z), Image.NEAREST).save(os.path.join(BASE, 'tools', 'konzept_bilder', name + '_gebacken.png'))
        print(name, out.size, sum(1 for m in meta['meta'] if m))
    json.dump(M, open(mp, 'w', encoding='utf-8'), separators=(',', ':'))


if __name__ == '__main__': main()
