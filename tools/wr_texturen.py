"""Wasserreich-Bodentexturen von ChatGPT (art/gen/wr_t_<name>.png, 1024²) → assets/sprites/wr_texturen.png
Je Textur 256×256 Spielpixel (= 8×8 Felder, wiederholt sich also erst alle 8 Felder), nahtlos gemacht und auf wenige Farben gebracht.
Nahtlos: Bild und um eine halbe Breite verschobenes Bild werden gemischt – am Rand zählt das verschobene (dessen Ränder passen),
in der Mitte das Original. Reihenfolge = WRTEX in js/data.js.     python tools/wr_texturen.py"""
import os
from PIL import Image
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ['wr_t_' + n for n in ['perlsand', 'watt', 'perlerde', 'perlmutt', 'tang', 'riff', 'rose', 'wand', 'muschelbank', 'perlfels', 'nasssand', 'korallenkies']]
# Sternen-Dimension (18.12.2026): ab Index 12. 'st_t_bruecke' ist ein Raster aus 6×6 Glasplatten → je Platte genau ein Feld (kein Mischen)
NAMES += ['st_t_' + n for n in ['wiese', 'moos', 'staub', 'kies', 'erde', 'blumen', 'platten', 'sternschwarz', 'teich', 'wand', 'bruecke']]
# Feuerreich (18.12.2026): ab Index 23 – Basaltsäulen, Asche, Glutwiese, Schwefel, Obsidian, Sinter, Sinterwasser, Kruste, Lava, Säulenwand
NAMES += ['fr_t_' + n for n in ['basalt', 'asche', 'glutwiese', 'schwefel', 'obsidian', 'sinter', 'sinterwasser', 'kruste', 'lava', 'wand']]
NAMES += ['sk_t_' + n for n in ['papier', 'aquarell', 'lila', 'kritzel', 'falt', 'karton', 'farbe', 'holz', 'tinte', 'wasser', 'wand']]  # Kritzelreich 33–43
S = 256


def seamless(im):
    W, H = im.size; px = im.load(); rolled = Image.new('RGB', (W, H)); rp = rolled.load()
    for y in range(H):
        for x in range(W): rp[x, y] = px[(x + W // 2) % W, (y + H // 2) % H]
    out = Image.new('RGB', (W, H)); op = out.load(); z = W / 4
    for y in range(H):
        for x in range(W):
            m = min(1.0, min(x + 0.5, W - x - 0.5, y + 0.5, H - y - 0.5) / z); a, b = px[x, y], rp[x, y]
            op[x, y] = tuple(round(a[i] * m + b[i] * (1 - m)) for i in range(3))
    return out


out = Image.new('RGBA', (S * len(NAMES), S), (0, 0, 0, 0))
for i, n in enumerate(NAMES):
    src = Image.open(os.path.join(BASE, 'art', 'gen', n + '.png')).convert('RGB')
    if n == 'st_t_bruecke':
        pl = src.resize((192, 192), Image.BOX).quantize(colors=24, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
        for ty in range(8):
            for tx in range(8): out.paste(pl.crop(((tx % 6) * 32, (ty % 6) * 32, (tx % 6) * 32 + 32, (ty % 6) * 32 + 32)), (i * S + tx * 32, ty * 32))
        continue
    w, h = src.size; c = src.crop((w // 16, h // 16, w - w // 16, h - h // 16))  # Rand weg (oft Vignette)
    t = seamless(c.resize((S, S), Image.BOX))
    t = t.quantize(colors=24, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    out.paste(t, (i * S, 0))
out.save(os.path.join(BASE, 'assets', 'sprites', 'wr_texturen.png'))
pv = Image.new('RGBA', (S * 2 * len(NAMES), S * 2))
for i in range(len(NAMES)):
    t = out.crop((i * S, 0, i * S + S, S))
    for a in (0, 1):
        for b in (0, 1): pv.paste(t, (i * S * 2 + a * S, b * S))
pv.resize((pv.width * 2, pv.height * 2), Image.NEAREST).save(os.path.join(BASE, 'tools', 'konzept_bilder', 'wr_texturen_vorschau.png'))
print(len(NAMES), 'Texturen')
