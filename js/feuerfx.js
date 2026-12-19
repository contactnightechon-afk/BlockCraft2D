// ---------- Feuerreich: Bild und Effekte (render.js ruft das nur für Ebene 102) ----------
// Lava fließt (ChatGPT-Textur fr_t_lava, langsam treibend und pulsierend), türkise Sinterbecken (fr_t_sinterwasser), Lavafälle über die
// Terrassenkanten, Funken über der Lava, Dampf über Sinterbecken, Fumarolen und Schwefeltümpeln, Geysir-Ausbruch im Takt von geyserPhase.
// Wesen (nur Bild, aus dem Bogen fr_wesen): Lavakäfer und Salamander krabbeln, Aschefalter und Glutfalter flattern, Flammengeister schweben.
import { hash } from './util.js';
import { TS, ART, mk, sheetCell } from './art.js';
import { FRTEX, DECO } from './data.js';
import { getF, getB, ID } from './world.js';
import { geyserPhase } from './feuerreich.js';

const wrap = (v, m) => ((v % m) + m) % m;
// ---------------------------------------------------------------- Lava und Sinterwasser: Textur treibt langsam, je Bild 64×64 (2×2 Felder)
const LAVA = [], POOL = [];
function flowTile(cache, idx, f, dx, dy, glow) {
  if (!ART.wrTex) return null; let c = cache[f]; if (c) return c;
  c = mk(64, 64); const g = c.getContext('2d'), ox = wrap(f * dx, 256), oy = wrap(f * dy, 256);
  for (let y = -1; y < 1; y++) for (let x = -1; x < 1; x++) g.drawImage(ART.wrTex, idx * 256, 0, 256, 256, x * 256 + ox, y * 256 + oy, 256, 256);
  if (glow) { // Textur ist hellgelb: multipliziert wird sie tief orange mit roten Adern, dazu ein leichtes Pulsieren
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(255,128,80)'; g.fillRect(0, 0, 64, 64);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,70,10,${(0.05 + 0.05 * Math.sin(f / 32 * Math.PI * 2)).toFixed(3)})`; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'source-over'; }
  else for (let i = 0; i < 4; i++) { const x = (hash(i, f, 1391) * 62) | 0, y = (hash(i, f, 1392) * 62) | 0; g.fillStyle = i < 1 ? '#ffffff' : '#c8fff6'; g.fillRect(x, y, 2, 1); }
  cache[f] = c; return c;
}
export const frLavaTile = t => flowTile(LAVA, FRTEX.lava, ((t * 6) | 0) & 63, 1, 2, true);
export const frPoolTile = t => flowTile(POOL, FRTEX.pool, ((t * 4) | 0) & 63, 2, 1, false);

// ---------------------------------------------------------------- Lavafall: glühendes Band mit hellen Schlieren, Funken und Glut am Fuß
// Farben wie die Lava selbst (multiplizierte ChatGPT-Textur): Grund tief orange, heiße Adern gelb bis fast weiß, rote Schlieren,
// dunkle erstarrte Kruste nur an den äußeren Rändern des Stroms (le / re), oben die helle Abbruchkante, unten Glutspritzer.
const LF = { base: [214, 70, 10], deep: [158, 30, 6], mid: [246, 112, 18], hot: [255, 172, 44], white: [255, 222, 120], crust: [64, 18, 10], crust2: [104, 30, 12] };
export function drawLavaFall(g, X, Y, t, x, le = true, re = true) {
  const px = (cx, cy, w, h, c, a) => { g.fillStyle = a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`; g.fillRect(cx, cy, w, h); };
  px(X, Y, 32, 32, LF.base);
  // Ströme in 2-px-Spalten: jede Spalte eigene Geschwindigkeit, Schlieren wandern nach unten, zur Mitte des Stroms heißer
  for (let c = 0; c < 16; c++) {
    const wx = x * 16 + c, sp = 46 + hash(wx, 3, 1601) * 40, edge = (le && c < 2) || (re && c > 13);
    for (let k = 0; k < 2; k++) {
      const len = 8 + ((hash(wx, k, 1602) * 10) | 0), off = (((t * sp + hash(wx, k, 1603) * 64 + k * 23) % 48) | 0) - 12;
      const hot = hash(wx, k, 1604), col = edge ? LF.deep : hot < 0.06 ? LF.white : hot < 0.28 ? LF.hot : hot < 0.68 ? LF.mid : LF.deep;
      const y0 = Math.max(0, off), y1 = Math.min(32, off + len); if (y1 > y0) px(X + c * 2, Y + y0, 2, y1 - y0, col);
    }
  }
  // Kruste an den Außenrändern (zackig), mit glimmenden Punkten
  for (let yy = 0; yy < 32; yy += 2) {
    const sc = ((t * 40) | 0) + yy, wl = 2 + ((hash(x, sc >> 1, 1605) * 3) | 0), wr = 2 + ((hash(x + 9, sc >> 1, 1605) * 3) | 0);
    if (le) { px(X, Y + yy, wl, 2, LF.crust); px(X + wl, Y + yy, 1, 2, LF.crust2); }
    if (re) { px(X + 32 - wr, Y + yy, wr, 2, LF.crust); px(X + 31 - wr, Y + yy, 1, 2, LF.crust2); }
  }
  // Abbruchkante oben: helles Band, wo die Lava über die Kante quillt
  px(X, Y, 32, 2, LF.mid); px(X + (le ? 2 : 0), Y + 2, 32 - (le ? 2 : 0) - (re ? 2 : 0), 1, LF.hot, 0.7);
  // Fuß: Glutspritzer und kurze Funken, die in das Becken darunter springen
  for (let i = 0; i < 6; i++) { const ph = (t * 1.6 + hash(i, x, 1606)) % 1, sx = X + 2 + ((hash(i, x, 1607) * 28) | 0) + Math.round((hash(i, x, 1608) - 0.5) * 10 * ph), sy = Y + 30 - Math.round(Math.sin(ph * Math.PI) * 10);
    px(sx, sy, 2, 2, ph < 0.5 ? LF.white : LF.hot, (1 - ph * 0.7).toFixed(2)); }
  px(X, Y + 29, 32, 3, LF.deep, 0.45);
}
// ---------------------------------------------------------------- Funken über der Lava, Dampf über Wasser und Fumarolen
const STEAMB = new Set();
export function fireAir(g, L, ox, oy, c0, c1, r0, r1, t) {
  if (!STEAMB.size) for (const k of ['frFumarole', 'frGeyserS', 'frSulfPool', 'frFountain']) if (DECO[k]) STEAMB.add(DECO[k]);
  for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
    const f = getF(L, x, y), b = getB(L, x, y), X = x * TS - ox, Y = y * TS - oy;
    if (f === ID.lava && hash(x, y, 1401) < 0.09) { // Funken steigen auf und verglühen
      for (let i = 0; i < 2; i++) { const sp = 18 + hash(x, y + i, 1402) * 16, ph = wrap(t * sp / 40 + hash(x, i, 1403), 1), yy = ph * 40, a = 1 - ph;
        const sx = X + 6 + hash(x, y, 1404 + i) * 20 + Math.sin(t * 3 + i + x) * 3; g.fillStyle = `rgba(255,${(200 - ph * 120) | 0},80,${a.toFixed(2)})`; g.fillRect(sx | 0, (Y + 18 - yy) | 0, ph < 0.3 ? 2 : 1, ph < 0.3 ? 2 : 1); }
      if (hash(x, y, 1405) < 0.25) { const q = wrap(t * 0.6 + hash(x, y, 1406) * 5, 3); if (q < 0.6) { const r = q / 0.6; g.fillStyle = `rgba(255,220,120,${(1 - r).toFixed(2)})`; const cx = X + 10 + hash(x, y, 1407) * 12, cy = Y + 12 + hash(x, y, 1408) * 10; g.fillRect((cx - 3 * r) | 0, cy | 0, Math.max(1, 6 * r) | 0, 2); g.fillRect(cx | 0, (cy - 3 * r) | 0, 2, Math.max(1, 6 * r) | 0); } } // Blase platzt
    }
    const pool = f === ID.water && hash(x, y, 1411) < 0.22, vent = b && STEAMB.has(b);
    if (pool || vent) { // Dampfschwaden: helle 4-px-Blöcke, die aufsteigen, wachsen und verblassen
      const n = vent ? 4 : 2;
      for (let i = 0; i < n; i++) { const ph = wrap(t * (vent ? 0.32 : 0.2) + i / n + hash(x, y, 1412) , 1), a = (1 - ph) * (vent ? 0.5 : 0.32), s = 4 + ph * 10;
        const sx = X + 16 + Math.sin(t * 0.9 + i * 2 + x) * (4 + ph * 8) - s / 2, sy = Y + (vent ? 10 : 18) - ph * (vent ? 56 : 30) - s / 2;
        g.fillStyle = `rgba(236,246,240,${a.toFixed(2)})`; g.fillRect(Math.round(sx / 2) * 2, Math.round(sy / 2) * 2, s | 0, s | 0); }
    }
  }
}

// ---------------------------------------------------------------- Geysir: Bild je Phase (ruhig, brodelt, Ausbruch) + türkise Säule beim Ausbruch
export const geyserCell = (x, y, t) => { const p = geyserPhase(x, y, t); return p === 0 ? 0 : p === 1 ? 1 : (((t * 8) | 0) & 1) ? 3 : 2; };
// lava = Glutschlot (außerhalb der Sinterterrassen): gleiche Säule in Lavafarben, vorher glimmt und funkt der Schlot, danach Rauch
const GP = { water: ['#3fb8b0', '#9ff3e6', '#f2fffb', '#e6fffa', '#8fe8dc', '#f4fffb'], lava: ['#a8300c', '#ff7a1a', '#ffd25a', '#ffb040', '#ff5a14', '#5a3a34'] };
export function drawFireGeyser(g, X, Y, x, y, t, lava = false) {
  const C = lava ? GP.lava : GP.water, P = 4 + hash(x, y, 1301) * 2.5, q = (t + hash(x, y, 1302) * P) % P;
  if (lava && q < 0.8) { for (let i = 0; i < 4; i++) { const ph = (t * 1.8 + i / 4) % 1; g.fillStyle = ph < 0.5 ? '#ffd25a' : '#ff7a1a'; g.fillRect(Math.round(X - 6 + hash(i, (t * 2) | 0, x) * 12), Math.round(Y - 2 - ph * 18), 2, 2); } return; } // grollt: Funken
  if (lava && q > 2.4 && q < 3.6) { const k = (q - 2.4) / 1.2; g.globalAlpha = 0.45 * (1 - k); for (let i = 0; i < 5; i++) { const s = 4 + k * 8; g.fillStyle = C[5]; g.fillRect(Math.round(X - s / 2 + Math.sin(t + i * 2) * (3 + k * 6)), Math.round(Y - 10 - k * 40 - i * 6), s | 0, s | 0); } g.globalAlpha = 1; return; } // Rauch danach
  if (q < 0.8 || q > 2.4) return;
  const u = (q - 0.8) / 1.6, Hm = 84 * Math.pow(Math.sin(Math.PI * Math.min(u, 0.999)), 0.5), px = (cx, cy, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(cx), Math.round(cy), w, h); };
  for (let yy = 0; yy < Hm; yy += 2) { const k = yy / Math.max(1, Hm), wv = 5 + k * 5 + Math.sin(t * 30 + yy * 0.7) * 1.5, wob = Math.sin(t * 9 + yy * 0.25) * 1.5;
    px(X - wv + wob - 1, Y - yy, 1, 2, C[0]); px(X + wv + wob, Y - yy, 1, 2, C[0]); px(X - wv + wob, Y - yy, wv * 2, 2, C[1]); px(X - wv * 0.45 + wob, Y - yy, Math.max(2, wv * 0.9), 2, C[2]); }
  for (let i = 0; i < 14; i++) { const t0 = i * 0.08, dt = u * 1.6 - t0; if (dt <= 0 || dt > 1.2) continue; const vx = (hash(i, x, y + 1303) - 0.5) * 50, vy = 60 + hash(i, y, x + 1304) * 40;
    const dy = Hm * 0.8 + vy * dt - 110 * dt * dt; if (dy < -2) continue; px(X + vx * dt, Y - dy, 2, 2, i % 3 ? C[3] : C[4]); }
  g.globalAlpha = 0.55; for (let i = 0; i < 8; i++) px(X - 14 + hash(i, (t * 8) | 0, x) * 28, Y - 4 - hash(i, (t * 8) | 0, y) * 10, 4, 4, lava ? C[1] : C[5]); g.globalAlpha = 1;
}

// ---------------------------------------------------------------- Wesen (nur Bild)
// Je Zelle von 9 Feldern höchstens eines; Art und Bahn aus der Zelle, über Lava nur Flammengeister und Feuerbälle.
const SP = i => sheetCell('fr_wesen', i);
function sprite(g, i, x, y, sc, flip) { const s = SP(i); if (!s) return; const w = s.w * sc, h = s.h * sc;
  if (flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(s.im, s.sx, s.sy, s.w, s.h, Math.round(-w / 2), Math.round(y - h), Math.round(w), Math.round(h)); g.restore(); }
  else g.drawImage(s.im, s.sx, s.sy, s.w, s.h, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); }
const ground = (L, x, y) => { const f = getF(L, Math.floor(x), Math.floor(y)); return f && f !== ID.lava && f !== ID.water && !getB(L, Math.floor(x), Math.floor(y)); };
export function fireCritters(g, L, ox, oy, c0, c1, r0, r1, t, rowT) {
  const C = 9;
  for (let gy = Math.floor(r0 / C) - 1; gy <= Math.floor(r1 / C) + 1; gy++) for (let gx = Math.floor(c0 / C) - 1; gx <= Math.floor(c1 / C) + 1; gx++) {
    const h = hash(gx, gy, 1501); if (h > 0.7) continue;
    const bx = gx * C + 2 + hash(gx, gy, 1502) * (C - 4), by = gy * C + 2 + hash(gx, gy, 1503) * (C - 4), ph = hash(gx, gy, 1504) * 6.28, sp = 0.15 + hash(gx, gy, 1505) * 0.2;
    const overLava = getF(L, Math.floor(bx), Math.floor(by)) === ID.lava;
    let kind, x, y, fly = true, sc = 0.34, flip = false, fr;
    if (overLava) { if (h > 0.3) continue; kind = h < 0.12 ? 15 : 6; x = bx + Math.sin(t * sp + ph) * 2; y = by + Math.cos(t * sp * 0.8 + ph) * 1.2; fr = kind === 6 ? (Math.sin(t * 6 + ph) > 0 ? 6 : 7) : 15; sc = kind === 15 ? 0.36 : 0.32; }
    else if (h < 0.2) { kind = 'beetle'; fly = false; const d = Math.sin(t * sp * 0.8 + ph); x = bx + d * 1.8; y = by; if (!ground(L, x, y)) continue; flip = Math.cos(t * sp * 0.8 + ph) < 0; fr = Math.abs(Math.cos(t * sp * 0.8 + ph)) < 0.15 ? 4 : 5; sc = 0.3; }
    else if (h < 0.3) { kind = 'sal'; fly = false; const d = Math.sin(t * sp * 0.5 + ph); x = bx + d * 2.4; y = by; if (!ground(L, x, y)) continue; const v = Math.cos(t * sp * 0.5 + ph); flip = v > 0; fr = Math.abs(v) < 0.2 ? 0 : 2; sc = 0.36; }
    else if (h < 0.46) { kind = 'moth'; x = bx + Math.sin(t * sp * 2 + ph) * 1.6 + Math.sin(t * 3.1 + ph) * 0.3; y = by + Math.sin(t * sp * 1.4 + ph * 2) * 1; const fl = Math.sin(t * 14 + ph) > 0; fr = h < 0.38 ? (fl ? 10 : 11) : (fl ? 8 : 9); flip = Math.cos(t * sp * 2 + ph) < 0; }
    else if (h < 0.56) { kind = 'wisp'; x = bx + Math.sin(t * sp + ph) * 2.5; y = by + Math.cos(t * sp * 0.7 + ph) * 1.5; fr = Math.sin(t * 6 + ph) > 0 ? 6 : 7; sc = 0.3; }
    else if (h < 0.6) { kind = 'chick'; fly = false; x = bx + Math.sin(t * sp + ph) * 1.2; y = by; if (!ground(L, x, y)) continue; fr = 13; flip = Math.cos(t * sp + ph) < 0; sc = 0.34; }
    else if (h < 0.63) { kind = 'fox'; fly = false; x = bx + Math.sin(t * sp * 0.6 + ph) * 3; y = by; if (!ground(L, x, y)) continue; fr = 14; flip = Math.cos(t * sp * 0.6 + ph) < 0; sc = 0.42; }
    else if (h < 0.66) { kind = 'slime'; fly = false; x = bx; y = by; if (!ground(L, x, y)) continue; fr = 12; sc = 0.32 + Math.abs(Math.sin(t * 3 + ph)) * 0.03; }
    else continue;
    if (!fly && getF(L, Math.floor(x), Math.floor(y)) === 0) continue;
    const X = x * TS - ox, Y = y * TS - oy - (fly ? 18 + Math.abs(Math.sin(t * 4 + ph)) * 3 : -6); rowT?.(y * TS - oy);
    g.fillStyle = 'rgba(20,6,4,.28)'; g.fillRect(Math.round(X - 4), Math.round(y * TS - oy + (fly ? -1 : 5)), 8, 2);
    if (fly || kind === 'fox' || kind === 'slime') { const gr = g.createRadialGradient(X, Y - 8, 0, X, Y - 8, 16); gr.addColorStop(0, 'rgba(255,150,60,.18)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gr; g.fillRect(X - 16, Y - 24, 32, 32); }
    sprite(g, fr, X, Y, sc, flip);
  }
}
