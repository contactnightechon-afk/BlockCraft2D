// App-Symbol für BlockCraft Pocket (Android). Im Testfenster laden:
//   const I = await import('./tools/make_icon.js?' + Date.now()); await I.sheet(); await I.save('A');
// Raster 108×108 Pixel = 108 dp (adaptives Symbol): Hintergrund- und Vordergrund-Ebene je 432 px (×4),
// dazu klassische Symbole (sichtbare Mitte 72×72) in 48/72/96/144/192 px, eckig gerundet und rund.
import { heroSheet, FW, FH } from '../js/heroart.js';

const N = 108;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function grid(n = N) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
const px = (g, x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
const rect = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ---------------------------------------------------------------- Hintergründe
const SKIES = {
  dusk: ['#141a3e', '#1d2552', '#2a2d66', '#3d3274', '#593a7c', '#7c4479', '#a65272', '#cf6a63', '#ea8d5c', '#f6b766'],
  day: ['#3f8fe0', '#4b9be6', '#58a7ea', '#66b3ee', '#76bff1', '#88caf3', '#9bd4f5', '#b0ddf6', '#c6e7f7', '#ddf0f8'],
  night: ['#0b0d24', '#0f1230', '#13183c', '#181f48', '#1e2654', '#252e60', '#2d376c', '#364178', '#404b84', '#4a5590'],
};
function sky(g, name, seed = 7) {
  const N = g.canvas.width, q = N / 108; const S = SKIES[name], band = N / S.length; for (let i = 0; i < S.length; i++) rect(g, 0, Math.round(i * band), N, Math.ceil(band) + 1, S[i]);
  // Treppenkante zwischen den Bändern (Pixel-Dither statt Verlauf)
  for (let i = 1; i < S.length; i++) { const y = Math.round(i * band); for (let x = (i % 2); x < N; x += 2) px(g, x, y - 1, S[i]); }
  const r = rng(seed);
  if (name !== 'day') for (let k = 0; k < 46; k++) { const x = (r() * N) | 0, y = (r() * N * 0.55) | 0, b = r(); px(g, x, y, b > 0.85 ? '#ffffff' : b > 0.5 ? '#cfd8ff' : '#8f9ad0'); if (b > 0.93) { px(g, x - 1, y, '#8f9ad0'); px(g, x + 1, y, '#8f9ad0'); px(g, x, y - 1, '#8f9ad0'); px(g, x, y + 1, '#8f9ad0'); } }
  else for (const [cx, cy, w] of [[22, 30, 18], [74, 20, 22], [88, 44, 14]]) { rect(g, cx, cy, w, 3, '#ffffff'); rect(g, cx + 3, cy - 2, w - 7, 2, '#ffffff'); rect(g, cx + 6, cy - 4, w - 13, 2, '#ffffff'); rect(g, cx, cy + 3, w, 1, '#d7ecfa'); }
  // ferne Hügel
  const hill = (base, amp, f, ph, col) => { base *= q; amp *= q; f /= q; for (let x = 0; x < N; x++) { const h = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x * f + ph)) - amp * 0.35 * Math.sin(x * f * 2.7 + ph * 2)); rect(g, x, h, 1, N - h, col); } };
  if (name === 'day') { hill(80, 9, 0.06, 1, '#7fc2a0'); hill(88, 7, 0.09, 3, '#5aa877'); }
  else if (name === 'dusk') { hill(80, 9, 0.06, 1, '#4b3566'); hill(88, 7, 0.09, 3, '#33284f'); }
  else { hill(80, 9, 0.06, 1, '#1c2146'); hill(88, 7, 0.09, 3, '#151935'); }
}

// ---------------------------------------------------------------- Grasblock in 3/4-Ansicht (Block des Hauptspiels)
// Würfel: Oberseite als Raute, zwei Seiten; Kantenlänge s (Pixel), Mitte oben (cx, top)
function cube(g, cx, top, s, pal, seed = 3) {
  const r = rng(seed), hw = s, hh = s >> 1, side = s; // Raute: Breite 2s, Höhe s
  const inTop = (x, y) => Math.abs(x - cx + 0.5) / hw + Math.abs(y - (top + hh) + 0.5) / hh <= 1;
  // Seiten
  for (let x = cx - hw; x < cx + hw; x++) {
    const left = x < cx, dx = left ? cx - 1 - x : x - cx; const yTop = top + hh + Math.round(hh * (1 - dx / hw)) - (left ? 0 : 0);
    for (let y = yTop; y < yTop + side; y++) {
      const d = y - yTop; let col;
      if (d < 3 + ((x * 7 + 3) % 3 === 0 ? 1 : 0)) col = left ? pal.grassL : pal.grassR; // Grasrand, hängt unregelmäßig herab
      else col = left ? pal.dirtL : pal.dirtR;
      if (d >= 4 && ((x * 13 + y * 7) % 11 === 0)) col = left ? pal.dirtLd : pal.dirtRd; // Erdklumpen (in 2er-Gruppen)
      if (d >= 4 && ((x * 13 + (y - 1) * 7) % 11 === 0)) col = left ? pal.dirtLd : pal.dirtRd;
      px(g, x, y, col);
    }
  }
  // Oberseite
  for (let y = top; y <= top + s; y++) for (let x = cx - hw; x < cx + hw; x++) if (inTop(x, y)) { const k = (x * 5 + y * 3) % 9; px(g, x, y, k === 0 ? pal.grassHi : k === 4 ? pal.grassDk : pal.grass); }
  // Grasbüschel auf der Oberseite
  for (let i = 0; i < 9; i++) { const x = cx - hw + 4 + ((r() * (2 * hw - 8)) | 0), y = top + 2 + ((r() * (s - 4)) | 0); if (inTop(x, y) && inTop(x, y + 2)) { px(g, x, y, pal.grassHi); px(g, x, y + 1, pal.grassHi); } }
  // Konturen
  const ol = pal.line;
  for (let x = cx - hw; x < cx + hw; x++) { const dx = x < cx ? cx - 1 - x : x - cx, e = Math.round(hh * (dx / hw)); px(g, x, top + e, ol); px(g, x, top + s - e, x < cx ? pal.edgeL : pal.edgeR); px(g, x, top + s - e + side, ol); }
  for (let y = top + hh; y <= top + hh + side; y++) { px(g, cx - hw - 1, y, ol); px(g, cx + hw, y, ol); }
  for (let y = top + s; y < top + s + side; y++) px(g, cx, y, pal.mid);
  // Lichtkante oben links
  for (let x = cx - hw + 1; x < cx; x++) { const dx = cx - 1 - x, e = Math.round(hh * (dx / hw)); px(g, x, top + e + 1, pal.rim); }
}
const GRASS = { grass: '#5fbf3f', grassHi: '#8ee05a', grassDk: '#47a034', grassL: '#4fa833', grassR: '#3c8a2a', dirtL: '#9a6a3e', dirtR: '#7a5230', dirtLd: '#835a33', dirtRd: '#664427', line: '#1a1426', edgeL: '#2f6e22', edgeR: '#2f6e22', mid: '#4a3220', rim: '#b8f07a' };

// ---------------------------------------------------------------- Farbriss (Weltlegende: das gemalte Bild hat einen Riss)
function crack(g, pts, cols) {
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); px(g, x, y, cols[(i + k) % cols.length]); px(g, x + 1, y, cols[(i + k + 1) % cols.length]); } }
}
const RAINBOW = ['#ff5f6d', '#ffb347', '#ffe66d', '#6dd47e', '#5fc8ff', '#a98cff'];

// ---------------------------------------------------------------- Held
function hero(g, id, cell, X, Y, flip) {
  const S = heroSheet(id), sx = (cell % 4) * FW, sy = ((cell / 4) | 0) * FH;
  g.save(); g.translate(X, Y); if (flip) g.scale(-1, 1); g.drawImage(S, sx, sy, FW, FH, -FW / 2, -FH + 2, FW, FH); g.restore();
}
function outline(src, col = '#1a1426') { // 1-px-Kontur um alles Undurchsichtige
  const N = src.width, [c, g] = grid(N); const d = src.getContext('2d').getImageData(0, 0, N, N).data, o = g.createImageData(N, N), [r, gg, b] = hex(col);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (d[i + 3] > 40) { o.data.set([d[i], d[i + 1], d[i + 2], 255], i); continue; } let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N && d[((yy * N + xx) * 4) + 3] > 40) n++; } if (n) o.data.set([r, gg, b, 255], i); }
  g.putImageData(o, 0, 0); return c;
}
function glow(g, cx, cy, rad, col) { const [r, gg, b] = hex(col); for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const d = Math.hypot(x, y) / rad; if (d > 1) continue; const a = (1 - d) * 0.55; const q = Math.round(a * 4) / 4; if (q <= 0) continue; if ((x + y) & 1 && q < 0.5) continue; g.fillStyle = `rgba(${r},${gg},${b},${q})`; g.fillRect(cx + x, cy + y, 1, 1); } }

// ---------------------------------------------------------------- Varianten: [Hintergrund, Vordergrund]
export const VARIANTS = {
  // A: Brix jubelt mit Spitzhacke auf einem Grasblock, Abendhimmel, Farbriss im Block
  A() {
    const [b, bg] = grid(); sky(bg, 'dusk', 11); glow(bg, 54, 50, 30, '#ffd36a');
    const [f, fg] = grid(); cube(fg, 54, 60, 14, GRASS); crack(fg, [[45, 84], [48, 80], [47, 77], [51, 74]], RAINBOW);
    hero(fg, 'brix', 15, 54, 68, false); return [b, outline(f)];
  },
  // B: nur der Block mit leuchtendem Farbriss, Nachthimmel (schlicht, gut lesbar in 48 px)
  B() {
    const [b, bg] = grid(); sky(bg, 'night', 5); glow(bg, 54, 56, 34, '#a98cff');
    const [f, fg] = grid(); cube(fg, 54, 32, 22, GRASS, 9); crack(fg, [[40, 68], [44, 62], [42, 56], [48, 50], [54, 46], [60, 46], [64, 50], [68, 52]], RAINBOW);
    return [b, outline(f)];
  },
  // C: Brix auf dem Block am Tag
  C() {
    const [b, bg] = grid(); sky(bg, 'day', 3);
    const [f, fg] = grid(); cube(fg, 54, 60, 14, GRASS); hero(fg, 'brix', 15, 54, 68, false); return [b, outline(f)];
  },
  // D: nur Brix (erster spielbarer Held) in Seitenansicht, groß – Raster 96 statt 108, damit die Figur auch in der runden Maske ganz bleibt
  D() {
    const n = 96, [b, bg] = grid(n); sky(bg, 'dusk', 11); glow(bg, 50, 46, 28, '#ffd36a');
    // Seitenansicht (Zelle 8) aus dem Heldenblatt holen und nach ihren undurchsichtigen Pixeln genau mittig setzen
    const [g2, gg2] = grid(n); const sx = (8 % 4) * FW, sy = ((8 / 4) | 0) * FH, S = heroSheet('brix');
    const t = document.createElement('canvas'); t.width = FW; t.height = FH; const tg = t.getContext('2d'); tg.drawImage(S, sx, sy, FW, FH, 0, 0, FW, FH);
    const td = tg.getImageData(0, 0, FW, FH).data; let a0 = FW, b0 = FH, a1 = 0, b1 = 0;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (td[(y * FW + x) * 4 + 3] > 40) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
    const ox = Math.round(n / 2 - (a0 + a1 + 1) / 2), oy = Math.round(n / 2 - (b0 + b1 + 1) / 2) + 1;
    gg2.drawImage(t, ox, oy); return [b, outline(g2)];
  },
};

function up(src, k) { const n = src.width * k; const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, n, n); return c; }
// Klassisches Symbol: sichtbare Mitte (2/3 der Ebene = 72 dp), groß vergrößert, dann glatt auf Zielgröße, Ecken gerundet oder rund
function legacy(bg, fg, size, round) {
  const n = bg.width, o = n / 6, v = n * 2 / 3, M = document.createElement('canvas'); M.width = M.height = 576; const m = M.getContext('2d'); m.imageSmoothingEnabled = false;
  m.drawImage(bg, o, o, v, v, 0, 0, 576, 576); m.drawImage(fg, o, o, v, v, 0, 0, 576, 576);
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.beginPath(); if (round) g.arc(size / 2, size / 2, size / 2, 0, 6.2832); else { const r = size * 0.18; g.roundRect(0, 0, size, size, r); } g.clip(); g.drawImage(M, 0, 0, size, size); return c;
}
const DENS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
async function post(path, cv) { const r = await fetch('/__save/' + path, { method: 'POST', body: cv.toDataURL('image/png') }); if (!r.ok) throw new Error(path + ' ' + r.status); }

// ---------------------------------------------------------------- Variante E (Festlegung der Person): Brix aus dem gemalten Blatt
// art/gen/hero_brix.png (Seitenansicht, Zelle 8), dahinter ein echtes Bild der Weltphase Zwiel aus dem Spiel.
// Vorher im Testfenster Zwiel einschalten (zwiel('fast'), gut 60 s vorspulen) und die Ansicht auf einen Wald stellen.
async function img(src) { const im = new Image(); im.src = src; await im.decode(); return im; }
export async function variantE(view, ox = 0, oy = 0) {
  const W = 432, bg = document.createElement('canvas'); bg.width = bg.height = W; const b = bg.getContext('2d');
  const s = Math.min(view.width, view.height), sx = (view.width - s) / 2 + ox, sy = (view.height - s) / 2 + oy;
  b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.drawImage(view, sx, sy, s, s, 0, 0, W, W);
  b.globalCompositeOperation = 'soft-light'; b.fillStyle = 'rgba(120,255,190,.55)'; b.fillRect(0, 0, W, W); b.globalCompositeOperation = 'source-over'; // Zwiel-Grün kräftiger
  const vg = b.createRadialGradient(W / 2, W / 2, W * 0.12, W / 2, W / 2, W * 0.62); vg.addColorStop(0, 'rgba(190,255,150,.22)'); vg.addColorStop(0.55, 'rgba(10,40,30,0)'); vg.addColorStop(1, 'rgba(6,24,20,.55)'); b.fillStyle = vg; b.fillRect(0, 0, W, W);
  const sheet = await img('art/gen/hero_brix.png'), cw = sheet.width / 4, cell = document.createElement('canvas'); cell.width = cell.height = cw;
  const c = cell.getContext('2d'); c.drawImage(sheet, 0, cw * 2, cw, cw, 0, 0, cw, cw);
  const d = c.getImageData(0, 0, cw, cw).data; let x0 = cw, y0 = cw, x1 = 0, y1 = 0;
  for (let y = 0; y < cw; y++) for (let x = 0; x < cw; x++) if (d[(y * cw + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const fg = document.createElement('canvas'); fg.width = fg.height = W; const f = fg.getContext('2d'), h = 232, k = h / (y1 - y0 + 1), w = (x1 - x0 + 1) * k;
  const X = (W - w) / 2, Y = (W - h) / 2 + 4;
  f.fillStyle = 'rgba(0,0,0,.35)'; f.beginPath(); f.ellipse(W / 2, Y + h - 6, w * 0.42, 12, 0, 0, 6.2832); f.fill(); // Bodenschatten
  f.imageSmoothingEnabled = true; f.imageSmoothingQuality = 'high'; f.drawImage(cell, x0, y0, x1 - x0 + 1, y1 - y0 + 1, X, Y, w, h);
  return [bg, fg];
}
export async function saveE(view, ox, oy) {
  const [b, f] = await variantE(view, ox, oy);
  for (const [d, z] of Object.entries(DENS)) { await post(`android/res/mipmap-${d}/ic_launcher.png`, legacy(b, f, z, false)); await post(`android/res/mipmap-${d}/ic_launcher_round.png`, legacy(b, f, z, true)); }
  await post('android/res/drawable-nodpi/ic_launcher_bg.png', b); await post('android/res/drawable-nodpi/ic_launcher_fg.png', f);
  await post('android/icon_512.png', legacy(b, f, 512, false));
  const sh = document.createElement('canvas'); sh.width = 1040; sh.height = 470; const g = sh.getContext('2d'); g.fillStyle = '#20202a'; g.fillRect(0, 0, 1040, 470);
  g.drawImage(legacy(b, f, 432, false), 16, 16); let x = 470; for (const z of [192, 144, 96, 48]) { g.drawImage(legacy(b, f, z, true), x, 140 + (192 - z) / 2); x += z + 24; }
  await post('tools/icon_E.png', sh); return 'ok';
}

// Musterbogen aller Varianten in tools/icon_musterbogen.png
export async function sheet() {
  const keys = Object.keys(VARIANTS), W = 40 + keys.length * 560, c = document.createElement('canvas'); c.width = W; c.height = 700; const g = c.getContext('2d');
  g.fillStyle = '#20202a'; g.fillRect(0, 0, W, 700); g.font = '28px PixelFont, monospace'; g.fillStyle = '#fff';
  keys.forEach((k, i) => { const [b, f] = VARIANTS[k](), X = 40 + i * 560; g.fillText('Variante ' + k, X, 44);
    g.drawImage(legacy(b, f, 432, false), X, 70); const s = [192, 96, 48]; let x = X; for (const z of s) { g.drawImage(legacy(b, f, z, true), x, 530 + (192 - z) / 2); x += z + 30; } });
  await post('tools/icon_musterbogen.png', c); return 'tools/icon_musterbogen.png';
}
// Variante einbauen: android/res/mipmap-*/ic_launcher(_round).png + adaptive Ebenen (drawable-nodpi)
export async function save(k) {
  const [b, f] = VARIANTS[k]();
  for (const [d, z] of Object.entries(DENS)) { await post(`android/res/mipmap-${d}/ic_launcher.png`, legacy(b, f, z, false)); await post(`android/res/mipmap-${d}/ic_launcher_round.png`, legacy(b, f, z, true)); }
  const z = Math.max(1, Math.floor(432 / b.width)); // ganzzahlig vergrößern (Android skaliert die Ebenen selbst auf 108 dp)
  await post('android/res/drawable-nodpi/ic_launcher_bg.png', up(b, z)); await post('android/res/drawable-nodpi/ic_launcher_fg.png', up(f, z));
  await post('android/icon_512.png', legacy(b, f, 512, false)); return 'ok';
}
