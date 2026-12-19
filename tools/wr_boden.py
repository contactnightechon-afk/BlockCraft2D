"""Wasserreich-Böden: 16er-Kacheln aus dem großen Spiel (blockcraft_0.8/assets/textures/aqua3, von der Person abgenommen)
→ assets/sprites/wr_boden.png (eine Reihe). Kachel i hat im Spiel die Kachelnummer 100000 + i (art.js bcTile).
Reihenfolge = WRFLOOR in js/data.js.   python tools/wr_boden.py"""
import os
from PIL import Image
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(BASE), 'blockcraft_0.8', 'assets', 'textures', 'aqua3')
NAMES = ['shellsand', 'wetsand', 'pearlsoil', 'pearlstone', 'reef_top', 'reef_side', 'reef_bricks', 'rosecoral',
         'nacre_tiles', 'nacre_bricks', 'poolfloor', 'tanggrass_top', 'nacre', 'g_pearlrock', 'watt_top', 'shellbank']
# Sternen-Dimension (Kachel 100016 …): verkleinerte Ausschnitte der ChatGPT-Texturen aus wr_texturen.png (erst tools/wr_texturen.py laufen lassen)
STAR = [12, 13, 14, 15, 16, 17, 18, 19, 22]  # Sternenwiese … Regenbogenbrücke (Reihenfolge = WRFLOOR ab 16)
STAR += [23, 24, 25, 26, 27, 28, 30]  # Feuerreich (WRFLOOR ab 25): Basaltsäulen, Vulkanasche, Glutwiese, Schwefelkruste, Obsidianglas, Sinterstein, Erkaltete Lava
STAR += [33, 34, 35, 36, 37, 38, 39, 40]  # Kritzelreich (WRFLOOR ab 32): Zeichenpapier, Aquarellwiese, Fliederwiese, Kritzelgrund, Faltpapier, Karton, Farbkleckse, Zeichentisch
out = Image.new('RGBA', (16 * (len(NAMES) + len(STAR)), 16), (0, 0, 0, 0))
for i, n in enumerate(NAMES):
    out.paste(Image.open(os.path.join(SRC, 'wr_' + n + '.png')).convert('RGBA').crop((0, 0, 16, 16)), (i * 16, 0))
tex = Image.open(os.path.join(BASE, 'assets', 'sprites', 'wr_texturen.png')).convert('RGBA')
for j, t in enumerate(STAR): out.paste(tex.crop((t * 256, 0, t * 256 + 32, 32)).resize((16, 16), Image.BOX), ((len(NAMES) + j) * 16, 0))
out.save(os.path.join(BASE, 'assets', 'sprites', 'wr_boden.png'))
print(len(NAMES), 'Kacheln')
