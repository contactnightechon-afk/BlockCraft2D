// Zwiel – die seltene dritte Weltphase neben Tag und Nacht. Die Welt ist für ein paar Minuten in einem anderen Daseinszustand:
// smaragdenes Licht, feiner grüner Nebel, Wasser spiegelt grün, Schatten werden weich und manchmal seltsam, überall bewegen sich
// geometrische Anomalien (zwiel_geo.js), Pflanzen antworten mit Lichtwellen, eigene Wesen (zwiel_mobs.js), eigene Musik (zwiel_audio.js).
// Kein Ereignis mit Banner, keine Belohnung, kein Kampf. Alles wirkt über Licht (Lichtkarte von render.js), Boden, Luft und Figuren –
// kein Farbfilter über dem Bild. Einhängepunkte: phase.js. Test: ?zwiel in der Adresse oder zwiel('start') in der Konsole.
import { PH, addPhase } from './phase.js';
import { G } from './game.js';
import { R } from './render.js';
import { TS, GKIND, canopyImg, mk, propImg, cellBox } from './art.js';
import { getF, getB, getA, isTree, ID, isFloorL, walkable, surf } from './world.js';
import { MOBS, Mob } from './entities.js';
import { CELX } from './celshade.js';
import { hash } from './util.js';
import { block, objInfo } from './data.js';
import { Anom, ZPAL, spotImg, pixRing, clearGeoCache } from './zwiel_geo.js';
import { ZA } from './zwiel_audio.js';
import { ZM } from './zwiel_mobs.js';
import './phasehud.js';

// ---------------------------------------------------------------- Einstellungen (alle Werte an einer Stelle)
export const ZWC = {
  firstAfter: 0.6,     // so viele Spieltage (je 720 s gespielte Zeit) vergehen in einer Welt, bevor Zwiel überhaupt kommen kann
  cooldown: 1.3,       // Tage Sperre nach einem Zwiel
  meanWait: 2.3,       // mittlere Wartezeit danach in Tagen (gedächtnisloser Zufall → nicht vorhersagbar). Mittel ≈ 3,6 Tage ≈ 43 min Spielzeit
  neverBoost: 6,       // wer es nach so vielen Tagen Spielzeit noch nie erlebt hat, bekommt es doppelt so schnell
  rampIn: 55,          // Sekunden Übergang hinein (langsam: Licht → Nebel → Pflanzen → kleine → mittlere → große Formen)
  hold: [170, 260],    // Sekunden voller Zwiel
  rampOut: 50,         // Sekunden Übergang hinaus
  zDark: 0.34,         // Dämmerung während Zwiel – bei Tag wie bei Nacht gleich (weder Tag noch Nacht)
  zAmb: [30, 60, 40],  // Farbe dieses Dämmerlichts: nur leicht grünlich
  zCave: [8, 26, 24],  // in Höhlen
  anomS: 16, anomM: 7, anomL: 2, // Zielzahl kleiner/mittlerer/großer Formen um die Figur (bei voller Stärke)
  caveS: 9, caveM: 3,
  hugeChance: 0.35,    // Chance je Zwiel auf eine riesige Form hoch oben
  maxLights: 12,       // höchstens so viele Leuchtformen bekommen ein eigenes Licht
  plants: 14, leaves: 46, phenEvery: [9, 21], phenMax: 2,
  calmHostile: 0.5,    // Anteil der Monster-Spawns an der Oberfläche, die während Zwiel ausbleiben
};

// ---------------------------------------------------------------- Zustand
export const Z = {
  st: 'off', t: 0, k: 0, env: 1, dur: 200, ep: 1, anoms: [], waves: [], leaves: [], plants: new Map(), phen: [], trees: [],
  sync: 0, syncA: 0, syncB: 0, phenT: 6, spawnT: 0, plantT: 0, killT: 0, hugeDone: false, shw: null, perf: 0, lmT: 0,
};
const P = { id: 'zwiel', k: 0 };
addPhase(P);
const sm = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const stage = (k, a, b) => sm((k - a) / (b - a));
const rgbS = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const hexOf = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const LIVE = new Set(['grass', 'grass_deep', 'forest', 'jungle', 'autumn', 'cherry', 'mystic', 'dirt', 'mud']);
const okLevel = () => G.L === 0 || (G.L >= 1 && G.L <= 5) || isFloorL(G.L);
const inCave = () => G.L >= 1 && G.L <= 5;

// ---------------------------------------------------------------- Ablauf
const expo = m => -Math.log(1 - Math.random()) * m;
function sampleWait(first) {
  const never = !(G.flags.zwN > 0) && G.playTime > ZWC.neverBoost * 720;
  return ((first ? ZWC.firstAfter : ZWC.cooldown) + expo(ZWC.meanWait) * (never ? 0.5 : 1)) * 720;
}
export function zwielStart(fast) {
  if (Z.st !== 'off' && Z.st !== 'out') return;
  const was = Z.st; Z.st = 'in'; Z.t = fast ? ZWC.rampIn : was === 'out' ? ZWC.rampIn * Z.k * 0.8 : 0; if (was === 'off') Z.ep = (Math.random() * 1e6) | 0;
  Z.dur = ZWC.hold[0] + Math.random() * (ZWC.hold[1] - ZWC.hold[0]); Z.hugeDone = Math.random() > ZWC.hugeChance; Z.phenT = 8 + Math.random() * 6;
  G.flags.zwN = (G.flags.zwN || 0) + 1; ZA.start(fast);
}
export function zwielStop(now) {
  if (Z.st === 'off' && !now) return;
  if (now) return finish();
  if (Z.st !== 'out') { Z.st = 'out'; Z.t = 0; Z.outK = Z.k; ZA.stop(); }
}
function finish() {
  Z.st = 'off'; Z.t = 0; Z.k = 0; P.k = 0;
  Z.anoms.length = 0; Z.waves.length = 0; Z.leaves.length = 0; Z.plants.clear(); Z.phen.length = 0; Z.trees.length = 0; Z.sync = 0; Z.shw = null;
  CELX.a = 1; CELX.k = 1; CELX.q = 1; CELX.soft = 0;
  ZM.clear(); ZA.reset(); clearGeoCache(); VEIN.clear();
  G.flags.zwWait = sampleWait(false);
}
P.tick = (dt, G) => {
  if (!G.player) return;
  if (URLQ && !Z.urlDone) { Z.urlDone = 1; setTimeout(() => zwielStart(/fast/.test(location.search)), 1500); }
  if (Z.st === 'off') {
    if (G.flags.zwWait == null) G.flags.zwWait = sampleWait(true);
    G.flags.zwWait -= dt;
    if (G.flags.zwWait <= 0) { if (okLevel() && !G.boss && !G.dead && !G.dlg) zwielStart(); else G.flags.zwWait = 20 + Math.random() * 40; }
    return;
  }
  const t0 = performance.now();
  Z.t += dt;
  if (Z.st === 'in') { Z.k = sm(Z.t / ZWC.rampIn); if (Z.t >= ZWC.rampIn) { Z.st = 'on'; Z.t = 0; } }
  else if (Z.st === 'on') { Z.k = 1; if (Z.t >= Z.dur) zwielStop(); }
  else if (Z.st === 'out') { Z.k = (Z.outK ?? 1) * (1 - sm(Z.t / ZWC.rampOut)); if (Z.t >= ZWC.rampOut) return finish(); }
  // Dimensionen: dort ruht Zwiel (blendet aus), die Uhr läuft weiter
  // (Reise per Tor oder /tp: in der Dimension sofort weg, zurück in der Welt blendet es wieder ein)
  if (!okLevel()) Z.env = 0; else Z.env += Math.sign(1 - Z.env) * Math.min(Math.abs(1 - Z.env), dt * 0.4);
  P.k = Z.k * Z.env;
  shadows(dt); anomTick(dt); waveTick(dt); leafTick(dt); plantTick(dt); phenTick(dt);
  ZM.tick(dt, CTX); ZA.tick(dt, P.k, Z);
  Z.perf = Z.perf * 0.95 + (performance.now() - t0) * 0.05;
};

// ---------------------------------------------------------------- Schatten: weicher, manchmal seltsam
function shadows(dt) {
  const k = P.k, t = R.t;
  CELX.a = 1 - 0.5 * k; CELX.soft = k > 0.45 ? 1 : 0;
  let sk = 1 + Math.sin(t * 0.21) * 0.14 * k, q = 1 + Math.sin(t * 0.33 + 1) * 0.22 * k;
  if (!Z.shw && k > 0.8 && Math.random() < dt / 26) Z.shw = { t: 0, dur: 7 + Math.random() * 5, k: Math.random() < 0.5 ? -0.75 : 0.15, q: Math.random() < 0.5 ? 1.9 : 0.5 };
  if (Z.shw) { const w = Z.shw; w.t += dt; const e = sm(Math.min(w.t, w.dur - w.t) / 2.2); sk += (w.k - sk) * e; q += (w.q - q) * e; if (w.t >= w.dur) Z.shw = null; }
  CELX.k = sk; CELX.q = q;
}

// ---------------------------------------------------------------- Anomalien verwalten
const KS = ['cube', 'octa', 'tetra', 'tri', 'morph', 'lines', 'cloud', 'frag', 'helix', 'tess'];
const KM = ['ring', 'orb', 'tess', 'grid', 'ico', 'octa', 'cube', 'morph', 'frag', 'lines', 'helix', 'cloud'];
const KL = ['ring', 'ico', 'orb', 'tess', 'grid', 'morph', 'lines'];
const pick = a => a[(Math.random() * a.length) | 0];
const wpick = o => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { if (r < o[k]) return k; r -= o[k]; } return Object.keys(o)[0]; };
// Bäume gibt es in zwei Arten: klassische Krone (isTree) und Landschafts-Deko-Bäume (Objekte mit deco 't', auch Riesen)
export function treeKind(L, x, y) { if (isTree(L, x, y)) return 1; const b = getB(L, x, y); return b && objInfo(b)?.deco === 't' ? 2 : 0; }
const CROWN = new Map();
function crownOf(id) { // Mitte und Halbachsen der Krone eines Deko-Baums (Pixel über dem Fußpunkt)
  let c = CROWN.get(id); if (c) return c; const pi = propImg(id), O = objInfo(id), sc = O?.sz ?? 0.56;
  const [w, h] = pi ? cellBox(pi[0], pi[1]) : [96, 120]; c = { cy: h * sc * 0.64, rx: w * sc * 0.34, ry: h * sc * 0.24 }; CROWN.set(id, c); return c;
}
function nearTree(x, y) { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (treeKind(0, Math.floor(x) + dx, Math.floor(y) + dy)) return true; return false; }
function spawnAnom(cls, o = {}) {
  const p = G.player, cave = inCave();
  for (let tries = 0; tries < 8; tries++) {
    const a = Math.random() * 6.28, d = o.d ?? (cls === 'l' ? 7 + Math.random() * 6 : cls === 'h' ? 2 + Math.random() * 4 : 3 + Math.random() * 11);
    const x = o.x ?? p.x + Math.cos(a) * d, y = o.y ?? p.y + Math.sin(a) * d * 0.8;
    if (cave && !walkable(G.L, Math.floor(x), Math.floor(y)) && Math.random() < 0.8) continue;
    if (cls === 'm' && G.L === 0 && !nearTree(x, y) && Math.random() < 0.65) continue;
    const kind = o.kind || pick(cls === 's' ? KS : cls === 'm' ? KM : cls === 'l' ? KL : ['ring', 'ico', 'orb']);
    const Rr = cls === 's' ? 6 + Math.random() * 5 : cls === 'm' ? 14 + Math.random() * 10 : cls === 'l' ? 40 + Math.random() * 26 : 170 + Math.random() * 80;
    const z = cave ? (cls === 's' ? 8 + Math.random() * 16 : 16 + Math.random() * 14) : cls === 's' ? 10 + Math.random() * 28 : cls === 'm' ? 26 + Math.random() * 30 : cls === 'l' ? 0 : 0;
    const beh = o.beh || (cls === 's' ? wpick({ hover: 3, orbit: 3, curve: 2, blink: 1.5, drift: 1.5 }) : cls === 'm' ? wpick({ orbit: 2, curve: 2, hover: 2, blink: 1 }) : cls === 'l' ? wpick({ drift: 2, orbit: 1, hover: 1 }) : 'hover');
    const life = (cls === 's' ? 25 + Math.random() * 45 : cls === 'm' ? 40 + Math.random() * 50 : 50 + Math.random() * 60) * (o.lifeMul || 1);
    const A = new Anom({ x, y, z, R: Rr, kind, cls, beh, life, pf: cls === 'l' ? 1.16 : cls === 'h' ? 1.42 : 1, ...o.extra });
    if (beh === 'drift' && cls === 'l') { A.dvx = (Math.random() - 0.5) * 0.5; A.dvy = (Math.random() - 0.5) * 0.3; }
    Z.anoms.push(A); return A;
  }
  return null;
}
// Gruppe: gleiche Formen auf einem Kreis, gemeinsam umlaufend (symmetrische Formation)
function spawnGroup(n, o = {}) {
  const p = G.player, a0 = Math.random() * 6.28, cx = o.x ?? p.x + Math.cos(a0) * (4 + Math.random() * 6), cy = o.y ?? p.y + Math.sin(a0) * (3 + Math.random() * 4);
  const kind = o.kind || pick(['tetra', 'octa', 'cube', 'tri']), osp = (0.25 + Math.random() * 0.3) * (Math.random() < 0.5 ? -1 : 1), rad = o.rad || 1.2 + Math.random() * 1.2, col = pick(['lime', 'mint', 'teal']), z = o.z || 22 + Math.random() * 16;
  const life = 35 + Math.random() * 30, out = [];
  for (let i = 0; i < n; i++) {
    const A = new Anom({ x: cx, y: cy, z, R: o.R || 5, kind, cls: 's', beh: 'group', life, col });
    A.cx = cx; A.cy = cy; A.orad = rad; A.oell = 0.62; A.osp = osp; A.oa = i / n * Math.PI * 2; A.vrx = 1.1; A.vry = 0.7; A.rx = 0; A.ry = 0; A.grp = true;
    Z.anoms.push(A); out.push(A);
  }
  return out;
}
function anomTick(dt) {
  const k = P.k, p = G.player, cave = inCave();
  for (const a of Z.anoms) {
    a.update(dt, Z);
    if (Math.hypot(a.x - p.x, a.y - p.y) > (a.cls === 'h' ? 40 : 24)) a.kill();
    // Gruppen pulsieren zusammen: Radius atmet, manchmal zieht sich die Formation in die Mitte zusammen
    if (a.grp) { const br = Math.sin(R.t * 0.5 + a.cx) ; a.gmul = 1; a.orad = Math.max(0.2, a.orad + (br > 0.92 ? -1.4 : 0.35) * dt); a.orad = Math.min(a.orad, 2.6); }
  }
  for (let i = Z.anoms.length - 1; i >= 0; i--) if (!Z.anoms[i].alive) Z.anoms.splice(i, 1);
  if ((Z.spawnT -= dt) > 0) return; Z.spawnT = 0.35;
  if (Z.st === 'out') { // zerfallen: zuerst die großen, dann die kleinen
    if (Z.anoms.length && (Z.killT -= 0.35) < 0) { Z.killT = 0.6; const s = Z.anoms.filter(a => a.fade >= 0).sort((a, b) => b.R - a.R); if (s[0]) s[0].kill(); }
    return;
  }
  const cnt = { s: 0, m: 0, l: 0, h: 0 }; for (const a of Z.anoms) if (a.fade >= 0) cnt[a.cls]++;
  const wantS = Math.round((cave ? ZWC.caveS : ZWC.anomS) * stage(k, 0.18, 0.75)), wantM = Math.round((cave ? ZWC.caveM : ZWC.anomM) * stage(k, 0.45, 0.9)), wantL = cave ? 0 : Math.round(ZWC.anomL * stage(k, 0.72, 1));
  if (cnt.s < wantS) { if (Math.random() < 0.13 && !cave) spawnGroup(4 + ((Math.random() * 3) | 0)); else spawnAnom('s'); }
  if (cnt.m < wantM) spawnAnom('m');
  if (cnt.l < wantL && G.L === 0) spawnAnom('l');
  if (!Z.hugeDone && Z.st === 'on' && G.L === 0 && Z.t > 20 && Math.random() < 0.02) { Z.hugeDone = true; spawnAnom('h', { lifeMul: 1.4 }); ZA.sfx('huge'); }
}

// ---------------------------------------------------------------- Lichtwellen, schwebende Blätter
function wave(x, y, o = {}) { if (Z.waves.length < 14) Z.waves.push({ x, y, r: 0, v: o.v || 2.6, life: o.life || 1.8, t: 0, col: o.col || 'lime' }); }
function waveTick(dt) { for (let i = Z.waves.length - 1; i >= 0; i--) { const w = Z.waves[i]; w.t += dt; w.r += w.v * dt; if (w.t > w.life) Z.waves.splice(i, 1); } }
function leafTick(dt) {
  const kN = stage(P.k, 0.3, 0.85);
  for (let i = Z.leaves.length - 1; i >= 0; i--) { const l = Z.leaves[i]; l.t += dt; l.x += (l.vx + Math.sin(l.t * 1.3 + l.s) * 5) * dt; l.y += l.vy * dt; if (l.t > l.life) Z.leaves.splice(i, 1); }
  if (G.L === 0 && Z.trees.length && Z.leaves.length < ZWC.leaves * kN && Math.random() < dt * 9 * kN) {
    const [x, y, tk] = pick(Z.trees), cr = tk === 2 ? crownOf(getB(G.L, x, y)) : { cy: 40, rx: 25, ry: 15 }; Z.leaves.push({ x: x * TS + 16 + (Math.random() - 0.5) * cr.rx * 2, y: y * TS + 28 - cr.cy + (Math.random() - 0.5) * cr.ry * 2, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 5, t: 0, life: 6 + Math.random() * 6, s: Math.random() * 6, c: Math.random() < 0.6 ? 'lime' : 'jade' });
  }
}

// ---------------------------------------------------------------- Zwiel-Pflanzen (nur in dieser Phase, nichts bleibt zurück)
// Zwei Arten, handgepixelt im 2-px-Raster: „Kelch“ (Knospe aus Facetten, öffnet sich) und „Hängelicht“ (Ranke mit Lichtern).
const PLANT = new Map();
function plantImg(v, open) {
  const key = v * 2 + (open ? 1 : 0); let c = PLANT.get(key); if (c) return c;
  const W = 13, H = 30, T = new Array(W * H).fill(null), set = (x, y, k) => { if (x >= 0 && y >= 0 && x < W && y < H) T[y * W + x] = k; };
  const C = { s: [47, 138, 90], S: [95, 192, 122], l: [63, 174, 122], L: [143, 224, 160], g: [184, 255, 96], m: [228, 255, 236], t: [70, 206, 190], d: [20, 88, 74] };
  const sx = y => 6 + Math.round(Math.sin(y * 0.32 + v * 2) * 0.9);
  const top = v === 0 ? 9 : 6;
  for (let y = top; y < H; y++) { set(sx(y), y, (y & 1) ? 's' : 'S'); }
  const leaf = (x0, y0, dir, len) => { for (let i = 0; i < len; i++) { set(x0 + dir * (i + 1), y0 - (i >> 1), i < len - 1 ? 'l' : 'L'); if (i > 0 && i < len - 1) set(x0 + dir * (i + 1), y0 - (i >> 1) + 1, 'l'); } set(x0 + dir * 2, y0 - 1, 'L'); };
  leaf(sx(22), 23, -1, 4); leaf(sx(17), 18, 1, 4); if (v === 1) leaf(sx(26), 27, 1, 3);
  if (v === 0) { // Kelch: Facettenknospe, offen = vier Blätter um einen hellen Kern
    const cx = 6, cy = 5;
    if (!open) { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const m = Math.abs(dx) + Math.abs(dy); if (m > 4) continue; set(cx + dx, cy + dy, m <= 1 ? 'm' : m <= 2 ? 'g' : (dx < 0) !== (dy < 0) ? 't' : 'd'); } }
    else { for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 1; i <= 5; i++) { set(cx + dx * i, cy + dy * i, i === 5 ? 'g' : 't'); if (i < 5) set(cx + dx * i + (dx > 0 ? -1 : 1), cy + dy * i, i < 3 ? 'g' : 'd'); }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(cx + dx, cy + dy, dx || dy ? 'g' : 'm'); }
  } else { // Hängelicht: Ranke biegt oben zur Seite, darunter hängen Lichter
    for (let i = 0; i < 5; i++) set(sx(6) + i, 6 - (i < 3 ? 1 : 0) + (i > 3 ? 1 : 0), 's');
    const L = open ? [[8, 9], [10, 12], [11, 8], [9, 14], [11, 15]] : [[8, 9], [10, 12], [11, 8]];
    for (const [lx, ly] of L) { for (let y = 7; y < ly; y++) if (y > 6) set(lx, y, 'd'); set(lx, ly, 'g'); set(lx, ly + 1, 'm'); set(lx - 1, ly + 1, 'g'); set(lx + 1, ly + 1, 'g'); set(lx, ly + 2, 'g'); }
  }
  c = mk(W * 2, H * 2); c.noCel = 1; const g = c.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // dunkle Kontur rundum
    if (T[y * W + x]) continue; let n = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && T[Y * W + X]) n = true; }
    if (n) { g.fillStyle = '#0c3328'; g.fillRect(x * 2, y * 2, 2, 2); } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = T[y * W + x]; if (!k) continue; g.fillStyle = rgbS(C[k], 1); g.fillRect(x * 2, y * 2, 2, 2); }
  PLANT.set(key, c); return c;
}
class ZPlant {
  constructor(x, y) { this.x = x + 0.5; this.y = y + 0.7; this.v = hash(x, y, Z.ep) < 0.55 ? 0 : 1; this.grow = 0; this.open = 0; this.cd = 2 + Math.random() * 3; this.dead = false; this.ph = Math.random() * 6; }
  update(dt) {
    const want = this.dead || Z.st === 'out' ? 0 : stage(P.k, 0.35, 0.8);
    this.grow += Math.sign(want - this.grow) * Math.min(Math.abs(want - this.grow), dt * 0.22);
    this.cd -= dt; this.open = Math.max(0, this.open - dt);
    if (this.grow > 0.9 && this.cd <= 0) { // antwortet auf Anomalien in der Nähe oder auf die Figur
      const p = G.player; let hit = Math.hypot(p.x - this.x, p.y - this.y) < 1.3;
      if (!hit) for (const a of Z.anoms) if (a.cls !== 'l' && a.cls !== 'h' && Math.hypot(a.x - this.x, a.y - this.y) < 1.7 && a.a > 0.5) { hit = true; break; }
      if (hit) { this.open = 3.2; this.cd = 7 + Math.random() * 5; wave(this.x, this.y - 0.2, { v: 3.2, life: 1.9 }); if (Math.hypot(p.x - this.x, p.y - this.y) < 9) ZA.sfx('pluck', this.v); }
    }
  }
  draw(g, ox, oy) {
    if (this.grow <= 0.01) return; const im = plantImg(this.v, this.open > 0), h = Math.round(im.height * this.grow / 2) * 2, X = Math.round(this.x * TS - ox - im.width / 2), Y = Math.round(this.y * TS - oy);
    const sw = Math.round(Math.sin(R.t * 1.4 + this.ph) * 1);
    g.fillStyle = 'rgba(10,40,30,.35)'; g.fillRect(X + 4, Y - 1, im.width - 8, 2);
    g.drawImage(im, 0, 0, im.width, h, X + sw, Y - h, im.width, h);
  }
}
function plantTick(dt) {
  for (const [key, pl] of Z.plants) { pl.update(dt); if (pl.grow <= 0 && (pl.dead || Z.st === 'out')) Z.plants.delete(key); if (Math.hypot(pl.x - G.player.x, pl.y - G.player.y) > 22) pl.dead = true; }
  if (G.L !== 0 || Z.st === 'out' || P.k < 0.35 || (Z.plantT -= dt) > 0) return; Z.plantT = 0.5;
  if (Z.plants.size >= ZWC.plants) return;
  const p = G.player;
  for (let i = 0; i < 24; i++) { // seltene Fundorte: fester Zufall je Zwiel und Feld, nur auf lebendem, freiem Boden
    const x = Math.floor(p.x + (Math.random() - 0.5) * 26), y = Math.floor(p.y + (Math.random() - 0.5) * 18), key = x + ',' + y;
    if (Z.plants.has(key) || hash(x, y, Z.ep) > 0.016) continue;
    const f = getF(0, x, y); if (!LIVE.has(GKIND[f]) || getB(0, x, y) || getF(0, x, y + 1) === ID.water) continue;
    Z.plants.set(key, new ZPlant(x, y)); break;
  }
}

// ---------------------------------------------------------------- Phänomene (gestaffelt: häufig, selten, extrem selten)
const PHEN = {
  circles: { w: 5, rare: 0 }, wave: { w: 4, rare: 0 }, lights: { w: 4, rare: 0 }, glyph: { w: 3, rare: 0 }, motes: { w: 3, rare: 0 },
  distort: { w: 2, rare: 1 }, ghosttrees: { w: 2, rare: 1 }, flock: { w: 2, rare: 1 }, waterform: { w: 2, rare: 1 },
  giant: { w: 0.5, rare: 2 }, unison: { w: 0.45, rare: 2 }, huge: { w: 0.35, rare: 2 },
};
function freeSpot(d0, d1, cond) { const p = G.player; for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, d = d0 + Math.random() * (d1 - d0), x = Math.floor(p.x + Math.cos(a) * d), y = Math.floor(p.y + Math.sin(a) * d * 0.75); if (!cond || cond(x, y)) return [x, y]; } return null; }
const waterAt = (x, y) => getF(G.L, x, y) === ID.water;
export function phenStart(kind) {
  const p = G.player, ph = { kind, t: 0, dur: 8 };
  if (kind === 'circles') { const s = freeSpot(2, 6, (x, y) => !getB(G.L, x, y) && !waterAt(x, y)); if (!s) return null; Object.assign(ph, { x: s[0] + 0.5, y: s[1] + 0.5, dur: 11, n: 3 + ((Math.random() * 2) | 0) }); wave(ph.x, ph.y, { v: 2, life: 2.5, col: 'teal' }); }
  else if (kind === 'wave') { const a = Math.random() * 6.28; Object.assign(ph, { dx: Math.cos(a), dy: Math.sin(a), dur: 7 }); }
  else if (kind === 'lights') { const s = freeSpot(3, 8, (x, y) => waterAt(x, y) || nearTree(x, y)) || freeSpot(3, 7); if (!s) return null; const n = 5 + ((Math.random() * 4) | 0), line = Math.random() < 0.5; ph.dur = 16;
    for (let i = 0; i < n; i++) { const A = spawnAnom('s', { x: s[0] + (line ? (i - n / 2) * 0.8 : Math.cos(i / n * 6.28) * 1.6), y: s[1] + (line ? 0 : Math.sin(i / n * 6.28) * 1.1), kind: 'orb', beh: 'hover', lifeMul: 0.4, extra: { R: 3, col: 'mint', z: 18 + (line ? Math.sin(i) * 6 : 10) } }); if (A) { A.life = 14 + i * 0.3; A.cx = A.x; A.cy = A.y; } } }
  else if (kind === 'glyph') { const cand = []; for (let y = Math.floor(p.y) - 6; y <= p.y + 6; y++) for (let x = Math.floor(p.x) - 9; x <= p.x + 9; x++) { const b = getB(G.L, x, y); if (b && !isTree(G.L, x, y) && ROCK.test(blockName(b)) && !getB(G.L, x, y + 1)) cand.push([x, y]); } if (!cand.length) return null; ph.cells = cand.sort(() => Math.random() - 0.5).slice(0, 3).map(c => ({ x: c[0], y: c[1], g: (Math.random() * GLYPH.length) | 0 })); ph.dur = 9; }
  else if (kind === 'motes') { Object.assign(ph, { x: p.x - 6, y: p.y - 2, vx: 1.6, vy: 0.5 * (Math.random() - 0.5), dur: 12, form: 0, n: 26 }); if (Math.random() < 0.5) { ph.x = p.x + 6; ph.vx = -1.6; } }
  else if (kind === 'distort') { const s = freeSpot(1, 4); if (!s) return null; Object.assign(ph, { x: s[0] + 0.5, y: s[1] + 0.5, r: 2.2 + Math.random(), dur: 5.5 }); ZA.sfx('distort'); }
  else if (kind === 'ghosttrees') { const ct = Z.trees.filter(q => q[2] === 1); if (G.L !== 0 || ct.length < 3) return null; const t = pick(ct); Object.assign(ph, { x: t[0], y: t[1], r: 4.5, dur: 6 }); }
  else if (kind === 'flock') { const a0 = Math.random() * 6.28, cx = p.x - Math.cos(a0) * 7, cy = p.y - Math.sin(a0) * 5, v = [Math.cos(a0) * 1.4, Math.sin(a0) * 1.0], kind2 = pick(['tetra', 'tri', 'octa']);
    ph.m = []; for (let i = 0; i < 7; i++) { const A = spawnAnom('s', { x: cx + (Math.random() - 0.5) * 1.6, y: cy + (Math.random() - 0.5) * 1.2, kind: kind2, beh: 'flock', extra: { R: 4, z: 26 + Math.random() * 10 } }); if (A) { A.dvx = v[0]; A.dvy = v[1]; A.life = 16; A.vrx = 1.4; A.vry = 1.4; A.rx = A.ry = 0; ph.m.push(A); } } ph.dur = 14; ph.turn = 3 + Math.random() * 2; }
  else if (kind === 'waterform') { const s = freeSpot(3, 9, (x, y) => waterAt(x, y) && waterAt(x + 1, y) && waterAt(x - 1, y) && waterAt(x, y + 1)); if (!s) return null; spawnGroup(6, { x: s[0] + 0.5, y: s[1] + 0.5, kind: 'orb', rad: 1.6, z: 30, R: 4 }); const C = spawnAnom('m', { x: s[0] + 0.5, y: s[1] + 0.5, kind: 'ring', beh: 'hover', extra: { R: 14, z: 30, col: 'mint' } }); if (C) C.life = 30; ph.dur = 1; }
  else if (kind === 'giant') { if (G.L !== 0) return null; const a = Math.random() < 0.5 ? -1 : 1; Object.assign(ph, { x: p.x - a * 18, y: p.y - 3 + Math.random() * 6, vx: a * 2.2, dur: 17 }); ZA.sfx('giant'); }
  else if (kind === 'unison') { if (Z.anoms.length < 6) return null; Object.assign(ph, { dur: 9 }); Z.syncA = Math.round(Z.anoms[0].rx / 6.28) * 6.28 + 0.6; Z.syncB = Math.round(Z.anoms[0].ry / 6.28) * 6.28 + 0.8; ZA.sfx('unison'); }
  else if (kind === 'huge') { if (G.L !== 0) return null; spawnAnom('h'); ZA.sfx('huge'); ph.dur = 1; }
  Z.phen.push(ph); return ph;
}
function phenTick(dt) {
  for (let i = Z.phen.length - 1; i >= 0; i--) {
    const ph = Z.phen[i]; ph.t += dt;
    if (ph.kind === 'motes') { ph.x += ph.vx * dt; ph.y += ph.vy * dt + Math.sin(ph.t * 0.8) * 0.6 * dt; if ((ph.t % 3.2) < dt) ph.form = (ph.form + 1) % 4; }
    if (ph.kind === 'flock' && (ph.turn -= dt) < 0) { ph.turn = 2.4 + Math.random() * 2.6; const a = Math.random() * 6.28; for (const A of ph.m) { A.dvx = Math.cos(a) * 1.5; A.dvy = Math.sin(a) * 1.0; } ZA.sfx('turn'); }
    if (ph.kind === 'giant') ph.x += ph.vx * dt;
    if (ph.kind === 'unison') { const e = sm(Math.min(ph.t, ph.dur - ph.t) / 2); Z.sync = e; }
    if (ph.t >= ph.dur) { if (ph.kind === 'unison') Z.sync = 0; Z.phen.splice(i, 1); }
  }
  if (Z.st !== 'on' || P.k < 0.9 || (Z.phenT -= dt) > 0) return;
  Z.phenT = ZWC.phenEvery[0] + Math.random() * (ZWC.phenEvery[1] - ZWC.phenEvery[0]);
  if (Z.phen.length >= ZWC.phenMax) return;
  const tier = Math.random(), rare = tier < 0.06 ? 2 : tier < 0.34 ? 1 : 0, opts = {};
  for (const k in PHEN) if (PHEN[k].rare === rare && !Z.phen.some(q => q.kind === k)) opts[k] = PHEN[k].w;
  if (inCave()) { delete opts.giant; delete opts.huge; delete opts.ghosttrees; delete opts.wave; }
  const k = Object.keys(opts).length ? wpick(opts) : null; if (k) phenStart(k);
}
const ROCK = /stein|granit|schiefer|basalt|fels|kalk|diorit|andesit|tuff/i;
const blockName = b => block(b)?.n || '';
// Glyphen auf Felsen: Pfade im 2-px-Raster (werden nach und nach nachgezogen)
const GLYPH = [
  [[2, 2], [12, 2], [12, 12], [4, 12], [4, 4], [10, 4], [10, 10], [6, 10], [6, 6], [8, 6], [8, 8]],
  [[7, 1], [13, 12], [1, 12], [7, 1], [7, 8], [4, 12], [7, 8], [10, 12]],
  [[1, 7], [7, 1], [13, 7], [7, 13], [1, 7], [13, 7], [7, 1], [7, 13]],
  [[2, 3], [12, 3], [2, 11], [12, 11], [2, 3]],
];

// ---------------------------------------------------------------- Licht: Umgebungsfarbe, Dämmerung, Lichtverzerrungen
P.dark = (G, dk) => { const k = P.k, tgt = (inCave() ? dk * 0.9 : ZWC.zDark) + Math.sin(R.t * 0.37) * 0.02; return dk + (tgt - dk) * k; };
P.amb = (dk, top) => {
  const k = P.k, n = top ? [14, 16, 48] : [8, 6, 20], z = top ? ZWC.zAmb : ZWC.zCave;
  return `rgba(${Math.round(n[0] + (z[0] - n[0]) * k)},${Math.round(n[1] + (z[1] - n[1]) * k)},${Math.round(n[2] + (z[2] - n[2]) * k)},${dk})`;
};
let LM = null, LMI = null, LC = null, LCI = null;
P.lightMap = (lg, lw, lh, ox, oy, dk) => {
  const k = P.k; if (k < 0.05) return;
  if (!LM || LM.width !== lw || LM.height !== lh) { LM = document.createElement('canvas'); LM.width = lw; LM.height = lh; LMI = LM.getContext('2d').createImageData(lw, lh); LC = document.createElement('canvas'); LC.width = lw; LC.height = lh; LC.noCel = 1; LCI = LC.getContext('2d').createImageData(lw, lh); Z.lmT = 0; }
  Z.lmOx = ox; Z.lmOy = oy;
  if ((Z.lmT = (Z.lmT + 1) % 2) === 0) { // Lichtflecken wandern über das Land (Lichtverzerrungen), dazu die große Lichtwelle
    const d = LMI.data, dc = LCI.data, t = R.t, wv = Z.phen.find(q => q.kind === 'wave'), cx = ox + R.vw / 2, cy = oy + R.vh / 2;
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
      const wx = ox + i * 4 - 4, wy = oy + j * 4 - 4, o = (j * lw + i) * 4;
      const v = (Math.sin(wx * 0.019 + t * 0.29 + Math.sin(wy * 0.015 + t * 0.21) * 1.9) + Math.sin(wy * 0.023 - t * 0.25 + Math.sin(wx * 0.012 - t * 0.17) * 1.7)) * 0.5;
      let a = v > 0.72 ? 0.32 : v > 0.42 ? 0.15 : 0;
      if (wv) { const s = ((wx - cx) * wv.dx + (wy - cy) * wv.dy) - (wv.t / wv.dur * 2 - 1) * (R.vw * 0.9); if (Math.abs(s) < 22) a = Math.max(a, Math.abs(s) < 10 ? 0.85 : 0.5); }
      d[o + 3] = Math.round(a * k * 255);
      dc[o] = v > 0.72 ? 150 : 110; dc[o + 1] = 255; dc[o + 2] = v > 0.72 ? 130 : 110; dc[o + 3] = Math.round(a * k * 0.13 * 255);
    }
    LM.getContext('2d').putImageData(LMI, 0, 0); LC.getContext('2d').putImageData(LCI, 0, 0);
  }
  lg.drawImage(LM, 0, 0);
};
const baseLights = G.lightEnts;
G.lightEnts = () => {
  const out = baseLights(); const k = P.k; if (k < 0.02) return out;
  const p = G.player, vis = [];
  for (const a of Z.anoms) { if (a.cls === 'h' || a.a < 0.1) continue; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < 14) vis.push([d, a]); }
  vis.sort((x, y) => x[0] - y[0]);
  for (let i = 0; i < Math.min(ZWC.maxLights, vis.length); i++) { const a = vis[i][1], col = hexOf(ZPAL[a.col]), r = (a.cls === 's' ? 34 : a.cls === 'm' ? 62 : 120) * a.a * k;
    if (a.cls === 'l') { const s = toScreen(a, R.ox, R.oy); out.push([s[0] + R.ox, s[1] + R.oy + a.R * 0.5, r, col]); } else out.push([a.x * TS, a.y * TS - a.zz, r, col]); }
  for (const pl of Z.plants.values()) if (pl.grow > 0.5) out.push([pl.x * TS, pl.y * TS - 40, (pl.open > 0 ? 52 : 26) * pl.grow, '#b8ff60']);
  ZM.lights(out, k);
  return out;
};

// ---------------------------------------------------------------- Figuren-Liste: Anomalien, Pflanzen, Glyphen, Wesen werden mit den Figuren sortiert
const baseVis = G.visibleEnts;
G.visibleEnts = (x0, y0, x1, y1) => {
  const out = baseVis(x0, y0, x1, y1); if (!(P.k > 0)) return out;
  const inV = (x, y, m = 0) => x * TS > x0 - m && x * TS < x1 + m && y * TS > y0 - m && y * TS < y1 + m;
  for (const a of Z.anoms) if ((a.cls === 's' || a.cls === 'm') && inV(a.x, a.y, 40)) out.push(a);
  for (const pl of Z.plants.values()) if (inV(pl.x, pl.y)) out.push(pl);
  for (const ph of Z.phen) if (ph.kind === 'glyph') for (const c of ph.cells) out.push({ x: c.x + 0.5, y: c.y + 0.02, draw: (g, ox, oy) => drawGlyph(g, c, ph, ox, oy) });
  ZM.ents(out, inV);
  return out;
};
Anom.prototype.draw = function (g, ox, oy) { if (this.a > 0.01) this.blit(g, this.x * TS - ox, this.y * TS - oy, this.a * Math.min(1, P.k * 1.5)); };
function drawGlyph(g, c, ph, ox, oy) {
  const path = GLYPH[c.g], X = c.x * TS - ox + 2, Y = c.y * TS - oy - 16 + 2, e = Math.min(1, ph.t / 3.5), fade = Math.min(1, (ph.dur - ph.t) / 1.5) * P.k;
  let total = 0; const seg = []; for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(l); total += l; }
  let left = total * e; g.fillStyle = rgbS(ZPAL.lime, 0.85 * fade);
  for (let i = 1; i < path.length && left > 0; i++) { const n = Math.ceil(seg[i - 1]); for (let s = 0; s <= n && left > 0; s++, left--) { const x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * s / n, y = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * s / n; g.fillRect(X + Math.round(x) * 2, Y + Math.round(y) * 2, 2, 2); } }
}
const CTX = { Z, P, G, wave, spawnAnom, TS };

// ---------------------------------------------------------------- Bildschirmposition großer Formen (Parallaxe: hoch oben)
function toScreen(a, ox, oy) { const cx = ox + R.vw / 2, cy = oy + R.vh / 2; return [(a.x * TS - cx) * a.pf + R.vw / 2, (a.y * TS - cy) * a.pf + R.vh / 2 - (a.cls === 'h' ? 40 : 20)]; }

// ---------------------------------------------------------------- Wasser: grün getöntes Licht, Glanz, Spiegelungen der Formen
P.water = (g, G, L, ox, oy, c0, c1, r0, r1) => {
  const k = P.k, t = R.t; if (k < 0.03) return;
  g.fillStyle = rgbS([40, 170, 130], 0.14 * k);
  const glint = [];
  for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
    if (getF(L, x, y) !== ID.water) continue;
    const X = x * TS - ox, Y = y * TS - oy; g.fillRect(X, Y, 32, 32);
    for (let j = 0; j < 2; j++) { const h = hash(x, y, 990 + j), ph = (t * (0.6 + h) + h * 9) % 3; if (ph < 0.8) glint.push(X + 2 + ((hash(x, y, 993 + j) * 24) | 0) & ~1, Y + 2 + ((hash(x, y, 995 + j) * 26) | 0) & ~1, ph); }
  }
  for (let i = 0; i < glint.length; i += 3) { const ph = glint[i + 2], w = ph < 0.2 || ph > 0.6 ? 2 : 6; g.fillStyle = rgbS(ph > 0.3 && ph < 0.5 ? ZPAL.mint : ZPAL.lime, 0.75 * k); g.fillRect(glint[i], glint[i + 1], w, 2); }
  for (const a of Z.anoms) { if (a.cls === 'h' || a.a < 0.05) continue; // Spiegelung (das gebackene Ufer deckt alles außerhalb des Wassers ab)
    if (a.cls === 'l') { const s = toScreen(a, ox, oy); a.blit(g, s[0], s[1] + a.R * 1.6, a.a * 0.28 * k, true); continue; }
    const X = a.x * TS - ox, Y = a.y * TS - oy; if (X < -60 || Y < -60 || X > R.vw + 60 || Y > R.vh + 120) continue;
    if (getF(L, Math.floor(a.x), Math.floor(a.y + a.zz / TS)) !== ID.water && getF(L, Math.floor(a.x), Math.floor(a.y)) !== ID.water) continue;
    a.blit(g, X, Y + 6, a.a * 0.42 * k, true); }
};

// ---------------------------------------------------------------- Boden: Leuchtflecken, pulsierendes Gras, Linien zwischen Bäumen, Kreise, Wellen, Nebel
const FOGS = new Map();
function fogImg(v) {
  let c = FOGS.get(v); if (c) return c; const W2 = 46, H2 = 16; c = mk(W2 * 4, H2 * 4); c.noCel = 1; const g = c.getContext('2d');
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const ex = (x - W2 / 2 + 0.5) / (W2 / 2), ey = (y - H2 / 2 + 0.5) / (H2 / 2), e = ex * ex + ey * ey + (hash(x >> 1, y, 870 + v) - 0.5) * 0.45 + Math.sin(x * 0.5 + v * 2) * 0.1;
    if (e < 1) { g.fillStyle = e < 0.35 ? 'rgba(176,236,200,.17)' : e < 0.7 ? 'rgba(160,226,192,.11)' : 'rgba(150,216,186,.06)'; g.fillRect(x * 4, y * 4, 4, 4); } }
  FOGS.set(v, c); return c;
}
P.ground = (g, G, L, ox, oy, c0, c1, r0, r1) => {
  const k = P.k, t = R.t, kN = stage(k, 0.25, 0.85), kF = stage(k, 0.08, 0.6);
  // Bäume im Blick merken (für Kronen-Leuchten, Blätter, Linien)
  Z.trees.length = 0; if (L === 0) for (let y = r0 - 1; y <= r1 + 4; y++) for (let x = c0 - 2; x <= c1 + 2; x++) { const tk = treeKind(L, x, y); if (tk) Z.trees.push([x, y, tk]); }
  // Leuchtflecken auf dem Boden unter niedrigen Formen (verankern sie im Raum)
  for (const a of Z.anoms) { if (a.cls !== 's' && a.cls !== 'm') continue; const X = a.x * TS - ox, Y = a.y * TS - oy; if (X < -40 || Y < -40 || X > R.vw + 40 || Y > R.vh + 40) continue;
    const im = spotImg(a.R * 1.3 + 6, 'lime'); g.globalAlpha = a.a * k * Math.max(0.1, 0.5 - a.zz / 90); g.drawImage(im, Math.round(X - im.width / 2) & ~1, Math.round(Y - im.height / 2) & ~1); }
  g.globalAlpha = 1;
  // pulsierendes Gras: Halme leuchten in Wellen auf (globale Welle + Lichtwellen von Pflanzen, Formen und Kreisen)
  if (L === 0 && kN > 0.02) {
    const wv = Z.phen.find(q => q.kind === 'wave'), cx = ox + R.vw / 2, cy = oy + R.vh / 2;
    for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
      const f = getF(L, x, y); if (!LIVE.has(GKIND[f]) || getB(L, x, y)) continue;
      for (let j = 0; j < 2; j++) {
        const h = hash(x, y, 940 + j); if (h > 0.7) continue;
        const bx = x * TS + 2 + ((hash(x, y, 942 + j) * 26) | 0) & ~1, by = y * TS + 4 + ((hash(x, y, 944 + j) * 24) | 0) & ~1;
        let b = 0.5 + 0.5 * Math.sin(t * 1.5 - (bx * 0.012 + by * 0.008) + h * 2.5);
        for (const w of Z.waves) { const d = Math.hypot(bx / TS - w.x, by / TS - w.y); if (Math.abs(d - w.r) < 0.7) b = Math.max(b, 1.15 - w.t / w.life * 0.4); }
        if (wv) { const s = ((bx - cx) * wv.dx + (by - cy) * wv.dy) - (wv.t / wv.dur * 2 - 1) * (R.vw * 0.9); if (Math.abs(s) < 36) b = 1.2; }
        b *= kN; if (b < 0.5) continue;
        g.fillStyle = b > 0.95 ? rgbS(ZPAL.lime, 0.9) : b > 0.72 ? rgbS(ZPAL.jade, 0.75) : rgbS(ZPAL.emer, 0.6);
        const X = bx - ox, Y = by - oy; g.fillRect(X, Y, 2, 4); g.fillRect(X + 4, Y, 2, 4); g.fillRect(X + 2, Y + 2, 2, 4);
      }
    }
  }
  // Leuchtlinien zwischen Bäumen (gepunktet, mit wanderndem Lichtpunkt)
  if (L === 0 && kN > 0.1) for (const [x, y] of Z.trees) {
    if (hash(x, y, Z.ep + 7) > 0.4) continue; let best = null, bd = 30;
    for (const [x2, y2] of Z.trees) { if (x2 === x && y2 === y) continue; const d = (x2 - x) ** 2 + (y2 - y) ** 2; if (d < bd && (x2 > x || (x2 === x && y2 > y))) { bd = d; best = [x2, y2]; } }
    if (!best) continue; const X0 = x * TS + 16 - ox, Y0 = y * TS + 28 - oy, X1 = best[0] * TS + 16 - ox, Y1 = best[1] * TS + 28 - oy, n = Math.max(2, Math.round(Math.hypot(X1 - X0, Y1 - Y0) / 4)), run = (t * 0.6 + hash(x, y, 3)) % 1;
    for (let i = 0; i <= n; i++) { const u = i / n, hot = Math.abs(u - run) < 0.08; g.fillStyle = rgbS(hot ? ZPAL.mint : ZPAL.teal, (hot ? 0.9 : 0.45) * kN); g.fillRect(Math.round((X0 + (X1 - X0) * u) / 2) * 2, Math.round((Y0 + (Y1 - Y0) * u) / 2) * 2, 2, 2); }
  }
  // Kreismuster am Boden (Phänomen) und Lichtwellen
  for (const ph of Z.phen) if (ph.kind === 'circles') {
    const X = ph.x * TS - ox, Y = ph.y * TS - oy, e = Math.min(1, ph.t / 2.5), f = Math.min(1, (ph.dur - ph.t) / 2) * k;
    for (let i = 0; i < ph.n; i++) pixRing(g, X, Y, (14 + i * 14) * e, i % 2 ? 'teal' : 'lime', 0.7 * f, 3 + i, t * (i % 2 ? -6 : 8) * (1 + i * 0.3));
    g.fillStyle = rgbS(ZPAL.mint, 0.9 * f); g.fillRect(Math.round(X / 2) * 2 - 2, Math.round(Y / 2) * 2 - 2, 4, 4);
    if (Math.random() < 0.02) wave(ph.x, ph.y, { v: 2.2, life: 2 });
  }
  for (const w of Z.waves) pixRing(g, w.x * TS - ox, w.y * TS - oy, w.r * TS, w.col, 0.6 * (1 - w.t / w.life) * k);
  // riesiger Schatten, der langsam über das Land zieht (etwas Unsichtbares, sehr Großes zwischen Licht und Welt)
  for (const ph of Z.phen) if (ph.kind === 'giant') { const im = giantImg(), f = Math.min(1, ph.t / 3, (ph.dur - ph.t) / 3) * k; g.globalAlpha = 0.5 * f; g.drawImage(im, Math.round(ph.x * TS - ox - im.width / 2) & ~3, Math.round(ph.y * TS - oy - im.height / 2) & ~3); g.globalAlpha = 1; }
  // feiner grüner Nebel (blockig, treibt, liegt unter Figuren und Bäumen)
  if (kF > 0.02) { const CW = 7, CH = 5;
    for (let cy = Math.floor(r0 / CH) - 1; cy <= Math.floor(r1 / CH) + 1; cy++) for (let cx = Math.floor(c0 / CW) - 1; cx <= Math.floor(c1 / CW) + 1; cx++) {
      const h = hash(cx, cy, 871); if (h > 0.62) continue; const bx = cx * CW + hash(cx, cy, 872) * CW, by = cy * CH + hash(cx, cy, 873) * CH, dx = Math.sin(t * 0.1 + h * 40) * 50;
      g.globalAlpha = kF * (0.6 + 0.4 * Math.sin(t * 0.23 + h * 23)); g.drawImage(fogImg((h * 4) | 0), Math.round(bx * TS + dx - 92 - ox) & ~3, Math.round(by * TS - 32 - oy) & ~3);
    }
    g.globalAlpha = 1; }
};
let GIANT = null;
function giantImg() { // gerasterte Silhouette: Kopf, Schultern, ein langer Arm – nie ganz deutbar
  if (GIANT) return GIANT; const W2 = 96, H2 = 64; GIANT = mk(W2 * 4, H2 * 4); GIANT.noCel = 1; const g = GIANT.getContext('2d');
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const nx = (x - W2 / 2) / (W2 / 2), ny = (y - H2 / 2) / (H2 / 2);
    const head = (nx + 0.05) ** 2 / 0.05 + (ny + 0.45) ** 2 / 0.09 < 1, body = Math.abs(nx) < 0.62 - (ny + 0.1) * 0.25 && ny > -0.2 && ny < 0.95, arm = ny > -0.1 && ny < 0.08 + nx * 0.2 && nx > 0.3 && nx < 0.98;
    if (!(head || body || arm)) continue; const edge = hash(x, y, 77) < 0.25 && (Math.abs(nx) > 0.5 || ny > 0.85); if (edge) continue;
    if (BAYERS[((y & 3) << 2) | (x & 3)] >= 9) continue; g.fillStyle = 'rgba(6,40,34,.55)'; g.fillRect(x * 4, y * 4, 4, 4);
  }
  return GIANT;
}
const BAYERS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// ---------------------------------------------------------------- Über allem: Kronen-Leuchten, schwebende Blätter, hohe Formen, Verzerrungen
const VEIN = new Map();
function veinImg(lf, v) { // Leuchtadern in der Krone: verzweigte Pixelpfade, mit der Kronenform maskiert
  const key = lf * 4 + v; let c = VEIN.get(key); if (c) return c;
  const can = canopyImg(lf, v); c = mk(can.width, can.height); c.noCel = 1; const g = c.getContext('2d'), W2 = can.width, H2 = can.height;
  const seed = lf * 13 + v * 7; let s = 0; const rnd = () => hash(seed, s++, 515);
  const branch = (x, y, a, len, d) => { for (let i = 0; i < len; i++) { x += Math.cos(a) * 2; y += Math.sin(a) * 2; a += (rnd() - 0.5) * 0.7; g.fillStyle = i % 5 === 4 ? '#e6ffe8' : '#b8ff60'; g.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 2, 2); if (d < 2 && rnd() < 0.12) branch(x, y, a + (rnd() < 0.5 ? 0.9 : -0.9), (len - i) * 0.6, d + 1); } };
  for (let i = 0; i < 5; i++) branch(W2 / 2, H2 * 0.7, -Math.PI / 2 + (i - 2) * 0.55, 9 + rnd() * 8, 0);
  for (let i = 0; i < 7; i++) { g.fillStyle = '#e6ffe8'; g.fillRect((rnd() * W2) & ~1, (rnd() * H2) & ~1, 2, 2); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(can, 0, 0); g.globalCompositeOperation = 'source-over';
  VEIN.set(key, c); return c;
}
// Leuchtende Einzelheiten in den Kronen der Deko-Bäume: kleine Lichtknoten, die nacheinander aufglimmen (und mit Lichtwellen)
function crownLights(g, x, y, ox, oy, kN, t) {
  const id = getB(G.L, x, y), cr = crownOf(id), n = Math.round(4 + cr.rx * cr.ry / 160), X0 = x * TS + 16 - ox, Y0 = y * TS + 28 - oy - cr.cy;
  const p = G.player, behind = Math.abs(p.x - (x + 0.5)) < 1.6 && p.y < y + 0.2 && p.y > y - 3;
  let wv = 0; for (const w of Z.waves) if (Math.abs(Math.hypot(x + 0.5 - w.x, y - w.y) - w.r) < 1.2) wv = 1;
  for (let i = 0; i < n; i++) {
    const a = hash(x, y, 300 + i) * 6.28, r = Math.sqrt(hash(x, y, 320 + i)), px = Math.round((X0 + Math.cos(a) * r * cr.rx) / 2) * 2, py = Math.round((Y0 + Math.sin(a) * r * cr.ry) / 2) * 2;
    const b = Math.max(wv, 0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7 + hash(x, y, 9) * 6)); if (b < 0.35) continue;
    const al = kN * b * (behind ? 0.4 : 0.9);
    g.fillStyle = rgbS(b > 0.85 ? ZPAL.lime : ZPAL.jade, al); g.fillRect(px, py, 2, 2);
    if (b > 0.85) { g.fillStyle = rgbS(ZPAL.lime, al * 0.4); g.fillRect(px - 2, py, 2, 2); g.fillRect(px + 2, py, 2, 2); g.fillRect(px, py - 2, 2, 2); g.fillRect(px, py + 2, 2, 2); }
  }
}
P.over = (g, G, L, ox, oy, c0, c1, r0, r1) => {
  const k = P.k, t = R.t, kN = stage(k, 0.25, 0.85);
  if (L === 0 && kN > 0.02) for (const [x, y, tk] of Z.trees) {
    if (tk === 2) { crownLights(g, x, y, ox, oy, kN, t); continue; }
    const lf = getA(L, x, y), v = (hash(x, y, 3) * 3) | 0, im = veinImg(lf, v), X = x * TS - ox + 16 - im.width / 2, Y = y * TS - oy - im.height + 18, sway = Math.round(Math.sin(t * 1.3 + x * 0.9 + y * 0.4) * 0.8);
    let pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + hash(x, y, 9) * 6); for (const w of Z.waves) if (Math.abs(Math.hypot(x + 0.5 - w.x, y - w.y) - w.r) < 1) pulse = 1;
    const p = G.player, under = Math.abs(p.x - (x + 0.5)) < 1.6 && p.y < y + 0.6 && p.y > y - 2.4;
    g.globalAlpha = kN * (0.25 + 0.55 * pulse) * (under ? 0.45 : 1) * P.canA(x, y); g.drawImage(im, X + sway, Y);
  }
  g.globalAlpha = 1;
  for (const l of Z.leaves) { const a = Math.min(1, l.t / 0.8, (l.life - l.t) / 1.5) * kN; if (a <= 0) continue; const X = Math.round(l.x - ox) & ~1, Y = Math.round(l.y - oy) & ~1; g.fillStyle = rgbS(ZPAL[l.c], 0.85 * a); g.fillRect(X, Y, 4, 2); g.fillRect(X + (Math.sin(l.t * 3 + l.s) > 0 ? 2 : 0), Y + 2, 2, 2); }
  // große und riesige Formen hoch oben (Parallaxe: sie ziehen schneller als der Boden vorbei)
  for (const a of Z.anoms) { if (a.cls !== 'l' && a.cls !== 'h') continue; const s = toScreen(a, ox, oy), m = a.R * 1.5 + 20; if (s[0] < -m || s[1] < -m || s[0] > R.vw + m || s[1] > R.vh + m) continue;
    a.blit(g, s[0], s[1], a.a * k * (a.cls === 'h' ? 0.42 : 0.7)); }
  // örtliche Verzerrung: Bildstreifen gegeneinander versetzt (das Bild selbst flimmert an dieser Stelle)
  for (const ph of Z.phen) if (ph.kind === 'distort') {
    const S = R.scale, X = ph.x * TS - ox, Y = ph.y * TS - oy, rr = ph.r * TS, e = Math.min(1, ph.t / 1.2, (ph.dur - ph.t) / 1.2) * k;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let yy = -rr; yy < rr; yy += 2) { const w = Math.sqrt(Math.max(0, rr * rr - yy * yy)), off = Math.round(Math.sin(yy * 0.25 + t * 7) * 3 * e), sx = Math.round((X - w) * S), sy = Math.round((Y + yy) * S), sw = Math.round(w * 2 * S); if (!off || sw <= 0 || sx < 0 || sy < 0) continue; g.drawImage(R.cv, sx, sy, sw, 2 * S, sx + off * S, sy, sw, 2 * S); }
    g.restore();
  }
};
// Durchsichtige Bäume (Phänomen)
P.canA = (x, y) => { for (const ph of Z.phen) if (ph.kind === 'ghosttrees') { const d = Math.hypot(x - ph.x, y - ph.y); if (d < ph.r) { const e = Math.min(1, ph.t / 1.5, (ph.dur - ph.t) / 1.5); return 1 - e * (0.78 - d / ph.r * 0.3) * (0.85 + 0.15 * Math.sin(R.t * 9 + x)); } } return 1; };

// ---------------------------------------------------------------- Leuchten (nach dem Licht): koordinierte Lichtpunkte, Wesen-Augen
const FORMS = [ // Formationen der Lichtpunkte: Linie, Kreis, Keil, Doppelspirale
  (i, n) => [(i / n - 0.5) * 6, 0], (i, n) => [Math.cos(i / n * 6.28) * 2.2, Math.sin(i / n * 6.28) * 1.4], (i, n) => { const s = i % 2 ? 1 : -1, j = (i >> 1) / (n >> 1); return [-j * 3, s * j * 2]; }, (i, n) => { const a = i / n * 12.5; return [Math.cos(a) * (0.4 + i / n * 2.4), Math.sin(a) * (0.3 + i / n * 1.6)]; },
];
P.emit = (g, G, L, ox, oy) => {
  const k = P.k;
  // farbiges Licht: die wandernden Lichtfelder fallen smaragd- und limettenfarben auf die Welt (gleiches Raster wie die Lichtkarte)
  g.globalCompositeOperation = 'lighter';
  if (LC && G.dark >= 0.03) { g.imageSmoothingEnabled = false; g.drawImage(LC, Math.round(Z.lmOx - ox) - 4, Math.round(Z.lmOy - oy) - 4, LC.width * 4, LC.height * 4); }
  // Formen leuchten: Lichthof (gerastert) und helle Kanten
  for (const a of Z.anoms) { if ((a.cls !== 's' && a.cls !== 'm') || a.a < 0.05) continue; const X = a.x * TS - ox, Y = a.y * TS - oy - a.zz; if (X < -60 || Y < -60 || X > R.vw + 60 || Y > R.vh + 60) continue;
    const im = spotImg(a.R * 2.2 + 10, a.col === 'teal' ? 'teal' : 'lime'); g.globalAlpha = 0.2 * a.a * k; g.drawImage(im, Math.round(X - im.width / 2) & ~1, Math.round(Y - im.height / 2) & ~1, im.width, im.width * 0.8);
    a.blit(g, X, Y + a.zz, 0.18 * a.a * k); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const ph of Z.phen) if (ph.kind === 'motes') {
    const f = Math.min(1, ph.t / 1.5, (ph.dur - ph.t) / 1.5) * k, fr = (ph.t % 3.2) / 3.2, e = fr < 0.75 ? 0 : sm((fr - 0.75) / 0.25), F0 = FORMS[ph.form], F1 = FORMS[(ph.form + 1) % 4], ang = ph.t * 0.4;
    for (let i = 0; i < ph.n; i++) { const a = F0(i, ph.n), b = F1(i, ph.n), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, rx = x * Math.cos(ang) - y * Math.sin(ang), ry = x * Math.sin(ang) + y * Math.cos(ang);
      const X = Math.round(((ph.x + rx) * TS - ox) / 2) * 2, Y = Math.round(((ph.y + ry * 0.7) * TS - oy - 30) / 2) * 2; g.fillStyle = rgbS(i % 3 ? ZPAL.lime : ZPAL.mint, 0.9 * f); g.fillRect(X, Y, 2, 2); if (i % 4 === 0) { g.fillStyle = rgbS(ZPAL.teal, 0.5 * f); g.fillRect(X - 2, Y, 2, 2); } }
  }
  ZM.emit(g, ox, oy, k);
};

// ---------------------------------------------------------------- Tiere halten inne und sehen zu, Monster bleiben öfter fern
const oUpd = Mob.prototype.update;
Mob.prototype.update = function (G, dt) {
  if (P.k > 0.45 && this.D.beh === 'passive' && !this.boss && !this.D.upd && !(this.flee > 0) && G.L === 0) {
    if (this.zwL > 0) { this.zwL -= dt; this.t += dt; let best = null, bd = 9; for (const a of Z.anoms) { const d = Math.hypot(a.x - this.x, a.y - this.y); if (d < bd) { bd = d; best = a; } } if (best) this.dir = best.x > this.x ? 1 : -1; return; }
    if (Math.random() < dt * 0.07) this.zwL = 2 + Math.random() * 5;
  }
  return oUpd.call(this, G, dt);
};
const oSpawn = G.spawnMob;
G.spawnMob = (kind, x, y, lv) => { if (P.k > 0.5 && G.L === 0 && MOBS[kind] && MOBS[kind].beh !== 'passive' && Math.random() < ZWC.calmHostile) return; return oSpawn(kind, x, y, lv); };

// ---------------------------------------------------------------- Test und Konsole
const URLQ = /[?&]zwiel/.test(location.search);
export function zwiel(cmd = 'start', arg) {
  if (cmd === 'start') zwielStart(false); else if (cmd === 'fast') zwielStart(true); else if (cmd === 'stop') zwielStop(false); else if (cmd === 'off') zwielStop(true);
  else if (cmd === 'phen') return phenStart(arg) ? 'ok' : 'kein Platz';
  else if (cmd === 'wesen') return ZM.debug(arg);
  else if (cmd === 'state') return { st: Z.st, t: +Z.t.toFixed(1), k: +P.k.toFixed(2), anoms: Z.anoms.length, plants: Z.plants.size, waves: Z.waves.length, leaves: Z.leaves.length, phen: Z.phen.map(q => q.kind), wesen: ZM.list.length, ms: +Z.perf.toFixed(2), wartet: Math.round(G.flags.zwWait || 0) };
  return zwiel('state');
}
window.zwiel = zwiel; window.ZW = { Z, ZWC, P, ZA, ZM };
