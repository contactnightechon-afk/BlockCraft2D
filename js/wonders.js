// Sondergebiete („Wunder der Welt“): selten, groß, eigene Regeln für Boden, Bewuchs und Mittelpunkt.
// Ein möglicher Ort je 560er-Feld, nur wenn das Biom passt, ≥ 320 Felder vom Start und fern von Dörfern.
// Alles rein aus Seed + Position; world.js fragt den Boden ab (wonderGround), landscape.js die Gestaltung je Feld (wonderDress).
import { hash, fbm } from './util.js';
import { OBJ } from './data.js';

export const WG = 560;
export const WONDERS = {
  petrified: { n: 'Versteinerter Hain', bi: ['desert', 'savanna', 'highland'], r: [20, 28], loot: 'ruin' },
  crystal: { n: 'Kristallhang', bi: ['highland', 'snow', 'taiga'], // nie 'mountain': dort ist alles massiver Fels
    r: [17, 24], loot: 'crystal' },
  ruins: { n: 'Überwucherte Stadt', bi: ['jungle', 'ancient', 'forest', 'swamp', 'autumn'], r: [24, 31], loot: 'ruin' },
  moonlake: { n: 'Mondsee', bi: ['meadow', 'flowers', 'forest', 'birch', 'cherry', 'wisteria', 'mystic'], r: [17, 22], loot: 'shrine' },
  crater: { n: 'Sternenkrater', bi: ['meadow', 'savanna', 'desert', 'flowers', 'highland'], r: [15, 20], loot: 'crystal' },
  bones: { n: 'Riesengebein', bi: ['desert', 'savanna', 'snow', 'beach'], r: [16, 21], loot: 'ruin' },
  unpainted: { n: 'Ungemalte Lichtung', bi: ['meadow', 'forest', 'birch', 'autumn', 'flowers'], r: [14, 19], loot: 'shrine' },
  glowdome: { n: 'Leuchtpilz-Dom', bi: ['shroom', 'swamp', 'ancient', 'mystic'], r: [17, 22], loot: 'grove' },
};
export const WONDER_KEYS = Object.keys(WONDERS);
const CACHE = new Map();
export const clearWonders = () => CACHE.clear();

// ctx: { s, surf(x,y), blocked(x,y,m) }
function cellSite(gx, gy, ctx) {
  const k = gx * 65536 + gy; if (CACHE.has(k)) return CACHE.get(k);
  let site = null; const s = ctx.s;
  if (hash(gx, gy, s + 900) < 0.5) {
    const cx = gx * WG + 70 + Math.floor(hash(gx, gy, s + 901) * (WG - 140)), cy = gy * WG + 70 + Math.floor(hash(gx, gy, s + 902) * (WG - 140));
    const o = ctx.surf(cx, cy);
    if (Math.hypot(cx, cy) > 320 && !o.water) {
      const fit = WONDER_KEYS.filter(t => WONDERS[t].bi.includes(o.bi));
      if (fit.length) {
        const type = fit[Math.floor(hash(gx, gy, s + 903) * fit.length)], T = WONDERS[type], r = T.r[0] + hash(gx, gy, s + 904) * (T.r[1] - T.r[0]);
        // genug festes, ebenes Land ringsum, kein Dorf in der Nähe
        let wet = 0, step = 0; for (let a = 0; a < 12; a++) { const q = ctx.surf(Math.round(cx + Math.cos(a * 0.52) * r * 0.8), Math.round(cy + Math.sin(a * 0.52) * r * 0.8)); if (q.water || q.bi === 'ocean') wet++; if (q.h !== o.h) step++; }
        if (wet <= 2 && step <= 5 && !ctx.blocked(cx, cy, Math.ceil(r) + 10))
          site = { type, T, n: T.n, x: cx, y: cy, r, h: o.h, bi: o.bi, ax: hash(gx, gy, s + 905) * Math.PI, ss: Math.floor(hash(gx, gy, s + 906) * 1e6), id: gx + ',' + gy };
      }
    }
  }
  CACHE.set(k, site); return site;
}
// → { site, d } mit d = verrauschter Abstand / Radius (Rand franst aus), sonst null
export function wonderAt(x, y, ctx) {
  const site = cellSite(Math.floor(x / WG), Math.floor(y / WG), ctx); if (!site) return null;
  const dx = x - site.x, dy = y - site.y; if (Math.abs(dx) > site.r * 1.4 || Math.abs(dy) > site.r * 1.4) return null;
  const d = Math.hypot(dx, dy) / site.r + fbm(x / 6, y / 6, site.ss + 1, 2) * 0.14;
  return d < 1.15 ? { site, d } : null;
}

// ---------------------------------------------------------------- Boden
export function wonderGround(w, x, y, ID, f0) {
  const { site, d } = w; if (d >= 1) return null; const ss = site.ss, v = fbm(x / 7, y / 7, ss + 2, 2), lx = x - site.x, ly = y - site.y;
  switch (site.type) {
    case 'petrified': return v > 0.18 ? ID.stone : v > -0.15 ? 7018 : f0;
    case 'crystal': return v > 0.2 ? ID.stone : site.bi === 'snow' ? (ID.psnow || f0) : v > -0.2 ? 7018 : ID.stone;
    case 'ruins': { const u = ((lx % 9) + 9) % 9, w2 = ((ly % 9) + 9) % 9;
      if (Math.abs(lx) <= 4 && Math.abs(ly) <= 4) return fbm(x / 3, y / 3, ss + 3, 2) > 0.22 ? f0 : ID.cobble; // Platz, vom Bewuchs zurückerobert
      if ((u === 0 || w2 === 0) && fbm(x / 2.5, y / 2.5, ss + 4, 2) + 0.35 > d * 0.75) return ID.cobble; // Straßen, nach außen lückig
      return v > 0.28 ? ID.forestFloor : f0; }
    case 'moonlake': return d < 0.48 ? ID.water : d < 0.56 ? ID.mossGrass : f0;
    case 'crater': return d < 0.16 ? ID.basaltF : d < 0.42 ? ID.ash : d < 0.66 ? (v > 0 ? 7018 : ID.ash) : v > 0.25 ? 7018 : f0;
    case 'bones': return Math.abs(ly) < 4 + v * 4 && Math.abs(lx) < 12 + v * 4 ? 412 : v > 0.3 ? 7018 : f0; // Fossil-Sandstein unter dem Gerippe
    case 'unpainted': return d < 0.82 + v * 0.2 ? (v > 0.22 ? 441 : 440) : f0; // Skizzen-Gras/-Erde: hier hat der erste Maler nie ausgemalt
    case 'glowdome': return v > 0.25 ? 6255 : v > -0.2 ? ID.mossGrass : ID.glowMoss || ID.mossGrass;
  }
  return null;
}

// ---------------------------------------------------------------- Gestaltung je Feld → DECO-Schlüssel, Block-/Objekt-Nummer oder null
// pick(x,y,G,k): ist (x,y) das gewählte Feld seiner G-Zelle? → Zufallswert dieser Zelle, sonst -1
const pick = (x, y, G, k) => { const cx = Math.floor(x / G), cy = Math.floor(y / G); return x === cx * G + 1 + Math.floor(hash(cx, cy, k) * (G - 2)) && y === cy * G + 1 + Math.floor(hash(cx, cy, k + 1) * (G - 2)) ? hash(cx, cy, k + 2) : -1; };
const at = (x, y, px, py) => x === Math.round(px) && y === Math.round(py);
// Wahrzeichen je Gebiet: [dx, dy, Objekt]; ihr Bild ist ~4 Felder breit und 3 hoch, darum bleibt dieser Fußabdruck frei
function marks(site) {
  if (site.mk) return site.mk; const r = site.r, cold = site.bi === 'snow' || site.bi === 'taiga';
  const M = {
    petrified: [[0, 0, 'petriTrunk'], [7, 4, 'petriLog'], [-8, -3, 'petriTrunk'], [-3, 8, 'petriLog']],
    crystal: [[0, 0, cold ? 'iceSpire' : 'amethystSpire'], [-7, 5, cold ? 'iceSpire' : 'amethystSpire'], [8, -4, cold ? 'amethystSpire' : 'iceSpire']],
    ruins: [[0, -6, 'ruinArch'], [9, 7, 'stoneHead'], [-8, -8, 'runeObelisk']],
    moonlake: [[Math.round(Math.cos(site.ax) * r * 0.64), Math.round(Math.sin(site.ax) * r * 0.64), 'moonShrine']],
    crater: [[0, 0, 'meteor'], [5, -4, 'starFragment']],
    bones: [[-4, 0, 'giantTail'], [0, 0, 'giantRibs'], [4, 0, 'giantSkull']],
    unpainted: [[0, 0, 'giantBrush']],
    glowdome: [[0, 0, 'glowDome']],
  }[site.type] || [];
  return (site.mk = M.map(([dx, dy, k]) => [site.x + dx, site.y + dy, k]));
}
export function wonderDress(w, x, y, ID, water) {
  const { site, d } = w; if (d >= 1) return null;
  for (const [mx, my, k] of marks(site)) { if (x === mx && y === my) return water ? null : k; if (Math.abs(x - mx) <= 3 && y <= my + 1 && y >= my - 4) return null; }
  const ss = site.ss, lx = x - site.x, ly = y - site.y, r1 = hash(x, y, ss + 10), r2 = hash(x, y, ss + 11), cx = site.x, cy = site.y;
  switch (site.type) {
    case 'petrified': {
      const g = pick(x, y, 6, ss + 20); if (g >= 0 && g < 0.5 && d < 0.85) return g < 0.22 ? 'deadGiant' : 'deadT';
      if (r1 < 0.05) return r2 < 0.5 ? 'boulder' : 'pebbles'; if (r1 < 0.065 && d < 0.6) return 'bones';
      if (at(x, y, cx + 2, cy + 2)) return OBJ.CHEST_W; return null;
    }
    case 'crystal': {
      const g = pick(x, y, 6, ss + 20); if (g >= 0 && g < 0.55) return OBJ.CRYSTAL;
      const t = pick(x, y, 8, ss + 30); if (t >= 0 && t < 0.35) return 'amethystT';
      if (fbm(x / 5, y / 5, ss + 6, 2) > 0.4 && r1 < 0.3) return site.bi === 'snow' ? 'snowRock' : r2 < 0.6 ? 'boulder' : 'mossBoulder'; // Felsgruppen
      if (r1 < 0.07) return r2 < 0.5 ? 'pinkCrystal' : 'caveCrystal';
      if (at(x, y, cx + 1, cy + 2)) return OBJ.CHEST_W; return null;
    }
    case 'ruins': {
      if (at(x, y, cx, cy)) return OBJ.STATUE; if (at(x, y, cx + 2, cy + 1)) return OBJ.CHEST_W;
      if (Math.abs(lx) === 3 && Math.abs(ly) === 3) return 'stoneLantern';
      if (Math.abs(lx) <= 4 && Math.abs(ly) <= 4) return null;
      const ix = Math.floor(lx / 9), iy = Math.floor(ly / 9), u = lx - ix * 9, v = ly - iy * 9, hl = hash(ix, iy, ss + 40);
      if (hl < 0.62) { // Hausruine: Mauerring mit Tür und Lücken, verfällt nach außen
        const w2 = 4 + Math.floor(hash(ix, iy, ss + 41) * 3), h2 = 4 + Math.floor(hash(ix, iy, ss + 42) * 3), u0 = 2, v0 = 2;
        if (u >= u0 && u <= u0 + w2 && v >= v0 && v <= v0 + h2) {
          const edge = u === u0 || u === u0 + w2 || v === v0 || v === v0 + h2, door = v === v0 + h2 && u === u0 + (w2 >> 1);
          if (edge && !door && r1 > 0.18 + d * 0.45) { const m = hash(ix, iy, ss + 43); return m < 0.45 ? ID.mossBricks : m < 0.75 ? ID.mossCobble : ID.bricks; }
          if (!edge && r1 < 0.22) return r2 < 0.5 ? 'fernF' : r2 < 0.8 ? 'glowMossF' : 'logF';
          return null;
        }
      } else if (u === 4 && v === 4) return hl < 0.85 ? (site.bi === 'jungle' ? 'kapok' : r2 < 0.5 ? 'mossGiant' : 'giantOak') : 'hollowLog';
      if (u && v && r1 < 0.06) return r2 < 0.5 ? 'fernF' : 'berryBush';
      return null;
    }
    case 'moonlake': {
      if (water) return r1 < 0.16 && d > 0.2 ? 'lotus' : null;
      const R = site.r * 0.64; // Ring aus Runensteinen und Laternen am Ufer, je Speiche genau ein Stück
      for (let j = 0; j < 12; j++) { const a = site.ax + j * Math.PI / 6; if (j && at(x, y, cx + Math.cos(a) * R, cy + Math.sin(a) * R)) return j & 1 ? 'runeCube' : 'stoneLantern'; }
      for (let j = 0; j < 2; j++) { const a = site.ax + Math.PI / 4 + j * Math.PI; if (at(x, y, cx + Math.cos(a) * site.r * 0.84, cy + Math.sin(a) * site.r * 0.84)) return 'mysticGiant'; }
      { const [mx, my] = marks(site)[0]; if (x === mx && y === my + 2) return OBJ.CHEST_W; } // Truhe vor dem Mondschrein
      if (d > 0.72 && r1 < 0.2) return r2 < 0.5 ? 'lavender' : 'hydrangea';
      return null;
    }
    case 'crater': {
      if (d < 0.42 && r1 < 0.1) return r2 < 0.5 ? 'caveCrystal' : 'pinkCrystal';
      if (d > 0.55 && d < 0.7 && r1 < 0.3) return r2 < 0.6 ? 'boulder' : 'pebbles';
      if (d > 0.7 && r1 < 0.04) return 'deadShrub';
      if (at(x, y, cx - 2, cy + 3)) return OBJ.CHEST_W; return null;
    }
    case 'bones': { // das Riesengerippe selbst sind die Wahrzeichen (Schwanz · Rippen · Schädel); ringsum verstreute Bruchstücke
      if (at(x, y, cx + 4, cy + 7)) return OBJ.CHEST_W;
      if (Math.abs(ly) < 6 && Math.abs(lx) < 11 && r1 < 0.05) return r2 < 0.4 ? 437 : r2 < 0.75 ? 'bones' : 31;
      if (r1 < 0.018) return r2 < 0.5 ? 'bones' : 'deadShrub';
      return null;
    }
    case 'unpainted': {
      if (at(x, y, cx - 4, cy + 2)) return 'easel'; if (at(x, y, cx + 3, cy + 2)) return OBJ.PAINTSTONE; if (at(x, y, cx - 1, cy + 3)) return OBJ.CHEST_W;
      const g = pick(x, y, 4, ss + 20); if (g >= 0 && g < 0.55 && d > 0.25) return 'sketchT';
      if (r1 < 0.035) return 'paintSplash'; return null;
    }
    case 'glowdome': {
      if (at(x, y, cx, cy + 3)) return 'shroomRing'; if (at(x, y, cx + 3, cy + 2)) return OBJ.CHEST_W;
      for (let j = 0; j < 9; j++) { const a = site.ax + j * 0.698; if (at(x, y, cx + Math.cos(a) * site.r * 0.56, cy + Math.sin(a) * site.r * 0.5)) return j % 3 === 0 ? 'giantShroom' : 'giantGlowShroom'; }
      if (r1 < 0.2 + (1 - d) * 0.15) return r2 < 0.55 ? 'glowShroomF' : r2 < 0.8 ? 'glowMossF' : 'redShroom';
      return null;
    }
  }
  return null;
}
