"""Sternen-Dimension: Hintergrundebenen von ChatGPT (art/gen/st_bg_nebel.png, st_bg_fern.png, 1536×1024) → assets/sprites/
  st_bg_nebel.png  768×512, nahtlos (Nebel + Sterne, ganz hinten, wird gekachelt)
  st_bg_fern.png   768×512, ferne Inseln + Drahtwürfel auf Schwarz (wird mit 'screen' darübergelegt, Schwarz verschwindet)
python tools/st_hintergrund.py"""
import os
from PIL import Image
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN, OUT = os.path.join(BASE, 'art', 'gen'), os.path.join(BASE, 'assets', 'sprites')


def seamless(im):
    W, H = im.size; px = im.load(); rolled = Image.new('RGB', (W, H)); rp = rolled.load()
    for y in range(H):
        for x in range(W): rp[x, y] = px[(x + W // 2) % W, (y + H // 2) % H]
    out = Image.new('RGB', (W, H)); op = out.load(); zx, zy = W / 4, H / 4
    for y in range(H):
        for x in range(W):
            m = min(1.0, min(x + 0.5, W - x - 0.5) / zx, min(y + 0.5, H - y - 0.5) / zy); a, b = px[x, y], rp[x, y]
            op[x, y] = tuple(round(a[i] * m + b[i] * (1 - m)) for i in range(3))
    return out


neb = Image.open(os.path.join(GEN, 'st_bg_nebel.png')).convert('RGB').resize((768, 512), Image.BOX)
seamless(neb).quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB').save(os.path.join(OUT, 'st_bg_nebel.png'))
far = Image.open(os.path.join(GEN, 'st_bg_fern.png')).convert('RGB').resize((768, 512), Image.BOX)
far.quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB').save(os.path.join(OUT, 'st_bg_fern.png'))
print('ok')
