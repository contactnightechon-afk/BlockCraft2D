// ---------- Feuerreich „Glutgarten“ (Ebene 102, im Code noch DIMS-Name „Glutreich“) ----------
// Konzeptblatt Dimensionen (17.12.2026): Variante A „Glutgarten“, Zielbild art/gen/dim_glut_a.png („so nah wie möglich“, 18.12.):
// Terrassen aus Sechseck-Basaltsäulen in bis zu drei Stufen, dazwischen Lavaströme und Lavaseen mit Basaltschollen als Trittsteinen,
// Lavafälle über die Terrassenkanten, türkise Sinterbecken in Stufen mit Dampf, Glutblüten, gelbe Schwefel- und violette Obsidiankristalle.
// Gegenden (weich ineinander): Glutgarten (Basalt + Glutwiese) · Sinterterrassen (Sinter, türkise Becken, Geysire) · Schwefelfeld ·
// Obsidianhang · Aschewald.
// Orte (begehbar oder offen, je Zelle von 44 Feldern): Schmiede mit Dach (Lavaschmiede, Amboss) · Rasthütte · Feuertempel (Ruine) ·
// Obsidianthron · Salamandernest · Sinterquelle · Glutmine · Riesenschädel. Schatzinseln mitten im Lavasee (nur mit Sinterwasser erreichbar).
// Eigene Mechaniken: Sinterwasser kühlt Lava zu begehbarer Kruste · Geysire am Fuß der Terrassen heben dich hinauf · Basaltschollen über
// Lava · die Lavaschmiede schmilzt ohne Brennstoff. Bilder: ChatGPT-Bögen fr_* (data.js DL), Böden in wr_texturen.png (data.js WRTEX).
import { hash, fbm } from './util.js';
import { DECO, DB, OBJ, K } from './data.js';
import { setIcon, sheetCell, mk } from './art.js';
import { realmField } from './realms.js';
import { W, ID, lootIdx } from './world.js';
import { placeNature } from './platzierung.js';

export const FR = 102;
const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];
// kleiner Seed: hash() mit sehr großen Schlüsseln liefert für benachbarte Schlüssel fast dieselben Werte (nur eine Baumart, nur ein Erz)
const small = s => ((s % 99991) + 99991) % 99991;
const seedOf = () => small(W.seed + FR * 1000);
const ORES = [10028, 10028, 10029, 10031, 10035, 10034, 10032]; // Erze im Basalt: Kohle, Kupfer, Sonnit, Rubin, Azurit, Nebulit

// ---------------------------------------------------------------- Grundformen (rein aus Seed, überall gleich abfragbar)
const base = (s, x, y) => fbm(x / 40, y / 40, s, 4) + 0.15 + Math.max(0, 1 - Math.hypot(x, y) / 14) * 0.9;
// Lavaströme: schmale, gewundene Bänder (Nulllinie eines verwirbelten Rauschens), nicht an der Ankunft
function riverAt(s, x, y) {
  if (Math.hypot(x, y) < 13) return false;
  const wx = x + fbm(x / 30, y / 30, s + 12, 2) * 14, wy = y + fbm(x / 30, y / 30, s + 13, 2) * 14;
  return Math.abs(fbm(wx / 70, wy / 70, s + 9, 3)) < 0.024;
}
const fordAt = (s, x, y) => fbm(x / 10, y / 10, s + 14, 2) > 0.36; // Furten: dort liegen Basaltschollen quer über den Strom
// Gegend: 'garten' | 'sinter' | 'schwefel' | 'obsidian' | 'asche'
export function regionAt(s, x, y) {
  const b1 = fbm(x / 52, y / 52, s + 40, 2), b2 = fbm(x / 46, y / 46, s + 41, 2);
  if (Math.hypot(x, y) < 16) return 'garten';
  if (b2 > 0.36) return 'sinter'; if (b1 > 0.34) return 'schwefel'; if (b1 < -0.38) return 'obsidian'; if (b2 < -0.34) return 'asche';
  return 'garten';
}

// ---------------------------------------------------------------- Orte (Zeichenpläne, Mitte = Mitte des Plans)
// # Basaltziegel · R Ruinenmauer (zerfällt) · . Boden innen (Basaltplatten) · _ Platten außen · D Tür · C Truhe · F Lavaschmiede · A Amboss
// W Waffenständer · K Schlot · u Tonkrüge · b Bett · h Regal · l Magmalaterne · k Kettenlaterne · B Feuerkorb · S Feuerschrein · O Glutobelisk
// T Obsidianthron · P Basaltsäulen · p Basaltstumpf · z schlafender Salamander · Z Salamander-Statue · e Glutblütenbusch · v Blumen
// q Sinterplatten · ~ Sinterbecken · r Sinterschilf · Q Sinterbrunnen · t Türkiskristall · m Erzlore · o Erz im Basalt · i Feuersäule
// X Riesenschädel · c Glutkohle · s Schwefelkristalle · y Obsidiankristalle · g Basaltkies · a Bogen
const POI = {
  schmiede: { roof: 'dark', loot: 'fr_forge', map: [
    '  l     i   ',
    '############',
    '#K..F.F..W.#',
    '#..........#',
    '#u...A.A..h#',
    '#C........u#',
    '#####DD#####',
    '  ___..___  ',
    ' e  ____  e ',
  ] },
  huette: { roof: 'dark', loot: 'fr_small', map: [
    '  v      e',
    '##########',
    '#b..u..k.#',
    '#.......h#',
    '#C......u#',
    '####D#####',
    '  l _  v  ',
  ] },
  tempel: { loot: 'fr_temple', map: [
    'P_R_RR_R_R_P',
    'R.B......B.R',
    '_..........R',
    'R..O.SS.O.._',
    'R.....C....R',
    '_.B......B.R',
    'P_R_R__R_R_P',
    '  i      i  ',
  ] },
  thron: { loot: 'fr_temple', map: [
    '  O  y  O  ',
    ' y_______y ',
    ' __B_T_B__ ',
    ' _________ ',
    ' y___C___y ',
    '  i _ _ i  ',
  ] },
  nest: { loot: 'fr_small', map: [
    '  p e p  ',
    ' pgzggzp ',
    'eggcgcgge',
    ' pgZCgzp ',
    '  pgggp  ',
    '   e e   ',
  ] },
  quelle: { bi: 'sinter', loot: 'fr_small', map: [
    '  r ~~~ r  ',
    ' t~~~~~~~t ',
    'r~~qqqqq~~r',
    '~~qqqQqqq~~',
    'r~~qqCqq~~r',
    ' ~~~~~~~~~ ',
    '  r ~~~ r  ',
  ] },
  mine: { loot: 'fr_mine', map: [
    ' P oo  oo P ',
    'Po___m___oP ',
    ' o__k__k__o ',
    ' _C______m_ ',
    '  i  __  i  ',
  ] },
  schaedel: { loot: 'fr_small', map: [
    '  c  s  c  ',
    ' s_______s ',
    'c__X___C__c',
    ' s__c____s ',
    '  c  y  c  ',
  ] },
};
for (const p of Object.values(POI)) { p.h = p.map.length; p.w = Math.max(0, ...p.map.map(r => r.length)); }
const KINDS = ['schmiede', 'huette', 'tempel', 'thron', 'nest', 'quelle', 'mine', 'schaedel'];
const PC = 44, PN = new Map(), RFC = new Map();
// Prüffeld der Reichsorte (Kernstätten, Arena, Pfade) für eine 64er-Zelle: Orte und Inseln halten Abstand davon
function rfOf(x, y) { const gx = Math.floor(x / 64), gy = Math.floor(y / 64), k = gx + ':' + gy; let r = RFC.get(k); if (!r) { r = realmField(FR, gx * 64 - 32, gy * 64 - 32, 128); if (RFC.size > 400) RFC.clear(); RFC.set(k, r); } return r; }
function pnode(s, gx, gy) {
  const k = s + ':' + gx + ':' + gy; let n = PN.get(k); if (n !== undefined) return n; n = null;
  if ((gx || gy) && hash(gx, gy, s + 901) < 0.8) {
    const x = gx * PC + 9 + Math.floor(hash(gx, gy, s + 902) * (PC - 18)), y = gy * PC + 9 + Math.floor(hash(gx, gy, s + 903) * (PC - 18));
    let kind = KINDS[(hash(gx, gy, s + 904) * KINDS.length) | 0]; const P = POI[kind];
    if (regionAt(s, x, y) === 'sinter' && hash(gx, gy, s + 905) < 0.5) kind = 'quelle';
    const hw = (POI[kind].w >> 1) + 2, hh = (POI[kind].h >> 1) + 2, rf = rfOf(x, y);
    const pts = [[x, y], [x - hw, y - hh], [x + hw, y - hh], [x - hw, y + hh], [x + hw, y + hh]];
    if (P && Math.hypot(x, y) > 26 && pts.every(([px, py]) => base(s, px, py) > 0.12 && rf.away(px, py, 6) && !rf.link(px, py))) n = { x, y, poi: kind, gx, gy };
  }
  if (PN.size > 20000) PN.clear(); PN.set(k, n); return n;
}
// Ort, dessen Rechteck samt Rand m das Feld berührt
function poiNear(s, x, y, m) {
  const gx = Math.floor(x / PC), gy = Math.floor(y / PC);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = pnode(s, gx + dx, gy + dy); if (!n) continue; const P = POI[n.poi];
    if (Math.abs(x - n.x) <= (P.w >> 1) + m && Math.abs(y - n.y) <= (P.h >> 1) + m) return n; }
  return null;
}
// Schatzinseln im Lavasee: klein und rund, mit Truhe; nur dort, wo ringsum weit nur Lava ist
const IC = 26, IN = new Map();
function inode(s, gx, gy) {
  const k = s + ':' + gx + ':' + gy; let n = IN.get(k); if (n !== undefined) return n; n = null;
  if (hash(gx, gy, s + 911) < 0.7) { const x = gx * IC + 6 + Math.floor(hash(gx, gy, s + 912) * (IC - 12)), y = gy * IC + 6 + Math.floor(hash(gx, gy, s + 913) * (IC - 12));
    let ok = base(s, x, y) < -0.08 && rfOf(x, y).away(x, y, 10);
    for (let a = 0; a < 8 && ok; a++) { const px = x + Math.cos(a * 0.785) * 6, py = y + Math.sin(a * 0.785) * 6; if (base(s, px, py) > -0.02) ok = false; }
    if (ok) n = { x, y, r: 2.4 + hash(gx, gy, s + 914) * 0.9 }; }
  if (IN.size > 20000) IN.clear(); IN.set(k, n); return n;
}
function islandAt(s, x, y) {
  const gx = Math.floor(x / IC), gy = Math.floor(y / IC);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = inode(s, gx + dx, gy + dy); if (n && Math.hypot(x - n.x, y - n.y) < n.r + (hash(x, y, s + 915) - 0.5) * 0.6) return n; }
  return null;
}
export function frPlaces(rad = 3) { const s = seedOf(), out = []; for (let gy = -rad; gy <= rad; gy++) for (let gx = -rad; gx <= rad; gx++) { const n = pnode(s, gx, gy); if (n) out.push({ ...n }); } return out; }
export function frIslands(rad = 4) { const s = seedOf(), out = []; for (let gy = -rad; gy <= rad; gy++) for (let gx = -rad; gx <= rad; gx++) { const n = inode(s, gx, gy); if (n) out.push({ ...n }); } return out; }

function poiTile(s, n, x, y) {
  const P = POI[n.poi], lx = x - n.x + (P.w >> 1), ly = y - n.y + (P.h >> 1);
  if (ly < 0 || ly >= P.h || lx < 0) return null; const ch = P.map[ly][lx]; if (!ch || ch === ' ') return null;
  const r = hash(x, y, s + 840), D = DECO, inF = ID.frPlates;
  switch (ch) {
    case '#': return [inF, ID.frBrick, 0];
    case 'R': return r > 0.18 ? [inF, ID.frRuin, 0] : [inF, D.frCol, 0];
    case '.': case '_': return [inF, 0, 0];
    case 'D': return [inF, OBJ.DOOR, 1];
    case 'C': return [inF, OBJ.CHEST_G, lootIdx(P.loot || 'fr_small')];
    case 'F': return [inF, D.frForge, 0]; case 'A': return [inF, D.frAnvil, 0]; case 'W': return [inF, D.frRack, 0]; case 'K': return [inF, D.frChimney, 0];
    case 'u': return [inF, D.frUrns, 0]; case 'b': return [inF, OBJ.BED, 0]; case 'h': return [inF, OBJ.SHELF, 0];
    case 'l': return [null, D.frLamp, 0]; case 'k': return [inF, D.frChainLamp, 0]; case 'B': return [inF, D.frBrazier, 0];
    case 'S': return [inF, D.frShrine, 0]; case 'O': return [null, D.frObelisk, 0]; case 'T': return [inF, D.frThrone, 0];
    case 'P': return [null, D.frCols, 0]; case 'p': return [ID.frGravel, D.frCol, 0];
    case 'z': return [ID.frGravel, D.frSalSleep, 0]; case 'Z': return [ID.frGravel, D.frSalStatue, 0];
    case 'e': return [null, D.frBushEmber, 0]; case 'v': return [null, pick([D.frFlowers, D.frLily, D.frSprouts], r), 0];
    case 'q': return [ID.frSinterPl, 0, 0]; case '~': return [ID.water, 0, 0]; case 'r': return [ID.frSinter, D.frReeds, 0];
    case 'Q': return [ID.frSinterPl, D.frFountain, 0]; case 't': return [ID.frSinter, D.frTurq, 0];
    case 'm': return [inF, D.frCart, 0]; case 'o': return [ID.frGravel, pick(ORES, r), 0]; case 'i': return [null, D.frTorch, 0];
    case 'X': return [inF, D.frSkull, 0]; case 'c': return [ID.frGravel, r < 0.6 ? D.frCoal : 0, 0];
    case 's': return [null, r < 0.5 ? D.frSulfS : D.frSulfL, 0]; case 'y': return [null, r < 0.5 ? D.frObsS : D.frObsL, 0];
    case 'g': return [ID.frGravel, 0, 0]; case 'a': return [inF, D.frArch, 0];
  }
  return null;
}
// Dächer (render.js zeichnet sie wie Stadtdächer: durchsichtig, sobald man drinnen steht)
const ROOFS = new Map();
export function fireRoofsNear(x, y) {
  const s = seedOf(), gx = Math.floor(x / PC), gy = Math.floor(y / PC), out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = pnode(s, gx + dx, gy + dy); if (!n || !POI[n.poi].roof) continue;
    const k = s + ':' + n.gx + ':' + n.gy; let r = ROOFS.get(k);
    if (!r) { const P = POI[n.poi], x0 = n.x - (P.w >> 1), y0 = n.y - (P.h >> 1); let rx0 = 1e9, ry0 = 1e9, rx1 = -1e9, ry1 = -1e9;
      P.map.forEach((row, j) => [...row].forEach((ch, i) => { if ('#.DCFAWKubhk'.includes(ch) && ch !== ' ') { rx0 = Math.min(rx0, i); rx1 = Math.max(rx1, i); ry0 = Math.min(ry0, j); ry1 = Math.max(ry1, j); } }));
      const w = rx1 - rx0 + 1, h = ry1 - ry0 + 1;
      r = { id: 'fr' + k, x0: x0 + rx0, y0: y0 + ry0, w, h, mask: new Uint8Array(w * h).fill(1), st: 0, rt: ID.frRoof, wt: ID.frBrick, flat: false, snow: false, chim: n.poi === 'schmiede', tall: 1.2 };
      if (ROOFS.size > 200) ROOFS.clear(); ROOFS.set(k, r); }
    out.push(r); }
  return out;
}

// ---------------------------------------------------------------- Chunk
export function genFeuer(c, ctx) {
  const { ID: I, RF, CS } = ctx, s = small(ctx.s), x0 = c.cx * CS, y0 = c.cy * CS, key = (x, y) => x * 131072 + y;
  const land0 = (x, y) => base(s, x, y) + RF.bump(x, y) * 0.8;
  const PZ = new Map(), poiM = (x, y) => { const k = key(x, y); let v = PZ.get(k); if (v === undefined) { v = poiNear(s, x, y, 3) || 0; PZ.set(k, v); } return v; };
  const ISL = new Map(), isl = (x, y) => { const k = key(x, y); let v = ISL.get(k); if (v === undefined) { v = islandAt(s, x, y) || 0; ISL.set(k, v); } return v; };
  const RV = new Map(), river = (x, y) => { const k = key(x, y); let v = RV.get(k); if (v === undefined) { v = !RF.link(x, y) && RF.away(x, y, 2) && !poiM(x, y) && riverAt(s, x, y); RV.set(k, v); } return v; };
  const isLand = (x, y) => { if (poiM(x, y) || isl(x, y)) return 1; if (river(x, y)) return 0; const n = land0(x, y); if (n < 0) return RF.link(x, y) ? 1 : 0; return 1; };
  // Säulenterrassen auf einem groben Raster (wie die Riffterrassen im Wasserreich), hier bis zu drei Stufen
  const MW = 5, MH = 4, MR = new Map(), ML = [new Map(), new Map(), new Map(), new Map()], MP = new Map(), HB = new Map(), LP = new Map(), HF = new Map();
  const ter = (x, y) => { const t = fbm(x / 26, y / 26, s + 50, 3) + (land0(x, y) - 0.3) * 0.35 + (regionAt(s, x, y) === 'sinter' ? 0.08 : 0); return t > 0.26 ? 3 : t > 0.08 ? 2 : t > -0.1 ? 1 : 0; };
  const mRaw = (mx, my) => { const k = key(mx, my); let v = MR.get(k); if (v !== undefined) return v; v = 0; const ax = mx * MW, ay = my * MH, cx = ax + (MW >> 1), cy = ay + (MH >> 1);
    const pts = [[ax, ay], [ax + MW - 1, ay], [ax, ay + MH - 1], [ax + MW - 1, ay + MH - 1], [cx, cy]];
    if (Math.hypot(cx, cy) > 9 && RF.away(cx, cy, MW) && pts.every(([px, py]) => land0(px, py) > 0.05 && !RF.link(px, py) && !river(px, py) && !poiNear(s, px, py, 4))) v = ter(cx, cy);
    MR.set(k, v); return v; };
  // Nachbarblöcke höchstens eine Stufe auseinander (drei Durchgänge reichen bei höchstens drei Stufen)
  const mLevK = (mx, my, q) => { if (!q) return mRaw(mx, my); const k = key(mx, my), M = ML[q]; let v = M.get(k); if (v === undefined) { v = Math.min(mRaw(mx, my), 1 + Math.min(mLevK(mx + 1, my, q - 1), mLevK(mx - 1, my, q - 1), mLevK(mx, my + 1, q - 1), mLevK(mx, my - 1, q - 1))); M.set(k, v); } return v; };
  const mLev = (mx, my) => mLevK(mx, my, 3);
  const cl1 = v => Math.max(-1, Math.min(1, Math.round(v)));
  const dY = sg => cl1(fbm(sg * 0.55, 3.7, s + 71, 1) * 2.6), dX = rw => cl1(fbm(5.3, rw * 0.6, s + 72, 1) * 2.6);
  const pos = (x, y) => { const wx = x + dX(Math.floor(y / 2)), wy = y + dY(Math.floor(x / 3)), mx = Math.floor(wx / MW), my = Math.floor(wy / MH); return [mx, my, wx - mx * MW, wy - my * MH]; };
  const terAt = (x, y) => { const [mx, my, lx, ly] = pos(x, y), h = mLev(mx, my); if (!h) return 0;
    const sx = lx === 0 ? -1 : lx === MW - 1 ? 1 : 0, sy = ly === 0 ? -1 : ly === MH - 1 ? 1 : 0;
    return sx && sy && mLev(mx + sx, my) < h && mLev(mx, my + sy) < h && mLev(mx + sx, my + sy) < h ? h - 1 : h; };
  const landAt = (x, y) => isLand(x, y) || terAt(x, y) > 0;
  // Flüssiges auf den Terrassen: Quelle hinten + 2 Felder breiter Strom über die Vorderkante (Lavafall bzw. Sinterkaskade) in ein Becken
  // eine Stufe tiefer; selten ein stilles Becken. In den Sinterterrassen ist es türkises Wasser, sonst Lava.
  const liq = (mx, my) => regionAt(s, mx * MW + 2, my * MH + 2) === 'sinter' ? I.water : I.lava;
  const mWater = (mx, my) => { const k = key(mx, my); let v = MP.get(k); if (v !== undefined) return v; const h = mLev(mx, my), sin = liq(mx, my) === I.water; v = 0;
    if (h && mLev(mx, my + 1) === h - 1 && hash(mx, my, s + 63) < (sin ? 0.5 : 0.22)) v = 10 + ((hash(mx, my, s + 64) * 2) | 0) + 1;
    else if (h && hash(mx, my, s + 61) < (sin ? 0.3 : 0.05) && mLev(mx, my - 1) === h && mLev(mx - 1, my) === h && mLev(mx + 1, my) === h && mLev(mx, my + 1) === h) v = 1;
    MP.set(k, v); return v; };
  const fz = (x, y, k) => hash(x, y, s + k) < 0.5, inB = lx => lx >= 1 && lx <= MW - 2;
  const wetAt = (x, y) => { const [mx, my, lx, ly] = pos(x, y), w = mWater(mx, my);
    if (w === 1) { if (!inB(lx) || ly < 1 || ly > MH - 2) return 0; const corner = (lx === 1 || lx === MW - 2) && (ly === 1 || ly === MH - 2); return corner && fz(x, y, 65) ? 0 : liq(mx, my); }
    if (w > 10) { const c0 = w - 10; if (ly >= 1 && lx >= c0 && lx <= c0 + 1) return liq(mx, my);
      if (ly >= 1 && ly <= 2 && lx >= c0 - 1 && lx <= c0 + 2) return (lx === c0 - 1 || lx === c0 + 2) && ly === 1 && fz(x, y, 66) ? 0 : liq(mx, my); }
    const u = mWater(mx, my - 1); if (u > 10 && mLev(mx, my) === mLev(mx, my - 1) - 1) { const c0 = u - 10;
      if (ly >= 1 && ly <= 2 && lx >= c0 - 1 && lx <= c0 + 2) return (lx === c0 - 1 || lx === c0 + 2) && ly === 2 && fz(x, y, 68) ? 0 : liq(mx, my - 1);
      if (ly === 3 && lx >= c0 && lx <= c0 + 1 && mLev(mx, my + 1) >= mLev(mx, my)) return liq(mx, my - 1); }
    return 0; };
  const nearSea = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !landAt(x + dx, y + dy)) return true; return false; };
  const hb = (x, y) => { const k = key(x, y); let v = HB.get(k); if (v === undefined) { v = !landAt(x, y) || RF.link(x, y) || poiM(x, y) || isl(x, y) || nearSea(x, y) ? 0 : terAt(x, y); HB.set(k, v); } return v; };
  // Sicherheitsnetz: von jedem begehbaren Feld höchstens eine Stufe zum Nachbarn (Abstand bis 3 Felder geprüft)
  const lip = (x, y) => { const k = key(x, y); let v = LP.get(k); if (v !== undefined) return v; v = hb(x, y);
    for (let d = 1; d <= 3 && v > d - 1; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue; if (landAt(x + dx, y + dy)) v = Math.min(v, d + hb(x + dx, y + dy)); }
    LP.set(k, v); return v; };
  const wallAt = (x, y) => lip(x, y - 1) > lip(x, y);
  const nbOk = (x, y, t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => !landAt(x + dx, y + dy) || Math.abs(lip(x + dx, y + dy) - t) <= 1);
  const hAt = (x, y) => { const k = key(x, y); let v = HF.get(k); if (v !== undefined) return v; v = lip(x, y);
    if (landAt(x, y) && !wetAt(x, y) && !RF.link(x, y)) { const u = lip(x, y - 1), d = lip(x, y + 1);
      if (u === v + 1 && !wallAt(x - 1, y) && !wallAt(x + 1, y) && lip(x - 1, y) >= u && lip(x + 1, y) >= u && !wetAt(x, y - 1) && nbOk(x, y, u)) v = u;
      else if (d === v - 1 && !wallAt(x - 1, y + 1) && !wallAt(x + 1, y + 1) && lip(x - 1, y) < v && lip(x + 1, y) < v && !wetAt(x, y + 1) && nbOk(x, y, d)) v = d; }
    HF.set(k, v); return v; };
  const wetOk = (x, y) => { const w = wetAt(x, y); if (!w) return 0; const h = hAt(x, y); if (!h) return 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (landAt(X, Y) && hAt(X, Y) !== h && !(dy === -1 && hAt(X, Y) === h + 1 && wetAt(X, Y))) return 0; }
    return w; };
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx;
    const pn = poiM(x, y), pt = pn ? poiTile(s, pn, x, y) : null;
    if (pt) { c.f[i] = pt[0] ?? floorOf(s, x, y, 0); if (pt[1]) { c.b[i] = pt[1]; c.a[i] = pt[2]; } c.h[i] = 0; continue; }
    if (!landAt(x, y)) { c.f[i] = I.lava; if (river(x, y) && fordAt(s, x, y)) c.b[i] = hash(x, y, s + 16) < 0.5 ? DECO.frStep : DECO.frStep2; continue; } // Lava; Furten mit Basaltschollen
    const h = hAt(x, y), w = wetOk(x, y), shore = !landAt(x + 1, y) || !landAt(x - 1, y) || !landAt(x, y + 1) || !landAt(x, y - 1);
    let f;
    if (w) f = w;
    else if (RF.link(x, y)) f = land0(x, y) < 0 ? I.frCrust : I.frBasalt; // Pfade der Reichsorte: Basalt, über Lava ein Damm aus erkalteter Kruste
    else if (isl(x, y)) f = shore ? I.frCrust : I.frBasalt;
    else if (shore && !h) f = I.frCrust; // frisch erstarrte Kruste am Lavaufer
    else f = floorOf(s, x, y, h);
    c.f[i] = f; c.h[i] = h;
  }
  // Treppen an jedem Wandstück ab 3 Feldern (wie im Wasserreich), aus Basalt
  const wallOk = (x, y) => { const h0 = hAt(x, y); return hAt(x, y - 1) - h0 === 1 && landAt(x, y) && !wetAt(x, y) && !wetAt(x, y - 1) && landAt(x, y - 1) && landAt(x, y + 1) && hAt(x, y + 1) === h0 && !wetAt(x, y + 1) && !RF.link(x, y) && !poiM(x, y); };
  if (I.stair) for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx; if (!wallOk(x, y)) continue;
    let xs = x, xe = x; while (xs > x - 40 && wallOk(xs - 1, y) && hAt(xs - 1, y - 1) === hAt(x, y - 1)) xs--; while (xe < x + 40 && wallOk(xe + 1, y) && hAt(xe + 1, y - 1) === hAt(x, y - 1)) xe++;
    const len = xe - xs + 1, o = x - xs, mid = len <= 9 ? ((len - 1) >> 1) : 3;
    if (len >= 3 && (o - mid + 90) % 9 <= 1 && o >= mid && (len > 9 || o <= mid + 1)) { c.b[i] = I.stair; c.a[i] = 0; }
  }
  decorate(c, { ...ctx, s }, landAt, hAt, poiM, isl);
}
function floorOf(s, x, y, h) {
  const sp = fbm(x / 6, y / 6, s + 42, 2), pa = fbm(x / 8, y / 8, s + 43, 2);
  switch (regionAt(s, x, y)) {
    case 'sinter': return h ? (sp > 0.35 ? ID.frBasalt : ID.frSinter) : (sp > 0.2 ? ID.frBasalt : ID.frSinter);
    case 'schwefel': return sp > 0.25 ? ID.frBasalt : pa < -0.3 ? ID.frAsh : ID.frSulfur;
    case 'obsidian': return sp > 0.3 ? ID.frBasalt : ID.frObsid;
    case 'asche': return pa > 0.3 ? ID.frMeadow : sp > 0.3 ? ID.frBasalt : ID.frAsh;
    default: return h ? (pa > 0.42 ? ID.frMeadow : ID.frBasalt) : (pa > 0.3 ? ID.frMeadow : sp < -0.42 ? ID.frAsh : ID.frBasalt);
  }
}
// Bewuchs je Gegend: Bäume in einem lockeren 3er-Raster, Kleines in Flecken, Seltenes einzeln; Geysire am Fuß der Terrassenwände
function decorate(c, ctx, landAt, hAt, poiM, isl) {
  const { s, ID: I, RF, CS, ax, ay } = ctx, x0 = c.cx * CS, y0 = c.cy * CS, D = DECO;
  const solidB = (x, y) => { const lx = x - x0, ly = y - y0; return lx >= 0 && ly >= 0 && lx < CS && ly < CS && c.b[ly * CS + lx]; };
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx, f = c.f[i];
    if (c.b[i] || Math.hypot(x - ax, y - ay) < 5 || RF.near(x, y) || RF.link(x, y) || poiM(x, y)) continue;
    const r = hash(x, y, s + 700), r2 = (r * 7919.37 + hash(y, x, s + 3301) * 0.5) % 1, patch = fbm(x / 6, y / 6, s + 702, 2);
    if (f === I.lava) { // vereinzelte Schollen nah am Ufer (Seen und Ströme)
      if (r < 0.03 && (landAt(x + 1, y) || landAt(x - 1, y) || landAt(x, y - 1) || landAt(x, y + 1)) && !c.h[i]) c.b[i] = r2 < 0.5 ? D.frStep : D.frStep2;
      continue; }
    if (f === I.water) continue;
    const n = isl(x, y); if (n) { // Schatzinsel: Truhe in der Mitte, Säulen und Blüten
      if (x === Math.round(n.x) && y === Math.round(n.y)) { c.b[i] = OBJ.CHEST_G; c.a[i] = lootIdx('fr_island'); }
      else if (r < 0.3 && f !== I.frCrust) c.b[i] = pick([D.frBushEmber, D.frCol, D.frFlowers, D.frSulfL, D.frObsS], r2);
      continue; }
    const h0 = hAt(x, y); let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if (hAt(x + dx, y + dy) !== h0) { edge = true; break; }
    // Geysir am Fuß einer Terrassenwand: die Wand ist das Feld (x, y-1) (sein Nordnachbar liegt eine Stufe höher), der Geysir steht davor
    // auf (x, y) und hebt dich beim Ausbruch hinauf
    if (hAt(x, y - 1) === h0 && hAt(x, y - 2) === h0 + 1 && landAt(x, y - 2) && landAt(x, y - 3) && hAt(x, y - 3) >= h0 + 1 && !solidB(x, y - 1) && f !== I.water && r < 0.05) { c.b[i] = regionAt(s, x, y) === 'sinter' ? D.frGeyser : D.frLavaVent; continue; } // Wassergeysir nur im Sinter
    if (edge) continue;
    const reg = regionAt(s, x, y);
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx - x0, Y = y + dy - y0; return X >= 0 && Y >= 0 && X < CS && Y < CS && c.f[Y * CS + X] === I.water; });
    if (wet) { if (r < 0.4) c.b[i] = pick([D.frReeds, D.frReeds, D.frTurq, D.frSulfS], r2); continue; }
    if (f === I.frCrust) { if (r < 0.05) c.b[i] = pick([D.frMagma, D.frCoal, D.frCol], r2); continue; }
    if (r > 0.975 && r < 0.979 && reg !== 'sinter') c.b[i] = pick(ORES, r2); // Erz im Basalt
  }
  // Bewuchs mit Sinn (19.12.): Haine aus einer Baumart mit Saum, Beete aus einer Art, Szenen je Gegend, Seltenes einzeln (js/platzierung.js)
  const okF = (x, y) => { const lx = x - x0, ly = y - y0; if (lx < 0 || ly < 0 || lx >= CS || ly >= CS) return false; const i = ly * CS + lx, f = c.f[i];
    if (!f || f === I.lava || f === I.water || f === I.frCrust || c.b[i] || Math.hypot(x - ax, y - ay) < 5 || RF.near(x, y) || RF.link(x, y) || poiM(x, y) || isl(x, y)) return false;
    const h0 = hAt(x, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (hAt(x + dx, y + dy) !== h0) return false; return true; };
  placeNature(c, { s, CS, ok: okF, cfg: (x, y) => FRNAT[regionAt(s, x, y)] });
}
const FRNAT = (() => { const D = DECO; return {
  garten: { gp: 0.6, trees: [[D.frTreeEmber], [D.frTreeEmber, D.frTreeEmberS], [D.frWillow], [D.frPalm]], ring: [D.frFlowers, D.frBushEmber, D.frFern], bp: 0.45, beds: [D.frFlowers, D.frBushGold, D.frLily, D.frSprouts, D.frFern],
    sp: 0.4, scenes: [[[0, 0, D.frSalSleep], [1, 1, D.frFlowers], [-1, 1, D.frFlowers]], [[0, 0, D.frLamp], [1, 0, D.frBushGold], [-1, 1, D.frFern]], [[0, 0, D.frCols], [1, 1, D.frObsS], [-1, 0, D.frSprouts]]], rare: [D.frMagma, D.frCol, D.frObsL], rp: 0.003 },
  sinter: { gp: 0.35, trees: [[D.frTreeSulf], [D.frPalm]], ring: [D.frReeds, D.frTurq], bp: 0.3, beds: [D.frTurq, D.frReeds, D.frBushGold],
    sp: 0.4, scenes: [[[0, 0, D.frFountain], [1, 1, D.frTurq], [-1, 1, D.frTurq], [0, 2, D.frReeds]], [[0, 0, D.frCol], [1, 0, D.frSulfS], [0, 1, D.frSprouts]]], rare: [D.frTurq, D.frSulfL], rp: 0.003 },
  schwefel: { gp: 0.4, trees: [[D.frTreeSulf], [D.frTreeSulf, D.frTreeAsh]], ring: [D.frSulfS, D.frAshGrass], bp: 0.35, beds: [D.frSulfS, D.frAshGrass, D.frThorn],
    sp: 0.5, scenes: [[[0, 0, D.frFumarole], [1, 1, D.frSulfL], [-1, 1, D.frSulfS], [1, -1, D.frSulfS]], [[0, 0, D.frSulfPool], [2, 0, D.frSulfL], [1, 1, D.frCoal]], [[0, 0, D.frMagma], [1, 0, D.frCoal], [0, 1, D.frThorn]]], rare: [D.frCols, D.frSulfL], rp: 0.003 },
  obsidian: { gp: 0.45, trees: [[D.frTreeObs], [D.frShroomT]], ring: [D.frObsS, D.frShrooms], bp: 0.3, beds: [D.frObsS, D.frShrooms, D.frFern],
    sp: 0.45, scenes: [[[0, 0, D.frObelisk], [1, 1, D.frObsS], [-1, 1, D.frObsS]], [[0, 0, D.frArch], [2, 1, D.frObsL]], [[0, 0, D.frObsL], [1, 0, D.frObsS], [0, 1, D.frMagma]]], rare: [D.frCols, D.frObsL], rp: 0.003 },
  asche: { gp: 0.7, trees: [[D.frTreeAsh], [D.frWillow], [D.frShroomT], [D.frTreeAsh, D.frTreeEmberS]], ring: [D.frAshGrass, D.frThorn, D.frShrooms], bp: 0.35, beds: [D.frAshGrass, D.frThorn, D.frShrooms, D.frBushEmber],
    sp: 0.45, scenes: [[[0, 0, D.frSkull], [1, 1, D.frUrns], [-1, 1, D.frCoal]], [[0, 0, D.frUrns], [1, 0, D.frUrns], [0, 1, D.frAshGrass]], [[0, 0, D.frSalSleep], [1, 0, D.frCol]]], rare: [D.frCol, D.frSkull], rp: 0.002 },
}; })();

// ---------------------------------------------------------------- Mechaniken
// Geysire: eigener Takt je Ort (4–6,5 s), Ausbruch ~1,6 s. In dieser Zeit hebt „Aufsteigen“ dich auf die Terrasse dahinter.
export const geyserPhase = (x, y, t) => { const P = 4 + hash(x, y, 1301) * 2.5, q = (t + hash(x, y, 1302) * P) % P; return q < 0.8 ? 1 : q < 2.4 ? 2 : 0; }; // 0 ruhig · 1 brodelt · 2 Ausbruch
let C = null; // Spiel-Schnittstelle aus game.js (vermeidet Kreis-Importe): { G, UI, sfx, getB, getF, setF, walkable, travel, count, take, give, fx, time }
export function frBind(api) { C = api; }
export function frLabel(b, x, y) {
  if (!C || C.G.L !== FR) return null;
  if (b === DECO.frGeyser || b === DECO.frLavaVent) return 'Aufsteigen'; if (b === DECO.frForge) return 'Schmelzen'; if (b === DECO.frAnvil) return 'Schmieden';
  if (b === DECO.frShrine) return 'Beten'; if (b === DECO.frFountain) return 'Schöpfen'; if (b === DECO.frThrone) return 'Setzen';
  return null;
}
export function frUse(b, x, y) {
  if (!C || C.G.L !== FR) return false; const { G, UI } = C;
  if (b === DECO.frGeyser || b === DECO.frLavaVent) { const lv = b === DECO.frLavaVent, nm = lv ? 'Der Glutschlot' : 'Der Geysir';
    if (geyserPhase(x, y, C.time()) !== 2) { UI.toast?.(nm + (lv ? ' grollt' : ' brodelt') + ' … warte auf den Ausbruch!'); return true; }
    for (let k = 2; k <= 4; k++) if (C.walkable(FR, x, y - k)) { C.sfx(lv ? 'dash' : 'splash'); C.fx(x + 0.5, y - 0.5); C.travel(FR, x + 0.5, y - k + 0.6); UI.toast?.(nm + ' schleudert dich hinauf!'); return true; }
    UI.toast?.('Oben ist kein Platz zum Landen.'); return true; }
  if (b === DECO.frForge) { G.fuel = Math.max(G.fuel || 0, (DB.cookT || 10) * 64); UI.toast?.('Die Lava heizt den Ofen – hier brauchst du keinen Brennstoff.'); UI.panel?.('smelt'); return true; }
  if (b === DECO.frAnvil) { UI.panel?.('smith'); return true; }
  if (b === DECO.frShrine) { const k = 'frs:' + x + ',' + y; G.flags.frShr = G.flags.frShr || [];
    if (G.flags.frShr.includes(k)) { UI.toast?.('Die Flammen im Schrein brennen ruhig.'); return true; }
    G.flags.frShr.push(k); for (const P of G.party) P.hp = Math.max(P.hp, C.maxHp(P)); C.give('fr_crystal', 1); C.sfx('heal'); UI.toast?.('Wärme fließt durch dich – alle geheilt. Im Schrein liegt ein Feuerkristall.'); return true; }
  if (b === DECO.frFountain) { const k = 'frf:' + x + ',' + y; G.flags.frFnt = G.flags.frFnt || {}; const day = G.day || 0;
    if (G.flags.frFnt[k] === day) { UI.toast?.('Der Brunnen füllt sich erst morgen wieder.'); return true; }
    G.flags.frFnt[k] = day; C.give('fr_cool', 3); C.sfx('splash'); UI.toast?.('Du schöpfst 3× Sinterwasser. Damit kühlst du Lava zu fester Kruste.'); return true; }
  if (b === DECO.frThrone) { UI.say?.('Ein Thron aus schwarzem Glas. Er ist warm, als hätte eben noch jemand darauf gesessen.'); return true; }
  return false;
}
// Sinterwasser auf Lava: das Feld und die angrenzenden Lavafelder (Kreuz) erstarren zu begehbarer Kruste
export function coolLava(x, y) {
  if (!C) return false; const { G, UI } = C, L = G.L;
  if (C.getF(L, x, y) !== ID.lava) return false;
  if (C.count('fr_cool') < 1) { UI.toast?.('Dazu brauchst du Sinterwasser (Sinterbrunnen, Sinterperlen).'); return true; }
  C.take('fr_cool', 1); let n = 0;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (C.getF(L, X, Y) === ID.lava && !C.getB(L, X, Y)) { C.setF(L, X, Y, ID.frCrust); C.fx(X + 0.5, Y + 0.5); n++; } }
  C.sfx('fall'); if (!G.flags.frCoolTip) { G.flags.frCoolTip = 1; UI.toast?.('Zisch! Die Lava erstarrt zu Kruste – darauf kannst du gehen.'); }
  return n > 0;
}

// ---------------------------------------------------------------- Drops, Beute, Rezepte, Symbole
// [Schlüssel, Name, Feld im Bogen fr_items, Art, Beschreibung, (Essen: Hunger, Leben)]
const ITEMS = [
  ['fr_blossom', 'Glutblüte', 0, 'material', 'Glimmt noch lange nach dem Pflücken. Riecht nach Rauch und Honig.'],
  ['fr_sulfur', 'Schwefelbrocken', 1, 'material', 'Gelb, bröselig und streng. Brennt mit blauer Flamme.'],
  ['fr_obsid', 'Obsidianscherbe', 2, 'material', 'Schwarzes Glas mit violettem Schimmer. Schärfer als jede Klinge.'],
  ['fr_crystal', 'Feuerkristall', 3, 'material', 'In ihm flackert eine kleine Flamme, die nie ausgeht.'],
  ['fr_ash', 'Aschenstaub', 4, 'material', 'Feine graue Asche aus dem Aschewald. Guter Dünger.'],
  ['fr_shell', 'Lavakäferpanzer', 5, 'material', 'Leicht, hart und hitzefest. Die Käfer werfen ihn ab, wenn sie wachsen.'],
  ['fr_scale', 'Salamanderschuppe', 6, 'material', 'Schimmert orange. Salamander verlieren sie im Schlaf.'],
  ['fr_fruit', 'Glutfrucht', 7, 'nahrung', 'Warm, süß und ein bisschen scharf.', 6, 4],
  ['fr_shroom', 'Feuerpilz', 8, 'nahrung', 'Schmeckt geröstet am besten – also so, wie er wächst.', 4, 3],
  ['fr_pearl', 'Sinterperle', 9, 'material', 'Wächst in den heißen Quellen, Schicht um Schicht.'],
  ['fr_core', 'Magmakern', 10, 'material', 'Ein Stück Herz des Reichs. Pulsiert in der Hand.'],
  ['fr_cool', 'Sinterwasser', 11, 'material', 'Kühles Quellwasser. Auf Lava gegossen erstarrt sie zu Kruste (antippen oder Aktion).'],
  ['fr_ingot', 'Obsidianbarren', 12, 'material', 'Geschmolzene und gegossene Scherben. Schwer und glatt.'],
  ['fr_feather', 'Phönixfeder', 13, 'material', 'Federleicht und glühend. Sehr selten.'],
  ['fr_bulb', 'Feuerlilienknolle', 14, 'nahrung', 'Knackig und mild – überraschend für eine Feuerpflanze.', 3, 2],
  ['fr_brick', 'Basaltstein', 15, 'material', 'Ein sauber gebrochener Säulenstein.'],
];
let regDone = false;
export function registerFeuer() {
  if (regDone) return;
  for (const [k, n, , typ, d, hu, hp] of ITEMS) {
    const st = /core|feather/.test(k) ? 9 : /crystal|pearl|ingot|scale/.test(k) ? 6 : 3;
    if (!DB.I.has(k)) DB.I.set(k, { k, typ: 'item', n, kat: typ === 'nahrung' ? 'Nahrung' : 'Materialien', st, sx: 64, d });
    if (typ === 'nahrung') DB.food[k] = { n, hp, f: hu * 2 };
  }
  Object.assign(DB.loot, {
    fr_small: [['fr_blossom', 2, 4, 0.7], ['fr_fruit', 1, 3, 0.6], ['fr_cool', 1, 3, 0.6], ['fr_sulfur', 1, 3, 0.5], ['fr_obsid', 1, 2, 0.45], ['pot_heal', 1, 1, 0.45], ['fr_scale', 1, 2, 0.3], ['fr_pearl', 1, 1, 0.3], ['fr_crystal', 1, 1, 0.2], ['raw_sonnit', 1, 2, 0.2]],
    fr_forge: [['fr_ingot', 1, 2, 0.8], ['fr_core', 1, 1, 0.5], ['fr_brick', 2, 4, 0.6], ['raw_sonnit', 1, 3, 0.6], ['fr_cool', 2, 3, 0.6], [7074, 4, 8, 0.4], ['fr_crystal', 1, 2, 0.35], ['ar_sonnit_helm', 1, 1, 0.12], ['ar_sonnit_chest', 1, 1, 0.08]],
    fr_temple: [['fr_crystal', 1, 3, 0.8], ['fr_core', 1, 1, 0.5], ['fr_obsid', 2, 4, 0.5], ['fr_feather', 1, 1, 0.2], ['raw_aether', 1, 1, 0.3], ['nebulit', 1, 2, 0.3], ['ar_sonnit_boots', 1, 1, 0.12], ['ar_sonnit_helm', 1, 1, 0.1], ['cl_cape_red', 1, 1, 0.06]],
    fr_mine: [['raw_sonnit', 2, 4, 0.8], ['coal', 3, 6, 0.8], ['fr_core', 1, 1, 0.4], ['ruby', 1, 2, 0.35], ['nebulit', 1, 1, 0.25], ['fr_sulfur', 2, 4, 0.5], ['fr_cool', 1, 2, 0.5]],
    fr_island: [['fr_core', 1, 2, 0.8], ['fr_feather', 1, 1, 0.35], ['fr_crystal', 2, 3, 0.7], ['fr_ingot', 1, 2, 0.5], ['ruby', 1, 3, 0.4], ['ar_sonnit_chest', 1, 1, 0.12], ['cl_cape_red', 1, 1, 0.08]],
  });
  const add = (o, n, st, ...ing) => DB.recipes.push({ o: K(o), n, st, ing: ing.map(([alts, m]) => ({ alts: (Array.isArray(alts) ? alts : [alts]).map(K), n: m })), id: DB.recipes.length, custom: 1 });
  add('fr_cool', 4, 'hand', ['fr_pearl', 1]);                                       // Sinterperle löst sich in Wasser
  add('pot_heal', 2, 'cauldron', ['fr_fruit', 2], ['fr_blossom', 1]);
  add('pot_energy', 2, 'cauldron', ['fr_blossom', 3], ['fr_sulfur', 1]);
  add('pot_shield', 1, 'cauldron', ['fr_shell', 2], ['fr_scale', 1]);
  add('pot_light', 1, 'cauldron', ['fr_crystal', 1], ['fr_shroom', 1]);
  add('fr_ingot', 1, 'table', ['fr_obsid', 4], ['fr_core', 1]);
  add(16, 4, 'hand', ['fr_brick', 2]);                                               // Basaltziegel
  add(8215, 4, 'table', ['fr_brick', 3]);                                            // Basalt-Bodenplatten
  add(28, 2, 'table', ['fr_crystal', 1], ['fr_brick', 1]);                           // Glutlaterne
  add(7076, 4, 'table', ['fr_pearl', 1], [8300, 2]);                                 // Sinterplatten
  add(11031, 4, 'table', ['fr_core', 1], ['fr_brick', 2]);                           // Erkaltete Lava (Boden)
  // zweiter Weg zur Sonnit-Rüstung (Sonnenmetall) und zum roten Umhang – mit Feuer-Materialien
  add('ar_sonnit_helm', 1, 'table', ['fr_ingot', 2], ['fr_scale', 3], ['fr_crystal', 1]);
  add('ar_sonnit_chest', 1, 'table', ['fr_ingot', 4], ['fr_shell', 4], ['fr_core', 1]);
  add('ar_sonnit_boots', 1, 'table', ['fr_ingot', 2], ['fr_scale', 2], ['fr_shell', 2]);
  add('cl_cape_red', 1, 'loom', ['fr_feather', 2], ['fr_scale', 4], ['fr_blossom', 6]);
  if (sheetCell('fr_items', 0)) for (const [k, , cell] of ITEMS) { const sc = sheetCell('fr_items', cell), cv = mk(32, 32); cv.getContext('2d').drawImage(sc.im, sc.sx, sc.sy, 32, 32, 0, 0, 32, 32); setIcon(k, cv); }
  regDone = true;
}
