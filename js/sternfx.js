// ---------- Sternen-Dimension: Bild und Effekte (render.js ruft das nur für Ebene 100) ----------
// Hintergrund in Ebenen (Schrägblick-Tiefe): Nebel ganz hinten, Sterne, ferne Inseln mit Drahtwürfeln (ChatGPT-Ebene), drehende Drahtwürfel davor.
// Sternteich (animiert), Lichtfälle an den Inselkanten, Glitzern auf den Regenbogenbrücken, schwebende Wesen (Quallen im All, Falter über den Inseln).
import { hash } from './util.js';
import { TS, ART, mk, sheetCell } from './art.js';
import { STTEX } from './data.js';
import { getF, ID } from './world.js';

const wrap = (v, m) => ((v % m) + m) % m;
// ---------------------------------------------------------------- Hintergrund
export function starBackground(g, ox, oy, vw, vh, t) {
  g.fillStyle = '#07051a'; g.fillRect(0, 0, vw, vh);
  const tile = (im, k, comp) => { if (!im) return; const w = im.width, h = im.height, sx = -wrap(ox * k, w), sy = -wrap(oy * k, h); if (comp) g.globalCompositeOperation = comp;
    for (let y = sy; y < vh; y += h) for (let x = sx; x < vw; x += w) g.drawImage(im, Math.round(x), Math.round(y)); g.globalCompositeOperation = 'source-over'; };
  tile(ART.stBg, 0.05);
  // zwei Sternschichten, funkelnd
  for (let L2 = 0; L2 < 2; L2++) { const k = L2 ? 0.22 : 0.12, n = L2 ? 50 : 90;
    for (let i = 0; i < n; i++) { const x = wrap(hash(i, 1 + L2, 77) * 2400 - ox * k, vw + 8) - 4, y = wrap(hash(i, 3 + L2, 77) * 1800 - oy * k, vh + 8) - 4, tw = 0.5 + 0.5 * Math.sin(t * (1 + hash(i, 5, 77) * 2) + i);
      g.globalAlpha = 0.35 + tw * 0.65; g.fillStyle = hash(i, 6, 77) < 0.25 ? '#a9f3ff' : hash(i, 6, 77) < 0.4 ? '#ffd9f2' : '#e8e6ff';
      g.fillRect(x | 0, y | 0, 1, 1); if (L2 && tw > 0.85 && hash(i, 7, 77) < 0.35) { g.fillRect((x | 0) - 1, y | 0, 3, 1); g.fillRect(x | 0, (y | 0) - 1, 1, 3); } } }
  g.globalAlpha = 1;
  tile(ART.stFar, 0.16, 'screen');
  wireCubes(g, ox, oy, vw, vh, t);
}
// Drahtwürfel: 3D-Kanten, langsam drehend, pixelgenau gezeichnet
const CUBE = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], EDGE = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
function pline(g, x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const q = n ? i / n : 0; g.fillRect(Math.round(x0 + (x1 - x0) * q), Math.round(y0 + (y1 - y0) * q), 1, 1); } }
function wireCubes(g, ox, oy, vw, vh, t) {
  const FW = 1100, FH = 820, k = 0.3;
  for (let i = 0; i < 9; i++) {
    const cx = wrap(hash(i, 11, 78) * FW - ox * k, FW) - 100, cy = wrap(hash(i, 12, 78) * FH - oy * k + Math.sin(t * 0.4 + i) * 6, FH) - 100; if (cx < -40 || cy < -40 || cx > vw + 40 || cy > vh + 40) continue;
    const s = 6 + hash(i, 13, 78) * 14, a = t * (0.15 + hash(i, 14, 78) * 0.25) + i, b = 0.5 + i * 0.7, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const P = CUBE.map(([x, y, z]) => { const x1 = x * ca - z * sa, z1 = x * sa + z * ca, y1 = y * cb - z1 * sb; return [cx + x1 * s, cy + y1 * s]; });
    g.fillStyle = hash(i, 15, 78) < 0.5 ? 'rgba(150,240,255,.55)' : 'rgba(196,150,255,.55)';
    for (const [p, q] of EDGE) pline(g, P[p][0], P[p][1], P[q][0], P[q][1]);
  }
}
// ---------------------------------------------------------------- Sternteich: Textur (ChatGPT) langsam treibend, mit Funkeln
const POND = [];
export function starPondTile(f) {
  if (!ART.wrTex) return null; let c = POND[f]; if (c) return c;
  c = mk(64, 64); const g = c.getContext('2d'), o = f * 4;
  for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) g.drawImage(ART.wrTex, STTEX.pond * 256, 0, 256, 256, x * 256 - o, y * 256 - o, 256, 256);
  for (let i = 0; i < 6; i++) { const x = (hash(i, f, 991) * 62) | 0, y = (hash(i, f, 992) * 62) | 0; g.fillStyle = i < 2 ? '#ffffff' : '#cfe8ff'; g.fillRect(x, y, 1, 1); if (i < 2) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
  POND[f] = c; return c;
}
// ---------------------------------------------------------------- Lichtfälle: Sternenlicht stürzt von manchen Inselkanten ins All
const solid = (L, x, y) => { const f = getF(L, x, y); return f !== 0 && f !== ID.stBridge; };
export function lightFalls(g, L, ox, oy, c0, c1, r0, r1, t) {
  for (let y = r0 - 1; y <= r1; y++) for (let x = c0; x <= c1; x++) {
    if (getF(L, x, y) !== 0 || !solid(L, x, y - 1) || hash(x >> 1, y, 977) > 0.14) continue;
    let free = 0; while (free < 6 && getF(L, x, y + free + 1) === 0) free++; const len = 40 + free * 26, X = x * TS - ox, Y = y * TS - oy;
    for (let q = 0; q < len; q += 2) { const a = (1 - q / len) * 0.38; g.fillStyle = `rgba(206,196,255,${a})`; g.fillRect(X + 4, Y + q, 24, 2); }
    for (let s = 0; s < 5; s++) { const sx = X + 5 + s * 5 + ((hash(x, s, 978) * 3) | 0), sp = 30 + hash(x, s, 979) * 40, off = wrap(t * sp + hash(x, s, 980) * 200, len + 20) - 20;
      for (let q = 0; q < 16; q++) { const yy = off + q; if (yy < 0 || yy >= len) continue; g.fillStyle = `rgba(255,255,255,${(1 - yy / len) * (q < 3 ? 0.9 : 0.45)})`; g.fillRect(sx, Y + yy, 1, 1); } }
    const by = Y + len; for (let s = 0; s < 4; s++) { const mx = X + 4 + wrap(hash(x, s, 981) * 24 + Math.sin(t * 2 + s) * 3, 24), my = by - 6 - wrap(t * 9 + s * 5, 14); g.fillStyle = `rgba(220,210,255,${0.35 * (1 - (by - my) / 20)})`; g.fillRect(mx | 0, my | 0, 2, 2); }
  }
}
// ---------------------------------------------------------------- Regenbogenbrücken: wandernde Lichtpunkte
export function bridgeGlints(g, L, ox, oy, c0, c1, r0, r1, t) {
  for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) { if (getF(L, x, y) !== ID.stBridge) continue;
    const ph = hash(x, y, 983), p = wrap(t * 0.5 + ph, 1); if (p > 0.35) continue; const a = Math.sin(p / 0.35 * Math.PI);
    const X = x * TS - ox + 4 + ((hash(x, y, 984) * 22) | 0), Y = y * TS - oy + 4 + ((hash(x, y, 985) * 22) | 0);
    g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(X, Y, 1, 1); if (a > 0.6) { g.fillStyle = `rgba(255,240,255,${a * 0.6})`; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); } }
}
// ---------------------------------------------------------------- Wesen (nur Bild): Quallen treiben im All, Falter und Lichter über den Inseln
// Je Zelle von 10 Feldern höchstens ein Wesen; Ort, Art und Bahn aus der Zelle → beim Zurückkommen ist alles wieder da.
const SP = (i) => sheetCell('st_wesen2', i);
function sprite(g, i, x, y, sc, flip) { const s = SP(i); if (!s) return; const w = s.w * sc, h = s.h * sc; if (flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(s.im, s.sx, s.sy, s.w, s.h, Math.round(-w / 2), Math.round(y - h), Math.round(w), Math.round(h)); g.restore(); } else g.drawImage(s.im, s.sx, s.sy, s.w, s.h, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); }
function critters(L, c0, c1, r0, r1, t, sky) {
  const out = [], C = 10;
  for (let gy = Math.floor(r0 / C) - 1; gy <= Math.floor(r1 / C) + 1; gy++) for (let gx = Math.floor(c0 / C) - 1; gx <= Math.floor(c1 / C) + 1; gx++) {
    const h = hash(gx, gy, 990); if (h > 0.55) continue;
    const bx = gx * C + 2 + hash(gx, gy, 991) * (C - 4), by = gy * C + 2 + hash(gx, gy, 992) * (C - 4), overVoid = getF(L, Math.floor(bx), Math.floor(by)) === 0;
    if (overVoid !== sky) continue;
    const ph = hash(gx, gy, 993) * 6.28, sp = 0.15 + hash(gx, gy, 994) * 0.2;
    if (sky) { const kind = h < 0.12 ? 7 : h < 0.2 ? 6 : 4; out.push({ kind, x: bx + Math.sin(t * sp + ph) * 2.5, y: by + Math.cos(t * sp * 0.7 + ph) * 1.5 + Math.sin(t * 1.3 + ph) * 0.2, ph }); }
    else if (h < 0.5) { const kind = h < 0.2 ? 8 : h < 0.32 ? 10 : h < 0.42 ? 13 : h < 0.47 ? 12 : 15; const r = kind === 15 ? 6 : 1.6;
      const x = bx + Math.sin(t * sp * 2 + ph) * r + Math.sin(t * 3.1 + ph) * 0.3, y = by + Math.sin(t * sp * 1.4 + ph * 2) * r * 0.6; out.push({ kind, x, y, ph, dir: Math.cos(t * sp * 2 + ph) }); }
  }
  return out;
}
// Quallen im All: vor dem Inselbild zeichnen (die Inseln decken sie zu), mit sanftem Leuchten
export function skyCritters(g, L, ox, oy, c0, c1, r0, r1, t) {
  for (const c of critters(L, c0, c1, r0, r1, t, true)) {
    const X = c.x * TS - ox, Y = c.y * TS - oy, pulse = Math.sin(t * 2.2 + c.ph), fr = c.kind === 4 ? (pulse > 0 ? 4 : 5) : c.kind;
    const gr = g.createRadialGradient(X, Y - 14, 0, X, Y - 14, 22); gr.addColorStop(0, c.kind === 7 ? 'rgba(120,230,255,.22)' : c.kind === 6 ? 'rgba(255,170,200,.2)' : 'rgba(200,150,255,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - 22, Y - 36, 44, 44);
    sprite(g, fr, X, Y, 0.62 + pulse * 0.03, false);
  }
}
// Falter, Lichter, Sterngeister, Kometenvogel über den Inseln (nach dem Licht gezeichnet: sie leuchten selbst). rowT richtet sie aufrecht aus.
export function landCritters(g, L, ox, oy, c0, c1, r0, r1, t, rowT) {
  for (const c of critters(L, c0, c1, r0, r1, t, false)) {
    const X = c.x * TS - ox, Y = c.y * TS - oy - 18 - Math.abs(Math.sin(t * 4 + c.ph)) * 3; rowT?.(c.y * TS - oy);
    const flap = Math.sin(t * 14 + c.ph) > 0, fr = c.kind === 8 ? (flap ? 8 : 9) : c.kind === 10 ? (flap ? 10 : 11) : c.kind;
    g.fillStyle = 'rgba(10,6,30,.25)'; g.fillRect(Math.round(X - 4), Math.round(c.y * TS - oy - 1), 8, 2);
    sprite(g, fr, X, Y, c.kind === 15 ? 0.42 : 0.34, c.dir < 0);
  }
}
