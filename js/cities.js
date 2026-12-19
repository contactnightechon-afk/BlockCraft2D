// Städte 3.0 (Pocket 2.0, Phase B): ein Stadtplaner für alle Kulturen – Lager → Dorf → Stadt → Metropole.
// Eigenes Raster CG, höchstens eine Siedlung je Feld. Ablauf je Siedlung:
//  1) Platz: passendes Biom, wenig Wasser, überwiegend eine Höhenstufe → die Grundfläche wird auf diese Stufe eingeebnet.
//  2) Straßennetz: Platz in der Mitte, Hauptstraßen mit sanften Biegungen zu den Ausgängen; Dorf: Gassen; Stadt: Raster + Ringstraße.
//  3) Mauern mit Türmen und Toren (Wiesenvolk, Marmorbund, Kupferbund ab Stadt); Metropole mit innerem Ring um die Altstadt.
//  4) Bauplätze an den Straßen, Grundriss-Grammatik (Rechteck, L, T, Hof, Rundbau, Achteck, Trennwand), Tür zur Straße, Fenster, Eckpfosten.
//  5) Einrichtung nach Funktion (Wohnhaus, Ältestenhaus, Schmiede, Taverne, Tempel, Bibliothek, Backstube, Werkstatt, Wache, Halle)
//     aus dem Bausatz der Kultur; von der Tür bleibt jeder freie Fleck im Raum erreichbar.
//  6) Platz, Sonderplätze, Laternen, Gärten, Felder, Pferche; Bewohner je Gebäude, in Vierteln gruppiert (erscheinen nur in der Nähe).
// Zeltvölker (Felsclan, Steppenvolk, Kult) bauen keine Häuser: Hütten-Wahrzeichen im Ring um das Feuer, davor ihr Hausrat.
// Für das übrige Spiel ist eine Siedlung ein Bauwerk vom Typ 'village' – structuresNear (world.js) liefert sie mit.
import { hash, mulberry, fbm } from './util.js';
import { OBJ, DECO } from './data.js';
import { W, ID, surf, lootIdx, FL0 } from './world.js';
import { CIVS, civName } from './structures.js';
import { FS, FE, FN as FNORD, FW, faced, faceTo, canFace, VIEWS, GATESTYLE } from './facing.js';

export const CG = 240;
const SIZE = { camp: [26, 22], village: [42, 34], town: [64, 54], metro: [96, 80] };
const PLACE = { camp: 'Lager', village: 'Dorf', town: 'Stadt', metro: 'Metropole' };
const DOWN = { metro: 'town', town: 'village', village: 'camp', camp: null };
const PW = { camp: 5, village: 7, town: 11, metro: 15 }, PH = { camp: 4, village: 6, town: 9, metro: 11 };
// Biom → Kulturen mit Gewicht
const CULT = {
  meadow: [['meadowfolk', 5], ['marble', 2], ['lightcity', 0.5]], flowers: [['meadowfolk', 3], ['marble', 3], ['painters', 1]],
  birch: [['meadowfolk', 3], ['lightcity', 0.8], ['clockwork', 1]], forest: [['meadowfolk', 3], ['clockwork', 1.5]],
  autumn: [['meadowfolk', 2], ['clockwork', 2]], cherry: [['painters', 2], ['marble', 1.5], ['meadowfolk', 1]],
  wisteria: [['painters', 3], ['marble', 1]], taiga: [['frost', 3], ['clockwork', 1], ['stoneclan', 1]], snow: [['frost', 1]],
  desert: [['nomads', 3], ['frontier', 2]], savanna: [['frontier', 3], ['nomads', 2], ['stoneclan', 2]],
  highland: [['stoneclan', 3], ['nomads', 1.5], ['lightcity', 0.8], ['clockwork', 1]],
  jungle: [['woodfolk', 1]], swamp: [['woodfolk', 2], ['void', 1]], shroom: [['woodfolk', 1]], ancient: [['woodfolk', 1], ['stoneclan', 1]],
  mystic: [['stars', 2], ['painters', 1]], basalt: [['void', 1]], beach: [['marble', 2], ['frontier', 0.5]],
};
const CLS = { stoneclan: ['camp', 'camp', 'village'], nomads: ['camp', 'village', 'village'], void: ['camp'], frost: ['village'], woodfolk: ['village'],
  painters: ['village', 'village', 'town'], stars: ['village'], frontier: ['village', 'town', 'town'], clockwork: ['village', 'town', 'town'],
  meadowfolk: ['village', 'village', 'town', 'town', 'metro'], marble: ['village', 'town', 'town', 'metro'], lightcity: ['town'] };
const HUTS = new Set(['stoneclan', 'nomads', 'void']), WALLED = new Set(['meadowfolk', 'marble', 'clockwork']);
const RAINBOW = [64, 68, 72, 76, 80, 84, 88, 92, 32, 36, 40, 44, 48, 52, 56, 60];
// Materialsatz: wall (gemischt), corner, win (0 = keine Fenster), floor, temple (Tempelboden), road (Dorf), roadT (Stadt), lane, plaza, ring (Platzrand), cwall/tower (Stadtmauer), moss
const MAT = {
  meadowfolk: { wall: [6289, 6289, 6289, 3], corner: 7, win: 102, floor: 9, temple: 101, road: 29, roadT: 7071, lane: 29, plaza: 101, ring: 3, cwall: 3, tower: 101, moss: 30 },
  marble: { wall: [149], corner: 408, win: 0, floor: 6560, temple: 6558, road: 409, roadT: 409, lane: 409, plaza: 6560, ring: 6559, cwall: 149, tower: 408 },
  frontier: { wall: [9, 9, 9, 6288], corner: 7, win: 102, floor: 9, temple: 9, road: 10504, roadT: 10504, lane: 10504, plaza: 10603, ring: 9 },
  lightcity: { wall: [10701], corner: 10702, win: 102, floor: 10701, temple: 10703, road: 15, roadT: 15, lane: 15, plaza: 10701, ring: 10702, bridge: 10703 },
  nomads: { lane: 6256, road: 6256, plaza: 6256, ring: 6256, rug: [212, 219, 214, 104] },
  stoneclan: { wall: [3, 3, 30], corner: 31, win: 0, floor: 7908, temple: 7908, lane: 6256, road: 6256, plaza: 6256, ring: 3, moss: 30 },
  void: { lane: 19, road: 19, plaza: 152, ring: 23 },
  frost: { wall: [255], corner: 250, win: 254, floor: 9, temple: 7800, road: 252, lane: 252, plaza: 7800, ring: 7800 },
  woodfolk: { wall: [9], corner: 682, win: 0, floor: 9, temple: 9, road: 676, lane: 676, plaza: 9, ring: 682 },
  clockwork: { wall: [101, 101, 4], corner: 5, win: 102, floor: 101, temple: 4, road: 101, roadT: 101, lane: 29, plaza: 4, ring: 5, cwall: 101, tower: 4 },
  painters: { wall: 'rainbow', corner: 9, win: 102, floor: 9, temple: 6290, road: 29, lane: 29, plaza: 6290, ring: 6290 },
  stars: { wall: [147], corner: 101, win: 102, floor: 147, temple: 101, road: 29, lane: 29, plaza: 147, ring: 101 },
};
// Bausatz: abstrakte Teile → Objekte der Kultur (DECO-, OBJ- oder ID-Schlüssel)
const K0 = { bed: ['BED'], table: ['DESK'], chair: ['CHAIR'], shelf: ['SHELF'], store: ['BARREL', 'CRATE'], light: ['torch'], hearth: ['HEARTH'], anvil: ['ANVIL'],
  forge: ['furnace'], brew: ['CAULDRON'], deco: ['POT', 'PTREE'], lamp: ['LAMP'], stall: ['STALL'], land: ['WELL'], seat: ['bench'], tavern: ['DESK'], counter: ['DESK'],
  idol: ['STATUE'], craft: ['table'] };
const KIT = {
  meadowfolk: { bed: ['canopyBed', 'canopyBed', 'BED'], tavern: ['tavernTable'], counter: ['tavernTable'], shelf: ['bookshelfM'], anvil: ['anvilM'], lamp: ['streetLantern'],
    stall: ['marketStall'], land: ['roofedWell'], craft: ['feltLoom', 'table'] },
  marble: { seat: ['marbleBench'], shelf: ['scrollShelf'], store: ['amphoraRack', 'amphoraRack', 'BARREL'], light: ['bronzeBowl'], lamp: ['bronzeBowl'],
    deco: ['olivePlanter', 'POT'], idol: ['laurelStatue'], land: ['shellFountain'], craft: ['amphoraRack', 'table'] },
  frontier: { bed: ['ironBed'], hearth: ['ironStove'], counter: ['saloonCounter'], store: ['wheelCrates', 'BARREL', 'CRATE'], lamp: ['postLantern'], light: ['postLantern'],
    land: ['windPump'], seat: ['hitchTrough'] },
  lightcity: { bed: ['sleepCapsule'], table: ['glowTable'], chair: [], tavern: ['glowTable'], counter: ['holoTerminal'], shelf: ['holoTerminal'], craft: ['holoTerminal', 'helperBot'],
    store: ['CRATE', 'helperBot'], deco: ['hydroTower'], lamp: ['lightPylon'], light: ['lightPylon'], land: ['solarTree'], hearth: [], forge: ['holoTerminal'],
    anvil: ['helperBot'], idol: ['teleportPad'], seat: ['glowTable'], brew: ['hydroTower'], stall: ['holoTerminal', 'hydroTower'] },
  nomads: { bed: ['feltChest'], table: ['teaTable'], craft: ['feltLoom'], store: ['feltChest', 'saddleStand'], brew: ['cauldronTripod'], hearth: ['cauldronTripod'], land: ['ribbonPole'], lamp: ['torch'] },
  stoneclan: { bed: ['furBed'], table: ['stoneTable'], chair: [], craft: ['flintBench', 'hideRack'], store: ['CRATE'], hearth: ['firePit'], light: ['torch'], lamp: ['firePit'],
    land: ['bearStone'], idol: ['paintStone'], shelf: ['hideRack'], seat: ['stoneTable'], deco: ['paintStone'] },
  void: { lamp: ['BRAZIER'], land: ['CAMPFIRE'] },
  frost: { land: ['HEARTH'], light: ['HEARTH'] }, woodfolk: { land: ['BIGSHROOM'], lamp: ['torch'] }, clockwork: { land: ['BELL'] },
  painters: { land: ['PAINTSTONE'], lamp: ['torch'], idol: ['PAINTSTONE'] }, stars: { land: ['STARALTAR'], lamp: ['BRAZIER'], idol: ['MONOLITH'] },
};
const kit = (civ, k) => (KIT[civ] && KIT[civ][k]) || K0[k] || [];
// Einrichtung je Funktion: @ = Rückwand Mitte, * = frei im Raum, sonst an einer Wand
const FN = {
  home: ['bed@', 'store', 'table', 'chair', 'light', 'deco'],
  elder: ['bed@', 'shelf', 'table*', 'chair', 'chair', 'store', 'light', 'deco', 'chest'],
  smith: ['anvil*', 'forge', 'store', 'store', 'hearth', 'table'],
  tavern: ['counter@', 'tavern*', 'tavern*', 'tavern*', 'tavern*', 'store', 'store', 'hearth', 'light'],
  temple: ['idol@', 'seat*', 'seat*', 'seat*', 'light', 'light', 'deco', 'deco'],
  library: ['shelf', 'shelf', 'shelf', 'shelf', 'shelf', 'table*', 'chair', 'light'],
  bakery: ['hearth@', 'brew', 'store', 'table', 'store', 'light'],
  craft: ['craft@', 'craft', 'store', 'table', 'store', 'light'],
  guard: ['bed', 'store', 'table', 'light', 'chest'],
  hall: ['idol@', 'seat*', 'seat*', 'shelf', 'shelf', 'store', 'light', 'light', 'deco', 'deco', 'chest'],
};
// Raumregeln (Innenarchitektur): [Teil, Platzierung(en) mit | als Ausweichregel, Raum (priv = hinterer Raum), Anzahl/Bedingung]
//  back = Rückwand gegenüber dem Eingang · backCorner/frontCorner/corner = Ecken · side = Seitenwand · mid = frei im Raum mit Abstand
//  run#i = Reihe an der Wand neben Teil i · beside#i = an der Wand neben Teil i · flank#i = links/rechts von Teil i · mid~i = frei nahe Teil i
//  pews = Bankreihen beiderseits des Mittelgangs
const TPL = {
  home: [['bed', 'backCorner|back', 'priv'], ['store', 'beside#0|backCorner', 'priv'], ['light', 'flank#0|corner', 'priv'], ['table', 'mid', 'pub'], ['chair', 'flank#3'], ['chair', 'flank#3'], ['hearth', 'side', 'pub', 'big'], ['deco', 'frontCorner', 'pub']],
  elder: [['bed', 'backCorner|back', 'priv'], ['chest', 'beside#0|backCorner', 'priv'], ['shelf', 'side', 'pub'], ['shelf', 'run#2'], ['table', 'mid', 'pub'], ['chair', 'flank#4'], ['chair', 'flank#4'], ['light', 'frontCorner|corner', 'pub'], ['deco', 'frontCorner', 'pub']],
  smith: [['forge', 'back'], ['anvil', 'mid~0|side'], ['store', 'backCorner'], ['store', 'run#2'], ['hearth', 'side'], ['table', 'side'], ['light', 'flank#0|corner']],
  tavern: [['counter', 'back'], ['store', 'flank#0|backCorner'], ['store', 'flank#0|run#1'], ['tavern', 'mid'], ['chair', 'flank#3'], ['tavern', 'mid'], ['chair', 'flank#5'], ['tavern', 'mid'], ['chair', 'flank#7'], ['hearth', 'side'], ['light', 'frontCorner|corner'], ['light', 'frontCorner|corner']],
  temple: [['idol', 'back'], ['light', 'flank#0'], ['light', 'flank#0'], ['seat', 'pews', null, 6], ['deco', 'frontCorner'], ['deco', 'frontCorner']],
  library: [['shelf', 'side'], ['shelf', 'run#0'], ['shelf', 'run#1'], ['shelf', 'side'], ['shelf', 'run#3'], ['table', 'mid'], ['chair', 'flank#5'], ['light', 'back|corner'], ['deco', 'frontCorner']],
  bakery: [['hearth', 'back'], ['brew', 'flank#0|backCorner'], ['store', 'backCorner'], ['store', 'run#2'], ['table', 'side'], ['light', 'frontCorner|corner']],
  craft: [['craft', 'back'], ['craft', 'flank#0|side'], ['store', 'backCorner'], ['store', 'run#2'], ['table', 'mid'], ['chair', 'flank#4'], ['light', 'frontCorner|corner']],
  guard: [['bed', 'backCorner|back'], ['chest', 'beside#0|corner'], ['store', 'frontCorner|corner'], ['table', 'side'], ['light', 'corner']],
  hall: [['idol', 'back'], ['light', 'flank#0'], ['light', 'flank#0'], ['seat', 'pews', null, 6], ['shelf', 'side'], ['shelf', 'run#4'], ['chest', 'backCorner'], ['deco', 'frontCorner'], ['deco', 'frontCorner']],
};
// Obergeschosse: Eingang ist die Treppe
const UPTPL = {
  home: [['bed', 'backCorner|back'], ['store', 'beside#0|corner'], ['shelf', 'side'], ['light', 'flank#0|corner'], ['deco', 'frontCorner']],
  elder: [['bed', 'backCorner|back'], ['chest', 'beside#0|corner'], ['shelf', 'side'], ['shelf', 'run#2'], ['table', 'mid'], ['chair', 'flank#4'], ['light', 'corner']],
  tavern: [['bed', 'backCorner|back'], ['bed', 'backCorner|side'], ['bed', 'side'], ['store', 'beside#0|corner'], ['light', 'corner'], ['deco', 'frontCorner']],
  library: [['shelf', 'side'], ['shelf', 'run#0'], ['shelf', 'side'], ['shelf', 'run#2'], ['shelf', 'back'], ['table', 'mid'], ['chair', 'flank#5'], ['light', 'corner']],
  store: [['store', 'backCorner'], ['store', 'run#0'], ['store', 'run#1'], ['store', 'corner'], ['table', 'side'], ['light', 'corner']],
  guard: [['bed', 'backCorner|back'], ['bed', 'corner'], ['chest', 'beside#0|corner'], ['store', 'corner'], ['light', 'corner']],
  hall: [['shelf', 'side'], ['shelf', 'run#0'], ['table', 'mid'], ['chair', 'flank#2'], ['chair', 'flank#2'], ['chest', 'backCorner'], ['light', 'corner'], ['deco', 'frontCorner']],
};
UPTPL.smith = UPTPL.bakery = UPTPL.craft = UPTPL.store;
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// Möbliert einen Grundriss in Haus-Koordinaten (u, v). o: cells (Innenfelder), isWall, isWin (Feld vor einem Fenster), entry, gap (Durchgang der Trennwand),
// reserved (frei zu haltende Felder), tpl, rng, resolve(kind) → [id, aux] | null, canBlock(key) (Erreichbarkeit bleibt?), put(u, v, id, aux), scr(u, v) → Weltfeld
function furnish(o) {
  const { cells, isWall, isWin, entry, gap, rng, resolve, canBlock, put, scr } = o, off = o.stair ? 1 : 0, tpl = (o.stair ? [['stairUp', 'side|back|corner']] : []).concat(o.tpl);
  const K = (u, v) => u + ',' + v, inS = new Set(cells.map(([u, v]) => K(u, v))), taken = new Set(o.reserved || []), items = [];
  // Räume: an der Durchgangszelle der Trennwand getrennt
  const roomOf = new Map(), rooms = [];
  const fill = st => { const id = rooms.length, L = [st], q = [st]; roomOf.set(K(...st), id);
    while (q.length) { const [u, v] = q.pop(); for (const [a, b] of N4) { const k2 = K(u + a, v + b); if (inS.has(k2) && !roomOf.has(k2) && !(gap && u + a === gap[0] && v + b === gap[1])) { roomOf.set(k2, id); L.push([u + a, v + b]); q.push([u + a, v + b]); } } }
    rooms.push({ cells: L, entry: st }); };
  if (!inS.has(K(...entry))) return { items, stair: null, free: cells };
  fill(entry);
  if (gap && inS.has(K(...gap))) { roomOf.set(K(...gap), 0); rooms[0].cells.push(gap); taken.add(K(...gap)); for (const [a, b] of N4) { const n = [gap[0] + a, gap[1] + b]; if (inS.has(K(...n)) && !roomOf.has(K(...n))) { fill(n); taken.add(K(...n)); } } }
  for (const R of rooms) {
    const d = new Map([[K(...R.entry), 0]]), q = [R.entry], ri = roomOf.get(K(...R.entry));
    for (let i = 0; i < q.length; i++) { const [u, v] = q[i]; for (const [a, b] of N4) { const k2 = K(u + a, v + b); if (roomOf.get(k2) === ri && !d.has(k2)) { d.set(k2, d.get(K(u, v)) + 1); q.push([u + a, v + b]); } } }
    R.d = d; R.dmax = Math.max(1, ...d.values()); let cx = 0, cy = 0; for (const [u, v] of R.cells) { cx += u; cy += v; } cx /= R.cells.length; cy /= R.cells.length;
    const dx = cx - R.entry[0], dy = cy - R.entry[1], l = Math.hypot(dx, dy) || 1; R.dir = [dx / l, dy / l]; R.c = [cx, cy];
  }
  const wallN = (u, v) => N4.reduce((n, [a, b]) => n + (isWall(u + a, v + b) ? 1 : 0), 0), wallD = (u, v) => N4.reduce((m, [a, b], i) => m | (isWall(u + a, v + b) ? 1 << i : 0), 0);
  const lat = (R, u, v) => Math.abs((u - R.entry[0]) * R.dir[1] - (v - R.entry[1]) * R.dir[0]);
  const near = (u, v, r = 1) => items.some(it => Math.max(Math.abs(it.u - u), Math.abs(it.v - v)) <= r);
  const adj = (it, u, v) => it && Math.abs(it.u - u) + Math.abs(it.v - v) === 1;
  // Blickrichtung (facing.js): Möbel an der Wand schauen von ihr weg in den Raum. Nur Richtungen, für die es ein Bild gibt; Nordwand (Blick nach Süden) zuerst
  const WALLM = new Set(['back', 'backCorner', 'frontCorner', 'corner', 'side', 'run', 'beside']);
  const wallFace = (u, v, nm) => { const [X, Y] = scr(u, v); let best = null, bs = -1;
    for (const [a, b] of N4) { if (!isWall(u + a, v + b)) continue; const [X2, Y2] = scr(u + a, v + b), f = (faceTo(X2 - X, Y2 - Y) + 2) & 3; if (!canFace(nm, f)) continue; const s = f === FS ? 3 : f === FNORD ? 1 : 2; if (s > bs) { bs = s; best = f; } }
    return best; };
  // Stühle zum Tisch, Bänke zum Altar (Richtung Eingang → Rückwand)
  const lookAt = (R, mode, ref, u, v) => { const [X, Y] = scr(u, v);
    if (mode === 'flank' && ref) { const [X0, Y0] = scr(ref.u, ref.v); return faceTo(X0 - X, Y0 - Y); }
    if (mode === 'pews') { const [X1, Y1] = scr(u + R.dir[0], v + R.dir[1]); return faceTo(X1 - X, Y1 - Y); }
    return null; };
  // Laufweg vom Eingang zu einem Feld (kürzester Weg im Raum) freihalten
  const keepPath = (R, tu, tv) => { const prev = new Map([[K(...R.entry), null]]), q = [R.entry], ri = roomOf.get(K(...R.entry));
    for (let i = 0; i < q.length; i++) { const [u, v] = q[i]; if (u === tu && v === tv) break; for (const [a, b] of N4) { const k2 = K(u + a, v + b); if (roomOf.get(k2) === ri && !prev.has(k2) && !items.some(it => it.u === u + a && it.v === v + b)) { prev.set(k2, K(u, v)); q.push([u + a, v + b]); } } }
    let c = prev.has(K(tu, tv)) ? K(tu, tv) : null; while (c) { taken.add(c); c = prev.get(c); } };
  if (rooms[1]) keepPath(rooms[0], gap[0], gap[1]);
  const total = cells.length; let used = 0, stair = null;
  for (let si = 0; si < tpl.length; si++) { const [kind, modes, rk, extra] = tpl[si];
    if (used > total * 0.42 && kind !== 'stairUp') break;
    const R = rk === 'priv' && rooms[1] ? rooms[1] : rooms[0];
    if (extra === 'big' && R.cells.length < 20) continue;
    const isStair = kind === 'stairUp', got = isStair ? [OBJ.STAIR_UP, 0] : resolve(kind); if (!got) continue;
    const tn = !isStair && vname(got[0]);
    const n = typeof extra === 'number' ? extra : 1; let placedHere = 0;
    for (const mode0 of modes.split('|')) {
      if (placedHere >= n) break;
      const [mode, refS] = mode0.split(/[#~]/), ref = refS != null ? items.find(it => it.i === +refS) : null;
      if (refS != null && !ref) continue;
      const C = [];
      for (const [u, v] of R.cells) {
        const key = K(u, v); if (taken.has(key) || roomOf.get(key) !== roomOf.get(K(...R.entry))) continue;
        const dd = R.d.get(key) ?? 0, wn = wallN(u, v), win = isWin(u, v) ? 1 : 0; let sc = null;
        if (mode === 'back') { if (wn >= 1 && dd >= 1) sc = dd * 2 - lat(R, u, v) * 0.8 - (wn >= 2 ? 1.5 : 0) - win * 2; }
        else if (mode === 'backCorner') { if (wn >= 2 && dd >= 1) sc = dd * 2 - win; }
        else if (mode === 'frontCorner') { if (wn >= 2 && dd >= 2) sc = -dd * 2 - win * 0.5; }
        else if (mode === 'corner') { if (wn >= 2 && dd >= 2) sc = dd - win; }
        else if (mode === 'side') { if (wn === 1 && dd >= 1) sc = lat(R, u, v) * 1.5 - Math.abs(dd - R.dmax / 2) - win * 2; }
        else if (mode === 'run' || mode === 'beside') { if (wn >= 1 && adj(ref, u, v) && (mode === 'beside' || (wallD(u, v) & wallD(ref.u, ref.v)))) sc = dd - win * 2; }
        else if (mode === 'flank') { if (adj(ref, u, v)) { const [X0, Y0] = scr(ref.u, ref.v), [X1, Y1] = scr(u, v); sc = (Y0 === Y1 ? 3 : 0) - (X1 < X0 ? 0.1 : 0); } }
        else if (mode === 'mid') { if (wn === 0 && !near(u, v) && dd >= 2) sc = ref ? -Math.hypot(u - ref.u, v - ref.v) * 1.5 : -Math.hypot(u - R.c[0], v - R.c[1]); }
        else if (mode === 'pews') { const la = lat(R, u, v); if (wn === 0 && la >= 0.8 && la <= 2.6 && dd >= 2 && dd <= R.dmax - 2 && dd % 2 === 0) sc = dd * 3 - la; }
        if (sc == null) continue;
        if (tn && WALLM.has(mode) && wallFace(u, v, tn) == null) continue;
        if (tn && (mode === 'flank' || mode === 'pews')) { const f = lookAt(R, mode, ref, u, v); if (f != null && !canFace(tn, f)) continue; }
        if (isStair) { const nb = N4.map(([a, b]) => [u + a, v + b]).filter(([a, b]) => roomOf.get(K(a, b)) === roomOf.get(key) && !taken.has(K(a, b)) && !isWall(a, b)); if (!nb.length) continue;
          const [X, Y] = scr(u, v), southN = nb.find(([a, b]) => { const [X2, Y2] = scr(a, b); return X2 === X && Y2 === Y + 1; }); if (southN) sc += 4; }
        C.push([u, v, sc + rng() * 0.3]);
      }
      C.sort((a, b) => b[2] - a[2]);
      for (const [u, v] of C) {
        if (placedHere >= n) break;
        const key = K(u, v); if (taken.has(key)) continue;
        let acc = null;
        if (isStair) { const [X, Y] = scr(u, v), nb = N4.map(([a, b]) => [u + a, v + b]).filter(([a, b]) => roomOf.get(K(a, b)) === roomOf.get(key) && !taken.has(K(a, b)) && !isWall(a, b));
          acc = nb.find(([a, b]) => { const [X2, Y2] = scr(a, b); return X2 === X && Y2 === Y + 1; }) || nb[0]; if (!acc) continue; }
        if (!canBlock(key)) continue;
        let aux = got[1];
        if (tn) { const f = WALLM.has(mode) ? wallFace(u, v, tn) : lookAt(R, mode, ref, u, v); if (f != null) aux = faced(aux, f); }
        if (isStair) { const [X, Y] = scr(u, v), [X2, Y2] = scr(acc[0], acc[1]); aux = DIRS.findIndex(([a, b]) => a === X2 - X && b === Y2 - Y); stair = { u, v, au: acc[0], av: acc[1], aux }; taken.add(K(...acc)); keepPath(R, acc[0], acc[1]); }
        put(u, v, got[0], aux); taken.add(key); used++; placedHere++;
        const it = { i: si - off, kind, u, v }; items.push(it);
        if (mode === 'back' || (items.length === 1 && !isStair)) { const fr = N4.map(([a, b]) => [u + a, v + b]).filter(([a, b]) => roomOf.get(K(a, b)) === roomOf.get(key)).sort((p, q) => (R.d.get(K(...p)) ?? 99) - (R.d.get(K(...q)) ?? 99))[0]; if (fr) keepPath(R, fr[0], fr[1]); }
      }
    }
  }
  return { items, stair, free: cells.filter(([u, v]) => !taken.has(K(u, v)) && !items.some(it => it.u === u && it.v === v)) };
}
const ROLEOF = { elder: 'elder', smith: 'smith', tavern: 'trader', temple: 'priestess', library: 'scholar', bakery: 'baker', craft: 'trader', guard: 'guard', hall: 'knight' };
const BSZ = { home: [[5, 5], [6, 5], [7, 5], [6, 6], [7, 6]], elder: [[8, 6], [9, 7]], smith: [[7, 5], [8, 6]], tavern: [[9, 7], [10, 7], [11, 8]],
  temple: [[9, 9], [11, 9], [11, 11]], library: [[8, 6], [9, 7]], bakery: [[6, 5], [7, 6]], craft: [[7, 5], [7, 6]], guard: [[5, 5]], hall: [[13, 11], [15, 11]] };
const TREES = { meadowfolk: ['oak', 'appleoak', 'birchT'], marble: ['appleoak', 'cherryT'], frontier: ['cactusT', 'deadT'], lightcity: ['birchT', 'cherryT'], frost: ['firSnow'],
  woodfolk: ['jungleT'], painters: ['cherryT', 'wisteriaT'], stars: ['mysticT'], clockwork: ['mapleR', 'oak'], stoneclan: ['acaciaT'], nomads: ['acaciaT'], void: ['deadT'] };
const FLORA = { meadowfolk: ['tulipO', 'poppy', 'daisy', 'cornflower'], marble: ['lavender', 'roseBush', 'tulipP'], frontier: ['deadShrub', 'aloe', 'tumbleweed'],
  lightcity: ['hydrangea', 'lavender', 'clover'], frost: ['snowdropF', 'iceGrassF'], woodfolk: ['fernF', 'glowShroomF', 'brownShroom'], painters: ['tulipP', 'hydrangea', 'lavender', 'sunflower'],
  stars: ['glowMossF', 'cornflower'], clockwork: ['poppy', 'daisy'], stoneclan: ['tallGrassF', 'deadShrub', 'tallGrassF'], nomads: ['tumbleweed', 'deadShrub', 'aloe'], void: ['deadShrub', 'deadShrub', 'bones'] };
const CROPS = { meadowfolk: [510, 470, 513], marble: [489, 510], painters: [118, 489], woodfolk: [135], clockwork: [510, 470], frontier: [510] };
const GRASSY = new Set(['meadow', 'flowers', 'birch', 'forest', 'autumn', 'cherry', 'wisteria', 'taiga', 'highland', 'mystic', 'ancient', 'savanna']);
// Zellarten im Plan
const FREE = 0, ROAD = 1, PLAZA = 2, BLD = 3, WALL = 4, GARD = 5, FIELD = 6, WATER = 7, YARD = 9, GATE = 10, TOWER = 11;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const res = k => typeof k === 'number' ? k : DECO[k] || OBJ[k] || ID[k] || 0;
// Requisiten mit Blickrichtung (facing.js): Nummer → Name
let VID = null;
const vname = id => { if (!VID) VID = new Map(Object.keys(VIEWS).map(k => [res(k), k])); return VID.get(id); };
const pickA = (a, rng) => a[(rng() * a.length) | 0];
function pickW(list, rng) { if (!list) return null; let t = 0; for (const e of list) t += e[1]; let q = rng() * t; for (const [k, wt] of list) { if (q < wt) return k; q -= wt; } return list[0][0]; }
function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

let CC = new Map();
export function clearCities() { CC = new Map(); }
export function cityAt(gx, gy) {
  const k = gx + ',' + gy; if (CC.has(k)) return CC.get(k);
  CC.set(k, null); let c = null;
  try { c = makeCity(gx, gy); } catch (e) { console.error('Stadt', k, e); }
  CC.set(k, c); return c;
}
// Siedlungen (samt ihrer Viertel) nahe einem Punkt – für structuresNear
export function citiesNear(x, y) {
  const gx = Math.floor(x / CG), gy = Math.floor(y / CG), out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const c = cityAt(gx + dx, gy + dy); if (!c) continue;
    if (x < c.x0 - 70 || y < c.y0 - 70 || x > c.x0 + c.w + 70 || y > c.y0 + c.h + 70) continue;
    out.push(c); for (const q of c.subs) out.push(q);
  }
  return out;
}
export function cityCovers(x, y, m = 0) {
  const gx = Math.floor(x / CG), gy = Math.floor(y / CG);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = cityAt(gx + dx, gy + dy); if (c && x >= c.x0 - m && y >= c.y0 - m && x < c.x0 + c.w + m && y < c.y0 + c.h + m) return true; }
  return false;
}

function site(cx, cy, w, h, maxWet) {
  const x0 = cx - (w >> 1), y0 = cy - (h >> 1), H = new Int32Array(16);
  const tot = Math.ceil((w + 4) / 4) * Math.ceil((h + 4) / 4); let n = 0, wet = 0;
  for (let y = y0 - 2; y < y0 + h + 2; y += 4) for (let x = x0 - 2; x < x0 + w + 2; x += 4) {
    const o = surf(x, y); n++;
    if (o.bi === 'ocean' || o.bi === 'mountain') return null;
    if (o.water) { if (++wet > tot * maxWet) return null; continue; }
    H[o.h & 15]++;
  }
  let H0 = 0; for (let i = 1; i < 16; i++) if (H[i] > H[H0]) H0 = i;
  return H[H0] >= (n - wet) * 0.72 ? { H0 } : null;
}
// Startdorf Lichtungshain: immer ein Wiesenvolk-Dorf vom Stadtplaner (Dächer, Gärten, Werkstätten), Ansel steht am Wegstein
function startCity() {
  const rng = mulberry(((W.seed * 7919) >>> 0) ^ 0x5eed), [w, h] = SIZE.village, cx = 22, cy = 4, o = surf(cx, cy);
  const c = build(0, 0, cx, cy, w, h, 'village', 'meadowfolk', o.bi === 'ocean' || o.bi === 'beach' ? 'meadow' : o.bi, Math.max(1, o.h & 15), rng);
  c.start = 1; c.name = 'Lichtungshain';
  for (const q of c.subs) { q.start = 1; for (const e of q.ents) if (e.role === 'elder') e.role = 'scholar'; } // Ansel ist der einzige Älteste; das Ältestenhaus beherbergt einen Gelehrten
  if (c.wp) { const [wx, wy] = c.wp; c.subs.push({ type: 'quarter', sub: 1, start: 1, id: c.id + ':ansel', x0: wx - 13, y0: wy - 13, w: 26, h: 26, put: [], L: 0, civ: 'meadowfolk', gx: 999001, gy: 0,
    ents: [{ k: 'npc', x: wx + 1, y: wy + 1, civ: 'meadowfolk', role: 'elder' }] }); }
  return c;
}
function makeCity(gx, gy) {
  if (gx === 0 && gy === 0) return startCity();
  const s = W.seed; if (hash(gx, gy, s + 501) < 0.3) return null;
  const rng = mulberry((hash(gx, gy, s + 502) * 4294967296) >>> 0), ox = gx * CG, oy = gy * CG;
  for (let t = 0; t < 5; t++) {
    const cx = ox + 60 + ((rng() * (CG - 120)) | 0), cy = oy + 52 + ((rng() * (CG - 104)) | 0), far = Math.hypot(cx, cy);
    if (far < 190) continue;
    const o = surf(cx, cy); if (o.water) continue;
    const civ = pickW(CULT[o.bi], rng); if (!civ) continue;
    let cls = pickA(CLS[civ], rng);
    if (cls === 'metro' && (far < 700 || rng() < 0.5)) cls = 'town';
    while (cls) {
      const [w, h] = SIZE[cls], si = site(cx, cy, w, h, cls === 'camp' ? 0.04 : 0.1);
      if (si) return build(gx, gy, cx, cy, w, h, cls, civ, o.bi, si.H0, rng);
      cls = DOWN[cls]; if (cls === 'camp' && !HUTS.has(civ)) cls = null;
    }
  }
  return null;
}

function build(gx, gy, cx, cy, w, h, cls, civ, bi, H0, rng) {
  const x0 = cx - (w >> 1), y0 = cy - (h >> 1), N = w * h, s = W.seed, M = MAT[civ] || MAT.meadowfolk, big = cls === 'town' || cls === 'metro';
  const g = new Uint8Array(N), F = new Int32Array(N).fill(-1), B = new Int32Array(N), A = new Int32Array(N), GF = new Uint8Array(N);
  const mx = w >> 1, my = h >> 1, I = (x, y) => y * w + x, inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h, at = (x, y) => inb(x, y) ? g[I(x, y)] : 255;
  const ents = [], exits = [], lampAt = [], gates = [], extra = [];
  let wpx = mx, wpy = my + 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (surf(x0 + x, y0 + y).water) g[I(x, y)] = WATER;
  const huts = HUTS.has(civ), walled = big && WALLED.has(civ), E = cls === 'camp' ? 2 : cls === 'village' ? 3 : 8;
  const oct = (x, y, a, b, c, d, ch) => x >= a && y >= b && x <= c && y <= d && Math.min(x - a, c - x) + Math.min(y - b, d - y) >= ch;
  const outerIn = (x, y) => oct(x, y, E, E, w - 1 - E, h - 1 - E, walled ? 5 : 0);
  const REG = (x, y) => outerIn(x, y) && at(x, y) !== WALL && at(x, y) !== TOWER;
  const putObj = (x, y, k, aux = 0, okT = [PLAZA, FREE, YARD]) => { if (!inb(x, y)) return false; const i = I(x, y); if (B[i] || !okT.includes(g[i])) return false; const id = res(k); if (!id) return false; B[i] = id; A[i] = aux; return true; };
  const npc = (x, y, role, o = {}) => ents.push({ k: 'npc', x: x0 + x, y: y0 + y, civ, role: role || pickA(CIVS[civ]?.roles || ['farmer'], rng), ...o });

  // ---- Mauern
  const wallCells = [];
  const ringWall = inF => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!inF(x, y) || (inF(x + 1, y) && inF(x - 1, y) && inF(x, y + 1) && inF(x, y - 1))) continue; const i = I(x, y); if (g[i] === WATER) continue; g[i] = WALL; B[i] = M.cwall; F[i] = M.lane; wallCells.push([x, y]); } };
  let coreIn = null;
  if (walled) { ringWall(outerIn); if (cls === 'metro') { coreIn = (x, y) => oct(x, y, mx - 19, my - 14, mx + 19, my + 14, 3); ringWall(coreIn); } }
  // ---- Platz
  const pw = PW[cls], ph = PH[cls];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - mx) / (pw / 2 + 0.3), dy = (y - my) / (ph / 2 + 0.3); if (dx ** 4 + dy ** 4 <= 1 && g[I(x, y)] !== WATER) { g[I(x, y)] = PLAZA; F[I(x, y)] = M.plaza; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[I(x, y)] === PLAZA && DIRS.some(([a, b]) => at(x + a, y + b) !== PLAZA)) F[I(x, y)] = M.ring;
  // ---- Straßen
  const road = (x, y, f) => { if (!inb(x, y)) return; const i = I(x, y), t = g[i]; if (t === PLAZA || t === BLD || t === GATE) return;
    if (t === WALL || t === TOWER) { g[i] = GATE; B[i] = 0; F[i] = f; gates.push([x, y]); return; }
    g[i] = ROAD; F[i] = t === WATER ? (M.bridge || 9) : f; };
  let dirs;
  if (civ === 'frontier') dirs = [1, 3, ...(rng() < 0.7 ? [0] : []), ...(rng() < 0.5 ? [2] : [])];
  else if (big) dirs = [0, 1, 2, 3];
  else dirs = shuffle([0, 1, 2, 3], rng).slice(0, (huts && cls === 'camp' ? 1 : 2) + (rng() < 0.6) + (rng() < 0.35));
  const amp0 = { camp: 5, village: 4, town: 2, metro: 1.2 }[cls], wd0 = { camp: 1, village: 1, town: 2, metro: 3 }[cls], mainF = big ? M.roadT || M.road : M.road;
  for (const d of dirs) {
    const [dx, dy] = DIRS[d], px = -dy, py = dx, k = d * 7.31 + gx * 3.7 + gy * 1.3, wide = civ === 'frontier' && (d === 1 || d === 3);
    const wd = wide ? 3 : wd0, amp = wide ? 0.8 : amp0, n0 = fbm(0, k, s + 611, 2) * amp; let off = 0, last = null;
    for (let i = 0; ; i++) {
      const bx = mx + dx * i, by = my + dy * i; if (bx < 0 || by < 0 || bx >= w || by >= h) break;
      const tgt = Math.round(fbm(i / 14, k, s + 611, 2) * amp - n0), prev = off; if (tgt > off) off++; else if (tgt < off) off--;
      for (const o of prev !== off ? [prev, off] : [off]) for (let j = 0; j < wd; j++) { const q = o + j - (wd >> 1); road(bx + px * q, by + py * q, huts ? M.lane : mainF); }
      if (i > Math.max(pw, ph) / 2 + 2 && i % 7 === 3) { const sd = ((i / 7) | 0) % 2 ? 1 : -1, q = sd > 0 ? off + wd - (wd >> 1) : off - (wd >> 1) - 1; lampAt.push([bx + px * q, by + py * q]); }
      last = [bx + px * off, by + py * off];
    }
    if (last) exits.push([last[0], last[1], dx, dy]);
  }
  if (walled) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (g[I(x, y)] !== FREE || !REG(x, y)) continue; let nw = false; for (let b = -1; b <= 1 && !nw; b++) for (let a = -1; a <= 1; a++) if (at(x + a, y + b) === WALL) { nw = true; break; } if (nw) road(x, y, M.lane); }
  if (big) { const sp = cls === 'metro' ? 12 : 11;
    for (const vert of [true, false]) for (let k = -6; k <= 6; k++) { if (!k) continue; const base = (vert ? mx : my) + k * sp + ((hash(k, vert ? 1 : 2, s + 640) * 3) | 0) - 1; if (base < 2 || base >= (vert ? w : h) - 2) continue;
      let seg = [], keep = rng() < 0.85; const flush = () => { if (keep && seg.length > 2) for (const [x, y] of seg) road(x, y, M.lane); seg = []; keep = rng() < 0.82; };
      for (let t = 0; t < (vert ? h : w); t++) { const x = vert ? base : t, y = vert ? t : base, c = at(x, y); if (!REG(x, y) || c === PLAZA || c === ROAD || c === GATE) { flush(); continue; } seg.push([x, y]); }
      flush(); } }
  else if (!huts) { const R = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[I(x, y)] === ROAD) R.push([x, y]);
    for (let n = 3 + ((rng() * 3) | 0), t = 0; n > 0 && t < 30 && R.length; t++) { const [x, y] = pickA(R, rng), d = (rng() * 4) | 0, [dx, dy] = DIRS[d]; if (at(x + dx, y + dy) !== FREE) continue;
      const len = 5 + ((rng() * 6) | 0); let ok = 0; for (let i = 1; i <= len; i++) { const X = x + dx * i, Y = y + dy * i; if (at(X, Y) !== FREE || !REG(X, Y)) break; road(X, Y, M.lane); ok++; } if (ok) n--; } }
  // ---- Türme und Tore
  if (walled) {
    for (const [x, y] of gates) for (const [a, b] of DIRS) if (at(x + a, y + b) === WALL) B[I(x + a, y + b)] = M.tower;
    const ang = wallCells.filter(([x, y]) => at(x, y) === WALL && DIRS.some(([a, b]) => !outerIn(x + a, y + b))).map(([x, y]) => [Math.atan2((y - my) * w / h, x - mx), x, y]).sort((a, b) => a[0] - b[0]);
    ang.forEach(([, x, y], i) => { if (i % 12) return; B[I(x, y)] = M.tower; g[I(x, y)] = TOWER;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (inb(X, Y) && !outerIn(X, Y) && g[I(X, Y)] === FREE) { g[I(X, Y)] = TOWER; B[I(X, Y)] = M.tower; F[I(X, Y)] = M.lane; } } });
    const seen = new Set(), dep = (x, y) => (outerIn(x, y) ? 1 : 0) + (coreIn?.(x, y) ? 1 : 0);
    for (const [x, y] of gates) { if (seen.has(x + ',' + y)) continue; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) seen.add((x + a) + ',' + (y + b));
      // Torburg (facing.js): mitten in die Torlücke, Blick nach außen; Süd = Außenseite, Nord = Innenseite, Ost/West = Seitenansicht
      if (GATESTYLE[civ] != null) {
        const cl = gates.filter(([a, b]) => Math.abs(a - x) <= 3 && Math.abs(b - y) <= 3), xs = new Set(cl.map(q => q[0])), ys = new Set(cl.map(q => q[1]));
        const horiz = xs.size > ys.size || (xs.size === ys.size && (at(x - 1, y) === WALL || at(x + 1, y) === WALL));
        cl.sort((p, q) => horiz ? p[0] - q[0] : p[1] - q[1]); const [gx2, gy2] = cl[(cl.length - 1) >> 1], half = cl.length % 2 === 0;
        const f = horiz ? (dep(gx2, gy2 + 3) < dep(gx2, gy2 - 3) ? FS : FNORD) : (dep(gx2 + 3, gy2) < dep(gx2 - 3, gy2) ? FE : FW);
        B[I(gx2, gy2)] = res('gateTower'); A[I(gx2, gy2)] = faced((GATESTYLE[civ] << 3) | (half ? 128 : 0), f);
      }
      if (ents.filter(e => e.role === 'guard').length < (cls === 'metro' ? 3 : 2)) for (const [a, b] of DIRS) { const X = x + a, Y = y + b; if (at(X, Y) === ROAD && coreIn?.(X, Y) !== true && outerIn(X, Y)) { npc(X, Y, 'guard'); break; } } }
  }

  // ---- Gebäude: Bauplatz an der Straße, Grundriss, Wände, Einrichtung
  const blds = [], roofs = [], FLOORS = [];
  function makeBld(fn, x, y, dx, dy, bw, bd, shape, k) {
    const Dx = -dx, Dy = -dy, Px = -Dy, Py = Dx, cell = (u, v) => [x + Px * (u - k) + Dx * v, y + Py * (u - k) + Dy * v];
    const m = new Uint8Array(bw * bd).fill(1), MI = (u, v) => v * bw + u, inM = (u, v) => u >= 0 && v >= 0 && u < bw && v < bd && m[MI(u, v)] === 1;
    if (shape === 'L') { const left = rng() < 0.5, cw = Math.max(2, bw >> 1), cd = Math.max(2, bd >> 1); for (let v = bd - cd; v < bd; v++) for (let u = 0; u < bw; u++) if (left ? u < cw : u >= bw - cw) m[MI(u, v)] = 0; }
    if (shape === 'T') { const a = Math.ceil(bd / 2), sd = Math.max(1, bw >> 2); for (let v = a; v < bd; v++) for (let u = 0; u < bw; u++) if (u < sd || u >= bw - sd) m[MI(u, v)] = 0; }
    if (shape === 'round') for (let v = 0; v < bd; v++) for (let u = 0; u < bw; u++) { const a = (u - (bw - 1) / 2) / (bw / 2), b = (v - (bd - 1) / 2) / (bd / 2); if (a * a + b * b > 1.02) m[MI(u, v)] = 0; }
    if (shape === 'oct') for (const [u, v] of [[0, 0], [bw - 1, 0], [0, bd - 1], [bw - 1, bd - 1]]) m[MI(u, v)] = 0;
    if (shape === 'court') for (let v = 4; v <= bd - 4; v++) for (let u = 3; u <= bw - 4; u++) m[MI(u, v)] = 2;
    const wl = new Uint8Array(bw * bd), out = (u, v) => !(u >= 0 && v >= 0 && u < bw && v < bd) || m[MI(u, v)] === 0;
    for (let v = 0; v < bd; v++) for (let u = 0; u < bw; u++) if (m[MI(u, v)] === 1 && DIRS.some(([a, b]) => !inM(u + a, v + b))) wl[MI(u, v)] = 1;
    wl[MI(k, 0)] = 0; if (shape === 'court') { wl[MI(k, 3)] = 0; wl[MI(k, bd - 3)] = 0; }
    const interior = () => { const L = []; for (let v = 0; v < bd; v++) for (let u = 0; u < bw; u++) if (m[MI(u, v)] === 1 && !wl[MI(u, v)]) L.push([u, v]); return L; };
    const reachFrom = (blocked, start, cellsL) => { const want = new Set(cellsL.map(([u, v]) => u + ',' + v).filter(q => !blocked.has(q))), s0 = start[0] + ',' + start[1]; if (!want.has(s0)) return false;
      const seen = new Set([s0]), q = [start]; while (q.length) { const [u, v] = q.pop(); for (const [a, b] of DIRS) { const key = (u + a) + ',' + (v + b); if (want.has(key) && !seen.has(key)) { seen.add(key); q.push([u + a, v + b]); } } } return seen.size === want.size; };
    const reach = blocked => reachFrom(blocked, [k, 1], interior());
    // Trennwand mit Durchgang (größere Häuser)
    let gapUV = null;
    if ((shape === 'rect' || shape === 'L' || shape === 'T') && fn !== 'guard' && (bw >= 8 || bd >= 7) && rng() < 0.75) {
      const add = []; if (bw >= 8) { let p = 2 + ((rng() * (bw - 4)) | 0); if (Math.abs(p - k) < 2) p = k + (k < bw / 2 ? 2 : -2); for (let v = 1; v < bd - 1; v++) if (m[MI(p, v)] === 1 && !wl[MI(p, v)]) add.push([p, v]); }
      else { const q = 3 + ((rng() * (bd - 5)) | 0); for (let u = 1; u < bw - 1; u++) if (m[MI(u, q)] === 1 && !wl[MI(u, q)]) add.push([u, q]); }
      if (add.length > 2) { const gap = bw >= 8 ? add[1 + ((rng() * (add.length - 2)) | 0)] : add.find(([u]) => u === k) || add[add.length >> 1];
        for (const [u, v] of add) if (u !== gap[0] || v !== gap[1]) wl[MI(u, v)] = 2;
        gapUV = gap; if (!reach(new Set())) { for (const [u, v] of add) wl[MI(u, v)] = 0; gapUV = null; } }
    }
    const wallMat = M.wall === 'rainbow' ? [pickA(RAINBOW, rng)] : M.wall, fl = fn === 'temple' || fn === 'hall' ? M.temple || M.floor : fn === 'tavern' && civ !== 'lightcity' ? 9 : M.floor;
    const winUV = new Set();
    for (let v = -1; v <= bd; v++) for (let u = -1; u <= bw; u++) {
      const [X, Y] = cell(u, v); if (!inb(X, Y)) continue; const i = I(X, Y);
      if (u < 0 || v < 0 || u >= bw || v >= bd || m[MI(u, v)] === 0) { if (g[i] === FREE && v >= 0) g[i] = YARD; continue; }
      g[i] = BLD; if (m[MI(u, v)] === 2) { g[i] = GARD; continue; }
      F[i] = fl; const wv = wl[MI(u, v)]; if (!wv) { B[i] = 0; continue; }
      if (wv === 2) { B[i] = pickA(wallMat, rng); continue; }
      const oh = out(u - 1, v) || out(u + 1, v), ov = out(u, v - 1) || out(u, v + 1), corner = oh && ov;
      const win = M.win && !corner && (oh || ov) && (u + v * 3) % 3 === 1 && Math.abs(u - k) > 1 && !(shape === 'court' && !(oh || ov));
      B[i] = corner ? M.corner : win ? M.win : M.moss && hash(X, Y, s + 660) < 0.12 ? M.moss : pickA(wallMat, rng); if (win) winUV.add(u + ',' + v);
    }
    // Einrichtung nach Raumregeln (furnish), dazu Treppe und Obergeschosse
    const isWallUV = (u, v) => !(u >= 0 && v >= 0 && u < bw && v < bd) || m[MI(u, v)] !== 1 || wl[MI(u, v)] > 0;
    const winAdj = S => (u, v) => DIRS.some(([a, b]) => S.has((u + a) + ',' + (v + b)));
    const resolve = kind => { if (kind === 'chest') return [OBJ.CHEST_W, lootIdx('hut')]; const L = kit(civ, kind); if (!L.length) return null; const id = res(pickA(L, rng)); return id ? [id, 0] : null; };
    const stStyle = civ === 'lightcity' ? 1 : civ === 'marble' || civ === 'frost' ? 2 : 0, want = storeys(fn, bw, bd, cls, civ, rng);
    const inner = interior().filter(([u, v]) => !(u === k && v === 0)), blk = new Set(), resv = [k + ',1'];
    if (shape === 'court') resv.push(k + ',3', k + ',' + (bd - 3));
    const r0 = furnish({ cells: inner, isWall: isWallUV, isWin: winAdj(winUV), entry: [k, 1], gap: gapUV, reserved: resv, tpl: TPL[fn] || TPL.home, stair: want > 0, rng, resolve, scr: cell,
      canBlock: key => { blk.add(key); if (reach(blk)) return true; blk.delete(key); return false; },
      put: (u, v, id, aux) => { const [X, Y] = cell(u, v); B[I(X, Y)] = id; A[I(X, Y)] = id === OBJ.STAIR_UP ? aux | (stStyle << 2) : aux; } });
    const spot = r0.free.find(([u, v]) => v >= 2) || [k, 1], [nx, ny] = cell(spot[0], spot[1]);
    npc(nx, ny, fn === 'home' ? null : ROLEOF[fn]);
    // Obergeschosse: gleicher Grundriss, Außenwände mit Fenstern, Treppe hinab dort, wo die Treppe von unten ankommt
    let built = 0;
    if (want && r0.stair) {
      let prev = r0.stair; const edge = (u, v) => DIRS.some(([a, b]) => !inM(u + a, v + b));
      for (let j = 1; j <= want && prev; j++) {
        const Bj = new Map(), cellsJ = [], winJ = new Set(), wallJ = new Set();
        for (let v = 0; v < bd; v++) for (let u = 0; u < bw; u++) { if (m[MI(u, v)] !== 1) continue; if (!edge(u, v)) { cellsJ.push([u, v]); continue; }
          wallJ.add(u + ',' + v); const oh = out(u - 1, v) || out(u + 1, v), ov = out(u, v - 1) || out(u, v + 1), corner = oh && ov, win = M.win && !corner && (u + v * 3 + j) % 3 === 1;
          if (win) winJ.add(u + ',' + v); Bj.set(u + ',' + v, [corner ? M.corner : win ? M.win : pickA(wallMat, rng), 0]); }
        const sk = prev.u + ',' + prev.v; if (!cellsJ.some(([u, v]) => u === prev.au && v === prev.av) || !cellsJ.some(([u, v]) => u === prev.u && v === prev.v)) break;
        Bj.set(sk, [OBJ.STAIR_DN, prev.aux | (stStyle << 2)]);
        const isWallJ = (u, v) => !(u >= 0 && v >= 0 && u < bw && v < bd) || m[MI(u, v)] !== 1 || wallJ.has(u + ',' + v) || (u === prev.u && v === prev.v);
        const blkJ = new Set([sk]), cJ = cellsJ.filter(([u, v]) => !(u === prev.u && v === prev.v)), from = [prev.au, prev.av];
        const rj = furnish({ cells: cJ, isWall: isWallJ, isWin: winAdj(winJ), entry: from, gap: null, reserved: [], tpl: UPTPL[fn] || UPTPL.home, stair: j < want, rng, resolve, scr: cell,
          canBlock: key => { blkJ.add(key); if (reachFrom(blkJ, from, cellsJ)) return true; blkJ.delete(key); return false; },
          put: (u, v, id, aux) => Bj.set(u + ',' + v, [id, id === OBJ.STAIR_UP ? aux | (stStyle << 2) : aux]) });
        const FJ = FLOORS[j] || (FLOORS[j] = { put: [], ents: [] }), flJ = fn === 'temple' || fn === 'hall' ? M.temple || M.floor || 9 : M.floor || 9;
        for (let v = 0; v < bd; v++) for (let u = 0; u < bw; u++) { if (m[MI(u, v)] !== 1) continue; const [X, Y] = cell(u, v), q = Bj.get(u + ',' + v); FJ.put.push([x0 + X, y0 + Y, flJ, q ? q[0] : 0, q ? q[1] : 0, 0]); }
        if (rj.free.length && rng() < (fn === 'home' ? 0.35 : 0.6)) { const [fu, fv] = pickA(rj.free, rng), [X, Y] = cell(fu, fv);
          FJ.ents.push({ k: 'npc', x: x0 + X, y: y0 + Y, civ, role: fn === 'library' ? 'scholar' : fn === 'guard' ? 'guard' : pickA(CIVS[civ]?.roles || ['farmer'], rng) }); }
        built = j; prev = rj.stair;
      }
      if (!built) { const [X, Y] = cell(r0.stair.u, r0.stair.v); B[I(X, Y)] = 0; A[I(X, Y)] = 0; }
    }
    // Dach: Grundriss (ohne Innenhof), Geschosse, Material der Kultur
    let rx0 = 1e9, ry0 = 1e9, rx1 = -1e9, ry1 = -1e9; const rc = [];
    for (let v = 0; v < bd; v++) for (let u = 0; u < bw; u++) if (m[MI(u, v)] === 1) { const [X, Y] = cell(u, v); rc.push([X, Y]); rx0 = Math.min(rx0, X); ry0 = Math.min(ry0, Y); rx1 = Math.max(rx1, X); ry1 = Math.max(ry1, Y); }
    const rw = rx1 - rx0 + 1, rh = ry1 - ry0 + 1, mask = new Uint8Array(rw * rh); for (const [X, Y] of rc) mask[(Y - ry0) * rw + X - rx0] = 1;
    roofs.push({ id: `${gx}:${gy}:${blds.length}`, x0: x0 + rx0, y0: y0 + ry0, w: rw, h: rh, mask, st: built, rt: roofTile(civ, cls, rng), wt: wallMat[0], win: M.win || 0, flat: civ === 'lightcity',
      snow: civ === 'frost' || bi === 'snow', chim: !['temple', 'library', 'guard', 'hall'].includes(fn) && civ !== 'lightcity' && rng() < 0.75, tall: fn === 'temple' ? 1.5 : 1 });
    const b = { fn, door: [x, y], cell, k, bw, bd }; blds.push(b);
    // vor der Tür: ein Stück Hausrat oder eine Pflanze
    if (rng() < 0.6) for (const u of [-1, bw]) { const [X, Y] = cell(u, 0); if (putObj(X, Y, rng() < 0.5 ? pickA(kit(civ, 'store'), rng) : pickA(kit(civ, 'deco'), rng))) break; }
    return b;
  }
  function placeB(fn, cands) {
    const sizes = BSZ[fn] || BSZ.home;
    for (let ci = 0; ci < cands.length && ci < 700; ci++) {
      const [x, y, dx, dy] = cands[ci]; if (g[I(x, y)] !== FREE) continue;
      const [bw, bd] = pickA(sizes, rng);
      let shape = 'rect';
      if (fn === 'hall') shape = 'court';
      else if (fn === 'guard' || (fn === 'temple' && bw === bd && (civ === 'marble' || civ === 'stars' || civ === 'painters') && rng() < 0.6) || (civ === 'lightcity' && bw === bd)) shape = 'round';
      else if (civ === 'lightcity') shape = 'oct';
      else if (bw >= 7 && bd >= 6) shape = pickA(['rect', 'rect', 'L', 'L', 'T'], rng);
      const k = shape === 'rect' || shape === 'L' || shape === 'oct' ? Math.max(1, Math.min(bw - 2, (bw >> 1) + (bw >= 7 ? ((rng() * 3) | 0) - 1 : 0))) : bw >> 1;
      const Dx = -dx, Dy = -dy, Px = -Dy, Py = Dx; let ok = true;
      for (let v = 0; v <= bd && ok; v++) for (let u = -1; u <= bw && ok; u++) { const X = x + Px * (u - k) + Dx * v, Y = y + Py * (u - k) + Dy * v, tt = at(X, Y);
        if (u >= 0 && u < bw && v < bd) { if (tt !== FREE || !REG(X, Y)) ok = false; } else if (tt === BLD || tt === 255 || tt === WALL || tt === TOWER || tt === GARD) ok = false; }
      if (ok) return makeBld(fn, x, y, dx, dy, bw, bd, shape, k);
    }
    return null;
  }
  const frontage = () => { const L = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { if (g[I(x, y)] !== FREE || !REG(x, y)) continue; for (const [dx, dy] of DIRS) { const t = at(x + dx, y + dy); if (t === ROAD || t === PLAZA) { L.push([x, y, dx, dy]); break; } } } return L; };
  // Rechteck nahe der Mitte, das an eine Straße grenzt (Sonderplätze)
  function findRect(rw, rh, maxD) {
    const C = []; for (let y = 1; y < h - rh - 1; y++) for (let x = 1; x < w - rw - 1; x++) { const d = Math.hypot(x + rw / 2 - mx, y + rh / 2 - my) + hash(x, y, s + 645) * 3; if (d <= maxD) C.push([x, y, d]); }
    C.sort((a, b) => a[2] - b[2]);
    for (const [x, y, d] of C) { if (d > maxD) break; let ok = true, edge = false;
      for (let b = -1; b <= rh && ok; b++) for (let a = -1; a <= rw; a++) { const t = at(x + a, y + b), inside = a >= 0 && b >= 0 && a < rw && b < rh;
        if (inside) { if (t !== FREE || !REG(x + a, y + b)) { ok = false; break; } } else if (t === ROAD || t === PLAZA) edge = true; else if (t === BLD || t === GARD) { ok = false; break; } }
      if (ok && edge) return [x, y]; }
    return null;
  }

  if (huts) buildHuts();
  else {
    // Sonderplätze vor den Häusern
    if (civ === 'marble' && big) { const r = findRect(9, 9, 30); if (r) { const [sx, sy] = r; for (let b = 0; b < 9; b++) for (let a = 0; a < 9; a++) { const i = I(sx + a, sy + b); g[i] = PLAZA; F[i] = a === 0 || b === 0 || a === 8 || b === 8 ? M.ring : (a + b) % 2 ? 6560 : 6558; }
      putObj(sx + 4, sy + 5, 'roundTemple'); for (const [a, b] of [[1, 1], [7, 1], [1, 7], [7, 7]]) putObj(sx + a, sy + b, rng() < 0.5 ? 'olivePlanter' : 'bronzeBowl'); npc(sx + 4, sy + 7, 'priestess'); } }
    if (civ === 'frontier') { const r = findRect(5, 5, 40); if (r) { const [sx, sy] = r; for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) g[I(sx + a, sy + b)] = YARD; putObj(sx + 2, sy + 3, 'waterTower'); putObj(sx + 4, sy + 4, 'hitchTrough'); } }
    if (civ === 'lightcity') { const r = findRect(9, 7, 36); if (r) { const [sx, sy] = r; for (let b = 0; b < 7; b++) for (let a = 0; a < 9; a++) { const i = I(sx + a, sy + b); g[i] = YARD; if (a === 4 || b === 3) F[i] = 10703; }
      putObj(sx + 2, sy + 2, 'solarTree'); putObj(sx + 6, sy + 5, 'solarTree'); putObj(sx + 6, sy + 1, 'hydroTower'); putObj(sx + 2, sy + 6, 'hydroTower'); putObj(sx + 4, sy + 3, 'helperBot', 0, [YARD]); } }
    // Bauprogramm: wichtige Häuser nah am Platz, Wachen bei den Toren, Wohnhäuser verteilt
    const prog = program(cls, civ, rng), cands = frontage(), dC = ([x, y]) => Math.hypot(x - mx, y - my);
    const near = [...cands].sort((a, b) => dC(a) - dC(b)), wild = shuffle([...cands], rng);
    const gateD = ([x, y]) => gates.reduce((m, [a, b]) => Math.min(m, Math.hypot(x - a, y - b)), 1e9), byGate = gates.length ? [...cands].sort((a, b) => gateD(a) - gateD(b)) : wild;
    for (const fn of prog) placeB(fn, fn === 'home' ? wild : fn === 'guard' ? byGate : near);
    // Staubgrund: Bretterstege vor den Fassaden
    if (civ === 'frontier') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[I(x, y)] === ROAD && DIRS.some(([a, b]) => at(x + a, y + b) === BLD)) F[I(x, y)] = 9;
  }

  // ---- Platz einrichten
  if (!huts) {
    const land = pickA(kit(civ, 'land'), rng); putObj(mx, my - 1, land);
    if (!putObj(wpx, wpy, 'WAYPOINT')) { wpx = mx + 2; wpy = my; putObj(wpx, wpy, 'WAYPOINT'); }
    const lamp = kit(civ, 'lamp'), cx = Math.round(pw / 2 * 0.7), cy = Math.round(ph / 2 * 0.7);
    // Blickrichtung: Laternenarme, Bänke und Marktstände zeigen zur Platzmitte
    const toMid = (x, y, nm, flat) => { const f = faceTo(mx - x, flat ? 0 : my - y); return canFace(nm, f) ? faced(0, f) : 0; };
    for (const [a, b] of [[-cx, -cy], [cx, -cy], [-cx, cy], [cx, cy]]) { const nm = pickA(lamp, rng); putObj(mx + a, my + b, nm, toMid(mx + a, my + b, nm, 1), [PLAZA]); }
    const seat = kit(civ, 'seat'); if (seat.length) { const s1 = pickA(seat, rng), s2 = pickA(seat, rng); putObj(mx - 2, my + 1, s1, toMid(mx - 2, my + 1, s1, 1), [PLAZA]); putObj(mx + 2, my + 1, s2, toMid(mx + 2, my + 1, s2, 1), [PLAZA]); }
    if (civ === 'marble' && big) { putObj(mx - 3, my - 1, 'laurelStatue', 0, [PLAZA]); putObj(mx + 3, my - 1, 'laurelStatue', 0, [PLAZA]); }
    if (civ === 'lightcity') { putObj(mx - 3, my + 2, 'teleportPad', 0, [PLAZA]); putObj(mx + 3, my - 2, 'hydroTower', 0, [PLAZA]); }
    if (civ === 'frontier') { putObj(mx - 3, my + 1, 'hitchTrough', 0, [PLAZA]); putObj(mx + 3, my - 1, 'wheelCrates', 0, [PLAZA]); }
    if (big || civ === 'meadowfolk' || civ === 'frontier' || civ === 'marble') { const st = kit(civ, 'stall'), n = big ? 10 : 2;
      for (let i = 0, made = 0; i < 16 && made < n; i++) { const a = i / 16 * 6.283 + 0.2, x = Math.round(mx + Math.cos(a) * (pw / 2 - 1.2)), y = Math.round(my + Math.sin(a) * (ph / 2 - 1.2));
        if (Math.abs(x - mx) <= 1 || Math.abs(y - my) <= 1 || DIRS.some(([p, q]) => at(x + p, y + q) === ROAD)) continue; const nm = pickA(st, rng); if (putObj(x, y, nm, toMid(x, y, nm), [PLAZA])) made++; } }
    const pf = []; for (let y = my - 2; y <= my + 2; y++) for (let x = mx - 3; x <= mx + 3; x++) if (at(x, y) === PLAZA && !B[I(x, y)]) pf.push([x, y]);
    for (let n = big ? (cls === 'metro' ? 6 : 4) : 2, i = 0; i < n && pf.length; i++) { const [x, y] = pf.splice((rng() * pf.length) | 0, 1)[0]; npc(x, y, null, { wander: 1 }); }
  }
  // Straßenlaternen (nur auf freien Rändern)
  const lamp = kit(civ, 'lamp');
  // Laternenarm über die Straße (facing.js): Straße links → nach Westen
  if (lamp.length && !huts) for (const [x, y] of lampAt) if (at(x, y) === FREE || at(x, y) === YARD) { const nm = pickA(lamp, rng), f = at(x - 1, y) === ROAD ? FW : at(x + 1, y) === ROAD ? FE : FS; putObj(x, y, nm, canFace(nm, f) ? faced(0, f) : 0); }

  // ---- Felder, Pferche, Gärten
  const crops = CROPS[civ];
  const nF = { camp: 0, village: 2 + ((rng() * 2) | 0), town: 4, metro: 7 }[cls];
  for (let t = 0, made = 0; t < 70 && made < nF; t++) {
    const fw = 7 + ((rng() * 3) | 0), fh = rng() < 0.5 ? 5 : 7, x = 1 + ((rng() * (w - fw - 2)) | 0), y = 1 + ((rng() * (h - fh - 2)) | 0);
    if (Math.hypot(x + fw / 2 - mx, y + fh / 2 - my) < Math.max(pw, ph) + 5) continue;
    let ok = true; for (let b = -1; b <= fh && ok; b++) for (let a = -1; a <= fw; a++) { const t2 = at(x + a, y + b), inside = a >= 0 && b >= 0 && a < fw && b < fh; if (inside ? t2 !== FREE : t2 === BLD || t2 === FIELD || t2 === WALL || t2 === TOWER) { ok = false; break; } }
    if (!ok) continue; made++;
    const pen = !crops || (civ === 'frontier' && rng() < 0.6) || (civ === 'meadowfolk' && rng() < 0.25), crop = crops ? pickA(crops, rng) : 0, gate = (fw >> 1);
    for (let b = 0; b < fh; b++) for (let a = 0; a < fw; a++) { const i = I(x + a, y + b), edge = a === 0 || b === 0 || a === fw - 1 || b === fh - 1; g[i] = FIELD;
      if (civ === 'lightcity') { F[i] = edge ? 10701 : 10703; if (!edge && a % 2 === 1 && b % 2 === 1) B[i] = res('hydroTower'); continue; }
      if (edge) { F[i] = M.lane; if (!(b === fh - 1 && a === gate) && hash(x + a, y + b, s + 670) < (pen ? 0.9 : 0.55)) B[i] = OBJ.FENCE; continue; }
      if (pen) continue;
      if (b % 2) { F[i] = 6; B[i] = crop; } else F[i] = 21; }
    if (pen) { putObj(x + 1, y + 1, 'hay', 0, [FIELD]); putObj(x + fw - 2, y + 1, 'trough', 0, [FIELD]); ents.push({ k: 'animal', x: x0 + x + 2, y: y0 + y + 2, civ }); }
    else if (civ !== 'lightcity') putObj(x - 1, y + 1, 'scarecrow');
  }
  const trees = TREES[civ] || TREES.meadowfolk, flora = FLORA[civ] || FLORA.meadowfolk, grassy = GRASSY.has(bi), treeSet = new Set();
  const treeOK = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = at(x + a, y + b); if (t !== FREE && t !== YARD) return false; } for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (treeSet.has((x + a) + ',' + (y + b))) return false; return true; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = I(x, y), t = g[i], X = x0 + x, Y = y0 + y; if (B[i]) continue;
    const r = hash(X, Y, s + 650), n = fbm(X / 7, Y / 7, s + 651, 2);
    if (t === YARD) { if (r < 0.18) B[i] = res(pickA(flora, rng)); else if (r < 0.22 && civ !== 'lightcity') B[i] = res(rng() < 0.5 ? 'flowerBush' : 'berryBush'); }
    else if (t === GARD) { if (r < 0.45) B[i] = res(pickA(flora, rng)); }
    else if (t === FREE) {
      if (n > 0.25 && r < 0.14 && treeOK(x, y)) { B[i] = res(pickA(trees, rng)); treeSet.add(x + ',' + y); }
      else if (n > -0.05 && r < 0.16) B[i] = res(pickA(flora, rng));
      else if (r > 0.985) B[i] = res(pickA(civ === 'stoneclan' ? ['bones', 'pebbles', 'firewood', 'logF'] : ['stump', 'pebbles', 'firewood', 'logF'], rng));
      if (grassy && n > 0.1 && !B[i]) GF[i] = 1;
    }
    else if (t === ROAD && !big && r < 0.1 && M.road !== M.lane) F[i] = M.lane;
  }
  // Zelte in Hütten-Lagern bekommen Spuren; Häuser alter Kulturen etwas Verfall
  // ---- Ausgänge: Wege ein Stück ins Land, Treppen an Stufen
  for (const [ex, ey, dx, dy] of exits) {
    let X = x0 + ex, Y = y0 + ey, hp = H0;
    for (let i = 1; i <= 8; i++) { const nx = X + dx, ny = Y + dy, o = surf(nx, ny); if (o.water) break; const hh = o.h & 15;
      if (hh !== hp) { if (dx || Math.abs(hh - hp) > 1) break; if (dy < 0 && hh > hp) extra.push([X, Y, M.lane, 184, 0, null]); }
      let stair = dy > 0 && hh < hp; extra.push([nx, ny, M.lane, stair ? 184 : 0, 0, null]); X = nx; Y = ny; hp = hh; }
  }

  // ---- Ausgabe
  const put = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = I(x, y); put.push([x0 + x, y0 + y, F[i] >= 0 ? F[i] : null, B[i], A[i], H0 | (GF[i] << 4)]); }
  for (const e of extra) put.push(e);
  const id = `c:${gx}:${gy}`, SUB = 26, groups = new Map();
  for (const e of ents) { const k = Math.floor((e.x - x0) / SUB) + ',' + Math.floor((e.y - y0) / SUB); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  const subs = [...groups].map(([k, es]) => { const [bx, by] = k.split(',').map(Number);
    return { type: 'quarter', sub: 1, id: id + ':' + k, x0: x0 + bx * SUB, y0: y0 + by * SUB, w: SUB, h: SUB, put: [], ents: es, L: 0, civ, gx: gx * 1000 + bx, gy: gy * 1000 + by }; });
  const place = cls === 'camp' && civ === 'nomads' ? 'Zeltlager' : PLACE[cls];
  const city = { type: 'village', city: 1, cls, civ, bi, name: civName(civ, rng), place, id, gx, gy, L: 0, x0, y0, w, h, sx0: x0 - 10, sy0: y0 - 10, sw: w + 20, sh: h + 20,
    put, ents: [], subs, blds: blds.length, roofs, floors: [] };
  FLOORS.forEach((Fj, j) => { if (!Fj) return; const fs = [];
    for (const e of Fj.ents) { const k = Math.floor((e.x - x0) / SUB) + ',' + Math.floor((e.y - y0) / SUB); let q = fs.find(f => f.k === k); if (!q) fs.push(q = { k, ents: [] }); q.ents.push(e); }
    city.floors[j] = [{ type: 'floor', sub: 1, L: FL0 + j, id: id + ':f' + j, x0, y0, w, h, put: Fj.put, ents: [], civ, gx: gx * 1000 + 900 + j, gy },
      ...fs.map(({ k, ents }) => { const [bx, by] = k.split(',').map(Number); return { type: 'floor', sub: 1, L: FL0 + j, id: id + ':f' + j + ':' + k, x0: x0 + bx * SUB, y0: y0 + by * SUB, w: SUB, h: SUB, put: [], ents, civ, gx: gx * 1000 + bx + 100 * j, gy: gy * 1000 + by }; })]; });
  if (civ !== 'void') { city.waypoint = 1; city.wp = [x0 + wpx, y0 + wpy]; }
  return city;

  // ---- Zeltvölker: Hütten im Ring um Feuer und Platz, davor der Hausrat
  function buildHuts() {
    const HUT = { stoneclan: 'tuskHut', nomads: 'feltYurt', void: 'TENT' }[civ];
    if (civ === 'void') { putObj(mx, my, 'CAMPFIRE', 0, [PLAZA]); putObj(mx - 2, my - 1, 'BRAZIER', 0, [PLAZA]); putObj(mx + 2, my - 1, 'BRAZIER', 0, [PLAZA]); }
    else if (civ === 'nomads') { putObj(mx, my - 1, 'ribbonPole', 0, [PLAZA]); putObj(mx + 2, my + 1, 'cauldronTripod', 0, [PLAZA]); putObj(mx - 2, my + 1, 'teaTable', 0, [PLAZA]); }
    else { putObj(mx, my, 'firePit', 0, [PLAZA]); if (cls === 'village') putObj(mx, my - 2, 'bearStone', 0, [PLAZA]); }
    if (civ !== 'void' && !putObj(wpx, wpy, 'WAYPOINT', 0, [PLAZA])) { wpx = mx + 2; wpy = my; putObj(wpx, wpy, 'WAYPOINT', 0, [PLAZA]); }
    const rings = cls === 'camp' ? [[7, 3 + (rng() < 0.5)]] : [[9, 4], [15, 6]];
    const hutAt = [];
    for (const [R, n] of rings) { const a0 = rng() * 6.283, J = shuffle([...Array(24).keys()], rng); let i = 0;
      for (const j of J) { if (i >= n) break;
        const a = a0 + j / 24 * 6.283, hx = Math.round(mx + Math.cos(a) * R), hy = Math.round(my + Math.sin(a) * R * 0.8);
        if (hutAt.some(([p, q]) => Math.hypot(p - hx, q - hy) < 7)) continue;
        let ok = true; for (let b = -3; b <= 2 && ok; b++) for (let c = -2; c <= 2; c++) { const t = at(hx + c, hy + b); if (t !== FREE && !(b >= 1 && t === ROAD)) { ok = false; break; } }
        if (!ok) continue; hutAt.push([hx, hy]); i++;
        for (let b = -2; b <= 0; b++) for (let c = -1; c <= 1; c++) g[I(hx + c, hy + b)] = BLD;
        B[I(hx, hy)] = res(HUT);
        // Trampelpfad zur Mitte
        let px = hx, py = hy + 1; for (let st = 0; st < 24; st++) { const t = at(px, py); if (t === PLAZA || t === ROAD || t === 255) break; if (t === FREE || t === YARD) { g[I(px, py)] = ROAD; F[I(px, py)] = M.lane; } const ddx = mx - px, ddy = my - py; if (Math.abs(ddx) > Math.abs(ddy)) px += Math.sign(ddx); else py += Math.sign(ddy); }
        const side = [[-2, 0], [2, 0], [-2, 2], [2, 2]];
        const items = civ === 'nomads' ? ['saddleStand', 'feltChest', 'teaTable', 'feltLoom'] : civ === 'stoneclan' ? ['hideRack', 'furBed', rng() < 0.5 ? 'firePit' : 'stoneTable', 'flintBench'] : ['BANNER', 'CRATE', 'BANNER', 'bones'];
        side.forEach(([c, b], j) => { if (j < 2 || rng() < 0.6) putObj(hx + c, hy + b, items[j], 0, [FREE, YARD]); });
        if (civ === 'nomads') { const rug = pickA(M.rug, rng); for (let b = 1; b <= 2; b++) for (let c = -3; c <= -1; c++) { const i = I(hx + c, hy + b); if (inb(hx + c, hy + b) && g[i] === FREE) { g[i] = YARD; F[i] = rug; } } }
        if (civ === 'void') ents.push({ k: 'mob', id: i > 1 ? 'cultist' : 'voidwraith', x: x0 + hx + 1, y: y0 + hy + 1 });
        else npc(hx + 1, hy + 1, null, { wander: rng() < 0.3 ? 1 : 0 });
      } }
    if (cls === 'village' && civ === 'stoneclan') placeB('elder', frontage().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my)));
    if (civ === 'stoneclan') for (const [ex, ey, dx, dy] of exits) putObj(ex - dy * 1 - dx * 2, ey + dx * 1 - dy * 2, 'paintStone', 0, [FREE, YARD]);
    if (civ === 'void') for (const [a, b] of [[-4, 0], [4, 0], [0, -3]]) putObj(mx + a, my + b, 'obsidianShard', 0, [FREE, PLAZA]);
  }
}
const ROOFT = { meadowfolk: [6277, 292, 6109], marble: [6277], frontier: [294, 6459], lightcity: [10701], frost: [295, 6459], woodfolk: [6291], clockwork: [5, 295],
  painters: [6141, 6157, 4469, 6277], stars: [4357], stoneclan: [6291] };
function roofTile(civ, cls, rng) { if (civ === 'meadowfolk' && cls === 'village') return pickA([6291, 6291, 292], rng); return pickA(ROOFT[civ] || [292], rng); }
// Geschosse über dem Erdgeschoss je Gebäude
function storeys(fn, bw, bd, cls, civ, rng) {
  const big = cls === 'town' || cls === 'metro', a = bw * bd;
  if (fn === 'temple' || civ === 'stoneclan' || (a < 30 && fn !== 'guard')) return 0;
  if (fn === 'guard') return big ? 1 : 0;
  if (civ === 'lightcity') return rng() < 0.65 ? (a >= 36 && rng() < 0.4 ? 2 : 1) : 0;
  if (fn === 'tavern' || fn === 'hall' || fn === 'library') return 1;
  if (fn === 'elder') return big || rng() < 0.5 ? 1 : 0;
  if (fn === 'home') return big ? (cls === 'metro' && a >= 35 && rng() < 0.3 ? 2 : rng() < 0.5 ? 1 : 0) : rng() < 0.15 ? 1 : 0;
  return big && rng() < 0.3 ? 1 : 0;
}
// Obergeschosse (Ebene FL0 + j) und Dächer nahe einem Punkt
export function floorsNear(L, x, y) { const j = L - FL0, out = []; for (const c of citiesNear(x, y)) if (c.city && c.floors?.[j]) out.push(...c.floors[j]); return out; }
// Liegt das Feld in einem Haus (unter einem Dach)? Für Tier-Spawns und -Laufwege
export function indoorAt(x, y) { for (const r of roofsNear(x, y)) { const u = x - r.x0, v = y - r.y0; if (u >= 0 && v >= 0 && u < r.w && v < r.h && r.mask[v * r.w + u]) return true; } return false; }
export function roofsNear(x, y) { const out = []; for (const c of citiesNear(x, y)) if (c.roofs) out.push(...c.roofs); return out; }
function program(cls, civ, rng) {
  const H = n => Array(n).fill('home'); let P;
  if (cls === 'village') P = ['elder', rng() < 0.6 ? 'tavern' : 'bakery', 'smith', 'craft', ...H(5 + ((rng() * 3) | 0))];
  else if (cls === 'town') P = ['temple', 'tavern', 'library', 'elder', 'smith', 'bakery', 'craft', 'guard', 'guard', ...H(16 + ((rng() * 6) | 0))];
  else if (cls === 'metro') P = ['hall', 'temple', 'temple', 'tavern', 'tavern', 'library', 'library', 'elder', 'smith', 'smith', 'bakery', 'bakery', 'craft', 'craft', 'guard', 'guard', 'guard', ...H(38 + ((rng() * 10) | 0))];
  else P = ['elder'];
  if (civ === 'lightcity') P = P.map(f => f === 'smith' ? 'craft' : f === 'bakery' ? 'home' : f);
  if (civ === 'marble') P = P.map(f => f === 'smith' && rng() < 0.5 ? 'craft' : f);
  return P;
}
