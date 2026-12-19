// ---------- Pocket 1.0: Dimensionen mit Ziel ----------
// Jede Dimension hat denselben roten Faden, aber eigene Rätsel und Orte:
//   Ankunft mit Siegelaltar → drei Kernstätten (je ein Rätsel = ein Farbsiegel) → Herzarena mit Endboss → Dimension vollendet.
//   Dazwischen Inseln mit eigenem Zweck (Lager, Quellen, Galerien, Wracks …), über Pfade mit dem Netz verbunden statt verstreut.
// Skizzenreich (103): alles ist nur vorgezeichnet. Farbtöpfe malen Brücken über das leere Papier, Bäume, Truhen und die drei Meisterbilder aus.
//   Radierer (Spiegel/Gespenster) verwischen frische Farbe wieder, solange ein Meisterbild unfertig ist.
import { hash } from './util.js';
import { OBJ, DECO, DB } from './data.js';
import { W, ID, lootIdx, getB, getA, getF, setB, setA, setF, walkable } from './world.js';
import { DG } from './structures.js';
import { setIcon, mk } from './art.js';

export const SK = 0x8000; // Zusatz-Bit: „nur vorgezeichnet“ (Skizzenreich)
const SITES = [[40, 12], [-40, 14], [22, -44]], ARENA = [-24, -46], MAXC = 5;
const TH = {
  100: { n: 'Sternenmeer', floor: 'stSlab', pad: 'stGravel', wall: 'stStone', kinds: ['runes', 'bells', 'levers'], names: ['Sternbildkreis', 'Sphärenglocken', 'Kometenschleuse'], arena: 'Mondthron', boss: 'monarch',
    islets: ['meteor', 'staraltar', 'runecache'], light: OBJ.BRAZIER },
  101: { n: 'Wasserreich', floor: 'wrSand', pad: 'wrNacre', wall: 'wrReefB', kinds: ['bells', 'plates', 'runes'], names: ['Muschelglocken', 'Gezeitenhalle', 'Korallenkreis'], arena: 'Strudelbecken', boss: 'kraken',
    islets: ['wreck', 'lagoon', 'pearls'], light: OBJ.LAMP },
  102: { n: 'Glutreich', floor: 'frBasalt', pad: 'frPlates', wall: 'frBrick', kinds: ['levers', 'runes', 'plates'], names: ['Schmelzschleuse', 'Glutrunen', 'Aschenhalle'], arena: 'Schmiedeherz', boss: 'wyrm',
    islets: ['forge', 'vents', 'fireshrine'], light: OBJ.BRAZIER },
  103: { n: 'Skizzenreich', floor: 'wool', pad: 'wool', wall: 'wool', kinds: ['paint', 'paint', 'paint'], names: ['Brunnenplatz', 'Statuenhof', 'Farbenhain'], arena: 'Atelier des Malenden', boss: 'deity',
    islets: ['paintwell', 'atelier', 'galerie'], light: OBJ.LAMP },
};
export const realmTheme = L => TH[L];

// ---------------------------------------------------------------- Knoten-Netz (rein aus Seed + Zelle)
const NB = new Map(), NP = new Map();
const S = () => W.seed;
function nodeBase(L, gx, gy) {
  const k = L + ':' + gx + ':' + gy; if (NB.has(k)) return NB.get(k);
  let n = null; const cellOf = ([x, y]) => Math.floor(x / DG) === gx && Math.floor(y / DG) === gy;
  const si = SITES.findIndex(cellOf);
  if (si >= 0) n = { kind: 'site', i: si, x: SITES[si][0], y: SITES[si][1], r: 9 };
  else if (cellOf(ARENA)) n = { kind: 'arena', x: ARENA[0], y: ARENA[1], r: 10 };
  else if (Math.max(Math.abs(gx + 0.5), Math.abs(gy + 0.5)) < MAXC && hash(gx, gy, S() + L * 31 + 5) < 0.75) {
    const x = gx * DG + 16 + ((hash(gx, gy, S() + L * 31 + 6) * (DG - 32)) | 0), y = gy * DG + 16 + ((hash(gx, gy, S() + L * 31 + 7) * (DG - 32)) | 0);
    n = { kind: 'islet', x, y, r: 5 + ((hash(gx, gy, S() + L * 31 + 8) * 3) | 0), t: (hash(gx, gy, S() + L * 31 + 9) * 3) | 0 };
  }
  if (n) { n.gx = gx; n.gy = gy; n.L = L; }
  NB.set(k, n); return n;
}
// Verbindung zum Elternknoten (näher an der Ankunft) – so hängt jede Insel am Netz
export function realmNode(L, gx, gy) {
  const k = L + ':' + gx + ':' + gy; if (NP.has(k)) return NP.get(k);
  const n = nodeBase(L, gx, gy);
  if (n && n.px == null) {
    n.px = 0; n.py = 0; const d0 = Math.hypot(n.x, n.y);
    if (n.kind === 'islet' && d0 > 60) {
      let bd = 1e9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const m = nodeBase(L, gx + dx, gy + dy); if (!m || m.kind === 'arena' || Math.hypot(m.x, m.y) > d0 - 18) continue; const d = Math.hypot(m.x - n.x, m.y - n.y); if (d < bd) { bd = d; n.px = m.x; n.py = m.y; } }
    }
  }
  NP.set(k, n); return n;
}
export const clearRealms = () => { NB.clear(); NP.clear(); };
const segD = (x, y, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1; let t = ((x - ax) * vx + (y - ay) * vy) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - vx * t, y - ay - vy * t); };
// Felder für einen Ausschnitt: Land-Buckel unter Knoten, Pfade/Brücken entlang der Verbindungen
export function realmField(L, x0, y0, size) {
  const g0x = Math.floor((x0 - DG) / DG), g1x = Math.floor((x0 + size + DG) / DG), g0y = Math.floor((y0 - DG) / DG), g1y = Math.floor((y0 + size + DG) / DG);
  const nodes = [], segs = [];
  for (let gy = g0y - 1; gy <= g1y + 1; gy++) for (let gx = g0x - 1; gx <= g1x + 1; gx++) { const n = realmNode(L, gx, gy); if (!n) continue; nodes.push(n); segs.push([n.x, n.y, n.px, n.py, n.kind === 'arena' ? 2 : 1]); }
  const wig = (x, y) => (hash(x >> 2, y >> 2, S() + L + 71) - 0.5) * 0.6;
  return {
    segs, // Pfade als [x, y, Elternx, Elterny, Art] (Sternen-Dimension: gerade Regenbogenbrücken statt schräger Pfade)
    bump(x, y) { let b = 0; if (Math.hypot(x, y) + wig(x, y) * 2 < 6.5) return 2; // Ankunftsplatz
      for (const n of nodes) { const d = Math.hypot(x - n.x, y - n.y) + wig(x, y) * 2; if (d < n.r) return 2;
      if (n.kind === 'arena' && (L === 103 || L === 101) && d < n.r + 6) return -5; // Graben um die Arena: nur über die versiegelte Brücke / den Pfad erreichbar
      if (d < n.r + 3) b = Math.max(b, (1 - (d - n.r) / 3) * 0.5); } return b; },
    link(x, y) { for (const s of segs) if (segD(x, y, s[0], s[1], s[2], s[3]) < 1.25 + wig(x, y) * 0.4) return s[4]; return 0; },
    near(x, y) { for (const n of nodes) if (n.kind !== 'islet' && Math.hypot(x - n.x, y - n.y) < n.r + 1.5) return true; else if (n.kind === 'islet' && Math.hypot(x - n.x, y - n.y) < n.r - 1) return true; return Math.hypot(x, y) < 5; },
    // mindestens m Felder Abstand zu allen Orten (samt Graben) und Pfaden – dort darf das Gelände Höhe oder Lagunen bekommen (Wasserreich)
    away(x, y, m) { if (Math.hypot(x, y) < 9 + m) return false; for (const n of nodes) if (Math.hypot(x - n.x, y - n.y) < n.r + (n.kind === 'arena' ? 7 : 2) + m) return false;
      for (const s of segs) if (segD(x, y, s[0], s[1], s[2], s[3]) < 1.8 + m) return false; return true; },
  };
}

// ---------------------------------------------------------------- Bauwerke der Knoten
const pick = (a, rng) => a[(rng() * a.length) | 0];
export function realmStruct(L, gx, gy, rng) {
  const T = TH[L]; if (!T) return null;
  const n = realmNode(L, gx, gy); if (!n) return null;
  const P = [], cx = n.x, cy = n.y, sk = L === 103 ? SK : 0;
  const put = (x, y, f, b, a) => P.push([x, y, f, b, a]);
  const pad = (rr, f) => { for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr + 1) put(cx + x, cy + y, f, 0, 0); };
  const st = { type: 'realm', L, x0: cx - n.r - 2, y0: cy - n.r - 2, w: n.r * 2 + 5, h: n.r * 2 + 5, put: P, ents: [], id: `${L}:${gx}:${gy}`, node: n };
  const F = ID[T.floor], PAD = ID[T.pad];
  if (n.kind === 'site') {
    st.name = T.names[n.i]; st.site = n.i; const kind = T.kinds[n.i];
    if (kind === 'paint') return paintSite(st, n, put, pad, rng);
    pad(5, PAD); pad(2, F);
    // Rahmen: vier Lichtsäulen
    for (const [dx, dy] of [[-6, -3], [6, -3], [-6, 4], [6, 4]]) put(cx + dx, cy + dy, PAD, T.light, 0);
    if (kind === 'runes') {
      put(cx, cy, null, OBJ.MONOLITH); const k = 5, ang = []; for (let i = 0; i < k; i++) { const a = i / k * 6.28 - 1.57; ang.push([Math.round(cx + Math.cos(a) * 4), Math.round(cy + Math.sin(a) * 3.4)]); }
      ang.forEach(([x, y]) => put(x, y, null, OBJ.RUNE, 0)); const order = ang.map((_, i) => i).sort(() => rng() - 0.5);
      st.puzzle = { kind: 'runes', stones: ang, order, hint: [cx, cy], reward: [cx, cy + 2] };
    } else if (kind === 'bells') {
      const k = 5, bells = []; for (let i = 0; i < k; i++) { const p = [cx - 4 + i * 2, cy - 1]; bells.push(p); put(p[0], p[1], null, OBJ.BELL, i); }
      put(cx, cy + 2, null, OBJ.SIGN); const order = [...bells.keys()].sort(() => rng() - 0.5).concat([(rng() * 5) | 0]);
      st.puzzle = { kind: 'bells', bells, order, hint: [cx, cy + 2], reward: [cx, cy + 3] };
    } else if (kind === 'levers') {
      const k = 5, want = []; for (let i = 0; i < k; i++) { put(cx - 4 + i * 2, cy, null, OBJ.LEVER, 0); want.push(rng() < 0.5 ? 1 : 0); } if (!want.some(v => v)) want[2] = 1;
      put(cx, cy - 2, null, OBJ.SIGN); for (let x = -2; x <= 2; x++) put(cx + x, cy + 3, null, x ? ID[T.wall] : OBJ.DOOR, 0); put(cx - 2, cy + 4, null, ID[T.wall]); put(cx + 2, cy + 4, null, ID[T.wall]); put(cx - 2, cy + 5, null, ID[T.wall]); put(cx + 2, cy + 5, null, ID[T.wall]); put(cx - 1, cy + 5, null, ID[T.wall]); put(cx + 1, cy + 5, null, ID[T.wall]);
      put(cx, cy + 4, F, OBJ.CHEST_G, lootIdx('shrine'));
      st.puzzle = { kind: 'levers', levers: want.map((_, i) => [cx - 4 + i * 2, cy]), want, hint: [cx, cy - 2], door: [cx, cy + 3] };
    } else if (kind === 'plates') {
      const plates = [[cx - 3, cy - 1], [cx + 3, cy - 1], [cx, cy + 3]], pushes = [[cx - 1, cy + 1], [cx + 1, cy + 1], [cx, cy - 1]];
      plates.forEach(([x, y]) => put(x, y, null, OBJ.PLATE, 0)); pushes.forEach(([x, y]) => put(x, y, null, OBJ.PUSH, 0));
      for (let x = -1; x <= 1; x++) put(cx + x, cy - 5, null, x ? ID[T.wall] : OBJ.DOOR, 0); put(cx, cy - 6, F, OBJ.CHEST_G, lootIdx('shrine')); put(cx - 1, cy - 6, null, ID[T.wall]); put(cx + 1, cy - 6, null, ID[T.wall]); put(cx, cy - 7, null, ID[T.wall]);
      st.puzzle = { kind: 'plates', plates, pushes, door: [cx, cy - 5] };
    }
    st.ents.push({ k: 'mob', pack: 1, x: cx + 4, y: cy + 4 }, { k: 'mob', pack: 1, x: cx - 4, y: cy - 4 });
    return st;
  }
  if (n.kind === 'arena') {
    st.name = T.arena; st.arena = 1;
    const door = arenaDoor(); st.door = door; const M = ARENAMON[L] || ARENAMON[100], DM = k => DECO[k] || 0;
    // Boden: Mittelrund und Ring bei r 6 statt voller Scheibe (19.12.2026)
    pad(9, F); for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r > 9.4) continue; if ((r >= 5.5 && r <= 6.6) || r < 2.6) put(cx + x, cy + y, PAD, 0, 0); }
    // Ring: geschlossen bis ans Tor; jedes siebte Feld ein Monument (fest, unzerstörbar) statt Mauer
    const ringT = new Map(); for (let a = 0; a < 72; a++) { const x = Math.round(cx + Math.cos(a / 72 * 6.283) * 10), y = Math.round(cy + Math.sin(a / 72 * 6.283) * 10); if (!ringT.has(x + ',' + y)) ringT.set(x + ',' + y, [x, y]); }
    [...ringT.values()].forEach(([x, y], i) => { if (L === 100 ? x === door[0] && y === door[1] : Math.abs(x - door[0]) <= 1 && Math.abs(y - door[1]) <= 1) return; // Sternen-Dimension: Ring bis ans Tor geschlossen (kein Graben, sonst käme man neben dem Tor hinein)
      const nearDoor = Math.hypot(x - door[0], y - door[1]) < 4; put(x, y, F, i % 7 === 3 && !nearDoor && DM(M.ring) ? DM(M.ring) : L === 103 ? OBJ.PILLAR : ID[T.wall], sk); });
    if (L !== 103) put(door[0], door[1], F, OBJ.DOOR, 0); else put(door[0], door[1], F, 0, 0);
    for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) put(cx + dx, cy + dy, null, T.light, sk);
    // Inszenierung: Thron/Koloss gegenüber dem Tor, zwei Riesenstatuen seitlich, zwei Torwächter innen am Tor, Trümmer am Rand
    const dl = Math.hypot(door[0] - cx, door[1] - cy) || 1, ux = (door[0] - cx) / dl, uy = (door[1] - cy) / dl, at = (f, s) => [Math.round(cx + ux * f - uy * s), Math.round(cy + uy * f + ux * s)];
    const mon = (pos, k) => { if (DM(k)) put(pos[0], pos[1], PAD, DM(k), sk); };
    mon(at(-7.6, 0), M.throne); mon(at(0, 7.6), M.side); mon(at(0, -7.6), M.side); mon(at(7.4, 2.2), M.flank); mon(at(7.4, -2.2), M.flank);
    (M.rub || []).forEach((k, i) => mon(at(-4.5 + i * 9, i ? 6.8 : -6.8), k));
    st.ents.push({ k: 'boss', x: cx, y: cy, kind: T.boss });
    return st;
  }
  // Inseln mit Zweck
  const type = T.islets[n.t]; st.isle = type; pad(Math.max(3, n.r - 2), F);
  const ring = (r, k, b, a = 0, off = 0) => { for (let i = 0; i < k; i++) { const q = off + i / k * 6.283; put(Math.round(cx + Math.cos(q) * r), Math.round(cy + Math.sin(q) * r * 0.85), null, b, a); } };
  const D = k => DECO[k];
  switch (type) {
    case 'meteor': put(cx, cy, ID.obsidian, OBJ.METEOR); ring(2, 4, OBJ.CRYSTAL); st.name = 'Sternensturz'; st.ents.push({ k: 'mob', id: 'starsprite', x: cx + 2, y: cy + 2 }); break;
    case 'staraltar': put(cx, cy, PAD, OBJ.STARALTAR); put(cx - 2, cy, null, OBJ.BRAZIER); put(cx + 2, cy, null, OBJ.BRAZIER); ring(4, 6, D('runeCube'), 0, 0.3); st.name = 'Nachtwarte'; st.puzzle = { kind: 'night', at: [cx, cy], reward: [cx, cy + 2] }; break;
    case 'runecache': ring(3, 6, D('runeCube')); put(cx, cy, PAD, OBJ.CHEST_G, lootIdx('crystal')); st.name = 'Runenschatz'; st.ents.push({ k: 'mob', pack: 1, x: cx + 2, y: cy + 3 }); break;
    case 'wreck': put(cx, cy, null, D('rowboat')); put(cx + 2, cy + 1, null, D('anchor')); put(cx - 2, cy - 1, null, OBJ.BARREL); put(cx + 3, cy - 1, null, OBJ.CRATE); put(cx - 1, cy + 2, null, OBJ.CHEST_W, lootIdx('camp')); ring(4, 7, D('shellsF')); st.name = 'Gestrandetes Wrack'; st.ents.push({ k: 'mob', id: 'crab', x: cx + 2, y: cy + 3 }); break;
    case 'lagoon': for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) put(cx + x, cy + y, ID.water, 0, 0); put(cx - 1, cy, null, D('lotus')); put(cx + 1, cy, null, D('lotus')); ring(3.5, 6, D('coralT'), 0, 0.2); put(cx, cy + 3, PAD, OBJ.CHEST_G, lootIdx('shrine')); st.name = 'Stille Lagune'; st.ents.push({ k: 'mob', id: 'turtle', x: cx + 3, y: cy + 2 }); break;
    case 'pearls': ring(2.5, 8, D('shellsF')); put(cx, cy, PAD, OBJ.CHEST_G, lootIdx('crystal')); put(cx - 3, cy - 2, null, D('coralF')); put(cx + 3, cy - 2, null, D('coralF')); st.name = 'Perlenbank'; st.ents.push({ k: 'mob', pack: 1, id: 'jelly', x: cx + 2, y: cy + 3 }); break;
    case 'forge': put(cx, cy, PAD, OBJ.ANVIL); put(cx - 2, cy - 1, null, OBJ.BRAZIER); put(cx + 2, cy - 1, null, OBJ.BRAZIER); put(cx + 1, cy + 2, null, OBJ.CHEST_W, lootIdx('forge')); put(cx - 2, cy + 2, null, D('firewood')); st.name = 'Verlassene Esse'; st.ents.push({ k: 'mob', pack: 1, id: 'imp', x: cx + 3, y: cy + 3 }); break;
    case 'vents': ring(3, 5, D('lavaVent'), 0, 0.5); ring(1.6, 3, D('basaltPillar')); put(cx, cy, PAD, OBJ.CHEST_G, lootIdx('vkvault')); st.name = 'Schlotfeld'; st.ents.push({ k: 'mob', pack: 1, id: 'magma', x: cx + 3, y: cy + 3 }); break;
    case 'fireshrine': put(cx, cy - 1, PAD, OBJ.SH_FIRE); put(cx - 2, cy - 2, null, OBJ.PILLAR); put(cx + 2, cy - 2, null, OBJ.PILLAR); ring(4, 6, D('obsidianShard'), 0, 0.4); st.name = 'Glutschrein'; st.puzzle = { kind: 'element', el: 0, at: [cx, cy - 1], reward: [cx, cy + 1] }; break;
    case 'paintwell': put(cx, cy, null, OBJ.PAINTWELL); ring(2.6, 7, D('paintSplash')); ring(4.2, 5, D('sketchT'), sk, 0.3); st.name = 'Farbquelle'; st.ents.push({ k: 'mob', x: cx + 3, y: cy + 3 }); break;
    case 'atelier': put(cx - 2, cy - 1, null, D('easel'), sk); put(cx, cy - 2, null, D('easel'), sk); put(cx + 2, cy - 1, null, D('easel'), sk); put(cx, cy + 1, null, OBJ.CHEST_W, lootIdx('ruin') | sk); put(cx - 3, cy + 2, null, OBJ.CRATE, sk); put(cx + 3, cy + 2, null, OBJ.BARREL, sk); put(cx + 1, cy + 3, null, D('paintSplash')); st.name = 'Verlassenes Atelier'; st.ents.push({ k: 'mob', pack: 1, x: cx, y: cy + 3 }); break;
    case 'galerie': for (let i = 0; i < 3; i++) put(cx - 3 + i * 3, cy - 1, null, OBJ.PAINTSTONE, i); put(cx - 2, cy + 2, null, D('bench'), sk); put(cx + 2, cy + 2, null, D('bench'), sk); ring(4.5, 4, D('sketchT'), sk, 0.8); st.name = 'Stille Galerie'; st.lore = 1; break;
  }
  return st;
}
// Skizzenreich: Meisterbilder aus vorgezeichneten Teilen
function paintSite(st, n, put, pad, rng) {
  const cx = n.x, cy = n.y, P = [], D = k => DECO[k], add = (dx, dy, b, a = 0) => { put(cx + dx, cy + dy, null, b, a | SK); P.push([cx + dx, cy + dy]); };
  pad(6, ID.wool);
  if (n.i === 0) { add(0, 0, OBJ.WELL); add(-3, -2, OBJ.LAMP); add(3, -2, OBJ.LAMP); add(-3, 2, D('bench')); add(3, 2, D('bench')); add(-1, 3, D('roseBush')); add(1, 3, D('roseBush')); add(-5, 0, D('cherryT')); add(5, 0, D('cherryT')); }
  else if (n.i === 1) { add(0, -1, OBJ.STATUE); add(-2, 1, OBJ.BRAZIER); add(2, 1, OBJ.BRAZIER); add(-2, -3, OBJ.BANNER); add(2, -3, OBJ.BANNER); add(-4, -1, OBJ.PILLAR); add(4, -1, OBJ.PILLAR); add(-4, 3, D('stoneLantern')); add(4, 3, D('stoneLantern')); }
  else { add(0, 0, OBJ.SAPLING); add(-4, -1, D('lanternT')); add(4, -1, D('appleoak')); add(-2, -4, D('cherryT')); add(2, -4, D('mapleR')); add(0, 4, D('wisteriaT')); add(-3, 3, D('flowerBush')); add(3, 3, D('flowerBush')); add(2, 2, D('beehive')); }
  st.paint = P; st.ents.push({ k: 'mob', pack: 1, x: cx + 5, y: cy + 5 }, { k: 'mob', id: 'radierling', x: cx - 5, y: cy + 4 });
  return st;
}
// Monumente der Arenen (ChatGPT-Bogen mon_arena, 19.12.2026)
const ARENAMON = {
  100: { throne: 'amMoonThrone', ring: 'amStarPillar', side: 'amConstell', flank: 'amCrescent', rub: ['monStump', 'monFallen'] },
  101: { throne: 'amShellThrone', ring: 'amCoralPillar', side: 'amKraken', flank: 'amWhirl', rub: ['monFallen', 'monStump'] },
  102: { throne: 'amSmith', ring: 'amLavaPillar', side: 'amObsidian', flank: 'amAnvil', rub: ['monFallen', 'amObsidian'] },
  103: { throne: 'amEasel', ring: 'amPencil', side: 'amPainter', flank: 'amPaint', rub: [] },
};
function arenaDoor() { const a = Math.atan2(-ARENA[1], -ARENA[0]); return [Math.round(ARENA[0] + Math.cos(a) * 10), Math.round(ARENA[1] + Math.sin(a) * 10)]; }

// ---------------------------------------------------------------- Laufzeit (Malen, Siegel, Altar, Arena)
let C = null; // { G, UI, give, take, count, dropItem, sfx, gainXp, Anim, Bits, Txt, R, structAt, structuresNear }
export function realmsInit(ctx) { C = ctx; }
const seals = L => [0, 1, 2].filter(i => C.G.flags['seal:' + L + ':' + i]).length;
const done = L => !!C.G.flags['realm:' + L];
const siteSt = (L, i) => C.structAt(L, Math.floor(SITES[i][0] / DG), Math.floor(SITES[i][1] / DG));
export const isSketch = (L, x, y) => (L === 103 && !!(getA(L, x, y) & SK) && !done(103)) || (L === 104 && !!(getA(L, x, y) & SK));
const PAINT_REVEAL = new Map();
export const revealAt = (x, y) => PAINT_REVEAL.set(x + ',' + y, performance.now()); // Rückblenden (js/rueckblende.js): Farbe läuft blockweise ein
export const revealOf = (x, y) => { const t = PAINT_REVEAL.get(x + ',' + y); if (t == null) return 0; const k = 1 - (performance.now() - t) / 700; if (k <= 0) { PAINT_REVEAL.delete(x + ',' + y); return 0; } return k; };

export function realmArrive(L) {
  const G = C.G, T = TH[L]; if (!T) return;
  const land = ID[L === 103 ? 'wool' : T.floor];
  for (const [x, y, b] of [[3, -1, OBJ.SEALALTAR], ...(L === 103 ? [[-3, -1, OBJ.PAINTWELL]] : [])]) { if (getB(L, x, y) !== b) { setF(L, x, y, land); setF(L, x, y + 1, land); setB(L, x, y, b, 0); } }
  // Ziele auf der Karte eintragen
  SITES.forEach(([x, y], i) => { const id = L + ':site:' + i; if (!G.known.has(id)) G.known.set(id, { x, y, L, type: 'realm', name: T.names[i] }); });
  if (!G.known.has(L + ':arena')) G.known.set(L + ':arena', { x: ARENA[0], y: ARENA[1], L, type: 'dungeon', name: T.arena });
  C.UI.mapDirty?.();
  if (!G.flags['arrived:' + L]) {
    G.flags['arrived:' + L] = 1;
    const intro = {
      100: 'Drei Kernstätten tragen die Siegel des Sternenmeers: ein Sternbild, ein Glockenspiel, eine Schleuse. Bring alle drei zum Siegelaltar.',
      101: 'Das Wasserreich hält seine Siegel an drei Orten: Muschelglocken, die Gezeitenhalle und den Korallenkreis. Der Altar öffnet dann das Strudelbecken.',
      102: 'Im Glutreich ruhen drei Siegel: in der Schmelzschleuse, bei den Glutrunen und in der Aschenhalle. Danach wartet das Schmiedeherz.',
      103: 'Hier ist alles nur vorgezeichnet. Hol Farbe am Farbbrunnen und male Brücken, Bäume und die drei Meisterbilder aus. Jedes fertige Bild gibt ein Farbsiegel.',
    }[L];
    setTimeout(() => C.UI.say?.(intro), 1600);
  }
}
export function realmLabel(b, x, y) {
  const L = C.G.L; if (!TH[L]) return null;
  if (b === OBJ.SEALALTAR) return 'Siegel (' + seals(L) + '/3)';
  if (b === OBJ.PAINTWELL) return 'Farbe schöpfen';
  if (b === OBJ.SKBRIDGE) return 'Brücke malen';
  if (isSketch(L, x, y)) return 'Ausmalen';
  return null;
}
export function realmNoMine(b, x, y) {
  const L = C.G.L; if (b === OBJ.SEALALTAR || b === OBJ.PAINTWELL || b === OBJ.SKBRIDGE) return true;
  if (isSketch(L, x, y)) { if (performance.now() - (C.G._skT || 0) > 3000) { C.G._skT = performance.now(); C.UI.toast?.('Eine Skizze lässt sich nicht abbauen – erst ausmalen.'); } return true; }
  return false;
}
export function realmInteract(b, x, y) {
  const G = C.G, L = G.L; if (!TH[L]) return false;
  if (b === OBJ.SEALALTAR) { altar(L); return true; }
  if (b === OBJ.PAINTWELL) {
    const k = 'pw:' + L + ':' + x + ',' + y, last = G.flags[k];
    if (last && last >= G.day) { C.UI.toast?.('Der Farbbrunnen ist leer. Morgen füllt er sich wieder.'); return true; }
    G.flags[k] = G.day; const n = last ? 2 : 4; C.give('paint_pot', n); splash(x, y);
    C.UI.toast?.(n + ' Farbtöpfe geschöpft.'); return true;
  }
  if (b === OBJ.SKBRIDGE) { paintBridge(L, x, y); return true; }
  if (isSketch(L, x, y)) { paintObj(L, x, y); return true; }
  return false;
}
function usePot() { if (C.G.creative) return true; if (C.count('paint_pot') < 1) { C.UI.toast?.('Du brauchst einen Farbtopf. Farbbrunnen, Farbkleckse und Radierer geben welche.'); C.sfx('error'); return false; } C.take('paint_pot', 1); return true; }
// Farbspritzer als Pixel-Kleckse (blockig, keine Verläufe): fliegen auseinander, landen, verblassen
const RAIN = ['#ff5a6a', '#ffa040', '#ffe060', '#60d070', '#50a0ff', '#b070ff', '#ff8ad8'];
class Splat {
  constructor(x, y, n) { this.x = x; this.y = y; this.t = 0; this.p = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 1.2 + Math.random() * 2.4; this.p.push({ a, v, s: 2 + ((Math.random() * 3) | 0), c: RAIN[(Math.random() * RAIN.length) | 0], up: 0.6 + Math.random() * 1.2 }); } }
  update(dt) { this.t += dt; return this.t < 1.3; }
  draw(g, ox, oy) {
    const k = Math.min(1, this.t / 0.35), fade = this.t > 0.8 ? 1 - (this.t - 0.8) / 0.5 : 1;
    for (const q of this.p) { const d = q.v * k * 18, hop = Math.sin(k * Math.PI) * q.up * 14; const X = Math.round(this.x * 32 - ox + Math.cos(q.a) * d), Y = Math.round(this.y * 32 - oy + Math.sin(q.a) * d * 0.6 - hop);
      g.globalAlpha = fade; g.fillStyle = '#2a1e2a'; g.fillRect(X - 1, Y - 1, q.s + 2, q.s + 2); g.fillStyle = q.c; g.fillRect(X, Y, q.s, q.s); }
    g.globalAlpha = 1;
  }
}
function splash(x, y, big) { C.G.fx.push(new Splat(x + 0.5, y + 0.3, big ? 34 : 16)); C.sfx('splash'); }
function paintObj(L, x, y) {
  if (!usePot()) return; setA(L, x, y, getA(L, x, y) & ~SK); PAINT_REVEAL.set(x + ',' + y, performance.now()); splash(x, y);
  // vorgezeichnete Skizzenbäume werden zu echten, bunten Bäumen
  if (getB(L, x, y) === DECO.sketchT) { const T = ['cherryT', 'appleoak', 'mapleR', 'mapleO', 'lanternT', 'wisteriaT', 'mapleY']; setB(L, x, y, DECO[T[(hash(x, y, 5) * T.length) | 0]], 0); }
  C.gainXp(4); checkSites(L);
}
function paintBridge(L, x, y) {
  const G = C.G, a0 = getA(L, x, y);
  if (a0 === 2 && !G.flags['open:' + L]) { C.UI.say?.('Diese Linien sind mit Tinte versiegelt. Erst wenn drei Farbsiegel im Altar leuchten, lässt sich die Brücke zur Arena malen.'); C.sfx('error'); return; }
  if (!usePot()) return;
  // ganze zusammenhängende Brücke auf einmal
  const todo = [[x, y]], seen = new Set([x + ',' + y]); let n = 0;
  while (todo.length && n < 600) { const [px, py] = todo.pop(); n++; setF(L, px, py, ID.planks); setB(L, px, py, 0, 0); if (n % 3 === 0) PAINT_REVEAL.set(px + ',' + py, performance.now() + n * 6);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const qx = px + dx, qy = py + dy, k = qx + ',' + qy; if (seen.has(k)) continue; seen.add(k); if (getB(L, qx, qy) === OBJ.SKBRIDGE) todo.push([qx, qy]); } }
  splash(x, y, true); C.UI.toast?.('Die Brücke trägt jetzt (' + n + ' Felder).'); C.gainXp(12);
}
function checkSites(L) {
  const G = C.G; if (L !== 103) return;
  for (let i = 0; i < 3; i++) { if (G.flags['seal:103:' + i]) continue; const st = siteSt(L, i); if (!st?.paint) continue;
    if (st.paint.every(([x, y]) => !(getA(L, x, y) & SK))) completeSite(L, i, st); }
}
function completeSite(L, i, st) {
  const G = C.G; G.flags['seal:' + L + ':' + i] = 1; const n = st.node;
  C.sfx('solve'); C.R.shake = 4; C.UI.banner?.('Farbsiegel ' + seals(L) + '/3', TH[L].names[i] + ' ist vollendet', null); C.gainXp(300); G.coins += 120;
  if (L === 103) { // das Bild bekommt Farbe: Boden, Blüten, eine Truhe
    const fl = [ID.bricks, ID.mossBricks, ID.g2][i];
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = x * x + y * y; if (d > 37) continue; const X = n.x + x, Y = n.y + y; if (getF(L, X, Y) !== ID.wool) continue; setF(L, X, Y, d < 10 && i !== 2 ? fl : i === 2 ? ID.g2 : ID.g3);
      if (!getB(L, X, Y) && d > 12 && hash(X, Y, 81) < 0.22) setB(L, X, Y, DECO[['tulipP', 'daisy', 'cornflower', 'poppy', 'lavender'][(hash(X, Y, 82) * 5) | 0]], 0); }
    const cx = n.x, cy = n.y + 2; if (!getB(L, cx, cy)) setB(L, cx, cy, OBJ.CHEST_G, lootIdx('crystal'));
    splash(n.x, n.y, true);
  }
  if (seals(L) >= 3) setTimeout(() => C.UI.say?.('Alle drei Siegel sind dein. Bring sie zum Siegelaltar an der Ankunft.'), 1800);
}
export function realmSolved(st) { // Rätsel einer Kernstätte (100–102)
  if (st?.site == null || st.L < 100 || st.L === 103) return; if (C.G.flags['seal:' + st.L + ':' + st.site]) return;
  completeSite(st.L, st.site, st);
}
function altar(L) {
  const G = C.G, s = seals(L), T = TH[L];
  if (done(L)) { C.UI.say?.(T.n + ' ist vollendet. Der Altar summt zufrieden.'); return; }
  if (G.flags['open:' + L]) { C.UI.say?.('Die Siegel leuchten. ' + T.arena + ' liegt im ' + dirW(ARENA[0], ARENA[1]) + '.'); return; }
  if (s < 3) {
    const miss = [0, 1, 2].filter(i => !G.flags['seal:' + L + ':' + i]).map(i => T.names[i] + ' (' + dirW(SITES[i][0], SITES[i][1]) + ')');
    C.UI.say?.('Siegel ' + s + '/3. Es fehlen: ' + miss.join(', ') + '.'); return;
  }
  G.flags['open:' + L] = 1; C.sfx('solve'); C.R.shake = 6; splash(3, -1, true);
  if (L !== 103) { const d = arenaDoor(); setA(L, d[0], d[1], 1); }
  C.UI.banner?.('Die Arena öffnet sich', T.arena + ' · ' + dirW(ARENA[0], ARENA[1]), null);
}
const dirW = (x, y) => { const a = Math.atan2(y, x) * 180 / Math.PI; return ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][((Math.round(a / 45) % 8) + 8) % 8]; };
export function realmKill(m) {
  const G = C.G, L = G.L; if (!TH[L]) return;
  if (L === 103 && !m.boss && Math.random() < 0.55) C.dropItem('paint_pot', 1, m.x, m.y);
  if (m.boss && m.home && typeof m.home === 'string') { const st = C.structuresNear(L, m.x, m.y, 1).find(s => s.id === m.home && s.arena); if (st && !done(L)) {
    G.flags['realm:' + L] = 1; C.gainXp(1500); G.coins += 600; C.give('raw_aether', 3);
    setTimeout(() => { C.UI.banner?.(TH[L].n + ' vollendet', 'Die Dimension ist frei', null); if (L === 103) { C.UI.say?.('Mit dem letzten Strich fließt Farbe durch das ganze Skizzenreich.'); } }, 2600);
  } }
}
// Farbkleckse geben im Skizzenreich Farbe
export function realmBreak(L, b, x, y) { if (L === 103 && b === DECO.paintSplash && Math.random() < 0.6) C.dropItem('paint_pot', 1, x + 0.5, y + 0.5); } // (Farbpfützen skSplash geben ihre Farbe über die eigenen Drops)

// Radierer verwischen frische Farbe an unfertigen Meisterbildern; Fortschritt über den Bildern
export function realmTick(dt) {
  const G = C.G, L = G.L; if (!TH[L]) return; const p = G.player;
  for (let i = 0; i < 3; i++) {
    const [sx, sy] = SITES[i]; if (Math.hypot(p.x - sx, p.y - sy) > 16) continue; const st = siteSt(L, i); if (!st) continue;
    const ok = G.flags['seal:' + L + ':' + i];
    if (L === 103 && st.paint) {
      const n = st.paint.filter(([x, y]) => !(getA(L, x, y) & SK)).length;
      G.labels.push({ x: sx + 0.5, y: sy - 2.6, t: ok ? 'Farbsiegel ✦' : 'Bemalt ' + n + '/' + st.paint.length, c: ok ? '#ffe27a' : '#fff3c4' });
      if (!ok) for (const m of G.mobs) { if (m.kind !== 'mirror' && m.kind !== 'phantom' && m.kind !== 'radierling') continue; m.erT = (m.erT ?? 4 + Math.random() * 3) - dt; if (m.erT > 0) continue; m.erT = 6 + Math.random() * 4;
        const t = st.paint.find(([x, y]) => !(getA(L, x, y) & SK) && Math.hypot(m.x - x, m.y - y) < 4); if (!t) continue;
        setA(L, t[0], t[1], getA(L, t[0], t[1]) | SK); G.fx.push(new C.Bits(t[0] + 0.5, t[1], ['#f4f1e8', '#b8b2a4'], 10, { v: 1.4 })); C.UI.toast?.('Ein Radierer verwischt deine Farbe!'); }
    } else if (ok) G.labels.push({ x: sx + 0.5, y: sy - 2.6, t: 'Siegel ✦', c: '#ffe27a' });
  }
}

// ---------------------------------------------------------------- Zeichnen
// Skizzenbrücke: Bleistiftbretter über dem leeren Papier; die Arena-Brücke ist mit Tinte versiegelt
export function drawBridge(g, X, Y, x, y, G) {
  const L = G.L, isB = (dx, dy) => getB(L, x + dx, y + dy) === OBJ.SKBRIDGE || (getF(L, x + dx, y + dy) && !getB(L, x + dx, y + dy));
  const hz = isB(1, 0) || isB(-1, 0), vt = isB(0, 1) || isB(0, -1), horiz = hz && !vt ? 1 : !hz && vt ? 0 : (x + y) & 1 ? 1 : 0;
  const locked = getA(L, x, y) === 2 && !G.flags['open:' + L], j = k => (hash(x, y, k) * 2) | 0;
  g.fillStyle = 'rgba(255,253,246,.55)'; g.fillRect(X + 1, Y + 1, 30, 30);
  g.fillStyle = locked ? '#2e2838' : '#7a746a';
  if (horiz) { g.fillRect(X, Y + 3, 32, 1); g.fillRect(X, Y + 28, 32, 1); for (let i = 2; i < 32; i += 6) g.fillRect(X + i + j(i), Y + 4, 1, 24); }
  else { g.fillRect(X + 3, Y, 1, 32); g.fillRect(X + 28, Y, 1, 32); for (let i = 2; i < 32; i += 6) g.fillRect(X + 4, Y + i + j(i), 24, 1); }
  if (locked) { g.fillStyle = 'rgba(46,40,56,.75)'; for (let i = 0; i < 32; i += 4) { g.fillRect(X + i, Y + i, 3, 1); g.fillRect(X + 31 - i, Y + i, 3, 1); } }
  else if (((G.t || performance.now() / 1000) * 2 | 0) % 2 && hash(x, y, 3) < 0.2) { g.fillStyle = '#ffb0e0'; g.fillRect(X + 14, Y + 14, 3, 3); }
}
// Siegelaltar: drei Fassungen über dem Altar, gefüllte leuchten in der Farbe der Dimension
export function drawAltarGems(g, x, y, G) {
  const L = G.L, col = { 100: '#c8a0ff', 101: '#6fd8ff', 102: '#ff8a3a', 103: '#ff70d0' }[L] || '#ffe27a';
  for (let i = 0; i < 3; i++) { const X = Math.round(x - 10 + i * 8), Y = Math.round(y - 50 + Math.sin(performance.now() / 400 + i) * 1.5), on = G.flags['seal:' + L + ':' + i];
    g.fillStyle = '#1a1230'; g.fillRect(X - 3, Y - 3, 7, 7); g.fillStyle = on ? col : '#4a4458'; g.fillRect(X - 2, Y - 2, 5, 5); if (on) { g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y - 1, 2, 2); } }
}

// ---------------------------------------------------------------- Gegenstände
const POT = [
  '................',
  '....KKKKKKKK....',
  '...KrrooyyggK...',
  '..KrrrooyyggbK..',
  '..KKhhhhhhhhKK..',
  '...KcccccccCK...',
  '..KhccbbcccCCK..',
  '..KhccbbcccCCK..',
  '..KhcccbcccCCK..',
  '..KhcccbccCCCK..',
  '..KhccccccCCCK..',
  '..KhcccccCCCCK..',
  '...KccccCCCCK...',
  '...KKCCCCCCKK...',
  '....KKKKKKKK....',
  '................'];
const PC = { K: '#2a1e2a', c: '#c0784a', C: '#8a4a2e', h: '#e6a676', r: '#ff5a6a', o: '#ffa040', y: '#ffe060', g: '#60d070', b: '#50a0ff' };
export function registerRealmItems() {
  if (DB.I.has('paint_pot')) return;
  DB.I.set('paint_pot', { k: 'paint_pot', typ: 'item', n: 'Farbtopf', kat: 'Materialien', st: 3, sx: 64, d: 'Frische Farbe aus dem Skizzenreich. Malt Skizzen, Brücken und Meisterbilder aus.' });
  const c = mk(32, 32), g = c.getContext('2d');
  POT.forEach((row, y) => [...row].forEach((ch, x) => { if (PC[ch]) { g.fillStyle = PC[ch]; g.fillRect(x * 2, y * 2, 2, 2); } }));
  g.fillStyle = '#ffffff'; g.fillRect(8, 6, 2, 2); g.fillRect(6, 12, 2, 4);
  setIcon('paint_pot', c);
}
