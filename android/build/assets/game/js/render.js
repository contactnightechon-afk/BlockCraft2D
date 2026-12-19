// Darstellung: Boden gebacken (weiche Übergänge, Klippen, Ufer), Wasser animiert, Blöcke/Bäume/Wesen nach Reihe sortiert, Kronen, Licht
import { TS, WALLH, ART, mk, floorImg, cubeImg, spriteImg, isSpriteBlock, trunkImg, canopyImg, drawCell, waterTile, lavaTile, GKIND, scaled, bcTile, propImg, iconImg, tileColor } from './art.js';
import { drawHeartStone } from './hearts.js';
import { W, CS, ID, getF, getB, getA, getH, getGF, chunk, isCliff, isRamp, isTree, BIOMES, surf, DIMS, FL0, isFloorL } from './world.js';
import { roofsNear } from './cities.js';
import { DB, OBJ, DECO, TOGGLE, isObj, lightOf, lightCol, block, objInfo } from './data.js';
import { hash, clamp, fbm } from './util.js';
import { drawBridge, drawAltarGems, isSketch, revealOf } from './realms.js';
import { CEL, installCel } from './celshade.js';
import { PH } from './phase.js'; // Weltphasen (Zwiel): Licht, Boden, Luft

export const R = { cv: null, g: null, view: null, vg: null, scale: 3, vw: 320, vh: 240, cam: { x: 0, y: 0 }, bakes: new Map(), shake: 0, t: 0 };
const QS = 16; // Back-Kachel: 16×16 Zellen = 512 px

export function initRender(cv) {
  R.cv = cv; R.g = cv.getContext('2d'); R.view = mk(320, 240); R.vg = R.view.getContext('2d'); installCel(R.g);
  R.light = mk(80, 60); R.lg = R.light.getContext('2d');
  resize(); addEventListener('resize', resize);
}
export function resize() {
  // Pixeldichte: höchstens 2 (gleiche Ansicht, viel weniger Pixel als 3); Grafik „Schnell“ oder Automatik-Rückfall = 1, der Browser vergrößert pixelgenau
  const gfx = localStorage.bcpGfx || 'auto', dpr = gfx === 'lo' || (gfx === 'auto' && R.low) ? 1 : Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  R.cv.width = Math.round(w * dpr); R.cv.height = Math.round(h * dpr); R.cv.style.width = w + 'px'; R.cv.style.height = h + 'px';
  // ganzzahliger Maßstab: kurze Seite zeigt ~11 Kacheln
  const shortPx = Math.min(R.cv.width, R.cv.height); R.scale = Math.max(1, Math.round(shortPx / (11.5 * TS)));
  R.vw = Math.ceil(R.cv.width / R.scale); R.vh = Math.ceil(R.cv.height / R.scale);
  // Gezeichnet wird direkt in voller Bildschirmauflösung (Maßstab als Transform): Figuren und Deko behalten
  // jeden Pixel ihrer Vorlage, statt erst klein gerechnet und dann grob hochgezogen zu werden
  R.vg = R.g;
  R.light.width = Math.ceil(R.vw / 4) + 2; R.light.height = Math.ceil(R.vh / 4) + 2; R.lg = R.light.getContext('2d');
  R.g.imageSmoothingEnabled = false;
}

// ---------------------------------------------------------------- Boden backen
let JX, JY, NL, NR;
function jitterTables() {
  if (JX) return; const N = 256; JX = new Int8Array(N * N); JY = new Int8Array(N * N); NL = new Float32Array(N * N); NR = new Float32Array(N * N);
  const tn = (x, y, p, s) => { // kachelbares Wert-Rauschen
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, f = t => t * t * (3 - 2 * t), H = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s);
    const u = f(xf), v = f(yf); return H(xi, yi) * (1 - u) * (1 - v) + H(xi + 1, yi) * u * (1 - v) + H(xi, yi + 1) * (1 - u) * v + H(xi + 1, yi + 1) * u * v;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    JX[i] = Math.round((tn(x / 9, y / 9, 256 / 9 | 0 || 28, 904) * 0.7 + tn(x / 3, y / 3, 85, 914) * 0.3 - 0.5) * 30);
    JY[i] = Math.round((tn(x / 9, y / 9, 28, 905) * 0.7 + tn(x / 3, y / 3, 85, 915) * 0.3 - 0.5) * 30);
    NL[i] = tn(x / 24, y / 24, 10, 903);
    NR[i] = tn(x / 64, y / 64, 4, 906) * 0.72 + tn(x / 16, y / 16, 16, 907) * 0.28;
  }
}
const RANKK = { brick: 9, mossbrick: 9, plank: 9, path: 3, sand: 2, desert: 2, dirt: 2, mud: 1, ash: 2, snow: 6, stone: 5, deep: 5, night: 5, basalt: 5 };
const rankOf = id => { if (id === ID.water || id === ID.lava) return 0; const k = GKIND[id]; if (!k) return 8; return RANKK[k] ?? 4; };
// Harte Kante nur bei Gebautem (Bretter, Ziegel, Platten, Wege, Beete …). Jeder natürliche Boden – ob weiche Palette oder Textur
// (Stein, Kies, Fels, Schnee, Asche, Moos …) – verzahnt sich automatisch mit seinen Nachbarn; neue Blöcke brauchen dafür nichts.
const BUILT = /Ziegel|[Pp]latte|[Pp]olier|[Gg]emeißelt|[Gg]eschliffen|[Pp]utz|Mosaik|Säule|Fenster|[Gg]las|Laterne|Tor$|Schrein|Relief|Zeichen|Schrift|[Bb]emalt|Dach|Bretter|Fliese|Pflaster|Teppich|Wolle|Beton|Tafel|malerei|Glatt|[Ww]eg$|pfad|Beet|Parkett|Kachel|Diele|Paneel|Leiste/;
const HARDC = new Map();
const hardOf = id => {
  let v = HARDC.get(id); if (v !== undefined) return v;
  const k = GKIND[id];
  if (k) v = k === 'brick' || k === 'mossbrick' || k === 'plank' || k === 'path';
  else { const d = block(id); v = !d || !!d.shp || BUILT.test(d.n) || !(d.t === 'shovel' || d.t === 'pick'); }
  HARDC.set(id, v); return v;
};
const PXC = new Map();
function pxData(img) { let d = PXC.get(img); if (!d) { d = img.getContext('2d').getImageData(0, 0, 32, 32).data; PXC.set(img, d); } return d; }
// Klippenwand-Palette je Biom: [Erde dunkel, mittel, hell, Kante]
const CLIFF = { def: ['#7a4c2c', '#a8683c', '#c4834e', '#5a361e'], snow: ['#7c8fae', '#a2b6d4', '#c6d6ec', '#56688a'], desert: ['#a8703c', '#c88c4e', '#e0a866', '#7a4e26'],
  basalt: ['#2e2a33', '#45404c', '#5c5666', '#1c1a20'], mountain: ['#5e5f6c', '#7d7f8c', '#9ea0ac', '#44454f'], mystic: ['#3c5a6a', '#4f7484', '#64909e', '#2a404c'] };
const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
// Weiche Naturböden im Handheld-Stil: 4 Töne (dunkel → hell), große zusammenhängende Flecken statt Texturrauschen.
// tall = Palette für Felder aus hohem Gras (+ Kontur), fl = Blüten der Mini-Blumen
const SP = (p, tall, ol, extra) => ({ p: p.split(' ').map(hx), tall: tall && tall.split(' ').map(hx), ol: ol && hx(ol), ...extra });
const TALLG = '#24663a #2f8446 #47a454 #86d07a', TALLGOLD = '#7a6a24 #9a8630 #bea444 #e6d070', TALLTEAL = '#1c5654 #26746c #3a9a88 #78d2b8';
const SOFT = {
  grass: SP('#5aa64e #6abb5a #7fcb68 #a3dd86', TALLG, '#1d4a2a'),
  grass_deep: SP('#5aae62 #6abe70 #7ecc80 #a4de9e', TALLG, '#1d4a2a'),
  forest: SP('#3e8c4c #4b9c56 #5aac60 #7ac27a', TALLG, '#183e24'),
  jungle: SP('#2e8646 #389852 #46a95c #66c078', TALLG, '#153c22'),
  autumn: SP('#97a54c #a8b558 #bac466 #d4d686', TALLGOLD, '#43391a'),
  cherry: SP('#6cb868 #7ec878 #92d488 #b6e4a6', TALLG, '#1d4a2a'),
  mystic: SP('#47897f #529a8e #61ab9c #84c4b2', TALLTEAL, '#163a3a'),
  snow: SP('#c9d9ec #dbe7f5 #e9f1fb #fbfdff', null, null, { snow: 1 }),
  sand: SP('#dcc08a #e8cf98 #f1dcaa #f9ebc4', null, null, { sand: 1 }),
  desert: SP('#dcae6c #e6bd7c #eecb8e #f6dca8', null, null, { sand: 1 }),
  dirt: SP('#83603e #93704a #a48058 #ba976c', null, null, { dirt: 1 }),
  mud: SP('#6a573f #79664a #887556 #9e8a68', null, null, { dirt: 1 }),
  ash: SP('#5a5660 #67636c #75717a #8a8690', null, null, { dirt: 1 }),
  night: SP('#2f2a48 #3a3456 #463f66 #6a5f96', null, null, { stars: 1 }),
  basalt: SP('#34313a #3e3a45 #494551 #5f5a68', null, null, { ember: 1 }),
  paper: SP('#e4dccb #ece6d6 #f4efe3 #fffcf4', null, null, { hatch: 1 }),
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TUFT8 = ['00030000', '03003300', '03303320', '32323220', '22232221', '12222211', '01222110', '00111100'];
// Blüten-Sätze: jede Gegend hat 2 Farben → eigene Identität statt Konfetti
const BLOOM = [['#fbf6ff', '#ffd84a'], ['#ff9cc4', '#fbf6ff'], ['#8ec8ff', '#fbf6ff'], ['#ffd84a', '#ff8a5c'], ['#c39cff', '#ff9cc4'], ['#fbf6ff', '#8ec8ff']].map(a => a.map(hx));
const CLIFFRGB = Object.fromEntries(Object.entries(CLIFF).map(([k, v]) => [k, v.map(hx)]));

// Auswahlrahmen: weißer Pixelrahmen um das, was „Abbauen“ träfe – Bodenfeld, Block (mit Oberseite) oder Objekt/Baum (höherer Rahmen)
function drawSelect(g, G, L, ox, oy) {
  const t = G.target; if (!t) return;
  const b = getB(L, t.x, t.y), I = G.input, now = performance.now();
  if (!(I.mineHold || G.floorMode || (G.tapT && G.tapT.until > now) || b)) return;
  let x0 = t.x * TS - ox, y0 = t.y * TS - oy, w = 32, h = 32;
  if (b && !G.floorMode) {
    if (isTree(L, t.x, t.y)) { y0 -= 40; h += 40; }
    else if (isObj(b) || isSpriteBlock(b) || GRASSLIKE.has(b)) { y0 -= 8; h += 8; }
    else { y0 -= WALLH; h += WALLH; }
  }
  const a = I.mineHold || G.mine ? 1 : 0.55 + Math.sin(R.t * 5) * 0.2;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(12,14,30,.55)'; g.fillRect(x0 - 2, y0 - 2, w + 4, 1); g.fillRect(x0 - 2, y0 + h + 1, w + 4, 1); g.fillRect(x0 - 2, y0 - 2, 1, h + 4); g.fillRect(x0 + w + 1, y0 - 2, 1, h + 4);
  g.fillStyle = '#fff'; g.fillRect(x0 - 1, y0 - 1, w + 2, 2); g.fillRect(x0 - 1, y0 + h - 1, w + 2, 2); g.fillRect(x0 - 1, y0 - 1, 2, h + 2); g.fillRect(x0 + w - 1, y0 - 1, 2, h + 2);
  g.restore();
}
const CORAL = [['01010', '11011', '01110', '02220'], ['01110', '11111', '11111', '02220'], ['10101', '11111', '01110', '00200']], PEBBLE = ['0110', '1111', '0220'];
const CORALC = [[[244, 120, 150], [170, 70, 110]], [[250, 166, 86], [180, 100, 50]], [[180, 120, 230], [110, 70, 160]], [[250, 220, 120], [190, 150, 60]]];
// Laub und Moos nur auf lebendem Boden (nicht auf Asche, Basalt, Sand, Schnee, Stein)
const LIVEG = new Set(['grass', 'grass_deep', 'forest', 'jungle', 'autumn', 'cherry', 'mystic', 'dirt', 'mud']);
// Backen als Generator: hält alle 4 Pixelreihen an, damit Vorausbacken in kleinen Scheiben über mehrere Bilder laufen kann
// (gleiches Ergebnis wie am Stück – nur ohne Ruckler auf langsamen Handys)
function bake(L, qx, qy) { const it = bakeGen(L, qx, qy); let r; while (!(r = it.next()).done); return r.value; }
function* bakeGen(L, qx, qy) {
  jitterTables();
  const x0 = qx * QS, y0 = qy * QS, B = 2, N = QS + B * 2;
  const F = new Uint16Array(N * N), Hh = new Uint8Array(N * N), CL = new Uint8Array(N * N), GF = new Uint8Array(N * N), BIO = [];
  // Großflächige Hell/Dunkel-Gebiete: Rauschen an den Feldecken (wiederholt sich nie), bilinear je Pixel
  const N1 = N + 1, NV = new Float32Array(N1 * N1);
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) NV[y * N1 + x] = fbm((x0 + x - B) / 6, (y0 + y - B) / 6, 911, 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wx = x0 + x - B, wy = y0 + y - B, i = y * N + x;
    F[i] = getF(L, wx, wy); Hh[i] = getH(L, wx, wy); GF[i] = getGF(L, wx, wy);
    CL[i] = L === 0 && getH(L, wx, wy - 1) > Hh[i] ? 1 : 0;
    if (L === 0 && CL[i]) BIO[i] = surf(wx, wy - 1).bi;
  }
  const at = (tx, ty) => { const x = tx - x0 + B, y = ty - y0 + B; return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
  const P = QS * TS, c = mk(P, P), g = c.getContext('2d'), img = g.createImageData(P, P), d = img.data;
  let SHADE = null;
  const imgs = new Map();
  const texOf = (id, tx, ty) => { const k = id * 4 + ((hash(tx, ty, 7) * 4) | 0); let t = imgs.get(k); if (!t) { t = pxData(floorImg(id, tx, ty, 0)); imgs.set(k, t); } return t; };
  const lev = L === 0 ? 1 : 0;
  // Vorab je Feld: liegt Wasser in der Nähe (nur dann Küsten-Zittern), liegt hohes Gras in der Nähe
  const NW = new Uint8Array(N * N), TN = new Uint8Array(N * N), NLd = new Uint8Array(N * N), NLv = new Uint8Array(N * N), NG = new Uint8Array(N * N);
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x; let w = 0, t = 0, l = 0, lv = 0, ld = 0, gm = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * N + dx; if (F[j] === ID.water) w = 1; else if (F[j] !== ID.lava) l = 1; if (F[j] === ID.lava) lv = 1; else if (F[j] !== ID.water) ld = 1; if (GF[j] & 1) t = 1; if (GF[j] & 12) gm = 1; }
    NW[i] = w; TN[i] = t; NG[i] = gm; NLd[i] = l; NLv[i] = lv && ld ? 1 : 0;
  }
  // Unterwasser je Feld: Abstand zum Land (1–3), Art des Gewässers (1 Binnen, 2 Meer, 3 warmes Meer), Grund (1 Seegras, 2 Kies/Koralle)
  const LD = new Uint8Array(N * N), WT = new Uint8Array(N * N), UW = new Uint8Array(N * N);
  if (L === 0) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; if (F[i] !== ID.water) continue; let dmin = 3;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; if (F[Y * N + X] !== ID.water) dmin = Math.min(dmin, Math.max(Math.abs(dx), Math.abs(dy))); }
    const wx = x0 + x - B, wy = y0 + y - B, o = surf(wx, wy); LD[i] = dmin;
    WT[i] = o.bi === 'ocean' ? (o.t > 0.25 ? 3 : 2) : 1;
    const u = fbm(wx / 7, wy / 7, 961, 2); UW[i] = o.rap ? 2 : u > 0.12 ? 1 : u < -0.22 ? 2 : 0;
  }
  // Kronenschatten: gerastertes Feld (2-px-Zellen) unter jeder Baumkrone, leicht nach rechts unten versetzt (Licht von links oben)
  // (früher hier eingebacken – jetzt live in drawTreeShadows, sonst blieben halbe Schatten an Kachelgrenzen und unter gefällten Bäumen)
  const SH2 = P => new Uint8Array((P >> 1) * (P >> 1));
  // Ist dieser Pixel Lava? Rand verzittert wie bei Wasser (gleiche Höhe, keine Klippe)
  const lavaPx = (x, y) => {
    const kk = ((y & 255) << 8) | (x & 255), t0 = at(Math.floor(x / TS), Math.floor(y / TS)); if (t0 < 0) return false;
    const l0 = F[t0] === ID.lava, tj = at(Math.floor((x + JX[kk] * 0.7) / TS), Math.floor((y + JY[kk] * 0.7) / TS));
    if (tj < 0 || CL[tj] || CL[t0] || Hh[tj] !== Hh[t0]) return l0;
    const fj = F[tj]; if (l0) return !(fj && fj !== ID.lava && fj !== ID.water); return fj === ID.lava && F[t0] !== ID.water;
  };
  const DIR8 = [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];
  const lavaNear = (x, y, r, want) => { for (const [dx, dy] of DIR8) if (lavaPx(Math.round(x + dx * r), Math.round(y + dy * r)) === want) return true; return false; };
  // Felder aus hohem Gras: weiches Feld zwischen den Feldmitten → ganze Büschel (8×8, Reihen versetzt) mit runden, gewellten Rändern
  // Laub-/Moosmarken als weiches Feld: Feld zählt, wenn es die Marke trägt und lebender Boden gleicher Höhe ist
  const gOn = (bit, tx, ty, h0) => { const i = at(tx, ty); return i >= 0 && (GF[i] & bit) && !CL[i] && Hh[i] === h0 && !hardOf(F[i]) && LIVEG.has(GKIND[F[i]]) ? 1 : 0; };
  const gField = (bit, wx, wy) => { const fx = wx / TS - 0.5, fy = wy / TS - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy, h0 = Hh[at(Math.floor(wx / TS), Math.floor(wy / TS))];
    return (gOn(bit, ix, iy, h0) * (1 - ax) + gOn(bit, ix + 1, iy, h0) * ax) * (1 - ay) + (gOn(bit, ix, iy + 1, h0) * (1 - ax) + gOn(bit, ix + 1, iy + 1, h0) * ax) * ay; };
  const tallTile = (tx, ty) => { const i = at(tx, ty); return i >= 0 && (GF[i] & 1) && !CL[i] && SOFT[GKIND[F[i]]]?.tall ? 1 : 0; };
  const C8 = (P >> 3) + 6, CELL = new Int8Array(C8 * C8).fill(-1), cbx = (x0 * TS >> 3) - 3, cby = (y0 * TS >> 3) - 3;
  const cellIn = (wx, wy) => {
    const row = Math.floor(wy / 8), off = (row & 1) * 4, cl = Math.floor((wx + off) / 8), ci = (row - cby) * C8 + (cl - cbx);
    const ok = ci >= 0 && ci < CELL.length && cl - cbx >= 0 && cl - cbx < C8;
    if (ok && CELL[ci] >= 0) return CELL[ci] === 1;
    const cx = cl * 8 - off + 4, cy = row * 8 + 4, fx = cx / TS - 0.5, fy = cy / TS - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
    const v = (tallTile(ix, iy) * (1 - ax) + tallTile(ix + 1, iy) * ax) * (1 - ay) + (tallTile(ix, iy + 1) * (1 - ax) + tallTile(ix + 1, iy + 1) * ax) * ay;
    const r = v + (hash(cl, row, 913) - 0.5) * 0.45 > 0.55;
    if (ok) CELL[ci] = r ? 1 : 0; return r;
  };
  const tuftAt = (wx, wy) => {
    if (!cellIn(wx, wy)) return -1;
    const row = Math.floor(wy / 8), lx = (wx + (row & 1) * 4) & 7, ly = wy & 7, ch = TUFT8[ly].charCodeAt(lx) - 48;
    if (ch) return ch;
    return cellIn(wx, ly < 4 ? wy - 8 : wy + 8) && cellIn(lx < 4 ? wx - 8 : wx + 8, wy) ? 0 : -1;
  };
  // Ist dieser Pixel Wasser? Küstenlinie verzittert, aber nur zwischen Wasser und weichem Land gleicher Höhe
  const wetPx = (x, y) => {
    const kk = ((y & 255) << 8) | (x & 255), t0 = at(Math.floor(x / TS), Math.floor(y / TS)); if (t0 < 0) return false;
    const f0 = F[t0], w0 = f0 === ID.water, tj = at(Math.floor((x + JX[kk] * 0.7) / TS), Math.floor((y + JY[kk] * 0.7) / TS));
    if (tj < 0 || CL[tj] || CL[t0] || Hh[tj] !== Hh[t0]) return w0;
    const fj = F[tj];
    if (w0) return !(fj && fj !== ID.water && fj !== ID.lava && !hardOf(fj));
    return fj === ID.water && !hardOf(f0) && f0 !== ID.lava;
  };
  SHADE = SH2(P);
  // Grund unter Wasser (durchscheinend, blockig): Seegras-Halme, Kies, Korallen, tiefe Mitte dunkler
  const underwater = (wx, wy, k, i0, o, bay) => {
    const tj = at(Math.floor((wx + JX[k]) / TS), Math.floor((wy + JY[k]) / TS)), t = tj >= 0 && F[tj] === ID.water ? tj : i0, ld = LD[t], wt = WT[t], uw = UW[t];
    if (ld >= 3) { if (wt === 1 && bay < 0.5) { d[o] = 30; d[o + 1] = 74; d[o + 2] = 160; d[o + 3] = 70; } return; }
    if (uw === 1) { // Seegras: senkrechte Halme in lockeren Büscheln
      const cx = Math.floor(wx / 8), cy = Math.floor(wy / 12); if (hash(cx, cy, 963) < 0.6) { const bx = cx * 8 + ((hash(cx, cy, 964) * 3) | 0), by = cy * 12 + ((hash(cx, cy, 965) * 3) | 0), hh = 6 + ((hash(cx, cy, 966) * 4) | 0);
        for (const [ox2, oy2] of [[0, 0], [3, 2], [-2 + 7, 4]]) { if (ox2 === 5 && hash(cx, cy, 967) < 0.5) continue; const lx2 = wx - bx - ox2, ly2 = wy - by - oy2, sway = ly2 < 2 ? 1 : 0;
          if (ly2 >= 0 && ly2 < hh - oy2 && lx2 - sway >= 0 && lx2 - sway < 2) { const top = ly2 < 2; d[o] = top ? 92 : 34; d[o + 1] = top ? 170 : 104; d[o + 2] = top ? 108 : 84; d[o + 3] = 200; return; } } } return; }
    if (uw === 2) { // Kies (kleine Steine mit Schattenseite) bzw. im warmen Meer Korallen (Ast- und Hirnkorallen)
      const warm = wt === 3, G = warm ? 8 : 7, cx = Math.floor(wx / G), cy = Math.floor(wy / G); if (hash(cx, cy, 967) > (warm ? 0.55 : 0.3)) return;
      const sx = cx * G + ((hash(cx, cy, 968) * 2) | 0), sy = cy * G + ((hash(cx, cy, 969) * 2) | 0), tp = warm ? CORAL[(hash(cx, cy, 970) * CORAL.length) | 0] : PEBBLE, lx = wx - sx, ly = wy - sy;
      if (ly < 0 || ly >= tp.length || lx < 0 || lx >= tp[0].length) return; const ch = tp[ly][lx]; if (ch === '0') return;
      const pc = warm ? CORALC[(hash(cx, cy, 971) * CORALC.length) | 0] : [[170, 184, 198], [124, 140, 160]], col = ch === '2' ? pc[1] : pc[0];
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = warm ? 205 : 150; }
  };
  for (let py = 0; py < P; py++) {
    const wy = y0 * TS + py;
    if ((py & 3) === 0 && py) yield;
    for (let px = 0; px < P; px++) {
      const wx = x0 * TS + px, tx = x0 + (px >> 5), ty = y0 + (py >> 5), i0 = at(tx, ty), o = (py * P + px) << 2;
      let f = F[i0];
      if (CL[i0]) { // Klippenwand
        const pal = CLIFFRGB[{ snow: 'snow', taiga: 'snow', desert: 'desert', savanna: 'desert', basalt: 'basalt', mountain: 'mountain', highland: 'mountain', mystic: 'mystic', shroom: 'mystic' }[BIO[i0]] || 'def'];
        const ly = py & 31, lx = px & 31, cn = F[at(tx, ty - 1)];
        if (cn === ID.water) { d[o + 3] = 0; continue; } // Wasserfall wird animiert gezeichnet
        let col;
        if (ly < 5) { const top = texOf(cn, tx, ty - 1), j = ((ly) * 32 + lx) * 4; col = [top[j] * 0.92, top[j + 1] * 0.92, top[j + 2] * 0.92]; if (ly === 4 || (ly === 3 && hash(wx >> 2, 9, 3) < 0.5)) col = col.map(v => v * 0.62); }
        else { const band = ((lx + ((hash(Math.floor(wx / 6), ty, 11) * 3) | 0)) % 6 < 1) ? 0 : (ly > 26 ? 0 : ly < 9 ? 2 : 1); col = pal[band]; if (ly > 29) col = pal[3]; if (hash(wx >> 1, wy >> 1, 12) < 0.04) col = pal[2]; }
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; continue;
      }
      if (f === 0) { // Skizzenreich: Papierrand mit Bleistiftlinie und Schraffur-Schatten unter der Kante
        d[o + 3] = 0;
        if (L === 103) { const ld = (ax, ay) => { const t = at(Math.floor((wx + ax) / TS), Math.floor((wy + ay) / TS)); return t >= 0 && F[t]; }, wb = (hash(wx >> 3, wy >> 3, 914) * 2) | 0;
          if (ld(2 + wb, 0) || ld(-2 - wb, 0) || ld(0, 2 + wb) || ld(0, -2 - wb)) { d[o] = 64; d[o + 1] = 60; d[o + 2] = 56; d[o + 3] = 255; }
          else if (ld(0, -7) && ((wx + wy) & 3) === 0) { d[o] = 150; d[o + 1] = 142; d[o + 2] = 128; d[o + 3] = 200; } }
        else if (L === 100) { // Sternenmeer: schwebende Inseln mit Felsunterseite und heller Kante
          const ld = (ax, ay) => { const t = at(Math.floor((wx + ax) / TS), Math.floor((wy + ay) / TS)); return t >= 0 && F[t]; };
          let k = 0; for (let q = 1; q <= 14; q++) if (ld(0, -q)) { k = q; break; }
          const rag = (hash(wx >> 2, 0, 915) * 4) | 0;
          if (k && k <= 11 + rag) { const c = k <= 2 ? [92, 78, 140] : k <= 6 ? [52, 40, 86] : [34, 26, 58]; const st = ((wx >> 1) + k) % 7 === 0 ? 0.8 : 1; d[o] = c[0] * st; d[o + 1] = c[1] * st; d[o + 2] = c[2] * st; d[o + 3] = 255; }
          else if (ld(1, 0) || ld(-1, 0) || ld(0, 1)) { d[o] = 150; d[o + 1] = 136; d[o + 2] = 230; d[o + 3] = 255; }
        }
        continue;
      }
      // weicher Übergang: an natürlichen Grenzen Nachbarboden per Zitter-Versatz – auch an Küsten (keine Kacheltreppen)
      const k = ((wy & 255) << 8) | (wx & 255);
      if (NW[i0] && (f === ID.water || (!hardOf(f) && f !== ID.lava))) {
        const w = wetPx(wx, wy);
        if (w && f !== ID.water) f = ID.water;
        else if (!w && f === ID.water) f = F[at(Math.floor((wx + JX[k] * 0.7) / TS), Math.floor((wy + JY[k] * 0.7) / TS))];
      }
      if (!hardOf(f)) {
        const jx = wx + JX[k], jy = wy + JY[k], ti = at(Math.floor(jx / TS), Math.floor(jy / TS));
        if (ti >= 0 && !CL[ti] && Hh[ti] === Hh[i0]) { const f2 = F[ti]; if (!hardOf(f2) && f2 !== ID.water && f2 !== ID.lava) f = f2; }
      }
      // Lavaufer: weicher, verzitterter Rand; in der Lava dunkle Kruste + heiße helle Naht, außen versengter Boden mit Glut
      let scorch = 0;
      if (NLv[i0] && f !== ID.water) {
        const lv = lavaPx(wx, wy);
        if (lv && f !== ID.lava) f = ID.lava;
        else if (!lv && f === ID.lava) { const tj = at(Math.floor((wx + JX[k] * 0.7) / TS), Math.floor((wy + JY[k] * 0.7) / TS)); if (tj >= 0 && F[tj] !== ID.lava && F[tj] !== ID.water) f = F[tj]; }
        if (f === ID.lava) {
          const bay = BAY[((wy & 3) << 2) | (wx & 3)] / 16, h2 = hash(wx >> 1, wy >> 1, 941);
          if (lavaNear(wx, wy, 2, false)) { if (h2 < 0.82) { d[o] = 58; d[o + 1] = 22; d[o + 2] = 16; d[o + 3] = 235; } else { d[o] = 255; d[o + 1] = 120; d[o + 2] = 40; d[o + 3] = 255; } continue; }
          if (lavaNear(wx, wy, 4, false)) { d[o] = 255; d[o + 1] = 214; d[o + 2] = 96; d[o + 3] = bay < 0.6 ? 200 : 110; continue; }
          d[o + 3] = 0; continue;
        }
        scorch = lavaNear(wx, wy, 3, true) ? 3 : lavaNear(wx, wy, 6, true) ? 2 : lavaNear(wx, wy, 10, true) ? 1 : 0;
      }
      if (f === ID.water || f === ID.lava) {
        // Ufer: heller Schaum, wenn Land in der Nähe
        // Ufer in Stufen: Schaumkante (mit Lücken), heller Flachwasser-Saum (gerastert), sanfter Übergang ins Tiefe
        let land = 0;
        if (f === ID.water && NLd[i0]) for (const [r0, lv] of [[2, 3], [6, 2], [12, 1]]) {
          for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const qx = Math.round(wx + dx * r0), qy = Math.round(wy + dy * r0 + (dy < 0 ? 4 : 0)), ti = at(Math.floor(qx / TS), Math.floor(qy / TS)); if (ti >= 0 && F[ti] !== ID.lava && !CL[ti] && !wetPx(qx, qy)) { land = lv; break; } }
          if (land) break;
        }
        const bay = BAY[((wy & 3) << 2) | (wx & 3)] / 16;
        if (land === 3) { const on = hash(wx >> 1, wy >> 1, 82) > 0.28; d[o] = 240; d[o + 1] = 252; d[o + 2] = 255; d[o + 3] = on ? 240 : 150; }
        else if (land === 2) { d[o] = 172; d[o + 1] = 226; d[o + 2] = 250; d[o + 3] = bay < 0.75 ? 150 : 90; }
        else if (land === 1) { d[o] = 150; d[o + 1] = 214; d[o + 2] = 246; d[o + 3] = bay < 0.4 ? 80 : 0; }
        else d[o + 3] = 0;
        if (f === ID.water && land < 2 && L === 0) underwater(wx, wy, k, i0, o, bay);
        continue;
      }
      const sp = SOFT[GKIND[f]];
      let r, gg, b, mul = 1 + Hh[i0] * 0.012 * lev;
      if (sp) {
        // Makro: große Hell/Dunkel-Gebiete mit geraster­ter Kante; Mikro: Halme, Steinchen, Blüten
        const lx = (wx / TS) - (x0 - B) - 0.5 + 0.5, ly = (wy / TS) - (y0 - B), ix = Math.floor(lx), iy = Math.floor(ly), ax = lx - ix, ay = ly - iy, q = iy * N1 + ix;
        const nv = (NV[q] * (1 - ax) + NV[q + 1] * ax) * (1 - ay) + (NV[q + N1] * (1 - ax) + NV[q + N1 + 1] * ax) * ay + (NL[k] - 0.5) * 0.22 + (BAY[((wy & 3) << 2) | (wx & 3)] / 16 - 0.5) * 0.1;
        let idx = nv < -0.34 ? 0 : nv > 0.26 ? 2 : 1, col = null;
        if (sp.sand) { const s1 = Math.sin(wx * 0.07 + wy * 0.33 + NL[k] * 9); if (idx === 0) idx = 1; if (s1 > 0.99 && NL[k] > 0.62) idx = 3; else if (s1 < -0.995 && NL[k] > 0.62) idx = 0; if (hash(wx >> 1, wy >> 1, 919) < 0.006) idx = 3; }
        else if (sp.snow) { if (hash(wx, wy, 918) < 0.004) idx = 3; else if (hash(wx, wy - 1, 918) < 0.004) idx = 0; }
        else if (sp.stars) { const h1 = hash(wx, wy, 930); if (h1 < 0.004) col = [255, 246, 214]; else if (h1 < 0.012) idx = 3; }
        else if (sp.ember) { if (hash(wx >> 1, wy >> 1, 931) < 0.0022 && NL[k] > 0.5) col = hash(wx, wy, 932) < 0.5 ? [255, 138, 48] : [255, 196, 90]; else if (hash(wx >> 1, (wy - 2) >> 1, 931) < 0.0022) idx = 0; }
        else if (sp.hatch) { const lc = Math.floor(wx / 12), lr = Math.floor(wy / 12); if (hash(lc, lr, 933) < 0.18) { const dx = wx - lc * 12 - 3, dy = wy - lr * 12 - 3; if (dy >= 0 && dy < 5 && (dx === dy || dx === dy + 3)) col = [206, 198, 182]; } idx = idx < 1 ? 1 : idx; }
        else if (sp.dirt) { const hc = hash(wx >> 1, wy >> 1, 917); if (hc < 0.012) idx = 3; else if (hash(wx >> 1, (wy - 2) >> 1, 917) < 0.012) idx = 0; }
        else {
          // kleine Halm-Büschel (v-Form) mit Schatten, locker im 8er-Raster
          const cxg = wx >> 3, cyg = wy >> 3;
          if (hash(cxg, cyg, 915) < 0.2) { const bx = cxg * 8 + ((hash(cxg, cyg, 916) * 5) | 0), by = cyg * 8 + ((hash(cxg, cyg, 914) * 5) | 0), dx = wx - bx, dy = wy - by;
            if ((dy === 0 && (dx === 0 || dx === 2)) || (dy === 1 && dx === 1)) idx = 3; else if (dy === 2 && dx >= 0 && dx <= 2) idx = 0; }
          // Waldboden: Laub und Moos in kleinen Häufchen
          if (GKIND[f] === 'forest' || GKIND[f] === 'jungle' || GKIND[f] === 'autumn') { const lc = Math.floor(wx / 5), lr = Math.floor(wy / 5);
            if (hash(lc, lr, 925) < 0.1 && NL[k] > 0.45) { const dx = wx - lc * 5 - 1, dy = wy - lr * 5 - 1; if (dx >= 0 && dx < 2 && dy >= 0 && dy < 2) col = GKIND[f] === 'autumn' ? [206, 120, 60] : dx + dy ? sp.p[0] : [150, 118, 70]; } }
          // Mini-Blüten auf Blumenwiesen: zwei Farben je Gegend
          if (GF[i0] & 2) { const cx2 = Math.floor(wx / 10), cy2 = Math.floor(wy / 10);
            if (hash(cx2, cy2, 920) < 0.26 && NL[k] > 0.38) { const fx = cx2 * 10 + 1 + ((hash(cx2, cy2, 921) * 7) | 0), fy = cy2 * 10 + 1 + ((hash(cx2, cy2, 922) * 7) | 0), dx = wx - fx, dy = wy - fy;
              const set = BLOOM[(hash(Math.floor(wx / 320), Math.floor(wy / 320), 923) * BLOOM.length) | 0], pc = set[hash(cx2, cy2, 924) < 0.7 ? 0 : 1];
              if (dx === 0 && dy === 0) col = [255, 226, 122]; else if (Math.abs(dx) + Math.abs(dy) === 1) col = pc; else if (dy === 2 && Math.abs(dx) <= 1) idx = 0; } }
          // hohes Gras
          if (sp.tall && TN[i0]) {
            const ch = tuftAt(wx, wy);
            if (ch >= 0) { col = sp.tall[ch]; if (ch > 0 && (tuftAt(wx - 1, wy) < 0 || tuftAt(wx + 1, wy) < 0 || tuftAt(wx, wy + 1) < 0 || tuftAt(wx, wy - 1) < 0)) col = sp.ol; }
            else if (tuftAt(wx, wy - 1) >= 0 || tuftAt(wx, wy - 2) >= 0) mul *= 0.8;
          }
        }
        // Grundfarbe: die BlockCraft-Kachel des Bodens; Skizzenpapier behält seine Palette
        if (!col && sp.hatch) col = sp.p[idx];
        if (col) { r = col[0]; gg = col[1]; b = col[2]; }
        else { const t = texOf(f, tx, ty), j = (((py & 31) << 5) | (px & 31)) << 2; r = t[j]; gg = t[j + 1]; b = t[j + 2]; }
      } else {
        const t = texOf(f, tx, ty), j = (((py & 31) << 5) | (px & 31)) << 2;
        r = t[j]; gg = t[j + 1]; b = t[j + 2];
        if (!hardOf(f) && NL[k] > 0.6) mul *= 1.05; else if (!hardOf(f) && NL[k] < 0.32) mul *= 0.96;
      }
      // Laub und Moos aus dem Bewuchs (GF-Marken): Blätter als kleine 3×2-Formen, Moos als zweifarbige Flecken
      // weich über die Feldgrenzen: Anteil der Nachbarfelder mit Marke (bilinear zwischen den Feldmitten) statt harter Feldkante
      if (NG[i0] && !hardOf(f) && !CL[i0] && LIVEG.has(GKIND[f])) {
        const mv = gField(8, wx, wy), lv = gField(4, wx, wy), thr = 0.56 + (1 - mv) * 0.55;
        if (mv > 0 && NL[k] > thr) { const lt = BAY[((wy & 3) << 2) | (wx & 3)] / 16 < (NL[k] - thr) * 4; r = lt ? 96 : 66; gg = lt ? 146 : 112; b = lt ? 70 : 60; }
        if (lv > 0) { const lc = wx >> 2, lr = wy >> 2; if (hash(lc, lr, 953) < 0.16 * lv) { const dx = (wx & 3), dy = (wy & 3);
          if (dy >= 1 && dy <= 2 && dx <= 2 && !(dy === 1 && dx === 0)) { const hc = hash(lc, lr, 954), lc2 = hc < 0.4 ? [168, 120, 60] : hc < 0.75 ? [132, 92, 50] : [176, 150, 72]; const sh = dy === 2 ? 0.8 : 1; r = lc2[0] * sh; gg = lc2[1] * sh; b = lc2[2] * sh; } } }
      }
      { const sv = SHADE[(py >> 1) * (P >> 1) + (px >> 1)]; if (sv && !CL[i0]) { const bq = BAY[(((wy >> 1) & 3) << 2) | ((wx >> 1) & 3)] / 16; if (sv === 2 || bq < 0.5) mul *= 0.82; } }
      // Kante: niedriger Rang liegt unter höherem → dunkle Linie
      const up = at(Math.floor(wx / TS), Math.floor((wy - 1) / TS));
      if (up >= 0 && up !== i0 && CL[up] === 0 && Hh[up] > Hh[i0]) mul *= 0.7;
      // Rückkante eines Plateaus (begehbarer Anstieg): helle Grasnarbe oben, darunter ein Hauch Schatten
      { const ly2 = py & 31, nu = ly2 < 3 ? at(tx, ty - 1) : -1; if (lev && nu >= 0 && !CL[nu] && Hh[nu] < Hh[i0]) mul *= ly2 === 0 ? 1.22 : ly2 === 1 ? 1.1 : 0.92; }
      // seitliche Höhenkanten
      const lf = at(tx - 1, ty), rt = at(tx + 1, ty), lx = px & 31;
      if (lev && lx < 3 && lf >= 0 && Hh[lf] > Hh[i0]) mul *= lx === 0 ? 0.55 : 0.78;
      if (lev && lx > 28 && rt >= 0 && Hh[rt] > Hh[i0]) mul *= lx === 31 ? 0.55 : 0.85;
      // seitliche Stufe: schmale Erdwand mit Grasnarbe statt nur einer Linie
      const sideL = lev && lx < 5 && lf >= 0 && Hh[lf] < Hh[i0] && !CL[lf], sideR = lev && lx > 26 && rt >= 0 && Hh[rt] < Hh[i0] && !CL[rt];
      if (sideL || sideR) { const e = sideL ? lx : 31 - lx, pal = CLIFFRGB.def, cc = e === 0 ? pal[3] : e === 4 ? null : ((py & 31) + (hash(tx, ty, 63) * 6 | 0)) % 7 === 0 ? pal[0] : e === 3 ? pal[2] : pal[1];
        if (cc) { r = cc[0]; gg = cc[1]; b = cc[2]; mul = 1; } else mul *= 1.15; }
      // Schatten unter der Klippe (Zelle südlich einer Wand)
      const n1 = at(tx, ty - 1); if (n1 >= 0 && CL[n1] && (py & 31) < 4) mul *= 0.72 + (py & 31) * 0.06;
      if (scorch) { // versengt: dunkler, rötlicher; nahe der Kante Glutpunkte (2×2, blockig)
        const em = scorch >= 2 && hash(wx >> 1, wy >> 1, 942) < (scorch === 3 ? 0.07 : 0.025);
        if (em) { r = 255; gg = hash(wx >> 1, wy >> 1, 943) < 0.5 ? 150 : 96; b = 40; mul = 1; }
        else { const q = scorch === 3 ? 0.42 : scorch === 2 ? 0.62 : 0.82; r = r * q + 40 * (1 - q); gg = gg * q + 16 * (1 - q); b = b * q + 14 * (1 - q); }
      }
      d[o] = Math.min(255, r * mul); d[o + 1] = Math.min(255, gg * mul); d[o + 2] = Math.min(255, b * mul); d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}
function bakeFor(L, qx, qy) {
  const cx = Math.floor((qx * QS) / CS), cy = Math.floor((qy * QS) / CS), c = chunk(L, cx, cy), key = L + ':' + qx + ',' + qy;
  let e = R.bakes.get(key);
  if (e && e.ver === c.ver && e.g === W.gen) return e.c;
  if (R.bakedThisFrame >= 1 && e && e.g === W.gen) return e.c; // Bilder einer anderen Welt (neues Spiel, Laden) nie weiterverwenden // veraltete Bilder dürfen warten: höchstens 1 Neu-Back je Bild
  if (R.bakedThisFrame >= 2) return null;
  R.bakedThisFrame++;
  // fehlt sichtbar: sofort fertig backen – eine schon angefangene Hintergrund-Scheibenarbeit wird dabei weitergeführt
  const J = R.job && R.job.key === key && R.job.ver === c.ver && R.job.g === W.gen ? R.job : null; if (J) R.job = null;
  const it = J ? J.it : bakeGen(L, qx, qy); let r; while (!(r = it.next()).done);
  return keepBake(key, r.value, c.ver);
}
function keepBake(key, img, ver) {
  R.bakes.set(key, { c: img, ver, g: W.gen, t: performance.now() });
  if (R.bakes.size > 40) { let old = null; for (const [k, v] of R.bakes) if (!old || v.t < old[1].t) old = [k, v]; R.bakes.delete(old[0]); }
  return img;
}
// Vorausbacken im Hintergrund: je Bild nur ein paar Millisekunden am nächsten fehlenden Nachbarausschnitt (in Laufrichtung zuerst)
R.job = null; R.lastCam = null; R.look = [0, 0];
function pumpBakes(L, q0x, q1x, q0y, q1y, dt) {
  const cam = R.cam; if (R.lastCam && dt > 0) { const k = Math.min(1, dt * 3); R.look[0] += ((cam.x - R.lastCam[0]) / dt - R.look[0]) * k; R.look[1] += ((cam.y - R.lastCam[1]) / dt - R.look[1]) * k; }
  R.lastCam = [cam.x, cam.y];
  if (R.job && (R.job.g !== W.gen || R.job.L !== L)) R.job = null;
  if (!R.job) { // nächsten Kandidaten wählen: fehlend oder veraltet, nahe am Blickpunkt (Kamera + 1,5 s Laufweg)
    const fx = (cam.x + R.look[0] * 1.5) / (QS * TS) - 0.5, fy = (cam.y + R.look[1] * 1.5) / (QS * TS) - 0.5; let best = null, bd = 1e9;
    for (let qy = q0y - 1; qy <= q1y + 1; qy++) for (let qx = q0x - 1; qx <= q1x + 1; qx++) {
      const key = L + ':' + qx + ',' + qy, e = R.bakes.get(key); if (e && e.g === W.gen) { const c = chunk(L, Math.floor((qx * QS) / CS), Math.floor((qy * QS) / CS)); if (e.ver === c.ver) continue; }
      const d = (qx - fx) ** 2 + (qy - fy) ** 2; if (d < bd) { bd = d; best = [qx, qy, key]; } }
    if (!best) return; const [qx, qy, key] = best, c = chunk(L, Math.floor((qx * QS) / CS), Math.floor((qy * QS) / CS));
    R.job = { key, L, ver: c.ver, g: W.gen, it: bakeGen(L, qx, qy) };
  }
  const J = R.job, t0 = performance.now(), budget = R.low ? 3 : 4;
  while (performance.now() - t0 < budget) { const r = J.it.next(); if (r.done) { R.job = null; keepBake(J.key, r.value, J.ver); return; } }
}
export function invalidateBakes() { R.bakes.clear(); R.job = null; }

// ---------------------------------------------------------------- Pflanzen im DS-Stil (Grasbüschel)
const TUFT = ['00030000', '03003300', '03303320', '32323220', '22232221', '12222211', '01222110', '00111100'];
const TUFTS = new Map();
const GRASSLIKE = new Set([119, 120, 703, 242, 6200, 7000]);
function tuftImg(kind) {
  let c = TUFTS.get(kind); if (c) return c;
  const pal = { 120: ['#1f6a52', '#2f8f6a', '#4cb486', '#8ae0b0'], 119: ['#3c8a3c', '#56a84a', '#78c45e', '#b0e48a'], 703: ['#145a3a', '#1f7a4a', '#33a060', '#6fd08a'], 242: ['#6f8fb0', '#93b2cf', '#b8d2ea', '#eaf6ff'] }[kind] || ['#3c8a3c', '#56a84a', '#78c45e', '#b0e48a'];
  c = mk(32, 32); const g = c.getContext('2d');
  const n = kind === 120 || kind === 703 ? 3 : 2;
  const spots = n === 3 ? [[4, 14], [16, 12], [10, 22]] : [[6, 18], [16, 20]];
  for (const [ox, oy] of spots) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const ch = TUFT[y].charCodeAt(x) - 48; if (!ch) continue; g.fillStyle = pal[ch]; g.fillRect(ox + x, oy + y, 1, 1); g.fillRect(ox + x + 8, oy + y - 2, 1, 1); }
  // Kontur
  const d = g.getImageData(0, 0, 32, 32), a = d.data, out = new Uint8ClampedArray(a);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const i = (y * 32 + x) * 4; if (a[i + 3]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X > 31 || Y > 31) continue; if (a[(Y * 32 + X) * 4 + 3]) { out[i] = 22; out[i + 1] = 58; out[i + 2] = 50; out[i + 3] = 255; break; } } }
  d.data.set(out); g.putImageData(d, 0, 0); TUFTS.set(kind, c); return c;
}

// ---------------------------------------------------------------- Ein Bild zeichnen
R.foam = [];
function drawFoam(g, x, y, ox, oy) {
  for (let j = 0; j < 3; j++) {
    const ph = R.t * 1.6 + hash(x, y, 980 + j) * 7, cyc = Math.floor(ph), life = ph - cyc; if (life > 0.7) continue;
    const fx = x * TS - ox + 2 + ((hash(x * 3 + j, y, cyc) * 22) | 0), fy = y * TS - oy + 3 + ((hash(x, y * 3 + j, cyc + 5) * 24) | 0), w = life < 0.15 || life > 0.55 ? 2 : 6;
    g.fillStyle = 'rgba(240,250,255,.9)'; g.fillRect(fx, fy, w, 2); if (w > 2) { g.fillStyle = 'rgba(160,214,250,.8)'; g.fillRect(fx + 1, fy + 2, w - 2, 1); }
  }
}
const FOGC = { swamp: '214,232,210', ancient: '232,238,228', shroom: '224,212,248' }, FOGS = new Map();
function fogSprite(v, bi) {
  const key = bi + v; let c = FOGS.get(key); if (c) return c; const W2 = 52, H2 = 18; c = mk(W2 * 4, H2 * 4); const g2 = c.getContext('2d');
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const ex = (x - W2 / 2 + 0.5) / (W2 / 2), ey = (y - H2 / 2 + 0.5) / (H2 / 2), e = ex * ex + ey * ey + (hash(x >> 1, y, 970 + v) - 0.5) * 0.4 + Math.sin(x * 0.55 + v * 2) * 0.1;
    if (e < 1) { g2.fillStyle = 'rgba(' + FOGC[bi] + (e < 0.35 ? ',.62)' : e < 0.7 ? ',.44)' : ',.24)'); g2.fillRect(x * 4, y * 4, 4, 4); }
  }
  FOGS.set(key, c); return c;
}
function drawFog(g, c0, c1, r0, r1, ox, oy) {
  const CW = 6, CH = 4;
  for (let cy = Math.floor(r0 / CH) - 1; cy <= Math.floor(r1 / CH) + 1; cy++) for (let cx = Math.floor(c0 / CW) - 1; cx <= Math.floor(c1 / CW) + 1; cx++) {
    const h = hash(cx, cy, 971); if (h > 0.7) continue;
    const bx = cx * CW + hash(cx, cy, 972) * CW, by = cy * CH + hash(cx, cy, 973) * CH, bi = surf(Math.floor(bx), Math.floor(by)).bi; if (!FOGC[bi]) continue;
    const dx = Math.sin(R.t * 0.12 + h * 40) * 44, a = 0.7 + 0.3 * Math.sin(R.t * 0.21 + h * 23);
    g.globalAlpha = a; g.drawImage(fogSprite((h * 4) | 0, bi), Math.round(bx * TS + dx - 104 - ox) & ~1, Math.round(by * TS - 36 - oy) & ~1); g.globalAlpha = 1;
  }
}
// Reihen von hinten nach vorn: Blöcke, dann Wesen dieser Reihe, dann Dächer, deren vorderste Reihe hier liegt
function drawRows(g, G, L, ox, oy, c0, c1, r0, r1, ents, roofs, canopies) {
  let ei = 0, ri = 0;
  for (let y = r0; y <= r1; y++) {
    for (let x = c0; x <= c1; x++) {
      const b = getB(L, x, y); if (!b) continue;
      const X = x * TS - ox, Y = y * TS - oy;
      if (isTree(L, x, y)) { const tr = trunkImg(b); g.drawImage(tr, X + 8, Y - 6); canopies.push([x, y, getA(L, x, y)]); continue; }
      if (b === OBJ.SKBRIDGE) { drawBridge(g, X, Y, x, y, G); continue; }
      if (b === OBJ.HEARTSTONE) { drawHeartStone(g, X + 16, Y + 30, x, y, G); continue; }
      if (b === OBJ.STAIR_UP || b === OBJ.STAIR_DN) { drawHouseStair(g, X, Y, b, getA(L, x, y)); continue; }
      if (isObj(b)) { const pi = propImg(b); if (pi) { drawProp(g, pi, b, X + 16, Y + 30, x, y, G); } continue; }
      if (GRASSLIKE.has(b)) { const sw = Math.sin(R.t * 2 + x * 0.7 + y) * 0.6; g.drawImage(tuftImg(b), X + sw, Y); continue; }
      if (isRamp(L, x, y) && L === 0 && isCliff(L, x, y)) { drawStair(g, X, Y, b, !isRamp(L, x - 1, y), !isRamp(L, x + 1, y), x); continue; }
      if (isSpriteBlock(b)) { const im = spriteImg(b); g.drawImage(im, X, Y + 2); continue; }
      if (isRockBlock(b)) { const mask = (blocky(L, x, y - 1) ? 0 : 1) | (blocky(L, x, y + 1) ? 0 : 2) | (blocky(L, x - 1, y) ? 0 : 4) | (blocky(L, x + 1, y) ? 0 : 8); g.drawImage(rockImg(b, mask, (hash(x, y, 62) * 4) | 0), X, Y - WALLH); }
      else g.drawImage(cubeImg(b), X, Y - WALLH);
      if (G.mine && G.mine.x === x && G.mine.y === y) drawCrack(g, X, Y - WALLH, G.mine.p);
    }
    while (ei < ents.length && ents[ei].y < y + 1) { ents[ei].draw(g, ox, oy); ei++; }
    while (ri < roofs.length && roofs[ri].yb <= y) { drawRoof(g, G, roofs[ri], ox, oy); ri++; }
  }
  while (ei < ents.length) { ents[ei].draw(g, ox, oy); ei++; }
  while (ri < roofs.length) { drawRoof(g, G, roofs[ri], ox, oy); ri++; }
}
// Obergeschoss: darunter liegt die Stadt (tiefer versetzt und abgedunkelt), darüber das Geschoss selbst
function drawBelow(G, g, ox, oy0, c0, c1, r0, r1, L) {
  const dy = (L - FL0) * WALLH, oy = oy0 - dy, { vw, vh } = R;
  g.fillStyle = '#3d7fd0'; g.fillRect(0, 0, vw, vh);
  const q0x = Math.floor(c0 / QS), q1x = Math.floor(c1 / QS), q0y = Math.floor((r0 - 2) / QS), q1y = Math.floor(r1 / QS);
  for (let qy = q0y; qy <= q1y; qy++) for (let qx = q0x; qx <= q1x; qx++) { const im = bakeFor(0, qx, qy); if (im) g.drawImage(im, qx * QS * TS - ox, qy * QS * TS - oy); }
  drawRows(g, G, 0, ox, oy, c0, c1, r0 - 2, r1, [], roofsInView(G, c0, c1, r0 - 2, r1), []);
  g.fillStyle = 'rgba(14,10,30,.58)'; g.fillRect(0, 0, vw, vh);
}
export function draw(G, dt) {
  const { vg: g, vw, vh } = R; R.t += dt; R.bakedThisFrame = 0;
  g.setTransform(R.scale, 0, 0, R.scale, 0, 0); g.imageSmoothingEnabled = false;
  const L = G.L, p = G.player;
  // Kamera folgt weich, Bildschirmwackeln
  const tx = p.x * TS, ty = p.y * TS - 10;
  R.cam.x += (tx - R.cam.x) * Math.min(1, dt * 8); R.cam.y += (ty - R.cam.y) * Math.min(1, dt * 8);
  let sx = 0, sy = 0; if (R.shake > 0) { R.shake = Math.max(0, R.shake - dt * 30); sx = (Math.random() - 0.5) * R.shake; sy = (Math.random() - 0.5) * R.shake; }
  const ox = Math.round(R.cam.x - vw / 2 + sx), oy = Math.round(R.cam.y - vh / 2 + sy);
  R.ox = ox; R.oy = oy;
  const c0 = Math.floor(ox / TS) - 1, c1 = Math.ceil((ox + vw) / TS) + 1, r0 = Math.floor(oy / TS) - 1, r1 = Math.ceil((oy + vh) / TS) + 3;
  if (isFloorL(L)) drawBelow(G, g, ox, oy, c0, c1, r0, r1, L);
  else { g.fillStyle = L === 0 ? '#3d7fd0' : L >= 100 ? DIMS[L].bg : '#140f1e'; g.fillRect(0, 0, vw, vh); }
  if (L === 100 || L === 103) { g.fillStyle = L === 100 ? '#cfd8ff' : '#c2b8a4'; for (let i = 0; i < 90; i++) { const sx2 = ((hash(i, 1, 77) * 2000 - ox * 0.3) % vw + vw) % vw, sy2 = ((hash(i, 2, 77) * 2000 - oy * 0.3) % vh + vh) % vh; g.fillRect(sx2 | 0, sy2 | 0, L === 103 ? 6 : 1, 1); } }
  // 1) Wasser/Lava animiert + Wasserfälle
  for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
    const f = getF(L, x, y);
    // Wasser auch unter Uferfeldern zeichnen: die Küstenlinie ist pixelweise verzittert
    if (f === ID.water || (f !== ID.lava && (getF(L, x + 1, y) === ID.water || getF(L, x - 1, y) === ID.water || getF(L, x, y + 1) === ID.water || getF(L, x, y - 1) === ID.water))) { const so = L === 0 ? surf(x, y) : null; g.drawImage(waterTile(((R.t * 3.2) | 0) & 7, so?.bi === 'ocean'), (x & 1) * 32, (y & 1) * 32, 32, 32, x * TS - ox, y * TS - oy, 32, 32); if (so?.rap && f === ID.water) R.foam.push(x, y); }
    else if (f === ID.lava || (f !== ID.water && (getF(L, x + 1, y) === ID.lava || getF(L, x - 1, y) === ID.lava || getF(L, x, y + 1) === ID.lava || getF(L, x, y - 1) === ID.lava))) g.drawImage(lavaTile(((R.t * 4 + x + y) | 0) & 3), x * TS - ox, y * TS - oy); // unter Randfeldern auch, damit der verzitterte Rand Lava zeigt
  }
  if (PH.on) PH.water(g, G, L, ox, oy, c0, c1, r0, r1); // Weltphase: Spiegelungen im Wasser
  // 2) gebackener Boden
  const q0x = Math.floor(c0 / QS), q1x = Math.floor(c1 / QS), q0y = Math.floor(r0 / QS), q1y = Math.floor(r1 / QS);
  for (let qy = q0y; qy <= q1y; qy++) for (let qx = q0x; qx <= q1x; qx++) { const im = bakeFor(L, qx, qy); if (im) g.drawImage(im, qx * QS * TS - ox, qy * QS * TS - oy); }
  // Vorausbacken: in ruhigen Bildern einen Nachbarausschnitt vorbereiten, damit beim Laufen keine Lücken entstehen
  if (!R.bakedThisFrame) pumpBakes(L, q0x, q1x, q0y, q1y, dt);
  // Stromschnellen: kurze Schaumstriche, die an wechselnden Stellen aufblitzen (über dem Grund)
  for (let i = 0; i < R.foam.length; i += 2) drawFoam(g, R.foam[i], R.foam[i + 1], ox, oy); R.foam.length = 0;
  // Bodennebel (Sumpf, Urwald, Pilzwald): treibende Bänke aus 4-px-Blöcken, liegt unter Figuren und Bäumen
  if (L === 0) drawFog(g, c0, c1, r0, r1, ox, oy);
  if (PH.on) PH.ground(g, G, L, ox, oy, c0, c1, r0, r1); // Weltphase: Boden, Nebel, Muster
  // Wasserfälle
  if (L === 0) for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) if (isCliff(L, x, y) && getF(L, x, y - 1) === ID.water) drawFall(g, x * TS - ox, y * TS - oy);
  // 3) Schatten von Klötzen
  g.fillStyle = 'rgba(16,12,40,.22)';
  for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) { const b = getB(L, x, y); if (!b || isTree(L, x, y)) continue; if (!isSpriteBlock(b) && !isObj(b) && !isRamp(L, x, y)) { if (!blocky(L, x + 1, y)) g.fillRect(x * TS + 32 - ox, y * TS - 10 - oy, 5, 42); if (!blocky(L, x, y + 1)) g.fillRect(x * TS + 3 - ox, y * TS + 32 - oy, 32, 4); } }
  if (L === 0) drawTreeShadows(g, L, c0, c1, r0, r1, ox, oy);
  // Zielmarkierung am Boden
  // 4) Reihen: Blöcke + Wesen
  const ents = G.visibleEnts(ox - 64, oy - 64, ox + vw + 64, oy + vh + 96).sort((a, b) => a.y - b.y);
  const canopies = [];
  CEL.active = true; // Cel-Shading nur für Welt-Sprites (Blöcke, Wesen, Kronen), nicht für Boden, Effekte, Schrift
  try { drawRows(g, G, L, ox, oy, c0, c1, r0, r1, ents, L === 0 ? roofsInView(G, c0, c1, r0, r1) : [], canopies); } finally { CEL.active = false; }
  drawSelect(g, G, L, ox, oy);
  // Abbau-Fortschritt bei Pflanzen/Objekten
  if (G.mine && G.mine.p > 0) { const X = G.mine.x * TS - ox, Y = G.mine.y * TS - oy; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(X + 4, Y - 22, 24, 4); g.fillStyle = '#ffe27a'; g.fillRect(X + 5, Y - 21, 22 * G.mine.p, 2); }
  // 5) Baumkronen (über allem; durchsichtig, wenn die Figur darunter steht)
  for (const [x, y, lf] of canopies) {
    const im = canopyImg(lf, (hash(x, y, 3) * 3) | 0), X = x * TS - ox + 16 - im.width / 2, Y = y * TS - oy - im.height + 18;
    const under = Math.abs(p.x - (x + 0.5)) < 1.6 && p.y < y + 0.6 && p.y > y - 2.4;
    const sway = Math.round(Math.sin(R.t * 1.3 + x * 0.9 + y * 0.4) * 0.8);
    g.globalAlpha = (under ? 0.45 : 1) * (PH.on ? PH.canA(x, y) : 1); CEL.active = true; g.drawImage(im, X + sway, Y); CEL.active = false; g.globalAlpha = 1;
  }
  // 6) Effekte über der Welt
  if (PH.on) PH.over(g, G, L, ox, oy, c0, c1, r0, r1); // Weltphase: Kronen-Leuchten, hohe Formen
  for (const f of G.fx) f.draw(g, ox, oy);
  // 7) Licht
  drawLight(G, g, ox, oy, c0, c1, r0, r1);
  if (PH.on) PH.emit(g, G, L, ox, oy, c0, c1, r0, r1); // Weltphase: leuchtende Kanten über dem Licht
  for (const f of G.fxTop) f.draw(g, ox, oy);
  // Schilder über Rätselteilen (Symbole, Zahlen)
  g.font = 'bold 10px PixelFont, monospace'; g.textAlign = 'center';
  for (const lb of G.labels) { const X = Math.round(lb.x * TS - ox), Y = Math.round(lb.y * TS - oy + Math.sin(R.t * 3 + lb.x) * 1.5); const w = g.measureText(lb.t).width + 8; g.fillStyle = 'rgba(16,12,32,.78)'; g.fillRect(X - w / 2, Y - 10, w, 13); g.fillStyle = lb.c || '#fff3c4'; g.fillText(lb.t, X, Y); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
// Kronenschatten: gerastertes Oval (2-px-Zellen) unter jeder Baumkrone, leicht nach rechts unten versetzt (Licht von links oben).
// Live je Bild gezeichnet: verschwindet mit dem Baum und reicht über jede Kachelgrenze.
const TSHADOW = new Map();
function treeShadowImg(giant, v) {
  const key = (giant ? 'g' : 'n') + v; let c = TSHADOW.get(key); if (c) return c;
  const rx = giant ? 2.7 : 1.55, ry = giant ? 1.7 : 1.0, W2 = Math.ceil(rx * TS * 2 / 2) * 2 + 4, H2 = Math.ceil(ry * TS * 2 / 2) * 2 + 4;
  c = mk(W2, H2); const g = c.getContext('2d'), cx = W2 / 2, cy = H2 / 2;
  for (let qy = 0; qy < H2 / 2; qy++) for (let qx = 0; qx < W2 / 2; qx++) {
    const ex = (qx * 2 + 1 - cx) / (rx * TS), ey = (qy * 2 + 1 - cy) / (ry * TS), e = ex * ex + ey * ey + (hash(qx + v * 97, qy, 962) - 0.5) * 0.18;
    if (e >= 1) continue; const bq = BAY[((qy & 3) << 2) | (qx & 3)] / 16;
    if (e < 0.45 || bq < 0.5) { g.fillStyle = 'rgba(8,24,14,.2)'; g.fillRect(qx * 2, qy * 2, 2, 2); }
  }
  TSHADOW.set(key, c); return c;
}
function drawTreeShadows(g, L, c0, c1, r0, r1, ox, oy) {
  for (let ty = r0 - 2; ty <= r1 + 1; ty++) for (let tx = c0 - 3; tx <= c1 + 3; tx++) {
    const b = getB(L, tx, ty); if (!b) continue; const O = objInfo(b); if (O?.deco !== 't' && !isTree(L, tx, ty)) continue;
    if (isCliff(L, tx, ty)) continue;
    const im = treeShadowImg(!!O?.giant, (hash(tx, ty, 961) * 4) | 0);
    g.drawImage(im, Math.round((tx + 0.8) * TS - ox - im.width / 2), Math.round((ty + 0.55) * TS - oy - im.height / 2));
  }
}
// Natürliche Felswände (Höhlen, Gebirge): eine zusammenhängende Felsmasse statt einzelner Würfel.
// Offene Seiten bekommen eine gewellte Kontur mit Lichtkante, die Vorderseite Schichtbänder und Risse; Erze als Adern.
const ROCKRE = /stein|granit|schiefer|basalt|fels|kalk|obsidian|erz|diorit|andesit|tuff|kies|deepslate/i, NOTROCK = /ziegel|brett|platte|treppe|stufe|block aus|gemei|poliert|säule/i;
const ROCKC = new Map();
function isRockBlock(b) { let v = ROCKC.get(b); if (v == null) { const d = block(b); v = !!d && ROCKRE.test(d.n) && !NOTROCK.test(d.n); ROCKC.set(b, v); } return v; }
const ROCKIMG = new Map();
function rockImg(b, mask, v) {
  const key = b * 64 + mask * 4 + v; let c = ROCKIMG.get(key); if (c) return c;
  const d = block(b), ore = /erz/i.test(d.n), m = /rgb\((\d+),(\d+),(\d+)\)/.exec(tileColor(d.tl[0])) || [0, 120, 120, 130];
  let base = [+m[1], +m[2], +m[3]]; const oreCol = base.map(q => Math.min(255, q * 1.5 + 30));
  if (ore) base = [104, 102, 112];
  const T = [0.4, 0.6, 0.8, 0.98, 1.2].map(f => base.map(q => Math.min(255, q * f + (f > 1 ? 14 : 0))));
  c = mk(32, 32 + WALLH); const g = c.getContext('2d'), im = g.createImageData(32, 32 + WALLH), D = im.data;
  const oN = mask & 1, oS = mask & 2, oW = mask & 4, oE = mask & 8;
  const put = (x, y, col) => { const o = (y * 32 + x) * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255; };
  const cutN = x => oN ? 1 + ((hash(x >> 2, v, 51) * 3) | 0) : 0, cutW = y => oW ? 1 + ((hash(y >> 2, v, 52) * 3) | 0) : 0, cutE = y => oE ? 1 + ((hash(y >> 2, v, 53) * 3) | 0) : 0;
  for (let y = 0; y < 32 + WALLH; y++) for (let x = 0; x < 32; x++) {
    if (y < 32) { // Oberseite
      const cn = cutN(x), cw = cutW(y), ce = cutE(y);
      if (y < cn || x < cw || x > 31 - ce) continue;
      // weiche Flecken (bilinear zwischen 11-px-Punkten) statt Schachbrett, einzelne Risse und Kiesel
      const sx = x * 3 / 32, sy = y * 3 / 32, ix = Math.floor(sx), iy = Math.floor(sy), ax = sx - ix, ay = sy - iy, hw = (a, b) => hash(a % 3, b % 3, 54); // kachelt nahtlos
      const nv = (hw(ix, iy) * (1 - ax) + hw(ix + 1, iy) * ax) * (1 - ay) + (hw(ix, iy + 1) * (1 - ax) + hw(ix + 1, iy + 1) * ax) * ay;
      let t = nv + (BAY[((y & 3) << 2) | (x & 3)] / 16 - 0.5) * 0.12 > 0.6 ? 3 : 2;
      if (hash(x >> 1, y >> 1, 55 + v) < 0.012) t = 1; else if (hash(x >> 1, (y + 2) >> 1, 55 + v) < 0.012) t = 3;
      if ((oN && y === cn) || (oW && x === cw) || (oE && x === 31 - ce)) t = 0; else if ((oN && y === cn + 1) || (oW && x === cw + 1)) t = 4; else if (oE && x === 30 - ce) t = 1;
      if (oS && y >= 30) t = y === 31 ? 4 : 3;
      put(x, y, T[t]);
      if (ore && t >= 2 && hash(x >> 1, y >> 1, 56 + v) < 0.09) put(x, y, hash(x, y, 57) < 0.5 ? oreCol : T[4]);
    } else if (oS) { // Vorderseite
      const fy = y - 32, cw = cutW(31), ce = cutE(31); if (x < cw || x > 31 - ce) continue;
      let t = fy === 0 ? 1 : fy >= WALLH - 2 ? 0 : 1;
      const band = (fy + ((hash(x >> 2, v, 58) * 3) | 0)) % 5 === 0; if (band && fy > 1 && fy < WALLH - 2) t = 0;
      if (fy > 1 && fy < WALLH - 2 && hash(x >> 1, fy >> 1, 59 + v) < 0.12) t = 2;
      if ((x + ((hash(fy >> 3, v, 60) * 9) | 0)) % 11 === 0 && fy > 1) t = 0;
      put(x, y, T[t]);
      if (ore && fy > 1 && hash(x >> 1, fy >> 1, 61 + v) < 0.08) put(x, y, oreCol);
    }
  }
  g.putImageData(im, 0, 0); ROCKIMG.set(key, c); return c;
}
function blocky(L, x, y) { const b = getB(L, x, y); return b && !isSpriteBlock(b) && !isObj(b) && !isTree(L, x, y); }
function drawFall(g, X, Y) {
  const t = R.t;
  g.fillStyle = '#5aa8ec'; g.fillRect(X, Y, 32, 32);
  for (let i = 0; i < 8; i++) { const x = (i * 4 + 1), off = ((t * 60 + i * 13) % 32) | 0; g.fillStyle = i % 2 ? '#a8dcff' : '#e6f6ff'; g.fillRect(X + x, Y + off, 2, 7); g.fillRect(X + x, Y + off - 32, 2, 7); }
  g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 5; i++) { const fx = (hash(i, (t * 8) | 0, 4) * 30) | 0; g.fillRect(X + fx, Y + 28 + ((i * 3) % 5), 3, 2); }
}
// Treppe in der Klippe (handgepixelt auf dem 16er-Raster, 2 px je Punkt): 4 Stufen mit heller Trittkante, dunkler Setzstufe,
// Wangenmauern an offenen Seiten mit Moos, Schlagschatten der Wange. Je Variante einmal gebacken.
const STAIRC = new Map();
function drawStair(g, X, Y, b, openL, openR, tx) {
  const t = block(b);
  if (/Leiter/.test(t?.n || '')) { const tex = t ? scaled(t.tl[0]) : null; if (tex) g.drawImage(tex, X, Y); g.fillStyle = '#8a5a2e'; g.fillRect(X + 6, Y, 3, 32); g.fillRect(X + 23, Y, 3, 32); return; }
  const m = ((tx * 7) >>> 0) % 3, key = (openL ? 1 : 0) + (openR ? 2 : 0) + m * 4;
  let c = STAIRC.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d');
    const px = (x, y, col, w = 1, h = 1) => { q.fillStyle = col; q.fillRect(x * 2, y * 2, w * 2, h * 2); };
    const TD = '#a99f8d', TL = '#d8d0bf', LIP = '#efe8d8', RS = '#8b8273', RD = '#6c6457', LN = '#4b453c';
    for (let s = 0; s < 4; s++) { const y = s * 4;
      px(0, y, TD, 16); px(0, y + 1, TL, 16); px(0, y + 1, LIP, 16, 0.5);
      px(0, y + 2, RS, 16); px(0, y + 3, RD, 16);
      for (let k = 0; k < 16; k += 5 + ((s * 3 + m) % 3)) px((k + s * 2 + m) % 16, y + 2, RD, 1, 1);
      px(0, y + 3.5, LN, 16, 0.5); }
    const cheek = (x0, dir) => {
      for (let y = 0; y < 16; y++) { px(x0, y, LN); px(x0 + dir, y, '#968c7b'); px(x0 + dir * 2, y, y % 4 === 1 ? '#e3dbc9' : '#c3baa7'); }
      px(x0 + dir * 2, 0, '#5e9a3e'); px(x0 + dir, 0, '#4f8a35');
      const my = 5 + m * 3; px(x0 + dir, my, '#5e9a3e'); px(x0 + dir * 2, my, '#7cba52'); px(x0 + dir * 2, my + 1, '#5e9a3e');
      for (let y = 0; y < 16; y++) { q.fillStyle = 'rgba(30,20,10,.28)'; q.fillRect((x0 + dir * 3) * 2 + (dir < 0 ? 0 : 0), y * 2, 2, 2); }
    };
    if (openL) cheek(0, 1);
    if (openR) cheek(15, -1);
    STAIRC.set(key, c);
  }
  g.drawImage(c, X, Y);
}
function drawCrack(g, X, Y, p) {
  if (p <= 0) return; g.fillStyle = 'rgba(20,10,10,.55)'; const n = (p * 8) | 0;
  for (let i = 0; i < n; i++) { const x = (hash(i, 1, 9) * 28) | 0, y = (hash(i, 2, 9) * 28) | 0; g.fillRect(X + 2 + x, Y + 2 + y, 4, 1); g.fillRect(X + 4 + x, Y + 3 + y, 1, 4); }
}
const BIGP = new Set([OBJ.PAINTWELL, OBJ.SEALALTAR, OBJ.WELL, OBJ.STALL, OBJ.MONOLITH, OBJ.BIGSHROOM, OBJ.GATE_STAR, OBJ.GATE_WATER, OBJ.GATE_BASALT, OBJ.GATE_SKETCH, OBJ.PORTAL, OBJ.STATUE, OBJ.TENT, OBJ.STARALTAR, OBJ.SHRINE, OBJ.SH_FIRE, OBJ.SH_WATER, OBJ.SH_BOLT, OBJ.SH_NATURE, OBJ.LAMP, OBJ.TOTEM, OBJ.METEOR]);
const SMALLP = new Set([OBJ.PLATE, OBJ.POT, OBJ.CHAIR, OBJ.KEYSTAND, OBJ.CRATE]);
function drawProp(g, [sheet, cell], id, x, y, tx, ty, G) {
  let c = cell;
  if ((id === OBJ.CHEST_W || id === OBJ.CHEST_G) && G.opened?.has(G.L + ':' + tx + ',' + ty)) c = cell + 1;
  if (TOGGLE.has(id) && (getA(G.L, tx, ty) & 1)) c = cell + 1;
  const O = objInfo(id), dk = O?.deco, sk = isSketch(G.L, tx, ty), rv = G.L === 103 ? revealOf(tx, ty) : 0;
  let bob = id === OBJ.WAYPOINT || id === OBJ.PORTAL || id === OBJ.ORB || id === DECO.runeCube ? Math.sin(R.t * 2 + tx) * 1.5 : 0;
  const sc = O?.sz ?? (BIGP.has(id) ? 0.78 : SMALLP.has(id) ? 0.46 : 0.56);
  if (dk) { // Landschafts-Deko: leicht versetzt (kein starres Raster), Schatten, Wind, durchsichtig wenn die Figur dahinter steht
    const j = hash(tx, ty, 77), jx = dk === 't' ? (j - 0.5) * 8 : (j - 0.5) * 12, jy = dk === 'f' ? (hash(tx, ty, 78) - 0.5) * 8 : 0;
    x += jx; y += jy;
    if (dk !== 'f') { g.fillStyle = 'rgba(16,12,40,.22)'; g.beginPath(); g.ellipse(x, y - 1, dk === 't' ? 15 : 11, dk === 't' ? 5 : 4, 0, 0, 7); g.fill(); }
    const p = G.player, gi = O.giant, behind = (dk === 't' || gi) && p && Math.abs(p.x - (tx + 0.5)) < (gi ? 2.2 : 1.2) && p.y < ty + 0.2 && p.y > ty - (gi ? 4.2 : 2.4);
    const sw = dk === 'f' ? Math.sin(R.t * 2.2 + tx * 0.9 + ty * 0.5) * 0.05 : dk === 't' ? Math.sin(R.t * 1.1 + tx * 0.7) * 0.012 : 0;
    if (behind) g.globalAlpha = 0.5;
    const vs = dk === 't' ? 0.86 + hash(tx, ty, 79) * 0.3 : dk === 'f' ? 0.8 + hash(tx, ty, 79) * 0.3 : 0.9 + hash(tx, ty, 79) * 0.2;
    drawCell(g, sheet, c, x, y, { scale: sc * vs, skew: sw, flip: dk !== 'D' && j < 0.5, sketch: sk });
    if (rv > 0) { g.globalAlpha = rv * (behind ? 0.5 : 1); drawCell(g, sheet, c, x, y, { scale: sc * vs, skew: sw, flip: dk !== 'D' && j < 0.5, sketch: 1 }); } g.globalAlpha = 1;
  } else { drawCell(g, sheet, c, x, y + bob, { scale: sc, sketch: sk }); if (rv > 0) drawCell(g, sheet, c, x, y + bob, { scale: sc, sketch: 1, alpha: rv }); }
  if (id === OBJ.SEALALTAR) drawAltarGems(g, x, y, G);
  if (G.hl && G.hl.x === tx && G.hl.y === ty) { const ay = Math.round(y - 64 * sc - 6 + Math.sin(R.t * 5) * 2); g.fillStyle = '#1a1230'; g.fillRect(x - 4, ay - 1, 9, 4); g.fillRect(x - 2, ay + 3, 5, 3); g.fillStyle = '#ffe27a'; g.fillRect(x - 3, ay, 7, 2); g.fillRect(x - 1, ay + 2, 3, 3); }
}

// ---------------------------------------------------------------- Licht
export function darkness(G) {
  if (G.noDark) return 0; // Prüfansicht (nur aus der Konsole gesetzt)
  if (G.L >= 100) return G.L === 103 ? 0 : 0.4;
  if (G.L > 0 && !isFloorL(G.L)) return 0.8;
  const h = G.time % 1; // 0 = Mitternacht
  const day = clamp(Math.sin((h - 0.25) * Math.PI * 2) * 1.6 + 0.35, 0, 1);
  return (1 - day) * 0.72;
}
function drawLight(G, g, ox, oy, c0, c1, r0, r1) {
  const dk = PH.on ? PH.dark(G, darkness(G)) : darkness(G); G.dark = dk;
  // Abend-/Morgenfarbe
  const top = G.L === 0 || isFloorL(G.L);
  if (top) { const h = G.time % 1, dusk = Math.max(0, 1 - Math.abs(h - 0.77) * 12) + Math.max(0, 1 - Math.abs(h - 0.23) * 12); if (dusk > 0) { g.fillStyle = `rgba(255,130,60,${dusk * 0.16 * (1 - PH.kMax)})`; g.fillRect(0, 0, R.vw, R.vh); } }
  if (dk < 0.03) return;
  const lg = R.lg, lw = R.light.width, lh = R.light.height;
  lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, lw, lh);
  lg.fillStyle = (PH.on && PH.amb(dk, top)) || (!top ? `rgba(8,6,20,${dk})` : `rgba(14,16,48,${dk})`); lg.fillRect(0, 0, lw, lh);
  lg.globalCompositeOperation = 'destination-out';
  const lights = [];
  for (let y = r0 - 4; y <= r1 + 4; y++) for (let x = c0 - 4; x <= c1 + 4; x++) { const b = getB(G.L, x, y), l = Math.max(lightOf(b), lightOf(getF(G.L, x, y))); if (l > 0) lights.push([x * TS + 16, y * TS + 8, l * 7 + 10, lightCol(b)]); }
  for (const e of G.lightEnts()) lights.push(e);
  for (const [x, y, r] of lights) { const X = (x - ox) / 4 + 1, Y = (y - oy) / 4 + 1, rr = r / 4; const gr = lg.createRadialGradient(X, Y, 0, X, Y, rr); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.fillRect(X - rr, Y - rr, rr * 2, rr * 2); }
  if (PH.on) PH.lightMap(lg, lw, lh, ox, oy, dk); // Weltphase: Lichtverzerrungen in der Lichtkarte
  g.imageSmoothingEnabled = false; g.drawImage(R.light, -4, -4, lw * 4, lh * 4);
  // farbiger Schein
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col] of lights) { if (!col) continue; const X = x - ox, Y = y - oy, gr = g.createRadialGradient(X, Y, 0, X, Y, r * 0.6); gr.addColorStop(0, hexA(col, (!top ? 0.38 : 0.22) * dk)); gr.addColorStop(1, hexA(col, 0)); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over';
}
function hexA(c, a) { if (c[0] !== '#') return c; let s = c.slice(1); if (s.length === 3) s = s.split('').map(q => q + q).join(''); return `rgba(${parseInt(s.slice(0, 2), 16)},${parseInt(s.slice(2, 4), 16)},${parseInt(s.slice(4, 6), 16)},${a})`; }

// Bildschirm → Welt
export function screenToWorld(cx, cy) { const dpr = R.cv.width / R.cv.clientWidth; return { x: (cx * dpr / R.scale + R.ox) / TS, y: (cy * dpr / R.scale + R.oy) / TS }; }
export function worldToScreen(x, y) { const dpr = R.cv.width / R.cv.clientWidth; return { x: ((x * TS - R.ox) * R.scale) / dpr, y: ((y * TS - R.oy) * R.scale) / dpr }; }

// ---------------------------------------------------------------- Dächer & Treppen (Städte, Phase C)
// Dach als Höhenfeld über dem Grundriss (2-px-Raster): Höhe = Abstand zur Traufe → Walmdach für jede Form (L, T, rund = Kegel, Hof = Ring),
// BlockCraft-Dachkachel entlang der Höhenlinien, Licht von links oben (4 Flächentöne), Grat- und Traufkanten, Schnee, Schornstein.
// Obergeschosse als Fassade unter der Traufe (Wandkachel + Fenster). Unsichtbar, solange die Figur im Haus ist.
const ROOFC = new Map(); R.roofA = new Map();
function roofsInView(G, c0, c1, r0, r1) {
  const out = [];
  for (const r of roofsNear((c0 + c1) / 2, (r0 + r1) / 2)) { r.yb = r.y0 + r.h - 1; if (r.yb < r0 || r.x0 > c1 + 1 || r.x0 + r.w < c0 - 1 || r.y0 > r1 + 6) continue; out.push(r); }
  return out.sort((a, b) => a.yb - b.yb);
}
const inRoof = (r, x, y) => x >= r.x0 && y >= r.y0 && x < r.x0 + r.w && y < r.y0 + r.h && r.mask[(y - r.y0) * r.w + x - r.x0] === 1;
function roofImg(r) {
  let c = ROOFC.get(r.id); if (c) { ROOFC.delete(r.id); ROOFC.set(r.id, c); return c; }
  const U = 16, OV = 1, GW = r.w * U + 2 * OV, GH = r.h * U + 2 * OV, N = GW * GH;
  const base = (i, j) => { const cx = Math.floor((i - OV) / U), cy = Math.floor((j - OV) / U); return cx >= 0 && cy >= 0 && cx < r.w && cy < r.h && r.mask[cy * r.w + cx] === 1; };
  const M = new Uint8Array(N); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let v = 0; for (let b = -OV; b <= OV && !v; b++) for (let a = -OV; a <= OV; a++) if (base(i + a, j + b)) { v = 1; break; } M[j * GW + i] = v; }
  // Abstand zur Traufe (Chamfer)
  const Dd = new Float32Array(N); for (let k = 0; k < N; k++) Dd[k] = M[k] ? 1e9 : 0;
  const at = (i, j) => i < 0 || j < 0 || i >= GW || j >= GH ? 0 : Dd[j * GW + i];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (!M[k]) continue; Dd[k] = Math.min(Dd[k], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.41, at(i + 1, j - 1) + 1.41); }
  for (let j = GH - 1; j >= 0; j--) for (let i = GW - 1; i >= 0; i--) { const k = j * GW + i; if (!M[k]) continue; Dd[k] = Math.min(Dd[k], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.41, at(i - 1, j + 1) + 1.41); }
  const flat = r.flat, kp = 0.55 * r.tall, zcap = Math.round(26 * r.tall);
  const Z = (i, j) => { const d = at(i, j); if (!d) return -1; return flat ? (d <= 2 ? 3 : 0) : Math.min(zcap, Math.round(d * kp)); };
  let zmax = 0; for (let k = 0; k < N; k++) if (M[k]) zmax = Math.max(zmax, Z(k % GW, (k / GW) | 0));
  const st = r.st || 0, TOP = zmax + 22, IW = GW * 2, IH = GH * 2 + TOP + st * WALLH + 6;
  c = mk(IW, IH); c.noCel = 1; const g = c.getContext('2d');
  // Fassade der Obergeschosse an jeder Vorderkante
  if (st) {
    const wt = block(r.wt), tex = mk(32, WALLH); tex.getContext('2d').drawImage(bcTile(wt ? wt.tl[1] ?? wt.tl[0] : 4), 0, 0, 16, 16, 0, 0, 32, WALLH);
    const td = tex.getContext('2d').getImageData(0, 0, 32, WALLH).data;
    for (let cy = 0; cy < r.h; cy++) for (let cx = 0; cx < r.w; cx++) {
      if (!r.mask[cy * r.w + cx] || (cy + 1 < r.h && r.mask[(cy + 1) * r.w + cx])) continue;
      const fx = (cx * U + OV) * 2, fy = ((cy + 1) * U + OV) * 2 + TOP - 2;
      for (let s2 = 0; s2 < st; s2++) { const y0 = fy + s2 * WALLH;
        const id = g.createImageData(32, WALLH), d = id.data; for (let q = 0; q < d.length; q += 4) { d[q] = td[q] * 0.8; d[q + 1] = td[q + 1] * 0.8; d[q + 2] = td[q + 2] * 0.8; d[q + 3] = 255; } g.putImageData(id, fx, y0);
        g.fillStyle = 'rgba(20,14,30,.35)'; g.fillRect(fx, y0, 32, 2);
        if (r.flat) { g.fillStyle = '#2b4f66'; g.fillRect(fx, y0 + 5, 32, 7); g.fillStyle = '#7fe8ff'; g.fillRect(fx, y0 + 6, 32, 2); g.fillStyle = '#c8f6ff'; for (let q = 2; q < 32; q += 8) g.fillRect(fx + q, y0 + 6, 2, 2); g.fillStyle = '#dfe8f0'; g.fillRect(fx + 15, y0 + 5, 2, 7); }
        else if ((cx + r.x0 + s2) % 2 === 0) { const wx = fx + 10, wy = y0 + 4; g.fillStyle = '#3a2a1c'; g.fillRect(wx, wy, 12, 10); g.fillStyle = '#5d8fb0'; g.fillRect(wx + 2, wy + 2, 8, 6); g.fillStyle = '#9fd0ea'; g.fillRect(wx + 2, wy + 2, 8, 2); g.fillStyle = '#e8f8ff'; g.fillRect(wx + 2, wy + 2, 2, 2); g.fillStyle = '#3a2a1c'; g.fillRect(wx + 5, wy + 2, 2, 6); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(wx, wy + 10, 12, 1); }
      }
    }
  }
  // Dachfläche
  const rt = block(r.rt), RT = pxData(scaled(rt ? rt.tl[0] : 292)), im = g.getImageData(0, 0, IW, IH), d = im.data;
  const cls = (i, j) => { const gx = at(i + 1, j) - at(i - 1, j), gy = at(i, j + 1) - at(i, j - 1); if (flat || (Math.abs(gx) < 0.5 && Math.abs(gy) < 0.5)) return 0; return Math.abs(gy) >= Math.abs(gx) ? (gy > 0 ? 1 : 2) : (gx > 0 ? 3 : 4); }; // 0 First/flach, 1 hinten, 2 vorn, 3 links (hell), 4 rechts
  const TONE = [1.12, 1.04, 0.9, 1.14, 0.72];
  const set = (x, y, cr, cg, cb) => { if (x < 0 || y < 0 || x >= IW - 1 || y >= IH - 1) return; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const o = ((y + b) * IW + x + a) * 4; d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = 255; } };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    if (!M[j * GW + i]) continue;
    const z = Z(i, j), dd = at(i, j), k = cls(i, j), x = i * 2, y = j * 2 + TOP - z;
    let tu, tv; if (k === 3 || k === 4) { tu = (j + 64) & 15; tv = Math.floor(dd) & 15; } else { tu = (i + 64) & 15; tv = (k === 2 ? -Math.floor(dd) : Math.floor(dd)) & 15; }
    if (flat && dd > 2) { tu = (i + 64) & 15; tv = (j + 64) & 15; }
    const o = ((tv * 2) * 32 + tu * 2) * 4; let cr = RT[o], cg = RT[o + 1], cb = RT[o + 2], t = TONE[k];
    if (flat && dd > 2) t = dd < 3.6 ? 0.6 : 0.8; // Brüstung innen, Dachfläche
    if (dd < 1.6) t *= 0.62; // Traufkante
    else if (!flat && (cls(i + 1, j) !== k || cls(i, j + 1) !== k)) t *= 0.84; // Grat/Kehle
    if (r.snow && !flat && z >= Math.max(3, zmax * 0.35) - (BAY[((j & 3) << 2) | (i & 3)] / 16) * 3) { cr = 232; cg = 240; cb = 250; t = Math.max(0.82, t); }
    cr = Math.min(255, cr * t); cg = Math.min(255, cg * t); cb = Math.min(255, cb * t);
    const zn = j + 1 < GH && M[(j + 1) * GW + i] ? Z(i, j + 1) : null, h = zn == null ? 2 : Math.max(2, 2 + z - zn);
    for (let q = 0; q < h; q += 2) set(x, y + q, cr, cg, cb);
    if (zn == null) { set(x, y + h, cr * 0.5, cg * 0.5, cb * 0.5); d[((y + h + 2) * IW + x) * 4 + 3] = 0; }
  }
  g.putImageData(im, 0, 0);
  // Flachdach (Lichtstadt): Lichtband an der Brüstung, Lüfter und Solarfelder auf der Fläche
  if (flat) {
    g.fillStyle = '#6ff0ff'; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (M[k] && at(i, j) < 1.6 && (j + 1 >= GH || !M[k + GW]) && (i % 6) < 4) g.fillRect(i * 2, j * 2 + TOP - 1, 2, 1); }
    for (let cy = 0; cy < r.h; cy++) for (let cx = 0; cx < r.w; cx++) {
      if (!r.mask[cy * r.w + cx]) continue; const ci = (cx * U + OV + 8), cj = (cy * U + OV + 8); if (at(ci, cj) < 9) continue;
      const hv = hash(r.x0 + cx, r.y0 + cy, 771), x = cx * 32 + 2 * OV + 6, y = cy * 32 + 2 * OV + TOP + 6;
      if (hv < 0.1) { g.fillStyle = '#1d2c44'; g.fillRect(x, y, 20, 14); g.fillStyle = '#2f5d8c'; g.fillRect(x + 2, y + 2, 16, 10); g.fillStyle = '#5aa0d8'; for (let q = 0; q < 16; q += 4) g.fillRect(x + 2 + q, y + 2, 2, 10); g.fillStyle = '#1d2c44'; g.fillRect(x + 2, y + 6, 16, 2); g.fillStyle = '#9fd8ff'; g.fillRect(x + 2, y + 2, 2, 2); g.fillStyle = 'rgba(10,20,40,.35)'; g.fillRect(x, y + 14, 20, 3); }
      else if (hv < 0.2) { g.fillStyle = '#8c9aac'; g.fillRect(x + 4, y + 2, 12, 12); g.fillStyle = '#c6d2de'; g.fillRect(x + 4, y + 2, 12, 2); g.fillStyle = '#4a5566'; g.fillRect(x + 6, y + 4, 8, 8); g.fillStyle = '#6b7889'; g.fillRect(x + 9, y + 4, 2, 8); g.fillRect(x + 6, y + 7, 8, 2); g.fillStyle = 'rgba(10,20,40,.35)'; g.fillRect(x + 4, y + 14, 12, 3); }
      else if (hv < 0.25) { g.fillStyle = '#dfe8f0'; g.fillRect(x + 8, y - 6, 2, 18); g.fillStyle = '#6ff0ff'; g.fillRect(x + 6, y - 8, 6, 3); g.fillStyle = '#ffffff'; g.fillRect(x + 8, y - 8, 2, 1); }
    }
  }
  // Schatten unter der Traufe auf der Fassade
  if (st) { g.fillStyle = 'rgba(16,10,24,.35)'; for (let cy = 0; cy < r.h; cy++) for (let cx = 0; cx < r.w; cx++) { if (!r.mask[cy * r.w + cx] || (cy + 1 < r.h && r.mask[(cy + 1) * r.w + cx])) continue; g.fillRect((cx * U + OV) * 2, ((cy + 1) * U + OV) * 2 + TOP + 2, 32, 3); } }
  // Schornstein auf der hinteren Dachfläche
  if (r.chim && !flat) { let best = null; for (let j = 2; j < GH * 0.5; j++) for (let i = Math.floor(GW * 0.55); i < GW - 4; i++) if (M[j * GW + i] && cls(i, j) === 1 && at(i, j) >= Math.min(8, zcap / kp * 0.5)) { best = [i, j]; break; }
    if (best) { const [i, j] = best, x = i * 2 - 6, y = j * 2 + TOP - Z(i, j); g.fillStyle = '#5b3f36'; g.fillRect(x, y - 18, 12, 20); g.fillStyle = '#8a5a48'; g.fillRect(x + 2, y - 12, 8, 12); g.fillStyle = '#a8705a';
      for (let q = 0; q < 12; q += 4) g.fillRect(x + 2 + (q % 8 ? 2 : 0), y - 12 + q, 4, 2); g.fillStyle = '#2a1e1e'; g.fillRect(x, y - 20, 12, 4); g.fillStyle = '#6e5048'; g.fillRect(x, y - 20, 12, 1); } }
  c.top = TOP; c.ov = OV * 2;
  ROOFC.set(r.id, c); if (ROOFC.size > 90) ROOFC.delete(ROOFC.keys().next().value);
  return c;
}
function drawRoof(g, G, r, ox, oy) {
  const im = roofImg(r), p = G.player, px = Math.floor(p.x), py = Math.floor(p.y), st = r.st || 0;
  const onTop = G.L === 0 || isFloorL(G.L), inside = onTop && inRoof(r, px, py);
  const X = r.x0 * TS - ox - im.ov, Y = r.y0 * TS - oy - im.ov - im.top - WALLH * (1 + st);
  const behind = !inside && p.x > r.x0 - 0.5 && p.x < r.x0 + r.w + 0.5 && p.y < r.y0 + r.h - 0.2 && (p.y * TS - 20 - oy) > Y && (p.y * TS - oy) < Y + im.height;
  const want = inside ? 0 : behind ? 0.42 : 1; let a = R.roofA.get(r.id); a = a == null ? want : a + (want - a) * 0.25; if (Math.abs(a - want) < 0.02) a = want; R.roofA.set(r.id, a);
  if (a <= 0.01) return; g.globalAlpha = a; g.drawImage(im, X, Y); g.globalAlpha = 1;
}
// Haustreppen (handgepixelt, 2 px je Punkt): hinauf = Stufen, die nach hinten in die Decke führen; hinab = Öffnung im Boden mit Geländer
const HSTAIR = new Map();
const HPAL = [{ t: '#c8955a', l: '#e6bb80', r: '#8f6338', s: '#5c3d22', o: '#22170f', p: '#a8743e' }, { t: '#e9f0f7', l: '#ffffff', r: '#aebdcd', s: '#7d90a6', o: '#16202c', p: '#6ff0ff' }, { t: '#bdb7aa', l: '#dcd6ca', r: '#8a857c', s: '#5f5a52', o: '#1d1a18', p: '#9e978a' }];
function drawHouseStair(g, X, Y, b, a) {
  const up = b === OBJ.STAIR_UP, sty = Math.min(2, (a >> 2) & 3), key = (up ? 1 : 0) + sty * 2; let c = HSTAIR.get(key);
  if (!c) {
    const P = HPAL[sty]; c = mk(32, up ? 48 : 32); const q = c.getContext('2d'), px = (x, y, col, w = 1, h = 1) => { q.fillStyle = col; q.fillRect(x * 2, y * 2, w * 2, h * 2); };
    if (up) {
      px(2, 0, P.o, 12, 6); px(2, 0, P.s, 12, 1);
      for (let s2 = 0; s2 < 6; s2++) { const y = 23 - (s2 + 1) * 3 + 1, k = 1 - s2 * 0.07; q.globalAlpha = 1; px(2, y, P.l, 12); px(2, y + 1, P.t, 12); px(2, y + 2, P.r, 12); q.fillStyle = `rgba(0,0,0,${s2 * 0.06})`; q.fillRect(4, y * 2, 24, 6); }
      for (let y = 1; y < 24; y++) { px(1, y, P.s); px(14, y, P.s); } px(0, 2, P.o, 1, 22); px(15, 2, P.o, 1, 22);
      px(0, 16, P.p, 2, 8); px(14, 16, P.p, 2, 8); px(0, 15, P.l, 2, 1); px(14, 15, P.l, 2, 1);
      if (sty === 1) { for (let s2 = 0; s2 < 6; s2++) px(2, 23 - (s2 + 1) * 3 + 1, P.p, 12, 0.5); }
    } else {
      px(1, 1, P.s, 14, 15); px(2, 2, P.o, 12, 13);
      for (let s2 = 0; s2 < 5; s2++) { const y = 13 - s2 * 2.4, k = 1 - s2 * 0.18; q.globalAlpha = k; px(2, y, P.l, 12, 0.5); px(2, y + 0.5, P.t, 12, 1); px(2, y + 1.5, P.r, 12, 0.6); } q.globalAlpha = 1;
      px(0, 0, P.s, 16, 1); px(0, 0, P.s, 1, 15); px(15, 0, P.s, 1, 15); px(0, 0, P.p, 16, 0.5);
      for (const x of [0, 5, 10, 15]) px(x, 0, P.l, 1, 1); for (const y of [5, 10]) { px(0, y, P.l, 1, 1); px(15, y, P.l, 1, 1); }
      px(0, 15, P.r, 1, 1); px(15, 15, P.r, 1, 1);
    }
    HSTAIR.set(key, c);
  }
  g.drawImage(c, X, up ? Y - 16 : Y);
}