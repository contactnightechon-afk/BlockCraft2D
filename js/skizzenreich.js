// ---------- Kritzelreich (Ebene 103, im Code „Skizzenreich“) ----------
// Konzeptblatt Dimensionen: Variante A (Farbinsel auf Zeichenpapier, art/gen/dim_skizze_a.png) und B (Pastell-Aquarell, Papierklippen,
// Tintenteiche mit Papierbooten, Origami-Kraniche, Kritzelwesen, art/gen/dim_skizze_b.png). Bilder: ChatGPT-Bögen sk_* (18.12.2026).
// Gegenden (weich ineinander): Papierwiese (alles nur vorgezeichnet, wird ausgemalt) · Aquarellgarten · Tintenmoor (Tintenteiche) ·
// Kritzelwald (Knäuel aus Bleistiftstrichen) · Faltgebirge (Papierterrassen, Origami-Dörfer) · Zeichentisch (Riesenwerkzeug).
// Platzierung mit Sinn (Wunsch 18.12.: keine zufällig wiederholten Requisiten): Haine aus EINER Baumart mit Blumensaum, Blumenbeete aus
// EINER Blumenart, kleine Szenen je Gegend (Malplatz, umgefallener Riesenbleistift mit Spänen …), Laternen entlang der Kartonwege,
// Schilf an Tintenufern, Seltenes einzeln und nie gleich nebeneinander.
// Eigene Mechaniken: Bleistift zeichnet Brückenlinien ins leere Papier (Ausmalen macht sie begehbar) · Radiergummi radiert Kritzelknäuel weg ·
// Papierboote setzen über Tintenteiche über · Kranichtürme fliegen dich mit einem Origami-Kranich zum nächsten Turm · Anspitzer spitzt
// den Bleistift nach · Farbgläser geben täglich Farbe · Radierlinge verwischen frisch Gemaltes.
import { hash, fbm } from './util.js';
import { DECO, DB, OBJ, K } from './data.js';
import { setIcon, sheetCell, mk, ART } from './art.js';
import { realmField, SK, isSketch } from './realms.js';
import { W, ID, lootIdx } from './world.js';
import { MOBS } from './entities.js';

export const SKL = 103;
const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];
const small = s => ((s % 99991) + 99991) % 99991;
const seedOf = () => small(W.seed + SKL * 1000);
export const skSeed = seedOf;
export const PENCIL_MAX = 40, ERASER_MAX = 12;

// ---------------------------------------------------------------- Grundformen
const base = (s, x, y) => fbm(x / 36, y / 36, s, 4) + 0.2 + Math.max(0, 1 - Math.hypot(x, y) / 14) * 0.9;
// Gegend: 'papier' | 'aquarell' | 'tinte' | 'kritzel' | 'falt' | 'tisch'
const RG = new Map();
export function regionAt(s, x, y) {
  const k = x * 131072 + y; let v = RG.get(k); if (v) return v;
  if (Math.hypot(x, y) < 16) v = 'papier';
  else { const b1 = fbm(x / 50, y / 50, s + 40, 2), b2 = fbm(x / 44, y / 44, s + 41, 2), b3 = fbm(x / 60, y / 60, s + 42, 2);
    v = b2 > 0.3 ? 'tinte' : b1 > 0.3 ? 'falt' : b1 < -0.32 ? 'kritzel' : b2 < -0.3 ? 'tisch' : b3 > 0.18 ? 'aquarell' : 'papier'; }
  if (RG.size > 300000) RG.clear(); RG.set(k, v); return v;
}

// ---------------------------------------------------------------- Orte (Zeichenpläne, Mitte = Mitte des Plans)
// . Zeichentisch-Dielen · _ Kartonweg · p Zeichenpapier · f Farbkleckse-Boden · ~ Tinte · C Truhe · c Kartontruhe
// E Staffelei · e Staffelei mit Bild · P Palette · J/j Farbglas blau/grün · S Malhocker · K Wachsmalkasten · Q Stiftebecher · Z Zirkel
// B Riesenbleistift · R Riesenradiergummi · r Radierkrümel · h Späne · s Papierstapel · X Anspitzer · T Stempel · I umgekippte Tinte · q Tintenfass
// H Papierhaus · W Kranichturm · n kleiner Kranich · b Papierbank · L Papierlaterne · l Wachsmallaterne · o Papierboot · y Seerose · k Tintenschilf
// # Kritzelknäuel · t Origami-Tulpen · v Aquarellblumen · u Linealpfahl · F Papierfarn · M Gliederpuppe · 1 Faltbaum · 2 Aquarellflieder · 3 Tintenweide
const POI = {
  atelier: { n: 'Freiluftatelier', loot: 'sk_atelier', map: [
    '  L  v  L  ',
    ' ......... ',
    ' .E.S.e.P. ',
    ' .J.....j. ',
    ' ..K.C.Q.. ',
    ' ......... ',
    '  v  _  v  ',
  ] },
  tisch: { n: 'Riesenschreibtisch', loot: 'sk_tisch', map: [
    '  h  h   r  ',
    ' h B   R rr ',
    '  hh   r    ',
    '    _C_   Z ',
    ' s  ___  q  ',
    '  T I   X K ',
  ] },
  teich: { n: 'Tintenteich', loot: 'sk_island', map: [
    '   k y k   ',
    ' kk~~~~~kk ',
    'k~~~~~~~~~k',
    '~~~~~pp~~~~',
    '~~~~pCp~~~~',
    'k~~~~pp~~~k',
    ' k~~~~~~~k ',
    '  kk~o~kk  ',
    '   L b     ',
  ] },
  faltdorf: { n: 'Faltdorf', loot: 'sk_small', map: [
    '  1   F   1  ',
    ' t H  _  H t ',
    '  ___W___    ',
    ' t H _n_ H t ',
    '   b _C_ L   ',
    '  1   _   1  ',
  ] },
  nest: { n: 'Kritzelnest', loot: 'sk_nest', map: [
    '   #####   ',
    '  ##   ##  ',
    ' ## h  r## ',
    ' #   C   # ',
    ' ##  r  ## ',
    '  ##   ##  ',
    '   #####   ',
  ] },
  galerie: { n: 'Galerie im Grünen', loot: 'sk_galerie', map: [
    ' L   u   L ',
    ' e  e e  e ',
    '  _______  ',
    ' b   C   b ',
    '  v  M  v  ',
  ] },
  turm: { n: 'Kranichturm', loot: 'sk_small', map: [
    '  n     n  ',
    ' L  _W_  L ',
    '   _____   ',
    ' F   b   F ',
  ] },
  malgarten: { n: 'Malgarten', loot: 'sk_small', map: [
    '  2   v   2  ',
    ' v  ffff   v ',
    '   fJffjf    ',
    ' v  ffPff  v ',
    '  2   b   2  ',
  ] },
};
for (const p of Object.values(POI)) { p.h = p.map.length; p.w = Math.max(0, ...p.map.map(r => r.length)); p.map.forEach((row, j) => { const i = row.indexOf('W'); if (i >= 0) p.tw = [i - (p.w >> 1), j - (p.h >> 1)]; }); }
const KINDS = {
  papier: ['galerie', 'atelier', 'turm', 'malgarten'], aquarell: ['malgarten', 'atelier', 'teich', 'turm'], tinte: ['teich', 'teich', 'atelier', 'turm'],
  kritzel: ['nest', 'nest', 'tisch', 'turm'], falt: ['faltdorf', 'faltdorf', 'turm', 'galerie'], tisch: ['tisch', 'tisch', 'atelier', 'malgarten'],
};
const PC = 44, PN = new Map(), RFC = new Map();
function rfOf(x, y) { const gx = Math.floor(x / 64), gy = Math.floor(y / 64), k = gx + ':' + gy; let r = RFC.get(k); if (!r) { r = realmField(SKL, gx * 64 - 32, gy * 64 - 32, 128); if (RFC.size > 400) RFC.clear(); RFC.set(k, r); } return r; }
function pnode(s, gx, gy) {
  const k = s + ':' + gx + ':' + gy; let n = PN.get(k); if (n !== undefined) return n; n = null;
  if ((gx || gy) && hash(gx, gy, s + 901) < 0.85) {
    const x = gx * PC + 9 + Math.floor(hash(gx, gy, s + 902) * (PC - 18)), y = gy * PC + 9 + Math.floor(hash(gx, gy, s + 903) * (PC - 18));
    const kind = pick(KINDS[regionAt(s, x, y)], hash(gx, gy, s + 904)), P = POI[kind];
    const hw = (P.w >> 1) + 2, hh = (P.h >> 1) + 2, rf = rfOf(x, y);
    const pts = [[x, y], [x - hw, y - hh], [x + hw, y - hh], [x - hw, y + hh], [x + hw, y + hh]];
    if (Math.hypot(x, y) > 24 && pts.every(([px, py]) => base(s, px, py) > 0.03 && rf.away(px, py, 4) && !rf.link(px, py))) n ={ x, y, poi: kind, gx, gy, reg: regionAt(s, x, y) };
  }
  if (PN.size > 20000) PN.clear(); PN.set(k, n); return n;
}
function poiNear(s, x, y, m) {
  const gx = Math.floor(x / PC), gy = Math.floor(y / PC);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = pnode(s, gx + dx, gy + dy); if (!n) continue; const P = POI[n.poi];
    if (Math.abs(x - n.x) <= (P.w >> 1) + m && Math.abs(y - n.y) <= (P.h >> 1) + m) return n; }
  return null;
}
export function skPlaces(rad = 3) { const s = seedOf(), out = []; for (let gy = -rad; gy <= rad; gy++) for (let gx = -rad; gx <= rad; gx++) { const n = pnode(s, gx, gy); if (n) out.push({ ...n, name: POI[n.poi].n }); } return out; }
// Kranichtürme in der Nähe (Weltkoordinaten des Turms)
function towersNear(x, y, rad = 4) { const s = seedOf(), gx = Math.floor(x / PC), gy = Math.floor(y / PC), out = [];
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const n = pnode(s, gx + dx, gy + dy); if (n && POI[n.poi].tw) out.push([n.x + POI[n.poi].tw[0], n.y + POI[n.poi].tw[1], POI[n.poi].n]); }
  return out; }
// Schatzinseln im leeren Papier: nur mit dem Bleistift (Brücke zeichnen) erreichbar
const IC = 24, IN = new Map();
function inode(s, gx, gy) {
  const k = s + ':' + gx + ':' + gy; let n = IN.get(k); if (n !== undefined) return n; n = null;
  if (hash(gx, gy, s + 911) < 0.75) { const x = gx * IC + 6 + Math.floor(hash(gx, gy, s + 912) * (IC - 12)), y = gy * IC + 6 + Math.floor(hash(gx, gy, s + 913) * (IC - 12));
    let ok = base(s, x, y) < -0.08 && rfOf(x, y).away(x, y, 6);
    for (let a = 0; a < 8 && ok; a++) { const px = x + Math.cos(a * 0.785) * 4.5, py = y + Math.sin(a * 0.785) * 4.5; if (base(s, px, py) > -0.01) ok = false; }
    if (ok) n = { x, y, r: 2.2 + hash(gx, gy, s + 914) * 0.9 }; }
  if (IN.size > 20000) IN.clear(); IN.set(k, n); return n;
}
function islandAt(s, x, y) {
  const gx = Math.floor(x / IC), gy = Math.floor(y / IC);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = inode(s, gx + dx, gy + dy); if (n && Math.hypot(x - n.x, y - n.y) < n.r + (hash(x, y, s + 915) - 0.5) * 0.6) return n; }
  return null;
}
export function skIslands(rad = 4) { const s = seedOf(), out = []; for (let gy = -rad; gy <= rad; gy++) for (let gx = -rad; gx <= rad; gx++) { const n = inode(s, gx, gy); if (n) out.push({ ...n }); } return out; }

function poiTile(s, n, x, y) {
  const P = POI[n.poi], lx = x - n.x + (P.w >> 1), ly = y - n.y + (P.h >> 1);
  if (ly < 0 || ly >= P.h || lx < 0) return null; const ch = P.map[ly][lx]; if (!ch || ch === ' ') return null;
  const r = hash(x, y, s + 840), D = DECO, deck = ID.skDesk, path = ID.skFold, pap = ID.skPaper; // Wege in den Orten: ruhiges Faltpapier (Karton fleckte im weichen Übergang)
  switch (ch) {
    case '.': return [deck, 0, 0]; case '_': return [path, 0, 0]; case 'p': return [pap, 0, 0]; case 'f': return [ID.skSplashF, 0, 0];
    case '~': return [ID.water, 0, 0]; case 'C': return [null, OBJ.CHEST_G, lootIdx(P.loot)]; case 'c': return [null, D.skCardChest, 0];
    case 'E': return [null, D.skEasel, 0]; case 'e': return [null, D.skEaselPic, 0]; case 'P': return [null, D.skPalette, 0];
    case 'J': return [null, D.skJarBlue, 0]; case 'j': return [null, D.skJarGreen, 0]; case 'S': return [null, D.skStool, 0];
    case 'K': return [null, D.skCrayonBox, 0]; case 'Q': return [null, D.skPencilCup, 0]; case 'Z': return [null, D.skCompass, 0];
    case 'B': return [null, D.skPencilBig, 0]; case 'R': return [null, D.skEraserBig, 0]; case 'r': return [null, D.skCrumbs, 0]; case 'h': return [null, D.skShav, 0];
    case 's': return [null, D.skPaperStack, 0]; case 'X': return [null, D.skSharpener, 0]; case 'T': return [null, D.skStamp, 0]; case 'I': return [null, D.skInkSpill, 0]; case 'q': return [null, D.skQuill, 0];
    case 'H': return [path, D.skPaperHouse, 0]; case 'W': return [path, D.skCraneTower, 0]; case 'n': return [null, D.skCraneSmall, 0]; case 'b': return [null, D.skBench, 0];
    case 'L': return [null, D.skLantern, 0]; case 'l': return [null, D.skCrayonLamp, 0]; case 'o': return [ID.water, D.skBoat, 0]; case 'y': return [ID.water, D.skLily, 0]; case 'k': return [null, D.skReeds, 0];
    case '#': return [null, D.skScribble, 0]; case 't': return [null, D.skTulip, 0]; case 'v': return [null, pick([D.skFlBlue, D.skFlPink, D.skFlDaisy], hash(n.gx, n.gy, 77)), 0];
    case 'u': return [null, D.skRuler, 0]; case 'F': return [null, D.skFern, 0]; case 'M': return [null, D.skMannequin, 0];
    case '1': return [null, D.skTreeFold, 0]; case '2': return [null, D.skTreeLav, 0]; case '3': return [null, D.skTreeInk, 0];
  }
  return null;
}

// ---------------------------------------------------------------- Chunk
export function genSkizze(c, ctx) {
  const { ID: I, RF, CS } = ctx, s = small(ctx.s), x0 = c.cx * CS, y0 = c.cy * CS, key = (x, y) => x * 131072 + y;
  const land0 = (x, y) => base(s, x, y) + RF.bump(x, y) * 0.8;
  const PZ = new Map(), poiM = (x, y) => { const k = key(x, y); let v = PZ.get(k); if (v === undefined) { v = poiNear(s, x, y, 3) || 0; PZ.set(k, v); } return v; };
  const ISL = new Map(), isl = (x, y) => { const k = key(x, y); let v = ISL.get(k); if (v === undefined) { v = islandAt(s, x, y) || 0; ISL.set(k, v); } return v; };
  const isLand = (x, y) => poiM(x, y) || isl(x, y) || land0(x, y) >= 0 ? 1 : 0;
  // Faltgebirge: Papierterrassen auf grobem Raster (wie im Feuerreich), höchstens zwei Stufen, nur dort
  const MW = 5, MH = 4, MR = new Map(), ML = [new Map(), new Map(), new Map()], HB = new Map(), LP = new Map(), HF = new Map();
  const ter = (x, y) => { if (regionAt(s, x, y) !== 'falt') return 0; const t = fbm(x / 22, y / 22, s + 50, 3) + (land0(x, y) - 0.3) * 0.3; return t > 0.16 ? 2 : t > -0.08 ? 1 : 0; };
  const mRaw = (mx, my) => { const k = key(mx, my); let v = MR.get(k); if (v !== undefined) return v; v = 0; const ax = mx * MW, ay = my * MH, cx = ax + (MW >> 1), cy = ay + (MH >> 1);
    const pts = [[ax, ay], [ax + MW - 1, ay], [ax, ay + MH - 1], [ax + MW - 1, ay + MH - 1], [cx, cy]];
    if (Math.hypot(cx, cy) > 12 && RF.away(cx, cy, MW) && pts.every(([px, py]) => land0(px, py) > 0.06 && !RF.link(px, py) && !poiNear(s, px, py, 4) && !isl(px, py))) v = ter(cx, cy);
    MR.set(k, v); return v; };
  const mLevK = (mx, my, q) => { if (!q) return mRaw(mx, my); const k = key(mx, my), M = ML[q]; let v = M.get(k); if (v === undefined) { v = Math.min(mRaw(mx, my), 1 + Math.min(mLevK(mx + 1, my, q - 1), mLevK(mx - 1, my, q - 1), mLevK(mx, my + 1, q - 1), mLevK(mx, my - 1, q - 1))); M.set(k, v); } return v; };
  const mLev = (mx, my) => mLevK(mx, my, 2);
  const cl1 = v => Math.max(-1, Math.min(1, Math.round(v)));
  const dY = sg => cl1(fbm(sg * 0.55, 3.7, s + 71, 1) * 2.6), dX = rw => cl1(fbm(5.3, rw * 0.6, s + 72, 1) * 2.6);
  const pos = (x, y) => { const wx = x + dX(Math.floor(y / 2)), wy = y + dY(Math.floor(x / 3)), mx = Math.floor(wx / MW), my = Math.floor(wy / MH); return [mx, my, wx - mx * MW, wy - my * MH]; };
  const terAt = (x, y) => { const [mx, my, lx, ly] = pos(x, y), h = mLev(mx, my); if (!h) return 0;
    const sx = lx === 0 ? -1 : lx === MW - 1 ? 1 : 0, sy = ly === 0 ? -1 : ly === MH - 1 ? 1 : 0;
    return sx && sy && mLev(mx + sx, my) < h && mLev(mx, my + sy) < h && mLev(mx + sx, my + sy) < h ? h - 1 : h; };
  const landAt = (x, y) => isLand(x, y) || terAt(x, y) > 0;
  const nearVoid = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !landAt(x + dx, y + dy)) return true; return false; };
  const hb = (x, y) => { const k = key(x, y); let v = HB.get(k); if (v === undefined) { v = !landAt(x, y) || RF.link(x, y) || poiM(x, y) || isl(x, y) || nearVoid(x, y) ? 0 : terAt(x, y); HB.set(k, v); } return v; };
  const lip = (x, y) => { const k = key(x, y); let v = LP.get(k); if (v !== undefined) return v; v = hb(x, y);
    for (let d = 1; d <= 2 && v > d - 1; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue; if (landAt(x + dx, y + dy)) v = Math.min(v, d + hb(x + dx, y + dy)); }
    LP.set(k, v); return v; };
  const wallAt = (x, y) => lip(x, y - 1) > lip(x, y);
  const nbOk = (x, y, t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => !landAt(x + dx, y + dy) || Math.abs(lip(x + dx, y + dy) - t) <= 1);
  const hAt = (x, y) => { const k = key(x, y); let v = HF.get(k); if (v !== undefined) return v; v = lip(x, y);
    if (landAt(x, y) && !RF.link(x, y)) { const u = lip(x, y - 1), d = lip(x, y + 1);
      if (u === v + 1 && !wallAt(x - 1, y) && !wallAt(x + 1, y) && lip(x - 1, y) >= u && lip(x + 1, y) >= u && nbOk(x, y, u)) v = u;
      else if (d === v - 1 && !wallAt(x - 1, y + 1) && !wallAt(x + 1, y + 1) && lip(x - 1, y) < v && lip(x + 1, y) < v && nbOk(x, y, d)) v = d; }
    HF.set(k, v); return v; };
  // Tintenteiche (Tintenmoor) und kleine Aquarellteiche: nur auf ebenem Grund, mit Abstand zu Wegen, Orten und Papierrand
  const WT = new Map(), wetAt = (x, y) => { const k = key(x, y); let v = WT.get(k); if (v !== undefined) return v; v = 0;
    const reg = regionAt(s, x, y);
    if ((reg === 'tinte' || reg === 'aquarell') && Math.hypot(x, y) > 14 && !poiNear(s, x, y, 2) && RF.away(x, y, 2) && land0(x, y) > 0.1) {
      const w = fbm(x / 15, y / 15, s + 60, 3) + (reg === 'tinte' ? 0 : -0.2); if (w > 0.16) { v = 1; for (let dy = -2; dy <= 2 && v; dy++) for (let dx = -2; dx <= 2; dx++) if (!landAt(x + dx, y + dy) || hAt(x + dx, y + dy)) { v = 0; break; } } }
    WT.set(k, v); return v; };
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx;
    const pn = poiM(x, y), pt = pn ? poiTile(s, pn, x, y) : null;
    if (pt) { c.f[i] = pt[0] ?? floorOf(s, x, y, 0); if (pt[1]) { c.b[i] = pt[1]; c.a[i] = pt[2]; } c.h[i] = 0; if (pn.reg === 'papier' && pt[1] && pt[1] !== OBJ.CHEST_G && pt[1] !== DECO.skBoat && pt[1] !== DECO.skScribble) c.a[i] |= SK; continue; }
    if (!landAt(x, y)) { const lk = RF.link(x, y); c.f[i] = 0; if (lk) { c.b[i] = OBJ.SKBRIDGE; c.a[i] = lk; } continue; } // leeres Papier; Skizzenbrücken der Reichsorte
    const h = hAt(x, y);
    let f;
    if (RF.link(x, y)) f = RF.link(x + 1, y) && RF.link(x - 1, y) && RF.link(x, y + 1) && RF.link(x, y - 1) ? I.skCard : floorOf(s, x, y, 0); // schmaler Kartonweg zwischen den Reichsorten, Ränder Papier
    else if (wetAt(x, y)) f = I.water;
    else if (isl(x, y)) f = hash(x, y, s + 5) < 0.5 ? I.skSplashF : I.skMeadow;
    else f = floorOf(s, x, y, h);
    c.f[i] = f; c.h[i] = h;
  }
  // Treppen (Faltpapier-Stufen) an jeder Terrassenkante ab 3 Feldern
  const wallOk = (x, y) => { const h0 = hAt(x, y); return hAt(x, y - 1) - h0 === 1 && landAt(x, y) && landAt(x, y - 1) && landAt(x, y + 1) && hAt(x, y + 1) === h0 && !RF.link(x, y) && !poiM(x, y) && !wetAt(x, y); };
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
    case 'aquarell': return pa > 0.22 ? ID.skLilac : sp < -0.45 ? ID.skPaper : ID.skMeadow;
    case 'tinte': return pa > 0.3 ? ID.skPaper : sp > 0.3 ? ID.skMeadow : ID.skLilac;
    case 'kritzel': return pa > 0.38 ? ID.skPaper : ID.skScrib;
    case 'falt': return h >= 2 ? (pa > 0.1 ? ID.skMeadow : ID.skFold) : h ? (pa > 0.4 ? ID.skLilac : ID.skFold) : (pa > 0.35 ? ID.skPaper : ID.skFold);
    case 'tisch': return sp > 0.32 ? ID.skSplashF : pa < -0.35 ? ID.skScrib : ID.skPaper;
    default: return sp > 0.62 ? ID.skScrib : pa < -0.5 ? ID.skMeadow : ID.skPaper;
  }
}
// ---------------------------------------------------------------- Bewuchs mit Sinn
// 1) Haine (11er-Raster): eine Baumart je Hain, Bäume im lockeren 2er-Gitter, Blumensaum aus EINER Blumenart am Rand
// 2) Blumenbeete (7er-Raster): runde Flecken aus einer Art
// 3) Szenen (13er-Raster): kleine Gruppen, die zusammen etwas erzählen
// 4) Wegränder: Laternen in festem Abstand · Tintenufer: Schilf, Seerosen · Seltenes einzeln, nie gleich nebeneinander
const D = DECO;
const GROVE = {
  papier: { p: 0.55, tr: [['skTreeYoung', 'skTreeLav'], ['skTreePink', 'skTreeYoung'], ['skTreeScrib']], fl: ['skFlDaisy', 'skFern', 'skFlPaper'] },
  aquarell: { p: 0.62, tr: [['skTreeLav'], ['skTreePink'], ['skTreeYoung', 'skTreePink'], ['skBrush']], fl: ['skFlBlue', 'skFlPink', 'skFlDaisy', 'skShrooms'] },
  tinte: { p: 0.5, tr: [['skTreeInk'], ['skTreeInk', 'skTreeLav']], fl: ['skFlBlue', 'skShrooms', 'skFern'] },
  kritzel: { p: 0.9, tr: [['skTreeScrib'], ['skTreeScrib'], ['skTreeScrib', 'skTreeYoung']], fl: ['skScribBush', 'skFern', 'skCrumbs'] },
  falt: { p: 0.45, tr: [['skTreeFold'], ['skTreeFold', 'skTreeYoung']], fl: ['skTulip', 'skFlPaper', 'skFern'] },
  tisch: { p: 0.32, tr: [['skTreeCrayon'], ['skBrush'], ['skTreeCrayon', 'skBrush']], fl: ['skCrayGrass', 'skDrip', 'skShav'] },
};
const BEDS = { papier: ['skFlDaisy', 'skFlPaper', 'skFern'], aquarell: ['skFlBlue', 'skFlPink', 'skFlDaisy', 'skDrip', 'skShrooms'], tinte: ['skFlBlue', 'skShrooms'],
  kritzel: ['skScribBush', 'skCrumbs'], falt: ['skTulip', 'skFlPaper'], tisch: ['skCrayGrass', 'skDrip', 'skShav'] };
// Szenen: [dx, dy, Name] relativ zur Mitte
const SCENES = {
  papier: [[[0, 0, 'skEasel'], [1, 1, 'skStool'], [-1, 1, 'skPalette']], [[0, 0, 'skBench'], [2, 0, 'skLantern'], [-1, 1, 'skFlDaisy'], [1, 1, 'skFlDaisy']], [[0, 0, 'skRock'], [1, 0, 'skFern'], [-1, 1, 'skShav']]],
  aquarell: [[[0, 0, 'skEaselPic'], [1, 1, 'skStool'], [-1, 1, 'skJarBlue'], [2, 0, 'skPalette']], [[0, 0, 'skBench'], [-2, 0, 'skLantern'], [1, -1, 'skFlPink'], [0, 1, 'skSplash']], [[0, 0, 'skStones'], [1, 1, 'skFlBlue'], [-1, 1, 'skButterfly']]],
  tinte: [[[0, 0, 'skInkSpill'], [1, 1, 'skQuill'], [-1, 1, 'skReeds']], [[0, 0, 'skStamp'], [1, 0, 'skQuill'], [0, 1, 'skPaperStack']]],
  kritzel: [[[0, 0, 'skScribble'], [1, 0, 'skScribBush'], [-1, 1, 'skScribBush'], [1, 1, 'skRock']], [[0, 0, 'skEraserBig'], [1, 1, 'skCrumbs'], [2, 1, 'skCrumbs'], [-1, 1, 'skCrumbs']], [[0, 0, 'skScribble'], [-1, 0, 'skScribble'], [0, 1, 'skCrumbs']]],
  falt: [[[0, 0, 'skCraneSmall'], [2, 0, 'skCraneSmall'], [1, 1, 'skFlPaper']], [[0, 0, 'skPaperStack'], [1, 0, 'skCraneSmall'], [-1, 0, 'skLantern']], [[0, 0, 'skPaperHouse'], [2, 1, 'skBench'], [-1, 1, 'skTulip'], [1, 1, 'skTulip']]],
  tisch: [[[0, 0, 'skPencilBig'], [2, 1, 'skShav'], [3, 1, 'skShav'], [1, 2, 'skShav']], [[0, 0, 'skEraserBig'], [1, 1, 'skCrumbs'], [-1, 1, 'skCrumbs']], [[0, 0, 'skJarBlue'], [1, 0, 'skJarGreen'], [0, 1, 'skPalette']],
    [[0, 0, 'skPencilCup'], [1, 0, 'skCompass'], [-1, 1, 'skRuler']], [[0, 0, 'skCrayonBox'], [1, 1, 'skCrayGrass'], [-1, 0, 'skCrayonLamp']]],
};
const RARE = { papier: ['skMannequin', 'skPaperStack', 'skRuler'], aquarell: ['skSplash', 'skButterfly', 'skCraneSmall'], tinte: ['skQuill', 'skInkSpill'], kritzel: ['skRock', 'skEraserBig'], falt: ['skCraneSmall', 'skLantern'], tisch: ['skStamp', 'skCompass', 'skPaperStack'] };
const GC = 11, FC = 7, SC = 13;
function decorate(c, ctx, landAt, hAt, poiM, isl) {
  const { s, ID: I, RF, CS, ax, ay } = ctx, x0 = c.cx * CS, y0 = c.cy * CS;
  const inC = (x, y) => x >= x0 && y >= y0 && x < x0 + CS && y < y0 + CS, idx = (x, y) => (y - y0) * CS + (x - x0);
  const free = (x, y) => { if (!inC(x, y)) return false; const i = idx(x, y), f = c.f[i]; return f && f !== I.water && f !== I.skCard && !c.b[i] && Math.hypot(x - ax, y - ay) >= 5 && !RF.near(x, y) && !RF.link(x, y) && !poiM(x, y); };
  const flat = (x, y, h) => hAt(x, y) === h && hAt(x, y - 1) === h && hAt(x, y + 1) === h && hAt(x - 1, y) === h && hAt(x + 1, y) === h; // nicht an Terrassenkanten
  const same = (x, y, b) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inC(x + dx, y + dy) && c.b[idx(x + dx, y + dy)] === b) return true; return false; };
  const put = (x, y, k, noSame) => { const b = D[k]; if (!b || !free(x, y) || !flat(x, y, hAt(x, y)) || (noSame && same(x, y, b))) return false; c.b[idx(x, y)] = b; return true; };
  const cellsOf = (C, pad) => { const out = []; for (let gy = Math.floor((y0 - pad) / C); gy <= Math.floor((y0 + CS + pad) / C); gy++) for (let gx = Math.floor((x0 - pad) / C); gx <= Math.floor((x0 + CS + pad) / C); gx++) out.push([gx, gy]); return out; };
  // 3) Szenen zuerst (sie brauchen Platz)
  for (const [gx, gy] of cellsOf(SC, 4)) {
    const cx = gx * SC + 3 + Math.floor(hash(gx, gy, s + 720) * (SC - 6)), cy = gy * SC + 3 + Math.floor(hash(gx, gy, s + 721) * (SC - 6)), reg = regionAt(s, cx, cy);
    if (hash(gx, gy, s + 722) > (reg === 'tisch' ? 0.7 : reg === 'papier' ? 0.35 : 0.45)) continue;
    const sc = pick(SCENES[reg], hash(gx, gy, s + 723)), h0 = hAt(cx, cy);
    if (!sc.every(([dx, dy]) => landAt(cx + dx, cy + dy) && hAt(cx + dx, cy + dy) === h0 && !poiM(cx + dx, cy + dy) && !RF.link(cx + dx, cy + dy) && !RF.near(cx + dx, cy + dy))) continue;
    const fl = hash(gx, gy, s + 724) < 0.5 ? 1 : -1; // gespiegelt, damit dieselbe Szene nicht gleich aussieht
    for (const [dx, dy, k] of sc) put(cx + dx * fl, cy + dy, k);
  }
  // 1) Haine
  for (const [gx, gy] of cellsOf(GC, 5)) {
    const cx = gx * GC + 2 + hash(gx, gy, s + 730) * (GC - 4), cy = gy * GC + 2 + hash(gx, gy, s + 731) * (GC - 4), reg = regionAt(s, Math.round(cx), Math.round(cy)), G0 = GROVE[reg];
    if (hash(gx, gy, s + 732) > G0.p) continue;
    const sp = pick(G0.tr, hash(gx, gy, s + 733)), fl = pick(G0.fl, hash(gx, gy, s + 734)), r = 2.4 + hash(gx, gy, s + 735) * 2.2;
    const x1 = Math.floor(cx - r - 2), x2 = Math.ceil(cx + r + 2), y1 = Math.floor(cy - r - 2), y2 = Math.ceil(cy + r + 2);
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) { if (!inC(x, y)) continue;
      const d = Math.hypot(x - cx, (y - cy) * 1.15) + (hash(x, y, s + 736) - 0.5) * 0.9, q = hash(x, y, s + 737);
      if (d < r && q < 0.5 && !sp.some(k => same(x, y, D[k]))) put(x, y, pick(sp, hash(x, y, s + 738))); // locker: nie zwei Bäume direkt nebeneinander
      else if (d >= r - 0.4 && d < r + 1.4 && q < 0.42) put(x, y, fl); }
  }
  // 2) Blumenbeete
  for (const [gx, gy] of cellsOf(FC, 3)) {
    const cx = gx * FC + 1 + hash(gx, gy, s + 740) * (FC - 2), cy = gy * FC + 1 + hash(gx, gy, s + 741) * (FC - 2), reg = regionAt(s, Math.round(cx), Math.round(cy));
    if (hash(gx, gy, s + 742) > (reg === 'aquarell' ? 0.55 : reg === 'kritzel' ? 0.2 : 0.3)) continue;
    const k = pick(BEDS[reg], hash(gx, gy, s + 743)), r = 1.1 + hash(gx, gy, s + 744) * 1.1;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (inC(x, y) && Math.hypot(x - cx, y - cy) < r && hash(x, y, s + 745) < 0.62) put(x, y, k);
  }
  // 4) Ränder und Einzelstücke
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx, f = c.f[i];
    if (c.b[i] || Math.hypot(x - ax, y - ay) < 5 || poiM(x, y)) continue;
    const r = hash(x, y, s + 750), reg = regionAt(s, x, y);
    if (f === I.water) { // Seerosen auf den Teichen, nie zwei nebeneinander
      if (r < 0.06 && !same(x, y, D.skLily)) c.b[i] = D.skLily; continue; }
    if (!f || RF.near(x, y)) continue;
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inC(x + dx, y + dy) && c.f[idx(x + dx, y + dy)] === I.water);
    if (wet) { if (r < 0.32) put(x, y, reg === 'tinte' ? 'skReeds' : pick(['skReeds', 'skFlBlue'], hash(x, y, s + 751))); continue; }
    // Laternen am Kartonweg: alle 8 Felder auf einer Seite (Wachsmallaternen am Zeichentisch)
    if (f !== I.skCard && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inC(x + dx, y + dy) && c.f[idx(x + dx, y + dy)] === I.skCard && RF.link(x + dx, y + dy))) {
      if (((x + y * 3) % 8 + 8) % 8 === 0 && hash(x, y, s + 752) < 0.7) put(x, y, reg === 'tisch' ? 'skCrayonLamp' : 'skLantern', true); continue; }
    if (f === I.skCard) continue;
    const n = isl(x, y); if (n) { // Schatzinsel: Truhe in der Mitte, ein Baum und Blumen
      if (x === Math.round(n.x) && y === Math.round(n.y)) { c.b[i] = OBJ.CHEST_G; c.a[i] = lootIdx('sk_island'); }
      else if (r < 0.12) put(x, y, 'skBrush', true); else if (r < 0.4) put(x, y, pick(['skFlBlue', 'skFlPink', 'skDrip'], hash(x, y, s + 753)));
      continue; }
    if (r > 0.9965) put(x, y, pick(RARE[reg], hash(x, y, s + 754)), true);
  }
  // Papierwiese: alles ist nur vorgezeichnet, bis es ausgemalt wird
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) { const x = x0 + lx, y = y0 + ly, i = ly * CS + lx, b = c.b[i];
    if (b && b !== OBJ.SKBRIDGE && b !== OBJ.CHEST_G && b !== I.stair && b !== D.skScribble && regionAt(s, x, y) === 'papier' && !poiM(x, y)) c.a[i] |= SK; }
}

// ---------------------------------------------------------------- Wesen
const A = (r, side) => ({ sheet: 'sk_wesen', idle: r * 4 + (side ? 2 : 0), walk: r * 4 + (side ? 3 : 1) });
const SKMOBS = {
  inkblob: { n: 'Tintenklecks', ...A(0, 0), beh: 'melee', hop: 1, hp: 40, atk: 9, sc: 0.95, xp: 12, drops: [['sk_ink', 1, 2], ['paint_pot', 0, 1, 0.3]] },
  scribghost: { n: 'Kritzelgeist', ...A(0, 1), beh: 'caster', fly: 1, ghost: 1, hp: 44, atk: 10, sc: 1, xp: 14, drops: [['sk_scribble', 1, 1], ['sk_graphite', 0, 1, 0.5]], shot: 'ink' },
  radierling: { n: 'Radierling', ...A(1, 0), beh: 'melee', fast: 1, hp: 56, atk: 10, def: 4, sc: 0.95, xp: 15, drops: [['sk_eraser', 1, 1, 0.3], ['sk_shavings', 1, 2, 0.5]] },
  crayonknight: { n: 'Wachsmalritter', ...A(1, 1), beh: 'melee', hp: 90, atk: 14, def: 8, sc: 1.08, xp: 22, drops: [['sk_crayon', 1, 2], ['sk_card', 0, 1, 0.5]] },
  papercrane: { n: 'Papierkranich', ...A(2, 0), beh: 'passive', fly: 1, hp: 10, sc: 0.9, drops: [['sk_paper', 0, 1]], snd: 'chirp' },
  paperfrog: { n: 'Faltfrosch', ...A(2, 1), beh: 'passive', hop: 1, hp: 10, sc: 0.85, drops: [['sk_paper', 0, 1]], snd: 'chirp' },
  sketchbunny: { n: 'Kritzelhase', ...A(3, 0), beh: 'passive', fast: 1, hp: 8, sc: 0.85, drops: [['sk_berry', 0, 1]], snd: 'squeak' },
};
// Wer wo erscheint (Gewicht, 1 = Gegner)
const SPAWN = {
  papier: [['sketchbunny', 3], ['radierling', 2], ['inkblob', 1], ['shadowcat', 0.5]],
  aquarell: [['sketchbunny', 2], ['papercrane', 2], ['paperfrog', 1], ['radierling', 1], ['inkblob', 1]],
  tinte: [['paperfrog', 3], ['inkblob', 3], ['papercrane', 1], ['scribghost', 1]],
  kritzel: [['scribghost', 3], ['sketchbunny', 1], ['radierling', 1], ['shadowcat', 1]],
  falt: [['papercrane', 3], ['paperfrog', 2], ['crayonknight', 1], ['scribghost', 1]],
  tisch: [['crayonknight', 3], ['radierling', 2], ['sketchbunny', 1], ['inkblob', 1]],
};
export function skSpawnKind(x, y) { const l = SPAWN[regionAt(seedOf(), x, y)]; let t = l.reduce((a, e) => a + e[1], 0), r = Math.random() * t; for (const e of l) { if (r < e[1]) return e[0]; r -= e[1]; } return l[0][0]; }

// ---------------------------------------------------------------- Mechaniken
let C = null; // Spiel-Schnittstelle (game.js): { G, UI, sfx, getB, getF, setB, setF, walkable, travel, count, take, give, fx, bits, time, gainXp }
export function skBind(api) { C = api; }
const held = () => C.G.inv[C.G.sel];
const flag = k => (C.G.flags[k] = C.G.flags[k] || {});
const SAY_EASEL = ['Ein Bild von einem Haus, das es nie gab. Die Farbe ist noch feucht.', 'Jemand hat hier den Himmel gemalt – und mittendrin aufgehört.', 'Eine Landschaft, die genauso aussieht wie die hinter der Staffelei. Fast.'];
export function skLabel(b, x, y) {
  if (!C || C.G.L !== SKL || isSketch(SKL, x, y)) return null; const D = DECO;
  if (b === D.skJarBlue || b === D.skJarGreen) return 'Farbe schöpfen'; if (b === D.skSharpener) return 'Anspitzen';
  if (b === D.skCraneTower) return 'Losfliegen'; if (b === D.skBoat) return 'Übersetzen'; if (b === D.skScribble) return held()?.k === 'sk_eraser' ? 'Radieren' : 'Kritzelknäuel';
  if (b === D.skEaselPic || b === D.skMannequin) return 'Ansehen';
  return null;
}
export function skUse(b, x, y) {
  if (!C || C.G.L !== SKL || isSketch(SKL, x, y)) return false; const { G, UI } = C, D = DECO;
  if (b === D.skJarBlue || b === D.skJarGreen) { const f = flag('skJar'), k = x + ',' + y;
    if (f[k] === G.day) { UI.toast?.('Das Glas ist leer geschöpft. Morgen ist wieder Farbe drin.'); return true; }
    f[k] = G.day; C.give('paint_pot', 2); C.sfx('splash'); C.fx(x + 0.5, y + 0.2); UI.toast?.('2 Farbtöpfe geschöpft.'); return true; }
  if (b === D.skSharpener) { sharpen(); return true; }
  if (b === D.skCraneTower) { fly(x, y); return true; }
  if (b === D.skBoat) { ferry(x, y); return true; }
  if (b === D.skScribble) { if (held()?.k === 'sk_eraser') erase(x, y); else UI.toast?.('Ein Knäuel aus Bleistiftstrichen. Mit einem Radiergummi bekommst du es weg.'); return true; }
  if (b === D.skEaselPic) { UI.say?.(SAY_EASEL[(hash(x, y, 3) * SAY_EASEL.length) | 0]); return true; }
  if (b === D.skMannequin) { UI.say?.('Eine hölzerne Gliederpuppe. Sie zeigt in eine Richtung, als wollte sie dir etwas sagen.'); return true; }
  return false;
}
// Werkzeug mit Strichen (Bleistift, Radiergummi): Zähler am Platz in der Tasche
function wear(it, max, name, unit) {
  it.u = (it.u ?? max) - 1;
  if (it.u <= 0) { const i = C.G.inv.indexOf(it); if (i >= 0) C.G.inv[i] = null; C.UI.toast?.(name + ' ist aufgebraucht.'); C.sfx('break'); }
  else if (it.u === 10 || it.u === 5 || it.u === 1 || it.u % 10 === 0) C.UI.toast?.(name + ': noch ' + it.u + ' ' + unit + '.');
  C.UI.refresh?.();
}
// Bleistift: zeichnet eine Brückenlinie ins leere Papier neben Land oder neben einer anderen Linie
export function canDraw(x, y) {
  if (!C || C.G.L !== SKL) return false; const L = SKL;
  if (C.getF(L, x, y) !== 0 || C.getB(L, x, y)) return false;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => C.getF(L, x + dx, y + dy) !== 0 || C.getB(L, x + dx, y + dy) === OBJ.SKBRIDGE);
}
export function drawLine(x, y) {
  const it = held(); if (!it || it.k !== 'sk_pencil' || !canDraw(x, y)) return false;
  C.setB(SKL, x, y, OBJ.SKBRIDGE, 1); C.sfx('place'); C.bits(x + 0.5, y + 0.5, ['#5a5650', '#8a847a'], 6);
  if (!C.G.flags.skDrawTip) { C.G.flags.skDrawTip = 1; C.UI.say?.('Eine Linie aus Bleistift. Noch trägt sie nicht – male die Brücke mit einem Farbtopf aus („Brücke malen“), dann kannst du darüber gehen.'); }
  wear(it, PENCIL_MAX, 'Der Bleistift', 'Striche'); return true;
}
function erase(x, y) {
  const it = held(); C.setB(SKL, x, y, 0, 0); C.sfx('dig'); C.bits(x + 0.5, y + 0.3, ['#ffb0c8', '#f4f1e8', '#5a5650'], 14);
  if (Math.random() < 0.6) C.give('sk_scribble', 1); C.gainXp(3); wear(it, ERASER_MAX, 'Der Radiergummi', 'Radierungen');
}
function sharpen() {
  const { G, UI } = C; const pens = G.inv.filter(s => s?.k === 'sk_pencil');
  if (!pens.length) { UI.toast?.('Hier spitzt du einen Bleistift nach. Einen Bleistift machst du aus 2 Graphitminen und einem Stock.'); return; }
  if (C.count('sk_graphite') < 1) { UI.toast?.('Zum Nachspitzen brauchst du eine Graphitmine (Kritzelbäume, Skizzenfelsen, Riesenbleistifte).'); return; }
  const p = pens.reduce((a, b) => ((a.u ?? PENCIL_MAX) <= (b.u ?? PENCIL_MAX) ? a : b));
  if ((p.u ?? PENCIL_MAX) >= PENCIL_MAX) { UI.toast?.('Dein Bleistift ist schon spitz.'); return; }
  C.take('sk_graphite', 1); p.u = Math.min(PENCIL_MAX, (p.u ?? PENCIL_MAX) + 20); C.give('sk_shavings', 1); C.sfx('dig');
  UI.toast?.('Frisch gespitzt: noch ' + p.u + ' Striche.'); UI.refresh?.();
}
// Papierboot: fährt in Blickrichtung über den Teich bis zum anderen Ufer (oder zur Insel) und wartet dort
function ferry(bx, by) {
  const { G, UI } = C, L = SKL, p = G.player; let best = null;
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]], a0 = Math.atan2(by + 0.5 - p.y, bx + 0.5 - p.x);
  for (const [dx, dy] of dirs) { let x = bx, y = by, last = null;
    for (let k = 1; k <= 14; k++) { x += dx; y += dy; const f = C.getF(L, x, y);
      if (f === ID.water) { if (!C.getB(L, x, y) || C.getB(L, x, y) === DECO.skLily) last = [x, y]; continue; }
      if (k > 1 && C.walkable(L, x, y)) { const sc = Math.cos(Math.atan2(dy, dx) - a0) + k * 0.05; if (!best || sc > best.sc) best = { sc, land: [x, y], dock: last || [bx, by] }; }
      break; } }
  if (!best) { UI.toast?.('Das Boot findet kein anderes Ufer.'); return; }
  const [dx, dy] = best.dock; C.setB(L, bx, by, 0, 0); if (C.getB(L, dx, dy) === DECO.skLily) C.setB(L, dx, dy, 0, 0); C.setB(L, dx, dy, DECO.skBoat, 0);
  C.sfx('splash'); C.travel(L, best.land[0] + 0.5, best.land[1] + 0.6); C.fx(dx + 0.5, dy + 0.5);
  if (!G.flags.skBoatTip) { G.flags.skBoatTip = 1; UI.toast?.('Das Papierboot bleibt am anderen Ufer liegen – damit kommst du auch wieder zurück.'); }
}
// Kranichturm: ein Origami-Kranich trägt dich zum nächsten Turm
function fly(x, y) {
  const { G, UI } = C;
  const t = towersNear(x, y, 4).filter(([tx, ty]) => Math.hypot(tx - x, ty - y) > 6).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
  if (!t.length) { UI.toast?.('Von hier aus ist kein anderer Kranichturm zu sehen.'); return; }
  if (!G.creative && C.count('sk_crane') < 1) { UI.toast?.('Ohne Origami-Kranich fliegt hier niemand. Falte einen aus 2 Papierbögen.'); C.sfx('error'); return; }
  const [tx, ty, nm] = t[0]; let land = null; for (const [dx, dy] of [[0, 1], [0, 2], [1, 1], [-1, 1], [1, 0], [-1, 0]]) if (C.walkable(SKL, tx + dx, ty + dy)) { land = [tx + dx, ty + dy]; break; }
  if (!land) { UI.toast?.('Am anderen Turm ist kein Platz zum Landen.'); return; }
  if (!G.creative) C.take('sk_crane', 1); C.sfx('dash'); C.fx(x + 0.5, y); C.travel(SKL, land[0] + 0.5, land[1] + 0.6); C.fx(land[0] + 0.5, land[1]);
  UI.toast?.('Der Kranich trägt dich zum ' + nm + ' (' + Math.round(Math.hypot(tx - x, ty - y)) + ' Felder).'); C.gainXp(4);
}

// ---------------------------------------------------------------- Drops, Beute, Rezepte, Symbole
// [Schlüssel, Name, Feld im Bogen sk_items, Art, Beschreibung, (Essen: Hunger, Leben)]
const ITEMS = [
  ['sk_pencil', 'Bleistift', 0, 'werkzeug', 'In der Hand: zeichnet Brückenlinien ins leere Papier (Aktion oder antippen). 40 Striche, am Anspitzer nachspitzen.'],
  ['sk_eraser', 'Radiergummi', 1, 'werkzeug', 'In der Hand: radiert Kritzelknäuel weg. Hält 12 Radierungen.'],
  ['sk_graphite', 'Graphitmine', 2, 'material', 'Weich und grau. Daraus macht man Bleistifte oder spitzt sie nach.'],
  ['sk_ink', 'Tintenfässchen', 3, 'material', 'Blauviolette Tinte aus dem Tintenmoor.'],
  ['sk_paper', 'Papierbogen', 4, 'material', 'Ein sauberer Bogen. Falten, schreiben, bauen.'],
  ['sk_crane', 'Origami-Kranich', 5, 'material', 'Trägt dich von einem Kranichturm zum nächsten.'],
  ['sk_crayon', 'Wachsmalstift', 6, 'material', 'Riecht nach Kindheit.'],
  ['sk_watercolor', 'Aquarellkasten', 7, 'material', 'Sechs Farben. Mit Wasser werden daraus Farbtöpfe.'],
  ['sk_brush', 'Pinsel', 8, 'material', 'Weiche Borsten, die Spitze noch blau.'],
  ['sk_rainbow', 'Regenbogentropfen', 9, 'material', 'Ein Tropfen aller Farben auf einmal. Wird zu einem Farbtopf.'],
  ['sk_shavings', 'Bleistiftspäne', 10, 'material', 'Locken aus Holz mit buntem Rand. Brennen gut.'],
  ['sk_boat', 'Papierboot', 11, 'material', 'Auf einen Teich setzen (antippen): es fährt dich ans andere Ufer.'],
  ['sk_scribble', 'Kritzelknäuel', 12, 'material', 'Ein Knäuel aus Bleistiftlinien. Ausgewickelt eine Graphitmine.'],
  ['sk_berry', 'Skizzenbeeren', 13, 'nahrung', 'Halb gezeichnet, halb gemalt. Die gemalte Hälfte schmeckt.', 4, 3],
  ['sk_cookie', 'Pastellkeks', 14, 'nahrung', 'Mit bunten Streuseln. Süß wie ein Farbkasten aussieht.', 6, 5],
  ['sk_card', 'Karton', 15, 'material', 'Ein Stück fester Karton. Gut für Wege.'],
];
let regDone = false;
export function registerSkizze() {
  if (regDone) return;
  for (const [k, n, , typ, d, hu, hp] of ITEMS) {
    const st = typ === 'werkzeug' ? 1 : /crane|rainbow|boat/.test(k) ? 9 : 3;
    if (!DB.I.has(k)) DB.I.set(k, { k, typ: 'item', n, kat: typ === 'nahrung' ? 'Nahrung' : typ === 'werkzeug' ? 'Werkzeuge' : 'Materialien', st, sx: typ === 'werkzeug' ? 1 : 64, d });
    if (typ === 'nahrung') DB.food[k] = { n, hp, f: hu * 2 };
  }
  Object.assign(MOBS, SKMOBS);
  Object.assign(DB.loot, {
    sk_small: [['sk_paper', 2, 4, 0.7], ['paint_pot', 1, 2, 0.7], ['sk_berry', 1, 3, 0.5], ['sk_crane', 1, 2, 0.5], ['sk_graphite', 1, 2, 0.4], ['sk_rainbow', 1, 1, 0.35], ['sk_pencil', 1, 1, 0.2], ['pot_heal', 1, 1, 0.3]],
    sk_atelier: [['paint_pot', 2, 4, 0.9], ['sk_watercolor', 1, 2, 0.7], ['sk_brush', 1, 1, 0.6], ['sk_pencil', 1, 1, 0.5], ['sk_rainbow', 1, 2, 0.4], ['sk_cookie', 1, 2, 0.4], ['sk_eraser', 1, 1, 0.25]],
    sk_tisch: [['sk_pencil', 1, 1, 0.7], ['sk_eraser', 1, 1, 0.6], ['sk_graphite', 2, 3, 0.7], ['sk_crayon', 2, 3, 0.5], ['sk_card', 2, 4, 0.5], ['paint_pot', 1, 2, 0.5], ['raw_aether', 1, 1, 0.15]],
    sk_nest: [['sk_eraser', 1, 1, 0.6], ['sk_scribble', 2, 4, 0.7], ['sk_graphite', 2, 4, 0.6], ['sk_rainbow', 1, 2, 0.5], ['starshard', 1, 2, 0.4], ['raw_aether', 1, 1, 0.2], ['nebulit', 1, 1, 0.2]],
    sk_island: [['sk_rainbow', 2, 3, 0.8], ['sk_watercolor', 1, 2, 0.6], ['raw_aether', 1, 2, 0.4], ['sk_crane', 2, 3, 0.5], ['nebulit', 1, 2, 0.3], ['starshard', 1, 3, 0.4]],
    sk_galerie: [['paint_pot', 2, 3, 0.8], ['sk_brush', 1, 1, 0.5], ['sk_watercolor', 1, 1, 0.5], ['sk_rainbow', 1, 2, 0.5], ['raw_aether', 1, 1, 0.2]],
  });
  const add = (o, n, st, ...ing) => DB.recipes.push({ o: K(o), n, st, ing: ing.map(([alts, m]) => ({ alts: (Array.isArray(alts) ? alts : [alts]).map(K), n: m })), id: DB.recipes.length, custom: 1 });
  add('sk_pencil', 1, 'hand', ['sk_graphite', 2], ['stick', 1]);
  add('sk_crane', 1, 'hand', ['sk_paper', 2]);
  add('sk_boat', 1, 'hand', ['sk_paper', 3]);
  add('sk_graphite', 1, 'hand', ['sk_scribble', 1]);                                // Knäuel auswickeln
  add('paint_pot', 2, 'hand', ['sk_watercolor', 1]);
  add('paint_pot', 1, 'hand', ['sk_rainbow', 1]);
  add('sk_cookie', 2, 'table', ['sk_berry', 2], ['wheat', 1]);
  add('pot_heal', 2, 'cauldron', ['sk_berry', 3], ['sk_rainbow', 1]);
  add('pot_light', 1, 'cauldron', ['sk_crayon', 2], ['sk_ink', 1]);
  add(11032, 4, 'hand', ['sk_paper', 1]);                                            // Zeichenpapier (Boden)
  add(11036, 4, 'hand', ['sk_paper', 2]);                                            // Faltpapier
  add(11037, 4, 'hand', ['sk_card', 1]);                                             // Kartonweg
  add(11038, 4, 'hand', ['sk_paper', 1], ['paint_pot', 1]);                          // Farbkleckse
  // Kritzelknäuel gibt es nur gezeichnet: Bild ins Blatt einsetzen (der ChatGPT-Bogen hatte es fast unsichtbar auf Dunkel)
  scribbleCells();
  if (sheetCell('sk_items', 0)) for (const [k, , cell] of ITEMS) { const sc = sheetCell('sk_items', cell), cv = mk(32, 32); cv.getContext('2d').drawImage(sc.im, sc.sx, sc.sy, 32, 32, 0, 0, 32, 32); setIcon(k, cv); }
  regDone = true;
}
// Knäuel aus Bleistiftlinien: viele verwackelte Schleifen, dunkler Graphit, ein paar helle Glanzstriche
function scribble(g, cx, cy, rx, ry, n, seed) {
  for (let k = 0; k < n; k++) {
    const a0 = hash(k, seed, 61) * 6.28, ex = rx * (0.45 + hash(k, seed, 62) * 0.6), ey = ry * (0.45 + hash(k, seed, 63) * 0.6), ox = (hash(k, seed, 64) - 0.5) * rx * 0.7, oy = (hash(k, seed, 65) - 0.5) * ry * 0.7;
    g.fillStyle = k % 5 === 4 ? '#77716a' : k % 3 ? '#2e2a2a' : '#454040';
    for (let t = 0; t < 80; t++) { const a = a0 + t / 80 * 6.28 * 1.1, w = 1 + Math.sin(t * 0.7 + k) * 0.08; g.fillRect(Math.round(cx + ox + Math.cos(a) * ex * w), Math.round(cy + oy + Math.sin(a) * ey * w), 1, 1); }
  }
}
function scribbleCells() {
  const put = (name, idx, draw) => {
    const im = ART.sheets[name], m = ART.meta[name]; if (!im || !m) return;
    let cv = im; if (!(im instanceof HTMLCanvasElement)) { cv = mk(im.width, im.height); cv.getContext('2d').drawImage(im, 0, 0); ART.sheets[name] = cv; }
    const g = cv.getContext('2d'), x0 = (idx % m.cols) * m.cw, y0 = Math.floor(idx / m.cols) * m.ch; g.clearRect(x0, y0, m.cw, m.ch); draw(g, x0, y0, m.cw);
    m.meta[idx] = [Math.round(m.cw * 0.12), Math.round(m.ch * 0.3), Math.round(m.cw * 0.88), m.ch - 4];
  };
  put('sk_objekte', 14, (g, x0, y0, w) => { g.fillStyle = 'rgba(60,54,50,.18)'; g.fillRect(x0 + 10, y0 + w - 8, w - 20, 3); scribble(g, x0 + w / 2, y0 + w * 0.62, w * 0.36, w * 0.28, 14, 7); });
  put('sk_items', 12, (g, x0, y0, w) => scribble(g, x0 + w / 2, y0 + w / 2 + 1, 10, 9, 7, 3));
}
