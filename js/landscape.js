// Landschaft in Schichten – „gestaltet statt verstreut“
//  1) Großflächen (Makro): Haine mit Lichtungen, offene Wiesen, Blumenwiesen, Felder aus hohem Gras, Trampelpfade, Erdflecken.
//     Alles aus weichen Rauschfeldern → zusammenhängende Gebiete mit eigener Identität, nie einzelne Zufallskacheln.
//  2) Gruppen (Mitte): Baumhaine (eine Hauptart je Gebiet, Abstand über verzittertes Raster), Waldrand-Büsche, Waldboden,
//     Felsformationen (ein großer Stein + kleinere + Bewuchs am Fuß), Blumenflecken (1–2 Arten, dicht in der Mitte, lockerer Rand), Ufer-Röhricht.
//  3) Kleinteile (Mikro): Halme, winzige Blüten, Steinchen – malt der Bodenbäcker (render.js) direkt in den Boden.
//  4) Szenen: Lagerplatz, Holzfällerplatz, Steinkreis, umgestürzter Riese, Bienenwiese, Acker, Rastplatz, Schreinlichtung, Wüstenknochen, Strandgut, Schneemann.
// Alles deterministisch aus Seed + Weltposition; jede Platzierung ist eine reine Funktion, darum passen Chunk-Ränder ohne Absprache.
import { hash, fbm, vnoise, clamp } from './util.js';
import { wonderDress } from './wonders.js';
import { DECO as D, OBJ } from './data.js';

export const GF_TALL = 1, GF_FLOW = 2;
// Biom-Steckbriefe: dense Waldanteil, trees Hauptarten, alt Beimischung, edge Waldrand, under Waldboden, flowers Blumenflecken-Arten,
// fp Blumenflecken je Zelle, rocks [groß, klein], rp Felsgruppen je Zelle, foot Bewuchs am Felsfuß, tall Anteil hohes Gras, fl Blumenwiesen, trail Pfade
const BIO = {
  meadow: { pr: 1.3, dense: 0.38, trees: ['oak', 'appleoak'], alt: ['birchT'], edge: ['berryBush', 'youngTree', 'flowerBush'], under: ['fernF', 'clover', 'brownShroom'], flowers: ['poppy', 'dandelion', 'daisy', 'cornflower', 'clover'], fp: 0.45, rocks: [['boulder', 'mossBoulder'], ['pebbles']], rp: 0.3, foot: ['fernF', 'clover', 'daisy'], tall: 0.55, fl: 0.45, trail: 1 },
  flowers: { pr: 1.9, dense: 0.34, trees: ['cherryT', 'appleoak'], alt: ['flowerBush'], edge: ['flowerBush', 'roseBush', 'hydrangea'], under: ['clover'], flowers: ['tulipP', 'tulipO', 'poppy', 'lavender', 'sunflower', 'daisy', 'cornflower', 'roseBush', 'hydrangea'], fp: 0.8, rocks: [['mossBoulder'], ['pebbles']], rp: 0.15, foot: ['daisy', 'clover'], tall: 0.3, fl: 0.9, trail: 1 },
  forest: { dense: 0.8, trees: ['oak', 'oak', 'appleoak'], alt: ['birchT'], edge: ['berryBush', 'youngTree', 'fernF'], under: ['fernF', 'brownShroom', 'redShroom', 'clover'], flowers: ['daisy', 'cornflower', 'clover'], fp: 0.25, rocks: [['mossBoulder', 'boulder'], ['pebbles']], rp: 0.35, foot: ['fernF', 'brownShroom'], tall: 0.25, fl: 0.15, trail: 1 },
  birch: { dense: 0.6, trees: ['birchT'], alt: ['oak'], edge: ['youngTree', 'fernF'], under: ['fernF', 'clover', 'daisy'], flowers: ['daisy', 'cornflower', 'dandelion'], fp: 0.4, rocks: [['boulder'], ['pebbles']], rp: 0.25, foot: ['fernF', 'daisy'], tall: 0.35, fl: 0.3, trail: 1 },
  autumn: { dense: 0.7, trees: ['mapleR', 'mapleO', 'mapleY'], alt: ['oak'], edge: ['berryBush', 'youngTree'], under: ['brownShroom', 'redShroom', 'fernF', 'pumpkinF'], flowers: ['sunflower', 'tulipO', 'dandelion'], fp: 0.25, rocks: [['mossBoulder', 'boulder'], ['pebbles']], rp: 0.3, foot: ['brownShroom', 'fernF'], tall: 0.3, fl: 0.15, trail: 1 },
  cherry: { dense: 0.45, trees: ['cherryT'], alt: ['flowerBush'], edge: ['flowerBush', 'roseBush'], under: ['tulipP', 'clover', 'daisy'], flowers: ['tulipP', 'lavender', 'daisy', 'roseBush'], fp: 0.55, rocks: [['mossBoulder'], ['pebbles']], rp: 0.2, foot: ['tulipP', 'clover'], tall: 0.2, fl: 0.6, trail: 1 },
  wisteria: { dense: 0.5, trees: ['wisteriaT'], alt: ['cherryT'], edge: ['hydrangea', 'flowerBush'], under: ['lavender', 'fernF', 'clover'], flowers: ['lavender', 'hydrangea', 'cornflower'], fp: 0.5, rocks: [['mossBoulder'], ['pebbles']], rp: 0.2, foot: ['lavender', 'fernF'], tall: 0.2, fl: 0.5, trail: 1 },
  taiga: { dense: 0.72, trees: ['firT', 'larchT'], alt: ['firT'], edge: ['blueberry', 'youngTree', 'fernF'], under: ['fernF', 'blueberry', 'brownShroom'], flowers: ['cornflower', 'blueberry'], fp: 0.2, rocks: [['boulder', 'mossBoulder'], ['pebbles']], rp: 0.45, foot: ['fernF', 'blueberry'], tall: 0.25, fl: 0.1, trail: 1 },
  snow: { pr: 1.3, dense: 0.45, trees: ['firSnow'], alt: ['deadT'], edge: ['iceGrassF', 'snowdropF'], under: ['iceGrassF', 'snowdropF'], flowers: ['snowdropF', 'iceGrassF', 'owWinterBerry'], fp: 0.45, rocks: [['owSnowBoulder', 'snowRock', 'owIceCrystal'], ['iceSpike', 'pebbles']], rp: 0.4, foot: ['iceGrassF', 'snowdropF'], tall: 0, fl: 0, trail: 0 },
  desert: { pr: 1.2, dense: 0.14, trees: ['cactusT'], alt: ['palmT'], edge: ['deadShrub', 'aloe'], under: ['deadShrub'], flowers: ['deadShrub', 'aloe', 'tumbleweed'], fp: 0.45, rocks: [['boulder', 'sandArch'], ['pebbles', 'skull']], rp: 0.5, foot: ['deadShrub', 'aloe'], tall: 0, fl: 0, trail: 0 },
  savanna: { dense: 0.14, trees: ['acaciaT'], alt: ['baobabT'], edge: ['deadShrub', 'aloe'], under: ['deadShrub', 'tallGrassF'], flowers: ['sunflower', 'deadShrub', 'aloe'], fp: 0.3, rocks: [['boulder'], ['pebbles', 'skull']], rp: 0.3, foot: ['deadShrub', 'aloe'], tall: 0.75, fl: 0.1, trail: 1 },
  jungle: { dense: 0.9, trees: ['jungleT', 'jungleT', 'palmT'], alt: ['bambooT'], edge: ['bambooT', 'fernF', 'aloe'], under: ['fernF', 'redShroom', 'bambooT'], flowers: ['tulipO', 'roseBush'], fp: 0.2, rocks: [['mossBoulder'], ['pebbles']], rp: 0.2, foot: ['fernF'], tall: 0.4, fl: 0.1, trail: 0 },
  swamp: { dense: 0.4, trees: ['willow'], alt: ['deadT'], edge: ['cattail', 'fernF'], under: ['brownShroom', 'glowMossF', 'cattail'], flowers: ['owCattails', 'owSwampCaps', 'glowMossF'], fp: 0.45, rocks: [['mossBoulder', 'owMossRock'], ['pebbles']], rp: 0.2, foot: ['glowMossF', 'fernF'], tall: 0.35, fl: 0, trail: 0 },
  mystic: { dense: 0.55, trees: ['mysticT', 'mysticT', 'shroomTB'], alt: ['amethystT', 'lanternT', 'shroomTR'], edge: ['glowShroomF', 'fernF'], under: ['glowShroomF', 'glowMossF', 'fernF'], flowers: ['owMoonflower', 'owGlowGrass', 'owGlowCaps', 'owSilverMoss', 'lavender'], fp: 0.65, rocks: [['owRuneStone', 'owVioletCrystal', 'pinkCrystal'], ['caveCrystal', 'owGlowCaps']], rp: 0.3, foot: ['glowMossF', 'glowShroomF'], tall: 0.2, fl: 0.2, trail: 0 },
  basalt: { dense: 0.08, trees: ['charredT'], alt: ['deadT'], edge: ['deadShrub'], under: ['deadShrub'], flowers: ['deadShrub', 'owThornBush'], fp: 0.22, rocks: [['owBasaltCols', 'owMagmaRock', 'basaltPillar'], ['owObsidSpikes', 'obsidianShard']], rp: 0.7, foot: ['owThornBush', 'deadShrub'], tall: 0, fl: 0, trail: 0 },
  beach: { dense: 0.05, trees: ['palmT'], alt: ['palmT'], edge: ['shellsF'], under: ['shellsF'], flowers: ['shellsF', 'coralF'], fp: 0.25, rocks: [['boulder'], ['shellsF']], rp: 0.15, foot: ['shellsF'], tall: 0, fl: 0, trail: 0 },
  mountain: { dense: 0.14, trees: ['firT'], alt: ['firSnow'], edge: ['fernF'], under: ['fernF'], flowers: ['iceGrassF', 'cornflower'], fp: 0.25, rocks: [['boulder', 'owMossRock', 'owEdelweiss', 'snowRock'], ['pebbles']], rp: 0.6, foot: ['fernF'], tall: 0, fl: 0, trail: 0 },
  ancient: { dense: 0.95, trees: ['giantOak', 'mossGiant'], alt: ['oak'], edge: ['youngTree', 'fernF'], under: ['fernF', 'brownShroom', 'glowMossF'], flowers: ['fernF', 'brownShroom'], fp: 0.15, rocks: [['mossBoulder'], ['pebbles']], rp: 0.4, foot: ['fernF', 'glowMossF'], tall: 0.1, fl: 0, trail: 0 },
  highland: { dense: 0.2, trees: ['firT', 'larchT'], alt: ['deadT'], edge: ['blueberry', 'lavender'], under: ['fernF', 'lavender'], flowers: ['lavender', 'cornflower', 'daisy'], fp: 0.5, rocks: [['boulder', 'mossBoulder'], ['pebbles']], rp: 0.75, foot: ['fernF', 'lavender'], tall: 0.35, fl: 0.25, trail: 1 },
  shroom: { dense: 0.8, trees: ['shroomTB', 'shroomTR'], alt: ['giantShroom'], edge: ['glowShroomF', 'redShroom'], under: ['glowShroomF', 'brownShroom'], flowers: ['glowShroomF', 'redShroom', 'brownShroom'], fp: 0.45, rocks: [['mossBoulder'], ['pebbles']], rp: 0.25, foot: ['glowShroomF', 'glowMossF'], tall: 0, fl: 0, trail: 0 },
  ocean: { dense: 0, trees: [], alt: [], edge: ['shellsF'], under: ['shellsF'], flowers: ['shellsF'], fp: 0, rocks: [['boulder'], ['pebbles']], rp: 0, foot: ['shellsF'], tall: 0, fl: 0, trail: 0 },
};
export const bioInfo = bi => BIO[bi];
const id = k => D[k] || 0;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- Makro-Felder (rein aus Position)
export function macro(x, y, s, bi) {
  const B = BIO[bi]; if (!B) return { tree: 0, tall: 0, flow: 0, trail: 0, dirt: 0 };
  const grove = fbm(x / 23, y / 23, s + 301, 3) + vnoise(x / 7, y / 7, s + 309) * 0.12;
  const tree = sm(0.72, 0.98, grove + B.dense * 1.25); // Haine, Lichtungen dazwischen
  const tg = fbm(x / 10, y / 10, s + 302, 2) + B.tall * 0.55 - 0.5;
  const fw = fbm(x / 16, y / 16, s + 303, 2) + B.fl * 0.5 - 0.5;
  const tr = B.trail ? Math.abs(fbm(x / 64, y / 64, s + 306, 3)) : 1;
  const dt = fbm(x / 8, y / 8, s + 307, 2);
  return { tree, tall: tg > 0 && tree < 0.35 ? 1 : 0, flow: fw > 0.04 && tree < 0.3 ? 1 : 0, trail: tr < 0.0055 ? 1 : 0, dirt: dt > 0.5 && tree < 0.5 ? 1 : 0, grove };
}

// ---------------------------------------------------------------- Szenen (Umwelt-Erzählung)
const SC = 40; // Zellgröße
const SCENES = {
  camp: ['meadow', 'forest', 'birch', 'taiga', 'autumn', 'savanna'], woodcut: ['forest', 'birch', 'taiga', 'autumn'], circle: ['meadow', 'flowers', 'mystic', 'birch', 'taiga'],
  fallen: ['forest', 'autumn', 'jungle', 'swamp', 'taiga'], bees: ['flowers', 'meadow', 'cherry'], farm: ['meadow', 'flowers', 'savanna'], rest: ['meadow', 'cherry', 'wisteria', 'flowers'],
  shrine: ['mystic', 'cherry', 'wisteria'], bones: ['desert', 'savanna'], wreck: ['beach'], snowy: ['snow'], ember: ['basalt'], paint: ['flowers', 'meadow', 'mystic'],
  // 19.12.2026: neue Szenen mit den Bögen ow_mystik / ow_kalt / ow_land
  moonaltar: ['mystic', 'mystic'], fairy: ['mystic', 'shroom', 'ancient'], owlwatch: ['mystic', 'ancient', 'forest'], igloo: ['snow', 'snow'], cairn: ['mountain', 'highland', 'taiga'],
  fumarole: ['basalt', 'basalt'], harvest: ['autumn', 'meadow'], frogdock: ['swamp', 'swamp'], apiary: ['flowers', 'meadow', 'wisteria'], well: ['meadow', 'birch', 'cherry'], lightshrine: ['ancient', 'mystic', 'desert', 'highland', 'cherry'],
};
// Bauplan einer Szene: Liste [dx, dy, Objekt | 'dirt' | 'clear']; r = freizuhaltender Radius
function scenePlan(type, rng) {
  const P = [], put = (dx, dy, k) => P.push([dx, dy, k]), ring = (r, n, ks, off = 0) => { for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; put(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r * 0.85), ks[i % ks.length]); } };
  const disc = (r, k) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + rng() * 1.5) put(x, y, k); };
  switch (type) {
    case 'camp': disc(2, 'dirt'); put(0, 0, OBJ.CAMPFIRE); put(-2, 0, 'logF'); put(2, -1, 'logF'); put(0, 2, 'stump'); put(-3, -2, OBJ.TENT); put(3, 2, 'firewood'); if (rng() < 0.6) put(-1, -3, OBJ.CHEST_W); put(2, -3, 'bench'); return { r: 4, P, chest: 'camp' };
    case 'woodcut': disc(2, 'dirt'); put(0, 0, 'stumpAxe'); put(-2, -1, 'stump'); put(2, 1, 'stump'); put(-1, 2, 'stump'); put(2, -2, 'firewood'); put(-3, 1, 'logF'); put(3, 0, 'cart'); return { r: 4, P };
    case 'circle': { const n = 6 + ((rng() * 3) | 0); ring(3, n, ['mossBoulder', 'boulder', 'mossBoulder'], rng()); put(0, 0, rng() < 0.5 ? 'shroomRing' : 'stoneLantern'); for (let i = 0; i < 5; i++) put(((rng() * 3) | 0) - 1, ((rng() * 3) | 0) - 1, 'daisy'); return { r: 4, P }; }
    case 'fallen': put(0, 0, 'hollowLog'); put(1, 0, 'logF'); put(-2, -1, 'stump'); put(0, 1, 'brownShroom'); put(2, 1, 'redShroom'); put(-1, 1, 'fernF'); put(1, -1, 'fernF'); put(-2, 1, 'brownShroom'); return { r: 3, P };
    case 'bees': put(0, 0, 'beehive'); put(2, 1, 'beehive'); put(-2, 2, 'bench'); for (let i = 0; i < 14; i++) { const a = rng() * 6.28, r = 1.2 + rng() * 2.6; put(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), ['lavender', 'sunflower', 'daisy'][i % 3]); } return { r: 4, P };
    case 'farm': { const w = 5 + ((rng() * 2) | 0), h = 4, crop = ['wheatF', 'carrotF', 'cabbage', 'pumpkinF'][(rng() * 4) | 0], crop2 = rng() < 0.5 ? crop : 'wheatF';
      for (let x = -w; x <= w; x++) { put(x, -h, OBJ.FENCE); put(x, h, OBJ.FENCE); } for (let y = -h + 1; y < h; y++) { put(-w, y, OBJ.FENCE); if (y !== 0) put(w, y, OBJ.FENCE); }
      for (let y = -h + 1; y < h; y++) for (let x = -w + 1; x < w; x++) { put(x, y, 'dirt'); if (y % 2 === 0 && x !== 0) put(x, y, y < 0 ? crop : crop2); } put(0, 0, 'scarecrow'); put(w + 1, 1, 'hay'); put(w + 1, 2, 'trough'); return { r: w + 2, P }; }
    case 'rest': put(0, 0, 'bench'); put(-1, -1, 'stoneLantern'); put(2, 0, 'flowerBush'); put(-2, 1, 'roseBush'); put(1, 2, 'steps'); put(0, 3, 'steps'); put(1, -2, 'daisy'); return { r: 3, P };
    case 'shrine': put(0, 0, 'runeCube'); put(-2, 1, 'stoneLantern'); put(2, 1, 'stoneLantern'); for (let y = 2; y <= 4; y++) put(0, y, 'steps'); ring(2, 6, ['glowShroomF', 'lavender', 'tulipP'], rng()); return { r: 4, P };
    case 'bones': put(0, 0, 'skull'); put(1, 1, 'bones'); put(-1, 1, 'bones'); put(2, -1, 'deadShrub'); put(-2, -1, 'deadShrub'); put(0, -2, 'cactusT'); if (rng() < 0.4) put(1, -1, OBJ.CHEST_W); return { r: 3, P, chest: 'camp' };
    case 'wreck': put(0, 0, 'rowboat'); put(2, 1, 'anchor'); put(-2, 1, 'shellsF'); put(1, 2, 'shellsF'); put(-1, -1, OBJ.BARREL); put(3, -1, OBJ.CRATE); return { r: 3, P };
    case 'snowy': put(0, 0, 'snowman'); put(2, -1, 'iceSpike'); put(-2, 1, 'snowRock'); put(1, 2, 'snowdropF'); put(-1, -2, 'firSnow'); return { r: 3, P };
    case 'ember': put(0, 0, 'lavaVent'); put(-2, 0, 'basaltPillar'); put(2, 1, 'basaltPillar'); put(1, -2, 'obsidianShard'); put(-1, 2, 'obsidianShard'); return { r: 3, P };
    case 'moonaltar': put(0, 0, 'owOrbAltar'); put(-2, -1, 'owSpiritLamp'); put(2, -1, 'owSpiritLamp'); for (let y = 1; y <= 3; y++) put(0, y, 'steps'); ring(3, 6, ['owRuneStone', 'owMoonflower', 'owMoonflower'], rng()); put(-1, 2, 'owGlowGrass'); put(1, 2, 'owGlowGrass'); return { r: 4, P };
    case 'fairy': put(0, 0, 'owFairyRing'); put(-1, -2, 'owWisp'); put(2, -1, 'owWisp'); put(-2, 1, 'owGlowCaps'); put(2, 2, 'owGlowCaps'); put(1, -2, 'owMoonflower'); put(-2, -1, 'owGlowFern'); return { r: 3, P };
    case 'owlwatch': put(0, 0, 'owMossArch'); put(2, 1, 'owOwlTotem'); put(-2, 1, 'owShroomLog'); put(-1, 2, 'owGlowFern'); put(1, 2, 'owGlowFern'); put(3, -1, 'owEyeStump'); return { r: 4, P };
    case 'igloo': disc(2, 'clear'); put(0, -1, 'owIgloo'); put(2, 1, OBJ.CAMPFIRE); put(-2, 1, 'owSled'); put(3, -1, 'owSnowman'); put(-3, -1, 'owSignpost'); put(0, 2, 'logF'); if (rng() < 0.6) put(-1, 2, OBJ.CHEST_W); return { r: 4, P, chest: 'camp' };
    case 'cairn': put(0, 0, 'owCairn'); put(2, 0, 'owSignpost'); put(-2, 1, 'owEdelweiss'); put(1, 2, 'owCairn'); put(-1, -1, 'pebbles'); return { r: 3, P };
    case 'fumarole': put(0, 0, 'owFumarole'); ring(2, 5, ['owSulfur', 'owSulfur', 'owMagmaRock'], rng()); put(-3, -1, 'owBasaltCols'); put(3, 1, 'owObsidSpikes'); return { r: 4, P };
    case 'harvest': { disc(3, 'dirt'); for (let x = -2; x <= 2; x++) { put(x, -1, 'owPumpkins'); put(x, 1, 'owPumpkins'); } put(0, 0, 'owPumpkinScare'); put(-4, -1, 'owHayRoll'); put(-4, 1, 'owHayRoll'); put(4, 0, 'owAppleCart'); put(3, -3, 'owLeafPile'); put(-3, 3, 'owLeafPile'); return { r: 5, P }; }
    case 'frogdock': put(0, 0, 'owFrogLog'); put(-2, 0, 'owJetty'); put(2, -1, 'owSwampCaps'); put(1, 1, 'owCattails'); put(-1, 2, 'owCattails'); put(-2, -2, 'owDock'); return { r: 3, P };
    case 'apiary': put(-2, 0, 'owBeeBox'); put(0, -1, 'owBeeBox'); put(2, 0, 'owBeeBox'); put(0, 2, 'bench'); put(3, -2, 'owBirdhouse'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + rng() * 0.3; put(Math.round(Math.cos(a) * 3.4), Math.round(Math.sin(a) * 2.6), 'owLavBush'); } return { r: 4, P };
    case 'well': disc(1, 'dirt'); put(0, 0, 'owBucketWell'); put(2, -1, 'owBirdhouse'); put(-2, 1, 'bench'); ring(3, 8, ['daisy', 'tulipP', 'daisy', 'cornflower'], rng()); return { r: 4, P };
    // Sonnenschrein: Kristall (-4,0) strahlt nach Osten, Spiegel (0,0) und (0,-3) müssen beide „/“ stehen, dann trifft das Licht die Schale (3,-3).
    // Ein dritter Spiegel (0,3) lenkt falsch ab. Startstellungen sind nie gelöst.
    case 'lightshrine': disc(5, 'clear'); put(-4, 0, 'pzSunOff'); put(0, 0, 'pzMirror1'); put(0, -3, 'pzMirror3'); put(0, 3, 'pzMirror0'); put(3, -3, 'pzRecvOff'); put(-4, -3, 'pzTablet');
      put(-4, 3, 'pzBrazierLit'); put(4, 2, 'pzBrazierLit'); for (const [dx, dy] of [[-2, 0], [0, -1], [1, -3], [0, 1], [-1, 3]]) put(dx, dy, 'pzPlate'); return { r: 5, P };
    case 'paint': put(0, 0, 'easel'); put(1, 1, 'paintSplash'); put(-2, 1, 'paintSplash'); put(2, -1, 'paintSplash'); put(-1, -1, 'pinkCrystal'); ring(3, 7, ['tulipP', 'sunflower', 'cornflower', 'poppy'], rng()); return { r: 4, P };
  }
  return null;
}
const SCACHE = new Map();
export function sceneAt(gx, gy, s, ctx) {
  const k = gx + ',' + gy; if (SCACHE.has(k)) return SCACHE.get(k);
  let out = null;
  if (hash(gx, gy, s + 400) < 0.34) {
    const cx = gx * SC + 8 + ((hash(gx, gy, s + 401) * (SC - 16)) | 0), cy = gy * SC + 8 + ((hash(gx, gy, s + 402) * (SC - 16)) | 0), o = ctx.surf(cx, cy);
    const types = Object.keys(SCENES).filter(t => SCENES[t].includes(o.bi));
    if (types.length && !o.water && !ctx.blocked(cx, cy, 7)) {
      const type = types[(hash(gx, gy, s + 403) * types.length) | 0];
      let seed = (hash(gx, gy, s + 404) * 4294967296) >>> 0; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const plan = scenePlan(type, rng);
      // nur auf ebenem, trockenem Grund ohne Klippe
      let ok = !!plan; if (ok) for (const [dx, dy] of plan.P) { const q = ctx.surf(cx + dx, cy + dy); if (q.water || q.h !== o.h || ctx.surf(cx + dx, cy + dy - 1).h > o.h) { ok = false; break; } }
      if (ok) out = { type, x: cx, y: cy, ...plan };
    }
  }
  SCACHE.set(k, out); return out;
}
export const clearScenes = () => SCACHE.clear();
function scenesNear(x, y, s, ctx) { const gx = Math.floor(x / SC), gy = Math.floor(y / SC), out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const sc = sceneAt(gx + dx, gy + dy, s, ctx); if (sc) out.push(sc); } return out; }

// ---------------------------------------------------------------- Höhlen: Wandfuß, Gruppen, freie Mitten, Lager
// foot = am Fuß der Wände (dicht), cl = Gruppen in organischen Zonen (erste Einträge häufiger), sp = Streu in freien Flächen
const CAVE = {
  'Felshöhle': { foot: ['pebbles', 'brownShroom', 'pebbles'], cl: ['boulder', 'pebbles', 'bones', 'skull'], sp: ['pebbles'], camp: 1 },
  'Moosgrotte': { foot: ['glowMossF', 'fernF', 'glowShroomF'], cl: ['mossBoulder', 'glowMossF', 'fernF', 'glowShroomF'], sp: ['glowMossF'], pond: 1 },
  'Kristallgrotte': { foot: ['caveCrystal', 'caveCrystal', 'pebbles'], cl: ['pinkCrystal', 'caveCrystal', 'amethystT', 'obsidianShard'], sp: ['caveCrystal'] },
  'Frostkluft': { foot: ['iceGrassF', 'iceSpike', 'snowdropF'], cl: ['iceSpike', 'iceBlock', 'snowRock', 'iceGrassF'], sp: ['iceGrassF'] },
  'Pilzkammern': { foot: ['brownShroom', 'redShroom', 'glowShroomF'], cl: ['shroomTR', 'shroomTB', 'redShroom', 'glowShroomF', 'brownShroom'], sp: ['glowShroomF'], ring: 1 },
};
// ctx: { s, open(x,y), cave(x,y) → CAVEB-Eintrag, ID, CS, lootIdx }
export function decorateCave(c, ctx) {
  const { s, open, ID, CS } = ctx, x0 = c.cx * CS, y0 = c.cy * CS;
  const inC = (x, y) => x >= x0 && y >= y0 && x < x0 + CS && y < y0 + CS, idx = (x, y) => (y - y0) * CS + (x - x0);
  const free = (x, y) => { if (!inC(x, y)) return false; const i = idx(x, y); return !c.b[i] && c.f[i] && c.f[i] !== ID.water && c.f[i] !== ID.lava; };
  const put = (x, y, k) => { if (!free(x, y)) return false; const o = typeof k === 'number' ? k : id(k); if (!o) return false; c.b[idx(x, y)] = o; c.a[idx(x, y)] = 0; return true; };
  // Lager der Bergleute (selten, nur auf freiem Grund)
  const LC = 46, camps = [];
  for (let gy = Math.floor((y0 - 6) / LC); gy <= Math.floor((y0 + CS + 6) / LC); gy++) for (let gx = Math.floor((x0 - 6) / LC); gx <= Math.floor((x0 + CS + 6) / LC); gx++) {
    if (hash(gx, gy, s + 600) > 0.4) continue;
    const cx = gx * LC + 8 + ((hash(gx, gy, s + 601) * (LC - 16)) | 0), cy = gy * LC + 8 + ((hash(gx, gy, s + 602) * (LC - 16)) | 0);
    const cb = CAVE[ctx.cave(cx, cy).n]; if (!cb) continue;
    let ok = true; for (let dy = -3; dy <= 3 && ok; dy++) for (let dx = -3; dx <= 3; dx++) if (!open(cx + dx, cy + dy)) { ok = false; break; }
    if (ok) camps.push([cx, cy, cb]);
  }
  for (const [cx, cy, cb] of camps) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 5 && inC(cx + dx, cy + dy)) { const i = idx(cx + dx, cy + dy); if (!c.b[i] && c.f[i] !== ID.water && c.f[i] !== ID.lava) c.f[i] = ID.dirt; }
    if (cb.camp) { put(cx, cy, OBJ.CAMPFIRE); put(cx - 2, cy, 'logF'); put(cx + 2, cy - 1, 'cart'); put(cx + 1, cy + 2, 'stoneLantern'); put(cx - 2, cy - 2, 'firewood'); if (put(cx - 1, cy - 2, OBJ.CHEST_W)) c.a[idx(cx - 1, cy - 2)] = ctx.lootIdx('camp'); }
    else if (cb.ring) { for (let a = 0; a < 7; a++) put(Math.round(cx + Math.cos(a * 0.9) * 2.4), Math.round(cy + Math.sin(a * 0.9) * 2), a & 1 ? 'redShroom' : 'glowShroomF'); put(cx, cy, 'shroomTB'); }
    else { put(cx, cy, cb.cl[0]); for (let a = 0; a < 5; a++) put(Math.round(cx + Math.cos(a * 1.26) * 2), Math.round(cy + Math.sin(a * 1.26) * 1.7), cb.foot[a % cb.foot.length]); }
  }
  const inCamp = (x, y) => camps.some(([cx, cy]) => (x - cx) ** 2 + (y - cy) ** 2 <= 12);
  for (let y = y0; y < y0 + CS; y++) for (let x = x0; x < x0 + CS; x++) {
    const i = idx(x, y);
    if (c.f[i] === ID.water && !c.b[i]) { if (hash(x, y, s + 610) < 0.08 && open(x + 1, y) + open(x - 1, y) + open(x, y - 1) + open(x, y + 1) >= 3) put(x, y, 'lotus'); continue; }
    if (!free(x, y) || inCamp(x, y)) continue;
    const cb = CAVE[ctx.cave(x, y).n]; if (!cb) continue;
    let walls = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !open(x + dx, y + dy)) walls++;
    let far = true; if (!walls) for (let dy = -2; dy <= 2 && far; dy++) for (let dx = -2; dx <= 2; dx++) if (!open(x + dx, y + dy)) { far = false; break; }
    const zone = fbm(x / 6, y / 6, s + 611, 2), r1 = hash(x, y, s + 612), r2 = hash(x, y, s + 613);
    const pond = cb.pond && (ctx.isWater(x + 1, y) || ctx.isWater(x - 1, y) || ctx.isWater(x, y + 1) || ctx.isWater(x, y - 1));
    if (pond && r1 < 0.5) { put(x, y, r2 < 0.6 ? 'cattail' : 'glowMossF'); continue; }
    if (walls && zone > -0.05 && r1 < 0.3 + walls * 0.04) { put(x, y, cb.foot[(r2 * cb.foot.length) | 0]); continue; }
    // Tropfsteine in Gruppen an Wandnischen (Frostkluft: Eiszapfen), dazwischen Geröll
    if (walls && ID.stalag && fbm(x / 5, y / 5, s + 614, 2) > 0.22 && r1 < 0.45) { c.b[i] = cb === CAVE['Frostkluft'] && ID.stalagD ? ID.stalagD : r2 < 0.8 ? ID.stalag : id('pebbles') || ID.stalag; continue; }
    if (!walls && far && ID.stalag && fbm(x / 9, y / 9, s + 615, 2) > 0.38 && r1 < 0.12) { c.b[i] = ID.stalag; continue; }
    if (zone > 0.32 && r1 < 0.16) { const k = cb.cl[Math.min(cb.cl.length - 1, (r2 * r2 * cb.cl.length) | 0)]; put(x, y, k); continue; }
    if (far && r1 < 0.006) put(x, y, cb.sp[0]);
  }
}

// ---------------------------------------------------------------- Dimensionen: Haine, Ufergruppen, Wasserpflanzen
const DIMDECO = {
  100: { trees: ['amethystT', 'lanternT'], shore: ['caveCrystal', 'obsidianShard'], cl: ['pinkCrystal', 'runeCube', 'caveCrystal'], wet: [] },
  101: { trees: ['palmT', 'coralT'], shore: ['shellsF', 'coralF', 'cattail'], cl: ['coralF', 'sandArch', 'anchor', 'rowboat', 'shellsF'], wet: ['lotus', 'coralF'] },
  102: { trees: ['charredT'], shore: ['obsidianShard', 'lavaVent'], cl: ['basaltPillar', 'lavaVent', 'obsidianShard'], wet: [] },
  // Skizzenreich: vorgezeichnete Landschaft (wird im Spiel ausgemalt), Farbkleckse an den Papierrändern als Farbquelle
  103: { trees: ['sketchT', 'sketchT', 'oak', 'cherryT'], shore: ['paintSplash', 'paintSplash', 'pebbles'], cl: ['boulder', 'flowerBush', 'berryBush', 'stump', 'daisy'], wet: [] },
};
export function decorateDim(c, ctx) {
  const Dd = DIMDECO[c.L]; if (!Dd) return;
  const { s, land, ID, CS } = ctx, x0 = c.cx * CS, y0 = c.cy * CS;
  for (let y = y0; y < y0 + CS; y++) for (let x = x0; x < x0 + CS; x++) {
    const i = (y - y0) * CS + (x - x0); if (c.b[i]) continue;
    const r1 = hash(x, y, s + 700), r2 = hash(x, y, s + 701), here = land(x, y);
    const nb = land(x + 1, y) + land(x - 1, y) + land(x, y + 1) + land(x, y - 1);
    if (!here) { if (c.f[i] && Dd.wet.length && nb && r1 < 0.22) c.b[i] = id(Dd.wet[(r2 * Dd.wet.length) | 0]); continue; }
    if (Math.hypot(x - ctx.ax, y - ctx.ay) < 4 || ctx.skip?.(x, y)) continue;
    if (nb < 4) { if (r1 < 0.12 && fbm(x / 7, y / 7, s + 704, 2) > 0) c.b[i] = id(Dd.shore[(r2 * Dd.shore.length) | 0]); continue; }
    const grove = fbm(x / 12, y / 12, s + 702, 2);
    if (grove > 0.05 && ((x % 3) + 3) % 3 === ((hash(Math.floor(x / 3), y, s + 703) * 3) | 0) && ((y % 3) + 3) % 3 === 0 && r1 < 0.7) { c.b[i] = id(Dd.trees[(r2 * Dd.trees.length) | 0]); continue; }
    if (grove < -0.3 && r1 < 0.09) c.b[i] = id(Dd.cl[Math.min(Dd.cl.length - 1, (r2 * r2 * Dd.cl.length) | 0)]);
  }
}

// ---------------------------------------------------------------- Bewuchs eines Chunks (Weltgenerator 2.0: Ökosystem statt Streuung)
// Je Chunk, alles rein aus Weltposition (Chunk-Ränder passen ohne Absprache):
//  1) Umweltfelder mit Rand: Biom, Boden, Wasser, Hang, Ufernähe und das Kronenpotenzial P – stetig aus der Dichte der Biome ringsum
//     gemittelt (Waldränder laufen über ~15 Felder aus), dazu Bestandsrauschen (dichte Kerne, lichte Stellen) und echte Lichtungen.
//  2) Kronenschicht per Poisson-Scheiben: ein Kandidat je 2×2-Zelle mit Rang; er gilt nur, wenn kein ranghöherer gültiger Kandidat
//     näher als r(P) steht → im dichten Wald überlappen sich die Kronen, am Rand lichte Haine, auf Wiesen Einzelbäume und Gruppen.
//     Baumart nach Ökologie: Gemeinschaft des Bioms (am Rand mit dem Nachbarn gemischt), Bestandsfeld je Art (Gruppen derselben Art),
//     Vorlieben für Licht (Waldrand), Nässe (Ufer) und Alter (Riesen nur im Kern alter Bestände mit Platz ringsum).
//  3) Schatten S aus den gesetzten Kronen → Waldboden (Bodenkachel, Laub- und Moosmarken für den Bodenbäcker).
//  4) Unterholz & Bodenschicht nach Regeln, jeweils in Flecken: Farne und Pilze im feuchten Schatten (Pilze am Stammfuß), Sträucher im
//     Halbschatten am Waldrand, Blumen im Licht (eine Art je Fleck), Totholz in alten dichten Beständen, Röhricht am Ufer,
//     Felsgruppen an Hängen und im Hochland. Nichts wird einzeln „irgendwo“ hingewürfelt.
export const GF_LITTER = 4, GF_MOSS = 8;
// Baumgemeinschaften: [Art, Gewicht, Vorlieben] · d Dichte (0..1) · r kleinster Kronenabstand · shade/edge/open/floor Schichten
const COM = {
  forest: { d: 0.86, r: 1.55, can: [['oak', 5], ['appleoak', 1, { edge: 1 }], ['birchT', 1.4, { edge: 1 }], ['mapleY', 0.5], ['giantOak', 1.2, { old: 1 }], ['willow', 0.4, { wet: 3 }]] },
  ancient: { d: 0.97, r: 1.9, can: [['giantOak', 3, { old: 1 }], ['mossGiant', 3, { old: 1 }], ['redwood', 1, { old: 1 }], ['oak', 2.5], ['deadGiant', 0.5, { old: 1 }], ['giantWillow', 0.6, { wet: 4, old: 1 }]] },
  birch: { d: 0.62, r: 1.7, can: [['birchT', 6], ['oak', 1], ['appleoak', 0.4, { edge: 1 }], ['giantBirch', 1, { old: 1 }]] },
  autumn: { d: 0.78, r: 1.6, can: [['mapleR', 3], ['mapleO', 3], ['mapleY', 3], ['owGoldMaple', 1.6], ['oak', 1], ['birchT', 0.6, { edge: 1 }], ['giantMaple', 1.2, { old: 1 }]] },
  taiga: { d: 0.82, r: 1.55, can: [['firT', 5], ['larchT', 3], ['birchT', 0.5, { edge: 1 }], ['redwood', 0.8, { old: 1 }]] },
  snow: { d: 0.46, r: 1.8, can: [['firSnow', 4], ['owSnowFir', 4], ['giantFir', 0.8, { old: 1 }], ['owFrostTree', 0.9, { edge: 1 }], ['deadT', 0.2, { edge: 1 }]] },
  jungle: { d: 1, r: 1.45, can: [['jungleT', 4], ['kapok', 1.5, { old: 1 }], ['palmT', 1, { edge: 1, wet: 1 }], ['bambooT', 1.6, { edge: 1 }]] },
  swamp: { d: 0.58, r: 1.7, can: [['willow', 3, { wet: 1 }], ['owMangrove', 2.6, { wet: 3 }], ['giantWillow', 0.9, { old: 1, wet: 1 }], ['deadT', 1.3], ['deadGiant', 0.3, { old: 1 }]] },
  mystic: { d: 0.62, r: 1.7, can: [['mysticT', 3], ['owStarTree', 3], ['owGhostWillow', 1.2, { wet: 2 }], ['lanternT', 1, { edge: 1 }], ['amethystT', 0.8], ['owBlueShroomT', 0.7], ['mysticGiant', 1.4, { old: 1 }]] },
  shroom: { d: 0.78, r: 1.7, can: [['giantShroom', 2.2, { old: 1 }], ['giantGlowShroom', 1.6, { old: 1 }], ['shroomTB', 3], ['shroomTR', 3], ['owBlueShroomT', 2], ['mysticT', 0.4]] },
  cherry: { d: 0.5, r: 1.8, can: [['cherryT', 6], ['appleoak', 0.5, { edge: 1 }], ['giantCherry', 1.2, { old: 1 }]] },
  wisteria: { d: 0.56, r: 1.8, can: [['wisteriaT', 5], ['owGhostWillow', 0.8, { wet: 2 }], ['cherryT', 1, { edge: 1 }]] },
  meadow: { d: 0.13, r: 2.2, can: [['oak', 3], ['appleoak', 2], ['birchT', 1]] },
  flowers: { d: 0.09, r: 2.4, can: [['cherryT', 2], ['appleoak', 2]] },
  savanna: { d: 0.15, r: 4, can: [['acaciaT', 5], ['baobabT', 0.8], ['giantAcacia', 0.9], ['giantBaobab', 0.35]] },
  desert: { d: 0.07, r: 3, can: [['cactusT', 5], ['palmT', 0.01, { wet: 400 }]] },
  highland: { d: 0.2, r: 2.2, can: [['firT', 3], ['larchT', 1.2], ['deadT', 0.5, { edge: 1 }]] },
  mountain: { d: 0.12, r: 2.4, can: [['firT', 3], ['firSnow', 1]] },
  beach: { d: 0.05, r: 3, can: [['palmT', 3]] },
  basalt: { d: 0.1, r: 2.8, can: [['owRiftTree', 3], ['charredT', 2], ['deadT', 0.6]] },
  ocean: { d: 0, r: 3, can: [] },
};
const GIANT = new Set(['giantOak', 'mossGiant', 'redwood', 'kapok', 'giantWillow', 'giantShroom', 'deadGiant', 'giantFir', 'giantCherry', 'giantMaple', 'giantBirch', 'giantBaobab', 'giantGlowShroom', 'mysticGiant', 'giantAcacia']);
// Schichten je Biom: shade (Schattenpflanzen), shroom (Pilze), edge (Sträucher), floor (Totholz), wetEdge (Ufer)
const LAY = {
  forest: { shade: ['fernF', 'fernF', 'clover'], shroom: ['brownShroom', 'redShroom'], edge: ['berryBush', 'youngTree', 'flowerBush'], floor: ['logF', 'stump', 'hollowLog', 'mossBoulder'] },
  ancient: { shade: ['fernF', 'fernF', 'fernF', 'glowMossF'], shroom: ['brownShroom', 'redShroom', 'shroomRing'], edge: ['youngTree', 'berryBush', 'fernF'], floor: ['hollowLog', 'logF', 'mossBoulder', 'stump', 'deadT'] },
  birch: { shade: ['fernF', 'clover', 'daisy'], shroom: ['brownShroom'], edge: ['youngTree', 'berryBush'], floor: ['stump', 'logF'] },
  autumn: { shade: ['owLeafPile', 'fernF', 'owLeafPile', 'brownShroom'], shroom: ['brownShroom', 'redShroom'], edge: ['berryBush', 'youngTree', 'owPumpkins'], floor: ['owMossLog', 'logF', 'stump', 'hollowLog'] },
  taiga: { shade: ['fernF', 'blueberry', 'blueberry'], shroom: ['brownShroom', 'redShroom'], edge: ['blueberry', 'youngTree'], floor: ['owMossLog', 'logF', 'stump', 'owMossRock', 'boulder'] },
  snow: { shade: ['iceGrassF', 'snowdropF', 'owWinterBerry'], shroom: [], edge: ['owWinterBerry', 'iceGrassF'], floor: ['owSnowBoulder', 'snowRock', 'owIceCrystal'] },
  jungle: { shade: ['fernF', 'fernF', 'aloe'], shroom: ['redShroom'], edge: ['bambooT', 'fernF', 'roseBush'], floor: ['logF', 'hollowLog', 'mossBoulder'] },
  swamp: { shade: ['fernF', 'glowMossF', 'owSwampCaps'], shroom: ['owSwampCaps', 'glowShroomF'], edge: ['owCattails', 'fernF'], floor: ['owFrogLog', 'owMossLog', 'hollowLog', 'logF'] },
  mystic: { shade: ['owGlowFern', 'owSilverMoss', 'glowMossF', 'owGlowFern'], shroom: ['owGlowCaps', 'glowShroomF'], edge: ['owMoonflower', 'owGlowGrass', 'lavender'], floor: ['owShroomLog', 'owRuneStone', 'owEyeStump', 'owVioletCrystal', 'mossBoulder'] },
  shroom: { shade: ['glowShroomF', 'brownShroom', 'redShroom', 'glowMossF', 'owGlowCaps'], shroom: ['glowShroomF', 'owGlowCaps', 'redShroom', 'shroomRing'], edge: ['redShroom', 'glowShroomF'], floor: ['hollowLog', 'mossBoulder'] },
  cherry: { shade: ['clover', 'tulipP'], shroom: [], edge: ['flowerBush', 'roseBush'], floor: ['stump'] },
  wisteria: { shade: ['lavender', 'fernF'], shroom: [], edge: ['hydrangea', 'flowerBush'], floor: ['stump', 'mossBoulder'] },
  meadow: { shade: ['fernF', 'clover'], shroom: ['brownShroom'], edge: ['berryBush', 'flowerBush', 'youngTree'], floor: ['stump'] },
  flowers: { shade: ['clover'], shroom: [], edge: ['flowerBush', 'roseBush', 'hydrangea'], floor: [] },
  savanna: { shade: ['tallGrassF', 'deadShrub'], shroom: [], edge: ['deadShrub', 'aloe'], floor: ['skull', 'boulder'] },
  desert: { shade: ['deadShrub'], shroom: [], edge: ['deadShrub', 'aloe'], floor: ['skull', 'bones'] },
  highland: { shade: ['fernF', 'lavender'], shroom: [], edge: ['blueberry', 'owLavBush', 'youngTree'], floor: ['boulder', 'owMossRock', 'owCairn'] },
  mountain: { shade: ['fernF'], shroom: [], edge: ['fernF', 'owEdelweiss'], floor: ['boulder', 'owMossRock', 'owCairn'] },
  beach: { shade: ['shellsF'], shroom: [], edge: ['shellsF'], floor: ['rowboat'] },
  basalt: { shade: ['deadShrub', 'owThornBush'], shroom: [], edge: ['owThornBush', 'deadShrub'], floor: ['owObsidSpikes', 'owMagmaRock', 'obsidianShard'] },
};
const FORESTFLOOR = new Set(['forest', 'ancient', 'taiga', 'autumn', 'birch']);
export function vegetate(c, ctx) {
  const { s, surf, ground, ID, CS } = ctx, x0 = c.cx * CS, y0 = c.cy * CS, M = 8, N = CS + M * 2, bx = x0 - M, by = y0 - M;
  const fi = (x, y) => (y - by) * N + (x - bx), inF = (x, y) => x >= bx && y >= by && x < bx + N && y < by + N;
  const inC = (x, y) => x >= x0 && y >= y0 && x < x0 + CS && y < y0 + CS, idx = (x, y) => (y - y0) * CS + (x - x0);
  const O = new Array(N * N), WZ = new Array(N * N), P = new Float32Array(N * N), WD = new Uint8Array(N * N), BAD = new Uint8Array(N * N), WETF = new Uint8Array(N * N);
  const blk = new Map(), blocked = (x, y) => { const k = (x >> 3) + ',' + (y >> 3); let v = blk.get(k); if (v == null) { v = ctx.blocked((x >> 3) * 8 + 4, (y >> 3) * 8 + 4, 6); blk.set(k, v); } return v; };
  const dens = bi => (COM[bi] || COM.meadow).d;
  // 1) Umweltfelder
  for (let y = by; y < by + N; y++) for (let x = bx; x < bx + N; x++) {
    const i = fi(x, y), o0 = surf(x, y), gq = ctx.groundSrc ? ctx.groundSrc(x, y, o0) : o0, o = gq === o0 ? o0 : { ...o0, bi: gq.bi }; O[i] = o; // Bewuchs folgt dem Boden (Saum)
    const f = inC(x, y) ? c.f[idx(x, y)] : ground(x, y, o);
    if (f === ID.water || f === ID.lava || f === ID.ice) WETF[i] = 1;
    BAD[i] = WETF[i] || surf(x, y - 1).h > o.h || (inC(x, y) && c.b[idx(x, y)]) ? 1 : 0;
  }
  for (let y = by; y < by + N; y++) for (let x = bx; x < bx + N; x++) { // Abstand zum Wasser (bis 4)
    const i = fi(x, y); let d = 5; for (let r = 1; r <= 4 && d > 4; r++) for (let dy = -r; dy <= r && d > 4; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inF(x + dx, y + dy)) continue; if (WETF[fi(x + dx, y + dy)] && O[fi(x + dx, y + dy)].water !== true) { d = r; break; } } WD[i] = WETF[i] ? 0 : d;
  }
  const trailOn = (x, y, bi) => { const B = BIO[bi]; return B && B.trail && Math.abs(fbm(x / 64, y / 64, s + 306, 3)) < 0.0055; };
  for (let y = by; y < by + N; y++) for (let x = bx; x < bx + N; x++) {
    const i = fi(x, y), o = O[i], wz = ctx.wonder?.(x, y); WZ[i] = wz && wz.d < 1.08 ? wz : null;
    if (WZ[i] || BAD[i] || blocked(x, y) || trailOn(x, y, o.bi)) { P[i] = 0; continue; }
    // Biomdichte über die Umgebung gemittelt → stetige Waldränder statt harter Grenzen
    const base = (dens(o.bi) * 2 + dens(surf(x + 8, y).bi) + dens(surf(x - 8, y).bi) + dens(surf(x, y + 8).bi) + dens(surf(x, y - 8).bi)) / 6;
    const st = fbm(x / 26, y / 26, s + 301, 3) + fbm(x / 8, y / 8, s + 309, 2) * 0.25; // Bestand: dichte Kerne, lichte Stellen
    let p = (base - 0.5) * 1.7 + 0.6 + st * 1.1;
    const clr = Math.max(0, -0.3 - fbm(x / 44, y / 44, s + 311, 2)) * 9; p -= clr; // echte Lichtungen
    const wd = WD[i];
    if ((o.bi === 'desert' || o.bi === 'savanna' || o.bi === 'beach') && wd <= 3) p = Math.max(p, 0.85 - wd * 0.12); // Oasen-Saum
    else if (wd <= 2 && o.bi !== 'ocean') p += 0.08;
    if (inF(x, y + 1) && surf(x, y + 1).h < o.h) p *= 0.55; // Klippenrand oben: lichter
    P[i] = p < 0 ? 0 : p > 1 ? 1 : p;
  }
  // 2a) Riesen zuerst: eigene Auswahl auf 7er-Zellen, nur im Kern alter, dichter Bestände (bzw. als Landmarke in Savanne/Hain)
  const C0 = bi => COM[bi] || COM.meadow, giantsOf = bi => C0(bi).can.filter(([k]) => GIANT.has(k));
  const GC = 7, giants = [];
  for (let gy = Math.floor(by / GC); gy <= Math.floor((by + N - 1) / GC); gy++) for (let gx = Math.floor(bx / GC); gx <= Math.floor((bx + N - 1) / GC); gx++) {
    const x = gx * GC + 1 + ((hash(gx, gy, s + 455) * (GC - 2)) | 0), y = gy * GC + 1 + ((hash(gx, gy, s + 456) * (GC - 2)) | 0); if (!inF(x, y)) continue;
    const i = fi(x, y), o = O[i], gl = giantsOf(o.bi); if (!gl.length || P[i] < 0.35) continue;
    const share = gl.reduce((a, g) => a + g[1], 0) / C0(o.bi).can.reduce((a, g) => a + g[1], 0);
    const pr = (o.bi === 'ancient' ? 0.95 : 0.25 + share) * (o.og > 0.05 ? 1.3 : 0.6) * Math.min(1, P[i] * 1.3);
    if (hash(gx, gy, s + 457) > pr) continue;
    let best = null, bw = -1; gl.forEach(([k, w, pf], j) => { let v = w * Math.max(0.06, 1 + 1.4 * fbm(x / 30, y / 30, s + 560 + j * 29, 2)) * (0.8 + hash(x, y, s + 561 + j) * 0.4); if (pf?.wet) v *= WD[i] <= 3 ? 1 + pf.wet : 0.15; if (v > bw) { bw = v; best = k; } });
    if (best) giants.push([x, y, best]);
  }
  const nearGiant = (x, y, r) => giants.some(([qx, qy]) => (qx - x) ** 2 + ((qy - y) * 1.3) ** 2 < r * r);
  // 2b) Kronenschicht (Poisson-Scheiben, ein Kandidat je Feld, Rang aus Hash) – r(P) von „Kronen überlappen“ bis „lichter Hain“
  const rOf = (x, y) => { const i = fi(x, y), C = C0(O[i].bi); return C.r + (4.6 - C.r) * (1 - P[i]); };
  const ELIG = new Map(), eligible = (x, y) => { const k = x * 65536 + y; let v = ELIG.get(k); if (v != null) return v; v = inF(x, y) && P[fi(x, y)] > 0.02 && hash(x, y, s + 463) < Math.pow(P[fi(x, y)], 0.6) * 0.9 && !nearGiant(x, y, 2.3); ELIG.set(k, v); return v; };
  const trees = giants.map(([x, y]) => [x, y]);
  for (let y = by + 4; y < by + N - 4; y++) for (let x = bx + 4; x < bx + N - 4; x++) {
    if (!eligible(x, y)) continue; const r = rOf(x, y), pr = hash(x, y, s + 462), R = Math.ceil(r); let ok = true;
    for (let dy = -R; dy <= R && ok; dy++) for (let dx = -R; dx <= R; dx++) { if (!dx && !dy) continue; if (dx * dx + dy * dy >= r * r || !eligible(x + dx, y + dy)) continue; if (hash(x + dx, y + dy, s + 462) > pr) { ok = false; break; } }
    if (ok) trees.push([x, y]);
  }
  // Baumart: Gemeinschaft (am Rand mit dem Nachbarn gemischt), Bestandsfeld je Art (Gruppen), Vorlieben für Licht und Nässe
  const species = (x, y) => {
    const i = fi(x, y), o = O[i], jx = x + Math.round((hash(x, y, s + 470) - 0.5) * 14), jy = y + Math.round((hash(x, y, s + 472) - 0.5) * 14), oj = surf(jx, jy);
    const C = C0(!oj.water && oj.bi !== 'ocean' ? oj.bi : o.bi), p = P[i], wd = WD[i];
    let best = null, bw = -1;
    C.can.forEach(([k, w, pf], j) => {
      if (GIANT.has(k)) return;
      let v = w * Math.max(0.06, 1 + 1.4 * fbm(x / 20, y / 20, s + 520 + j * 31, 2)) * (0.8 + hash(x, y, s + 480 + j) * 0.4);
      if (pf?.edge) v *= 0.35 + (1 - p) * 1.8; if (pf?.wet) v *= wd <= 3 ? 1 + pf.wet : 0.12;
      if (v > bw) { bw = v; best = k; }
    });
    return best;
  };
  if (globalThis.VEGDBG) { let sp = 0, n = 0, el = 0, bad = 0; for (let y = y0; y < y0 + CS; y++) for (let x = x0; x < x0 + CS; x++) { const i = fi(x, y); sp += P[i]; n++; if (BAD[i]) bad++; if (eligible(x, y)) el++; } globalThis.VEGDBG.push({ cx: c.cx, cy: c.cy, bi: O[fi(x0 + 16, y0 + 16)].bi, P: +(sp / n).toFixed(2), el, bad, trees: trees.filter(([x, y]) => inC(x, y)).length }); }
  const TREE = new Map(); for (const [x, y, k] of giants) TREE.set(x * 65536 + y, k);
  for (const [x, y] of trees) { const kk = x * 65536 + y; if (!TREE.has(kk)) { const k = species(x, y); if (k) TREE.set(kk, k); } }
  // 3) Schatten aus den Kronen
  const shade = (x, y) => { let t = 0; for (const [qx, qy] of trees) { const d = Math.hypot(qx - x, (qy - y) * 1.2); const k = TREE.get(qx * 65536 + qy); const R = GIANT.has(k) ? 4 : 2.6; if (d < R) t += (1 - d / R) * (GIANT.has(k) ? 1.6 : 1); } return t > 1.5 ? 1 : t / 1.5; };
  const put = (x, y, k, force) => { if (!inC(x, y)) return false; const i = idx(x, y); if (!force && (c.b[i] || BAD[fi(x, y)] || P[fi(x, y)] === 0 && blocked(x, y))) return false; const o = typeof k === 'number' ? k : id(k); if (!o) return false; c.b[i] = o; c.a[i] = 0; return true; };
  const scenes = scenesNear(x0 + CS / 2, y0 + CS / 2, s, ctx).filter(sc => sc.x + sc.r + 2 >= x0 && sc.y + sc.r + 2 >= y0 && sc.x - sc.r - 2 < x0 + CS && sc.y - sc.r - 2 < y0 + CS);
  const inScene = (x, y) => scenes.some(sc => (x - sc.x) ** 2 + (y - sc.y) ** 2 <= (sc.r + 1.5) ** 2), inW = (x, y) => inF(x, y) && !!WZ[fi(x, y)];
  // 0) Aufstiege: an jeder einstufigen Klippe regelmäßig eine Treppe, damit jede Höhe erreichbar bleibt
  if (ID.stair) for (let y = y0; y < y0 + CS; y++) for (let x = x0; x < x0 + CS; x++) {
    const o = surf(x, y), up = surf(x, y - 1), dn = surf(x, y + 1); if (!(up.h > o.h) || o.water) continue;
    if (up.h - o.h !== 1 || up.water || dn.water || dn.h < o.h || surf(x, y - 2).h > up.h) continue;
    const Pq = 13, ph = (hash(o.h, 7, s + 800) * Pq) | 0, m = (((x + ph) % Pq) + Pq) % Pq; if (m > 1) continue;
    const i = idx(x, y); if (c.f[i] === ID.water || c.f[i] === ID.lava) continue; c.b[i] = ID.stair; c.a[i] = 0; BAD[fi(x, y)] = 1;
  }
  // Szenen (Umwelt-Erzählung) haben Vorrang
  for (const sc of scenes) for (const [dx, dy, k] of sc.P) {
    const x = sc.x + dx, y = sc.y + dy; if (!inC(x, y) || inW(x, y)) continue; const i = idx(x, y);
    if (k === 'dirt') { if (c.f[i] !== ID.water) c.f[i] = ID.dirt; c.h[i] &= 15; continue; }
    if (c.f[i] === ID.water || BAD[fi(x, y)]) continue;
    c.h[i] &= 15; c.b[i] = typeof k === 'number' ? k : id(k); c.a[i] = k === OBJ.CHEST_W ? ctx.lootIdx(sc.chest || 'camp') : 0;
  }
  // Bäume setzen
  for (const [x, y] of trees) if (inC(x, y) && !inScene(x, y)) put(x, y, TREE.get(x * 65536 + y));
  // Felsgruppen: an Hängen, im Hochland/Gebirge häufiger; großer Stein + kleinere + Bewuchs am Fuß (Hochland: Felsturm aus Steinblöcken)
  const RC = 15;
  for (let gy = Math.floor((y0 - 5) / RC); gy <= Math.floor((y0 + CS + 5) / RC); gy++) for (let gx = Math.floor((x0 - 5) / RC); gx <= Math.floor((x0 + CS + 5) / RC); gx++) {
    const cx = gx * RC + 3 + ((hash(gx, gy, s + 410) * (RC - 6)) | 0), cy = gy * RC + 3 + ((hash(gx, gy, s + 411) * (RC - 6)) | 0); if (!inF(cx, cy)) continue;
    const o = O[fi(cx, cy)], B = BIO[o.bi]; if (!B || BAD[fi(cx, cy)] || inW(cx, cy)) continue;
    let slope = 0; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (surf(cx + dx, cy + dy).h !== o.h) slope = 1;
    const rp = B.rp * (slope ? 1.8 : 0.7) * (P[fi(cx, cy)] > 0.7 ? 0.5 : 1); if (hash(gx, gy, s + 412) > rp) continue;
    const L = LAY[o.bi] || LAY.meadow;
    if ((o.bi === 'highland' || o.bi === 'mountain') && hash(gx, gy, s + 416) < 0.55 && ID.stone) { // Felsturm
      const n = 3 + ((hash(gx, gy, s + 417) * 4) | 0); for (let j = 0; j < n; j++) { const a = j * 2.1 + hash(gx, gy, s + 418) * 6, r = j ? 0.8 + hash(gx, gy, s + 419 + j) * 0.9 : 0; put(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), hash(gx, gy, s + 430 + j) < 0.3 ? ID.mossCobble || ID.stone : ID.stone); }
      for (let j = 0; j < 4; j++) { const a = hash(gx, gy, s + 440 + j) * 6.28, r = 1.8 + hash(gx, gy, s + 450 + j) * 1.2; put(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), j & 1 ? 'pebbles' : L.edge[0] || 'fernF'); }
      continue;
    }
    const big = B.rocks[0][(hash(gx, gy, s + 413) * B.rocks[0].length) | 0], small = B.rocks[1];
    put(cx, cy, big); const n = 1 + ((hash(gx, gy, s + 414) * 4) | 0);
    for (let j = 0; j < n; j++) { const a = hash(gx, gy, s + 420 + j) * 6.28, r = 1 + hash(gx, gy, s + 430 + j) * 1.6; put(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), j === 0 && B.rocks[0].length > 1 && hash(gx, gy, s + 415) < 0.4 ? B.rocks[0][1] : small[j % small.length]); }
    for (let j = 0; j < 4; j++) { const a = hash(gx, gy, s + 440 + j) * 6.28, r = 1.4 + hash(gx, gy, s + 450 + j) * 1.4; put(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), B.foot[j % B.foot.length]); }
  }
  // Totholz in alten, dichten Beständen (Zelle 8): liegender Stamm, Stumpf, Moosfels – mit Pilzen und Farn am Fuß
  const TC = 8;
  for (let gy = Math.floor(y0 / TC); gy <= Math.floor((y0 + CS - 1) / TC); gy++) for (let gx = Math.floor(x0 / TC); gx <= Math.floor((x0 + CS - 1) / TC); gx++) {
    const x = gx * TC + 1 + ((hash(gx, gy, s + 540) * (TC - 2)) | 0), y = gy * TC + 1 + ((hash(gx, gy, s + 541) * (TC - 2)) | 0); if (!inC(x, y)) continue;
    const i = fi(x, y), o = O[i], L = LAY[o.bi]; if (!L || !L.floor.length || P[i] < 0.55) continue;
    if (hash(gx, gy, s + 542) > 0.25 + (o.og > 0.1 ? 0.35 : 0) + (o.bi === 'ancient' ? 0.3 : 0)) continue;
    if (!put(x, y, L.floor[(hash(gx, gy, s + 543) * L.floor.length) | 0])) continue;
    for (let j = 0; j < 3; j++) put(x + [1, -1, 0][j], y + [0, 1, 1][j], j === 0 && L.shroom.length ? L.shroom[0] : L.shade[0]);
  }
  // 3b) Offenes Land (19.12.2026): Einzelbäume als Landmarke mit Kraut am Fuß, Feldhecken als lockere Linien aus EINER Strauchart
  //     (wie Knicks zwischen Wiesen), nie auf Wegen, nie in Dörfern
  const OPEN = { meadow: 'hzHedge', flowers: 'flowerBush', birch: 'berryBush', highland: 'owLavBush', autumn: 'berryBush', cherry: 'flowerBush', savanna: 'owThornBush' }, HC = 23;
  for (let gy = Math.floor((y0 - 12) / HC); gy <= Math.floor((y0 + CS + 12) / HC); gy++) for (let gx = Math.floor((x0 - 12) / HC); gx <= Math.floor((x0 + CS + 12) / HC); gx++) {
    const cx = gx * HC + 4 + ((hash(gx, gy, s + 700) * (HC - 8)) | 0), cy = gy * HC + 4 + ((hash(gx, gy, s + 701) * (HC - 8)) | 0); if (!inF(cx, cy)) continue;
    const o = O[fi(cx, cy)], hk = OPEN[o.bi]; if (!hk || P[fi(cx, cy)] > 0.3 || BAD[fi(cx, cy)] || blocked(cx, cy) || trailOn(cx, cy, o.bi)) continue;
    const r = hash(gx, gy, s + 702);
    if (r < 0.3) { // Einzelbaum: alt und breit, wenn die Gegend einen Riesen kennt
      const gl = giantsOf(o.bi), k = gl.length && hash(gx, gy, s + 703) < 0.5 ? gl[0][0] : species(cx, cy); if (!k || inScene(cx, cy)) continue;
      if (put(cx, cy, k)) { const B = BIO[o.bi]; for (const [dx, dy] of [[-1, 1], [1, 1], [0, 2], [-2, 0], [2, 0]]) if (hash(cx + dx, cy + dy, s + 704) < 0.6) put(cx + dx, cy + dy, (B?.foot || B?.under || ['fernF'])[(hash(cx + dx, cy + dy, s + 705) * 3 | 0) % (B?.foot || B?.under || ['fernF']).length]); }
    } else if (r < 0.62 && DECO[hk]) { // Feldhecke: 6–12 Felder, leicht geschwungen, mit Lücken; an einem Ende manchmal ein Baum
      const hor = hash(gx, gy, s + 706) < 0.6, len = 6 + ((hash(gx, gy, s + 707) * 7) | 0), ph = hash(gx, gy, s + 708) * 6.28;
      for (let j = 0; j < len; j++) { const x = hor ? cx + j : cx + Math.round(Math.sin(j * 0.45 + ph) * 0.8), y = hor ? cy + Math.round(Math.sin(j * 0.45 + ph) * 0.8) : cy + j;
        if (!inF(x, y) || BAD[fi(x, y)] || trailOn(x, y, o.bi) || inScene(x, y) || hash(x, y, s + 709) < 0.13) continue; put(x, y, hk); }
      if (hash(gx, gy, s + 710) < 0.45) { const k = species(cx, cy); if (k) put(hor ? cx + len : cx, hor ? cy : cy + len, k); }
    }
  }
  // Schattenfeld einmal je Feld (+3 Rand) – für den Waldmantel
  const SGW = CS + 6, SG = new Float32Array(SGW * SGW); for (let y = 0; y < SGW; y++) for (let x = 0; x < SGW; x++) SG[y * SGW + x] = shade(x0 - 3 + x, y0 - 3 + y);
  const sgAt = (x, y) => { const X = x - x0 + 3, Y = y - y0 + 3; return X < 0 || Y < 0 || X >= SGW || Y >= SGW ? 0 : SG[Y * SGW + X]; };
  // 4) Boden- und Strauchschicht je Feld
  const FC = 9, fpatches = [];
  for (let gy = Math.floor((y0 - 4) / FC); gy <= Math.floor((y0 + CS + 4) / FC); gy++) for (let gx = Math.floor((x0 - 4) / FC); gx <= Math.floor((x0 + CS + 4) / FC); gx++) {
    const cx = gx * FC + ((hash(gx, gy, s + 470) * FC) | 0), cy = gy * FC + ((hash(gx, gy, s + 471) * FC) | 0); if (!inF(cx, cy)) continue;
    const o = O[fi(cx, cy)], B = BIO[o.bi]; if (!B || BAD[fi(cx, cy)]) continue;
    const pp = B.fp * (P[fi(cx, cy)] < 0.3 ? 1.5 : 0.35); if (hash(gx, gy, s + 472) > pp) continue;
    const r = (1.4 + hash(gx, gy, s + 473) * 2.4) * (B.pr || 1), sp = ((vnoise(cx / 24, cy / 24, s + 474) + 1) * 0.4999 * B.flowers.length) | 0;
    fpatches.push([cx, cy, r, B.flowers[sp], B.flowers[hash(gx, gy, s + 475) < 0.35 ? (sp + 1) % B.flowers.length : sp]]);
  }
  for (let y = y0; y < y0 + CS; y++) for (let x = x0; x < x0 + CS; x++) {
    const i = idx(x, y), fI = fi(x, y), o = O[fI], f = c.f[i];
    // Sondergebiet: eigene Gestaltung statt Bewuchs
    if (WZ[fI] && WZ[fI].d < 1) { c.h[i] &= 15; if (c.b[i] || inScene(x, y)) continue;
      const k = wonderDress(WZ[fI], x, y, ID, WETF[fI]); if (k == null) continue;
      if (put(x, y, k, !!WETF[fI]) && k === OBJ.CHEST_W) c.a[i] = ctx.lootIdx(WZ[fI].site.T.loot); continue; }
    if (WETF[fI] && o.rap && f === ID.water && !c.b[i] && fbm(x / 4, y / 4, s + 486, 2) > 0.2 && hash(x, y, s + 487) < 0.35) { put(x, y, hash(x, y, s + 488) < 0.6 ? 'mossBoulder' : 'boulder', true); continue; } // Stromschnellen: Felsen in Engstellen
    if (WETF[fI]) { // Seerosen auf stillem Wasser nahe am Ufer, in Gruppen
      if (f === ID.water && !c.b[i] && o.water !== true && !o.rap && WD[fI] === 0 && (o.bi === 'swamp' || o.bi === 'jungle' || o.bi === 'flowers' || o.bi === 'meadow' || o.bi === 'ancient' || o.bi === 'forest')) {
        let sh = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (inF(x + dx, y + dy) && !WETF[fi(x + dx, y + dy)]) sh = 1;
        if (sh && fbm(x / 6, y / 6, s + 481, 2) > 0.08 && hash(x, y, s + 480) < 0.45) put(x, y, 'lotus', true); }
      continue;
    }
    if (BAD[fI] || blocked(x, y) || inScene(x, y)) continue;
    const B = BIO[o.bi], L = LAY[o.bi]; if (!B || !L) continue;
    const S = sgAt(x, y), p = P[fI], wet = Math.min(1, Math.max(0, o.m * 1.2 + 0.45) + (WD[fI] <= 2 ? 0.35 : 0)), r1 = hash(x, y, s + 490), r2 = hash(x, y, s + 491);
    // Waldboden: Bodenkachel und Marken (der Bodenbäcker malt Laub, Zweige und Moos)
    let g = c.h[i] >> 4;
    if (S > 0.3) g |= GF_LITTER; if (S > 0.4 && wet > 0.55) g |= GF_MOSS;
    if (FORESTFLOOR.has(o.bi) && S + fbm(x / 5, y / 5, s + 495, 2) * 0.4 > 0.55 && (f === 1 || f === 476 || f === 477 || f === 478 || f === 479)) c.f[i] = ID.forestFloor;
    // hohes Gras / Blumenwiese nur im Licht
    // Graslänge: an Wegen zertreten, nahe Dörfern gemäht, weit draußen hoch; am Waldrand ein Saum aus Hochstauden (Mantel)
    const trod = trailOn(x + 1, y, o.bi) || trailOn(x - 1, y, o.bi) || trailOn(x, y + 1, o.bi) || trailOn(x, y - 1, o.bi), civ = blocked(x + 7, y) || blocked(x - 7, y) || blocked(x, y + 7) || blocked(x, y - 7);
    const mantle = S < 0.3 && (sgAt(x + 2, y) > 0.45 || sgAt(x - 2, y) > 0.45 || sgAt(x, y + 2) > 0.45 || sgAt(x, y - 2) > 0.45);
    if (S < 0.15) { if (!trod && (mantle && B.tall > 0 || fbm(x / 10, y / 10, s + 302, 2) + B.tall * 0.55 - 0.5 + (civ ? -0.3 : 0.08) > 0)) g |= GF_TALL; if (fbm(x / 16, y / 16, s + 303, 2) + B.fl * 0.5 - 0.5 > 0.04) g |= GF_FLOW; }
    else g &= ~(GF_TALL | GF_FLOW);
    c.h[i] = (c.h[i] & 15) | (g << 4);
    if (c.b[i]) continue;
    // Ufer-Röhricht in Gruppen
    if (WD[fI] === 1 && o.bi !== 'desert' && o.bi !== 'beach' && o.bi !== 'snow' && o.bi !== 'mountain' && o.bi !== 'basalt' && fbm(x / 5, y / 5, s + 492, 2) > 0.05 && r1 < 0.6) { put(x, y, 'cattail'); continue; }
    // Schattenschicht: Farne, Moos, Pilze – im feuchten Schatten, fleckig
    if (S > 0.3) {
      const patch = fbm(x / 6, y / 6, s + 601, 2);
      let trunk = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) if (TREE.has((x + dx) * 65536 + y + dy)) trunk = 1;
      if (L.shroom.length && trunk && wet > 0.45 && r1 < 0.16 * S && fbm(x / 4, y / 4, s + 603, 2) > 0) { put(x, y, L.shroom[(r2 * L.shroom.length) | 0]); continue; }
      if (r1 < S * (0.18 + wet * 0.5) * (patch > -0.05 ? 1 : 0.12)) { put(x, y, L.shade[(r2 * L.shade.length) | 0]); continue; }
      continue;
    }
    // Halbschatten/Waldrand: Sträucher und Jungbäume
    const edge = p * (1 - p) * 4;
    if (mantle && !trod && r1 < 0.2 && L.edge.length) { put(x, y, L.edge[(r2 * L.edge.length) | 0]); continue; } // Waldmantel: Sträucher und Jungbäume direkt am Kronenrand
    if (edge > 0.35 && r1 < 0.13 * edge * (fbm(x / 5, y / 5, s + 602, 2) > -0.02 ? 1 : 0.2)) { put(x, y, L.edge[(r2 * L.edge.length) | 0]); continue; }
    // Licht: Blumenflecken (eine bis zwei Arten je Fleck, dicht in der Mitte, lockerer Rand)
    for (const [cx, cy, r, fa, fb] of fpatches) { const d = Math.hypot(x - cx, (y - cy) * 1.15); if (d > r) continue; if (r1 < 0.85 * Math.pow(1 - d / r, 0.6)) { put(x, y, r2 < 0.7 ? fa : fb); } break; }
  }
}
