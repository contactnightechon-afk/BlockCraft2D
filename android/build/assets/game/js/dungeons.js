// Dungeons 2.0 (Phase D): zyklische Schlüssel-Schloss-Pläne statt Zufallsräumen.
// Ablauf nach Dormans („Adventures in Level Design“, 2010) und Unexplored (Boris the Brave 2021): erst der Auftrag als Graph, dann der Raum.
//   1. Raumplätze auf einem 5×5-Raster, Spannbaum + Schleifen (Rundwege, Abkürzungen)
//   2. Ziel = fernster Blattraum (Hort/Boss) hinter dem Siegeltor; das Tor braucht n Siegel (je ein Rätselraum)
//   3. Schlüsseltor auf einer Brücke des Weges; der Schlüssel liegt im Teil davor (nie hinter seinem eigenen Schloss)
//   4. Rätsel davor und dahinter; ihre Hinweise liegen in anderen Räumen und müssen kombiniert werden
//   5. Geheimraum hinter rissiger Wand (nie nötig), einseitige Riegeltore als Abkürzung zurück
// Fünf Arten mit eigener Architektur und Mechanik: Grabkammer, Versunkener Tempel, Uhrwerkanlage, Kristallmine, Wurzelgruft.
import { hash } from './util.js';
import { OBJ } from './data.js';
import { ID, lootIdx, caveOpenAt } from './world.js';

export const ROOT = 8230; // Knorrige Wurzel: versperrt, brennt aber (oder lässt sich mühsam freihacken)
const SL = 13, NS = 5, OFF = 3; // Raumplatz-Größe, Plätze je Seite, Rand
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Richtungen 0 Ost, 1 Süd, 2 West, 3 Nord; Spiegel 0 = „/“, 1 = „\“
export const DIR4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const reflect = (dir, o) => o ? [1, 0, 3, 2][dir] : [3, 2, 1, 0][dir];
const pick = (a, rng) => a[(rng() * a.length) | 0];
const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Sechs Zeichen = „Alte Runensteine“ aus dem BlockCraft-Atlas (Drehsteine zeigen sie direkt)
export const SYMS = [{ n: 'Mittag', b: 7256 }, { n: 'Sichel', b: 7257 }, { n: 'Stern', b: 7258 }, { n: 'Baum', b: 7259 }, { n: 'Auge', b: 7260 }, { n: 'Tor', b: 7261 }];
export const symOf = b => SYMS.findIndex(s => s.b === b);

// Arten: Material (BlockCraft-Kacheln), Licht, Hinweisblock, Rätsel, Namen
export const DTYPES = {
  tomb: { n: 'Grabkammer', floor: [7466, 7467], floor2: 7470, corr: 7466, wall: [409, 7406, 409], crack: 7408, pillar: 7478, accent: 408, clue: 6812, light: 171,
    kinds: ['dial', 'plates', 'levers'], adj: ['Vergessene', 'Stille', 'Versandete', 'Goldene'], noun: ['Grabkammer', 'Gruft', 'Totenhalle'] },
  temple: { n: 'Versunkener Tempel', floor: [4791, 559], floor2: 4777, corr: 4791, wall: [729, 730, 732, 729], crack: 731, pillar: 737, accent: 734, clue: 734, light: 'BRAZIER',
    kinds: ['water', 'bells', 'dial'], adj: ['Versunkener', 'Ertrunkener', 'Flüsternder', 'Bemooster'], noun: ['Tempel', 'Schrein', 'Wassertempel'] },
  clock: { n: 'Uhrwerkanlage', floor: [10057], floor2: 6558, corr: 10057, wall: [10056, 10056, 10055], crack: 7250, pillar: 10059, accent: 5, clue: 6809, light: 28,
    kinds: ['levers', 'plates', 'dial'], adj: ['Verstummte', 'Rostige', 'Kupferne', 'Ewige'], noun: ['Uhrwerkanlage', 'Triebwerkhalle', 'Zahnradgruft'] },
  mine: { n: 'Kristallmine', floor: [7018, 7018, 6], floor2: 150, corr: 7018, wall: [151, 150, 151], crack: 29, pillar: 7, accent: 566, clue: 6809, light: 28,
    kinds: ['light', 'plates', 'levers'], adj: ['Verschüttete', 'Kristallene', 'Leuchtende', 'Tiefe'], noun: ['Kristallmine', 'Kristallstollen', 'Sternenmine'] },
  roots: { n: 'Wurzelgruft', floor: [673, 4709], floor2: 4709, corr: 673, wall: [9485, 7253, 7248], crack: 7250, pillar: 7251, accent: 7227, clue: 7254, light: 171,
    kinds: ['dial', 'roots', 'plates'], adj: ['Überwucherte', 'Uralte', 'Wurzelnde', 'Grüne'], noun: ['Wurzelgruft', 'Wurzelhalle', 'Hainsgruft'] },
};
const TYPEOF = { 'Kristallgrotte': 'mine', 'Moosgrotte': 'temple', 'Pilzkammern': 'roots', 'Felshöhle': 'tomb', 'Frostkluft': 'tomb' };
export function dungeonType(L, cbName, rng) {
  if (L >= 3 && rng() < 0.3) return 'clock';
  if (rng() < 0.6 && TYPEOF[cbName]) return TYPEOF[cbName];
  return pick(L >= 2 ? ['tomb', 'temple', 'clock', 'mine', 'roots'] : ['tomb', 'temple', 'mine', 'roots'], rng);
}
// Schwierigkeit je Tiefe
export const diffOf = L => ({ rooms: Math.min(14, 7 + L + (L >> 1)), sigils: L >= 5 ? 3 : L >= 3 ? 2 : 1, dial: Math.min(5, 2 + Math.ceil(L / 2)), mirrors: Math.min(4, 1 + Math.ceil(L / 2)), plates: L >= 4 ? 3 : 2, levers: Math.min(6, 3 + (L >> 1)), loops: L >= 3 ? 2 : 1 });

// ---------------------------------------------------------------- 1. Graph
function makeGraph(L, rng, d) {
  const slot = (i, j) => j * NS + i, rooms = new Map(), edges = [], E = new Set(), ek = (a, b) => a < b ? a + ',' + b : b + ',' + a;
  const addE = (a, b, kind) => { const k = ek(a, b); if (E.has(k)) return; E.add(k); edges.push({ a, b, kind }); };
  const side = (rng() * 4) | 0, t = (rng() * NS) | 0, s0 = [slot(t, 0), slot(NS - 1, t), slot(t, NS - 1), slot(0, t)][side];
  rooms.set(s0, { s: s0 }); const front = [s0];
  while (rooms.size < d.rooms && front.length) {
    const fi = rng() < 0.7 ? front.length - 1 : (rng() * front.length) | 0, s = front[fi], i = s % NS, j = (s / NS) | 0;
    const nb = shuffle(N4.map(([a, b]) => [i + a, j + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < NS && y < NS).map(([x, y]) => slot(x, y)).filter(q => !rooms.has(q)), rng);
    if (!nb.length) { front.splice(fi, 1); continue; }
    rooms.set(nb[0], { s: nb[0] }); addE(s, nb[0], 'open'); front.push(nb[0]);
  }
  // Schleifen: Nachbarplätze, die noch nicht verbunden sind
  const cand = []; for (const s of rooms.keys()) { const i = s % NS, j = (s / NS) | 0; for (const [a, b] of [[1, 0], [0, 1]]) { const q = slot(i + a, j + b); if (i + a < NS && j + b < NS && rooms.has(q) && !E.has(ek(s, q))) cand.push([s, q]); } }
  shuffle(cand, rng).slice(0, d.loops).forEach(([a, b]) => addE(a, b, 'loop'));
  return { rooms, edges, s0, ek, E };
}
const adjOf = (G, skip) => { const A = new Map([...G.rooms.keys()].map(k => [k, []])); for (const e of G.edges) { if (skip && skip(e)) continue; A.get(e.a).push([e.b, e]); A.get(e.b).push([e.a, e]); } return A; };
function bfs(G, from, skip) { const A = adjOf(G, skip), D = new Map([[from, 0]]), P = new Map(), q = [from]; while (q.length) { const s = q.shift(); for (const [t, e] of A.get(s)) if (!D.has(t)) { D.set(t, D.get(s) + 1); P.set(t, [s, e]); q.push(t); } } return { D, P }; }

// ---------------------------------------------------------------- 2. Auftrag: Ziel, Siegel, Schlüssel, Rätsel, Hinweise, Geheimraum
function mission(G, L, type, rng, d) {
  const T = DTYPES[type]; let { D } = bfs(G, G.s0);
  const deg = s => G.edges.filter(e => e.a === s || e.b === s).length;
  let leaves = [...G.rooms.keys()].filter(s => s !== G.s0 && deg(s) === 1).sort((a, b) => D.get(b) - D.get(a));
  // Ziel braucht genau einen Zugang: notfalls Schleifenkanten am fernsten Raum entfernen, solange alles verbunden bleibt
  let goal = leaves[0];
  if (goal == null) for (const c of [...D.keys()].filter(s => s !== G.s0).sort((a, b) => D.get(b) - D.get(a))) {
    // Hort braucht genau einen Zugang: übrige Kanten weg, solange alles erreichbar bleibt
    const { P } = bfs(G, G.s0), keepE = P.get(c)[1], drop = G.edges.filter(e => (e.a === c || e.b === c) && e !== keepE);
    for (const e of drop) G.edges.splice(G.edges.indexOf(e), 1);
    if (bfs(G, G.s0).D.size === G.rooms.size) { goal = c; break; }
    G.edges.push(...drop);
  }
  if (goal == null) goal = [...D.keys()].sort((a, b) => D.get(b) - D.get(a))[0];
  // Baum und Schleifen neu bestimmen (das Freistellen des Horts kann Baumkanten entfernt haben)
  { const { P } = bfs(G, G.s0), tree = new Set([...P.values()].map(([, e]) => e)); for (const e of G.edges) e.kind = tree.has(e) ? 'open' : 'loop'; }
  D = bfs(G, G.s0).D;
  const path = []; { const { P } = bfs(G, G.s0); let s = goal; while (P.has(s)) { const [p, e] = P.get(s); path.unshift(e); s = p; } }
  const seal = path[path.length - 1]; seal.kind = 'seal';
  // Brücken auf dem Weg (Kante, deren Wegnahme den Graphen trennt) → Schlüsseltor
  let keyE = null; if (G.rooms.size >= 8) { const br = path.slice(0, -1).filter(e => e.kind === 'open' && bfs(G, G.s0, x => x === e).D.size < G.rooms.size); if (br.length) keyE = br[Math.min(br.length - 1, (br.length / 2) | 0)]; }
  // Was vor einem Schloss gebraucht wird, muss über feste Baumwege erreichbar sein (Schleifen können Riegeltore oder geflutet werden)
  const before = bfs(G, G.s0, x => x === keyE || x === seal || x.kind === 'loop').D;
  const room = s => G.rooms.get(s); room(G.s0).role = 'start'; room(goal).role = 'goal';
  const free = s => !room(s).role, byFar = (A, from) => [...A].sort((a, b) => (from.get(b) ?? 0) - (from.get(a) ?? 0));
  let keyRoom = null;
  if (keyE) { keyE.kind = 'key'; keyRoom = byFar([...before.keys()].filter(s => free(s)), D).sort((a, b) => deg(a) - deg(b))[0]; if (keyRoom == null) keyE.kind = 'open', keyE = null; else room(keyRoom).role = 'key'; }
  // Siegelrätsel: mindestens eins hinter dem Schlüsseltor
  const kinds = shuffle([...T.kinds], rng), puzzles = [], after = [...G.rooms.keys()].filter(s => !before.has(s) && s !== goal);
  for (let i = 0; i < d.sigils; i++) {
    const pool = (keyE && i === d.sigils - 1 && after.some(free) ? after : [...G.rooms.keys()]).filter(free);
    if (!pool.length) break; const s = byFar(pool, D)[Math.min(pool.length - 1, (rng() * 2) | 0)];
    room(s).role = 'puzzle'; const kind = kinds[i % kinds.length]; room(s).kind = kind; puzzles.push({ s, kind });
  }
  // Hinweisräume: jedes Rätsel mit Hinweisen braucht andere, vorher erreichbare Räume (keine Lösung im eigenen Raum)
  const reach = s => { const pre = before.has(s) ? before : bfs(G, G.s0, x => x === seal || x.kind === 'loop').D; return [...pre.keys()].filter(q => q !== s && q !== goal); };
  for (const p of puzzles) { const need = p.kind === 'dial' ? Math.max(2, d.dial - 1) : p.kind === 'levers' ? 2 : p.kind === 'bells' || p.kind === 'water' ? 1 : 0;
    const noP = p.kind === 'water' ? bfs(G, G.s0, x => x.a === p.s || x.b === p.s || x === seal || x === keyE || x.kind === 'loop').D : null;
    const opts = shuffle(reach(p.s).filter(q => room(q).role !== 'puzzle' && (!noP || noP.has(q))), rng); p.clueRooms = []; for (let i = 0; i < need; i++) p.clueRooms.push(opts.length ? opts[i % opts.length] : G.s0); }
  // Riegeltore: Schleifenkante wird Einbahn-Abkürzung (Hebel auf der fernen Seite)
  for (const e of G.edges) if (e.kind === 'loop' && rng() < 0.6) { e.kind = 'bolt'; e.far = (D.get(e.a) ?? 0) >= (D.get(e.b) ?? 0) ? e.a : e.b; }
  // Geheimraum: freier Platz neben einem Raum (nicht Start/Ziel), Zugang durch rissige Wand
  const used = new Set(G.rooms.keys()), sec = [];
  for (const s of shuffle([...G.rooms.keys()], rng)) { if (s === goal || s === G.s0) continue; const i = s % NS, j = (s / NS) | 0;
    for (const [a, b] of shuffle([...N4], rng)) { const x = i + a, y = j + b, q = y * NS + x; if (x < 0 || y < 0 || x >= NS || y >= NS || used.has(q)) continue; sec.push([s, q]); break; } if (sec.length) break; }
  if (sec.length) { const [s, q] = sec[0]; G.rooms.set(q, { s: q, role: 'secret' }); G.edges.push({ a: s, b: q, kind: 'crack' }); }
  return { goal, seal, keyE, keyRoom, puzzles };
}

// ---------------------------------------------------------------- 3. Raum: Grundriss im Raster
function layout(G, rng) {
  for (const r of G.rooms.values()) {
    const i = r.s % NS, j = (r.s / NS) | 0, big = r.role === 'goal' || r.role === 'puzzle';
    r.w = big ? 9 + ((rng() * 3) | 0) : r.role === 'secret' ? 5 + ((rng() * 2) | 0) : 6 + ((rng() * 4) | 0);
    r.h = big ? 8 + ((rng() * 2) | 0) : r.role === 'secret' ? 4 + ((rng() * 2) | 0) : 5 + ((rng() * 4) | 0);
    r.x = OFF + i * SL + 1 + (((SL - 2 - r.w) * (0.3 + rng() * 0.4)) | 0); r.y = OFF + j * SL + 1 + (((SL - 2 - r.h) * (0.3 + rng() * 0.4)) | 0);
  }
}
// Gangführung zwischen zwei Nachbarräumen: aus der Wand, bis zur Platzgrenze, quer, in die andere Wand
function corridor(A, B, put) {
  const ia = A.s % NS, ja = (A.s / NS) | 0, ib = B.s % NS, jb = (B.s / NS) | 0, horiz = ja === jb;
  if (horiz) { const [P, Q] = ia < ib ? [A, B] : [B, A], lo = Math.max(P.y, Q.y), hi = Math.min(P.y + P.h, Q.y + Q.h) - 1;
    const ya = lo <= hi ? (lo + hi) >> 1 : P.y + (P.h >> 1), yb = lo <= hi ? ya : Q.y + (Q.h >> 1), bx = OFF + Math.max(ia, ib) * SL;
    const d1 = [P.x + P.w, ya], d2 = [Q.x - 1, yb]; for (let x = d1[0]; x <= bx; x++) put(x, ya); for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y++) put(bx, y); for (let x = bx; x <= d2[0]; x++) put(x, yb);
    return [d1, d2, P === A]; }
  const [P, Q] = ja < jb ? [A, B] : [B, A], lo = Math.max(P.x, Q.x), hi = Math.min(P.x + P.w, Q.x + Q.w) - 1;
  const xa = lo <= hi ? (lo + hi) >> 1 : P.x + (P.w >> 1), xb = lo <= hi ? xa : Q.x + (Q.w >> 1), by = OFF + Math.max(ja, jb) * SL;
  const d1 = [xa, P.y + P.h], d2 = [xb, Q.y - 1]; for (let y = d1[1]; y <= by; y++) put(xa, y); for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) put(x, by); for (let y = by; y <= d2[1]; y++) put(xb, y);
  return [d1, d2, P === A];
}

// ---------------------------------------------------------------- Hinweise als Aussagen über eine Reihenfolge (eindeutig lösbar, nie 1:1 die Lösung)
const ORD = ['erste', 'zweite', 'dritte', 'vierte', 'fünfte'];
function clueSet(sol, rng, nMax) {
  const n = sol.length, nm = i => 'das Zeichen „' + SYMS[sol[i]].n + '“', all = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) {
    if (j === i + 1) all.push({ t: `Gleich nach ${nm(i)} folgt ${nm(j)}.`, f: p => p.indexOf(sol[j]) === p.indexOf(sol[i]) + 1 });
    if (j > i) all.push({ t: `${cap(nm(i))} steht vor ${nm(j)}.`, f: p => p.indexOf(sol[i]) < p.indexOf(sol[j]) });
  }
  for (let i = 0; i < n; i++) { all.push({ t: `${cap(nm(i))} steht an ${ORD[i]}r Stelle.`, f: p => p[i] === sol[i] });
    if (i > 0 && i < n - 1) all.push({ t: `${cap(nm(i))} steht weder vorn noch hinten.`, f: p => { const k = p.indexOf(sol[i]); return k > 0 && k < n - 1; } }); }
  const perms = []; const gen = (a, k) => { if (k === n) return perms.push([...a]); for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; gen(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } }; gen([...sol], 0);
  for (let t = 0; t < 60; t++) { const C = shuffle([...all], rng).filter(c => !/an erster Stelle/.test(c.t) || rng() < 0.3).slice(0, nMax);
    // Alle Aussagen zusammen müssen genau eine Reihenfolge zulassen, keine Teilmenge ohne eine davon
    const ok = cs => perms.filter(p => cs.every(c => c.f(p))).length === 1;
    if (ok(C) && C.every((_, k) => !ok(C.filter((__, q) => q !== k)))) return C.map(c => c.t);
    if (ok(C)) { const M = [...C]; for (let k = M.length - 1; k >= 0 && M.length > 2; k--) { const R = M.filter((_, q) => q !== k); if (ok(R)) M.splice(k, 1); } if (M.length >= Math.min(2, n - 1)) return M.map(c => c.t); } }
  return sol.map((s, i) => `${cap(nm(i))} steht an ${ORD[i]}r Stelle.`);
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- 4. Bauen
export function buildDungeon(L, gx, gy, rng, cbName) {
  const DG = 72, X0 = gx * DG, Y0 = gy * DG, type = dungeonType(L, cbName, rng), T = DTYPES[type], d = diffOf(L);
  const G = makeGraph(L, rng, d), M = mission(G, L, type, rng, d); layout(G, rng);
  const grid = new Uint8Array(DG * DG), at = (x, y) => (x < 0 || y < 0 || x >= DG || y >= DG) ? 255 : grid[y * DG + x];
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < DG && y < DG && (grid[y * DG + x] === 0 || v === 1)) grid[y * DG + x] = v; };
  for (const r of G.rooms.values()) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) grid[y * DG + x] = 1;
  const doors = [];
  for (const e of G.edges) { const A = G.rooms.get(e.a), B = G.rooms.get(e.b), [d1, d2, aFirst] = corridor(A, B, (x, y) => set(x, y, 2)); e.d = aFirst ? [d1, d2] : [d2, d1]; doors.push(e); }
  // Wände um alles Begehbare
  for (let y = 0; y < DG; y++) for (let x = 0; x < DG; x++) if (grid[y * DG + x] === 1 || grid[y * DG + x] === 2) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (at(x + a, y + b) === 0) grid[(y + b) * DG + x + a] = 3;
  // Inhalt je Feld (lokal), dann Ausgabe
  const B = new Map(), F = new Map(), Aux = new Map(), K = (x, y) => x + ',' + y;
  const putB = (x, y, b, a = 0) => { B.set(K(x, y), b); Aux.set(K(x, y), a); }, putF = (x, y, f) => F.set(K(x, y), f), hasB = (x, y) => B.has(K(x, y));
  const dun = { type, name: '', L, sigils: 0, need: M.puzzles.length, puzzles: [], clues: [], keys: [], keyDoors: [], bolts: [], seal: null, recv: [], water: null, roots: [] };
  const W = (x, y) => [X0 + x, Y0 + y];
  // Türen nach Kantenart
  for (const e of doors) {
    const [da, db] = e.d;
    if (e.kind === 'seal') { const g = e.b === M.goal ? db : da; e.gd = g; putB(g[0], g[1], OBJ.DOOR, 0); dun.seal = W(g[0], g[1]); }
    else if (e.kind === 'key') { putB(db[0], db[1], OBJ.GATE, 0); dun.keyDoors.push(W(db[0], db[1])); }
    else if (e.kind === 'crack') { putB(db[0], db[1], T.crack, 0); dun.crack = W(db[0], db[1]); }
    else if (e.kind === 'bolt') { const far = e.far === e.a ? da : db; putB(far[0], far[1], OBJ.GATE, 0); e.gate = far; }
  }
  // Raumweise einrichten
  const R = G.rooms, inside = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  const doorCells = r => doors.flatMap(e => e.d).filter(([x, y]) => (x === r.x - 1 || x === r.x + r.w || y === r.y - 1 || y === r.y + r.h) && x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h);
  const keep = r => { const S = new Set(); for (const [x, y] of doorCells(r)) for (const [a, b] of [[0, 0], ...N4]) S.add(K(x + a, y + b)); return S; };
  const RES = new Set(); // Felder vor Bedienteilen und auf Strahlwegen bleiben frei
  const freeIn = (r, x, y, ks) => inside(r, x, y) && !hasB(x, y) && !ks.has(K(x, y)) && !RES.has(K(x, y));
  // Erreichbarkeit innerhalb eines Raums: alle freien Felder + alle Türen bleiben verbunden
  const roomOK = r => { const cells = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!hasB(x, y) || B.get(K(x, y)) === OBJ.PLATE || B.get(K(x, y)) === ROOT) cells.push(K(x, y));
    if (!cells.length) return false; const S = new Set(cells), seen = new Set([cells[0]]), q = [cells[0]]; while (q.length) { const [x, y] = q.pop().split(',').map(Number); for (const [a, b] of N4) { const k = K(x + a, y + b); if (S.has(k) && !seen.has(k)) { seen.add(k); q.push(k); } } }
    return seen.size === S.size && doorCells(r).every(([x, y]) => N4.some(([a, b]) => seen.has(K(x + a, y + b)))); };
  const tryPut = (r, x, y, b, a = 0) => { if (!freeIn(r, x, y, keep(r))) return false; putB(x, y, b, a); if (roomOK(r)) return true; B.delete(K(x, y)); Aux.delete(K(x, y)); return false; };
  // Bedienteil: braucht ein freies Feld davor (bevorzugt südlich, also zur Kamera hin)
  const tryPutI = (r, x, y, b, a = 0) => { if (!tryPut(r, x, y, b, a)) return false;
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) if (freeIn(r, x + dx, y + dy, keep(r))) { RES.add(K(x + dx, y + dy)); return true; }
    B.delete(K(x, y)); Aux.delete(K(x, y)); return false; };
  // Licht in den Ecken, Säulen in großen Räumen
  const lightB = typeof T.light === 'string' ? OBJ[T.light] : T.light;
  for (const r of R.values()) {
    for (const [x, y] of [[r.x, r.y], [r.x + r.w - 1, r.y]]) tryPut(r, x, y, lightB);
    if (r.w >= 9 && r.h >= 8 && r.role !== 'puzzle') for (const [x, y] of [[r.x + 2, r.y + 2], [r.x + r.w - 3, r.y + 2], [r.x + 2, r.y + r.h - 3], [r.x + r.w - 3, r.y + r.h - 3]]) tryPut(r, x, y, T.pillar);
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) putF(x, y, pick(T.floor, () => hash(X0 + x, Y0 + y, 31)));
    if (r.role === 'goal' || r.role === 'puzzle') for (let y = r.y + 2; y < r.y + r.h - 2; y++) for (let x = r.x + 2; x < r.x + r.w - 2; x++) putF(x, y, T.floor2);
  }
  // Nordwand-Felder eines Raums (dort sitzen Hinweise, Drehsteine, Empfänger: sichtbar als Wandfläche)
  const northWall = r => { const L0 = []; for (let x = r.x + 1; x < r.x + r.w - 1; x++) if (at(x, r.y - 1) === 3 && !hasB(x, r.y - 1) && at(x, r.y - 2) !== 1 && !hasB(x, r.y) && !keep(r).has(K(x, r.y))) L0.push(x); return L0; };
  const isDoorCol = (r, x) => doorCells(r).some(([dx, dy]) => dy === r.y - 1 && Math.abs(dx - x) <= 0);
  // Start: Leiter nach oben, Lagerfeuer
  { const r = R.get(G.s0); tryPutI(r, r.x + 1, r.y + 1, OBJ.LADDER); tryPut(r, r.x + r.w - 2, r.y + r.h - 2, OBJ.CAMPFIRE); }
  // Schlüssel
  if (M.keyRoom != null) { const r = R.get(M.keyRoom); for (let t = 0; t < 30; t++) { const x = r.x + 1 + ((rng() * (r.w - 2)) | 0), y = r.y + 1 + ((rng() * (r.h - 2)) | 0); if (tryPutI(r, x, y, OBJ.KEYSTAND)) { dun.keys.push(W(x, y)); break; } } }
  // Siegelanzeige: Empfänger neben dem Siegeltor (leuchten je gelöstem Rätsel)
  { const e = M.seal, db = e.gd, g = R.get(M.goal); const vert = db[1] === g.y - 1 || db[1] === g.y + g.h; let n = 0;
    for (const s of [1, -1, 2, -2, 3, -3]) { if (n >= dun.need) break; const x = vert ? db[0] + s : db[0], y = vert ? db[1] : db[1] + s; if (at(x, y) === 3 && !hasB(x, y)) { putB(x, y, OBJ.RECV, 0); dun.recv.push(W(x, y)); n++; } } }
  // Ziel: Hort + Boss
  { const r = R.get(M.goal), cx = r.x + (r.w >> 1); tryPutI(r, cx, r.y + 1, OBJ.CHEST_G, lootIdx(L >= 4 ? 'vkvault' : L >= 3 ? 'jgtemple' : L >= 2 ? 'crystal' : 'mine')); tryPut(r, cx - 2, r.y + 1, OBJ.BANNER); tryPut(r, cx + 2, r.y + 1, OBJ.BANNER); tryPutI(r, r.x + 1, r.y + r.h - 2, OBJ.STAIRS, 1); }
  // Geheimraum: Schatz
  for (const r of R.values()) if (r.role === 'secret') { tryPutI(r, r.x + (r.w >> 1), r.y + 1, OBJ.CHEST_G, lootIdx('ruin')); tryPut(r, r.x, r.y, lightB); }
  // Riegeltore: Hebel auf der fernen Seite neben dem Tor
  for (const e of doors) if (e.kind === 'bolt') { const r = R.get(e.far), [gx2, gy2] = e.gate; let ok = false;
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [2, 1], [-2, 1], [1, 2], [-1, 2], [2, -1], [-2, -1]]) if (tryPutI(r, gx2 + a, gy2 + b, OBJ.LEVER, 0)) { dun.bolts.push({ gate: W(gx2, gy2), lever: W(gx2 + a, gy2 + b) }); ok = true; break; }
    if (!ok) { B.delete(K(gx2, gy2)); e.kind = 'loop'; } }
  // Rätsel
  const clueAt = (rs, text, pz) => { const r = R.get(rs), xs = northWall(r).filter(x => !isDoorCol(r, x)); const x = xs.length ? xs[(rng() * xs.length) | 0] : null;
    if (x != null) { putB(x, r.y - 1, T.clue, 0); RES.add(K(x, r.y)); dun.clues.push({ at: W(x, r.y - 1), text, pz }); } else { for (let t = 0; t < 20; t++) { const X = r.x + ((rng() * r.w) | 0), Y = r.y + ((rng() * r.h) | 0); if (tryPutI(r, X, Y, OBJ.SIGN)) { dun.clues.push({ at: W(X, Y), text, pz }); return; } } } };
  M.puzzles.forEach((p, pi) => {
    const r = R.get(p.s), cx = r.x + (r.w >> 1), P = { kind: p.kind, room: W(r.x, r.y).concat([r.w, r.h]), orb: null }; dun.puzzles.push(P);
    tryPutI(r, cx, r.y + r.h - 2, OBJ.ORB, 0) && (P.orb = W(cx, r.y + r.h - 2)) || tryPutI(r, cx + 1, r.y + r.h - 2, OBJ.ORB, 0) && (P.orb = W(cx + 1, r.y + r.h - 2));
    if (p.kind === 'dial') {
      const n = d.dial, sol = shuffle([0, 1, 2, 3, 4, 5], rng).slice(0, n), xs = northWall(r).filter(x => !isDoorCol(r, x));
      const runs = xs.filter(x => Array.from({ length: n }, (_, k) => x + k).every(q => xs.includes(q))); P.dials = [];
      const x0 = runs.length ? runs[runs.length >> 1] : null;
      if (x0 == null) { for (let i = 0; i < n; i++) { const x = r.x + 1 + i * 2, y = r.y + 2; if (tryPutI(r, x, y, SYMS[(sol[i] + 1 + (i % 5)) % 6].b)) P.dials.push(W(x, y)); } }
      else for (let i = 0; i < n; i++) { putB(x0 + i, r.y - 1, SYMS[(sol[i] + 1 + (i % 5)) % 6].b, 0); RES.add(K(x0 + i, r.y)); P.dials.push(W(x0 + i, r.y - 1)); }
      P.sol = sol.map(s => SYMS[s].b); const C = clueSet(sol, rng, n + 1);
      C.forEach((t, i) => clueAt(p.clueRooms[i % p.clueRooms.length] ?? G.s0, t, pi));
    } else if (p.kind === 'levers') {
      const n = d.levers, want = Array.from({ length: n }, () => rng() < 0.5 ? 1 : 0); if (!want.some(v => v)) want[0] = 1; P.levers = [];
      for (let i = 0; i < n; i++) { const x = r.x + 1 + Math.round(i * (r.w - 3) / Math.max(1, n - 1)), y = r.y + 1; if (tryPutI(r, x, y, OBJ.LEVER, 0)) P.levers.push(W(x, y)); }
      P.want = want.slice(0, P.levers.length); const h = P.want.length >> 1, sym = v => v ? '▲' : '▼';
      clueAt(p.clueRooms[0] ?? G.s0, 'Eingeritzt: „Linke Hebel: ' + P.want.slice(0, h).map(sym).join(' ') + '“  (▲ = oben)', pi);
      clueAt(p.clueRooms[1] ?? G.s0, 'Eingeritzt: „… rechte Hebel: ' + P.want.slice(h).map(sym).join(' ') + '“', pi);
    } else if (p.kind === 'plates') {
      P.plates = []; P.blocks = []; let made = 0;
      for (let t = 0; t < 40 && made < d.plates; t++) { const y = r.y + 2 + ((rng() * Math.max(1, r.h - 4)) | 0), x = r.x + 2 + ((rng() * Math.max(1, r.w - 5)) | 0), len = 2 + ((rng() * 2) | 0);
        if (x + len >= r.x + r.w - 1) continue; if (![x - 1, x, x + len].every(q => freeIn(r, q, y, keep(r))) || !Array.from({ length: len - 1 }, (_, k) => x + 1 + k).every(q => freeIn(r, q, y, keep(r)))) continue;
        if (!tryPut(r, x, y, OBJ.PUSH, 0)) continue; if (!tryPut(r, x + len, y, OBJ.PLATE, 0)) { B.delete(K(x, y)); continue; }
        for (let q = x - 1; q < x + len; q++) if (q !== x) RES.add(K(q, y)); P.blocks.push(W(x, y)); P.plates.push(W(x + len, y)); made++; }
      P.home = P.blocks.map(q => [...q]); for (let t = 0; t < 20; t++) { const x = r.x + ((rng() * r.w) | 0), y = r.y; if (tryPutI(r, x, y, OBJ.LEVER, 2)) { P.reset = W(x, y); break; } }
    } else if (p.kind === 'light') {
      // Strahl von der Westwand: Spiegel an den Knicken, Empfänger in der Wand am Ende, ein Spiegel als Täuschung
      for (let t = 0; t < 40; t++) {
        const m = d.mirrors, y0 = r.y + 1 + ((rng() * (r.h - 2)) | 0), path = [], mir = []; let x = r.x - 1, y = y0, dir = 0, ok = true;
        for (let k = 0; k <= m && ok; k++) { const last = k === m, [dx, dy] = DIR4[dir];
          let len = last ? 99 : 2 + ((rng() * 3) | 0); while (len-- > 0) { const nx = x + dx, ny = y + dy; if (!inside(r, nx, ny)) { if (!last) ok = false; break; } x = nx; y = ny; path.push([x, y]); }
          if (last) { P.recvW = [x + dx, y + dy]; break; } if (!ok) break;
          const nd = dir === 0 || dir === 2 ? (rng() < 0.5 ? 1 : 3) : 0; mir.push([x, y, reflect(dir, 0) === nd ? 0 : 1]); dir = nd; }
        if (!ok || !P.recvW || mir.length < m || at(P.recvW[0], P.recvW[1]) !== 3 || hasB(P.recvW[0], P.recvW[1]) || at(r.x - 1, y0) !== 3) continue;
        const K0 = new Set(path.map(([a, b]) => K(a, b))); if (path.some(([a, b]) => hasB(a, b))) continue;
        const save = [...B.keys()]; let good = true; for (const [mx, my, o] of mir) if (!tryPutI(r, mx, my, OBJ.MIRROR, o ^ 1)) { good = false; break; }
        if (!good || path.some(([a, b]) => hasB(a, b) && !mir.some(([mx, my]) => mx === a && my === b))) { for (const k of [...B.keys()]) if (!save.includes(k)) B.delete(k); continue; }
        putB(r.x - 1, y0, 926, 0); putB(P.recvW[0], P.recvW[1], OBJ.RECV, 0); for (const [a, b] of path) if (!mir.some(([mx, my]) => mx === a && my === b)) RES.add(K(a, b));
        P.emit = W(r.x - 1, y0); P.emitDir = 0; P.recv = W(...P.recvW); P.mirrors = mir.map(([a, b]) => W(a, b)); P.mirSol = mir.map(q => q[2]);
        for (let t2 = 0; t2 < 20; t2++) { const qx = r.x + 1 + ((rng() * (r.w - 2)) | 0), qy = r.y + 1 + ((rng() * (r.h - 2)) | 0); if (!K0.has(K(qx, qy)) && tryPutI(r, qx, qy, OBJ.MIRROR, (rng() * 2) | 0)) { P.mirrors.push(W(qx, qy)); P.mirSol.push(-1); break; } }
        break; }
      if (!P.emit) { P.kind = 'levers'; P.levers = []; const n = 3; P.want = [1, 0, 1]; for (let i = 0; i < n; i++) if (tryPutI(r, r.x + 1 + i * 2, r.y + 1, OBJ.LEVER, 0)) P.levers.push(W(r.x + 1 + i * 2, r.y + 1)); P.want = P.want.slice(0, P.levers.length); clueAt(p.clueRooms[0] ?? G.s0, 'Eingeritzt: „' + P.want.map(v => v ? '▲' : '▼').join(' ') + '“', pi); }
    } else if (p.kind === 'water') {
      // Becken quer durch den Raum: hoch = Wasser, tief = trockene Algenplatten; das Schleusenrad steht in einem anderen Raum
      const by = r.y + (r.h >> 1) - 1, cells = []; for (let y = by; y < by + 2; y++) for (let x = r.x; x < r.x + r.w; x++) if (!hasB(x, y)) { putF(x, y, ID.water); cells.push(W(x, y)); }
      const wr = R.get(p.clueRooms[0] ?? G.s0); let wheel = null; for (let t = 0; t < 30 && !wheel; t++) { const x = wr.x + 1 + ((rng() * (wr.w - 2)) | 0), y = wr.y + 1 + ((rng() * (wr.h - 2)) | 0); if (tryPutI(wr, x, y, OBJ.LEVER, 4)) wheel = W(x, y); }
      if (P.orb) { const [ox, oy] = P.orb; B.delete(K(ox - X0, oy - Y0)); P.orb = null; } for (let t = 0; t < 10 && !P.orb; t++) { const x = cx + (t % 3) - 1; if (tryPutI(r, x, r.y + 1, OBJ.ORB, 0)) P.orb = W(x, r.y + 1); }
      const loopC = []; for (const e of doors) if (e.kind === 'loop') { const [da] = e.d; for (const [a, b] of N4) if (at(da[0] + a, da[1] + b) === 2) loopC.push(W(da[0] + a, da[1] + b)); if (loopC.length) break; }
      dun.water = { wheel, high: cells, low: loopC, level: 1, floor: T.floor2, corr: T.corr }; P.wheel = wheel;
      clueAt(p.clueRooms[0] ?? G.s0, 'Am Rad: „Wer das Wasser senkt, dem öffnet sich der Weg – doch anderswo steigt die Flut.“', pi);
    } else if (p.kind === 'bells') {
      const n = Math.min(5, 2 + Math.ceil(L / 2)); P.bells = []; for (let i = 0; i < n; i++) { const x = r.x + 1 + Math.round(i * (r.w - 3) / Math.max(1, n - 1)); if (tryPutI(r, x, r.y + 1, OBJ.BELL, i)) P.bells.push(W(x, r.y + 1)); }
      P.order = shuffle(P.bells.map((_, i) => i), rng); clueAt(p.clueRooms[0] ?? G.s0, 'Eine Notenzeile in Stein: ' + P.order.map(i => i + 1).join(' – ') + '  (Glocken von links gezählt)', pi);
    } else if (p.kind === 'roots') {
      // Wurzelgruft: der Raum ist von Wurzeln durchzogen; Feuer brennt sie fort (oder man hackt sie mühsam frei)
      const rootB = ROOT; P.roots = []; for (const [x, y] of doorCells(r)) for (const [a, b] of N4) { const qx = x + a, qy = y + b; if (inside(r, qx, qy) && !hasB(qx, qy)) { putB(qx, qy, rootB, 2); P.roots.push(W(qx, qy)); dun.roots.push(W(qx, qy)); } }
      const n = 3; P.dials = []; const sol = shuffle([0, 1, 2, 3, 4, 5], rng).slice(0, n); for (let i = 0; i < n; i++) { const x = r.x + 2 + i * 2, y = r.y + 1; if (tryPutI(r, x, y, SYMS[(sol[i] + 3) % 6].b)) P.dials.push(W(x, y)); }
      P.kind = 'dial'; P.sol = sol.map(s => SYMS[s].b); clueSet(sol, rng, n + 1).forEach(t => clueAt(p.clueRooms[0] ?? G.s0, t, pi));
    }
  });
  // Stimmung je Art: Kantenstücke an den Wänden (eigene Requisiten folgen nach dem Musterbogen)
  const dressB = { tomb: [7566, 7566, 7525, OBJ.PILLAR], temple: [4777, 7523, OBJ.STATUE, 4922], clock: [OBJ.CRATE, OBJ.BARREL, 6482], mine: [6482, 4929, 4928, OBJ.CRATE, 7], roots: [9511, 4917, 7232, 7227, 143] }[type];
  for (const r of R.values()) { if (r.role === 'puzzle') continue; const n = Math.round(r.w * r.h * 0.06);
    for (let t = 0, k = 0; t < 40 && k < n; t++) { const side = (rng() * 4) | 0, x = side < 2 ? r.x + ((rng() * r.w) | 0) : side === 2 ? r.x : r.x + r.w - 1, y = side >= 2 ? r.y + ((rng() * r.h) | 0) : side === 0 ? r.y : r.y + r.h - 1; if (tryPut(r, x, y, pick(dressB, rng))) k++; } }
  // Gänge: Boden, gelegentlich Licht
  for (let y = 0; y < DG; y++) for (let x = 0; x < DG; x++) if (grid[y * DG + x] === 2 && !F.has(K(x, y))) putF(x, y, T.corr);
  // Zugang ans Höhlennetz: vom Startraum nach außen, bis offene Höhle erreicht ist
  { const r = R.get(G.s0), i = r.s % NS, j = (r.s / NS) | 0, dirs = [i === 0 && [-1, 0], i === NS - 1 && [1, 0], j === 0 && [0, -1], j === NS - 1 && [0, 1]].filter(Boolean);
    for (const [dx, dy] of dirs.length ? dirs : [[0, -1]]) { let x = dx ? (dx < 0 ? r.x - 1 : r.x + r.w) : r.x + (r.w >> 1), y = dy ? (dy < 0 ? r.y - 1 : r.y + r.h) : r.y + (r.h >> 1);
      for (let k = 0; k < 40; k++) { grid[(y * DG + x)] = 2; F.set(K(x, y), T.corr); B.delete(K(x, y)); if (k > 3 && caveOpenAt(L, X0 + x + dx, Y0 + y + dy) && caveOpenAt(L, X0 + x + 2 * dx, Y0 + y + 2 * dy)) break; x += dx; y += dy; if (x < 0 || y < 0 || x >= DG || y >= DG) break; } }
    for (let y = 0; y < DG; y++) for (let x = 0; x < DG; x++) if (grid[y * DG + x] === 2) for (const [a, b] of N4) if (at(x + a, y + b) === 0) grid[(y + b) * DG + x + a] = 3; }
  // Ausgabe
  const put = [];
  for (let y = 0; y < DG; y++) for (let x = 0; x < DG; x++) { const g = grid[y * DG + x]; if (!g) continue; const k = K(x, y);
    if (g === 3) { const b = B.get(k); put.push([X0 + x, Y0 + y, T.corr, b ?? pick(T.wall, () => hash(X0 + x, Y0 + y, 33)), b != null ? Aux.get(k) : 1]); }
    else put.push([X0 + x, Y0 + y, F.get(k) ?? T.corr, B.get(k) ?? 0, B.has(k) ? Aux.get(k) : 0]); }
  const ents = [];
  for (const r of R.values()) { const c = W(r.x + (r.w >> 1), r.y + (r.h >> 1));
    if (r.role === 'goal') ents.push({ k: 'boss', x: c[0], y: c[1] }); else if (r.role !== 'start' && r.role !== 'secret' && r.role !== 'puzzle') ents.push({ k: 'mob', pack: 1, x: c[0], y: c[1] }); }
  dun.name = pick(T.adj, rng) + ' ' + pick(T.noun, rng);
  const st = { type: 'dungeon', dtype: type, L, x0: X0, y0: Y0, w: DG, h: DG, put, ents, id: `${L}:${gx}:${gy}`, name: dun.name, dun, boss: 1 };
  st.plan = { G, M, grid }; return st;
}
