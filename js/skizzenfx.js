// ---------- Kritzelreich: Bild und Effekte (render.js ruft das nur für Ebene 103) ----------
// Tinte (sk_t_tinte) im Tintenmoor und Aquarellwasser (sk_t_wasser) sonst, beide langsam treibend; Papierklippen aus geschichteten Bögen.
// Kleine Wesen nur als Bild (Bogen sk_wesen / sk_mehr): Tintenfische springen aus den Teichen, Papierfalter flattern über den Wiesen.
import { hash } from './util.js';
import { TS, ART, mk, sheetCell } from './art.js';
import { SKTEX } from './data.js';
import { getF, ID } from './world.js';
import { regionAt, skSeed } from './skizzenreich.js';

const wrap = (v, m) => ((v % m) + m) % m;
const INK = [], AQ = [];
function flowTile(cache, idx, f, dx, dy, glint) {
  if (!ART.wrTex) return null; let c = cache[f]; if (c) return c;
  // ganze (nahtlose) 256er-Textur auf 64 verkleinert: so kachelt das 2×2-Feld ohne sichtbare Kanten
  c = mk(64, 64); const g = c.getContext('2d'), ox = wrap(f * dx, 64), oy = wrap(f * dy, 64); g.imageSmoothingEnabled = true;
  for (let y = -1; y < 1; y++) for (let x = -1; x < 1; x++) g.drawImage(ART.wrTex, idx * 256, 0, 256, 256, x * 64 + ox, y * 64 + oy, 64, 64);
  for (let i = 0; i < 3; i++) { const x = (hash(i, f, 1891) * 62) | 0, y = (hash(i, f, 1892) * 62) | 0; g.fillStyle = glint; g.fillRect(x, y, 2, 1); }
  cache[f] = c; return c;
}
const inkTile = t => flowTile(INK, SKTEX.ink, ((t * 2) | 0) & 63, 1, 1, '#b8a8ff');
const aqTile = t => flowTile(AQ, SKTEX.water, ((t * 3) | 0) & 63, 1, 0, '#ffffff');
// Tinte nur im Tintenmoor, sonst Aquarellwasser
export const skWaterTile = (t, x, y) => regionAt(skSeed(), x, y) === 'tinte' ? inkTile(t) : aqTile(t);
// Papierklippe: Ausschnitt der Wandtextur (geschichtete Bögen) als 32×32-Pixeldaten
const WALLC = new Map();
export function skWallPx(tx, ty) {
  const k = (tx & 7) + (ty & 7) * 8; let d = WALLC.get(k); if (d) return d; if (!ART.wrTex) return null;
  const c = mk(32, 32), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ART.wrTex, SKTEX.wall * 256 + (tx & 7) * 32, (ty & 7) * 32, 32, 32, 0, 0, 32, 32);
  d = g.getImageData(0, 0, 32, 32).data; WALLC.set(k, d); return d;
}
// ---------------------------------------------------------------- kleine Wesen (nur Bild)
function sprite(g, sheet, idx, X, Y, sc, flip) {
  const c = sheetCell(sheet, idx); if (!c) return; const w = c.w * sc, h = c.h * sc;
  g.save(); g.translate(Math.round(X), Math.round(Y)); if (flip) g.scale(-1, 1); g.drawImage(c.im, c.sx, c.sy, c.w, c.h, Math.round(-w / 2), Math.round(-h), Math.round(w), Math.round(h)); g.restore();
}
export function skCritters(g, L, ox, oy, c0, c1, r0, r1, t, rowT) {
  const C = 8, s = skSeed();
  for (let gy = Math.floor(r0 / C) - 1; gy <= Math.floor(r1 / C) + 1; gy++) for (let gx = Math.floor(c0 / C) - 1; gx <= Math.floor(c1 / C) + 1; gx++) {
    const h = hash(gx, gy, 1801); if (h > 0.6) continue;
    const bx = gx * C + 1 + hash(gx, gy, 1802) * (C - 2), by = gy * C + 1 + hash(gx, gy, 1803) * (C - 2), ph = hash(gx, gy, 1804) * 6.28, sp = 0.2 + hash(gx, gy, 1805) * 0.25;
    const f = getF(L, Math.floor(bx), Math.floor(by));
    if (f === ID.water) { // Tintenfisch springt in einem Bogen aus dem Teich (alle paar Sekunden)
      const P = 3 + hash(gx, gy, 1806) * 3, q = (t + ph) % P; if (q > 0.9) continue; const k = q / 0.9;
      const X = (bx + (k - 0.5) * 1.6) * TS - ox, Y = by * TS - oy - Math.sin(k * Math.PI) * 26; rowT?.(by * TS - oy);
      sprite(g, 'sk_wesen', k < 0.5 ? 14 : 15, X, Y + 10, 0.36, hash(gx, gy, 1807) < 0.5); continue; }
    if (!f) continue; const reg = regionAt(s, Math.floor(bx), Math.floor(by));
    if ((reg === 'aquarell' || reg === 'papier' || reg === 'falt') && h < 0.3) { // Papierfalter: schaukelnder Flug, Flügelschlag durch Stauchen
      const x = bx + Math.sin(t * sp * 2 + ph) * 1.8 + Math.sin(t * 2.7 + ph) * 0.3, y = by + Math.sin(t * sp * 1.3 + ph * 2) * 1.1, X = x * TS - ox, Y = y * TS - oy - 20 - Math.abs(Math.sin(t * 3 + ph)) * 4;
      rowT?.(y * TS - oy); const c = sheetCell('sk_mehr', 12); if (!c) continue; const fl = 0.35 + Math.abs(Math.sin(t * 9 + ph)) * 0.65;
      g.fillStyle = 'rgba(60,50,80,.16)'; g.fillRect(Math.round(X - 3), Math.round(y * TS - oy - 1), 6, 2);
      g.save(); g.translate(Math.round(X), Math.round(Y)); g.scale(fl, 1); g.drawImage(c.im, c.sx, c.sy, c.w, c.h, -9, -9, 18, 18); g.restore(); }
  }
}
