// ---------- Sternen-Dimension 2.0 (Ebene 100) ----------
// Konzeptblatt Dimensionen (17.12.2026): Variante C „Mischung“ – Grundlook der Sternen-Dimension aus BlockCraft (Sternen-Schwarz,
// glimmende Kanten, Drahtwürfel im All) mit Sternteichen, Lichtfällen und Sternbildern aus Variante B.
// Gelände je Welt aus dem Seed: schwebende Inseln (eine je Zelle von 28 Feldern) über dem leeren All, verbunden durch
// durchsichtige Regenbogenbrücken. Jede Insel hat eine Gegend und oft einen Ort:
//   Gegenden: Amethysthain · Kristallgarten · Sternblütenwiese · Mondstaubfeld · Nebelmoor (Sternteiche)
//   Orte:     Sternwarte und Einsiedlerhütte (mit Dach, begehbar, Truhe) · Sternentempel (Ruine, Sternbildsteine, Truhe)
//             großer Sternteich mit Brunnen · Meteorkrater · Geodenfeld · Fuchsschrein · Schatzinsel
// Bilder: ChatGPT-Bögen st_baeume2 / st_flora4 / st_flora3 / st_objekte2 / st_wesen2 / st_items2, Böden in wr_texturen.png (data.js WRTEX).
// Eigene Drops (st_*), Truhen-Beute (st_small, st_obs, st_temple) und Rezepte: registerStern() (aus ui.js registerCustom).
import { hash, fbm } from './util.js';
import { DECO, DB, OBJ, K } from './data.js';
import { setIcon, sheetCell, mk } from './art.js';
import { realmField } from './realms.js';
import { W, ID, lootIdx } from './world.js';

export const ST = 100;
const CELL = 28;
const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];
const seedOf = () => W.seed + ST * 1000;

// ---------------------------------------------------------------- Inseln (rein aus Seed + Zelle)
const BIOMES = ['hain', 'kristall', 'bluete', 'mond', 'moor'];
const NODES = new Map();
function node(s, gx, gy) {
  const k = s + ':' + gx + ':' + gy; let n = NODES.get(k); if (n !== undefined) return n;
  n = null;
  if (gx === 0 && gy === 0) n = { x: 0, y: 0, r: 12, bi: 'hain' };
  else if (hash(gx, gy, s + 801) < 0.84) n = { x: gx * CELL + 6 + Math.floor(hash(gx, gy, s + 802) * (CELL - 12)), y: gy * CELL + 6 + Math.floor(hash(gx, gy, s + 803) * (CELL - 12)), r: 6 + hash(gx, gy, s + 804) * 6.5, bi: BIOMES[(hash(gx, gy, s + 805) * 5) | 0] };
  // keine Insel an der Arena (Mondthron): sonst führte ihr einziger Weg durch die verschlossene Arena
  if (n && (gx || gy) && arenasNear(s, n.x, n.y).some(([qx, qy]) => Math.hypot(qx - n.x, qy - n.y) < Math.max(n.r, 9.5) + AR + 3)) n = null;
  if (n) { n.gx = gx; n.gy = gy; poiOf(s, n); }
  if (NODES.size > 30000) NODES.clear(); NODES.set(k, n); return n;
}
// Ort je Insel: nur mit genug Abstand zu den Orten des Reichs (Kernstätten, Arena, Inseln mit Zweck) und ihren Pfaden
function poiOf(s, n) {
  if (n.gx === 0 && n.gy === 0) { n.poi = 'ankunft'; return; }
  const rf = realmField(ST, n.x - 48, n.y - 48, 96); let p = null;
  const big = n.r >= 8.5, h = hash(n.gx, n.gy, s + 806);
  if (big) p = pick(['sternwarte', 'huette', 'tempel', 'teich', 'fuchs', 'krater', 'geoden', 'sternwarte', 'huette', 'tempel', null], h);
  else p = pick(['schatz', 'schatz', 'krater', 'geoden', 'fuchs', null, null], h);
  // nur Abstand zu den Stätten selbst (Pfade dürfen über die Insel laufen – man geht um das Haus herum)
  if (p) { const r = POI[p].rad + 1; if (![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]].every(([a, b]) => rf.bump(n.x + a, n.y + b) < 0.01)) p = null; }
  n.poi = p;
  if (p) { n.r = Math.max(n.r, POI[p].rad + 3.5); if (POI[p].bi) n.bi = POI[p].bi; }
}
// Ein Feld gehört zur Insel, deren verbeulter Kreis es enthält (Orte haben einen festen Kern, damit Bauten nie über dem All hängen)
function islandAt(s, x, y) {
  const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
  const w = fbm(x / 7, y / 7, s + 810, 3) * 0.36 + fbm(x / 2.5, y / 2.5, s + 811, 1) * 0.07;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const n = node(s, gx + dx, gy + dy); if (!n) continue; const d = Math.hypot(x - n.x, y - n.y); if (d > n.r + 5) continue;
    const core = n.poi ? Math.max(0, 1 - d / (POI[n.poi].rad + 2.5)) : 0;
    if (d / n.r + w - core * 0.8 < 1) return n;
  }
  return null;
}
// Brücken: jede Insel hängt an ihrer Elterninsel (Nachbar näher an der Ankunft) → alles ist zu Fuß erreichbar; dazu manche Querverbindung
// Arenen des Reichs in der Nähe (Mitte); AR = Ring samt Rand. Brücken führen nie hindurch, Inseln liegen nie daneben.
const ARC = new Map(), AR = 13;
function arenasNear(s, x, y) {
  const qx = Math.floor(x / 64), qy = Math.floor(y / 64), k = s + ':' + qx + ':' + qy; let a = ARC.get(k);
  if (!a) { a = realmField(ST, qx * 64 - 64, qy * 64 - 64, 192).segs.filter(g => g[4] === 2).map(g => [g[0], g[1]]); if (ARC.size > 2000) ARC.clear(); ARC.set(k, a); }
  return a;
}
function pathHitsArena(s, n, m, flip, skip) {
  const A = arenasNear(s, (n.x + m.x) / 2, (n.y + m.y) / 2).filter(q => !skip || q[0] !== skip[0] || q[1] !== skip[1]); if (!A.length) return false;
  const cx = flip ? n.x : m.x, cy = flip ? m.y : n.y;
  for (const [ax, ay, bx, by] of [[n.x, n.y, cx, cy], [cx, cy, m.x, m.y]]) { const L = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
    for (let i = 0; i <= L; i++) { const px = ax + (bx - ax) * i / L, py = ay + (by - ay) * i / L; for (const [qx, qy] of A) if (Math.hypot(px - qx, py - qy) < AR) return true; } }
  return false;
}
// Richtung des L: aus dem Seed, aber die andere, wenn die erste durch eine Arena liefe (null = beide gehen nicht)
const flipOf = (s, n, m, skip) => { const f = hash(n.gx + m.gx * 7, n.gy + m.gy * 7, s + 809) < 0.5; return !pathHitsArena(s, n, m, f, skip) ? f : !pathHitsArena(s, n, m, !f, skip) ? !f : null; };
function linksOf(s, n) {
  if (n.links) return n.links; const L = [], d0 = Math.hypot(n.x, n.y);
  if (d0 > 1) { const cand = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const m = node(s, n.gx + dx, n.gy + dy); if (!m || Math.hypot(m.x, m.y) > d0 - 4) continue; cand.push([Math.hypot(m.x - n.x, m.y - n.y), m]); }
    cand.sort((a, b) => a[0] - b[0]); let got = false;
    for (const [, m] of cand) { const f = flipOf(s, n, m); if (f !== null) { L.push({ m, f }); got = true; break; } }
    if (!got) { const o = node(s, 0, 0), f = flipOf(s, n, o); L.push({ m: o, f: f ?? true }); } }
  for (const [m, hv] of [[node(s, n.gx + 1, n.gy), hash(n.gx, n.gy, s + 807) < 0.3], [node(s, n.gx, n.gy + 1), hash(n.gx, n.gy, s + 808) < 0.22]]) {
    if (!m || !hv || L.some(e => e.m === m)) continue; const f = flipOf(s, n, m); if (f !== null) L.push({ m, f }); }
  n.links = L; return L;
}
// Brücke als gerades L (zwei Felder breit): erst waagrecht, dann senkrecht – oder umgekehrt
const leg = (x, y, ax, ay, bx, by) => ay === by ? (y === ay || y === ay + 1) && x >= Math.min(ax, bx) && x <= Math.max(ax, bx) + 1 : (x === ax || x === ax + 1) && y >= Math.min(ay, by) && y <= Math.max(ay, by) + 1;
const onBridge = (x, y, n, m, flip) => { const cx = flip ? n.x : m.x, cy = flip ? m.y : n.y; return leg(x, y, n.x, n.y, cx, cy) || leg(x, y, cx, cy, m.x, m.y); };
// Pfade des Reichs (Ankunft → Stätten → Arena) über dem All: ebenfalls gerade L-Brücken
// Arena: die Brücke beginnt an ihrem Tor (realms.js arenaDoor: Richtung Ankunft, 10 Felder vom Thron)
const RBF = new Map();
function realmBridge(s, RF, x, y) {
  for (const g of RF.segs) { const a = Math.atan2(-g[1], -g[0]), ar = g[4] === 2, n = { x: Math.round(g[0] + (ar ? Math.cos(a) * 10 : 0)), y: Math.round(g[1] + (ar ? Math.sin(a) * 10 : 0)), gx: Math.round(g[0]), gy: Math.round(g[1]) }, m = { x: Math.round(g[2]), y: Math.round(g[3]), gx: Math.round(g[2]), gy: Math.round(g[3]) };
    if (x < Math.min(n.x, m.x) - 1 || x > Math.max(n.x, m.x) + 2 || y < Math.min(n.y, m.y) - 1 || y > Math.max(n.y, m.y) + 2) continue; // außerhalb des Rechtecks: gewiss nicht
    const k = s + ':' + n.x + ',' + n.y + ',' + m.x + ',' + m.y; let f = RBF.get(k); if (f === undefined) { f = flipOf(s, n, m, ar ? [g[0], g[1]] : null) ?? true; if (RBF.size > 5000) RBF.clear(); RBF.set(k, f); }
    if (onBridge(x, y, n, m, f)) return true; }
  return false;
}
function bridgeAt(s, x, y) {
  const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const n = node(s, gx + dx, gy + dy); if (!n) continue;
    for (const e of linksOf(s, n)) if (onBridge(x, y, n, e.m, e.f)) return true; }
  return false;
}

// ---------------------------------------------------------------- Orte (Zeichenpläne, Mitte = Mitte des Plans)
// # Sternstein-Wand · w Sternholz-Wand · . Boden innen · _ Sternplatten · D Tür · C Truhe · T Fernrohr · S Sternkarten · L Sternlaternen
// l Kristalllaterne · B Bank · b Bett · h Regal · O Obelisk · P Säule · n/N Sternbildstein (dunkel/leuchtend) · F Brunnen · f Fuchsstatue
// z schlafender Fuchs · A Altar · G Geode · c Kristalle · p Kristallnadeln · g Kristallkies · x Sternen-Schwarz · d Mondstaub
// M Meteorit · m Meteorsplitter · k Sternsplitter · ~ Sternteich · * Seerose · r Lichtschilf · W Nebelweide · Y Laternenbaum · v Blumen
const POI = {
  sternwarte: { rad: 6, roof: 'stone', loot: 'st_obs', map: [
    ' l       l ',
    '###########',
    '#L..S.T..L#',
    '#.........#',
    '#B...T...h#',
    '#C.......l#',
    '#####D#####',
    '    ___    ',
    ' v  ___  v ',
  ] },
  huette: { rad: 5, roof: 'wood', loot: 'st_small', map: [
    '  v     Y',
    'wwwwwwwww',
    'wb...S.Lw',
    'w.B.....w',
    'wC.....hw',
    'wwwwDwwww',
    '  l _  v ',
  ] },
  tempel: { rad: 6, loot: 'st_temple', map: [
    'P#_##_##_#P',
    '#.N.....N.#',
    '_.........#',
    '#..n.O.n.._',
    '#....C....#',
    '_.N.....N.#',
    'P#_#___#_#P',
    '  l     l  ',
  ] },
  teich: { rad: 6, bi: 'moor', map: [
    '   r   r   ',
    ' W~~~~~~~W ',
    'r~*~~~~~~~r',
    '~~~~_F_~*~~',
    'r~~*~~~~~~r',
    ' ~~~~~~*~~ ',
    '  r~~~~~r  ',
  ] },
  krater: { rad: 5, bi: 'mond', map: [
    '  ggggg  ',
    ' gkdddkg ',
    'gdxxxxxdg',
    'gkxxmxxkg',
    'gdxxMxxdg',
    'gkxxxxmkg',
    ' gdxxxdg ',
    '  ggkgg  ',
  ] },
  geoden: { rad: 4, bi: 'kristall', map: [
    '  c g c  ',
    ' cgGggpc ',
    'cgggcgggc',
    ' pgcgGgc ',
    '  cgggc  ',
  ] },
  fuchs: { rad: 4, loot: 'st_small', map: [
    ' v  L  v ',
    'v __f__ v',
    ' _______ ',
    'v_z_C___v',
    ' v ___ v ',
  ] },
  schatz: { rad: 3, loot: 'st_small', map: [
    '  l  ',
    ' Y_C ',
    '  _  ',
  ] },
  ankunft: { rad: 6, map: [] }, // Ankunft: Platz wird unten rund gelegt (die Kernstätten-Technik stellt dort Altar und Rückweg auf)
};
for (const p of Object.values(POI)) { p.h = p.map.length; p.w = Math.max(0, ...p.map.map(r => r.length)); }

// Liegt (x, y) im Rechteck des Ortes samt Rand m? (dort keine Teiche und kein Bewuchs, damit Türen und Truhen frei bleiben)
const nearPoi = (n, x, y, m) => { const P = n.poi && POI[n.poi]; if (!P) return false; const hw = n.poi === 'ankunft' ? 6 : P.w >> 1, hh = n.poi === 'ankunft' ? 6 : P.h >> 1; return Math.abs(x - n.x) <= hw + m && Math.abs(y - n.y) <= hh + m; };
// Feld eines Ortes: [Boden, Block, Zusatz] oder null (Natur)
function poiTile(s, n, x, y) {
  const P = POI[n.poi]; if (!P) return null;
  if (n.poi === 'ankunft') { const d = Math.hypot(x - n.x, y - n.y); if (d < 4.6) return [ID.stSlab, -1, 0]; if (d < 5.6) return [ID.stGravel, -1, 0];
    if (d < 6.6 && Math.abs(Math.abs(x - n.x) - Math.abs(y - n.y)) < 0.6) return [ID.stSlab, DECO.stLamp, 0]; return null; }
  const lx = x - n.x + (P.w >> 1), ly = y - n.y + (P.h >> 1);
  if (ly < 0 || ly >= P.h || lx < 0) return null; const ch = P.map[ly][lx]; if (!ch || ch === ' ') return null;
  const r = hash(x, y, s + 840), wall = P.roof === 'wood' ? ID.stPlank : P.roof ? ID.stStone : ID.stRuin, inF = ID.stSlab;
  switch (ch) {
    case '#': return P.roof || r > 0.16 ? [inF, wall, 0] : [inF, DECO.stBoulder, 0]; // Ruinen: hier und da ist die Mauer zu Geröll zerfallen
    case 'w': return [inF, wall, 0];
    case '.': case '_': return [inF, 0, 0];
    case 'D': return [inF, OBJ.DOOR, 1];
    case 'C': return [inF, OBJ.CHEST_G, lootIdx(P.loot || 'st_small')];
    case 'T': return [inF, DECO.stScope, 0]; case 'S': return [inF, DECO.stScrolls, 0]; case 'L': return [inF, DECO.stStarLamps, 0];
    case 'l': return [null, DECO.stLamp, 0]; case 'B': return [inF, DECO.stBench, 0]; case 'b': return [inF, OBJ.BED, 0]; case 'h': return [inF, OBJ.SHELF, 0];
    case 'O': return [inF, DECO.stObelisk, 0]; case 'P': return [inF, DECO.stPillar, 0];
    case 'n': return [inF, DECO.stNode, 0]; case 'N': return [inF, DECO.stNodeLit, 0];
    case 'F': return [inF, DECO.stFountain, 0]; case 'f': return [inF, DECO.stFoxStatue, 0]; case 'z': return [inF, DECO.stFoxSleep, 0]; case 'A': return [inF, DECO.stAltar, 0];
    case 'G': return [ID.stGravel, DECO.stGeode, 0]; case 'c': return [ID.stGravel, pick([DECO.stCrysV, DECO.stCrysC, DECO.stCrysP, DECO.stCrysV], r), 0];
    case 'p': return [ID.stGravel, DECO.stSpires, 0]; case 'g': return [ID.stGravel, r < 0.12 ? DECO.stSprouts : 0, 0];
    case 'x': return [ID.stGravel, r < 0.1 ? DECO.stShards : 0, 0]; case 'd': return [ID.stDust, 0, 0];
    case 'M': return [ID.stGravel, OBJ.METEOR, 0]; case 'm': return [ID.stGravel, DECO.stMeteorite, 0]; case 'k': return [ID.stDust, DECO.stShards, 0];
    case '~': return [ID.water, 0, 0]; case '*': return [ID.water, r < 0.5 ? DECO.stLilyW : DECO.stLilyP, 0]; case 'r': return [null, DECO.stReeds, 0];
    case 'W': return [null, DECO.stWillow, 0]; case 'Y': return [null, DECO.stTreeLamp, 0];
    case 'v': return [null, pick([DECO.stFlowerG, DECO.stLilies, DECO.stBlossom, DECO.stBells], r), 0];
  }
  return null;
}
// Dächer der begehbaren Orte (render.js zeichnet sie wie Stadtdächer: durchsichtig, sobald man drinnen steht)
const ROOFS = new Map();
export function starRoofsNear(x, y) {
  const s = seedOf(), gx = Math.floor(x / CELL), gy = Math.floor(y / CELL), out = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const n = node(s, gx + dx, gy + dy); if (!n || !n.poi || !POI[n.poi].roof) continue;
    const k = s + ':' + n.gx + ':' + n.gy; let r = ROOFS.get(k);
    if (!r) { const P = POI[n.poi], x0 = n.x - (P.w >> 1), y0 = n.y - (P.h >> 1); let rx0 = 1e9, ry0 = 1e9, rx1 = -1e9, ry1 = -1e9;
      P.map.forEach((row, j) => [...row].forEach((ch, i) => { if ('#w.DCTSLBbh'.includes(ch) && ch !== ' ') { rx0 = Math.min(rx0, i); rx1 = Math.max(rx1, i); ry0 = Math.min(ry0, j); ry1 = Math.max(ry1, j); } }));
      const w = rx1 - rx0 + 1, h = ry1 - ry0 + 1;
      r = { id: 'st' + k, x0: x0 + rx0, y0: y0 + ry0, w, h, mask: new Uint8Array(w * h).fill(1), st: 0, rt: P.roof === 'wood' ? ID.stRoof : ID.stPlank, wt: P.roof === 'wood' ? ID.stPlank : ID.stStone, flat: false, snow: false, chim: P.roof === 'wood', tall: P.roof === 'wood' ? 1 : 1.3 };
      if (ROOFS.size > 200) ROOFS.clear(); ROOFS.set(k, r); }
    out.push(r); }
  return out;
}

// Übersicht der Inseln um die Ankunft (Prüfung, Karten): Lage, Größe, Gegend, Ort
export function starNodes(rad = 3) { const s = seedOf(), out = []; for (let gy = -rad; gy <= rad; gy++) for (let gx = -rad; gx <= rad; gx++) { const n = node(s, gx, gy); if (n) out.push({ x: n.x, y: n.y, r: Math.round(n.r * 10) / 10, bi: n.bi, poi: n.poi }); } return out; }

// ---------------------------------------------------------------- Chunk
export function genStern(c, ctx) {
  const { s, ID: I, RF, CS } = ctx, x0 = c.cx * CS, y0 = c.cy * CS, M = 3, N = CS + M * 2;
  // Inselzugehörigkeit mit Rand vorab (für Ufer-, Kanten- und Teichprüfungen)
  const ISL = new Array(N * N), LAND = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const wx = x0 + x - M, wy = y0 + y - M, n = islandAt(s, wx, wy); ISL[y * N + x] = n; LAND[y * N + x] = n || RF.bump(wx, wy) + fbm(wx / 6, wy / 6, s + 812, 2) * 0.25 > 0.55 ? 1 : 0; }
  const land = (wx, wy) => { const x = wx - x0 + M, y = wy - y0 + M; return x >= 0 && y >= 0 && x < N && y < N ? LAND[y * N + x] : (islandAt(s, wx, wy) ? 1 : 0); };
  const isl = (wx, wy) => ISL[(wy - y0 + M) * N + wx - x0 + M];
  const edgeDist = (wx, wy, r) => { for (let d = 1; d <= r; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if ((Math.abs(dx) === d || Math.abs(dy) === d) && !land(wx + dx, wy + dy)) return d; return r + 1; };
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx;
    if (!land(x, y)) { c.f[i] = (realmBridge(s, RF, x, y) || bridgeAt(s, x, y)) ? I.stBridge : 0; continue; }
    const n = isl(x, y);
    // Ort?
    const pt = n && n.poi ? poiTile(s, n, x, y) : null;
    if (pt) { c.f[i] = pt[0] ?? floorOf(s, n, x, y); if (pt[1] > 0) { c.b[i] = pt[1]; c.a[i] = pt[2]; } else if (pt[1] < 0) c.a[i] = 0; c.h[i] = 0; continue; }
    let f = n ? floorOf(s, n, x, y) : (RF.near(x, y) ? I.stSlab : I.stGrass);
    // Sternteiche im Nebelmoor (und selten im Hain): nur mit zwei Feldern Land ringsum, damit nie Wasser über dem All hängt
    if (n && (n.bi === 'moor' || n.bi === 'hain') && !nearPoi(n, x, y, 3) && fbm(x / 5, y / 5, s + 830, 2) > (n.bi === 'moor' ? 0.2 : 0.36) && edgeDist(x, y, 2) > 2 && !RF.near(x, y)) f = I.water;
    c.f[i] = f;
  }
  decorate(c, ctx, land, isl, edgeDist);
}
function floorOf(s, n, x, y) {
  const sp = fbm(x / 6, y / 6, s + 820, 2), b2 = fbm(x / 11, y / 11, s + 821, 2);
  switch (n.bi) {
    case 'kristall': return sp > 0.3 ? ID.stDust : ID.stGravel;
    case 'bluete': return sp > 0.32 ? ID.stGrass : ID.stBloom;
    case 'mond': return sp > 0.3 ? ID.stGravel : ID.stDust;
    case 'moor': return sp > 0.45 ? ID.stSoil : ID.stMoss;
    default: return b2 > 0.3 ? ID.stBloom : sp > 0.28 ? ID.stMoss : ID.stGrass;
  }
}
// Bewuchs je Gegend: Bäume in einem lockeren 3er-Raster, Kleines in Flecken, Seltenes einzeln
function decorate(c, ctx, land, isl, edgeDist) {
  const { s, ID: I, RF, CS, ax, ay } = ctx, x0 = c.cx * CS, y0 = c.cy * CS, D = DECO;
  const SET = {
    hain: { tr: [D.stTreeAme, D.stTreeAme, D.stTreeAme, D.stTreeStar, D.stWillow], td: 0.55, fl: [D.stCrysV, D.stFlowerV, D.stGrass, D.stBush, D.stSapV, D.stLilies, D.stMossF, D.stBells, D.stGrass], fd: 0.32, ra: [D.stBoulder, D.stFloatRock, D.stMush, D.stCrysV] },
    kristall: { tr: [D.stTreeCyan, D.stTreeCyan, D.stTreeDead], td: 0.36, fl: [D.stCrysC, D.stSpires, D.stCrysStone, D.stSprouts, D.stSapC, D.stObsidian, D.stCrysP, D.stSprouts], fd: 0.3, ra: [D.stGeode, D.stLamp, D.stCrysC] },
    bluete: { tr: [D.stTreeStar, D.stTreeStar, D.stTreeLamp], td: 0.32, fl: [D.stFlowerG, D.stGoldBush, D.stLilies, D.stBlossom, D.stBells, D.stBellsT, D.stGoldSprouts, D.stVine, D.stFlowerV], fd: 0.42, ra: [D.stStarLamps, D.stBench, D.stFoxSleep] },
    mond: { tr: [D.stTreeDead], td: 0.08, fl: [D.stBoulder, D.stMeteorite, D.stShards, D.stObsidian, D.stRockP, D.stSprouts, D.stShards], fd: 0.16, ra: [D.stFloatRock, D.stPillar, D.stPedestal] },
    moor: { tr: [D.stWillow, D.stWillow, D.stTreeLamp], td: 0.4, fl: [D.stMush, D.stFern, D.stMossF, D.stBells, D.stBush, D.stFern, D.stMush], fd: 0.32, ra: [D.stFountain, D.stLamp, D.stFoxSleep] },
  };
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx, f = c.f[i];
    if (!f || c.b[i] || f === I.stBridge || Math.hypot(x - ax, y - ay) < 7 || RF.near(x, y) || RF.link(x, y)) continue;
    const n = isl(x, y); if (!n) continue;
    if (n.poi && n.poi !== 'ankunft') { const P = POI[n.poi]; if (Math.abs(x - n.x) <= (P.w >> 1) + 1 && Math.abs(y - n.y) <= (P.h >> 1) + 1) continue; } // Platz um Orte frei lassen
    const r = hash(x, y, s + 850), r2 = hash(x, y, s + 851), patch = fbm(x / 6, y / 6, s + 852, 2), S = SET[n.bi] || SET.hain;
    if (f === I.water) { if (r < 0.1) c.b[i] = pick([D.stLilyW, D.stLilyP, D.stPad, D.stPad], r2); continue; } // Seerosen
    const ed = edgeDist(x, y, 2); if (ed < 2) continue; // Inselrand bleibt frei (die Kante leuchtet, nichts hängt über dem All)
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx - x0, Y = y + dy - y0; return X >= 0 && Y >= 0 && X < CS && Y < CS && c.f[Y * CS + X] === I.water; });
    if (wet) { if (r < 0.35) c.b[i] = pick([D.stReeds, D.stReeds, D.stBells, D.stFern], r2); continue; }
    const tc = ((x % 3) + 3) % 3 === ((hash(Math.floor(x / 3), Math.floor(y / 3), s + 853) * 3) | 0) && ((y % 3) + 3) % 3 === ((hash(Math.floor(x / 3), Math.floor(y / 3), s + 854) * 3) | 0);
    if (tc && ed > 2 && r < S.td) c.b[i] = pick(S.tr, r2);
    else if (r < S.fd && patch > -0.35) c.b[i] = pick(S.fl, (r2 + Math.max(0, patch)) % 1);
    else if (r > 0.986) c.b[i] = pick(S.ra, r2); // Seltenes: Laternen, Geoden, schwebende Felsen, schlafende Füchse …
  }
}

// ---------------------------------------------------------------- Drops, Beute, Rezepte, Symbole
// [Schlüssel, Name, Feld im Bogen st_items2, Art, Beschreibung, (Essen: Hunger, Leben)]
const ITEMS = [
  ['st_amethyst', 'Amethystsplitter', 0, 'material', 'Wächst in den Hainen der Sterneninseln. Leuchtet schwach, wenn man ihn anhaucht.'],
  ['st_cyan', 'Türkissplitter', 1, 'material', 'Kühl wie Wasser, das es hier nicht gibt.'],
  ['st_rose', 'Rosenkristall', 2, 'material', 'Selten. Wer ihn findet, findet meist noch einen.'],
  ['st_petal', 'Glimmerblatt', 3, 'material', 'Ein Blütenblatt der Sternblumen. Es glüht noch Tage nach dem Pflücken.'],
  ['st_dust', 'Mondstaub', 4, 'material', 'Feiner Staub aus den Kratern. Fühlt sich kälter an, als er aussieht.'],
  ['st_meteor', 'Meteoreisen', 5, 'material', 'Ein Klumpen aus einem gefallenen Stern. Die Risse leuchten violett.'],
  ['st_nebula', 'Nebeltropfen', 6, 'material', 'Tropft von den Nebelweiden. Riecht nach Regen, obwohl es hier nie regnet.'],
  ['st_lantern', 'Laternenfrucht', 7, 'nahrung', 'Warm und süß. Leuchtet von innen.', 6, 4],
  ['st_starwood', 'Sternholz-Ast', 8, 'material', 'Leichtes, dunkles Holz mit Funken darin.'],
  ['st_mushroom', 'Mondpilz', 9, 'nahrung', 'Schmeckt nach Minze und Nacht.', 3, 2],
  ['st_foxlight', 'Fuchslicht', 10, 'material', 'Ein Büschel leuchtendes Fell. Die Sternfüchse verlieren es, wenn sie träumen.'],
  ['st_jelly', 'Quallenlicht', 11, 'material', 'Wackelt. Leuchtet. Klebt ein bisschen.'],
  ['st_starmap', 'Sternkarte', 12, 'material', 'Eine alte Karte der Sternbilder. Manche davon gibt es nicht mehr.'],
  ['st_comet', 'Kometenfeder', 13, 'material', 'Fällt manchmal von einem Kometenvogel. Sehr leicht, sehr hell.'],
  ['st_conststone', 'Sternbildstein', 14, 'material', 'Ein glatter Stein mit einem eingeritzten Sternbild.'],
  ['st_core', 'Sternenkern', 15, 'material', 'Das Herz eines Sterns, klein genug für eine Hand.'],
];
let regDone = false;
export function registerStern() {
  if (regDone) return;
  for (const [k, n, , typ, d, hu, hp] of ITEMS) {
    const st = k === 'st_core' ? 9 : /rose|starmap|comet|conststone|foxlight/.test(k) ? 6 : 3;
    if (!DB.I.has(k)) DB.I.set(k, { k, typ: 'item', n, kat: typ === 'nahrung' ? 'Nahrung' : 'Materialien', st, sx: 64, d });
    if (typ === 'nahrung') DB.food[k] = { n, hp, f: hu * 2 };
  }
  // Truhen-Beute (neue Schlüssel hängen hinten an → bestehende Truhen behalten ihre Tabelle)
  Object.assign(DB.loot, {
    st_small: [['starshard', 1, 3, 0.9], ['st_lantern', 1, 3, 0.6], ['st_petal', 2, 4, 0.6], ['st_dust', 1, 3, 0.5], ['st_amethyst', 1, 3, 0.5], ['pot_heal', 1, 1, 0.45], [158, 1, 3, 0.35], ['st_foxlight', 1, 1, 0.25], ['nebulit', 1, 1, 0.25], ['sc_dye', 1, 1, 0.2]],
    st_obs: [['starshard', 2, 4, 1], ['st_starmap', 1, 1, 0.7], ['nebulit', 1, 2, 0.6], [6756, 1, 1, 0.4], ['pot_light', 1, 2, 0.5], [574, 1, 2, 0.4], ['st_comet', 1, 1, 0.35], ['st_core', 1, 1, 0.15], ['ar_star_helm', 1, 1, 0.12], ['cl_cape_star', 1, 1, 0.05]],
    st_temple: [['nebulit', 1, 3, 0.8], ['st_conststone', 1, 2, 0.7], [7460, 1, 3, 0.5], [4796, 2, 4, 0.5], ['st_meteor', 1, 2, 0.5], ['raw_aether', 1, 1, 0.3], ['st_core', 1, 1, 0.2], ['ar_star_boots', 1, 1, 0.12], ['ar_star_gloves', 1, 1, 0.12], ['cl_starwalkers', 1, 1, 0.05], ['aether_ingot', 1, 1, 0.05]],
  });
  // Rezepte: was man mit den Sternen-Drops anfangen kann
  const add = (o, n, st, ...ing) => DB.recipes.push({ o: K(o), n, st, ing: ing.map(([alts, m]) => ({ alts: (Array.isArray(alts) ? alts : [alts]).map(K), n: m })), id: DB.recipes.length, custom: 1 });
  add('pot_light', 1, 'cauldron', ['st_nebula', 1], ['st_mushroom', 1]);
  add('pot_heal', 2, 'cauldron', ['st_lantern', 2], ['st_petal', 1]);
  add('pot_energy', 2, 'cauldron', ['st_petal', 3], ['st_dust', 1]);
  add(4618, 4, 'hand', ['st_starwood', 2]);                                // Sternholz-Bretter
  add(926, 1, 'table', ['st_cyan', 3], ['st_starwood', 1]);                // Kristallleuchter
  add(7460, 4, 'table', [7454, 4], ['st_dust', 1]);                         // Glühender Sternstein
  add(574, 1, 'table', ['st_amethyst', 1], ['st_cyan', 1], ['st_rose', 1]); // Regenbogenkristall
  add('nebulit', 1, 'table', ['st_meteor', 3], ['st_dust', 2]);
  add('ar_star_helm', 1, 'table', ['st_core', 1], ['nebulit', 3], ['starshard', 4]);
  add('ar_star_boots', 1, 'table', ['st_comet', 2], ['nebulit', 2], ['starshard', 3]);
  add('cl_cape_star', 1, 'loom', ['st_foxlight', 4], ['st_jelly', 2], ['st_core', 1]);
  add(11024, 4, 'table', ['st_rose', 1], ['st_cyan', 1], ['st_amethyst', 1]); // Regenbogenbrücke zum Selberbauen
  iconsStern();
  regDone = true;
}
function iconsStern() {
  if (!sheetCell('st_items2', 0)) return;
  for (const [k, , i] of ITEMS) { const s = sheetCell('st_items2', i), c = mk(32, 32); c.getContext('2d').drawImage(s.im, s.sx, s.sy, 32, 32, 0, 0, 32, 32); setIcon(k, c); }
}
