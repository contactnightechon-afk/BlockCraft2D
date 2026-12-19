// Welt: Ebenen (0 = Oberwelt, 1… = Tiefen), Chunks 32×32 mit Boden, Block, Zusatz, Höhe.
// Oberwelt: Biome, Höhenstufen mit Klippen, Rampen, Wasserfällen, Flüsse, Strände, Zivilisationen, Ruinen, Schreine, Dungeon-Eingänge.
// Tiefen: Gestein je Tiefe, Höhlen, Erze, Höhlenbiome, Dungeons mit Beute und Bossen.
import { hash, fbm, vnoise, mulberry, clamp } from './util.js';
import { DB, OBJ, DECO, DECOKIND, isSolid, block, K, objInfo } from './data.js';
import { surfStruct, depthStruct, SG, DG, CIVS } from './structures.js';
import { vegetate, decorateCave, decorateDim, clearScenes } from './landscape.js';
import { realmField, SK as SKBIT } from './realms.js';
import { genWasser } from './wasserreich.js';
import { genFeuer } from './feuerreich.js';
import { genSkizze } from './skizzenreich.js';
import { genStern } from './sternenmeer.js';
import { wonderAt, wonderGround, clearWonders } from './wonders.js';
import { citiesNear, clearCities, floorsNear, indoorAt } from './cities.js';
export { CIVS };

export const CS = 32;
// Obergeschosse von Gebäuden: eigene Ebenen FL0 + 1 … (gleiche Koordinaten wie die Oberwelt, außerhalb der Häuser leer)
export const FL0 = 50;
export const isFloorL = L => L > FL0 && L < FL0 + 8;
export const W = { seed: 1, chunks: new Map(), dirty: new Set(), ent: new Map(), visited: new Set() };
const ck = (L, cx, cy) => L + ':' + cx + ',' + cy;
const ID = {};
// Namen → IDs (aus den BlockCraft-Daten, damit nichts hart verdrahtet falsch ist)
function resolveIds() {
  const by = n => { for (const b of DB.B.values()) if (b.n === n && !b.shp) return b.id; return 0; };
  const fix = { grass: 1, dirt: 6, stone: 2, cobble: 3, sand: 10, log: 7, leaves: 8, planks: 9, water: 21, lava: 22, coal: 99, copper: 100, azure: 156, ruby: 157, star: 158,
    moosit: 527, sonnit: 528, nebulit: 529, aether: 530, granite: 148, lime: 149, slate: 150, night: 152, bedrock: 153, basaltF: 13, basalt: 14, magma: 17, ash: 19, obsidian: 23,
    gravel: 29, mossCobble: 30, bricks: 101, mossBricks: 147, snow: 159, psnow: 255, ice: 254, dsand: 400, sstone: 406, mud: 518, mossGrass: 140, jgrass: 670, jdirt: 671,
    forestFloor: 6252, g2: 476, g3: 477, g4: 478, g5: 479, glass: 102, wool: 104, table: 96, chest: 97, furnace: 98, torch: 171, lantern: 28, ladder: 230,
    birch: 6001, birchL: 6023, maple: 6000, mapleR: 6021, mapleO: 6022, mapleG: 6020, cherry: 6002, cherryL: 6024, cherryW: 6025, cherryD: 6026, acacia: 6004, acaciaL: 6028,
    baobab: 6005, baobabL: 6029, larch: 6017, larchL: 6030, larchG: 6031, fir: 250, firL: 249, firS: 248, jlog: 682, jleaf: 688, jleaf2: 689, jleaf3: 691, palm: 414, palmL: 415,
    mlog: 141, mleaf: 142, willowL: 10510, alderL: 10511, wisteriaL: 6027, wisteria: 6003,
    dandelion: 110, poppy: 111, cornflower: 112, tulipO: 113, tulipP: 114, bluebell: 117, sunflower: 118, tallGrass: 120, shortGrass: 119, fern: 121, bush: 122, berry: 124,
    mushroom: 135, lavender: 489, reeds: 132, lily: 133, driftwood: 138, shells: 666, shell: 662, snowdrop: 245, iceGrass: 242, tumble: 429, bamboo: 694,
    jfern: 701, jbush: 702, jtall: 703, glowShroom: 143, caveMoss: 154, glowMoss: 155, stalag: 160, stalagD: 162, glowCrystal: 164, glowShroom2: 166, crystal: 18,
    wheat: 510, carrot: 470, pumpkin: 513, redLeaf: 6310, hay: 0,
    // Wasserreich (data.js WRFLOOR)
    wrSand: 11000, wrWet: 11001, wrRubble: 11005, wrSoil: 11002, wrPstone: 11003, wrReef: 11004, wrReefB: 11006, wrRose: 11007, wrNacreT: 11008, wrNacreB: 11009,
    wrPool: 11010, wrTang: 11011, wrNacre: 11012, wrProck: 11013, wrWatt: 11014, wrShellbank: 11015,
    // Sternen-Dimension (data.js WRFLOOR ab 16)
    stGrass: 11016, stMoss: 11017, stDust: 11018, stGravel: 11019, stSoil: 11020, stBloom: 11021, stSlab: 11022, stBlack: 11023, stBridge: 11024, stStone: 6788 /* Sternenputz */, stRuin: 591 /* Kristallgestein */, stStoneGlow: 7460, stPlank: 4618, stRoof: 4357,
    // Feuerreich: eigene Böden (ChatGPT-Texturen) und Baustoffe aus BlockCraft
    frBasalt: 11025, frAsh: 11026, frMeadow: 11027, frSulfur: 11028, frObsid: 11029, frSinter: 11030, frCrust: 11031, frPlates: 8215, frBrick: 16, frRuin: 8214, frRoof: 7074, frSinterPl: 7076, frGravel: 8202,
    // Kritzelreich: eigene Böden (ChatGPT-Texturen, data.js WRFLOOR ab 32)
    skPaper: 11032, skMeadow: 11033, skLilac: 11034, skScrib: 11035, skFold: 11036, skCard: 11037, skSplashF: 11038, skDesk: 11039, };
  Object.assign(ID, fix);
  ID.deep = by('Tiefgestein') || 151; ID.cactus = [417, 418, 419, 420, 422, 424, 425]; ID.deadBush = by('Toter Busch') || by('Totbusch') || 429;
  ID.stair = 0; for (const b of DB.B.values()) if (b.shp === 'stair' && /Bruchstein/.test(b.n)) { ID.stair = b.id; break; }
  if (!ID.stair) for (const b of DB.B.values()) if (b.shp === 'stair') { ID.stair = b.id; break; }
  ID.redMush = by('Roter Pilz') || 135; ID.hayB = by('Heuballen') || 0; ID.bookshelf = by('Bücherregal') || 0; ID.copperB = 5; ID.goldish = 531;
}
export { ID };

// ---------------------------------------------------------------- Chunk-Speicher
function newChunk(L, cx, cy) { const n = CS * CS; return { L, cx, cy, f: new Uint16Array(n), b: new Uint16Array(n), a: new Uint16Array(n), h: new Uint8Array(n), mod: false, cache: null, ver: 0 }; }
export function chunk(L, cx, cy) {
  const k = ck(L, cx, cy); let c = W.chunks.get(k);
  if (!c) { c = newChunk(L, cx, cy); (L === 0 ? genSurface : isFloorL(L) ? () => 0 : genDepth)(c); if (L === 0) edgeDeco(c); stampStructures(c); if (L < 100) dryDeco(c); W.chunks.set(k, c); const sv = W.saved?.get(k); if (sv) applySaved(c, sv); modernizeTrees(c); }
  return c;
}
// Kein natürlicher Bewuchs an Höhenkanten (Oberwelt): Bäume, Büsche, Steine neben oder auf einer Klippenwand sahen aus, als steckten sie
// in der Wand. Entfernt wird nur gemalter Bewuchs (DECO), nie Treppen oder Bauwerke (die kommen erst danach). Höhen außerhalb des Chunks aus surf().
function edgeDeco(c) {
  const x0 = c.cx * CS, y0 = c.cy * CS;
  const hAt = (x, y) => { const lx = x - x0, ly = y - y0; return lx >= 0 && ly >= 0 && lx < CS && ly < CS ? c.h[ly * CS + lx] & 15 : surf(x, y).h; };
  for (let i = 0; i < c.b.length; i++) {
    const b = c.b[i], k = DECOKIND[b]; if (!k) continue;
    const x = x0 + (i % CS), y = y0 + ((i / CS) | 0), h0 = c.h[i] & 15;
    if (k === 'f') { if (hAt(x, y - 1) > h0) { c.b[i] = 0; c.a[i] = 0; } continue; } // flaches nur nicht auf der Wandfläche selbst
    let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && hAt(x + dx, y + dy) !== h0) { edge = true; break; }
    if (edge) { c.b[i] = 0; c.a[i] = 0; }
  }
}
// Nichts schwebt auf Wasser oder Lava: egal woher (Bewuchs, Szene, Bauwerk) – Pflanzen weg, Gegenstände/Bäume bekommen festen Grund
let WATEROK = null;
function dryDeco(c) {
  if (!WATEROK) WATEROK = new Set(['lotus', 'mossBoulder', 'boulder', 'coralF'].map(k => DECO[k]).filter(Boolean));
  for (let i = 0; i < c.b.length; i++) {
    const b = c.b[i], f = c.f[i]; if (!b || (f !== ID.water && f !== ID.lava) || WATEROK.has(b)) continue;
    const blk = !DECOKIND[b] && DB.B.has(b);
    if (DECOKIND[b] === 'f' || (blk && !isSolid(b))) { c.b[i] = 0; c.a[i] = 0; continue; }
    const x = c.cx * CS + (i % CS), y = c.cy * CS + ((i / CS) | 0), bi = c.L ? '' : surf(x, y).bi;
    c.f[i] = f === ID.lava ? ID.ash || ID.stone : bi === 'swamp' || bi === 'jungle' ? ID.mud : ID.dirt;
  }
}
// Alte Blockbäume (Stamm + Laub aus Bauwerken, Setzlingen oder alten Spielständen) → passender gemalter Baum
let LEAF2DECO = null;
export function decoTreeFor(leaf) {
  if (!LEAF2DECO) { LEAF2DECO = new Map(); for (const [lk, dk] of [['leaves', 'oak'], ['birchL', 'birchT'], ['cherryL', 'cherryT'], ['cherryW', 'cherryT'], ['cherryD', 'cherryT'], ['mapleR', 'mapleR'], ['mapleO', 'mapleO'], ['mapleG', 'mapleY'],
    ['acaciaL', 'acaciaT'], ['baobabL', 'baobabT'], ['larchL', 'larchT'], ['larchG', 'larchT'], ['firL', 'firT'], ['firS', 'firSnow'], ['jleaf', 'jungleT'], ['jleaf2', 'jungleT'], ['jleaf3', 'jungleT'],
    ['palmL', 'palmT'], ['mleaf', 'mysticT'], ['willowL', 'willow'], ['alderL', 'willow'], ['wisteriaL', 'wisteriaT']]) if (ID[lk] && DECO[dk]) LEAF2DECO.set(ID[lk], DECO[dk]); }
  return LEAF2DECO.get(leaf) || DECO.oak;
}
function modernizeTrees(c) {
  // nur alte Atlas-Stämme umwandeln, nie Objekte (deren Zusatzwert ist z. B. Stockwerk oder Beute)
  for (let i = 0; i < c.b.length; i++) if (c.b[i] && c.b[i] < 60000 && c.a[i] && DB.B.get(c.a[i])?.s === 'l') { c.b[i] = decoTreeFor(c.a[i]); c.a[i] = 0; }
}
const cell = (L, x, y) => { const cx = Math.floor(x / CS), cy = Math.floor(y / CS); return [chunk(L, cx, cy), (y - cy * CS) * CS + (x - cx * CS)]; };
export const getF = (L, x, y) => { const [c, i] = cell(L, x, y); return c.f[i]; };
export const getB = (L, x, y) => { const [c, i] = cell(L, x, y); return c.b[i]; };
export const getA = (L, x, y) => { const [c, i] = cell(L, x, y); return c.a[i]; };
// Höhenstufen gibt es in der Oberwelt und im Wasserreich (Riffterrassen)
export const hasH = L => L === 0 || L === 101 || L === 102 || L === 103; // Oberwelt, Wasserreich (Riffterrassen), Feuerreich (Säulenterrassen), Kritzelreich (Papierterrassen im Faltgebirge)
export const getH = (L, x, y) => { if (!hasH(L)) return 0; const [c, i] = cell(L, x, y); return c.h[i] & 15; };
// Bodenmarken (obere 4 Bit des Höhen-Bytes): 1 hohes Gras, 2 Blumenwiese – rein optisch, vom Bodenbäcker gemalt
export const getGF = (L, x, y) => { if (L !== 0) return 0; const [c, i] = cell(L, x, y); return c.h[i] >> 4; };
// ground = false: nur Block/Zusatz geändert → der gebackene Boden bleibt gültig (kein Ruckeln beim Bauen)
function touch(c, x, y, ground = true) { c.mod = true; W.dirty.add(ck(c.L, c.cx, c.cy)); if (!ground) return; c.ver++; const lx = x - c.cx * CS, ly = y - c.cy * CS; // Nachbar-Chunks neu backen (Übergänge)
  if (lx < 2 || ly < 2 || lx > CS - 3 || ly > CS - 3) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const n = W.chunks.get(ck(c.L, c.cx + dx, c.cy + dy)); if (n) n.ver++; } }
export function setF(L, x, y, v) { const [c, i] = cell(L, x, y); c.f[i] = v; touch(c, x, y); }
export function setB(L, x, y, v, a = 0) { const [c, i] = cell(L, x, y); c.b[i] = v; c.a[i] = a; touch(c, x, y, false); }
export function setA(L, x, y, v) { const [c, i] = cell(L, x, y); c.a[i] = v; touch(c, x, y, false); }
export function setH(L, x, y, v) { const [c, i] = cell(L, x, y); c.h[i] = v; touch(c, x, y); }

// Zusatz-Kodierung im Block-Layer: Baum = Stamm-ID + Zusatz Laub-ID; Truhe = Zusatz Beute-Tabelle (Index + 1)
// Nur echte Blöcke (< 60000): Objekte nutzen den Zusatz anders (z. B. Blickrichtung in Bit 5–6, „Osten“ = 32 = Blätter-ID) und sind nie Bäume
export const isTree = (L, x, y) => { const [c, i] = cell(L, x, y); return c.b[i] && c.b[i] < 60000 && c.a[i] && DB.B.get(c.a[i])?.s === 'l'; };

// ---------------------------------------------------------------- Höhen, Klippen, Begehbarkeit
export const isCliff = (L, x, y) => hasH(L) && getH(L, x, y - 1) > getH(L, x, y);
export const isRamp = (L, x, y) => { const b = getB(L, x, y); if (!b) return false; const d = DB.B.get(b); return !!d && (d.shp === 'stair' || /Leiter/.test(d.n)); };
export const isWater = (L, x, y) => getF(L, x, y) === ID.water;
export function walkable(L, x, y) {
  const f = getF(L, x, y);
  if (f === ID.water) { const b = getB(L, x, y); return !!(b && objInfo(b)?.step); } // Trittsteine im Wasser
  if (f === ID.lava) { const b = getB(L, x, y); return !!(b && objInfo(b)?.step); } // Basaltschollen auf Lava (Feuerreich)
  if (f === 0) return false;
  if (isCliff(L, x, y) && !isRamp(L, x, y)) return false;
  const b = getB(L, x, y); if (!b) return true;
  if (isRamp(L, x, y)) return true;
  if (b === OBJ.DOOR || b === OBJ.GATE) return !!(getA(L, x, y) & 1);
  return !isSolid(b);
}
/** Darf man von (ax,ay) nach (bx,by) (Nachbarzellen) gehen? */
export function canStep(L, ax, ay, bx, by) {
  if (!walkable(L, bx, by)) return false;
  if (!hasH(L)) return true;
  const ha = getH(L, ax, ay), hb = getH(L, bx, by); if (ha === hb) return true;
  if (Math.abs(ha - hb) !== 1) return false;
  if (ax !== bx) return L === 101 || L === 102 || L === 103; // Wasserreich: Terrassen haben seitlich keine sichtbare Wand → sanfter Übergang (Oberwelt bleibt wie sie ist)
  // Was man sieht, gilt: Rückseite eines Plateaus (höheres Feld liegt südlich) hat keine sichtbare Wand → sanfter Anstieg, begehbar
  const front = by < ay ? hb > ha : ha > hb;
  if (!front) return true;
  // sichtbare Klippenwand: nur über eine Rampe/Leiter, die untere Zelle muss die Rampe sein
  return by < ay ? isRamp(L, ax, ay) : isRamp(L, bx, by);
}

// ---------------------------------------------------------------- Oberwelt: Felder je Säule (reine Funktionen)
export const BIOMES = {
  meadow: { n: 'Sonnenwiese', floor: 1, mus: 'wiese', col: '#7fd06a' }, flowers: { n: 'Blütenfeld', floor: 477, mus: 'wiese', col: '#a8e07e' },
  forest: { n: 'Eichenwald', floor: 479, mus: 'wald', col: '#4f9e4f' }, birch: { n: 'Birkenhain', floor: 1, mus: 'wald', col: '#8cc86c' },
  autumn: { n: 'Herbstwald', floor: 478, mus: 'herbst', col: '#c8a24a' }, cherry: { n: 'Kirschhain', floor: 476, mus: 'bluete', col: '#f2a6c8' },
  taiga: { n: 'Lärchentaiga', floor: 479, mus: 'kalt', col: '#5d8a62' }, snow: { n: 'Schneeland', floor: 159, mus: 'schnee', col: '#e8f2ff' },
  desert: { n: 'Glutwüste', floor: 400, mus: 'wueste', col: '#efc37a' }, savanna: { n: 'Savanne', floor: 478, mus: 'savanne', col: '#c9b85a' },
  jungle: { n: 'Smaragddschungel', floor: 670, mus: 'dschungel', col: '#2f9a50' }, swamp: { n: 'Nebelsumpf', floor: 518, mus: 'sumpf', col: '#6b7a52' },
  mystic: { n: 'Mystischer Wald', floor: 140, mus: 'mystik', col: '#58a89a' }, basalt: { n: 'Basaltland', floor: 13, mus: 'basalt', col: '#4b4752' },
  beach: { n: 'Muschelstrand', floor: 10, mus: 'strand', col: '#f1dc9c' }, ocean: { n: 'Weites Meer', floor: 21, mus: 'meer', col: '#3d7fd0' },
  mountain: { n: 'Felsgebirge', floor: 2, mus: 'gebirge', col: '#8c8f9a' }, highland: { n: 'Felshochland', floor: 478, mus: 'gebirge', col: '#9aa27a' },
  ancient: { n: 'Urwald', floor: 6252, mus: 'wald', col: '#2c6a3c' }, shroom: { n: 'Pilzwald', floor: 140, mus: 'mystik', col: '#9a6ac0' }, wisteria: { n: 'Glyzinienhain', floor: 476, mus: 'bluete', col: '#b49aff' },
};
const S = () => W.seed;
// ---------------------------------------------------------------- Weltgenerator 2.0: Klima → Gelände → Biom
// Alles rein aus Seed + Position (Chunk-Ränder passen ohne Absprache). Felder:
//  Kontinent (Land/Meer, sehr groß) · Gebirgsketten (geriffeltes Rauschen entlang Linien, nur in Gebirgsregionen) · Hügel ·
//  Flusstäler (der Fluss liegt IN einem eingeschnittenen Tal; fällt das Tal eine Stufe, entsteht ein Wasserfall) · Seebecken ·
//  Temperatur (Großgradient, Höhe kühlt ab) · Feuchte (Großfeld + Nähe zu Fluss, See, Küste) · Seltenheitsfelder · Urwald-Feld.
// Das Biom folgt einer Klimatabelle (Whittaker-artig); kleine Klima-Zitter machen die Grenzen ausgefranst statt geradlinig.
const SMEMO = new Map();
export function clearSurf() { clearWonders(); clearCities(); CNODE.clear(); COMEMO.clear(); CBMEMO.clear(); SMEMO.clear(); }
export function surf(x, y) {
  const k = x * 4194304 + y; let o = SMEMO.get(k); if (o) return o;
  o = surf0(x, y); if (SMEMO.size > 300000) SMEMO.clear(); SMEMO.set(k, o); return o;
}
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Startpunkt auf festem Land: Das Startgebiet (um 0,0) wird künstlich zu Land. Lag die Welt dort im Meer, entstand eine runde Insel.
// Deshalb wird das Weltrauschen so verschoben, dass der Start mitten in einem großen Festland liegt (alles bleibt rein aus dem Seed).
const ORIG = new Map();
function rawCont(x, y, s) { const wx = x + fbm(x / 260, y / 260, s + 50, 2) * 80, wy = y + fbm(x / 260, y / 260, s + 51, 2) * 80; return fbm(wx / 1100, wy / 1100, s + 9, 3) * 1.25 + fbm(wx / 320, wy / 320, s + 10, 2) * 0.3 + 0.16; }
// Gesucht ist Tiefland: sicher Land, aber nicht so hoch, dass Hochland und Gebirge entstehen. Am Start hebt das Kernland
// den Kontinentwert um bis zu 0,25 an (k1 in surf0), deshalb zählt dort der angehobene Wert.
function lowland(x, y, s, lift) { const c = rawCont(x, y, s) + lift, rg = 1 - Math.abs(fbm(x / 520, y / 520, s + 60, 3)) * 5.5; return Math.min(c - 0.04, 0.42 - c, 0.55 - rg * 0.4); }
function origin(s) {
  let o = ORIG.get(s); if (o) return o;
  let best = [0, 0], bv = -9;
  for (let i = 0; i < 220 && bv < 0.1; i++) { const a = i * 2.39996, r = i ? 450 * Math.sqrt(i) : 0, cx = Math.round(Math.cos(a) * r), cy = Math.round(Math.sin(a) * r);
    let v = lowland(cx, cy, s, 0.25); // schwächster Punkt in drei Ringen zählt
    for (let k = 0; k < 12 && v > bv; k++) { const b = k / 12 * 6.2832, C = Math.cos(b), S2 = Math.sin(b);
      v = Math.min(v, lowland(cx + C * 120, cy + S2 * 120, s, 0.25), lowland(cx + C * 260, cy + S2 * 260, s, 0.15) + 0.03, rawCont(cx + C * 500, cy + S2 * 500, s) + 0.1); }
    if (v > bv) { bv = v; best = [cx, cy]; } }
  ORIG.set(s, best); return best;
}
function surf0(x0, y0) {
  const s = S(), d0 = Math.hypot(x0, y0), O = origin(s), x = x0 + O[0], y = y0 + O[1];
  // Startgebiet: nur das Startdorf (Mitte 22,4) liegt flach; ab ~30 Feldern geht es nahtlos in die offene Welt über
  const k0 = clamp(1 - (Math.hypot(x0 - 22, y0 - 4) + fbm(x0 / 22, y0 / 22, s + 97, 2) * 22 - 30) / 22, 0, 1), kf = 1 - k0, k1 = ss(380, 140, d0); // k1: gemäßigtes Kernland um den Start (keine Hochgebirge, keine Extreme)
  const wx = x + fbm(x / 260, y / 260, s + 50, 2) * 80, wy = y + fbm(x / 260, y / 260, s + 51, 2) * 80; // Gebietsverzerrung
  const cont = (fbm(wx / 1100, wy / 1100, s + 9, 3) * 1.25 + fbm(wx / 320, wy / 320, s + 10, 2) * 0.3 + 0.16 + k1 * 0.25) * kf + 0.3 * k0;
  // Gebirgsketten: Grat entlang der Null-Linie eines großen Rauschfelds, nur in Gebirgsregionen und auf festem Land
  const rg = 1 - Math.abs(fbm(wx / 520, wy / 520, s + 60, 3)) * 5.5;
  const rmask = ss(-0.12, 0.12, fbm(wx / 1500, wy / 1500, s + 61, 2)) * ss(0.0, 0.22, cont);
  const mtn = ss(0.5, 0.95, rg + fbm(x / 36, y / 36, s + 62, 2) * 0.18) * rmask * kf * (1 - k1 * 0.85);
  const hill = fbm(x / 120, y / 120, s, 4) * kf;
  // Flusstäler: verzerrte Null-Linie; im Hochgebirge entspringen sie (kein Fluss über den Grat)
  const rn = fbm(wx / 360, wy / 360, s + 4, 4), ra = Math.abs(rn) + Math.max(0, 1 - d0 / 44) * 0.3;
  const valley = ss(0.12, 0.0, ra) * (1 - ss(0.35, 0.7, mtn));
  // Seebecken
  const bas = fbm(x / 200, y / 200, s + 40, 3) + k0 * 0.5;
  const lakeK = ss(-0.27, -0.4, bas) * (1 - ss(0.1, 0.3, mtn));
  let e = cont * 0.42 + hill * 0.42 + mtn * 0.95 - valley * 0.3 - lakeK * 0.25 + 0.06 * k0;
  // Klima
  let t = (fbm(wx / 640, wy / 640, s + 1, 3) * 1.35 + fbm(x / 140, y / 140, s + 11, 2) * 0.08 - Math.max(0, e - 0.42) * 0.7) * kf + 0.05 * k0;
  let m = (fbm(wx / 520, wy / 520, s + 2, 3) * 1.35 + valley * 0.22 + lakeK * 0.3 + ss(0.08, -0.12, cont) * 0.12) * kf - 0.1 * k0;
  t = t * (1 - k1 * 0.75) + 0.04 * k1 * 0.75;
  const q = fbm(wx / 720, wy / 720, s + 3, 2) * 1.3 * kf, q2 = fbm(wx / 520, wy / 520, s + 7, 2) * 1.3 * kf, og = fbm(wx / 400, wy / 400, s + 70, 2) * 1.3;
  const tj = t + fbm(x / 15, y / 15, s + 80, 2) * 0.08, mj = m + fbm(x / 15, y / 15, s + 81, 2) * 0.08; // ausgefranste Grenzen
  let bi, h = 0, water = false, bank = 0, rap = 0;
  if (cont < -0.06) { bi = 'ocean'; water = true; }
  else if (cont < 0.0) { bi = tj < -0.36 ? 'snow' : 'beach'; }
  else {
    // Gebirge (19.12.): an steilen Hängen lagen die Stufen als schnurgerade, 3 Felder breite Streifen nebeneinander.
    // Ein kleiner Rauschversatz nur dort, wo Berge sind, macht daraus verwinkelte Felsabsätze (Tiefland und Dörfer bleiben unverändert).
    const ej = e + fbm(x / 7, y / 7, s + 95, 2) * 0.07 * ss(0.12, 0.4, mtn);
    h = ej < 0.06 ? 0 : ej < 0.17 ? 1 : ej < 0.28 ? 2 : ej < 0.4 ? 3 : ej < 0.54 ? 4 : 5;
    if (mtn > 0.45 || e > 0.6) bi = 'mountain';
    else if (e > 0.38 + k1 * 0.06 || (mtn > 0.22 && e > 0.3)) bi = tj < -0.45 ? 'snow' : 'highland';
    else if (q > 0.57 + k1 * 0.3 && mj > -0.05 && fbm(x / 260, y / 260, s + 93, 2) > 0.05) bi = 'mystic';
    else if (q < -0.56 - k1 * 1.2 && tj > -0.05) bi = 'basalt'; // im Kernland um den Start seltener (früher stand hier + statt −: Basalt umzingelte manchen Start)
    else if (q2 > 0.5 && mj > 0.2 && tj > -0.2 && fbm(x / 260, y / 260, s + 94, 2) > 0.05) bi = 'shroom';
    else if (tj < -0.5) bi = 'snow';
    else if (tj < -0.33) bi = 'taiga';
    else if (tj > 0.22) bi = mj < -0.1 ? 'desert' : mj < 0.16 ? 'savanna' : 'jungle';
    else if (mj > 0.34 && e < 0.16) bi = 'swamp';
    else if (mj > 0.0) bi = og > 0.24 && tj > -0.12 ? 'ancient' : q2 < -0.3 ? 'wisteria' : tj < -0.17 ? 'autumn' : 'forest';
    else if (mj > -0.14) bi = q2 < -0.3 ? 'cherry' : 'birch';
    else bi = fbm(x / 70, y / 70, s + 82, 2) > 0.16 || mj < -0.3 ? 'flowers' : 'meadow';
    // Wasser: Flüsse im Talgrund, Seen in Becken (nur im Tiefland, Seefläche eben auf Stufe 0)
    // Flussbreite schwankt entlang des Laufs (Engstellen mit Stromschnellen ↔ weite Abschnitte mit Sandbänken und Inseln)
    const rw = 0.55 + (fbm(x / 80, y / 80, s + 90, 2) + 0.5) * 1.1, rivW = (0.011 + 0.008 * ss(0.2, -0.3, hill)) * rw;
    if (ra < rivW && mtn < 0.4 && bi !== 'basalt') {
      if (rw > 1.15 && ra < rivW * 0.5 && fbm(x / 9, y / 9, s + 91, 2) > 0.16) bank = 1;
      else { water = 'river'; if (rw < 0.78) rap = 1; }
    }
    if (bas < -0.41 && e < 0.14 && mtn < 0.1) { water = 'lake'; h = 0; }
  }
  return { bi, h, water, e, t, m, q, og, ra, bas, mtn, cont, bank, rap };
}
const PL = (arr, r) => arr[(r * arr.length) | 0];
// Bewuchs & Bäume je Biom: [Wahrscheinlichkeit Baum, [Stamm, Laub]…], Pflanzen
const VEG = {
  meadow: { tree: 0.012, trees: [['log', 'leaves'], ['birch', 'birchL']], pl: 0.2, plants: ['shortGrass', 'shortGrass', 'tallGrass', 'dandelion', 'poppy', 'cornflower', 'bush'], rock: 0.004 },
  flowers: { tree: 0.006, trees: [['cherry', 'cherryL'], ['log', 'leaves']], pl: 0.5, plants: ['dandelion', 'poppy', 'cornflower', 'tulipO', 'tulipP', 'bluebell', 'sunflower', 'lavender', 'shortGrass'], rock: 0.002 },
  forest: { tree: 0.12, trees: [['log', 'leaves'], ['log', 'leaves'], ['birch', 'birchL']], pl: 0.22, plants: ['fern', 'shortGrass', 'mushroom', 'berry', 'bush', 'tallGrass'], rock: 0.006 },
  birch: { tree: 0.07, trees: [['birch', 'birchL']], pl: 0.2, plants: ['shortGrass', 'tallGrass', 'dandelion', 'bluebell', 'fern'], rock: 0.004 },
  autumn: { tree: 0.1, trees: [['maple', 'mapleR'], ['maple', 'mapleO'], ['maple', 'mapleG']], pl: 0.2, plants: ['redLeaf', 'redLeaf', 'mushroom', 'fern', 'pumpkin', 'berry'], rock: 0.006 },
  cherry: { tree: 0.06, trees: [['cherry', 'cherryL'], ['cherry', 'cherryW'], ['cherry', 'cherryD']], pl: 0.28, plants: ['tulipP', 'shortGrass', 'dandelion', 'lavender'], rock: 0.003 },
  wisteria: { tree: 0.06, trees: [['wisteria', 'wisteriaL'], ['log', 'leaves']], pl: 0.25, plants: ['lavender', 'bluebell', 'fern', 'shortGrass'], rock: 0.003 },
  taiga: { tree: 0.1, trees: [['larch', 'larchL'], ['larch', 'larchG'], ['fir', 'firL']], pl: 0.12, plants: ['fern', 'berry', 'shortGrass', 'mushroom'], rock: 0.01 },
  snow: { tree: 0.045, trees: [['fir', 'firS'], ['fir', 'firL']], pl: 0.06, plants: ['snowdrop', 'iceGrass'], rock: 0.008 },
  desert: { tree: 0.0, trees: [], pl: 0.035, plants: ['cactus', 'cactus', 'deadBush', 'tumble'], rock: 0.008 },
  savanna: { tree: 0.018, trees: [['acacia', 'acaciaL'], ['baobab', 'baobabL']], pl: 0.14, plants: ['shortGrass', 'tallGrass', 'deadBush'], rock: 0.005 },
  jungle: { tree: 0.16, trees: [['jlog', 'jleaf'], ['jlog', 'jleaf2'], ['jlog', 'jleaf3']], pl: 0.4, plants: ['jfern', 'jbush', 'jtall', 'bamboo', 'jfern'], rock: 0.003 },
  swamp: { tree: 0.05, trees: [['log', 'willowL'], ['log', 'alderL']], pl: 0.3, plants: ['reeds', 'mushroom', 'fern', 'tallGrass'], rock: 0.002 },
  mystic: { tree: 0.08, trees: [['mlog', 'mleaf']], pl: 0.25, plants: ['glowShroom', 'fern', 'glowShroom2', 'shortGrass'], rock: 0.004 },
  basalt: { tree: 0.0, trees: [], pl: 0.02, plants: ['deadBush'], rock: 0.06 },
  beach: { tree: 0.012, trees: [['palm', 'palmL']], pl: 0.05, plants: ['shells', 'shell', 'driftwood'], rock: 0.003 },
  mountain: { tree: 0.01, trees: [['fir', 'firL']], pl: 0.02, plants: ['fern'], rock: 0 },
};
const ROCKOF = { snow: 'psnow', desert: 'sstone', basalt: 'basalt', mountain: 'stone', beach: 'sstone' };

// Boden einer Säule – reine Funktion (auch der Bewuchs fragt sie jenseits des Chunk-Rands ab)
// Bodenwahl mit Übergangssaum: an Biomgrenzen greift der Boden auf das Nachbarbiom an einer verwirbelten Stelle zurück –
// so verzahnen sich beide Böden über ~6 Felder in Zungen und Inseln statt an einer Linie zu wechseln.
// groundSrc: wessen Boden liegt hier (eigenes Biom oder das Nachbarbiom im Saum)? Der Bewuchs richtet sich danach.
export function groundSrc(x, y, o = surf(x, y)) {
  if (o.water) return o;
  const s = S(), wx = Math.round(x + fbm(x / 7, y / 7, s + 61, 2) * 7), wy = Math.round(y + fbm(x / 7, y / 7, s + 62, 2) * 7);
  if (wx === x && wy === y) return o;
  const q = surf(wx, wy);
  return q.bi !== o.bi && !q.water && q.bi !== 'ocean' && q.bi !== 'beach' ? q : o;
}
// Sondergebiet an dieser Stelle? (selten, siehe wonders.js) → { site, d }
const villageNear = (x, y, m) => structuresNear(0, x, y, 1).some(st => st.type === 'village' && x >= st.x0 - m && y >= st.y0 - m && x < st.x0 + st.w + m && y < st.y0 + st.h + m);
export const wonderHere = (x, y) => wonderAt(x, y, { s: S(), surf, blocked: villageNear });
export function groundAt(x, y, o = surf(x, y)) {
  const wz = wonderHere(x, y); if (wz && wz.d < 1) { const g = wonderGround(wz, x, y, ID, ground0(x, y, o)); if (g != null) return g; }
  const q = groundSrc(x, y, o); if (q === o) return ground0(x, y, o);
  const f = ground0(x, y, q); return f === ID.lava ? ID.ash : f === ID.water ? ID.mud : f;
}
function ground0(x, y, o) {
  const s = S();
  if (o.bank) return o.t < -0.3 ? 7028 : ID.sand; // Sandbank / Flussinsel (im Frost Flusskiesel)
  if (o.water) return (o.water === 'lake' || o.water === 'river') && o.t < -0.42 ? ID.ice : ID.water; // Seen und Bäche im Frost sind zugefroren
  let f = BIOMES[o.bi].floor;
  switch (o.bi) {
    case 'forest': if (fbm(x / 11, y / 11, s + 5, 2) > 0.3) f = ID.forestFloor; break;
    case 'ancient': f = fbm(x / 8, y / 8, s + 5, 2) > 0.18 ? ID.mossGrass : ID.forestFloor; break;
    case 'shroom': { const v = fbm(x / 9, y / 9, s + 17, 2); f = v > 0.22 ? ID.mud : v > -0.2 ? ID.mossGrass : ID.forestFloor; break; }
    case 'swamp': { const v = fbm(x / 9, y / 9, s + 6, 2); if (v > 0.34) return ID.water; f = v > 0.02 || fbm(x / 14, y / 14, s + 18, 2) > 0.1 ? ID.mud : 476; break; }
    case 'basalt': { const v = fbm(x / 8, y / 8, s + 8, 2); if (v > 0.36) return ID.lava; if (v < -0.3) f = ID.ash; break; }
    case 'mountain': f = o.e > 0.8 || o.t < -0.45 ? ID.snow : fbm(x / 10, y / 10, s + 15, 2) > 0.3 - (o.e - 0.45) * 1.4 ? ID.stone : 476; break;
    case 'highland': { const v = fbm(x / 9, y / 9, s + 16, 2); f = v > 0.2 ? ID.stone : fbm(x / 16, y / 16, s + 19, 2) > 0.2 ? 476 : 478; break; }
    case 'jungle': if (fbm(x / 7, y / 7, s + 13, 2) > 0.3) f = ID.jdirt; break;
    case 'taiga': if (fbm(x / 10, y / 10, s + 20, 2) > 0.22) f = ID.forestFloor; break;
    case 'snow': if (fbm(x / 12, y / 12, s + 21, 2) > 0.36) f = ID.psnow; break;
  }
  // Küste: Sand nur am Meer und an manchen Seeufern (nie an Bächen, im Sumpf, im Frost oder Fels)
  if (o.bi !== 'snow' && o.bi !== 'basalt' && o.bi !== 'mountain' && o.bi !== 'swamp' && o.bi !== 'highland') {
    let sea = 0, lake = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = surf(x + dx, y + dy).water; if (w === true) sea = 1; else if (w === 'lake') lake = 1; }
    if (sea || (lake && fbm(x / 12, y / 12, s + 22, 2) > -0.05)) f = o.bi === 'desert' ? ID.dsand : ID.sand;
  }
  return f;
}
function genSurface(c) {
  const s = S();
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = c.cx * CS + lx, y = c.cy * CS + ly, i = ly * CS + lx, o = surf(x, y);
    c.h[i] = o.h; const f = groundAt(x, y, o); c.f[i] = f;
    if (f === ID.water || f === ID.lava) continue;
    // Gebirgskern: Felswände mit Erzadern (Pässe bleiben offen, wo Täler den Grat schneiden)
    if (o.bi === 'mountain' && o.mtn > 0.82 && o.e > 0.72) {
      const ore = vnoise(x / 3.2, y / 3.2, s + 31) > 0.62 ? [ID.coal, ID.coal, ID.copper, ID.copper, ID.azure][(hash(x >> 2, y >> 2, s + 32) * 5) | 0] : 0;
      c.b[i] = ore || (fbm(x / 6, y / 6, s + 14, 2) > 0.25 ? ID.granite : ID.stone);
    }
  }
  // Bewuchs als Ökosystem (landscape.js); Rätselorte & Ruinen bringen ihre Umgebung selbst mit, nur Dörfer halten Abstand
  vegetate(c, { s, surf, ground: groundAt, groundSrc, wonder: wonderHere, ID, CS, lootIdx, blocked: (x, y, m) => structuresNear(0, x, y, 1).some(st => { if (st.sub) return false; const q = st.type === 'village' ? (st.city ? 1 : m) : -1; return x >= st.x0 - q && y >= st.y0 - q && x < st.x0 + st.w + q && y < st.y0 + st.h + q; }) });
}
function isCliffAt(x, y) { return surf(x, y - 1).h > surf(x, y).h; }

// ---------------------------------------------------------------- Tiefen
export const DEPTH = [
  null,
  { n: 'Erdtiefe', rock: ['stone', 'granite', 'lime'], floor: 'stone', ores: [['coal', 0.045], ['copper', 0.025], ['azure', 0.006]], col: '#7a7d88' },
  { n: 'Schieferhallen', rock: ['slate', 'deep', 'stone'], floor: 'slate', ores: [['copper', 0.025], ['moosit', 0.014], ['ruby', 0.006], ['coal', 0.02]], col: '#5c5f70' },
  { n: 'Nachtsteingrund', rock: ['night', 'deep', 'slate'], floor: 'night', ores: [['moosit', 0.012], ['sonnit', 0.01], ['star', 0.006]], col: '#463f5a' },
  { n: 'Glutkern', rock: ['basalt', 'night', 'obsidian'], floor: 'basaltF', ores: [['sonnit', 0.01], ['nebulit', 0.008], ['star', 0.006]], col: '#4b3f44' },
  { n: 'Ätherschlund', rock: ['obsidian', 'night', 'basalt'], floor: 'night', ores: [['nebulit', 0.01], ['aether', 0.006]], col: '#3a2f52' },
];
// Erze liegen in Adern; welche, hängt von der Höhlenart ab (Moosgrotte → Moosit, Kristallgrotte → Azur/Rubin/Stern …)
const OREAFF = { 'Felshöhle': { coal: 2.5, copper: 1.6 }, 'Moosgrotte': { moosit: 3.5, copper: 1.2 }, 'Kristallgrotte': { azure: 3.5, ruby: 3, star: 3, aether: 2.5 },
  'Frostkluft': { azure: 2.2, copper: 1.5, nebulit: 2.5 }, 'Pilzkammern': { coal: 1.6, moosit: 2.2, sonnit: 2 } };
function veinOre(D, cb, x, y, s) {
  const tot = D.ores.reduce((a, o) => a + o[1], 0); if (vnoise(x / 3.2, y / 3.2, s + 30) < 0.92 - tot * 4.2) return 0;
  const A = OREAFF[cb.n] || {}, W2 = D.ores.map(([k, p]) => [k, p * (A[k] || 0.7)]), sum = W2.reduce((a, o) => a + o[1], 0);
  let q = hash(Math.floor(x / 5), Math.floor(y / 5), s + 33) * sum; for (const [k, w] of W2) { if (q < w) return ID[k] || 0; q -= w; } return 0;
}
// Gegnerstufe nach Region: jedes Biom hat einen Grundwert, dazu ein wenig Entfernung vom Start
const BTIER = { meadow: 0, flowers: 0, birch: 1, forest: 1, beach: 1, cherry: 2, autumn: 2, ocean: 2, savanna: 3, taiga: 3, swamp: 3, wisteria: 4, jungle: 4, desert: 4, mystic: 5, snow: 5, mountain: 6, basalt: 7, ancient: 3, highland: 5, shroom: 4 };
export const regionLv = (x, y) => Math.max(1, Math.round(1 + (BTIER[surf(x, y).bi] ?? 2) * 1.6 + Math.hypot(x, y) / 220));
export const depthInfo = L => L >= 100 ? { n: DIMS[L].n, col: DIMS[L].bg } : DEPTH[Math.min(L, DEPTH.length - 1)];
export const CAVEB = [
  { n: 'Felshöhle', plants: ['stalag', 'stalag', 'mushroom'], p: 0.03 },
  { n: 'Moosgrotte', plants: ['glowShroom', 'glowShroom2', 'fern', 'caveMossF'], p: 0.1, water: 1 },
  { n: 'Kristallgrotte', plants: ['glowCrystal', 'stalag', 'crystalObj'], p: 0.06 },
  { n: 'Frostkluft', plants: ['stalagD', 'iceF'], p: 0.04 },
  { n: 'Pilzkammern', plants: ['redMush', 'glowShroom', 'mushroom', 'glowShroom2'], p: 0.14 },
];
// Höhlengebiete als Voronoi-Zellen (verwirbelt) statt 90er-Quadraten – organische Grenzen zwischen Moos-, Kristall-, Frost- … Grotten
const CBMEMO = new Map();
export function caveBiome(L, x, y) {
  x = Math.floor(x); y = Math.floor(y);
  const key = (L * 4194304 + x + 2097152) * 4194304 + y + 2097152; let v = CBMEMO.get(key); if (v) return v;
  if (CBMEMO.size > 400000) CBMEMO.clear();
  const s = S() + L * 7, wx = x + fbm(x / 40, y / 40, s + 20, 2) * 22, wy = y + fbm(x / 40, y / 40, s + 21, 2) * 22, gx = Math.floor(wx / 90), gy = Math.floor(wy / 90);
  let bd = 1e18, bk = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = gx + dx, cy = gy + dy, px = cx * 90 + hash(cx, cy, s + 22) * 90, py = cy * 90 + hash(cx, cy, s + 23) * 90, d = (px - wx) ** 2 + (py - wy) ** 2; if (d < bd) { bd = d; bk = hash(cx, cy, s); } }
  v = CAVEB[(bk * CAVEB.length) | 0]; CBMEMO.set(key, v); return v;
}
// Dimensionen (Endspiel): Inseln über Leere, Wasser, Lava oder weißem Papier
export const DIMS = {
  100: { n: 'Sternenmeer', sea: 0, land: 'stGrass', edge: 'stDust', deco: [], bg: '#07051a', mobs: ['starsprite', 'voidwraith', 'wisp', 'phantom'], boss: ['hydra', 'monarch'], mus: 'dim' },
  101: { n: 'Wasserreich', sea: 'water', land: 'wrSand', edge: 'wrWet', deco: [], bg: '#3fb6c4', mobs: ['crabknight', 'pearljelly', 'coralgolem', 'urchin', 'jelly'], boss: ['kraken'], mus: 'meer' },
  102: { n: 'Glutreich', sea: 'lava', land: 'frBasalt', edge: 'frCrust', deco: [], bg: '#3a1408', mobs: ['lavahound', 'imp', 'magma'], boss: ['wyrm', 'colossus'], mus: 'basalt' },
  103: { n: 'Skizzenreich', sea: 0, land: 'wool', edge: 'wool', deco: ['paintObj'], bg: '#d8cfbd', mobs: ['inkblob', 'scribghost', 'radierling', 'crayonknight'], boss: ['deity', 'colossus'], mus: 'mystik' },
  // Erinnerung (Paket 1): leeres Papier, die Rückblenden in js/rueckblende.js stempeln ihre Insel selbst; kein Tor, keine Wesen
  104: { n: 'Erinnerung', sea: 0, land: 'wool', edge: 'wool', deco: [], bg: '#e6dcc6', mobs: [], boss: [], mus: 'mystik' },
};
function genDim(c) {
  const D = DIMS[c.L], s = S() + c.L * 1000, ax = W.dimArrive?.x ?? 0, ay = W.dimArrive?.y ?? 0, sk = c.L === 103;
  // Netz aus Ankunft, Kernstätten, Arena und Inseln (realms.js): Land unter den Orten, Pfade (bzw. Skizzenbrücken) dazwischen
  const RF = realmField(c.L, c.cx * CS, c.cy * CS, CS);
  if (c.L === 101) return genWasser(c, { s, ID, RF, CS, ax, ay }); // Wasserreich 2.0 (wasserreich.js)
  if (c.L === 100) return genStern(c, { s, ID, RF, CS, ax, ay }); // Sternen-Dimension 2.0 (sternenmeer.js)
  if (c.L === 102) return genFeuer(c, { s, ID, RF, CS, ax, ay }); // Feuerreich Glutgarten (feuerreich.js)
  if (c.L === 103) return genSkizze(c, { s, ID, RF, CS, ax, ay }); // Kritzelreich (skizzenreich.js)
  const nAt = (x, y) => fbm(x / 22, y / 22, s, 4) + Math.max(0, 1 - Math.hypot(x - ax, y - ay) / 8) * 0.8 + (Math.abs(fbm(x / 60, y / 60, s + 5, 2)) < 0.03 ? 0.4 : 0) + RF.bump(x, y);
  const landAt = (x, y) => nAt(x, y) >= 0.02 || (!sk && RF.link(x, y)) ? 1 : 0;
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = c.cx * CS + lx, y = c.cy * CS + ly, i = ly * CS + lx, r = hash(x, y, s + 1);
    const n = nAt(x, y);
    if (n < 0.02) { const lk = RF.link(x, y); if (lk && sk) { c.f[i] = 0; c.b[i] = OBJ.SKBRIDGE; c.a[i] = lk; } else c.f[i] = lk ? ID[D.edge] : D.sea ? ID[D.sea] : 0; continue; }
    c.f[i] = n < 0.08 ? ID[D.edge] : ID[D.land];
    // Seltene Wahrzeichen der Dimension (Kristall, Meteor, Malstein) bleiben als Einzelstücke
    if (r < 0.004 && !RF.near(x, y)) { const p = D.deco[(hash(x, y, s + 2) * D.deco.length) | 0]; c.b[i] = p === 'crystalObj' ? OBJ.CRYSTAL : p === 'meteorObj' ? OBJ.METEOR : p === 'paintObj' ? OBJ.PAINTSTONE : ID[p] || 0; }
  }
  decorateDim(c, { s, land: landAt, ax, ay, ID, CS, skip: RF.near });
  // Skizzenreich: alles Gewachsene ist nur vorgezeichnet (Zusatz-Bit), bis es ausgemalt wird
  if (sk) for (let i = 0; i < c.b.length; i++) if (c.b[i] && c.b[i] !== OBJ.SKBRIDGE && c.b[i] !== OBJ.PAINTSTONE) c.a[i] |= SKBIT;
}
// ---------------------------------------------------------------- Höhlen 2.0: Kammern + Gangnetz
// Jede 44er-Zelle hat einen Knoten: Kammer (verformte Ellipse), seltene Halle (mit Felssäulen) oder bloße Kreuzung.
// Gänge verbinden jeden Knoten mit dem rechten (immer) und oft mit dem unteren Nachbarn → das Netz hängt überall zusammen.
// Die Abfrage wird verwirbelt (Gänge winden sich), die Gangbreite schwankt je Gang und entlang des Weges (enge Durchschlüpfe, weite Stollen).
const CG = 44, CNODE = new Map(), COMEMO = new Map();
function cnode(L, gx, gy) {
  const k = (L * 65536 + gx + 32768) * 65536 + gy + 32768; let n = CNODE.get(k); if (n) return n;
  const s = S() + L * 1000, t = hash(gx, gy, s + 52), r = t < 0.12 ? 0 : t < 0.86 ? 5 + hash(gx, gy, s + 53) * 6 : 12 + hash(gx, gy, s + 53) * 8;
  n = { x: gx * CG + 4 + hash(gx, gy, s + 50) * (CG - 8), y: gy * CG + 4 + hash(gx, gy, s + 51) * (CG - 8), r, hall: r > 11.5, right: hash(gx, gy, s + 54) < 0.64, down: hash(gx, gy, s + 55) < 0.5, diag: hash(gx, gy, s + 65) < 0.3 ? (hash(gx, gy, s + 68) < 0.5 ? 1 : -1) : 0,
    rx: r * (0.85 + hash(gx, gy, s + 56) * 0.5), ry: r * (0.7 + hash(gx, gy, s + 57) * 0.45), wr: 0.8 + hash(gx, gy, s + 58) * 1.5, wd: 0.8 + hash(gx, gy, s + 59) * 1.5, pa: hash(gx, gy, s + 60) * 6.28 };
  if (CNODE.size > 50000) CNODE.clear(); CNODE.set(k, n); return n;
}
function segD2(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1))); return (px - ax - vx * t) ** 2 + (py - ay - vy * t) ** 2; }
function caveOpen0(L, x, y) {
  const s = S() + L * 1000;
  // seltene Großkavernen: weite, freie Hohlräume als Kontrast zum Gangnetz
  const big = fbm(x / 70, y / 70, s + 66, 3); if (big > 0.5 + fbm(x / 9, y / 9, s + 67, 2) * 0.12) return true;
  const wx = x + fbm(x / 30, y / 30, s + 61, 3) * 13, wy = y + fbm(x / 30, y / 30, s + 62, 3) * 13, gx = Math.floor(wx / CG), gy = Math.floor(wy / CG);
  const rim = fbm(x / 7, y / 7, s + 63, 2) * 0.45, wv = 0.75 + (fbm(x / 13, y / 13, s + 64, 2) + 0.5) * 0.7;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const n = cnode(L, gx + dx, gy + dy);
    if (n.r) { const q = ((wx - n.x) / n.rx) ** 2 + ((wy - n.y) / n.ry) ** 2;
      if (q < 1 + rim) { if (n.hall) for (let j = 0; j < 3; j++) { const a = n.pa + j * 2.09, px = n.x + Math.cos(a) * n.rx * 0.48, py = n.y + Math.sin(a) * n.ry * 0.48; if ((wx - px) ** 2 + (wy - py) ** 2 < 1.7) return false; } return true; } }
    if (n.right) { const e = cnode(L, gx + dx + 1, gy + dy); if (segD2(wx, wy, n.x, n.y, e.x, e.y) < (n.wr * wv) ** 2) return true; }
    if (n.down) { const d = cnode(L, gx + dx, gy + dy + 1); if (segD2(wx, wy, n.x, n.y, d.x, d.y) < (n.wd * wv) ** 2) return true; }
    if (n.diag) { const d = cnode(L, gx + dx + n.diag, gy + dy + 1); if (segD2(wx, wy, n.x, n.y, d.x, d.y) < (n.wd * 0.8 * wv) ** 2) return true; }
  }
  return false;
}
export function caveOpenAt(L, x, y) {
  if (Math.hypot(x - (W.arrive?.x ?? 1e9), y - (W.arrive?.y ?? 1e9)) < 3) return true;
  const key = (L * 4194304 + x + 2097152) * 4194304 + y + 2097152; let v = COMEMO.get(key);
  if (v === undefined) { if (COMEMO.size > 600000) COMEMO.clear(); v = caveOpen0(L, x, y); COMEMO.set(key, v); }
  return v;
}
// Abstand zur Wand (bis 3): für Seen mit begehbarem Rand und für Wanddeko
function caveDepthAt(L, x, y) { for (let r = 1; r <= 3; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) if (!caveOpenAt(L, x + dx, y + dy)) return r - 1; return 3; }
function genDepth(c) {
  if (c.L === 104) return;
  if (c.L >= 100) return genDim(c);
  const s = S() + c.L * 1000, D = depthInfo(c.L);
  const openAt = (x, y) => caveOpenAt(c.L, x, y);
  // Unterirdische Seen (Moosgrotten öfter) und Lavabecken ab Tiefe 4: nur in weiten Kammern, mit begehbarem Rand
  const poolAt = (x, y) => { if (!openAt(x, y)) return 0; const cb = caveBiome(c.L, x, y);
    if (fbm(x / 11, y / 11, s + 6, 2) > (cb.water ? 0.12 : cb.n === 'Frostkluft' ? 0.5 : 0.3) && caveDepthAt(c.L, x, y) >= 2) return c.L >= 4 && vnoise(x / 30, y / 30, s + 7) > 0.45 ? 2 : 1; return 0; };
  const wetAt = (x, y) => poolAt(x, y) === 1;
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = c.cx * CS + lx, y = c.cy * CS + ly, i = ly * CS + lx, r = hash(x, y, s + 1), r2 = hash(x, y, s + 2);
    const open = openAt(x, y);
    // Gesteinsschichten: wellige Bänder (~7 Felder) statt Rauschflecken
    const nb = D.rock.length, band = Math.floor((y + fbm(x / 50, y / 50, s + 5, 2) * 12 + x * 0.08) / 7), rk = D.rock[((band % nb) + nb) % nb];
    c.f[i] = ID[D.floor];
    if (!open) {
      const cb0 = caveBiome(c.L, x, y), face = openAt(x, y + 1) || openAt(x, y - 1) || openAt(x + 1, y) || openAt(x - 1, y);
      // Kristalladern an Wandflächen: in Kristallgrotten dicht in Nestern, sonst selten
      if (face && ID.crystal && fbm(x / 6, y / 6, s + 70, 2) > (cb0.n === 'Kristallgrotte' ? 0.05 : 0.42)) { c.b[i] = ID.crystal; continue; }
      c.b[i] = veinOre(D, cb0, x, y, s) || ID[rk]; continue;
    }
    const cb = caveBiome(c.L, x, y), pool = poolAt(x, y);
    if (pool === 1) { c.f[i] = cb.n === 'Frostkluft' ? ID.ice : ID.water; continue; }
    if (pool === 2) { c.f[i] = ID.lava; continue; }
    // Bodenflecken als zusammenhängende Gebiete
    // Höhlenboden in Flecken: steinige Erde und Erde (verzahnen sich im Bodenbäcker mit dem Fels)
    { const v = fbm(x / 9, y / 9, s + 11, 2); if (v > 0.26) c.f[i] = 7018; else if (v < -0.36) c.f[i] = ID.dirt; }
    if (cb.n === 'Moosgrotte' && fbm(x / 7, y / 7, s + 9, 2) > -0.05) c.f[i] = ID.mossGrass;
    if (cb.n === 'Frostkluft' && fbm(x / 7, y / 7, s + 10, 2) > -0.1) c.f[i] = ID.psnow;
    if (cb.n === 'Kristallgrotte' && r2 < 0.012) c.b[i] = OBJ.CRYSTAL;
  }
  decorateCave(c, { s, open: (x, y) => openAt(x, y) ? 1 : 0, isWater: wetAt, cave: (x, y) => caveBiome(c.L, x, y), ID, CS, lootIdx });
  caveLadders(c, s, openAt);
}
// Alte Bergmannsleitern: je 16er-Feld höchstens eine, an einer Wand mit freiem Platz davor. Jede führt eine Ebene hinauf,
// so kommt man auch ohne die eigene Abstiegsleiter etappenweise zurück nach oben.
function caveLadders(c, s, openAt) {
  if (c.L < 1 || c.L >= FL0) return;
  for (let qy = 0; qy < CS; qy += 16) for (let qx = 0; qx < CS; qx += 16) {
    const gx = c.cx * CS + qx, gy = c.cy * CS + qy; if (hash(gx, gy, s + 95) > 0.8) continue;
    for (let k = 0; k < 40; k++) {
      const lx = qx + 1 + Math.floor(hash(gx + k, gy, s + 96) * 14), ly = qy + 1 + Math.floor(hash(gx, gy + k, s + 97) * 14), x = c.cx * CS + lx, y = c.cy * CS + ly, i = ly * CS + lx;
      if (c.b[i] || !openAt(x, y) || openAt(x, y - 1) || !openAt(x, y + 1) || !openAt(x, y + 2)) continue;
      const f = c.f[i]; if (f === ID.water || f === ID.lava || f === ID.ice) continue;
      if (c.b[i + CS]) c.b[i + CS] = 0;
      c.b[i] = OBJ.LADDER; c.a[i] = 0; break;
    }
  }
}

// ---------------------------------------------------------------- Bauwerke (Raster je Ebene, deterministisch)
// Jedes Bauwerk: {x0,y0,w,h, put:[[x,y,f|null,b|null,a]], ents:[…]}; gestempelt beim Erzeugen jedes Chunks
const SCACHE = new Map();
export function structAt(L, gx, gy) {
  const k = L + ':' + gx + ':' + gy; if (SCACHE.has(k)) return SCACHE.get(k);
  const s = S() + L * 77, r = hash(gx, gy, s + 31), rng = mulberry((hash(gx, gy, s + 32) * 4294967296) >>> 0);
  let st = null; try { st = L === 0 ? surfStruct(gx, gy, r, rng) : depthStruct(L, gx, gy, r, rng); } catch (e) { console.error('Bauwerk', k, e); }
  if (st) st.gx = gx, st.gy = gy;
  SCACHE.set(k, st); return st;
}
export function structuresNear(L, x, y, rad = 1) {
  if (isFloorL(L)) return floorsNear(L, x, y);
  const G = L === 0 ? SG : DG, gx = Math.floor(x / G), gy = Math.floor(y / G), out = [];
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const st = structAt(L, gx + dx, gy + dy); if (st) out.push(st); }
  if (L === 0) for (const c of citiesNear(x, y)) out.push(c); // Siedlungen (cities.js) samt Vierteln
  return out;
}
// natürliche Böden (alles andere gilt als gebaut: Dielen, Ziegel, Pflaster, Sandstein …)
export const NATURALF = new Set([1, 2, 6, 10, 13, 19, 21, 22, 29, 140, 159, 254, 255, 400, 476, 477, 478, 479, 518, 670, 671, 6252]);
function stampStructures(c) {
  const x0 = c.cx * CS, y0 = c.cy * CS;
  for (const st of structuresNear(c.L, x0 + CS / 2, y0 + CS / 2, 1)) {
    const bx = st.sx0 ?? st.x0, by = st.sy0 ?? st.y0, bw = st.sw ?? st.w, bh = st.sh ?? st.h; // Siedlungen: Kasten samt Ausgangswegen
    if (bx - 3 > x0 + CS || by - 3 > y0 + CS || bx + bw + 3 < x0 || by + bh + 3 < y0 || !st.put.length) continue;
    for (const [x, y, f, b, a, h] of st.put) {
      if (x < x0 || y < y0 || x >= x0 + CS || y >= y0 + CS) continue;
      const i = (y - y0) * CS + (x - x0);
      if (f != null) c.f[i] = f; if (b != null) { c.b[i] = b; c.a[i] = a || 0; } if (h != null) c.h[i] = h;
      // gebauter Boden (Dielen, Ziegel, Pflaster …): gewachsene Pflanzen/Bäume dort entfernen, Gras-/Blumenmarken löschen
      if (f != null && b == null && !NATURALF.has(f)) { const o = c.b[i]; if (DECOKIND[o] || (o && o < 60000 && DB.B.has(o) && !isSolid(o))) { c.b[i] = 0; c.a[i] = 0; } c.h[i] &= 15; } // auch Blumen/Gräser aus dem Atlas
    }
  }
}
const LOOTKEYS = () => Object.keys(DB.loot);
export function lootIdx(k) { const i = LOOTKEYS().indexOf(k); return (i < 0 ? 0 : i) + 1; }
export function rollLoot(idx, rng = Math.random, luck = 0) {
  const key = LOOTKEYS()[idx - 1], T = DB.loot[key] || DB.loot.camp, out = [];
  const walk = a => { if (!Array.isArray(a)) return; if (a.length >= 2 && (typeof a[0] === 'string' || typeof a[0] === 'number') && typeof a[1] === 'number') { const [k, mn, mx = mn, p = 1] = a; if (rng() < p + luck * 0.05) out.push([K(k), mn + ((rng() * (mx - mn + 1)) | 0)]); return; } for (const b of a) walk(b); };
  walk(T); if (!out.length) out.push(['coal', 2]); return out;
}

// ---------------------------------------------------------------- Speichern (nur geänderte Chunks)
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (s, T) => { const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new T(u8.buffer); };
export function serializeWorld() { const out = {}; for (const [k, c] of W.chunks) if (c.mod) out[k] = [b64(new Uint8Array(c.f.buffer)), b64(new Uint8Array(c.b.buffer)), b64(new Uint8Array(c.a.buffer)), b64(c.h)]; if (W.saved) for (const [k, v] of W.saved) if (!out[k]) out[k] = v; return out; }
function applySaved(c, v) { c.f = unb64(v[0], Uint16Array); c.b = unb64(v[1], Uint16Array); c.a = unb64(v[2], Uint16Array); c.h = unb64(v[3], Uint8Array); c.mod = true; }
export function initWorld(seed, saved) { W.gen = (W.gen || 0) + 1; clearSurf(); W.seed = seed; W.chunks.clear(); SCACHE.clear(); clearScenes(); W.saved = new Map(Object.entries(saved || {})); resolveIds(); }
export function unloadFar(L, px, py, keep = 4) { const pcx = Math.floor(px / CS), pcy = Math.floor(py / CS); for (const [k, c] of W.chunks) if (c.L !== L || Math.abs(c.cx - pcx) > keep || Math.abs(c.cy - pcy) > keep) { if (c.mod) W.saved.set(k, serializeWorld1(c)); W.chunks.delete(k); } }
function serializeWorld1(c) { return [b64(new Uint8Array(c.f.buffer)), b64(new Uint8Array(c.b.buffer)), b64(new Uint8Array(c.a.buffer)), b64(c.h)]; }
export function findSpawn() { // Startpunkt: Mitte des Startdorfs
  const st = citiesNear(0, 0).find(c => c.start);
  if (st?.wp) { const [wx, wy] = st.wp; // freies Platzfeld neben dem Wegstein, nie in einem Haus
    for (const [dx, dy] of [[-1, 1], [0, 2], [-1, 0], [-2, 1], [1, 2], [-1, 2], [0, -1], [-2, -1], [2, 0], [2, -1]]) { const x = wx + dx, y = wy + dy; if (walkable(0, x, y) && !getB(0, x, y) && !indoorAt(x, y)) return { x: x + 0.5, y: y + 0.6 }; }
    return { x: wx + 0.5, y: wy + 1.6 }; }
  for (let r = 0; r < 60; r++) for (let a = 0; a < 16; a++) { const x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r); if (walkable(0, x, y)) return { x: x + 0.5, y: y + 0.5 }; }
  return { x: 0.5, y: 0.5 };
}
export const clampH = h => clamp(h, 0, 3);
