// Werkzeugkasten für die Tier- und Monster-Mechaniken (mobtraits.js, mob_tiere.js, mob_monster.js):
// Einstellungen an einer Stelle, Zustand je Wesen (m.T), Bodenspuren (Gras, Schleim, Netze, Glut, Eis …),
// Wirkungen auf die Spielfigur (bremsen, festhalten, stoßen, ziehen), Vorwarnungen, Sprünge und ein Körper-Zeichner
// für besondere Haltungen (schlafen, einrollen, liegen, kopfüber). Alles in Pixel-Blöcken, keine weichen Verläufe.
import { G, hour, isNight } from './game.js';
import { Shot, moveBody } from './entities.js';
import { TS, drawCell, sheetCell, footOf, flashCell, mk } from './art.js';
import { getF, getB, isTree, ID, walkable } from './world.js';
import { DB, DECOKIND, block } from './data.js';
import { EL } from './entities.js';
import { dist } from './util.js';

// ---------------------------------------------------------------- Einstellungen (alle Werte an einer Stelle)
export const MTC = {
  on: true,                                              // alles abschalten: mobt('aus')
  sleep: { fall: 0.18, near: 1.4, run: 3.6, cd: [25, 50] }, // Einschlafen je s, Weck-Abstand (immer / bei Rennen, Schlagen), Wachzeit danach
  herd: { gap: 2.6, look: 7, chain: 1.1 },              // Abstand zum Leittier, Suchradius, Abstand in einer Reihe (Kamele, Enten)
  feed: { near: 7, eat: 1.0, tame: 3, pause: 1.6 },     // Lockweite, Stillstehen bis zum Fressen, Fütterungen bis zutraulich, Pause dazwischen
  hunt: { look: 9, every: [50, 110], catch: 0.45, give: 12 }, // Beutesuche, Pause zwischen Jagden, Fangchance, Aufgeben nach s
  cour: { at: 0.25, flee: 3, desp: 1.25 },              // Lebensanteil für Rückzug, Fluchtdauer, Tempo danach (verzweifelt)
  dec: { max: 160 },                                     // höchstens so viele Bodenspuren gleichzeitig
  webs: { max: 12, slow: 0.35 }, embers: { max: 40 },
  spread: { gap: 45, max: 24 },                          // Blumen durch Falter und Bienen: höchstens eine je 45 s, insgesamt 24 je Spielstart
  eggs: { every: [110, 230], hatch: 70, grow: 240, max: 6 },
  nuts: { every: [50, 110], tree: 0.22, wait: 240 },
};

// ---------------------------------------------------------------- kleine Helfer
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[(Math.random() * a.length) | 0];
export const dP = m => dist(m.x, m.y, G.player.x, G.player.y);
export const dM = (a, b) => dist(a.x, a.y, b.x, b.y);
export const alive = o => o && !o.dead && G.mobs.includes(o);
export const daySurf = () => G.L === 0 && !isNight();
export const spdOf = m => (m.D.fast ? 3.2 : 2.2) * (m.slow ? 0.4 : 1);
export const holdsTorch = () => { const it = G.inv[G.sel]; return !!(it && (it.k === DB.ids.torch || it.k === 28)) || G.lightT > 0; };
export const solid = (x, y) => G.solidAt(Math.floor(x), Math.floor(y));
export const waterAt = (x, y) => getF(G.L, Math.floor(x), Math.floor(y)) === ID.water;
export const lavaAt = (x, y) => getF(G.L, Math.floor(x), Math.floor(y)) === ID.lava;
export const isTreeAt = (x, y) => isTree(G.L, x, y) || DECOKIND[getB(G.L, x, y)] === 't';
export const freeAt = (x, y) => walkable(G.L, x, y) && !getB(G.L, x, y) && getF(G.L, x, y) !== ID.water;
const GR = new Map();
export const grassAt = (x, y) => { const f = getF(G.L, x, y); let v = GR.get(f); if (v == null) { v = /Gras|Wiese|Moos|Klee/.test(block(f)?.n || ''); GR.set(f, v); } return v; };
// Ruhezeit: 'day' = schläft nachts, 'night' = schläft tagsüber (nur an der Oberfläche)
export const restNow = act => { if (G.L !== 0) return false; const h = hour(); return act === 'day' ? h > 21.5 || h < 5.5 : act === 'night' ? h > 7.5 && h < 18.5 : false; };
// Anderer Wesen in der Nähe (ohne Schleife über alle Paare: wird nur selten aufgerufen)
export function near(m, r, f) { const out = []; for (const o of G.mobs) if (o !== m && !o.dead && Math.abs(o.x - m.x) < r && Math.abs(o.y - m.y) < r && dM(o, m) < r && (!f || f(o))) out.push(o); return out; }
export function nearest(m, r, f) { let b = null, bd = r; for (const o of G.mobs) { if (o === m || o.dead || Math.abs(o.x - m.x) > r || Math.abs(o.y - m.y) > r) continue; const d = dM(o, m); if (d < bd && (!f || f(o))) { bd = d; b = o; } } return b; }
// Nächstes Feld (ringweise von innen nach außen), das test(x, y) erfüllt
export function findTile(cx, cy, r, test) {
  const X = Math.floor(cx), Y = Math.floor(cy);
  for (let k = 0; k <= r; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue; if (test(X + dx, Y + dy)) return [X + dx, Y + dy]; }
  return null;
}
export function walkTo(m, x, y, spd, dt) { const dx = x - m.x, dy = y - m.y, l = Math.hypot(dx, dy) || 1; return m.walk(G, dx / l * spd, dy / l * spd, dt); }
export function walkFrom(m, x, y, spd, dt) { const dx = m.x - x, dy = m.y - y, l = Math.hypot(dx, dy) || 1; if (m.walk(G, dx / l * spd, dy / l * spd, dt)) return true; const s = (m.id & 1) ? 1 : -1; return m.walk(G, -dy / l * spd * s, dx / l * spd * s, dt); }
export const face = (m, x) => { if (Math.abs(x - m.x) > 0.3) { const s = x > m.x ? 1 : -1; if (m.turn) m.turn(s); else m.dir = s; } };
// Von welcher Seite kommt ein Treffer? (Wesen schauen nach links/rechts; von oben/unten zählt als Seite)
export function sideOf(m, o) {
  let ax = G.player.x; if (o?.kb && (o.kb[0] || o.kb[1])) ax = m.x - o.kb[0];
  const dx = ax - m.x; if (Math.abs(dx) < 0.25) return 'side'; return dx * m.dir > 0 ? 'front' : 'back';
}
// Wasser-Treffer: Element Flut oder Miras Wasserschuss
export const wetHit = o => o?.el === 1 || (o?.src === 'shot' && G.party[G.act]?.def?.id === 'mira');

// ---------------------------------------------------------------- Zustand je Wesen
export function S0(m) { return m.T || (m.T = { age: 0, cd: 1 + Math.random() * 2, atk0: m.atk, spd: 1, dy: 0, wakeCd: Math.random() * 20, huntCd: rnd(10, 40), trust: 0, light: 1, feedT: 0 }); }
// Grundtakt, wenn eine Mechanik das Bild übernimmt (sonst macht das Mob.update)
export function tickBase(m, dt) {
  m.t += dt; m.flash = Math.max(0, m.flash - dt); m.slow = Math.max(0, m.slow - dt);
  m.hurtT = Math.max(0, (m.hurtT || 0) - dt); m.relT = Math.max(0, (m.relT || 0) - dt); m.aim = 0; // Kampf-Animationen
  if (m.aura) { m.aura.t -= dt; if (m.aura.t <= 0) m.aura = null; }
  if (m.burn > 0) { m.burn -= dt; if ((m.t * 2 | 0) !== ((m.t - dt) * 2 | 0)) G.damageMob(m, Math.max(1, m.max * 0.03), { el: 0, dot: 1 }); }
  if (m.kb[0] || m.kb[1]) { moveBody(G, m, m.kb[0], m.kb[1], dt, m.r); m.kb[0] *= 0.82; m.kb[1] *= 0.82; if (Math.abs(m.kb[0]) + Math.abs(m.kb[1]) < 0.1) m.kb = [0, 0]; }
  if (m.atkT > 0) { m.atkT -= dt; if (m.atkT <= 0) m.st = 'idle'; }
}
// Tempo-Faktor nach dem normalen Schritt: langsamer = Weg zurücknehmen, schneller = Weg verlängern
export function applySpd(m, k, x0, y0, dt) {
  if (k === 1 || !(dt > 0)) return; const dx = m.x - x0, dy = m.y - y0; if (!dx && !dy) return;
  if (k < 1) { m.x = x0 + dx * k; m.y = y0 + dy * k; } else moveBody(G, m, dx / dt * (k - 1), dy / dt * (k - 1), dt, m.r);
}
// Vorwarnung: Wesen hält inne (geduckt, „!“ blinkt), danach passiert then()
export function tele(m, S, kind, t, then) { S.tel = { kind, t, T: t, then }; m.st = 'wind'; }
export function teleTick(m, S, dt) { const T = S.tel; T.t -= dt; if (T.t <= 0) { S.tel = null; m.st = 'idle'; T.then?.(); } }
// Sprung im Bogen (über Hindernisse, auf Beute, auf die Figur); Ziel muss begehbar sein
const okLand = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); return walkable(G.L, X, Y) && !G.solidAt(X, Y) && getF(G.L, X, Y) !== ID.lava; };
export function leap(m, S, x1, y1, dur, h, then, water) {
  let tx = x1, ty = y1; const ok = (x, y) => okLand(x, y) || (water && waterAt(x, y));
  if (!ok(tx, ty)) { tx = m.x + (x1 - m.x) * 0.55; ty = m.y + (y1 - m.y) * 0.55; if (!ok(tx, ty)) return false; }
  S.leap = { x0: m.x, y0: m.y, x1: tx, y1: ty, t: 0, dur, h, then }; face(m, tx); return true;
}
export function leapTick(m, S, dt) {
  const L = S.leap; L.t += dt; const k = Math.min(1, L.t / L.dur);
  m.x = L.x0 + (L.x1 - L.x0) * k; m.y = L.y0 + (L.y1 - L.y0) * k; S.dy = -Math.sin(k * Math.PI) * L.h; m.moving = true;
  if (k >= 1) { S.leap = null; S.dy = 0; L.then?.(); }
}

// ---------------------------------------------------------------- Wirkungen auf die Spielfigur
export const PE = { slow: 0, slowK: 1, zone: 1, root: 0, push: null, pull: null, burnT: 0, ice: 0, slide: [0, 0] };
export function slowP(t, k) { if (PE.slow <= 0 || k < PE.slowK) PE.slowK = k; PE.slow = Math.max(PE.slow, t); }
export function rootP(t) { PE.root = Math.max(PE.root, t); }
export function pushP(vx, vy, t = 0.25) { PE.push = { vx, vy, t }; }
export function pushFrom(x, y, v, t = 0.25) { const p = G.player, a = Math.atan2(p.y - y, p.x - x); pushP(Math.cos(a) * v, Math.sin(a) * v, t); }
export function pullP(x, y, spd, t) { PE.pull = { x, y, spd, t }; }
export const spdMul = () => (PE.root > 0 ? 0.06 : 1) * (PE.slow > 0 ? PE.slowK : 1) * PE.zone;
export const TICKS = []; // weitere Takte je Bild (z. B. Funken des Funkenwichts), mobtraits.js ruft sie auf
// Rudel (Graufell, Eiswolf, Glutrüde): umkreisen, flankieren, immer nur einer springt – mit Vorwarnung
export function packTick(m, S, dt) {
  const p = G.player, d = dP(m); if (!m.anger || p.dead || d > 11) return false;
  let L = m; for (const o of G.mobs) if (o.kind === m.kind && !o.dead && o.anger && o.id < L.id && dM(o, m) < 12) L = o;
  const LS = S0(L), tok = LS.tok || (LS.tok = { id: 0, cd: 1 });
  if (L === m) tok.cd -= dt;
  if (tok.id && tok.id !== m.id && !G.mobs.some(o => o.id === tok.id && !o.dead)) tok.id = 0;
  if (tok.id === m.id) {
    if (d > 2.8) { walkTo(m, p.x, p.y, spdOf(m) * 1.15, dt); return true; }
    tele(m, S, 'leap', 0.5, () => { if (!leap(m, S, p.x, p.y, 0.3, 9, () => { hurtNear(m, 0.95, 1); tok.id = 0; tok.cd = rnd(0.7, 1.4); })) { tok.id = 0; tok.cd = 0.8; } });
    S.tel.track = 1; return true;
  }
  if (!tok.id && tok.cd <= 0 && d < 5) { tok.id = m.id; return true; }
  S.ca = (S.ca ?? Math.atan2(m.y - p.y, m.x - p.x)) + dt * 0.55 * ((m.id & 1) ? 1 : -1);
  if (!walkTo(m, p.x + Math.cos(S.ca) * 2.8, p.y + Math.sin(S.ca) * 2.2, spdOf(m) * 0.95, dt)) S.ca += 0.6;
  face(m, p.x); return true;
}
export function hurtNear(m, r, k = 1, el) { if (dP(m) < r && !G.player.jump) { G.hurtPlayer(Math.max(1, Math.round(m.atk * k)), m, el ?? m.D.el); return true; } return false; }
export function peReset() { Object.assign(PE, { slow: 0, slowK: 1, zone: 1, root: 0, push: null, pull: null, burnT: 0, ice: 0, slide: [0, 0] }); }

// ---------------------------------------------------------------- Bodenspuren (werden mit den Figuren sortiert gezeichnet)
const sr = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
const q2 = v => Math.round(v / 2) * 2;
export const DEC = [];
export class Dec {
  constructor(kind, x, y, o = {}) { this.kind = kind; this.px = x; this.py = y; this.x = x; this.y = y - 0.45; this.t = 0; this.dur = 30; this.r = 0.55; this.seed = (Math.random() * 1e9) | 0; Object.assign(this, o); }
  draw(g, ox, oy) { const f = DDRAW[this.kind]; if (f) f(g, Math.round(this.px * TS - ox), Math.round(this.py * TS - oy), this, Math.max(0, Math.min(1, this.t / 0.4, (this.dur - this.t) / Math.min(4, this.dur * 0.3)))); }
}
export function addDec(kind, x, y, o) {
  if (DEC.length >= MTC.dec.max) { const i = DEC.findIndex(d => !d.keep); if (i < 0) return null; DEC.splice(i, 1); }
  const d = new Dec(kind, x, y, o); DEC.push(d); return d;
}
export const decNear = (kind, x, y, r) => DEC.find(d => d.kind === kind && Math.abs(d.px - x) < r && Math.abs(d.py - y) < r);
export const decCount = (kind, f) => { let n = 0; for (const d of DEC) if (d.kind === kind && (!f || f(d))) n++; return n; };
export const delDec = d => { const i = DEC.indexOf(d); if (i >= 0) DEC.splice(i, 1); };
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const DDRAW = {
  graze(g, X, Y, d, k) { const r = sr(d.seed); g.globalAlpha = 0.85 * k; for (let i = 0; i < 10; i++) { const x = X + q2(r() * 22 - 11), y = Y + q2(r() * 8 - 4); box(g, x, y, 2, 2, r() < 0.5 ? '#3f6a2e' : '#577f3a'); if (r() < 0.35) box(g, x, y - 2, 2, 2, '#7da653'); } g.globalAlpha = 1; },
  slime(g, X, Y, d, k) { const r = sr(d.seed); g.globalAlpha = 0.55 * k; box(g, X - 4, Y - 1, 8, 2, '#a9d8f0'); box(g, X - 2 + q2(r() * 2), Y - 3, 4, 2, '#cdeeff'); g.globalAlpha = 0.9 * k; if (((performance.now() / 400 + d.seed) | 0) % 3 === 0) box(g, X - 1, Y - 3, 2, 2, '#ffffff'); g.globalAlpha = 1; },
  egg(g, X, Y, d, k) {
    const w = d.dur - d.t < 8 ? (((d.t * 10) | 0) % 2 ? 1 : -1) : 0; g.globalAlpha = k;
    box(g, X - 4, Y, 8, 2, 'rgba(20,14,40,.3)'); box(g, X - 3 + w, Y - 9, 6, 9, '#5e4c38'); box(g, X - 4 + w, Y - 7, 8, 5, '#5e4c38');
    box(g, X - 2 + w, Y - 8, 4, 7, '#f4ead2'); box(g, X - 3 + w, Y - 6, 6, 3, '#f4ead2'); box(g, X - 1 + w, Y - 7, 2, 2, '#ffffff'); box(g, X + 1 + w, Y - 3, 1, 1, '#c9b48a'); g.globalAlpha = 1;
  },
  hole(g, X, Y, d, k) { g.globalAlpha = k; box(g, X - 7, Y - 3, 14, 2, '#7a5634'); box(g, X - 6, Y - 1, 12, 3, '#2a1d12'); box(g, X - 5, Y + 2, 10, 2, '#6b4a2a'); g.globalAlpha = 1; },
  nut(g, X, Y, d, k) { g.globalAlpha = k; box(g, X - 5, Y - 2, 10, 3, '#6b4a2a'); box(g, X - 3, Y - 4, 6, 2, '#8a6236'); box(g, X - 1, Y - 5, 2, 1, '#b07a3c'); g.globalAlpha = 1; },
  web(g, X, Y, d, k) {
    const r = sr(d.seed), cx = X, cy = Y - 6; g.globalAlpha = 0.7 * k; g.fillStyle = '#e9f1f8';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + (r() - 0.5) * 0.3; for (let s = 2; s <= 13; s += 2) g.fillRect(Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s * 0.62), 1, 1); }
    for (const R of [5, 10]) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.62), 1, 1); }
    g.globalAlpha = 1;
  },
  ember(g, X, Y, d, k) {
    const r = sr(d.seed), f = (performance.now() / 140) | 0; g.globalAlpha = 0.5 * k; box(g, X - 6, Y - 2, 12, 4, '#2a1a14'); g.globalAlpha = k;
    for (let i = 0; i < 4; i++) { const x = X + q2(r() * 10 - 5), y = Y + q2(r() * 4 - 2); box(g, x, y, 2, 2, (f + i) % 3 ? '#ff7a2a' : '#ffd060'); } g.globalAlpha = 1;
  },
  fire(g, X, Y, d, k) {
    const r = sr(d.seed), f = (performance.now() / 90) | 0; g.globalAlpha = k;
    for (let i = 0; i < 3; i++) { const x = X + q2(r() * 14 - 7), h = 4 + ((f + i * 3) % 3) * 2; box(g, x, Y - h, 2, h, '#ff5a1a'); box(g, x, Y - h + 2, 2, Math.max(2, h - 4), '#ffb040'); box(g, x, Y - 2, 2, 2, '#fff2a0'); } g.globalAlpha = 1;
  },
  ice(g, X, Y, d, k) {
    g.globalAlpha = 0.5 * k; for (let row = -3; row <= 3; row++) { const w = (4 - Math.abs(row)) * 6; box(g, X - w, Y + row * 2 - 1, w * 2, 2, '#cdeeff'); }
    g.globalAlpha = 0.9 * k; const r = sr(d.seed); box(g, X + q2(r() * 16 - 8), Y - 2, 2, 2, '#ffffff'); box(g, X + q2(r() * 16 - 8), Y + 2, 2, 2, '#ffffff'); g.globalAlpha = 1;
  },
  spore(g, X, Y, d, k) { const r = sr(d.seed); g.globalAlpha = 0.6 * k; for (let i = 0; i < 14; i++) { const a = r() * 6.283 + d.t * (0.3 + r() * 0.5), R = r() * d.r * TS; box(g, q2(X + Math.cos(a) * R), q2(Y - 6 + Math.sin(a) * R * 0.55 - d.t * 2 * r()), 2, 2, r() < 0.5 ? '#d8e8a0' : '#b9d27a'); } g.globalAlpha = 1; },
  circle(g, X, Y, d, k) {
    const n = 24, on = ((performance.now() / 300) | 0) % 2; g.globalAlpha = k * (0.55 + 0.15 * d.hp);
    for (let i = 0; i < n; i++) { if (d.hp < 3 && i % (d.hp + 1) === 0) continue; const a = i / n * 6.283 + d.t * 0.4; box(g, q2(X + Math.cos(a) * d.r * TS), q2(Y + Math.sin(a) * d.r * TS * 0.55), 2, 2, i % 2 ? '#7f3ed6' : '#b66dff'); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + d.t * -0.6; box(g, q2(X + Math.cos(a) * 12), q2(Y + Math.sin(a) * 6), 2, 2, (i + on) % 2 ? '#e6c9ff' : '#b66dff'); }
    g.globalAlpha = 1;
  },
  mud(g, X, Y, d, k) { g.globalAlpha = 0.75 * k; box(g, X - 8, Y - 2, 16, 4, '#5b4029'); box(g, X - 5, Y - 3, 10, 2, '#7a5a3a'); g.globalAlpha = 1; },
  shadow(g, X, Y, d, k) {
    const s = Math.min(1, d.t / d.dur), w = q2(6 + 14 * s), h = q2(2 + 5 * s); g.globalAlpha = 0.25 + 0.4 * s;
    box(g, X - w / 2, Y - h / 2, w, h, '#140c24'); box(g, X - w / 2 + 2, Y - h / 2 - 2, w - 4, 2, '#140c24'); box(g, X - w / 2 + 2, Y + h / 2, w - 4, 2, '#140c24');
    if (s > 0.55 && ((d.t * 12) | 0) % 2) { g.globalAlpha = 0.9; box(g, X - w / 2 - 2, Y - 1, 2, 2, '#ff4d4d'); box(g, X + w / 2, Y - 1, 2, 2, '#ff4d4d'); }
    if (d.icicle && s > 0.5) { const fy = Math.round(Y - 80 * (1 - (s - 0.5) * 2)); g.globalAlpha = 1; box(g, X - 3, fy - 12, 6, 4, '#9fd8ff'); box(g, X - 2, fy - 8, 4, 6, '#bfefff'); box(g, X - 1, fy - 2, 2, 3, '#ffffff'); }
    g.globalAlpha = 1;
  },
  rustle(g, X, Y, d, k) { const f = ((d.t * 4) | 0) % 3, cy = Y - 62; g.globalAlpha = k; box(g, X - 6 + f * 2, cy, 2, 2, '#4e8a3a'); box(g, X + 4 - f, cy + 4, 2, 2, '#3d7030'); if (d.tail) { box(g, X + 8, cy + 8, 4, 2, '#c46a2a'); box(g, X + 10, cy + 6, 2, 2, '#e08a40'); } g.globalAlpha = 1; },
  puff(g, X, Y, d, k) { const r = sr(d.seed), s = d.t / d.dur; g.globalAlpha = (1 - s) * 0.85; for (let i = 0; i < 9; i++) { const a = r() * 6.283, R = 4 + s * 14 * r(); box(g, q2(X + Math.cos(a) * R), q2(Y - 10 + Math.sin(a) * R * 0.7), 2, 2, d.col || '#2a2040'); } g.globalAlpha = 1; },
};

// ---------------------------------------------------------------- Pixel-Effekte (in G.fx)
export class PixHeart { // Herz steigt auf (Füttern)
  constructor(x, y) { Object.assign(this, { x, y, t: 0, dur: 1 }); }
  update(dt) { this.t += dt; this.y -= dt * 0.8; return this.t < this.dur; }
  draw(g, ox, oy) { const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy), c = '#ff6fa8'; g.globalAlpha = Math.min(1, (this.dur - this.t) * 3); box(g, X - 4, Y - 6, 3, 2, c); box(g, X + 1, Y - 6, 3, 2, c); box(g, X - 5, Y - 4, 10, 2, c); box(g, X - 4, Y - 2, 8, 2, c); box(g, X - 2, Y, 4, 2, c); box(g, X - 3, Y - 5, 1, 1, '#fff'); g.globalAlpha = 1; }
}
export class PixRing { // Warnring am Boden (Bereich eines kommenden Angriffs)
  constructor(x, y, r, col, dur = 0.8, follow) { Object.assign(this, { x, y, r, col, dur, t: 0, follow }); }
  update(dt) { this.t += dt; if (this.follow) { this.x = this.follow.x; this.y = this.follow.y; } return this.t < this.dur; }
  draw(g, ox, oy) {
    const X = this.x * TS - ox, Y = this.y * TS - oy, n = Math.max(12, (this.r * 16) | 0), on = ((this.t * 8) | 0) % 2; g.fillStyle = this.col; g.globalAlpha = on ? 0.95 : 0.5;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.fillRect(q2(X + Math.cos(a) * this.r * TS), q2(Y + Math.sin(a) * this.r * TS * 0.55), 2, 2); } g.globalAlpha = 1;
  }
}
export class Glob { // Spucke/Batzen: fliegt zum Ziel, wirkt beim Auftreffen
  constructor(x, y, tx, ty, col, hit) { const d = Math.hypot(tx - x, ty - y) || 1; Object.assign(this, { x, y, vx: (tx - x) / d * 7, vy: (ty - y) / d * 7, t: 0, dur: d / 7 + 0.05, col, hit, done: 0 }); }
  update(dt) { this.t += dt; this.x += this.vx * dt; this.y += this.vy * dt; const p = G.player; if (!this.done && dist(this.x, this.y, p.x, p.y - 0.3) < 0.5) { this.done = 1; this.hit?.(); return false; } return this.t < this.dur; }
  draw(g, ox, oy) { const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy - 12); box(g, X - 2, Y - 2, 4, 4, this.col); box(g, X - 1, Y - 2, 2, 2, '#fff'); }
}
export class Thrown extends Shot { // Ein schwebender Gegenstand (Poltergeist) fliegt als Geschoss
  constructor(o) { super(o); this.img = o.img; }
  draw(g, ox, oy) { const [sh, cell] = this.img; g.save(); g.translate(Math.round(this.x * TS - ox), Math.round(this.y * TS - oy - 12)); g.rotate(this.t * 9); drawCell(g, sh, cell, 0, 8, { scale: 0.4 }); g.restore(); }
}

// ---------------------------------------------------------------- Körper zeichnen (wie Mob.draw, mit Haltung)
const TINT = new Map();
function tintCell(sheet, idx, col, a) {
  const k = sheet + ':' + idx + col + a; let c = TINT.get(k); if (c) return c; const s = sheetCell(sheet, idx); if (!s) return null;
  c = mk(s.w, s.h); const g = c.getContext('2d'); g.drawImage(s.im, s.sx, s.sy, s.w, s.h, 0, 0, s.w, s.h); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, s.w, s.h); TINT.set(k, c); return c;
}
// L: { sc, alpha, sx, sy, rot, dy, cell, flip, tint, tintA, still, water, noShadow, ground, quick }; gibt die Kopfhöhe zurück
export function drawBody(m, g, ox, oy, L) {
  const D = m.D, X = m.x * TS - ox, Y = m.y * TS - oy, sc = L.sc || D.sc || 0.6;
  const air = m.fly && !L.ground, fl = air ? Math.sin(m.t * 4) * 3 - 8 : 0;
  const bob = L.still ? 0 : m.moving ? Math.abs(Math.sin(m.t * 10)) * 1.5 : Math.sin(m.t * 2) * 0.6;
  const cell = L.cell ?? (m.moving && ((m.t * (L.quick ? 12 : 6)) | 0) % 2 ? D.walk : D.idle);
  const c = sheetCell(D.sheet, cell); if (!c) { m.moving = false; return Y - 30; }
  const a = L.alpha ?? (D.ghost ? 0.78 : 1), bw = (c.bb[2] - c.bb[0] + 1) * sc, sw = Math.max(7, bw * 0.46);
  if (!L.noShadow && a > 0.05) { g.fillStyle = `rgba(20,14,40,${((air ? 0.16 : 0.34) * Math.min(1, a + 0.3)).toFixed(3)})`; g.beginPath(); g.ellipse(X, Y, air ? sw * 0.6 : sw, air ? 2.5 : Math.max(3, sw * 0.28), 0, 0, 7); g.fill(); }
  const dy = (L.dy || 0) + fl - bob, foot = footOf(D.sheet, cell, c), mid = (c.bb[0] + c.bb[2] + 1) / 2;
  const flip = L.flip ?? m.dir < 0, img = m.flash > 0 ? flashCell(D.sheet, cell) : L.tint ? tintCell(D.sheet, cell, L.tint, L.tintA || 0.5) : null;
  if (L.water) { g.save(); g.beginPath(); g.rect(X - 60, Y - 140, 120, 140 - L.water); g.clip(); }
  if (a > 0.01) {
    g.save(); g.translate(Math.round(X), Math.round(Y + dy));
    if (L.rot) { const hh = (foot - c.bb[1]) * sc / 2; g.translate(0, -hh); g.rotate(L.rot); g.translate(0, hh); }
    if (flip) g.scale(-1, 1); if (L.sx || L.sy) g.scale(L.sx || 1, L.sy || 1); g.globalAlpha = a;
    if (img) g.drawImage(img, Math.round(-mid * sc), Math.round(-foot * sc), c.w * sc, c.h * sc);
    else g.drawImage(c.im, c.sx, c.sy, c.w, c.h, Math.round(-mid * sc), Math.round(-foot * sc), c.w * sc, c.h * sc);
    g.restore();
  }
  if (L.water) { g.restore(); g.fillStyle = 'rgba(200,240,255,.7)'; g.fillRect(Math.round(X - bw * 0.4), Math.round(Y - L.water), Math.round(bw * 0.8), 1); }
  m.moving = false;
  const top = Y - 44 * sc + fl + (L.dy || 0) * (L.rot ? 0 : 1);
  if (m.hp < m.max && a > 0.3) { const w = 22; g.fillStyle = 'rgba(10,8,20,.75)'; g.fillRect(X - w / 2 - 1, top - 6, w + 2, 4); g.fillStyle = m.hostile ? '#ff5a5a' : '#8fe07a'; g.fillRect(X - w / 2, top - 5, w * Math.max(0, m.hp) / m.max, 2); }
  if (m.aura && a > 0.3) { g.fillStyle = EL[m.aura.el].col; g.fillRect(X - 3, top - 12, 6, 6); g.fillStyle = '#fff'; g.fillRect(X - 1, top - 10, 2, 2); }
  if (m.elite && a > 0.3) { g.fillStyle = '#ffd34a'; g.fillRect(X - 2, top - 18, 4, 4); }
  return top;
}
// Kleine Zeichen über dem Kopf (in Bildschirm-Pixeln)
export function drawZzz(g, X, Y, t) {
  const c = '#e8ecff', o = '#1a1230';
  for (let i = 0; i < 2; i++) { const s = ((t * 0.7 + i * 0.5) % 1), x = Math.round(X + 4 + s * 8 + i * 2), y = Math.round(Y - 4 - s * 12), a = Math.min(1, (1 - s) * 2), z = i ? 1 : 2;
    g.globalAlpha = a; g.fillStyle = o; g.fillRect(x - 1, y - 1, 4 * z + 2, 4 * z + 2); g.fillStyle = c; g.fillRect(x, y, 4 * z, z); g.fillRect(x + 2 * z, y + z, z, z); g.fillRect(x + z, y + 2 * z, z, z); g.fillRect(x, y + 3 * z, 4 * z, z); }
  g.globalAlpha = 1;
}
export function drawWarn(g, X, Y, t, col = '#ff4d4d') { if (((t * 10) | 0) % 2) return; const x = Math.round(X) - 1, y = Math.round(Y) - 12; box(g, x - 1, y - 1, 4, 12, '#1a1230'); box(g, x, y, 2, 6, col); box(g, x, y + 8, 2, 2, col); }
export function drawHeartIcon(g, X, Y) { const x = Math.round(X), y = Math.round(Y), c = '#ff6fa8'; box(g, x - 3, y - 4, 2, 2, c); box(g, x + 1, y - 4, 2, 2, c); box(g, x - 3, y - 2, 6, 2, c); box(g, x - 1, y, 2, 2, c); }
export { box };
