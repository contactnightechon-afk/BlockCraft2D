// Kultfestung als Dungeon (13.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 6, Variante A + B) für „BlockCraft: A Pocket Adventure“.
//   Oben (Ebene 0): ein unregelmäßiger Mauerring auf dem Schlachtfeld, vier Höfe. Torhof (Tor bleibt zu), Vorhof mit der Bresche
//     (eine Götterrippe ist durch die Mauer gestoßen), Zellenhof mit Gefangenen, Schädelhof mit der Wirbeltreppe. In der Mitte der Ritualkreis.
//   Unten (Ebene 1, Tiefe 1 unter der Festung): das Skelett des Feuergotts. Wirbelsäulen-Gang, drei Rippenpaare, drei Pumpenkammern
//     (Rätsel: Ventilräder lenken die gestohlene Farbe in die ausgesaugten Herzkristalle statt in den Schädel), der Thronsaal im Schädel.
// Quests: u5, u6 (akt3 übergibt), kf1–kf4 (story.js), danach weiter mit u7 (Kiro, akt3.js). Zustand in G.flags.kf*.
// Bilder: sp_fest (Requisiten als DECO fs* in data.js), sp_fig 0/1 und 8/9 (Berta, Rena), sp_items 14 (Ventilschlüssel).
import { G, UI, questEvent, travel, give, dirWord } from './game.js';
import { MOBS, Mob, Npc, NPCLOOK, Bits, Txt } from './entities.js';
import { QUESTS } from './story.js';
import { setB, getB, setF, getF, setH, getH, walkable, isCliff, regionLv, ID } from './world.js';
import { DECO, DB, OBJ } from './data.js';
import { sheetCell, setIcon, mk } from './art.js';
import { sceneOn, SPK } from './scene.js';
import { sfx } from './audio.js';
import { dist } from './util.js';
import { spotNear, runScene } from './prolog.js';
import { cityList } from './akt1.js';
import { field } from './akt3.js';
import { DIR4, reflect } from './dungeons.js';

SPK.rena = { n: 'Tante Rena', c: '#c8a070', look: ['sp_fig', 9] };
SPK.waerter = { n: 'Kerkermeister', c: '#8a8496', look: null };
SPK.tagebuch = { n: 'Cydans Tagebuch', c: '#d8c8a0', look: null };
MOBS.jailer = { ...MOBS.cultist, n: 'Kerkermeister', hp: 150, atk: 15, sc: 0.74, xp: 80 };

const F = () => G.flags;
const CAP = 'AKT III · DIE KULTFESTUNG';
const ALL = ['mira', 'volt', 'fern'];
const QS = ['u5', 'u6', 'kf1', 'kf2', 'kf3', 'kf4'];
const LATER = ['u7', 'u8', 'u9', 'u10', 'u11'];
const qIdx = id => QUESTS.findIndex(q => q.id === id);
const past = id => G.qi > qIdx(id);
const npc = sid => G.npcs.find(n => n.sid === sid);
const near = (at, r) => !!at && dist(at[0], at[1], G.player.x, G.player.y) < r;
const where = at => dirWord(at[0] - G.player.x, at[1] - G.player.y) + ', ' + Math.round(dist(at[0], at[1], G.player.x, G.player.y)) + ' Felder';
const half = a => [a[0] + 0.5, a[1] + 0.5];
const run = (steps, actors, then) => runScene(steps, actors || {}, then, { cap: CAP });
const done = id => () => questEvent('scene', id);
const hsh = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000 / 1000;
const lvAt = (x, y, d) => Math.min(12 + d, Math.max(8, regionLv(Math.round(x), Math.round(y)) + 1));
const put = (L, x, y, k) => setB(L, x, y, typeof k === 'string' ? DECO[k] || 0 : k);

// Freies Feld auf einer beliebigen Ebene (spotNear aus prolog.js kennt nur die Oberwelt)
function spotL(L, x0, y0, r1 = 4) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  for (let r = 0; r <= r1; r++) for (let k = 0; k < Math.max(1, r * 8); k++) { const a = k / Math.max(1, r * 8) * 6.283, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r); if (walkable(L, x, y) && !getB(L, x, y) && !G.solidAt(x, y)) return [x, y]; }
  return null;
}
// Gefährten neben Brix, auch unter der Erde
function mates() {
  const p = G.player, out = []; let k = 0;
  for (const id of ALL) { if (!G.party.some(q => q.id === id)) continue; const s = spotL(G.L, Math.round(p.x) + (k % 2 ? 1 : -1) * (1 + (k >> 1)), Math.round(p.y) + 1, 3); k++; if (s) out.push({ spawn: id, look: ['hero_' + id, 0, 1], at: half(s), name: SPK[id].n, dir: s[0] < p.x ? 1 : -1 }); }
  return out;
}
class StillNpc extends Npc { update(G, dt) { this.t += dt; if (this.talk > 0) this.talk -= dt; } }
function foe(kind, x, y, lv, tag) { const s = spotL(G.L, x, y, 4); if (!s) return null; const m = new Mob(kind, s[0] + 0.5, s[1] + 0.5, lv); m.anger = true; m.kf = tag; G.mobs.push(m); return m; }
const alive = tag => G.mobs.filter(o => o.kf === tag && !o.dead && o.hp > 0);

// ------------------------------------------------------------------ Ventilschlüssel (sp_items 14)
let keyOk = 0;
function keyItem() {
  if (keyOk) return; if (!DB.I.has('kf_vkey')) DB.I.set('kf_vkey', { k: 'kf_vkey', typ: 'item', n: 'Ventilschlüssel', kat: 'Materialien', st: 1, sx: 1, d: 'Rena hat ihn dem Wärter gestohlen, als er schlief. Er passt auf die Ventilräder im Götterskelett.' });
  const s = sheetCell('sp_items', 14); if (!s) return; const c = mk(32, 32); c.getContext('2d').drawImage(s.im, s.sx, s.sy, 32, 32, 0, 0, 32, 32); setIcon('kf_vkey', c); keyOk = 1;
}

// ------------------------------------------------------------------ Ort: weiter weg vom Herz als das alte Lager (der Ring ist 52 Felder breit)
function site() {
  const f = F(), L = field(); if (!L) return null; const { H } = L; let best = null, bs = 1e9;
  for (const r of [48, 54, 60, 66, 72]) for (let k = 0; k < 24; k++) {
    const a = k / 24 * 6.283, x = Math.round(H.hx + Math.cos(a) * r), y = Math.round(H.hy + 6 + Math.sin(a) * r); let s = r * 0.05;
    for (let dy = -24; dy <= 24; dy += 4) for (let dx = -24; dx <= 24; dx += 4) if (dx * dx + dy * dy < 900) { const fl = getF(0, x + dx, y + dy); if (fl === ID.water || fl === ID.lava) s += 1; }
    for (const c of cityList(Math.floor(x / 240), Math.floor(y / 240), 1)) { const cc = c.wp ? c.wp : [c.x0 + c.w / 2, c.y0 + c.h / 2]; if (dist(cc[0], cc[1], x, y) < 70) s += 100; }
    if (s < bs) { bs = s; best = [x + 0.5, y + 0.5]; }
  }
  if (!best) return null;
  f.kfC = f.a3Fort = best; f.kfA0 = Math.atan2(H.hy + 10.5 - best[1], H.hx + 0.5 - best[0]);
  return best;
}

// ------------------------------------------------------------------ Grundriss oben (rel = Winkel in Grad, 0 = Richtung Schlachtfeld)
let GEO = null;
function geo() {
  const f = F(), c = f.kfC; if (!c) return null; if (GEO && GEO.c === c) return GEO;
  const cx = Math.floor(c[0]), cy = Math.floor(c[1]), a0 = f.kfA0 || 0, rad = Math.PI / 180;
  const R = th => 20 + 1.5 * Math.sin(3 * th + 1.3) + 0.8 * Math.sin(5 * th + 0.4);
  const Rr = rel => R(a0 + rel * rad);
  const P = (rel, d) => [Math.floor(c[0] + Math.cos(a0 + rel * rad) * d), Math.floor(c[1] + Math.sin(a0 + rel * rad) * d)];
  const W = rel => Rr(rel) - 2.3;
  const T = [];
  for (let y = cy - 26; y <= cy + 26; y++) for (let x = cx - 26; x <= cx + 26; x++) {
    const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1], d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), rr = R(th); if (d > rr + 3.5) continue;
    let rel = ((th - a0) / rad) % 360; if (rel < 0) rel += 360;
    const ray = s => { const D = th - a0 - s * rad; return [d * Math.cos(D), Math.abs(d * Math.sin(D))]; };
    let k;
    if (d < 9.8) k = 'core';
    else if (d < 10.9) k = rel < 12 || rel > 348 ? 'core' : 'palis';
    else if (d > rr + 0.4) k = 'out';
    else if (d >= rr - 1.1) { const g0 = ray(0), g9 = ray(90); k = g0[0] > 0 && g0[1] < 1.6 ? 'gate' : g9[0] > 0 && g9[1] < 1.6 ? 'breach' : 'ring'; }
    else { k = 'court'; for (const s of [45, 135, 225, 315]) { const [al, pe] = ray(s); if (al > 0 && pe < 0.75) { k = d >= 13.5 && d < 15.5 ? (s === 225 ? 'door225' : s === 315 ? 'door315' : 'court') : 'spoke'; break; } } }
    T.push([x, y, k]);
  }
  const cells = [['rena', 160], ['grete', 180], ['berta', 200]].map(([who, rel]) => ({ who, rel, p: P(rel, Rr(rel) - 2.6), door: P(rel, Rr(rel) - 3.6), side: [-1, 1].flatMap(s => [P(rel + s * 4.6, Rr(rel) - 2.6), P(rel + s * 4.6, Rr(rel) - 3.6)]) }));
  return (GEO = { c, cx, cy, a0, R, Rr, P, W, T, cells, mid: c, gateOut: half(P(0, Rr(0) + 4)), breach: half(P(90, Rr(90) - 0.5)), breachOut: half(P(90, Rr(90) + 4)),
    vorhof: half(P(90, 14)), zellen: half(P(180, 14)), torhof: half(P(0, 14)), stair: P(270, 14.5) });
}
const relOf = (g, x, y) => { let r = ((Math.atan2(y - g.c[1], x - g.c[0]) - g.a0) * 180 / Math.PI) % 360; return r < 0 ? r + 360 : r; };
const inRing = (g, x, y) => dist(x, y, g.c[0], g.c[1]) < g.Rr(relOf(g, x, y)) - 1.2;

function buildTop() {
  const f = F(), g = geo(), h0 = getH(0, g.cx, g.cy);
  for (const [x, y, k] of g.T) {
    setB(0, x, y, 0); setH(0, x, y, h0);
    setF(0, x, y, k === 'core' || k === 'palis' ? 8215 : k === 'out' ? 8201 : 8202);
    if (k === 'ring' || k === 'spoke') setB(0, x, y, hsh(x, y) < 0.3 ? 3 : 101);
    else if (k === 'gate' || k === 'door225' || k === 'door315') put(0, x, y, 'fsPortcullis');
    else if (k === 'palis') put(0, x, y, 'a3Palisade');
  }
  // Türme an den Speichen und neben dem Tor
  for (const s of [45, 135, 225, 315, -10, 10]) { const [x, y] = g.P(s, g.Rr(s) - 0.5); put(0, x, y, 'fsWatchTower'); }
  // Bresche: eine Götterrippe ist durch die Mauer gestoßen
  { const [x, y] = g.P(90, g.Rr(90) - 0.5); put(0, x, y, 'fsRibArch'); const [rx, ry] = g.P(102, g.Rr(102) + 2.5); put(0, rx, ry, 'a3Ribs'); const [sx, sy] = g.P(80, g.Rr(80) + 2.2); put(0, sx, sy, 'a3Salt'); }
  // Mitte: der Ritualkreis (wie das alte Lager, ohne Palisadenreihen)
  const [x0, y0] = [g.cx, g.cy];
  for (const [k, dx, dy] of [['a3Circle', 0, 0], ['a3Throne', 0, -5], ['a3Obelisk', -3, -5], ['a3Obelisk', 3, -5], ['a3Banner', -6, -4], ['a3Banner', 6, -4], ['a3Cauldron', -4, 1], ['a3Brazier', 4, 1], ['a3Brazier', -4, -2],
    ['a3Masks', 7, -1], ['a3Jars', -7, -1], ['a3Siphon', 7, 3], ['a3Lectern', -2, -3], ['a3Bench', -2, 4], ['a3Bench', 2, 4], ['a3Ink', 3, 3], ['a3Ink', -5, 4], ['a3Stroke', 0, 6], ['a3Statue', 7, 6], ['a3Tree', -7, 6]]) put(0, x0 + dx, y0 + dy, k);
  // Höfe: [Requisit, Winkel, Abstand oder 'w' = an der Mauer]
  const DEC = [['a3Tent', -27, 15.5], ['a3Tent', 27, 15.5], ['a3Brazier', -15, 12.3], ['a3Brazier', 15, 12.3], ['fsBannerWall', -36, 'w'], ['fsBannerWall', 36, 'w'], ['a3Banner', -20, 'w'], ['a3Banner', 20, 'w'],
    ['a3Masks', 63, 12.4], ['a3Cauldron', 117, 12.4], ['a3Jars', 106, 'w'], ['a3Brazier', 72, 'w'], ['fsChains', 121, 'w'], ['a3Ink', 78, 12.2], ['fsBannerWall', 58, 'w'], ['a3Ink', 99, 17],
    ['a3Brazier', 180, 12.2], ['a3Cage', 168, 12.4], ['a3Cage', 193, 12.4], ['fsCell', 146, 'w'], ['fsCell', 153, 'w'], ['fsCell', 170, 'w'], ['fsCell', 190, 'w'], ['fsCell', 207, 'w'], ['fsCell', 214, 'w'], ['fsChains', 140, 'w'], ['fsChains', 220, 'w'],
    ['fsSpineStair', 270, 14.5], ['fsPipe', 254, 12.3], ['fsPipe', 286, 12.3], ['fsInkPillar', 240, 'w'], ['fsInkPillar', 300, 'w'], ['fsBoneWall', 257, 'w'], ['fsBoneWall', 283, 'w'], ['a3Brazier', 270, 'w']];
  for (const [k, rel, d] of DEC) { const [x, y] = g.P(rel, d === 'w' ? g.W(rel) : d); if (!getB(0, x, y)) put(0, x, y, k); }
  // Zellen der drei Gefangenen: Nische mit Fallgitter
  for (const C of g.cells) { setB(0, C.p[0], C.p[1], 0); put(0, C.door[0], C.door[1], 'fsPortcullis'); for (const [x, y] of C.side) if ((x !== C.p[0] || y !== C.p[1]) && (x !== C.door[0] || y !== C.door[1])) setB(0, x, y, 101); }
  // Zugang ohne Klippen: Rampen auf den Wegen zum Tor und zur Bresche
  // (dazu ein Pfad ohne Lava und Wasser, drei Felder breit)
  for (const rel of [0, 90]) for (let d = g.Rr(rel) + 3; d < g.Rr(rel) + 16; d += 0.5) for (const o of [-1, 0, 1]) { const [x, y] = g.P(rel + o * 3, d), fl = getF(0, x, y);
    if (fl === ID.lava || fl === ID.water || !fl) { setF(0, x, y, 8201); if (getB(0, x, y) && DECO.a3Palisade !== getB(0, x, y)) setB(0, x, y, 0); }
    if (isCliff(0, x, y) && !getB(0, x, y)) setB(0, x, y, ID.stair); }
  f.kfB = 1;
}
// Speichen-Gitter öffnen (225 nach dem Zellenhof, 315 und das Tor nach dem Thronsaal)
function openTop(...kinds) { const g = geo(); for (const [x, y, k] of g.T) if (kinds.includes(k) && getB(0, x, y) === DECO.fsPortcullis) setB(0, x, y, 0); sfx('place'); }

// ------------------------------------------------------------------ Das Götterskelett (Ebene 1), Koordinaten relativ zur Wirbeltreppe
// Rätselkammern: P Pumpe, 1–3 Rohrkreuzung (Weiche „/“ oder „\“), a–c Ventilrad, o Rinne, K ausgesaugter Herzkristall, S Abfluss zum Schädel
const BAYS = {
  A: { o: [-19, -4], out: 0, g: ['...S...', '...o...', 'Poo1a..', '...o...', '...K...'], links: { a: [0] }, line: -1, n: 'links' },
  B: { o: [13, -11], out: 1, g: ['.P..S..', 'ao..o..', 'S1oo2b.', '....o..', '....K..'], links: { a: [0], b: [1] }, line: 1, n: 'rechts' },
  C: { o: [-21, -17], out: 0, g: ['...S.....', '...o.....', 'Poo1oo...', '...o.....', 'Soo3oo2..', '......o..', 'a.b.c.K..'], links: { a: [0, 1], b: [1, 2], c: [2] }, line: 0, n: 'hinten links' },
};
for (const B of Object.values(BAYS)) { B.h = B.g.length; B.w = B.g[0].length; B.n3 = (B.g.join('').match(/[1-3]/g) || []).length; B.g.forEach((r, y) => { const i = r.indexOf('P'); if (i >= 0) B.p = [i, y]; }); }
const SK = { throne: [0, -35], valve: [-4, -33], book: [4, -33] };
function shapeAt(u, v) {
  for (const B of Object.values(BAYS)) if (u >= B.o[0] && u < B.o[0] + B.w && v >= B.o[1] && v < B.o[1] + B.h) return 'plate';
  if ((u / 9.5) ** 2 + ((v + 31) / 6.5) ** 2 <= 1) return 'plate';
  for (const [x, y, r] of [[-16, -2, 4.6], [16, -9, 4.6], [-17, -14, 5.4]]) if (Math.hypot(u - x, v - y) <= r) return 'plate';
  for (const [x, y, r] of [[15, -1, 3.4], [-15, -8, 3.1], [15, -15, 3.4]]) if (Math.hypot(u - x, v - y) <= r) return 'cave';
  const seg = (ax, ay, bx, by) => { const px = u - ax, py = v - ay, qx = bx - ax, qy = by - ay, t = Math.max(0, Math.min(1, (px * qx + py * qy) / (qx * qx + qy * qy))); return Math.hypot(px - qx * t, py - qy * t); };
  if (Math.abs(u) <= 2.2 && v <= 1.5 && v >= -26) return 'ash';
  if (Math.hypot(u, v) <= 3.2) return 'ash';
  for (const y0 of [-5, -11, -17]) for (const s of [-1, 1]) if (seg(0, y0, 7 * s, y0 + 0.5) <= 1.6 || seg(7 * s, y0 + 0.5, 12 * s, y0 + 3) <= 1.6) return 'ash';
  return null;
}
function buildDepth() {
  const f = F(), g = geo(), [sx, sy] = g.stair, FL = { plate: 8215, cave: 8200, ash: 8201 };
  for (let v = -40; v <= 5; v++) for (let u = -26; u <= 24; u++) {
    const x = sx + u, y = sy + v, k = shapeAt(u, v);
    if (k) { setF(1, x, y, FL[k]); setB(1, x, y, 0); continue; }
    let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if (shapeAt(u + dx, v + dy)) { edge = true; break; }
    setF(1, x, y, 8204); setB(1, x, y, edge ? (hsh(x, y) < 0.7 ? 31 : 8206) : 8204);
  }
  const at = (u, v, k) => put(1, sx + u, sy + v, k);
  at(0, 2, 'fsSpineStair');
  // Wirbel und Rippenbögen, drei Farbrinnen den Rücken hinauf (je Pumpe eine)
  for (let v = -3; v >= -23; v -= 3) { at(-2, v, 'fsBoneWall'); at(2, v, 'fsBoneWall'); }
  for (const [bk, B] of Object.entries(BAYS)) for (let v = -2; v >= -24; v--) if (!f.kfP?.[bk]) at(B.line, v, 'fsGutter');
  for (const y0 of [-5, -11, -17]) for (const s of [-1, 1]) at(7 * s, y0 + 1, 'fsRibArch');
  at(2, -10, 'a3Brazier'); at(-2, -14, 'a3Brazier'); at(2, -20, 'a3Brazier');
  // Nebenkammern: Graue in Zellen, gestohlene Farben mit Truhe, ein Lavaloch
  at(14, -3, 'fsCell'); at(16, -3, 'fsCell'); at(17, -1, 'fsCell'); at(15, 1, 'fsChains'); at(13, 0, 'a3Brazier');
  at(-16, -9, 'a3Jars'); at(-14, -10, 'a3Jars'); at(-13, -6, 'fsInkPillar'); setB(1, sx - 17, sy - 8, OBJ.CHEST_G, 0);
  for (const [u, v] of [[15, -15], [16, -15], [15, -16], [16, -16]]) setF(1, sx + u, sy + v, ID.lava);
  at(13, -13, 'a3Ember'); at(17, -13, 'fsBoneWall');
  // Rätselkammern
  for (const [bk, B] of Object.entries(BAYS)) {
    B.g.forEach((r, y) => [...r].forEach((ch, x) => { const X = sx + B.o[0] + x, Y = sy + B.o[1] + y;
      if (ch === 'P') put(1, X, Y, 'fsPumpOn'); else if (/[1-3]/.test(ch)) put(1, X, Y, 'fsPipe'); else if (/[a-c]/.test(ch)) put(1, X, Y, 'fsValve');
      else if (ch === 'K') put(1, X, Y, 'a3Crystal'); else if (ch === 'S') put(1, X, Y, 'a3Ink'); }));
    showBay(bk);
  }
  at(-14, 1, 'a3Brazier'); at(16, -5, 'a3Brazier'); at(-19, -10, 'a3Brazier');
  // Schädel: Tor, Thron, Hauptventil, Tagebuch, gestohlene Farben in Gläsern
  at(0, -25, 'fsSkullGate'); at(...SK.throne, 'a3Throne'); at(...SK.valve, 'fsValve'); at(...SK.book, 'a3Lectern');
  at(-6, -29, 'a3Jars'); at(6, -29, 'a3Jars'); at(-5, -36, 'a3Jars'); at(5, -36, 'a3Jars'); at(-7, -33, 'fsInkPillar'); at(7, -33, 'fsInkPillar'); at(-3, -36, 'a3Brazier'); at(3, -36, 'a3Brazier'); at(0, -31, 'a3Circle');
  f.kfB1 = 1;
}
// Weg der Farbe verfolgen: Ergebnis 'K' (Kristall), 'S' (Schädel) oder 'x' (versickert)
function trace(bk) {
  const B = BAYS[bk], st = (F().kfV ||= {})[bk] ||= Array(B.n3).fill(0); let [x, y] = B.p, d = B.out; const path = [];
  for (let i = 0; i < 80; i++) { x += DIR4[d][0]; y += DIR4[d][1]; const ch = B.g[y]?.[x];
    if (ch === 'o') { path.push([x, y]); continue; } if (ch && /[1-3]/.test(ch)) { d = reflect(d, st[+ch - 1]); continue; }
    return { path, end: ch === 'K' ? 'K' : ch === 'S' ? 'S' : 'x' }; }
  return { path, end: 'x' };
}
function showBay(bk) {
  const f = F(), B = BAYS[bk], [sx, sy] = geo().stair, r = trace(bk), on = new Set(r.path.map(([x, y]) => x + ',' + y));
  B.g.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== 'o') return; const X = sx + B.o[0] + x, Y = sy + B.o[1] + y, b = getB(1, X, Y);
    if (on.has(x + ',' + y)) { if (!b) put(1, X, Y, 'fsGutter'); } else if (b === DECO.fsGutter) setB(1, X, Y, 0); }));
  const ok = f.kfP?.[bk]; put(1, sx + B.o[0] + B.p[0], sy + B.o[1] + B.p[1], ok ? 'fsPumpOff' : 'fsPumpOn');
  B.g.forEach((row, y) => { const x = row.indexOf('K'); if (x >= 0) put(1, sx + B.o[0] + x, sy + B.o[1] + y, ok ? (DECO.pinkCrystal || DECO.a3Crystal) : 'a3Crystal'); });
  return r;
}
const solved = () => ['A', 'B', 'C'].filter(k => F().kfP?.[k]).length;
function bayOf(x, y) {
  const [sx, sy] = geo().stair;
  for (const [bk, B] of Object.entries(BAYS)) { const u = x - sx - B.o[0], v = y - sy - B.o[1]; if (u >= 0 && v >= 0 && u < B.w && v < B.h) return { bk, B, ch: B.g[v][u] }; }
  return null;
}

// ------------------------------------------------------------------ Takt
let tT = 0, lastL = null, jailer = null, arrived = false;
const MS = new Set();
export function festTick(dt) {
  if (G.L !== lastL) { lastL = G.L; MS.clear(); jailer = null; arrived = false; }
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tT -= dt) > 0) return; tT = 0.25;
  const q = QUESTS[G.qi]; if (!q || (!QS.includes(q.id) && !LATER.includes(q.id))) return;
  const f = F(); if ((q.id === 'u5' || q.id === 'u6') && !f.kfC && !site()) return;
  if (!f.kfC) return; const g = geo(); keyItem(); text(q, g);
  if (G.L === 0) { if (!f.kfB && near(g.mid, 70)) buildTop(); if (!f.kfB) return; people(g); STEP0[q.id]?.(g, f); return; }
  if (G.L === 1 && f.kfB1 && near(half(g.stair), 60)) { depthFoes(g, f); STEP1[q.id]?.(g, f); }
}
function text(q, g) {
  const f = F();
  if (q.id === 'u5') q.d = 'Hinter dem Schlachtfeld steht die Festung des Kults (' + where(g.breachOut) + ').';
  if (q.id === 'u6') q.d = 'Das Tor ist zu. Durch die Bresche, wo die Götterrippe in der Mauer steckt, in den Vorhof. Vertreibt die Wachen (4).';
  if (q.id === 'kf1') { const n = Object.keys(f.kfFree || {}).length; q.t = 'Die Zellen (' + n + '/3)'; q.d = f.kfKey ? 'Öffnet die Zellen mit dem Schlüsselring.' : 'Im Zellenhof sitzen Gefangene. Der Kerkermeister hat die Schlüssel.'; }
  if (q.id === 'kf3') q.t = 'Die drei Pumpen (' + solved() + '/3)';
}
// Gefangene in ihren Zellen, Befreite stehen davor
const LOOK = { rena: [['sp_fig', 8, 8], ['sp_fig', 9, 9]], grete: [NPCLOOK.smith, NPCLOOK.smith], berta: [['sp_fig', 1, 1], ['sp_fig', 0, 0]] };
function people(g) {
  if (!near(g.mid, 55)) return; const f = F();
  for (const C of g.cells) { const sid = 'kf_' + C.who; if (npc(sid)) continue; const fr = f.kfFree?.[C.who], at = fr ? spotL(0, C.door[0], C.door[1], 3) : C.p; if (!at) continue;
    const nm = SPK[C.who]?.n || C.who, n = new StillNpc({ x: at[0] + 0.5, y: at[1] + 0.5, civ: null, role: 'story', look: LOOK[C.who][fr ? 1 : 0], seed: 12, id2: 'story:' + sid, name: nm, label: nm, sid }); G.npcs.push(n); }
}
const STEP0 = {
  u5: g => { if (near(g.gateOut, 10) || near(g.breachOut, 9) || near(g.mid, 18)) arrive(g); },
  u6: g => { const p = G.player; if (!inRing(g, p.x, p.y) && !near(g.breach, 6)) return; const need = Math.max(1, 4 - G.qp); if (alive('kfG').length < need) for (let i = alive('kfG').length; i < need; i++) { const a = i / need * 6.283; foe('cultist', g.vorhof[0] + Math.cos(a) * 3, g.vorhof[1] + Math.sin(a) * 2, lvAt(g.cx, g.cy, 1), 'kfG'); } },
  kf1: (g, f) => {
    if (f.kfKey) return;
    if (jailer && (jailer.dead || jailer.hp <= 0)) { jailer = null; return keyScene(g); }
    if (jailer && !G.mobs.includes(jailer)) jailer = null;
    if (!jailer && near(g.zellen, 9)) { jailer = foe('jailer', g.zellen[0], g.zellen[1], lvAt(g.cx, g.cy, 2), 'kfJ'); foe('cultist', g.zellen[0] - 2, g.zellen[1] + 1, lvAt(g.cx, g.cy, 1), 'kfJ'); UI.toast?.('Der Kerkermeister!'); }
  },
};
const STEP1 = {
  kf2: () => { if (!arrived) { arrived = true; return down(); } },
  kf3: () => { if (solved() >= 3) return pumpsDone(); },
  kf4: (g, f) => { const [sx, sy] = g.stair; if (!f.kfSaw && near([sx + 0.5, sy - 33.5], 6)) throneSeen(); },
};
function depthFoes(g, f) {
  const [sx, sy] = g.stair;
  for (const [bk, B] of Object.entries(BAYS)) { if (f.kfP?.[bk] || MS.has(bk)) continue; const c = [sx + B.o[0] + B.w / 2, sy + B.o[1] + B.h / 2]; if (!near(c, 11)) continue; MS.add(bk);
    for (let i = 0; i < (bk === 'C' ? 3 : 2); i++) foe(i === 2 ? 'greyhunter' : 'cultist', c[0] + (i - 1) * 2, c[1] + 2, lvAt(g.cx, g.cy, 2), 'kfB' + bk); }
}

// ------------------------------------------------------------------ Bedienen: Treppe, Zellen, Ventilräder, Tagebuch
let IDS = null;
const ids = () => IDS ||= new Set(['fsSpineStair', 'fsPortcullis', 'fsValve', 'fsPipe', 'fsPumpOn', 'fsPumpOff', 'fsCell', 'fsWatchTower', 'fsSkullGate', 'fsRibArch'].map(k => DECO[k]).filter(Boolean));
export const festNoMine = b => !!F().kfB && ids().has(b);
const cellAt = (x, y) => geo()?.cells.find(C => C.door[0] === x && C.door[1] === y);
export function festLabel(b, x, y) {
  if (!F().kfC || !b || (G.L !== 0 && G.L !== 1)) return null; const g = geo(); if (!g) return null;
  if (b === DECO.fsSpineStair) return G.L === 0 ? 'Hinab' : 'Hinauf';
  if (G.L === 0 && b === DECO.fsPortcullis && cellAt(x, y)) return 'Öffnen';
  if (G.L === 1 && b === DECO.fsValve) return 'Drehen';
  if (G.L === 1 && b === DECO.a3Lectern) return 'Lesen';
  return null;
}
export function festUse(b, x, y) {
  if (!festLabel(b, x, y)) return false; const f = F(), g = geo(), [sx, sy] = g.stair;
  if (b === DECO.fsSpineStair) {
    if (G.L === 0) { if (!past('kf1')) { UI.toast?.('Ein Gitter, eine Winde, und dahinter Dunkel.'); return true; } if (!f.kfB1) buildDepth(); sfx('fall'); travel(1, sx + 0.5, sy + 0.5); UI.banner?.('Das Götterskelett', 'Unter der Kultfestung', null); return true; }
    const up = spotNear(sx, sy + 1, 1, 4) || [sx, sy + 1]; travel(0, up[0] + 0.5, up[1] + 0.5); sfx('place'); return true;
  }
  if (b === DECO.fsPortcullis) { const C = cellAt(x, y); if (!f.kfKey) { UI.toast?.('Verschlossen. Der Kerkermeister hat die Schlüssel.'); return true; } freeCell(C); return true; }
  if (b === DECO.a3Lectern) { book(); return true; }
  if (b === DECO.fsValve) {
    if (x === sx + SK.valve[0] && y === sy + SK.valve[1]) { mainValve(); return true; }
    const hit = bayOf(x, y); if (!hit || !/[a-c]/.test(hit.ch)) return true;
    if (!f.kfVKey) { UI.toast?.('Das Rad hat keinen Griff. Dafür braucht man einen Ventilschlüssel.'); return true; }
    if (f.kfP?.[hit.bk]) { UI.toast?.('Die Pumpe steht still. Die Farbe fließt in den Kristall.'); return true; }
    const st = (f.kfV ||= {})[hit.bk] ||= Array(hit.B.n3).fill(0); for (const i of hit.B.links[hit.ch]) st[i] ^= 1;
    sfx('click'); G.fx.push(new Txt(x + 0.5, y - 0.4, 'klack', '#d8c8a0')); const r = showBay(hit.bk);
    if (r.end === 'K') { (f.kfP ||= {})[hit.bk] = 1; showBay(hit.bk); for (let v = -2; v >= -24; v--) if (getB(1, sx + hit.B.line, sy + v) === DECO.fsGutter) setB(1, sx + hit.B.line, sy + v, 0); pumpScene(hit.bk); }
    return true;
  }
  return false;
}
export function festTalk(n) {
  const sid = n.sid; if (!sid || !sid.startsWith('kf_')) return false; const who = sid.slice(3), f = F(), C = geo()?.cells.find(c => c.who === who);
  if (!f.kfFree?.[who]) { if (f.kfKey && C) { freeCell(C); return true; } runScene([{ say: who, t: IDLE[who][0] }], { [sid]: n }); return true; }
  const L = IDLE[who]; n.ik = ((n.ik ?? 0) % (L.length - 1)) + 1; runScene([{ say: who, t: L[n.ik] }], { [sid]: n }); return true;
}
const IDLE = {
  rena: ['(Durchs Gitter) Hast du was zum Schneiden? Nein? Dann such den Wärter.', 'Ich bleib hier, bis ihr wieder oben seid. Einer muss den Ausgang im Auge behalten.', 'Fern hat zu viel Kerben geschnitzt. Ich hab sie gezählt. Ich zähl alles.'],
  grete: ['(Durchs Gitter) Das Schloss ist gut. Hab ich nicht gemacht. Leider.', 'Die Winde hält. Wenn ihr zurückkommt, ist das Gitter oben.', 'Volt, Junge. Deine Pfeife klingt immer noch nach deinem Vater.'],
  berta: ['(Durchs Gitter) Ich hab keine Angst. Ich hab dreißig Waisen ins Bett gebracht. Das hier ist nichts.', 'Ein Rad, zwei Wege. Lasst die Farbe nicht zum Schädel.', 'Bring ihn nach Hause, Mira. Danach koch ich für alle.'],
};

// ------------------------------------------------------------------ Szenen
function arrive(g) {
  const c = g.mid, br = g.breach;
  if (run([
    ...mates(), { mood: 'boss' },
    { cam: [c[0], c[1] - 3], t: 1.6 },
    { say: 'brix', t: '(Hinter dem Schlachtfeld: ein Ring aus grauem Stein, höher als drei Männer. Türme mit schwarzen Händen auf den Bannern. In der Mitte ein Ritualkreis aus Tinte, so groß wie ein Dorfplatz. Und Menschen. Hunderte graue Menschen, die stehen und warten.)' },
    { spawn: 'cyd', look: ['a3_fig', 2, 3], at: [c[0] + 1, c[1] - 2], name: 'Cydan' },
    { spawn: 'k1', look: ['a3_fig', 10, 11], at: [c[0] - 3, c[1] + 1], name: 'Kultist' },
    { say: 'brix', t: '(Mitten darin steht Cydan. Er malt. Mit einem Pinsel, so lang wie ein Speer, malt er schwarze Striche über die Statue eines Dorfältesten. Dann über einen Baum. Dann über die Luft.)' },
    { say: 'uebermaler', t: 'Seht ihr? So. Und so. Ganz einfach. Man muss es nur [g]wollen[/g].' },
    { say: 'uebermaler', t: '[s]Mehr. Mehr Schwarz. Der Rand ist noch hell.[/s]' },
    { say: 'uebermaler', t: 'Ja. Ja, ich weiß. Ich mach ja schon. Ich mach ja immer schon.' },
    { say: 'mira', t: '(flüstert) Er redet mit sich selbst. Mit zwei Stimmen.' },
    { emote: 'k1', e: 'drop' },
    { say: 'kultist', t: 'M-Meister? Die Leute im Kreis, die bewegen sich nicht mehr. Gar nicht mehr. Soll das so?' },
    { say: 'uebermaler', t: 'Aber natürlich soll das so. Habe ich dir nicht Brot gebracht? Habe ich nicht deinen Namen gewusst? [g]Wie heißt du noch gleich?[/g]' },
    { pose: 'k1', i: 1 },
    { say: 'brix', t: '(Der junge Kultist lässt seinen Pinsel fallen und rennt. Er ist nicht der Einzige. Aber die meisten bleiben. Die meisten haben Angst, und Angst ist schwerer als Beine.)' },
    { pose: 'cyd', i: 1 },
    { say: 'uebermaler', t: 'Brix! Mein Freund! Und alle deine Freunde. Ihr seid gerade rechtzeitig zum Fest gekommen.| [s]Zu spät. Wie immer zu spät.[/s]' },
    { say: 'uebermaler', t: 'Das Tor bleibt zu, ja? Wer zum Fest will, soll sich Mühe geben.' },
    { remove: 'k1' }, { walk: 'cyd', to: [c[0], c[1] - 6], near: 0.8, nowait: 1 }, { wait: 0.8 }, { remove: 'cyd' },
    { cam: [br[0], br[1]], t: 1.2 },
    { say: 'fern', t: 'Das Tor kriegen wir nicht auf. Aber da, im ' + dirWord(br[0] - G.player.x, br[1] - G.player.y) + '. Da steckt ein Knochen in der Mauer, so groß wie ein Baum.' },
    { say: 'mira', t: 'Eine Rippe. Von dem, der hier gefallen ist. Sie ist einfach durch die Mauer gewachsen.' },
    { say: 'volt', t: 'Ein Gott, der nach seinem Tod noch Löcher in Mauern macht. Den hätte ich gern gekannt.' },
    { cam: null, t: 0.7 },
  ], {}, done('u5'))) UI.toast?.('Die Kultfestung');
}
function keyScene() {
  run([
    ...mates(),
    { say: 'brix', t: '(Der Kerkermeister fällt. An seinem Gürtel hängt ein Ring mit drei rostigen Schlüsseln. Hinter den Gittern hebt jemand den Kopf.)' },
    { say: 'fern', t: 'Da drin sind Leute. Nicht grau. Noch nicht.' },
    { say: 'fern', t: '…Moment. Die Stimme kenn ich.' },
  ], {}, () => { F().kfKey = 1; sfx('chest'); UI.banner?.('Schlüsselring', 'Öffne die Zellen', null); });
}
const FREE = {
  rena: [
    { say: 'fern', t: 'Tante Rena!' },
    { say: 'rena', t: 'Kind. Du bist ja… Du hast ja immer noch die Schleuder.' },
    { say: 'fern', t: 'Natürlich hab ich die noch. Du hast gesagt, ich soll sie nie weggeben.' },
    { say: 'rena', t: 'Ich hab mich gewehrt, als sie kamen. Mit meiner. Deshalb bin ich bei den Schwierigen gelandet.| Hat sich gelohnt. Einer hinkt bis heute.' },
    { say: 'brix', t: '(Fern lacht. Es ist das erste Mal seit dem leeren Dorf. Dann weint sie, und Rena hält sie fest, und keiner sagt etwas dazu.)' },
  ],
  grete: [
    { say: 'grete', t: 'Volt? Der Junge vom Orgelbauer?' },
    { say: 'volt', t: 'Grete! Was machst du denn hier? Du schmiedest doch nur Hufeisen und Wut.' },
    { say: 'grete', t: 'Ich hab die Pfeife nicht hergegeben. Die Kutten wollten sie für ihr Fest. Ich hab gesagt, die klingt nur für Leute mit Namen.' },
    { say: 'grete', t: 'Am nächsten Morgen standen sie mit zwölf Mann vor der Schmiede. Schmeichelhaft, eigentlich.' },
    { say: 'volt', t: 'Vater hätte dich gemocht.| Er hat dich gemocht. Er hat immer gesagt, du schuldest ihm noch drei Nägel.' },
  ],
  berta: [
    { say: 'berta', t: 'Mira. Das Mädchen mit dem Knoten.' },
    { say: 'mira', t: 'Berta? Die haben dich geholt? Wegen der Akten?' },
    { say: 'berta', t: 'Weil ich eine versteckt hab. Seine. Der Herr wollte sie unbedingt. Er hat sie nicht gekriegt.' },
    { say: 'berta', t: 'Du weißt es schon, oder? Wer er jetzt ist. Ich seh es dir an.' },
    { say: 'mira', t: 'Ich weiß es. Und heute hol ich ihn.' },
  ],
};
function freeCell(C) {
  const f = F(), sid = 'kf_' + C.who; if (f.kfFree?.[C.who]) return; let n = npc(sid); if (!n) { people(geo()); n = npc(sid); }
  if (run([
    ...mates(),
    { do: () => { setB(0, C.door[0], C.door[1], 0); sfx('place'); } }, { wait: 0.4 },
    { walk: sid, to: half(C.door), near: 0.4 },
    { do: () => { const m = npc(sid); if (m) m.look = LOOK[C.who][1]; } },
    ...FREE[C.who],
  ], n ? { [sid]: n } : {}, () => { (F().kfFree ||= {})[C.who] = 1; if (Object.keys(F().kfFree).length >= 3) allFree(); })) 0;
}
function allFree() {
  const A = {}; for (const w of ['rena', 'grete', 'berta']) { const n = npc('kf_' + w); if (n) A['kf_' + w] = n; }
  run([
    ...mates(),
    { say: 'rena', t: 'Hört zu. Unter dem Schädelhof führt eine Treppe hinab. In die Knochen. Da unten stehen drei Pumpen.' },
    { say: 'rena', t: 'Die Schwierigen mussten die Räder drehen. Tag und Nacht. Die Pumpen ziehen die Farbe aus den Grauen und drücken sie hoch, in den Kreis.' },
    { say: 'rena', t: 'Den hier hab ich dem Wärter geklaut, als er schlief. Für den Fall, dass mal jemand kommt, der nicht grau ist.' },
    { do: () => { keyItem(); give('kf_vkey', 1); F().kfVKey = 1; } },
    { say: 'berta', t: 'Bei uns im Waisenhaus hatten wir eine Pumpe im Hof. Ein Rad, zwei Wege, hat der Hausmeister immer gesagt. Die Farbe fließt dahin, wohin man sie lässt.' },
    { say: 'berta', t: 'Lasst sie nicht zum Schädel.' },
    { say: 'grete', t: 'Und das Gitter vor dem Schädelhof: Die Winde kenn ich. Die hab ich selbst geschmiedet. Vor zehn Jahren, für einen netten Herrn.' },
    { say: 'volt', t: 'Natürlich hast du das.' },
    { do: () => openTop('door225') }, { shake: 0.3 },
    { say: 'brix', t: '(Irgendwo rasselt eine Kette. Das Gitter zum Schädelhof hebt sich. Dahinter: Knochen, die aus dem Boden ragen, und eine Treppe, die nach unten führt.)' },
  ], A, done('kf1'));
}
function down() {
  run([
    ...mates(), { mood: 'nacht' },
    { say: 'brix', t: '(Die Treppe ist kein Stein. Sie ist ein Rückgrat. Jeder Wirbel so groß wie ein Fass. Unten riecht es nach kaltem Rauch und nach etwas Süßem, das nicht hierher gehört.)' },
    { say: 'volt', t: 'Wir laufen in einem Gott herum. Innen. Ich will das nur einmal laut gesagt haben.' },
    { say: 'mira', t: 'Hört ihr das? Da pumpt was. Wie ein Herz. Nur falsch herum.' },
    { say: 'brix', t: '(Durch die Rinnen im Boden fließt Farbe. Rot, Grün, ein Gelb wie Butter. Sie fließt bergauf. Zum Schädel.)' },
    { say: 'fern', t: 'Drei Pumpen, hat Rena gesagt. Links, rechts und eine weiter hinten.' },
    { say: 'fremder', t: '[s][w]…tiefer…[/w][/s]' },
    { say: 'brix', t: '(Keiner der anderen hat es gehört. Nur Brix.)' },
  ], {}, done('kf2'));
}
const PUMP = {
  A: [{ say: 'brix', t: '(Das Rad dreht sich schwer. Dann kippt die Weiche. Die Farbe fließt nicht mehr zum Schädel. Sie läuft in den grauen Kristall, und der Kristall wird warm.)' }, { say: 'fern', t: 'Die Pumpe hustet. Und hört auf. Gut so.' }],
  B: [{ say: 'brix', t: '(Zwei Weichen, zwei Räder. Das Rot fließt jetzt in die andere Richtung, und der Kristall beginnt zu glimmen. Ganz schwach. Wie ein Herz, das sich erinnert.)' }, { say: 'volt', t: 'Wie bei Vaters Orgel. Wenn du die falsche Lade aufmachst, pfeift es. Wenn du die richtige aufmachst, singt es.' }],
  C: [{ say: 'brix', t: '(Jedes Rad bewegt zwei Weichen. Aber am Ende stimmt es. Die gestohlene Farbe fließt zurück in den Kristall, Tropfen für Tropfen.)' }, { say: 'mira', t: 'Ein Rad, zwei Wege. Berta hatte recht. Berta hat immer recht. Das war im Waisenhaus schon so, sagt sie.' }],
};
function pumpScene(bk) {
  const [sx, sy] = geo().stair, B = BAYS[bk], kx = B.g.findIndex(r => r.includes('K')), K = [sx + B.o[0] + B.g[kx].indexOf('K') + 0.5, sy + B.o[1] + kx + 0.5];
  G.fx.push(new Bits(K[0], K[1] - 0.5, ['#ff7a5a', '#7ad86a', '#ffe07a', '#6fb8ff'], 24, { v: 1.4, up: 1.6 })); sfx('heal');
  run([...mates(), ...PUMP[bk], ...(solved() < 3 ? [{ say: 'brix', t: '(Noch ' + (3 - solved()) + (3 - solved() === 1 ? ' Pumpe.' : ' Pumpen.') + ')' }] : [])], {});
}
function pumpsDone() {
  const f = F(); if (f.kfPD) return;
  if (run([
    ...mates(),
    { say: 'brix', t: '(Es ist still im Götterskelett. Kein Pumpen mehr. Nur das Knacken von alten Knochen, die sich nach langer Zeit ausstrecken.)' },
    { say: 'mira', t: 'Die Rinnen den Rücken hinauf sind leer. Was noch fehlt, ist im Schädel.' },
    { say: 'fern', t: 'Dann gehen wir in den Schädel. Ich wollte schon immer mal einem Gott ins Hirn gucken.' },
  ], {}, () => { f.kfPD = 1; questEvent('scene', 'kf3'); })) 0;
}
function throneSeen() {
  const f = F(), [sx, sy] = geo().stair;
  if (run([
    ...mates(), { cam: [sx + 0.5, sy - 33], t: 1.2 },
    { say: 'brix', t: '(Im Schädel ist es warm. Alles, was sie gestohlen haben, steht in Gläsern an den Wänden. Kinderlachen in Gelb. Ein Sonntag in Grün. Ein erster Kuss in einem Rosa, das zu hell ist, um wahr zu sein.)' },
    { say: 'mira', t: 'Das gehört alles Leuten.' },
    { say: 'brix', t: '(Auf dem Thron liegt eine Schürze. Eine alte Malerschürze voller Flecken. Auf der Tasche, gestickt: „Cydan. Für die Nachbarn.“)' },
    { say: 'fern', t: 'Er war mal… normal?' },
    { say: 'volt', t: 'Niemand ist normal. Aber manche waren mal nett.' },
    { say: 'brix', t: '(Neben dem Thron sitzt das Hauptventil. Ein Rad, so groß wie ein Wagenrad. Daran hängt alles.)' },
    { cam: null, t: 0.6 },
  ], {}, () => { f.kfSaw = 1; })) 0;
}
const PAGES = [
  [{ say: 'tagebuch', t: 'Erste Seite, ordentliche Schrift: „Habe dem Bäcker das Dach geflickt. Er hat geweint. Ich glaube, ich bin ein guter Nachbar.“' }],
  [{ say: 'tagebuch', t: 'Weiter hinten: „Die Stimme sagt, der Rand ist noch hell. Ich weiß nicht, welchen Rand sie meint. Ich weiß nicht, seit wann ich sie höre.“' }, { say: 'tagebuch', t: 'Darunter, in einer anderen Schrift, ganz ruhig: „Du weißt es.“' }],
  [{ say: 'tagebuch', t: 'Die letzte Seite. Zwei Handschriften. Die eine zittert: „Ich will nur, dass alle gleich sind. Dass keiner mehr traurig ist.“' }, { say: 'tagebuch', t: 'Die andere: „Dann mal sie grau.“' }, { say: 'brix', t: '(Brix klappt das Buch zu. Er will nicht wissen, wessen Schrift die zweite ist. Er weiß es trotzdem nicht.)' }],
];
let page = 0;
function book() { runScene(PAGES[page], {}); page = (page + 1) % PAGES.length; }
function mainValve() {
  const f = F(), q = QUESTS[G.qi];
  if (solved() < 3) { UI.toast?.('Das Hauptventil sitzt fest. Solange die Pumpen laufen, drückt zu viel Farbe dagegen.'); return; }
  if (f.kfMain || q?.id !== 'kf4') { UI.toast?.('Das Hauptventil steht offen. Die Farbe fließt zurück in den Boden.'); return; }
  const [sx, sy] = geo().stair;
  run([
    ...mates(),
    { say: 'brix', t: '(Brix stemmt sich gegen das Rad. Volt hilft. Dann Fern. Dann Mira. Es knirscht wie ein alter Baum.)' },
    { do: () => { sfx('boss'); G.fx.push(new Bits(sx + 0.5, sy - 32, ['#ff7a5a', '#7ad86a', '#ffe07a', '#6fb8ff', '#f08ad0'], 40, { v: 2, up: 2.4 })); } }, { shake: 0.8 },
    { say: 'brix', t: '(Die Gläser an den Wänden klirren. Die Farbe in den Rinnen hält an, zittert und läuft zurück. Hinaus. In den Boden. Dorthin, wo sie herkam.)' },
    { say: 'fern', t: 'Oben. Der Kreis. Der wird jetzt schwächer, oder?' },
    { shake: 0.4 }, { wait: 0.8 },
    { say: 'kiro', t: '[s]Farbfleck![/s] Ich weiß, dass du da unten bist. Komm rauf. Ich warte.' },
    { say: 'mira', t: '(leise) Taro.' },
    { do: () => openTop('door315', 'gate') },
    { say: 'brix', t: '(Irgendwo über ihnen hebt sich ein Gitter. Jemand will, dass sie kommen.)' },
  ], {}, () => { f.kfMain = 1; f.kfPumps = 1; questEvent('scene', 'kf4'); });
}

// ------------------------------------------------------------------ Questpfeil
export function festTarget(q) {
  const f = F(); if (!f.kfC || (!QS.includes(q.id) && !LATER.includes(q.id))) return null; const g = geo(); if (!g) return null; const [sx, sy] = g.stair;
  if (G.L === 1) {
    if (q.id === 'kf3') { let best = null, bd = 1e9; for (const [bk, B] of Object.entries(BAYS)) { if (f.kfP?.[bk]) continue; const at = [sx + B.o[0] + B.p[0] + 0.5, sy + B.o[1] + B.p[1] + 0.5], d = dist(at[0], at[1], G.player.x, G.player.y); if (d < bd) { bd = d; best = { x: at[0], y: at[1], label: 'Pumpe ' + B.n }; } } if (best) return best; }
    if (q.id === 'kf4') return { x: sx + SK.valve[0] + 0.5, y: sy + SK.valve[1] + 0.5, label: f.kfSaw ? 'Hauptventil' : 'Der Schädel' };
    return { x: sx + 0.5, y: sy + 2.5, label: 'Wirbeltreppe' };
  }
  if (G.L !== 0) return null;
  if (q.id === 'u5') return { x: g.breachOut[0], y: g.breachOut[1], label: 'Kultfestung' };
  if (q.id === 'u6') { const m = alive('kfG')[0]; if (m && inRing(g, G.player.x, G.player.y)) return { x: m.x, y: m.y, label: 'Wache' }; return { x: g.breach[0], y: g.breach[1], label: 'Bresche' }; }
  if (q.id === 'kf1') { if (!f.kfKey) return jailer ? { x: jailer.x, y: jailer.y, label: 'Kerkermeister' } : { x: g.zellen[0], y: g.zellen[1], label: 'Zellenhof' };
    const C = g.cells.find(c => !f.kfFree?.[c.who]); if (C) return { x: C.door[0] + 0.5, y: C.door[1] + 0.5, label: SPK[C.who]?.n || 'Zelle' }; }
  if (q.id === 'kf2' || q.id === 'kf3' || q.id === 'kf4') return { x: sx + 0.5, y: sy + 0.5, label: 'Wirbeltreppe' };
  return null;
}
