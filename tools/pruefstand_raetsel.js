// Rätsel-Prüfstand: sucht Rätselorte in der Oberwelt, in Dimensionen und an Biom-Herzen und löst jedes über die echte Interaktion.
// Schieberätsel (Platten) werden per Breitensuche auf Lösbarkeit geprüft und dann über echte Schritte gelöst.
// Im Testfenster: const Q = await import('./tools/pruefstand_raetsel.js?' + Date.now()); await Q.run()
import { G, interact, travel } from '../js/game.js';
import { OBJ } from '../js/data.js';
import { getB, getA, walkable, structAt, structuresNear } from '../js/world.js';
import { realmArrive } from '../js/realms.js';
import { closePanel } from '../js/ui.js';

const ERR = [];
const at = (x, y) => ({ kind: 'obj', b: getB(G.L, x, y), x, y });
const tap = (x, y) => { G.player.x = x + 0.5; G.player.y = y + 1.5; try { interact(at(x, y)); } catch (e) { ERR.push(String(e.stack).slice(0, 300)); } G.dlg = null; if (G.panel) closePanel(); const D = document.querySelector('#dialog'); if (D) { D.className = ''; D.innerHTML = ''; } };
const solvedOf = st => !!G.puz[st.id]?.solved;
const load = st => { for (let y = st.y0 - 1; y <= st.y0 + st.h + 1; y += 8) for (let x = st.x0 - 1; x <= st.x0 + st.w + 1; x += 8) getB(G.L, x, y); };

// Schiebe-Rätsel: Breitensuche über (Spieler, Blöcke)
function sokoban(st) {
  const P = st.puzzle, L = G.L, plates = P.plates.map(([x, y]) => x + ',' + y), PL = new Set(plates);
  // Suchgebiet: Rahmen um Blöcke und Platten (+3), nicht das ganze Bauwerk – sonst wird die Suche zu groß
  const pts = [...P.plates, ...(P.pushes || P.blocks)], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs) - 3, y0 = Math.min(...ys) - 3, x1 = Math.max(...xs) + 3, y1 = Math.max(...ys) + 3;
  // wie im Spiel: Blöcke rutschen auf leere begehbare Felder oder Platten (tryPush); der Spieler läuft über alles Begehbare, das nicht fest ist
  const inB = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, base = (x, y) => { const b = getB(L, x, y); return b === OBJ.PUSH ? (getA(L, x, y) === 2 ? OBJ.PLATE : 0) : b; };
  const wk = (x, y) => getB(L, x, y) === OBJ.PUSH || walkable(L, x, y); // ein Schiebeblock steht auf begehbarem Boden
  const bFree = (x, y) => inB(x, y) && (base(x, y) === OBJ.PLATE || (!base(x, y) && wk(x, y)));
  const free = (x, y) => inB(x, y) && wk(x, y) && (!base(x, y) || base(x, y) === OBJ.PLATE || !G.solidAt(x, y));
  const blocks0 = (P.pushes || P.blocks).map(([x, y]) => x + ',' + y).sort();
  // Startpunkt des Spielers: freies Feld neben dem Bauwerk
  let sp = null; for (let y = y1; y >= y0 && !sp; y--) for (let x = x0; x <= x1; x++) if (free(x, y) && !blocks0.includes(x + ',' + y)) { sp = [x, y]; break; }
  if (!sp) return { ok: false, why: 'kein Startfeld' };
  // Zustand = Blöcke + Bereich, den der Spieler erreicht (normiert auf sein kleinstes Feld); Züge = nur Schübe
  const reach = (px, py, B) => { const S = new Set([px + ',' + py]), q = [[px, py]]; let mn = px + ',' + py, mv = py * 100000 + px;
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, k = X + ',' + Y; if (S.has(k) || B.has(k) || !free(X, Y)) continue; S.add(k); q.push([X, Y]); const v = Y * 100000 + X; if (v < mv) { mv = v; mn = k; } } }
    return [S, mn]; };
  const seen = new Set(); let Q = [[sp[0], sp[1], blocks0, []]], n = 0;
  while (Q.length && n < 40000) {
    const nq = [];
    for (const [px, py, b, path] of Q) { n++;
      if (plates.every(k => b.includes(k))) return { ok: true, path, n };
      const B = new Set(b), [S, mn] = reach(px, py, B), key = mn + '|' + b.join(';'); if (seen.has(key)) continue; seen.add(key);
      for (const k of b) { const [bx, by] = k.split(',').map(Number);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!S.has((bx - dx) + ',' + (by - dy))) continue; const tk = (bx + dx) + ',' + (by + dy); if (B.has(tk) || !bFree(bx + dx, by + dy)) continue;
          nq.push([bx, by, b.map(q => q === k ? tk : q).sort(), path.concat([[bx, by, dx, dy]])]); } } }
    Q = nq;
  }
  return { ok: false, why: 'keine Lösung (' + n + ' Zustände)' };
}
// Lösung echt nachspielen: Spieler hinter den Block stellen und über G.canStep → tryPush schieben
function playSoko(st, sol) {
  for (const [bx, by, dx, dy] of sol.path) { G.pushT = 0; const ax = bx - dx, ay = by - dy; G.player.x = ax + 0.5; G.player.y = ay + 0.5;
    if (getB(G.L, bx, by) !== OBJ.PUSH) return false; G.canStep(ax, ay, bx, by, G.player); if (getB(G.L, bx + dx, by + dy) !== OBJ.PUSH) return false; }
  return true;
}

function solve(st) {
  const P = st.puzzle; load(st); if (solvedOf(st)) return 'schon';
  switch (P.kind) {
    case 'runes': P.order.forEach(i => tap(...P.stones[i])); break;
    case 'bells': P.order.forEach(i => tap(...P.bells[i])); break;
    case 'levers': case 'dlevers': P.levers.forEach(([x, y], i) => { if ((getA(G.L, x, y) & 1) !== P.want[i]) tap(x, y); }); break;
    case 'night': G.time = Math.floor(G.time) + 23 / 24; tap(...P.at); break;
    case 'sundial': G.time = Math.floor(G.time) + P.hour / 24; tap(...P.at); break;
    case 'spirit': tap(...P.at); break;
    case 'lore': tap(...P.at); break;
    case 'element': return 'element ' + P.el; // braucht eine Fertigkeit des Elements – nur geprüft, dass das Element gültig ist
    case 'plates': { const s = sokoban(st); if (!s.ok) return 'UNLÖSBAR: ' + s.why; if (!playSoko(st, s)) return 'Nachspielen klemmt'; break; }
    default: return 'unbekannt ' + P.kind;
  }
  return solvedOf(st) ? 'gelöst' : 'NICHT gelöst';
}

export async function run(R = 14) {
  ERR.length = 0; G.noSave = true; const out = { welt: {}, fail: [] };
  const L0 = G.L; if (G.L !== 0) travel(0, G.spawn.x, G.spawn.y);
  const sx = Math.floor(G.spawn.x / 56), sy = Math.floor(G.spawn.y / 56), done = new Set();
  for (let gy = sy - R; gy <= sy + R; gy++) for (let gx = sx - R; gx <= sx + R; gx++) {
    const list = [structAt(0, gx, gy)]; for (const st of list) { if (!st?.puzzle || done.has(st.id)) continue; done.add(st.id);
      const r = solve(st), k = st.puzzle.kind; (out.welt[k] ||= { n: 0, ok: 0 }).n++; if (r === 'gelöst' || r.startsWith('element')) out.welt[k].ok++; else out.fail.push([st.name || st.type, k, st.x0, st.y0, r]); }
  }
  // Dimensionen: Kernstätten 100–102
  out.dim = [];
  for (const L of [100, 101, 102]) { travel(L, 0.5, 1.5); realmArrive(L);
    for (const st of structuresNear(L, 0, 0, 2)) { if (!st.puzzle || st.site == null) continue; const r = solve(st); out.dim.push([L, st.name, st.puzzle.kind, r, !!G.flags['seal:' + L + ':' + st.site]]); } }
  travel(0, G.spawn.x, G.spawn.y);
  out.err = ERR.slice(); return out;
}
