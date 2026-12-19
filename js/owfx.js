// Lebendige Oberwelt (19.12.2026): kleine Tiere als Umgebung, nicht angreifbar – Bogen ow_wesen (ChatGPT, 4×4 à 64 px, je Tier Stand + Bewegung).
// Je 11er-Zelle höchstens ein Tier, passend zum Biom und zur Tageszeit; es läuft auf freiem Grund hin und her, hüpft oder pickt,
// und flieht, wenn man ihm zu nahe kommt. Eulen sitzen nur nachts, Glühwürmchen leuchten nur nachts (nach dem Licht gezeichnet).
import { hash } from './util.js';
import { TS, sheetCell, GKIND } from './art.js';
import { roofsNear } from './cities.js';
import { getF, getB, ID, surf } from './world.js';
import { objInfo } from './data.js';

// Tier: Bildfelder [stehen, bewegen], Größe, Gangart, Biome
const KIND = {
  fox: { c: [0, 1], sc: 0.5, gait: 'trot', sp: 0.5, rg: 2.6, bi: ['forest', 'autumn', 'taiga', 'birch', 'meadow'] },
  deer: { c: [2, 3], sc: 0.58, gait: 'graze', sp: 0.25, rg: 1.6, bi: ['forest', 'birch', 'meadow', 'ancient', 'highland', 'cherry'] },
  squirrel: { c: [4, 5], sc: 0.4, gait: 'hop', sp: 0.7, rg: 1.8, bi: ['forest', 'autumn', 'birch', 'taiga', 'ancient'] },
  owl: { c: [6, 7], sc: 0.44, gait: 'perch', night: 1, bi: ['forest', 'mystic', 'ancient', 'taiga', 'swamp'] },
  frog: { c: [8, 9], sc: 0.34, gait: 'hop', sp: 0.5, rg: 1.4, wet: 1, bi: ['swamp', 'jungle', 'meadow', 'forest', 'flowers', 'mystic'] },
  hare: { c: [10, 11], sc: 0.42, gait: 'hop', sp: 0.8, rg: 2.4, bi: ['snow', 'mountain', 'highland', 'taiga'] },
  bird: { c: [12, 13], sc: 0.32, gait: 'peck', sp: 0.4, rg: 1.2, day: 1, bi: ['meadow', 'flowers', 'cherry', 'birch', 'wisteria', 'savanna', 'beach'] },
};
const FLY = { c: [14, 15], bi: new Set(['meadow', 'swamp', 'forest', 'mystic', 'flowers', 'jungle', 'birch', 'cherry', 'wisteria', 'ancient']) };
const BUILTK = new Set(['brick', 'mossbrick', 'plank', 'path']);
const HC = new Map(); // Dach samt Rand, je Feld zwischengespeichert
const inHouse = (x, y) => { const k = x * 65536 + y; let v = HC.get(k); if (v === undefined) { if (HC.size > 6000) HC.clear(); v = roofsNear(x, y).some(r => x >= r.x0 - 1 && y >= r.y0 - 1 && x <= r.x0 + r.w && y <= r.y0 + r.h); HC.set(k, v); } return v; };
const free = (x, y) => { const f = getF(0, x, y); if (!f || f === ID.water || f === ID.lava) return false; const k = GKIND[f]; if (!k || BUILTK.has(k) || inHouse(x, y)) return false; /* nur Naturboden, nie in Häusern oder unter Dächern */ const b = getB(0, x, y); return !b || !!objInfo(b)?.walk; };
const nearWater = (x, y) => getF(0, x + 1, y) === ID.water || getF(0, x - 1, y) === ID.water || getF(0, x, y + 1) === ID.water || getF(0, x, y - 1) === ID.water || getF(0, x + 2, y) === ID.water || getF(0, x - 2, y) === ID.water;
const RCACHE = new Map(); // freie Laufstrecke je Zelle (Änderungen der Welt prüft der Lauf selbst nach)
function sprite(g, idx, X, Y, sc, flip, a = 1) {
  const c = sheetCell('ow_wesen', idx); if (!c) return; const w = c.w * sc, h = c.h * sc;
  g.save(); g.globalAlpha = a; g.translate(Math.round(X), Math.round(Y)); if (flip) g.scale(-1, 1); g.drawImage(c.im, c.sx, c.sy, c.w, c.h, Math.round(-w / 2), Math.round(-h), Math.round(w), Math.round(h)); g.restore();
}
/** pass 'pre' (vor dem Licht: Tiere) oder 'post' (nach dem Licht: Glühwürmchen) */
export function owCritters(g, ox, oy, c0, c1, r0, r1, t, rowT, G, pass) {
  if (!sheetCell('ow_wesen', 0)) return;
  const hr = ((G.time % 1) + 1) % 1 * 24, night = hr < 5.5 || hr > 20.5, dusk = hr > 19 || hr < 6.5, p = G.player, C = 11;
  for (let gy = Math.floor(r0 / C) - 1; gy <= Math.floor(r1 / C) + 1; gy++) for (let gx = Math.floor(c0 / C) - 1; gx <= Math.floor(c1 / C) + 1; gx++) {
    const h = hash(gx, gy, 2101), bx = Math.floor(gx * C + 2 + hash(gx, gy, 2102) * (C - 4)), by = Math.floor(gy * C + 2 + hash(gx, gy, 2103) * (C - 4)), ph = hash(gx, gy, 2104) * 6.28;
    const o = surf(bx, by); if (o.water) continue;
    if (pass === 'post') { // Glühwürmchen: kleine Schwärme in der Dämmerung und nachts
      if (!dusk || h > 0.55 || !FLY.bi.has(o.bi)) continue;
      for (let k = 0; k < 5; k++) { const q = ph + k * 1.7, x = bx + Math.sin(t * 0.4 + q) * 2.2 + Math.sin(t * 1.1 + q * 2) * 0.5, y = by + Math.cos(t * 0.33 + q * 1.3) * 1.6;
        const glow = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.3 + q * 3)), X = x * TS - ox, Y = y * TS - oy - 14 - Math.sin(t * 1.7 + q) * 6;
        g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(X, Y, 0, X, Y, 9); gr.addColorStop(0, `rgba(230,255,120,${0.55 * glow})`); gr.addColorStop(1, 'rgba(230,255,120,0)'); g.fillStyle = gr; g.fillRect(X - 9, Y - 9, 18, 18); g.restore();
        if (glow > 0.6 && k < 2) sprite(g, FLY.c[((t * 8 + k) | 0) % 2], X, Y + 6, 0.22, Math.cos(t * 0.4 + q) < 0, glow); }
      continue;
    }
    if (h > 0.42) continue;
    const list = Object.entries(KIND).filter(([, K]) => K.bi.includes(o.bi) && !(K.night && !night) && !(K.day && dusk));
    if (!list.length) continue;
    const [kind, K] = list[(hash(gx, gy, 2105) * list.length) | 0];
    if (K.wet && !nearWater(bx, by)) continue;
    if (!free(bx, by)) continue;
    // freie Strecke links/rechts (bis rg Felder), gleiche Höhe
    const key = gx + ',' + gy; let rg = RCACHE.get(key);
    if (rg == null) { rg = [0, 0]; for (const sd of [-1, 1]) { let n = 0; while (n < Math.ceil(K.rg || 0) && free(bx + sd * (n + 1), by) && surf(bx + sd * (n + 1), by).h === o.h) n++; rg[sd < 0 ? 0 : 1] = n; } if (RCACHE.size > 4000) RCACHE.clear(); RCACHE.set(key, rg); }
    else if (!free(Math.floor(bx - rg[0]), by) || !free(bx + rg[1], by)) { RCACHE.delete(key); continue; } // dort wurde gebaut
    let x = bx + 0.5, y = by + 0.6, moving = false, flip = hash(gx, gy, 2106) < 0.5, hop = 0;
    const span = (rg[0] + rg[1]) / 2, mid = bx + 0.5 + (rg[1] - rg[0]) / 2;
    if (K.gait !== 'perch' && span > 0) {
      const cyc = t * (K.sp || 0.4) * 0.5 + ph; // Wechsel aus Laufen und Verweilen
      const w = Math.sin(cyc), pause = Math.abs(Math.cos(cyc * 0.5)) < 0.45;
      x = mid + Math.max(-1, Math.min(1, w * 1.3)) * span; const v = Math.cos(cyc);
      moving = Math.abs(w) < 0.75 && !pause; flip = v < 0;
      if (K.gait === 'graze') moving = moving && Math.sin(cyc * 3) > 0.2;
      if (K.gait === 'peck') moving = false;
    }
    // Flucht: zu nah → davonlaufen und ausblenden, kommt später wieder
    let a = 1; const d = Math.hypot(p.x - x, p.y - y);
    if (d < 3.2 && K.gait !== 'perch') { const k = (3.2 - d) / 3.2, dir = x >= p.x ? 1 : -1; x += dir * k * 3; moving = true; flip = dir < 0; a = 1 - k * 1.1; if (a <= 0.05) continue; }
    if (K.gait === 'hop' && moving) hop = Math.abs(Math.sin(t * 9 + ph)) * 5;
    if (K.gait === 'peck') hop = Math.max(0, Math.sin(t * 5 + ph)) > 0.85 ? -1 : 0;
    const X = x * TS - ox, Y = y * TS - oy;
    rowT?.(Y);
    g.fillStyle = 'rgba(20,14,40,.22)'; g.beginPath(); g.ellipse(Math.round(X), Math.round(Y), 7 * K.sc * 2, 2.2, 0, 0, 7); g.fill();
    let cell = K.c[0];
    if (K.gait === 'perch') cell = ((t * 0.7 + ph) % 4) < 0.25 ? K.c[1] : K.c[0]; // Eule blinzelt
    else if (moving) cell = ((t * (K.gait === 'hop' ? 4.5 : 6) + ph) | 0) % 2 ? K.c[1] : K.c[0];
    sprite(g, cell, X, Y - hop, K.sc, flip, a);
  }
}
