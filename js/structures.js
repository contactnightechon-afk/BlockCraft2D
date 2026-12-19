// Bauwerke der Welt: Völker (8 Zivilisationen), Rätselorte, Mystik, Kultlager, Tore, Dungeons in den Tiefen.
// Jedes Bauwerk: {type, x0,y0,w,h, put:[[x,y,floor|null,block|null,aux,height?]], ents:[…], puzzle?, name}
import { hash, mulberry } from './util.js';
import { OBJ, DECO } from './data.js';
import { bioInfo } from './landscape.js';
import { ID, surf, lootIdx, caveBiome, caveOpenAt, DEPTH, BIOMES } from './world.js';
import { realmStruct } from './realms.js';
import { isHeartCell, heartGroup, buildHeart } from './hearts.js';
import { cityCovers } from './cities.js';

export const SG = 56, DG = 72;
export const CIVS = {
  meadowfolk: { n: 'Wiesenvolk', place: 'Dorf', tech: 1, biomes: ['meadow', 'flowers', 'birch', 'forest', 'cherry', 'highland'], roles: ['elder', 'smith', 'baker', 'trader', 'farmer', 'guard', 'kid'],
    d: 'Fachwerk, Brunnen und Marktstände – das Volk der Wiesen lebt vom Feld und vom Handel.' },
  nomads: { n: 'Steppenvolk', place: 'Zeltlager', tech: 0, biomes: ['desert', 'savanna', 'highland'], roles: ['nomad', 'trader', 'seer', 'alchemist', 'nomad'],
    d: 'Runde Filzzelte, gewebte Bänder und Windglocken. Sie ziehen mit den Herden und weben unterwegs.' },
  frost: { n: 'Frostvolk', place: 'Siedlung', tech: 1, biomes: ['snow', 'taiga'], roles: ['hunter', 'fisher', 'elder', 'smith', 'hunter'],
    d: 'Schneehütten mit Eisfenstern und Kaminen. Zäh, still und gastfreundlich.' },
  woodfolk: { n: 'Hainvolk', place: 'Stelzendorf', tech: 0, biomes: ['jungle', 'swamp', 'shroom'], roles: ['farmer', 'alchemist', 'kid', 'seer', 'fisher'],
    d: 'Hütten aus Dschungelholz über Matsch und Wasser. Kräuterkundige und Pilzzüchter.' },
  clockwork: { n: 'Kupferbund', place: 'Stadt', tech: 3, biomes: ['mountain', 'autumn', 'taiga', 'forest', 'birch', 'highland'], roles: ['foreman', 'smith', 'scholar', 'knight', 'trader', 'guard', 'kid'],
    d: 'Ziegel, Kupfer, Laternen in Reih und Glied. Das fortschrittlichste Volk – Glocken, Uhren, Maschinen.' },
  painters: { n: 'Malervolk', place: 'Kolonie', tech: 2, biomes: ['wisteria', 'cherry', 'mystic', 'flowers'], roles: ['seer', 'scholar', 'priestess', 'kid', 'trader'],
    d: 'Bunte Wände, bemalte Steine. Sie sagen, die Welt sei ein Bild – und sie hüten seine Farben.' },
  stars: { n: 'Sternenorden', place: 'Tempel', tech: 2, biomes: ['mystic', 'mountain'], roles: ['priestess', 'priestess', 'scholar', 'knight'],
    d: 'Ein Orden, der nachts in den Himmel liest. Moosziegel, Altäre, Monolithen.' },
  // Phase B (Städte 3.0): neue Kulturen, gebaut vom Stadtplaner in cities.js
  stoneclan: { n: 'Felsclan', place: 'Lager', tech: 0, biomes: ['highland', 'savanna', 'taiga'], roles: ['hunter', 'elder', 'seer', 'hunter', 'kid'],
    d: 'Jäger und Steinklopfer der Hochebenen. Hütten aus Riesenstoßzähnen, ein Feuer in der Mitte, bemalte Steine am Weg.' },
  marble: { n: 'Marmorbund', place: 'Stadt', tech: 2, biomes: ['flowers', 'meadow', 'beach', 'cherry', 'wisteria'], roles: ['scholar', 'priestess', 'trader', 'baker', 'guard', 'kid'],
    d: 'Weißer Stein, Bronze und Terrakotta. Säulenhallen um einen Brunnenplatz, Mosaikböden und Olivengärten.' },
  frontier: { n: 'Staubgrund', place: 'Siedlung', tech: 2, biomes: ['savanna', 'desert'], roles: ['trader', 'smith', 'farmer', 'guard', 'baker', 'kid'],
    d: 'Bretterfassaden an einer staubigen Hauptstraße, ein Wasserturm, Windpumpen und Tränken vor jeder Tür.' },
  lightcity: { n: 'Lichtstadt', place: 'Stadt', tech: 4, biomes: ['highland', 'birch', 'meadow'], roles: ['scholar', 'foreman', 'trader', 'scholar', 'kid'],
    d: 'Weiße Paneele, Glas und kühle Lichtlinien. Gärten wachsen in Türmen, und kleine Helfer surren durch die Gassen.' },
  void: { n: 'Kult der Leere', place: 'Lager', tech: 2, biomes: ['basalt', 'swamp'], roles: [], hostile: 1,
    d: 'Sie wollen die Welt übermalen. Schwarze Banner, Obsidian, und niemand kommt freiwillig zurück.' },
};
const RAINBOW = [64, 68, 72, 76, 80, 84, 88, 92, 32, 36, 40, 44, 48, 52, 56, 60];
const VN = {
  meadowfolk: [['Lind', 'Moos', 'Kiesel', 'Sonnen', 'Weiden', 'Quell', 'Klee'], ['hain', 'au', 'feld', 'hof', 'bach', 'furt']],
  nomads: [['Sar', 'Ka', 'Mir', 'Tal', 'Zeh', 'Ush'], ['abad', 'ir', 'ani', 'esh', 'umar']],
  frost: [['Eis', 'Frost', 'Weiß', 'Kalt', 'Nord', 'Firn'], ['heim', 'wacht', 'hold', 'stein', 'kamm']],
  woodfolk: [['Ranken', 'Farn', 'Lianen', 'Pilz', 'Nebel', 'Moor'], ['nest', 'grund', 'steg', 'hang', 'loch']],
  clockwork: [['Kupfer', 'Zahn', 'Messing', 'Ambos', 'Hammer', 'Glocken'], ['burg', 'stadt', 'werk', 'tor', 'feste']],
  painters: [['Pinsel', 'Ocker', 'Indigo', 'Zinnober', 'Lasur', 'Firnis'], ['tal', 'blick', 'hain', 'bogen', 'licht']],
  stars: [['Stern', 'Mond', 'Himmels', 'Licht', 'Nacht'], ['warte', 'kloster', 'zinne', 'thron']],
  void: [['Asch', 'Schatten', 'Leeren', 'Ruß', 'Grau'], ['nest', 'grube', 'kreis', 'mal']],
  stoneclan: [['Fels', 'Bären', 'Feuer', 'Speer', 'Hauer', 'Ocker'], ['stein', 'horst', 'grat', 'höhle', 'kuppe']],
  marble: [['Alba', 'Marmo', 'Lauro', 'Oliva', 'Aurea', 'Thala'], ['polis', 'nea', 'ion', 'thea', 'nia']],
  frontier: [['Staub', 'Kaktus', 'Rost', 'Kupfer', 'Trocken', 'Sonnen'], ['grund', 'brunn', 'kreuz', 'gulch', 'furt']],
  lightcity: [['Lumen', 'Astra', 'Nova', 'Kristall', 'Helio', 'Prisma'], ['stadt', 'feld', 'heim', 'punkt', 'tor']],
};
const nm = (civ, rng) => { const [a, b] = VN[civ] || VN.meadowfolk; return a[(rng() * a.length) | 0] + b[(rng() * b.length) | 0]; };
export const civName = nm;

function flatArea(x0, y0, w, h) {
  const o = surf(x0 + (w >> 1), y0 + (h >> 1)); if (o.water || o.bi === 'mountain' || o.bi === 'ocean') return null;
  for (let y = y0 - 1; y <= y0 + h; y += 2) for (let x = x0 - 1; x <= x0 + w; x += 2) { const q = surf(x, y); if (q.h !== o.h || q.water) return null; }
  return o;
}
const pick = (a, rng) => a[(rng() * a.length) | 0];
// ---------------------------------------------------------------- Umgebung eines Ortes (1.0): nie nackt in einer Lichtung
// Zugangsweg mit Wegmarke, Rahmen aus thematischen Teilen, Bewuchs aus den Pflanzen des Bioms, Spuren (Knochen, Kisten, Notizen).
// Nur auf gleicher Höhe und trockenem Grund; belegte Felder bleiben unangetastet.
const DRESS = {
  ruin: { path: 'gravel', frame: ['PILLAR', 'mossBoulder', 'mossCobble', 'PILLAR', 'stump'], extra: ['bones', 'CRATE', 'fernF'], mark: 'stoneLantern' },
  dungeon: { path: 'gravel', frame: ['torch', 'bones', 'skull', 'boulder', 'torch'], extra: ['BANNER', 'pebbles'], mark: 'LAMP' },
  waypoint: { path: 'gravel', frame: ['stoneLantern', 'flowers', 'flowers'], extra: ['bench'], mark: 'SIGN' },
  camp: { path: 'dirt', frame: ['logF', 'firewood', 'stump', 'cart'], extra: ['berryBush', 'hay'], mark: 'SIGN' },
  field: { path: 'gravel', frame: ['hay', 'scarecrow', 'trough'], extra: ['flowers'], mark: 'SIGN' },
  runes: { path: 'gravel', frame: ['mossBoulder', 'runeCube', 'mossBoulder', 'stoneLantern'], extra: ['glowMossF', 'flowers'], mark: 'stoneLantern' },
  levers: { path: 'gravel', frame: ['PILLAR', 'mossCobble', 'boulder'], extra: ['pebbles', 'bones'], mark: 'stoneLantern' },
  plates: { path: 'bricks', frame: ['PILLAR', 'boulder', 'PILLAR'], extra: ['pebbles'], mark: 'stoneLantern' },
  bells: { path: 'planks', frame: ['stoneLantern', 'bench', 'flowers'], extra: ['flowerBush'], mark: 'SIGN' },
  eshrine: { path: 'gravel', frame: ['stoneLantern', 'PILLAR', 'flowers'], extra: ['flowers'], mark: 'stoneLantern' },
  grove: { path: 'mossGrass', frame: ['glowShroomF', 'shroomTB', 'glowMossF'], extra: ['fernF'], mark: 'glowShroomF' },
  sundial: { path: 'sstone', frame: ['PILLAR', 'boulder', 'skull'], extra: ['deadShrub'], mark: 'stoneLantern' },
  meteor: { path: null, frame: ['obsidianShard', 'pebbles', 'CRYSTAL'], extra: ['pebbles'], mark: null },
  staraltar: { path: 'mossBricks', frame: ['stoneLantern', 'runeCube', 'BRAZIER'], extra: ['flowers'], mark: 'stoneLantern' },
  paint: { path: 'gravel', frame: ['easel', 'paintSplash', 'flowers', 'paintSplash'], extra: ['flowers'], mark: 'SIGN' },
  cult: { path: 'gravel', frame: ['obsidianShard', 'BANNER', 'bones', 'skull'], extra: ['deadShrub'], mark: 'BANNER' },
  totem: { path: 'dirt', frame: ['skull', 'firewood', 'deadShrub'], extra: ['flowers'], mark: null },
  heart: { path: 'gravel', frame: ['stoneLantern', 'flowers', 'PILLAR', 'flowers', 'boulder'], extra: ['bench', 'flowers', 'flowers'], mark: 'stoneLantern' },
  gate: { path: 'night', frame: ['PILLAR', 'runeCube', 'obsidianShard'], extra: ['flowers'], mark: 'BRAZIER' },
};
const ELFL = [['tulipO', 'poppy'], ['cornflower', 'hydrangea'], ['lavender', 'cornflower'], ['fernF', 'glowMossF']];
function dress(st, cx, cy, bi, rng, put) {
  const T = DRESS[st.type]; if (!T) return;
  const B = bioInfo(bi) || bioInfo('meadow'), h0 = surf(cx, cy).h, used = new Set(st.put.map(([x, y]) => x + ',' + y));
  const ok = (x, y) => { if (used.has(x + ',' + y)) return false; const q = surf(x, y); return !q.water && q.h === h0 && surf(x, y - 1).h === h0; };
  const flowers = st.el != null ? ELFL[st.el] : B.flowers;
  const obj = k => k === 'flowers' ? DECO[pick(flowers, rng)] || 0 : OBJ[k] || DECO[k] || ID[k] || 0;
  const add = (x, y, f, k) => { if (!ok(x, y)) return false; const b = k ? obj(k) : null; if (k && !b) return false; used.add(x + ',' + y); put(x, y, f, b, 0); return true; };
  // 0) ausgefranster Rand: der Boden des Platzes läuft in Flecken aus statt mit harter Kante
  const pads = st.put.filter(q => q[2]); const fl = new Set(pads.map(([x, y]) => x + ',' + y));
  for (const [x, y, f] of pads) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (fl.has(nx + ',' + ny) || used.has(nx + ',' + ny)) continue; if (rng() < 0.32 && ok(nx, ny)) { fl.add(nx + ',' + ny); used.add(nx + ',' + ny); put(nx, ny, f, null, 0); } }
  // weiteste belegte Entfernung = Rand des Ortes
  let R0 = 2; for (const [x, y] of st.put) R0 = Math.max(R0, Math.round(Math.hypot(x - cx, y - cy))); R0 = Math.min(R0, 5);
  // 1) Zugangsweg (Richtung aus der Lage), am Ende eine Wegmarke
  const ang = st.pathAng ?? rng() * 6.283, len = 3 + ((rng() * 3) | 0); let lx = cx, ly = cy;
  if (T.path && ID[T.path]) for (let i = R0 + 1; i <= R0 + len; i++) { const x = Math.round(cx + Math.cos(ang) * i), y = Math.round(cy + Math.sin(ang) * i); if (!ok(x, y)) break; used.add(x + ',' + y); put(x, y, ID[T.path], 0, 0); lx = x; ly = y;
    const sx = Math.round(x - Math.sin(ang)), sy = Math.round(y + Math.cos(ang)); if (rng() < 0.5 && ok(sx, sy)) { used.add(sx + ',' + sy); put(sx, sy, ID[T.path], 0, 0); } }
  if (T.mark && (lx !== cx || ly !== cy)) add(Math.round(lx - Math.sin(ang) * 1.5), Math.round(ly + Math.cos(ang) * 1.5), null, T.mark);
  // 2) Rahmen: Teile auf einem lockeren Ring, Lücke am Weg
  const n = 5 + ((rng() * 4) | 0);
  for (let i = 0; i < n; i++) { const a = ang + 0.7 + i / n * 4.9 + (rng() - 0.5) * 0.3, r = R0 + 1.5 + rng() * 1.2; add(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.9), null, T.frame[i % T.frame.length]); }
  // 3) Bewuchs: Blumen/Farne des Bioms in Büscheln am Rand, dichter auf der wegabgewandten Seite
  for (let i = 0; i < 26; i++) { const a = ang + Math.PI + (rng() - 0.5) * 4.2, r = R0 + 2 + rng() * 3.5; add(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), null, rng() < 0.65 ? 'flowers' : pick(B.foot, rng)); }
  // 4) Spuren
  for (const k of T.extra) if (rng() < 0.7) { const a = rng() * 6.283, r = R0 + 1 + rng() * 2; add(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), null, k); }
  // Kasten des Bauwerks wächst mit (Prägung und Bewuchs-Sperre)
  const ext = R0 + 7, x1 = Math.max(st.x0 + st.w, cx + ext + 1), y1 = Math.max(st.y0 + st.h, cy + ext + 1); st.x0 = Math.min(st.x0, cx - ext); st.y0 = Math.min(st.y0, cy - ext); st.w = x1 - st.x0; st.h = y1 - st.y0;
}

// ---------------------------------------------------------------- Oberwelt
export function surfStruct(gx, gy, r, rng) {
  const cx = gx * SG + 8 + ((rng() * (SG - 30)) | 0), cy = gy * SG + 8 + ((rng() * (SG - 30)) | 0), near = Math.hypot(cx, cy);
  if (cityCovers(cx, cy, 14)) return null; // Siedlungen (cities.js) haben Vorrang
  // Biom-Herz: einmal je 4×4 Zellen, sucht in der Zelle einen flachen Platz (hearts.js)
  if (near > 110 && isHeartCell(gx, gy)) for (let t = 0; t < 8; t++) {
    const hx = gx * SG + 10 + ((rng() * (SG - 20)) | 0), hy = gy * SG + 14 + ((rng() * (SG - 24)) | 0), o = flatArea(hx - 6, hy - 11, 13, 19);
    if (!o || !heartGroup(o.bi) || cityCovers(hx, hy, 12)) continue;
    const P2 = [], hs = { L: 0, id: `0:${gx}:${gy}`, put: P2, ents: [], bi: o.bi, gx, gy }, put2 = (x, y, f, b, a, h) => P2.push([x, y, f, b, a, h]);
    buildHeart(hs, hx, hy, o.bi, rng, put2); hs.pathAng = Math.PI / 2; dress(hs, hx, hy + 4, o.bi, rng, put2); return hs;
  }
  const P = [], st = { x0: cx - 5, y0: cy - 5, w: 11, h: 11, put: P, ents: [], L: 0, id: `0:${gx}:${gy}` };
  const put = (x, y, f, b, a, h) => P.push([x, y, f, b, a, h]);
  // Dörfer (größer, brauchen flachen Platz)
  // Dörfer und Städte baut jetzt der Stadtplaner (cities.js); die alte Zelle bleibt leer
  if (r < 0.15) return null;
  const o = flatArea(cx - 4, cy - 4, 9, 9); if (!o) return null;
  st.bi = o.bi; const bi = o.bi;
  const W = [];
  const add = (t, w) => W.push([t, w]);
  add('ruin', 10); add('dungeon', 9); add('waypoint', 8); add('camp', 6); add('runes', 7); add('levers', 6); add('plates', 5); add('bells', 4);
  add('eshrine', 7); add('field', bi === 'meadow' || bi === 'flowers' || bi === 'savanna' ? 8 : 2);
  if (bi === 'mystic' || bi === 'forest' || bi === 'swamp' || bi === 'wisteria') add('grove', 7);
  if (bi === 'desert' || bi === 'savanna' || bi === 'mountain') add('sundial', 5);
  if (bi !== 'swamp') add('meteor', 2);
  if (bi === 'mystic' || bi === 'mountain' || bi === 'snow') add('staraltar', 5);
  if (bi === 'cherry' || bi === 'wisteria' || bi === 'flowers' || bi === 'mystic') add('paint', 6);
  if (bi === 'basalt' || bi === 'swamp') add('cult', 12);
  if (bi === 'savanna' || bi === 'desert') add('totem', 5);
  add('gate', near > 400 ? 3 : 0);
  if (near < 60) { W.length = 0; add('waypoint', 3); add('field', 3); add('runes', 2); add('camp', 2); }
  let tot = W.reduce((a, b) => a + b[1], 0), q = rng() * tot * 1.25, type = null;
  for (const [t, w] of W) { if (q < w) { type = t; break; } q -= w; } if (!type) return null;
  st.type = type;
  const floorPad = (rr, f) => { for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr + 1) put(cx + x, cy + y, f, 0, 0); };
  // Rätselplätze „fast zugewachsen“ (Musterbogen 17.12.2026, Variante C): statt gepflastertem Platz nur einzelne alte Platten in dichtem
  // Klee und Gras, außen ein Pilzring. Alles davon ist begehbar; die Rätselteile kommen danach und ersetzen den Bewuchs an ihrer Stelle.
  // free = nur Bodenplatten (Schiebeblock-Rätsel: Blöcke lassen sich nicht auf Pflanzen schieben), Bewuchs erst außerhalb.
  // Boden = Grundboden des Bioms (deckt natürliche Pfützen zu, z. B. im Sumpf, die sonst Rätselteile einschließen würden).
  const overgrow = (rr, free) => {
    const dry = bi === 'desert' || bi === 'savanna' || bi === 'beach' || bi === 'basalt', cold = bi === 'snow' || bi === 'tundra' || bi === 'taiga';
    const low = dry ? ['hzDryGrass', 'deadShrub', 'hzDryGrass'] : cold ? ['iceGrassF', 'snowdropF'] : ['rzClover', 'rzClover', 'rzCloverF', 'rzGrass', 'rzGrass2', 'rzDaisy', 'rzButtercup', 'rzMix', 'rzFern', 'clover'];
    const g0 = BIOMES[bi]?.floor || ID.grass;
    for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) {
      if (x * x + y * y > rr * rr + 1) continue; const q = rng();
      if (free) { put(cx + x, cy + y, q < 0.4 ? ID.mossBricks : g0, 0, 0); continue; }
      put(cx + x, cy + y, g0, q < 0.3 ? DECO[pick(['rzSlab1', 'rzSlab2', 'rzSlab3', 'rzSlab4'], rng)] : q < 0.86 ? DECO[pick(low, rng)] : 0, 0);
    }
    const ro = rr + (free ? 1.6 : 1.3), n = 11 + ((rng() * 5) | 0);
    for (let i = 0; i < n; i++) { if (rng() < 0.18) continue; const a = i / n * 6.283 + rng() * 0.2, x = Math.round(cx + Math.cos(a) * ro), y = Math.round(cy + Math.sin(a) * ro);
      put(x, y, null, DECO[dry || cold ? pick(low, rng) : rng() < 0.75 ? 'rzShrooms' : 'rzAmanita'], 0); }
  };
  const plants = () => { for (let i = 0; i < 8; i++) { const a = rng() * 6.28, d = 3.5 + rng() * 2; put(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), null, pick([ID.bush, ID.fern, ID.tallGrass, ID.poppy, ID.mushroom], rng), 0); } };
  if (type === 'ruin') {
    const wall = bi === 'desert' ? ID.sstone : rng() < 0.5 ? ID.mossCobble : ID.mossBricks;
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const edge = Math.abs(x) === 3 || Math.abs(y) === 3; put(cx + x, cy + y, rng() < 0.7 ? ID.mossBricks : ID.gravel, edge && rng() < 0.65 && !(y === 3 && Math.abs(x) <= 1) ? wall : 0, 0); }
    put(cx, cy - 1, null, OBJ.CHEST_W, lootIdx(bi === 'desert' ? 'hut' : 'ruin')); put(cx - 2, cy + 2, null, OBJ.PILLAR); put(cx + 2, cy - 2, null, OBJ.STATUE); put(cx + 2, cy + 1, null, OBJ.CRATE);
    plants(); st.ents.push({ k: 'mob', pack: 1, x: cx, y: cy + 1 }); st.name = 'Verfallene Ruine';
  } else if (type === 'dungeon') {
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(cx + x, cy + y, ID.bricks, Math.abs(x) === 2 && Math.abs(y) === 2 ? ID.mossBricks : 0, 0);
    put(cx, cy, null, OBJ.STAIRS, 1); put(cx - 2, cy + 3, null, OBJ.LAMP); put(cx + 2, cy + 3, null, OBJ.LAMP); put(cx, cy - 2, null, OBJ.STATUE); put(cx - 1, cy - 2, null, OBJ.BANNER); put(cx + 1, cy - 2, null, OBJ.BANNER);
    plants(); st.name = 'Dungeon-Abstieg'; st.dungeon = 1;
  } else if (type === 'waypoint') {
    floorPad(1, ID.bricks); put(cx, cy, null, OBJ.WAYPOINT); put(cx - 2, cy + 1, null, OBJ.LAMP); put(cx + 2, cy - 1, null, OBJ.SIGN); st.name = 'Wegstein'; st.waypoint = 1;
  } else if (type === 'camp') {
    put(cx, cy, null, OBJ.CAMPFIRE); put(cx - 2, cy - 1, null, OBJ.TENT); put(cx + 2, cy + 1, null, OBJ.CHEST_W, lootIdx('camp')); put(cx + 1, cy - 2, null, OBJ.SIGN); put(cx - 1, cy + 2, null, OBJ.BARREL); put(cx + 2, cy - 1, null, OBJ.CRATE);
    st.name = 'Rastlager'; st.ents.push({ k: 'npc', x: cx + 1, y: cy + 1, civ: pickCiv(bi, rng), role: pick(['trader', 'nomad', 'hunter', 'scholar'], rng), wander: 1 });
  } else if (type === 'field') {
    const crop = pick([ID.wheat, ID.carrot, ID.pumpkin, ID.lavender, ID.sunflower], rng);
    for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) { const edge = Math.abs(x) === 4 || Math.abs(y) === 3; put(cx + x, cy + y, edge ? ID.gravel : y % 2 ? ID.water : ID.dirt, edge ? (rng() < 0.6 ? OBJ.FENCE : 0) : y % 2 ? 0 : crop, 0); }
    put(cx, cy + 3, ID.gravel, 0, 0); put(cx + 5, cy - 2, null, OBJ.BARREL); put(cx + 5, cy - 1, null, OBJ.CRATE);
    st.name = 'Feld'; st.ents.push({ k: 'npc', x: cx + 5, y: cy + 1, civ: 'meadowfolk', role: 'farmer' });
  } else if (type === 'runes') {
    overgrow(3); put(cx, cy, null, OBJ.MONOLITH);
    const n = 3 + ((rng() * 3) | 0), ang = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + 0.4; ang.push([Math.round(cx + Math.cos(a) * 3), Math.round(cy + Math.sin(a) * 3)]); }
    ang.forEach(([x, y]) => put(x, y, null, OBJ.RUNE, 0));
    const order = ang.map((_, i) => i).sort(() => rng() - 0.5);
    st.puzzle = { kind: 'runes', stones: ang, order, hint: [cx, cy], reward: [cx, cy + 2] }; st.name = 'Runenkreis'; plants();
  } else if (type === 'levers') {
    overgrow(3); const n = 3 + ((rng() * 2) | 0), want = []; for (let i = 0; i < n; i++) { put(cx - n + 1 + i * 2, cy, null, OBJ.LEVER, 0); want.push(rng() < 0.5 ? 1 : 0); }
    if (!want.some(v => v)) want[0] = 1;
    put(cx, cy - 2, null, OBJ.SIGN); put(cx, cy + 2, null, OBJ.DOOR, 0); put(cx - 1, cy + 2, null, ID.mossBricks); put(cx + 1, cy + 2, null, ID.mossBricks);
    // Truhe in einer geschlossenen Nische: nur durch die Tür erreichbar
    for (const [dx, dy] of [[-1, 3], [1, 3], [-1, 4], [0, 4], [1, 4]]) put(cx + dx, cy + dy, null, ID.mossBricks, 0);
    put(cx, cy + 3, null, OBJ.CHEST_G, lootIdx(pick(['shrine', 'grove', 'ruin'], rng)));
    st.puzzle = { kind: 'levers', levers: want.map((_, i) => [cx - n + 1 + i * 2, cy]), want, hint: [cx, cy - 2], door: [cx, cy + 2] }; st.name = 'Hebelsiegel';
  } else if (type === 'plates') {
    overgrow(3, true); const plates = [[cx - 2, cy - 1], [cx + 2, cy - 1]], pushes = [[cx - 1, cy + 1], [cx + 1, cy + 1]];
    plates.forEach(([x, y]) => put(x, y, null, OBJ.PLATE, 0)); pushes.forEach(([x, y]) => put(x, y, null, OBJ.PUSH, 0));
    put(cx, cy - 3, null, OBJ.DOOR, 0); put(cx - 1, cy - 3, null, ID.bricks); put(cx + 1, cy - 3, null, ID.bricks); put(cx, cy - 4, null, OBJ.CHEST_G, lootIdx('shrine'));
    for (const [dx, dy] of [[-1, -4], [1, -4], [-1, -5], [0, -5], [1, -5]]) put(cx + dx, cy + dy, null, ID.bricks, 0); // geschlossene Nische hinter der Tür
    st.puzzle = { kind: 'plates', plates, pushes, door: [cx, cy - 3] }; st.name = 'Plattenhalle';
  } else if (type === 'bells') {
    overgrow(3); const n = 3 + ((rng() * 2) | 0), bells = []; for (let i = 0; i < n; i++) { const p = [cx - n + 1 + i * 2, cy - 1]; bells.push(p); put(p[0], p[1], null, OBJ.BELL, i); }
    const order = bells.map((_, i) => i).sort(() => rng() - 0.5);
    put(cx, cy + 2, null, OBJ.SIGN); st.puzzle = { kind: 'bells', bells, order, hint: [cx, cy + 2], reward: [cx, cy + 1] }; st.name = 'Glockenspiel';
  } else if (type === 'eshrine') {
    const el = (rng() * 4) | 0; overgrow(2); put(cx, cy - 1, null, [OBJ.SH_FIRE, OBJ.SH_WATER, OBJ.SH_BOLT, OBJ.SH_NATURE][el]);
    put(cx - 2, cy - 2, null, OBJ.PILLAR); put(cx + 2, cy - 2, null, OBJ.PILLAR); plants();
    st.puzzle = { kind: 'element', el, at: [cx, cy - 1], reward: [cx, cy + 1] }; st.name = ['Glutschrein', 'Flutschrein', 'Blitzschrein', 'Moosschrein'][el]; st.el = el;
  } else if (type === 'grove') {
    floorPad(3, ID.mossGrass); put(cx, cy, null, OBJ.BIGSHROOM); put(cx - 2, cy + 1, null, OBJ.SAPLING); put(cx + 2, cy - 1, null, ID.glowShroom); put(cx + 1, cy + 2, null, ID.glowShroom2);
    for (let i = 0; i < 6; i++) put(cx - 3 + ((rng() * 7) | 0), cy - 3 + ((rng() * 7) | 0), null, pick([ID.fern, ID.glowShroom, ID.bluebell], rng), 0);
    st.name = 'Leuchthain'; st.ents.push({ k: 'mob', id: 'wisp', x: cx + 1, y: cy + 1 }); st.ents.push({ k: 'mob', id: 'firefly', x: cx - 1, y: cy - 1, passive: 1 });
    st.puzzle = { kind: 'spirit', at: [cx - 2, cy + 1] };
  } else if (type === 'sundial') {
    overgrow(2); put(cx, cy, null, OBJ.SUNDIAL); put(cx - 2, cy - 2, null, OBJ.PILLAR); // die Truhe steigt erst beim Lösen aus dem Boden (reward)
    const hour = [6, 9, 12, 15, 18][(rng() * 5) | 0]; st.puzzle = { kind: 'sundial', hour, at: [cx, cy], reward: [cx + 2, cy + 2] }; st.name = 'Sonnenuhr';
  } else if (type === 'meteor') {
    floorPad(3, ID.basaltF); floorPad(1, ID.obsidian); put(cx, cy, null, OBJ.METEOR); for (const [dx, dy] of [[-2, 1], [2, -1], [1, 2]]) put(cx + dx, cy + dy, null, OBJ.CRYSTAL); st.name = 'Einschlagkrater';
    st.ents.push({ k: 'mob', id: 'starsprite', x: cx + 2, y: cy + 2 });
  } else if (type === 'staraltar') {
    floorPad(2, ID.mossBricks); put(cx, cy, null, OBJ.STARALTAR); put(cx - 2, cy, null, OBJ.BRAZIER); put(cx + 2, cy, null, OBJ.BRAZIER);
    st.puzzle = { kind: 'night', at: [cx, cy], reward: [cx, cy + 2] }; st.name = 'Sternenaltar';
  } else if (type === 'paint') {
    floorPad(3, ID.g2); for (let i = 0; i < 4; i++) put(cx - 3 + i * 2, cy - 1 + (i % 2) * 2, null, OBJ.PAINTSTONE, i);
    for (let i = 0; i < 10; i++) put(cx - 3 + ((rng() * 7) | 0), cy - 3 + ((rng() * 7) | 0), pick(RAINBOW, rng), null, 0);
    st.name = 'Farbfeld'; st.lore = 1; st.puzzle = { kind: 'lore', at: [cx - 3, cy - 1] };
  } else if (type === 'cult') {
    floorPad(3, ID.night); put(cx, cy, null, OBJ.CAMPFIRE); put(cx - 2, cy - 2, null, OBJ.BANNER); put(cx + 2, cy - 2, null, OBJ.BANNER); put(cx + 2, cy + 1, null, OBJ.TENT);
    put(cx - 2, cy + 2, null, OBJ.CHEST_W, lootIdx('vkcamp')); put(cx - 3, cy, null, ID.obsidian); put(cx + 3, cy, null, ID.obsidian);
    st.name = 'Kultlager'; st.cult = 1; for (let i = 0; i < 3; i++) st.ents.push({ k: 'mob', id: i ? 'cultist' : 'voidwraith', x: cx - 1 + i, y: cy + 1 });
  } else if (type === 'totem') {
    put(cx, cy, null, OBJ.TOTEM); put(cx - 2, cy + 1, null, OBJ.CAMPFIRE); put(cx + 2, cy + 1, null, OBJ.TENT); put(cx + 1, cy - 2, null, OBJ.CAULDRON);
    st.name = 'Totemplatz'; st.ents.push({ k: 'npc', x: cx - 1, y: cy + 2, civ: 'nomads', role: 'seer' });
  } else if (type === 'gate') {
    const g = bi === 'beach' ? OBJ.GATE_WATER : bi === 'basalt' ? OBJ.GATE_BASALT : bi === 'mystic' || bi === 'mountain' ? OBJ.GATE_STAR : rng() < 0.5 ? OBJ.GATE_SKETCH : OBJ.GATE_STAR;
    floorPad(3, ID.night); put(cx, cy, null, g); put(cx - 2, cy + 1, null, OBJ.BRAZIER); put(cx + 2, cy + 1, null, OBJ.BRAZIER); put(cx - 3, cy - 2, null, OBJ.PILLAR); put(cx + 3, cy - 2, null, OBJ.PILLAR);
    st.name = { [OBJ.GATE_WATER]: 'Flutentor', [OBJ.GATE_BASALT]: 'Glutentor', [OBJ.GATE_STAR]: 'Sternentor', [OBJ.GATE_SKETCH]: 'Skizzentor' }[g]; st.gate = g;
  }
  dress(st, cx, cy, bi, rng, put);
  return st;
}
function pickCiv(bi, rng) { const c = Object.keys(CIVS).filter(k => CIVS[k].biomes.includes(bi) && k !== 'void'); return c.length ? pick(c, rng) : 'meadowfolk'; }


// Häuser nach Volk
function house(st, hx, hy, hw, hh, civ, rng) {
  const put = (x, y, f, b, a) => st.put.push([x, y, f, b, a]);
  const S = {
    meadowfolk: { wall: ID.planks, corner: ID.log, win: ID.glass, floor: ID.planks },
    frost: { wall: ID.psnow, corner: ID.fir, win: ID.ice, floor: ID.planks },
    woodfolk: { wall: ID.planks, corner: ID.jlog, win: 0, floor: ID.planks },
    clockwork: { wall: ID.bricks, corner: ID.copperB, win: ID.glass, floor: ID.bricks },
    painters: { wall: pick(RAINBOW, rng), corner: ID.planks, win: ID.glass, floor: ID.planks },
    stars: { wall: ID.mossBricks, corner: ID.bricks, win: ID.glass, floor: ID.mossBricks },
    void: { wall: ID.obsidian, corner: ID.night, win: 0, floor: ID.night },
    nomads: { wall: ID.sstone, corner: ID.sstone, win: 0, floor: ID.dsand },
  }[civ];
  for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) {
    const edge = x === hx || x === hx + hw - 1 || y === hy || y === hy + hh - 1, corner = (x === hx || x === hx + hw - 1) && (y === hy || y === hy + hh - 1);
    const door = y === hy + hh - 1 && x === hx + (hw >> 1);
    const win = S.win && !corner && edge && (y === hy + hh - 1) && (x === hx + 1 || x === hx + hw - 2);
    put(x, y, S.floor, door ? 0 : edge ? (corner ? S.corner : win ? S.win : S.wall) : 0, 0);
  }
  return { x: hx + (hw >> 1), y: hy + 1, door: [hx + (hw >> 1), hy + hh - 1] };
}
function buildSettlement(st, x0, y0, w, h, civ, rng) {
  const put = (x, y, f, b, a) => st.put.push([x, y, f, b, a]);
  const C = CIVS[civ], mx = x0 + (w >> 1), my = y0 + (h >> 1);
  const road = { meadowfolk: ID.gravel, nomads: ID.sand, frost: ID.psnow, woodfolk: ID.mud, clockwork: ID.bricks, painters: ID.g3, stars: ID.mossBricks, void: ID.ash }[civ] || ID.gravel;
  // Platz & Straßen
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const onRoad = Math.abs(x - mx) <= (civ === 'clockwork' ? 1 : 0) || Math.abs(y - my) <= (civ === 'clockwork' ? 1 : 0);
    put(x, y, onRoad ? road : null, 0, 0);
  }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(mx + x, my + y, civ === 'woodfolk' ? ID.planks : civ === 'frost' ? ID.psnow : ID.bricks, 0, 0);
  // Mitte: Wegstein + Wahrzeichen
  put(mx, my, null, OBJ.WAYPOINT, 0); st.waypoint = 1; st.wp = [mx, my];
  const land = { meadowfolk: OBJ.WELL, nomads: OBJ.TOTEM, frost: OBJ.HEARTH, woodfolk: OBJ.BIGSHROOM, clockwork: OBJ.BELL, painters: OBJ.PAINTSTONE, stars: OBJ.STARALTAR, void: OBJ.CAMPFIRE }[civ];
  put(mx, my - 2, null, land, 0);
  // Häuser bzw. Zelte in den Vierteln
  const spots = [[x0 + 1, y0 + 1], [x0 + w - 9, y0 + 1], [x0 + 1, y0 + h - 8], [x0 + w - 9, y0 + h - 8]];
  const roles = [...C.roles];
  spots.forEach(([hx, hy], n) => {
    if (civ === 'nomads' || civ === 'void') {
      put(hx + 3, hy + 3, null, OBJ.TENT, 0); put(hx + 1, hy + 4, null, OBJ.CRATE); put(hx + 5, hy + 4, null, civ === 'void' ? OBJ.BANNER : OBJ.CAULDRON); put(hx + 3, hy + 5, null, OBJ.CAMPFIRE);
      if (roles.length) st.ents.push({ k: 'npc', x: hx + 4, y: hy + 6, civ, role: roles.shift() });
      return;
    }
    const hs = house(st, hx, hy, 8, 6, civ, rng), role = roles.shift() || 'villager';
    // Einrichtung je Rolle
    const inside = (dx, dy, b) => put(hx + dx, hy + dy, null, b, 0);
    if (role === 'smith' || role === 'foreman') { inside(1, 1, OBJ.ANVIL); inside(2, 1, ID.furnace); inside(6, 1, ID.table); }
    else if (role === 'baker' || role === 'alchemist') { inside(1, 1, OBJ.CAULDRON); inside(6, 1, OBJ.BARREL); inside(6, 3, OBJ.HEARTH); }
    else if (role === 'scholar' || role === 'seer' || role === 'priestess') { inside(1, 1, OBJ.SHELF); inside(2, 1, OBJ.SHELF); inside(6, 1, OBJ.DESK); inside(5, 1, OBJ.CHAIR); }
    else { inside(1, 1, OBJ.BED); inside(6, 1, ID.chest); inside(6, 3, OBJ.POT); inside(3, 1, OBJ.DESK); }
    inside(4, 2, civ === 'frost' ? OBJ.HEARTH : ID.torch);
    st.ents.push({ k: 'npc', x: hs.x, y: hs.y + 2, civ, role });
    // vor der Tür
    put(hs.door[0] - 1, hs.door[1] + 1, null, civ === 'clockwork' ? OBJ.LAMP : pick([OBJ.POT, OBJ.BARREL, OBJ.CRATE, ID.poppy, ID.dandelion], rng), 0);
  });
  // Leben auf dem Platz
  const decor = {
    meadowfolk: [OBJ.STALL, OBJ.LAMP, OBJ.BANNER, OBJ.BARREL, OBJ.POT, OBJ.FENCE],
    nomads: [OBJ.STALL, OBJ.CAULDRON, OBJ.CRATE, OBJ.CAMPFIRE],
    frost: [OBJ.HEARTH, OBJ.BARREL, OBJ.CRATE, OBJ.LAMP],
    woodfolk: [OBJ.POT, OBJ.CAULDRON, OBJ.BIGSHROOM, OBJ.FENCE],
    clockwork: [OBJ.LAMP, OBJ.LAMP, OBJ.STALL, OBJ.ANVIL, OBJ.SUNDIAL, OBJ.BANNER],
    painters: [OBJ.PAINTSTONE, OBJ.BANNER, OBJ.POT, OBJ.STALL],
    stars: [OBJ.MONOLITH, OBJ.BRAZIER, OBJ.LAMP],
    void: [OBJ.BANNER, OBJ.BRAZIER],
  }[civ];
  const ring = [[-4, -1], [4, 1], [-4, 3], [4, -3], [-1, 4], [2, -4], [-6, 0], [6, 0]];
  ring.forEach(([dx, dy], i) => put(mx + dx, my + dy, null, decor[i % decor.length], 0));
  for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(mx + dx, my + dy, null, civ === 'clockwork' || civ === 'meadowfolk' ? OBJ.LAMP : ID.torch, 0);
  // Blumen und Gärten in Lücken
  // nur auf freiem, gewachsenem Boden: nie in Häuser, auf Wege oder auf schon belegte Felder
  const used = new Set(st.put.filter(q => q[2] != null || q[3] != null).map(q => q[0] + ',' + q[1]));
  for (let i = 0; i < 18; i++) { const x = x0 + ((rng() * w) | 0), y = y0 + ((rng() * h) | 0); if (Math.abs(x - mx) > 2 && Math.abs(y - my) > 2 && !used.has(x + ',' + y)) put(x, y, null, pick(civ === 'frost' ? [ID.snowdrop, ID.iceGrass] : civ === 'nomads' ? [ID.deadBush, ID.cactus[0]] : [ID.poppy, ID.dandelion, ID.cornflower, ID.tulipP, ID.bush, ID.tallGrass], rng), 0); }
  // Bewohner auf dem Platz + Haustiere
  const extra = civ === 'void' ? 0 : 3;
  for (let k = 0; k < extra; k++) st.ents.push({ k: 'npc', x: mx - 3 + k * 3, y: my + 1, civ, role: pick(['kid', 'villager', 'trader', 'guard'], rng), wander: 1 });
  if (civ === 'void') for (let k = 0; k < 4; k++) st.ents.push({ k: 'mob', id: k ? 'cultist' : 'necro', x: mx - 2 + k, y: my + 2 });
  else st.ents.push({ k: 'animal', x: mx + 6, y: my + 4, civ });
  st.name = st.name || nm(civ, rng);
}

// ---------------------------------------------------------------- Tiefen: Dungeons
const DN1 = ['Vergessene', 'Versunkene', 'Flüsternde', 'Brennende', 'Gefrorene', 'Kristallene', 'Verfluchte', 'Übermalte'];
const DN2 = ['Gruft', 'Hallen', 'Kammern', 'Mine', 'Bastion', 'Katakomben', 'Zitadelle', 'Tiefe'];
export function depthStruct(L, gx, gy, r, rng) {
  if (L >= 100) return realmStruct(L, gx, gy, rng); // Dimensionen: Kernstätten, Arena, Inseln mit Zweck (realms.js)
  if (r > 0.6) return caveRoom(L, gx, gy, rng);
  const rooms = [], x0 = gx * DG + 6, y0 = gy * DG + 6, P = [], put = (x, y, f, b, a) => P.push([x, y, f, b, a]);
  const n = 3 + ((rng() * 4) | 0), boss = L >= 1 && rng() < 0.5;
  for (let i = 0; i < n; i++) { const w = 7 + ((rng() * 6) | 0), h = 6 + ((rng() * 5) | 0); rooms.push({ x: x0 + ((rng() * (DG - 26)) | 0), y: y0 + ((rng() * (DG - 24)) | 0), w, h }); }
  if (boss) rooms.push({ x: x0 + 22, y: y0 + 22, w: 15, h: 13, boss: 1 });
  const wallB = L >= 3 ? ID.night : ID.bricks, wall2 = ID.mossBricks, floorB = L >= 3 ? ID.slate : ID.bricks;
  const carve = (x, y) => put(x, y, floorB, 0, 0);
  for (let i = 0; i + 1 < rooms.length; i++) { const a = rooms[i], b = rooms[i + 1]; let x = a.x + (a.w >> 1), y = a.y + (a.h >> 1); const tx = b.x + (b.w >> 1), ty = b.y + (b.h >> 1); while (x !== tx) { carve(x, y); carve(x, y + 1); x += Math.sign(tx - x); } while (y !== ty) { carve(x, y); carve(x + 1, y); y += Math.sign(ty - y); } }
  let doorAt = null; const levers = [];
  rooms.forEach((rm, i) => {
    for (let y = rm.y - 1; y <= rm.y + rm.h; y++) for (let x = rm.x - 1; x <= rm.x + rm.w; x++) {
      const edge = x === rm.x - 1 || y === rm.y - 1 || x === rm.x + rm.w || y === rm.y + rm.h;
      const gx2 = Math.abs(x - (rm.x + (rm.w >> 1))) <= 1 && (y === rm.y - 1 || y === rm.y + rm.h), gy2 = Math.abs(y - (rm.y + (rm.h >> 1))) <= 1 && (x === rm.x - 1 || x === rm.x + rm.w);
      put(x, y, floorB, edge && !(gx2 || gy2) ? (rng() < 0.25 ? wall2 : wallB) : 0, 0);
    }
    for (const [dx, dy] of [[0, 0], [rm.w - 1, 0], [0, rm.h - 1], [rm.w - 1, rm.h - 1]]) put(rm.x + dx, rm.y + dy, null, rm.boss ? OBJ.BRAZIER : ID.torch);
    if (rm.boss) {
      // Siegeltür: alle Eingänge zu, eine Tür; Hebel in den anderen Räumen öffnen sie
      for (let x = rm.x - 1; x <= rm.x + rm.w; x++) for (const y of [rm.y - 1, rm.y + rm.h]) put(x, y, floorB, wallB, 0);
      for (let y = rm.y - 1; y <= rm.y + rm.h; y++) for (const x of [rm.x - 1, rm.x + rm.w]) put(x, y, floorB, wallB, 0);
      doorAt = [rm.x + (rm.w >> 1), rm.y - 1]; put(doorAt[0], doorAt[1], floorB, OBJ.DOOR, 0);
      for (let y = rm.y - 6; y < rm.y - 1; y++) { carve(doorAt[0], y); }
      put(rm.x + (rm.w >> 1), rm.y + rm.h - 2, null, OBJ.CHEST_G, lootIdx(L >= 4 ? 'vkvault' : L >= 3 ? 'jgtemple' : L >= 2 ? 'crystal' : 'mine'));
      put(rm.x + 2, rm.y + rm.h - 2, null, OBJ.STAIRS, 1);
      put(rm.x + 1, rm.y + 1, null, OBJ.BANNER); put(rm.x + rm.w - 2, rm.y + 1, null, OBJ.BANNER);
    } else {
      if (i === 0) put(rm.x + 2, rm.y + 2, null, OBJ.CHEST_W, lootIdx(L >= 3 ? 'vkcamp' : 'mine'));
      else if (rng() < 0.55) put(rm.x + rm.w - 2, rm.y + rm.h - 2, null, OBJ.CHEST_W, lootIdx(pick(['cavecamp', 'forge', 'mine', 'crystal', 'frozen'], rng)));
      if (boss && levers.length < 3 && i > 0) { const lv = [rm.x + 1, rm.y + (rm.h >> 1)]; levers.push(lv); put(lv[0], lv[1], null, OBJ.LEVER, 0); }
      for (let k = 0; k < 3; k++) put(rm.x + 1 + ((rng() * (rm.w - 2)) | 0), rm.y + 1 + ((rng() * (rm.h - 2)) | 0), null, pick([OBJ.BARREL, OBJ.CRATE, ID.mushroom, OBJ.PILLAR, ID.caveMoss], rng), 0);
    }
  });
  if (boss && !levers.length) { const rm = rooms[0], lv = [rm.x + 1, rm.y + 1]; levers.push(lv); put(lv[0], lv[1], null, OBJ.LEVER, 0); }
  if (!boss) { const last = rooms[rooms.length - 1]; put(last.x + 1, last.y + last.h - 2, null, OBJ.STAIRS, 1); }
  const st = { type: 'dungeon', L, x0: x0 - 2, y0: y0 - 2, w: DG, h: DG, put: P, ents: [], rooms, boss, id: `${L}:${gx}:${gy}`,
    name: DN1[(hash(gx, gy, 5 + L) * DN1.length) | 0] + ' ' + DN2[(hash(gx, gy, 6 + L) * DN2.length) | 0] };
  if (boss) st.puzzle = { kind: 'dlevers', levers, want: levers.map(() => 1), door: doorAt };
  rooms.forEach(rm => st.ents.push(rm.boss ? { k: 'boss', x: rm.x + (rm.w >> 1), y: rm.y + (rm.h >> 1) } : { k: 'mob', pack: 1, x: rm.x + (rm.w >> 1), y: rm.y + (rm.h >> 1) }));
  return st;
}

// ---------------------------------------------------------------- Tiefen: Höhlenräume mit Aufgabe (1.0)
// Je Höhlenart ein Raum mit Zweck, mit Gängen ans Höhlennetz angeschlossen und immer mit Leiter nach oben (Abkürzung):
//   Felshöhle → Verschüttete Mine (Erzwand, Geröll, Bergmann), Moosgrotte → Grottensee (Insel mit Schatz),
//   Kristallgrotte → Kristallkammer (Runenrätsel), Frostkluft → Eiskluft (Plattenrätsel, Schatz hinter Eistür), Pilzkammern → Pilzgarten (Kräuterkundige).
const CAVEROOM = { 'Felshöhle': 'mine', 'Moosgrotte': 'lake', 'Kristallgrotte': 'crystal', 'Frostkluft': 'icecave', 'Pilzkammern': 'garden' };
const CRN = { mine: 'Verschüttete Mine', lake: 'Grottensee', crystal: 'Kristallkammer', icecave: 'Eiskluft', garden: 'Pilzgarten' };
function caveRoom(L, gx, gy, rng) {
  if (L < 1 || L > 5) return null;
  const cx = gx * DG + 18 + ((rng() * (DG - 36)) | 0), cy = gy * DG + 18 + ((rng() * (DG - 36)) | 0);
  const cb = caveBiome(L, cx, cy), type = rng() < 0.55 ? CAVEROOM[cb.n] || 'mine' : pick(['mine', 'lake', 'crystal', 'icecave', 'garden'], rng), D = DEPTH[L], floor = ID[D.floor] || ID.stone, rock = ID[D.rock[0]] || ID.stone;
  const P = [], put = (x, y, f, b, a) => P.push([x, y, f, b, a]), R = 6 + ((rng() * 2) | 0);
  const st = { type: 'cave_' + type, L, x0: cx - R - 24, y0: cy - R - 24, w: (R + 24) * 2 + 1, h: (R + 24) * 2 + 1, put: P, ents: [], id: `${L}:${gx}:${gy}`, name: CRN[type], cave: 1 };
  const room = new Set(), inR = (x, y) => room.has(x + ',' + y);
  const F0 = { lake: ID.mossGrass, garden: ID.mossGrass, icecave: ID.ice, crystal: floor, mine: floor }[type] || floor;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y * 1.15) + (hash(cx + x, cy + y, 7) - 0.5) * 1.2; if (d > R) continue; room.add((cx + x) + ',' + (cy + y)); put(cx + x, cy + y, F0, 0, 0); }
  // Gänge ans Höhlennetz (mindestens zwei Richtungen)
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => rng() - 0.5).slice(0, 2 + ((rng() * 2) | 0));
  for (const [dx, dy] of dirs) for (let i = R - 1; i <= R + 24; i++) { const x = cx + dx * i, y = cy + dy * i; put(x, y, floor, 0, 0); put(x + dy, y + dx, floor, 0, 0); if (i > R + 1 && caveOpenAt(L, x, y) && caveOpenAt(L, x + dx, y + dy)) break; }
  // Leiter nach oben am Rand + Laterne
  put(cx - R + 2, cy - 2, null, OBJ.LADDER, 0); put(cx - R + 2, cy, null, ID.torch, 0);
  const ring = (r, n, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rng() * 0.3, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.85); if (inR(x, y)) f(x, y, i); } };
  if (type === 'mine') {
    for (let x = -R + 1; x <= R - 1; x++) put(cx + x, cy, ID.planks, 0, 0); for (let y = -R + 1; y <= R - 1; y++) put(cx, cy + y, ID.planks, 0, 0);
    // Erzwand: eine Ader im Norden, sichtbar und lohnend
    const ore = ID[D.ores[0][0]] || ID.coal, ore2 = ID[D.ores[1]?.[0]] || ore;
    for (let x = -4; x <= 4; x++) for (let y = -R - 2; y <= -R + 1; y++) { const X = cx + x, Y = cy + y; if (inR(X, Y)) continue; put(X, Y, floor, hash(X, Y, 8) < 0.55 ? (hash(X, Y, 9) < 0.7 ? ore : ore2) : rock, 0); }
    // Geröll versperrt einen Gang halb
    for (let i = 0; i < 5; i++) { const [dx, dy] = dirs[0]; const x = cx + dx * (R + 2) + (dy ? i - 2 : 0), y = cy + dy * (R + 2) + (dx ? i - 2 : 0); if (rng() < 0.7) put(x, y, floor, rock, 0); }
    put(cx + 2, cy - 2, null, OBJ.CRATE, 0); put(cx + 3, cy - 2, null, OBJ.BARREL, 0); put(cx - 2, cy + 2, null, OBJ.CHEST_W, lootIdx('mine')); put(cx + 2, cy + 2, null, OBJ.CAMPFIRE, 0);
    ring(R - 1, 6, (x, y) => put(x, y, null, ID.torch, 0));
    st.ents.push({ k: 'npc', x: cx + 3, y: cy + 3, civ: 'clockwork', role: 'foreman' });
  } else if (type === 'lake') {
    for (const k of room) { const [x, y] = k.split(',').map(Number), d = Math.hypot(x - cx, (y - cy) * 1.15); if (d < R - 1.6 && d > 1.6) put(x, y, ID.water, 0, 0); }
    put(cx, cy, ID.mossGrass, OBJ.CHEST_G, lootIdx('grove')); put(cx + 1, cy, ID.mossGrass, ID.glowShroom || 0, 0); put(cx - 1, cy, ID.mossGrass, ID.glowShroom2 || ID.glowShroom || 0, 0);
    for (let i = 1; i < R - 1; i += 2) put(cx + i, cy + 1, ID.mossGrass, 0, 0); // Trittsteine
    ring(R - 0.6, 10, (x, y, i) => put(x, y, null, [ID.glowShroom, ID.fern, ID.glowShroom2][i % 3] || 0, 0));
  } else if (type === 'crystal') {
    ring(R - 1, 8, (x, y) => put(x, y, null, OBJ.CRYSTAL, 0));
    const stones = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.6, x = Math.round(cx + Math.cos(a) * 3), y = Math.round(cy + Math.sin(a) * 2.6); stones.push([x, y]); put(x, y, null, OBJ.RUNE, 0); }
    put(cx, cy, null, OBJ.MONOLITH, 0); st.puzzle = { kind: 'runes', stones, order: stones.map((_, i) => i).sort(() => rng() - 0.5), hint: [cx, cy], reward: [cx, cy + 2] };
  } else if (type === 'icecave') {
    // Schatz hinter einer Eistür im Norden, zwei Druckplatten öffnen sie
    for (let x = -2; x <= 2; x++) for (let y = -R - 3; y <= -R; y++) { const edge = Math.abs(x) === 2 || y === -R - 3; put(cx + x, cy + y, ID.ice, edge ? (ID.ice || rock) : 0, 0); }
    put(cx, cy - R, null, OBJ.DOOR, 0); put(cx, cy - R - 2, null, OBJ.CHEST_G, lootIdx('frozen'));
    const plates = [[cx - 3, cy - 1], [cx + 3, cy - 1]], pushes = [[cx - 2, cy + 2], [cx + 2, cy + 2]];
    plates.forEach(([x, y]) => put(x, y, null, OBJ.PLATE, 0)); pushes.forEach(([x, y]) => put(x, y, null, OBJ.PUSH, 0));
    st.puzzle = { kind: 'plates', plates, pushes, door: [cx, cy - R] };
    ring(R - 0.8, 7, (x, y) => put(x, y, null, ID.stalagD || ID.torch || 0, 0));
  } else {
    for (const [dx, dy] of [[-3, -2], [3, -1], [0, 3]]) put(cx + dx, cy + dy, null, OBJ.BIGSHROOM, 0);
    put(cx + 1, cy - 1, null, OBJ.CAULDRON, 0); put(cx - 1, cy + 1, null, OBJ.CHEST_W, lootIdx('grove'));
    ring(R - 1, 12, (x, y, i) => put(x, y, null, [ID.glowShroom, ID.mushroom, ID.glowShroom2, ID.fern][i % 4] || 0, 0));
    st.ents.push({ k: 'npc', x: cx, y: cy + 1, civ: 'woodfolk', role: 'alchemist', wander: 1 });
  }
  return st;
}
