// Blickrichtung zeichnen (zu facing.js): gedrehte Ansichten der Requisiten und die Stadttore mit Fallgitter.
// Die Bögen dir_side, dir_back, dir_gate und ihre Maße (dir_meta.json) backt tools/richtung_kunst.html; sie werden hier selbst geladen.
// Tor-Bogen dir_gate: je Volk eine Zeile (Wiesenvolk, Marmorbund, Kupferbund), Spalten: außen, innen, Seite, geschlossen (nur Vorlage).
// Das Fallgitter ist gezeichnet, nicht gemalt: Holzstäbe mit Eisenbändern in der dunklen Fläche des Torbogens; es hebt sich,
// sobald die Figur näher als 4,5 Felder ist, und senkt sich hinter ihr wieder.
import { ART, mk, sheetCell, footOf } from './art.js';
import { DECO, OBJ } from './data.js';
import { tone, noise } from './audio.js';
import { FS, FE, FN, FW, faceOf, VIEWS } from './facing.js';

const NAMES = ['dir_side', 'dir_back', 'dir_gate'], IM = {}; let MT = null;
(async () => {
  try {
    MT = await fetch('assets/sprites/dir_meta.json?' + Date.now()).then(r => r.json());
    await Promise.all(NAMES.map(n => new Promise(res => { const i = new Image(); i.onload = () => { IM[n] = i; res(); }; i.onerror = res; i.src = 'assets/sprites/' + n + '.png?' + Date.now(); })));
  } catch (e) { MT = null; }
})();
// loadArt ersetzt ART.meta beim Start; darum bei Bedarf wieder eintragen
function ready(n) {
  if (ART.meta[n] && ART.sheets[n]) return true; if (!MT || !MT[n] || !IM[n]) return false;
  ART.meta[n] = MT[n]; ART.sheets[n] = IM[n]; return true;
}

// ------------------------------------------------------------------ Möbel & Co.
let VW = null;
const views = () => { if (VW) return VW; VW = new Map(); for (const k in VIEWS) { const id = DECO[k] ?? OBJ[k]; if (id != null) VW.set(id, VIEWS[k]); } return VW; };
const HK = new Map();
function hRatio(a, b) {
  const k = a.join() + '|' + b.join(); let r = HK.get(k); if (r) return r;
  const A = sheetCell(a[0], a[1]), B = sheetCell(b[0], b[1]); if (!A || !B) return 1;
  r = (A.bb[3] - A.bb[1] + 1) / (B.bb[3] - B.bb[1] + 1); HK.set(k, r); return r;
}
/** Ansicht für Requisit id mit Hilfsbits a; base = [Bogen, Zelle] des Vorderbilds. null = Vorderbild wie bisher */
export function viewOf(id, a, base) {
  const f = faceOf(a); if (!f) return null;
  const v = views().get(id); if (!v) return null;
  let s = null, flip = false;
  if (f === FE || f === FW) { if (v.e) { s = v.e; flip = f === FW; } else if (v.art === 'SW') { s = base; flip = f === FE; } else if (v.art === 'E') { s = base; flip = f === FW; } }
  else if (f === FN && v.n) s = v.n;
  if (!s) return null;
  if (s === base) return { sheet: base[0], cell: base[1], flip, k: 1 };
  if (!ready(s[0])) return null;
  return { sheet: s[0], cell: s[1], flip, k: hRatio(base, s) };
}

// ------------------------------------------------------------------ Tore
const GW = 168;                       // Breite der Außenansicht auf dem Schirm (gut 5 Felder)
const ST = new Map();                  // "x,y" → { o: 0 zu … 1 offen, t: letzte Zeit }
const PAL = [
  { wd: '#6a4628', wd2: '#4a301c', fe: '#5a5a66', fe2: '#8a8a98', ln: '#120c08' },
  { wd: '#5e4430', wd2: '#3e2c1e', fe: '#7a6440', fe2: '#c9a45a', ln: '#140e08' },
  { wd: '#4a3a30', wd2: '#30261e', fe: '#6a5a3a', fe2: '#c08a44', ln: '#100a06' },
];
// Gitter in der Zellfläche: Stäbe alle 14 px (8 px breit), Eisenbänder alle 20 px, unten Spitzen
const PC = new Map();
export function grate(style, col, step, m = MT.dir_gate) {
  const key = style + ':' + col + ':' + step; let c = m === MT?.dir_gate && PC.get(key); if (c) return c;
  const arch = m.arch?.[style * 4 + col]; c = mk(m.cw, m.ch); if (m === MT?.dir_gate) PC.set(key, c); if (!arch || !arch.length) return c;
  const g = c.getContext('2d'), P = PAL[style], y0 = arch[0][0], y1 = arch[arch.length - 1][0], H = y1 - y0 + 1, up = Math.round(H * step / 12), bot = y1 - up;
  const xs = arch.map(r => r[1]), xa = Math.min(...xs);
  const px = (x, y, w, h, col2) => { g.fillStyle = col2; g.fillRect(x, y, w, h); };
  for (const [y, x0, x1] of arch) {
    if (y > bot) continue; const py = y + up - y0, spike = bot - y;
    for (let x = x0; x <= x1; x++) {
      const bx = (x - xa) % 14, onBar = bx < 8, band = py % 20 < 5 && py > 2;
      if (spike < 6) { const n = 3 - (spike >> 1); if (onBar && bx >= n && bx <= 7 - n) px(x, y, 1, 1, bx === n || bx === 7 - n ? P.ln : bx < 4 ? P.wd : P.wd2); continue; }
      if (band) px(x, y, 1, 1, py % 20 === 0 || py % 20 === 4 ? P.ln : py % 20 === 1 ? P.fe2 : P.fe);
      else if (onBar) px(x, y, 1, 1, bx === 0 || bx === 7 ? P.ln : bx < 4 ? P.wd : P.wd2);
    }
  }
  // Nieten auf den Kreuzungen
  for (const [y, x0, x1] of arch) { if (y > bot - 6) continue; const py = y + up - y0; if (py % 20 !== 2) continue; for (let x = x0; x <= x1; x++) if ((x - xa) % 14 === 3) px(x, y - 1, 2, 2, P.fe2); }
  return c;
}
function gateSound() { for (let i = 0; i < 7; i++) noise({ f: 700 + (i % 3) * 260, q: 7, d: 0.035, v: 0.1, at: i * 0.075 }); tone({ f: 70, f2: 95, w: 'square', d: 0.5, v: 0.05, lp: 380 }); }
// Seitenansicht: zeigt der Torbogen im Bild nach links (L) oder rechts (R)?
const SIDE = ['L', 'R', 'L'];
/** Torburg zeichnen. X, Y = Bildschirm-Ecke des Feldes; true = gezeichnet */
export function drawGate(g, X, Y, tx, ty, a, G) {
  if (!ready('dir_gate')) return false;
  const style = Math.min(2, (a >> 3) & 3), f = faceOf(a), half = a & 128 ? 16 : 0, side = f === FE || f === FW, col = f === FS ? 0 : f === FN ? 1 : 2, idx = style * 4 + col;
  const c = sheetCell('dir_gate', idx), c0 = sheetCell('dir_gate', style * 4); if (!c || !c0) return false;
  const s = GW / (c0.bb[2] - c0.bb[0] + 1), flip = side && ((f === FE) !== (SIDE[style] === 'R'));
  const mid = (c.bb[0] + c.bb[2] + 1) / 2, foot = footOf('dir_gate', idx, c);
  // Außen/innen: mitten auf die Torlücke. Seite: Torbogen genau auf die Mauerlinie, Fuß auf das Turmfeld unter der Lücke
  let cx = X + 16, fy = Y + 30;
  // (Unterkante des Bogens = Unterkante der Torlücke: bei 2 Feldern liegt das Tor im oberen, bei 3 im mittleren – beides endet 2 Felder tiefer)
  if (side) { const ar = MT.dir_gate.arch?.[idx] || [], ac = ar.length ? ar.reduce((m, r) => m + (r[1] + r[2]) / 2, 0) / ar.length : mid, ab = ar.length ? ar[ar.length - 1][0] + 1 : foot;
    cx += (flip ? -1 : 1) * (mid - ac) * s; fy = Y + 64 + (foot - ab) * s; } else cx += half;
  // Öffnen: die Figur ist nah
  const k = tx + ',' + ty, now = performance.now() / 1000; let S = ST.get(k); if (!S) ST.set(k, S = { o: 0, t: now });
  const dt = Math.min(0.1, now - S.t); S.t = now; const p = G.player, gx = tx + 0.5 + (side ? 0 : half / 32), gy = ty + 0.5 + (side ? half / 32 : 0);
  const near = p && !G.dead && Math.hypot(p.x - gx, p.y - gy) < 4.5, o0 = S.o;
  S.o = Math.max(0, Math.min(1, S.o + (near ? 1.5 : -1.1) * dt)); if (o0 === 0 && S.o > 0 && near) gateSound();
  // Hinter dem Tor: halb durchsichtig wie andere Riesen-Requisiten
  const ox = tx * 32 - X, oy = ty * 32 - Y, psx = p ? p.x * 32 - ox : -1e9, psy = p ? p.y * 32 - oy : -1e9, wpx = (c.bb[2] - c.bb[0] + 1) * s, hpx = (foot - c.bb[1]) * s;
  const behind = Math.abs(psx - cx) < wpx / 2 && psy < fy - 4 && psy > fy - hpx + 24;
  g.save(); g.translate(Math.round(cx), Math.round(fy)); if (flip) g.scale(-1, 1); if (behind) g.globalAlpha = 0.55;
  g.drawImage(c.im, c.sx, c.sy, c.w, c.h, Math.round(-mid * s), Math.round(-foot * s), c.w * s, c.h * s);
  if (S.o < 1) g.drawImage(grate(style, col, Math.round(S.o * 12)), 0, 0, c.w, c.h, Math.round(-mid * s), Math.round(-foot * s), c.w * s, c.h * s);
  g.restore(); return true;
}
export const gateOpen = (tx, ty) => ST.get(tx + ',' + ty)?.o ?? 0;
