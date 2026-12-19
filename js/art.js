// Grafik: Atlanten laden, DS-Bodenkacheln erzeugen, Blöcke als Klötze, Baumkronen, Sprite-Bögen
import { DB, block, isObj, PROPCELL, iconPos, WRTEX } from './data.js';
import { hash } from './util.js';

export const TS = 32;            // Kachelgröße in Spielpixeln
export const WALLH = 16;         // Höhe der Vorderseite eines Blocks
export const ART = { tiles: null, icons: null, sheets: {}, meta: {} };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; };
export { mk };
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export const SHEETS = ['hero_brix', 'hero_mira', 'hero_volt', 'hero_fern', 'animals', 'animals2', 'monsters1', 'monsters2', 'monsters3', 'monsters4', 'monsters5',
  'bosses', 'bosses2', 'bosses3', 'npcs1', 'npcs2', 'props', 'props2', 'props3', 'props4', 'ui', 'fx1', 'fx2', 'fx3',
  'trees1', 'trees2', 'flora1', 'flora2', 'decor1', 'decor2', 'monsters6', 'animals3', 'trees3', 'wonders1', 'civ1', 'civ2', 'civ3',
  'story_a', 'story_b', 'story_c', 'story_d',
  // Kampf-Animationen (12.12.2026, abgenommen in tools/kampf_anim_konzept.html): Geschosse, Einschläge, Angriff je Schütze, Bosse und Kiro mit 16 Bildern
  'shots', 'hits', 'atk_geister', 'atk_zauber', 'atk_schuetzen', 'atk_feuer', 'kiro_anim',
  'boss_treant', 'boss_roc', 'boss_frost', 'boss_hydra', 'boss_kraken', 'boss_monarch', 'boss_waechter',
  // Finale für Akt III (12.12.2026 gewählt: Phase 3 „Titan“, Kiro Variante A): Cydan Phase 1–3 und Kiros letztes Duell je 16 Bilder
  // (Aufbau wie die Boss-Blätter, Bild 13–16 = Übergang bzw. Ende), fin_fx = 4 Riesen-Effekte zu je 4 Bildern (128 px, mittig)
  'fin_cydan1', 'fin_cydan2', 'fin_cydan3', 'fin_kiro', 'fin_fx',
  // Akt III (tools/akt3_konzept.html): Requisiten (128), Story-Figuren (64, je zwei Bilder), Erinnerungs-Gemälde (192)
  'a3_kult', 'a3_welt', 'a3_fig', 'a3_bild',
  // Mehr Story (13.12.2026, tools/spielzeit_kunst.html): Rückblenden (128), Figuren (64, A/B), Gefährten-Orte (128), Kultfestung (128), Gegenstände (32), Gemälde (192)
  'sp_rueck', 'sp_fig', 'sp_gef', 'sp_fest', 'sp_items', 'sp_bild',
  // Musterbogen Gestaltung (17.12.2026, ChatGPT-Bögen, gebacken mit tools/backe_bogen.py): Geoden (32), Herz-Höfe (64), zugewachsene Rätselplätze (64)
  'mg_geoden', 'mg_herz1', 'mg_herz2', 'mg_raetsel',
  // Wasserreich 2.0 (18.12.2026, ChatGPT-Bögen): Korallenbäume (128), Korallen/Seesterne (64), Muscheln/Felsen/Laternen (64)
  'wr_baeume', 'wr_flora', 'wr_objekte',
  // Sternen-Dimension (18.12.2026, ChatGPT-Bögen): Bäume (128), Pflanzen (64), Pflanzen II (64), Objekte (64), Wesen (64), Gegenstände (32)
  'st_baeume2', 'st_flora4', 'st_flora3', 'st_objekte2', 'st_wesen2', 'st_items2',
  'fr_baeume', 'fr_flora', 'fr_objekte', 'fr_mehr', 'fr_wesen', 'fr_items', 'sprungfeder', // Feuerreich, Sprungfeder
  'sk_baeume', 'sk_flora', 'sk_objekte', 'sk_mehr', 'sk_wesen', 'sk_items', // Kritzelreich (18.12.2026)
  'ow_baeume2', 'ow_mystik', 'ow_kalt', 'ow_land', 'ow_wesen', 'wr_wesen2', 'wr_items2', 'boss_fx', 'hero_pose', 'raetsel', 'mon_ruinen', 'mon_herzen', 'mon_arena', // Überarbeitung (19.12.2026)
  'npcs3', 'npcs4', 'npcs5', 'npcs6', 'npcs7', 'npcs8', 'npcs9', // 56 weitere Bewohner (19.12.2026)
  'npcs3', 'npcs4', 'npcs5', 'npcs6', 'npcs7', 'npcs8', 'npcs9', // 56 neue Bewohner (19.12.2026)
  // Helden-Effekte (18.12.2026, ChatGPT-Bögen, js/heldenfx.js): je Held 4×4 à 64 px – Reihe Angriff/Geschoss, Treffer, Fertigkeit (E), Spezialangriff (Q)
  'hf_brix', 'hf_mira', 'hf_volt', 'hf_fern'];
// mg_geoden: Reihe 1 klein … Reihe 4 sehr groß, je 4 Spielarten (unten mittig in 32er-Zellen)
// sp_fig: 0/1 Hüterin · 2/3 grauer Waisenjunge · 4/5 Glöckner · 6/7 Kind mit Pfeife · 8/9 Ferns Tante · 10/11 glücklicher Kultist Ivo · 12/13 Händler · 14/15 grauer Wanderer
// sp_bild: 0 Sturmnacht · 1 Der Orgelbauer · 2 Das Dorf geht · 3 Das andere Spiegelbild
// a3_fig: 0/1 Maler, 2/3 Cydan Übermaler, 4/5 gemalter Feuergott, 6/7 gemalter Wassergott, 8/9 gemalter Kiro, 10/11 Kultist (Angst), 12/13 Kind, 14/15 Grauer Jäger
// a3_bild: 0 Hand, die malt · 1 Das erste Grün · 2 Der Krieg · 3 Am Feuer · 4 Die Trauer · 5 Wegwischen · 6 Sich klein malen · 7 Die Versuchung
// Story-Figuren (12.12.2026, Würfelstil, abgenommen in tools/npc_konzept.html). Je Figur 2 Bilder nebeneinander, Index = Zeile * 4 + Spalte:
// story_a: 0/1 Kiro, 2/3 Kiro-Tod, 4/5 Cydan (Nachbar / Maske fällt), 6/7 Cydan verschlungen, 8/9 Kult-Wache, 10/11 Grauer
// story_b: 0/1 Cydan Prophet, 2/3 Cydan Bruch, 4/5 Akolyth, 6/7 Hauptmann, 8/9 Malerin, 10/11 Kiro im Duell, 12/13 graues Kind, 14/15 junger Cydan
// story_c: 0/1 Oskar, 2/3 Wenna, 4/5 Henne, 6/7 Ilse, 8/9 Echo des Orgelbauers, 10/11 Taro, 12/13 erster Mensch, 14/15 Tänzerin
// story_d: 0/1 Kiro allein, 2/3 Abschied, 4/5 letzter Kampf, 6/7 Grab, 8/9 Ansel schreibt (mit Pips), 10/11 graue Gläubige, 12/13 Cydan am Abgrund, 14/15 Cydan danach

export async function loadArt(onp) {
  ART.meta = await fetch('assets/sprites/meta.json?' + Date.now()).then(r => r.json()).catch(() => ({}));
  const [t, i] = await Promise.all([loadImg('data/tiles.png'), loadImg('data/icons.png')]);
  ART.tiles = t; ART.icons = i; onp?.(0.7);
  ART.tiles2 = await loadImg('assets/sprites/wr_boden.png?' + Date.now()).catch(() => null); // Wasserreich-Böden (Kachel 100000 + i)
  ART.wrTex = await loadImg('assets/sprites/wr_texturen.png?' + Date.now()).catch(() => null); // ChatGPT-Bodentexturen (256er, 8×8 Felder)
  ART.stBg = await loadImg('assets/sprites/st_bg_nebel.png').catch(() => null); ART.stFar = await loadImg('assets/sprites/st_bg_fern.png').catch(() => null); // Sternen-Dimension: Hintergrundebenen
  await Promise.all(SHEETS.map(n => ART.meta[n] ? loadImg('assets/sprites/' + n + '.png?' + Date.now()).then(im => (ART.sheets[n] = im)).catch(() => 0) : 0));
  for (const n of ['shots', 'hits', 'hf_brix', 'hf_mira', 'hf_volt', 'hf_fern']) if (ART.sheets[n]) ART.sheets[n].noCel = true; // fliegen: kein Schlagschatten am Boden
  // Geoden für den Kristall-Block (Musterbogen 17.12.2026 Variante C, ChatGPT-Bogen mg_geoden)
  ART.geoden = ART.sheets.mg_geoden || null;
  onp?.(0.9);
}

// ---------------------------------------------------------------- BlockCraft-Kacheln, leicht entrauscht (DS-Look)
const TCACHE = new Map();
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function rgb(h, s, l) { if (!s) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
/** Kachel t aus dem BlockCraft-Atlas, 16×16, auf ≤ 6 Farben reduziert, etwas satter und heller */
export function bcTile(t) {
  let c = TCACHE.get(t); if (c) return c;
  c = mk(16, 16); const g = c.getContext('2d');
  if (t >= 100000) { if (ART.tiles2) g.drawImage(ART.tiles2, (t - 100000) * 16, 0, 16, 16, 0, 0, 16, 16); }
  else g.drawImage(ART.tiles, (t % 512) * 16, Math.floor(t / 512) * 16, 16, 16, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16), a = d.data, px = [];
  for (let i = 0; i < 256; i++) if (a[i * 4 + 3] > 20) px.push(i);
  if (px.length) {
    // k-means mit 6 Zentren (Startwerte nach Helligkeit verteilt)
    const L = i => a[i * 4] * 0.3 + a[i * 4 + 1] * 0.59 + a[i * 4 + 2] * 0.11;
    const srt = [...px].sort((p, q) => L(p) - L(q)), K = Math.min(6, px.length);
    let C = Array.from({ length: K }, (_, j) => { const i = srt[Math.floor((j + 0.5) / K * srt.length)]; return [a[i * 4], a[i * 4 + 1], a[i * 4 + 2]]; });
    const as = new Int8Array(256);
    for (let it = 0; it < 5; it++) {
      const S = C.map(() => [0, 0, 0, 0]);
      for (const i of px) { let b = 0, bd = 1e9; for (let j = 0; j < K; j++) { const dr = a[i * 4] - C[j][0], dg = a[i * 4 + 1] - C[j][1], db = a[i * 4 + 2] - C[j][2], dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; b = j; } } as[i] = b; const s = S[b]; s[0] += a[i * 4]; s[1] += a[i * 4 + 1]; s[2] += a[i * 4 + 2]; s[3]++; }
      C = C.map((c0, j) => (S[j][3] ? [S[j][0] / S[j][3], S[j][1] / S[j][3], S[j][2] / S[j][3]] : c0));
    }
    const C2 = C.map(([r, gg, b]) => { const [h, s, l] = hsl(r, gg, b); return rgb(h, Math.min(1, s * 1.18 + 0.03), Math.min(0.97, l * 1.05 + 0.02)); });
    for (const i of px) { const q = C2[as[i]]; a[i * 4] = q[0]; a[i * 4 + 1] = q[1]; a[i * 4 + 2] = q[2]; a[i * 4 + 3] = a[i * 4 + 3] > 120 ? 255 : 0; }
    g.putImageData(d, 0, 0);
  }
  TCACHE.set(t, c); return c;
}
/** Mittlere Farbe einer Kachel (für Karte/Partikel) */
const MCOL = new Map();
export function tileColor(t) {
  let m = MCOL.get(t); if (m) return m;
  const d = bcTile(t).getContext('2d').getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < 1024; i += 4) if (d[i + 3]) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  m = n ? `rgb(${r / n | 0},${g / n | 0},${b / n | 0})` : '#000'; MCOL.set(t, m); return m;
}

// ---------------------------------------------------------------- DS-Boden (eigene 32er-Kacheln, je 4 Varianten)
const GROUND = {};
const P = (s) => s.split(' ');
// Paletten: [Grund, hell, dunkel, Akzent1, Akzent2]
const GPAL = {
  grass: P('#8ad66a #a6e67e #6cb957 #5aa64c #f4f0a0'), grass_deep: P('#6fc062 #88d474 #56a352 #478f45 #ffd6e8'),
  forest: P('#5fae5a #77c46a #4b9449 #3c7e3d #d9f08a'), jungle: P('#3fa85a #55c06a #2f8a4a #23733c #ffb84d'),
  autumn: P('#b5c560 #cbd877 #98a84c #d2913c #e8603c'), cherry: P('#93d47a #ade58f #79bb63 #f4a8c6 #ffffff'),
  mystic: P('#5fa89a #79c2b2 #4a8a80 #3c7068 #b9a2ff'), snow: P('#eef6ff #ffffff #cfe0f2 #b4cbe6 #9fd8ff'),
  sand: P('#f1dc9c #f8e9b6 #dcc583 #c9ad6d #fff6d8'), desert: P('#efc37a #f7d693 #d9a95f #c08b46 #fff0c4'),
  dirt: P('#b98a5a #c99d6c #9a6f45 #7f5a37 #d9b98a'), mud: P('#7b6a4e #8c7a5c #655640 #4f4332 #9fb8c8'),
  path: P('#d8bf8a #e6d1a1 #c0a571 #a68a5a #f3e6c4'), stone: P('#8c8f9a #a2a5af #757884 #5f6270 #b8bcc6'),
  deep: P('#6a6478 #7e7890 #575166 #443f52 #9a93b0'), night: P('#4c4660 #5c5674 #3d384f #2e2a3d #7a7298'),
  basalt: P('#4b4752 #5c5763 #3b3842 #2b2930 #ff7a3a'), ash: P('#8a8590 #9c97a3 #76717c #615d67 #c6c0cc'),
  brick: P('#9a9aa4 #b0b0ba #80808c #6a6a76 #c8c8d2'), mossbrick: P('#87987e #9cae92 #6f8068 #5a6a55 #bfd0a8'),
  plank: P('#c8955a #d9a96c #ad7c48 #8f6338 #e8c08a'),
};
function groundTile(kind, v) {
  const key = kind + v; if (GROUND[key]) return GROUND[key];
  const c = mk(32, 32), g = c.getContext('2d'), p = GPAL[kind] || GPAL.grass, r = (x, y, s = 0) => hash(x + v * 97, y + v * 31, s + kind.length * 13);
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x & 31, y & 31, 1, 1); };
  g.fillStyle = p[0]; g.fillRect(0, 0, 32, 32);
  const tuft = (x, y) => { px(x, y, p[2]); px(x + 2, y, p[2]); px(x + 1, y - 1, p[2]); px(x + 1, y, p[3]); px(x, y - 1, p[1]); };
  if (/grass|forest|jungle|autumn|cherry|mystic/.test(kind)) {
    // weiche hellere Flecken + Grasbüschel wie auf DS-Routen
    for (let i = 0; i < 6; i++) { const x = r(i, 1) * 32 | 0, y = r(i, 2) * 32 | 0; g.fillStyle = p[1]; g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y + 1, 2, 1); }
    for (let i = 0; i < 7; i++) tuft(r(i, 3) * 30 | 0, 2 + (r(i, 4) * 29 | 0));
    if (r(9, 9) < 0.35) { const x = 4 + r(1, 7) * 24 | 0, y = 4 + r(2, 7) * 24 | 0; px(x, y, p[4]); px(x + 1, y + 1, p[4]); }
  } else if (kind === 'snow') {
    for (let i = 0; i < 5; i++) { const x = r(i, 5) * 32 | 0, y = r(i, 6) * 32 | 0; g.fillStyle = p[2]; g.fillRect(x, y, 4, 1); g.fillStyle = p[1]; g.fillRect(x + 1, y - 1, 2, 1); }
    for (let i = 0; i < 3; i++) px(r(i, 8) * 32 | 0, r(i, 9) * 32 | 0, p[4]);
  } else if (/sand|desert|dirt|mud|path|ash/.test(kind)) {
    for (let i = 0; i < 9; i++) { const x = r(i, 5) * 32 | 0, y = r(i, 6) * 32 | 0; px(x, y, p[2]); px(x + 1, y, p[3]); }
    for (let i = 0; i < 4; i++) { const x = r(i, 7) * 32 | 0, y = r(i, 8) * 32 | 0; g.fillStyle = p[1]; g.fillRect(x, y, 2, 1); }
    if (kind === 'mud') for (let i = 0; i < 2; i++) { const x = r(i, 11) * 26 | 0, y = r(i, 12) * 28 | 0; g.fillStyle = p[3]; g.fillRect(x, y, 6, 3); g.fillStyle = p[4]; g.fillRect(x + 1, y, 2, 1); }
  } else if (/brick|mossbrick|plank/.test(kind)) {
    // Platten-Boden (Dungeon, Häuser)
    const h = kind === 'plank' ? 8 : 16;
    for (let y = 0; y < 32; y += h) { g.fillStyle = p[2]; g.fillRect(0, y + h - 1, 32, 1); g.fillStyle = p[1]; g.fillRect(0, y, 32, 1); const o = (y / h) % 2 ? 8 : 24; g.fillStyle = p[2]; g.fillRect(o, y, 1, h); g.fillRect((o + 16) % 32, y, 1, h); }
    if (kind === 'mossbrick') for (let i = 0; i < 5; i++) { g.fillStyle = p[4]; g.fillRect(r(i, 3) * 30 | 0, r(i, 4) * 30 | 0, 2, 1); }
  } else {
    // Gestein (Höhlenboden): Risse und Kiesel
    for (let i = 0; i < 3; i++) { let x = r(i, 5) * 32 | 0, y = r(i, 6) * 32 | 0; for (let k = 0; k < 5; k++) { px(x, y, p[3]); x += r(i, k) < 0.5 ? 1 : 0; y += 1; } }
    for (let i = 0; i < 6; i++) { const x = r(i, 7) * 32 | 0, y = r(i, 8) * 32 | 0; px(x, y, p[1]); px(x + 1, y, p[2]); }
  }
  return (GROUND[key] = c);
}
// Wasser: 4 Bilder, wellige helle Linien
const WATER = [];
export function waterTile(f, deep) {
  // Handheld-Wasser: 64×64 kachelbar, 8 Bilder. Ruhige Grundfläche, langsam wandernde dunklere Bänder (gerastert),
  // dazu Wellenkämme, die an festen Stellen aufblitzen und vergehen (statt über die Fläche zu rutschen)
  const key = f + (deep ? 8 : 0); if (WATER[key]) return WATER[key];
  const c = mk(64, 64), g = c.getContext('2d'), im = g.createImageData(64, 64), d = im.data, T2 = Math.PI * 2;
  const base = deep ? [56, 116, 204] : [84, 156, 234], dark = deep ? [46, 100, 186] : [70, 140, 222], lite = deep ? [118, 176, 238] : [148, 206, 252], white = [238, 250, 255];
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = Math.sin(T2 * (2 * x / 64 + f / 8) + 1.3 * Math.sin(T2 * y / 64)) + 0.6 * Math.sin(T2 * (3 * y / 64 + x / 64) - T2 * f / 8);
    const col = v + (BY[((y & 3) << 2) | (x & 3)] / 16 - 0.5) * 0.35 > 0.95 ? dark : base, o = (y * 64 + x) * 4;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  const px = (x, y, col) => { const o = ((((y % 64) + 64) % 64) * 64 + (((x % 64) + 64) % 64)) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; };
  [[6, 8], [38, 4], [22, 26], [54, 30], [10, 46], [42, 52], [28, 60], [60, 16]].forEach(([cx, cy], i) => {
    const t = (f + i * 3) & 7;
    if (t === 0) px(cx, cy, lite);
    else if (t <= 3) { for (let k = -2; k <= 2; k++) px(cx + k, cy, lite); px(cx - 1, cy, white); px(cx, cy, white); px(cx - 4, cy + 1, lite); px(cx - 3, cy + 1, lite); px(cx + 3, cy + 1, lite); px(cx + 4, cy + 1, lite); if (t === 2) px(cx - 1, cy - 1, white); }
    else if (t === 4) { for (let k = -1; k <= 1; k++) px(cx + k, cy, lite); }
  });
  g.putImageData(im, 0, 0);
  return (WATER[key] = c);
}
// Wasserreich: türkises Flachwasser mit Lichtnetz (Kaustik). 64×64 kachelbar, 8 Bilder, die sich nahtlos wiederholen:
// 24 Zellpunkte auf einem Torus kreisen je Bild ein Stück weiter; wo zwei Zellen fast gleich nah sind, liegt eine helle Netzlinie.
const LAGOON = [];
export function lagoonTile(f) {
  if (LAGOON[f]) return LAGOON[f];
  const c = mk(64, 64), g = c.getContext('2d'), im = g.createImageData(64, 64), d = im.data, T2 = Math.PI * 2, a = f / 8 * T2;
  const pts = []; for (let i = 0; i < 24; i++) { const r = 1.5 + hash(i, 1, 501) * 1.8, ph = hash(i, 2, 501) * T2, dir = i % 2 ? 1 : -1; pts.push([hash(i, 3, 501) * 64 + Math.cos(a * dir + ph) * r, hash(i, 4, 501) * 64 + Math.sin(a * dir + ph) * r]); }
  const COL = [[72, 190, 200], [82, 199, 205], [104, 212, 214], [150, 230, 226]], BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of pts) { let dx = Math.abs(x + 0.5 - px) % 64, dy = Math.abs(y + 0.5 - py) % 64; dx = Math.min(dx, 64 - dx); dy = Math.min(dy, 64 - dy); const q = dx * dx + dy * dy; if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    const e = Math.sqrt(d2) - Math.sqrt(d1), dith = BY[((y & 3) << 2) | (x & 3)] / 16, band = Math.sin(T2 * (x + y) / 64 + a) * 0.5 + 0.5;
    const k = e < 0.45 && hash(x >> 2, y >> 2, 503 + f) < 0.55 ? 3 : e < 1.1 ? 2 : (band * 0.6 + dith * 0.5 > 0.72 ? 1 : 0), col = COL[k], o = (y * 64 + x) * 4;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return (LAGOON[f] = c);
}
const LAVA = [];
export function lavaTile(f) {
  if (LAVA[f]) return LAVA[f];
  const c = mk(32, 32), g = c.getContext('2d'); g.fillStyle = '#e8541e'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#ff8a2a'; for (let i = 0; i < 6; i++) { const x = (i * 13 + f * 2) % 32, y = (i * 7 + f) % 32; g.fillRect(x, y, 6, 2); }
  g.fillStyle = '#ffd25a'; for (let i = 0; i < 3; i++) g.fillRect((i * 17 + f * 3) % 32, (i * 11 + 5) % 32, 2, 1);
  return (LAVA[f] = c);
}
// Welche BlockCraft-Böden bekommen eine DS-Kachel
const GMAP = { 1: 'grass', 476: 'grass_deep', 477: 'grass', 478: 'autumn', 479: 'forest', 140: 'mystic', 159: 'snow', 246: 'snow', 255: 'snow', 10: 'sand', 400: 'desert',
  6: 'dirt', 518: 'mud', 2: 'stone', 3: 'stone', 148: 'stone', 149: 'stone', 150: 'deep', 151: 'deep', 152: 'night', 13: 'basalt', 14: 'basalt', 19: 'ash', 101: 'brick', 147: 'mossbrick',
  9: 'plank', 670: 'jungle', 671: 'dirt', 6252: 'forest', 29: 'path', 406: 'desert', 104: 'paper' };
export const GKIND = GMAP;
export function setGroundKind(id, kind) { GMAP[id] = kind; }
/** 32×32-Bodenbild für einen Boden-Block an (x, y) */
export function floorImg(id, x, y, t) {
  if (id === DB.ids.water) return waterTile(((t * 2 + (x + y) * 0.3) | 0) & 3, false);
  if (id === DB.ids.lava) return lavaTile((t * 3 | 0) & 3);
  // Böden zeigen die BlockCraft-Kachel (16×16, doppelt) – Gras, Erde, Stein, Sand … wie im Hauptspiel
  if (WRTEX[id] != null && ART.wrTex) return wrTexTile(WRTEX[id], x, y);
  const b = block(id); if (!b) return groundTile('dirt', 0);
  return scaled(b.tl[0]);
}
// Ausschnitt (x&7, y&7) einer 256er-Textur → die Textur läuft über 8×8 Felder durch
const WRT = new Map();
export function wrTexTile(i, x, y) { const k = i * 64 + (x & 7) + (y & 7) * 8; let c = WRT.get(k); if (c) return c; c = mk(32, 32); c.getContext('2d').drawImage(ART.wrTex, i * 256 + (x & 7) * 32, (y & 7) * 32, 32, 32, 0, 0, 32, 32); WRT.set(k, c); return c; }
const SC = new Map();
export function scaled(t) { let c = SC.get(t); if (c) return c; c = mk(32, 32); c.getContext('2d').drawImage(bcTile(t), 0, 0, 32, 32); SC.set(t, c); return c; }

// ---------------------------------------------------------------- Blöcke als Klötze (Oberseite + Vorderseite)
const CUBE = new Map();
function shade(c, f, add = 0) { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) { a[i] = Math.min(255, a[i] * f + add); a[i + 1] = Math.min(255, a[i + 1] * f + add); a[i + 2] = Math.min(255, a[i + 2] * f + add * 1.1); } g.putImageData(d, 0, 0); return c; }
export function cubeImg(id) {
  let c = CUBE.get(id); if (c) return c;
  const b = block(id); c = mk(32, 32 + WALLH); const g = c.getContext('2d');
  if (!b) return c;
  const top = GMAP[id] && /grass|forest|jungle|autumn|cherry|mystic|snow|sand|desert|dirt|mud/.test(GMAP[id]) ? groundTile(GMAP[id], 0) : scaled(b.tl[0]);
  g.drawImage(top, 0, 0);
  // Vorderseite: Seitenkachel auf halbe Höhe gestaucht, abgedunkelt
  const f = mk(32, WALLH); f.getContext('2d').drawImage(bcTile(b.tl[1] ?? b.tl[0]), 0, 0, 16, 16, 0, 0, 32, WALLH); shade(f, 0.74);
  g.drawImage(f, 0, 32);
  // Kanten: helle Oberkante, dunkle Linie Ober/Vorderseite, dunkler Fuß
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 0, 32, 2); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 2, 2, 30);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(30, 2, 2, 30);
  g.fillStyle = 'rgba(20,16,34,.55)'; g.fillRect(0, 32, 32, 1);
  g.fillStyle = 'rgba(20,16,34,.35)'; g.fillRect(0, 32 + WALLH - 2, 32, 2);
  if (b.gl) { const d = g.getImageData(0, 0, 32, 48); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.min(d.data[i], 150); g.putImageData(d, 0, 0); }
  CUBE.set(id, c); return c;
}
// Flaches Objekt (Pflanze, Fackel, Modell): BlockCraft-Sprite-Kachel oder Icon
const SPRC = new Map();
export function spriteImg(id) {
  let c = SPRC.get(id); if (c) return c;
  const b = block(id);
  if (b && b.sp !== undefined) { c = scaled(b.sp); }
  else { c = mk(32, 32); const ip = iconPos(id); if (ip) c.getContext('2d').drawImage(ART.icons, ip[0], ip[1], 32, 32, 0, 0, 32, 32); }
  SPRC.set(id, c); return c;
}
export const isSpriteBlock = id => { const b = block(id); return !!b && (b.ns || b.md || b.sp !== undefined || b.door); };

// ---------------------------------------------------------------- Bäume: Stamm + Krone
const CAN = new Map(), TRUNK = new Map();
const CONIFER = new Set([249, 248, 6030, 6031, 4193, 8311]);
export function trunkImg(logId) {
  let c = TRUNK.get(logId); if (c) return c;
  const b = block(logId); c = mk(16, 34); const g = c.getContext('2d');
  if (b) g.drawImage(bcTile(b.tl[1] ?? b.tl[0]), 2, 0, 12, 16, 1, 0, 14, 34);
  shade(c, 0.95); g.fillStyle = 'rgba(30,20,20,.55)'; g.fillRect(0, 0, 1, 34); g.fillRect(15, 0, 1, 34); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(1, 0, 2, 34);
  TRUNK.set(logId, c); return c;
}
export function canopyImg(leafId, variant = 0) {
  const key = leafId * 4 + variant; let c = CAN.get(key); if (c) return c;
  const b = block(leafId), tex = b ? scaled(b.tl[0]) : groundTile('forest', 0);
  const W = 84, H = 84; c = mk(W, H); const g = c.getContext('2d');
  const mask = mk(W, H), mg = mask.getContext('2d'); mg.fillStyle = '#fff';
  const conifer = CONIFER.has(leafId);
  if (conifer) {
    for (let i = 0; i < 4; i++) { const w = 22 + i * 9, y = 4 + i * 17; mg.beginPath(); mg.moveTo(W / 2, y); mg.lineTo(W / 2 + w, y + 26); mg.lineTo(W / 2 - w, y + 26); mg.closePath(); mg.fill(); }
  } else {
    const R = [[42, 50, 28], [26, 46, 18], [58, 46, 18], [36, 28, 20], [52, 30, 17], [42, 62, 20]];
    for (const [x, y, r] of R) { mg.beginPath(); mg.arc(x + (hash(variant, x) - 0.5) * 4, y, r, 0, 7); mg.fill(); }
  }
  // Pixelkanten: Maske hart machen
  const md = mg.getImageData(0, 0, W, H); for (let i = 3; i < md.data.length; i += 4) md.data[i] = md.data[i] > 128 ? 255 : 0; mg.putImageData(md, 0, 0);
  for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) g.drawImage(tex, x, y);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'source-over';
  // Licht von links oben, Schatten unten
  const d = g.getImageData(0, 0, W, H), a = d.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (!a[i + 3]) continue;
    const up = y > 2 && a[((y - 3) * W + x) * 4 + 3] === 0, dn = y < H - 3 && a[((y + 3) * W + x) * 4 + 3] === 0;
    const f = up ? 1.25 : dn ? 0.68 : 1 - (y / H) * 0.22 + (1 - x / W) * 0.06;
    a[i] = Math.min(255, a[i] * f); a[i + 1] = Math.min(255, a[i + 1] * f); a[i + 2] = Math.min(255, a[i + 2] * f);
  }
  // dunkle Kontur in Eigenfarbe
  const out = new Uint8ClampedArray(a);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (a[i + 3]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = (Y * W + X) * 4; if (a[j + 3]) { out[i] = a[j] * 0.35; out[i + 1] = a[j + 1] * 0.4; out[i + 2] = a[j + 2] * 0.45; out[i + 3] = 255; break; } }
  }
  d.data.set(out); g.putImageData(d, 0, 0);
  CAN.set(key, c); return c;
}

// ---------------------------------------------------------------- Sprite-Bögen
export function sheetCell(name, idx) {
  const im = ART.sheets[name], m = ART.meta[name]; if (!im || !m) return null;
  const cx = (idx % m.cols) * m.cw, cy = Math.floor(idx / m.cols) * m.ch, bb = m.meta[idx] || [0, 0, m.cw - 1, m.ch - 1];
  return { im, sx: cx, sy: cy, w: m.cw, h: m.ch, bb };
}
// Echter Fußpunkt: unterste Reihe mit kräftig deckenden Pixeln (halbdurchsichtige Schatten/Schleier und Einzelpixel der KI-Bögen zählen nicht)
const FOOT = new Map(), SDATA = new Map();
export function footOf(name, idx, c) {
  const k = name + ':' + idx; let f = FOOT.get(k); if (f != null) return f;
  let D = SDATA.get(name); if (!D) { const im = c.im, cv = mk(im.width, im.height), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); D = { d: g.getImageData(0, 0, im.width, im.height).data, w: im.width }; SDATA.set(name, D); }
  const [x0, y0, x1, y1] = c.bb, need = Math.max(2, Math.round((x1 - x0 + 1) * 0.06)); f = y1 + 1;
  for (let y = y1; y >= y0; y--) { let n = 0; for (let x = x0; x <= x1; x++) if (D.d[((c.sy + y) * D.w + c.sx + x) * 4 + 3] > 170) n++; if (n >= need) { f = y + 1; break; } }
  FOOT.set(k, f); return f;
}
/** Zelle so zeichnen, dass ihr Fußpunkt (Mitte der untersten Pixelreihe) bei (x, y) liegt */
export function drawCell(g, name, idx, x, y, o = {}) {
  const c = sheetCell(name, idx); if (!c) return;
  const s = o.scale || 1, foot = footOf(name, idx, c), mid = o.mid ?? (c.bb[0] + c.bb[2] + 1) / 2;
  g.save(); g.translate(Math.round(x), Math.round(y));
  if (o.skew) g.transform(1, 0, -o.skew, 1, 0, 0);
  if (o.flip) g.scale(-1, 1);
  if (o.sx || o.sy) g.scale(o.sx || 1, o.sy || 1);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.sketch) g.drawImage(sketchOf(name, idx, c), 0, 0, c.w, c.h, Math.round(-mid * s), Math.round(-foot * s), c.w * s, c.h * s);
  else g.drawImage(c.im, c.sx, c.sy, c.w, c.h, Math.round(-mid * s), Math.round(-foot * s), c.w * s, c.h * s);
  if (o.flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = o.flash; g.fillRect(-mid * s, -foot * s, c.w * s, c.h * s); }
  g.restore();
}
// Bleistift-Skizze einer Zelle (Skizzenreich): Papierfüllung, Graphit-Kontur, innere Linien an Farbkanten, Schraffur in dunklen Flächen
const SKC = new Map();
function sketchOf(name, idx, c) {
  const k = name + ':' + idx; let s = SKC.get(k); if (s) return s;
  const Wd = c.w, Ht = c.h; s = mk(Wd, Ht); const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(c.im, c.sx, c.sy, Wd, Ht, 0, 0, Wd, Ht);
  const d = g.getImageData(0, 0, Wd, Ht), a = d.data, o = new Uint8ClampedArray(a.length);
  const A = (x, y) => x >= 0 && y >= 0 && x < Wd && y < Ht && a[(y * Wd + x) * 4 + 3] > 110;
  const Lu = (x, y) => { const i = (y * Wd + x) * 4; return (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255; };
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
    if (!A(x, y)) continue; const i = (y * Wd + x) * 4, l = Lu(x, y); let col;
    if (!A(x + 1, y) || !A(x - 1, y) || !A(x, y + 1) || !A(x, y - 1)) col = [58, 54, 50, 255];
    else if ((A(x + 1, y) && Math.abs(Lu(x + 1, y) - l) > 0.2) || (A(x, y + 1) && Math.abs(Lu(x, y + 1) - l) > 0.2)) col = [112, 106, 98, 230];
    else if (l < 0.32 && (x + y) % 3 === 0) col = [132, 126, 116, 215];
    else if (l < 0.5 && (x - y + 600) % 4 === 0) col = [158, 152, 142, 200];
    else col = [250, 247, 239, 225];
    o[i] = col[0]; o[i + 1] = col[1]; o[i + 2] = col[2]; o[i + 3] = col[3];
  }
  d.data.set(o); g.putImageData(d, 0, 0); SKC.set(k, s); return s;
}
export function cellBox(name, idx) { const c = sheetCell(name, idx); if (!c) return [24, 40]; return [c.bb[2] - c.bb[0] + 1, c.bb[3] - c.bb[1] + 1]; }
// Weiß blitzende Kopie einer Zelle (Treffer)
const FLASH = new Map();
export function flashCell(name, idx) {
  const k = name + idx; let c = FLASH.get(k); if (c) return c;
  const s = sheetCell(name, idx); if (!s) return null; c = mk(s.w, s.h); const g = c.getContext('2d');
  g.drawImage(s.im, s.sx, s.sy, s.w, s.h, 0, 0, s.w, s.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, s.w, s.h);
  FLASH.set(k, c); return c;
}
export function propImg(id) { const i = PROPCELL[id]; return i == null ? null : Array.isArray(i) ? i : ['props', i]; }
export function isProp(id) { return isObj(id) && PROPCELL[id] != null; }
// Icon eines Items als 32er-Canvas (Inventar, Drops)
const ICC = new Map();
export const setIcon = (k, c) => ICC.set(k, c);
export function iconImg(k) {
  let c = ICC.get(k); if (c) return c; c = mk(32, 32); const ip = iconPos(k);
  if (ip) c.getContext('2d').drawImage(ART.icons, ip[0], ip[1], 32, 32, 0, 0, 32, 32);
  else if (isObj(k) && PROPCELL[k] != null) { const [sh, ci] = propImg(k), s = sheetCell(sh, ci); if (s) { const b = s.bb, w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, m = Math.max(w, h), sc = 30 / m; c.getContext('2d').drawImage(s.im, s.sx + b[0], s.sy + b[1], w, h, 16 - w * sc / 2, 31 - h * sc, w * sc, h * sc); } }
  else if (typeof k === 'string' && k.startsWith('hero:')) { const s = sheetCell('hero_' + k.slice(5), 0); if (s) c.getContext('2d').drawImage(s.im, s.sx + 8, s.sy, 48, 48, 0, 0, 32, 32); }
  ICC.set(k, c); return c;
}
