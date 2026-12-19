// Prüfstand Story (17.12.2026, Masterplan Etappe 9): spielt die Geschichte in vielen Testwelten automatisch durch, Quest für Quest,
// vom Prolog bis zum Ende des Nachspiels (ohne die offenen Sammelziele e1–e5).
// Je Quest wird festgehalten:
//   Ort/Pfeil  – liefert questTarget() ein Ziel mit Koordinaten (oder nur einen Hinweis)?
//   zu Fuß     – Weg vom aktuellen Standort zum Ziel nach den echten Laufregeln (G.canStep: Waten, Klippen, Rampen, Kantensprung nach Süden),
//                sonst „nur mit Abbauen“ (Bäume, Felsen, Höhlenwand weg) oder „nicht erreichbar“. Erst danach wird hinteleportiert.
//   Szene      – wie viele Szenen gelaufen sind
//   Fehler     – Konsolenfehler und Ausnahmen während der Quest
//   Ergebnis   – ok, oder HÄNGT (dann wird die Quest erzwungen, damit der Rest der Geschichte trotzdem geprüft wird)
// Abkürzungen, die der Prüfstand nimmt (werden je Quest notiert): Gegner fallen sofort, die Gruppe wird geheilt, Sammel-/Herstellziele
// werden geschenkt, Rätsel nach einer Weile als gelöst markiert (Lösbarkeit prüft ein eigener Test), Uhrzeit wird vorgedreht.
// Benutzung im Testfenster (?nosave=1):  const P = await import('/blockcraft2d/tools/pruefstand_story.js'); P.run([seed1, seed2 …])
// Fortschritt: P.PS.now, Ergebnisse: P.PS.res; jede fertige Welt wird nach tools/pruefstand_story.json gespeichert (POST /__save, serve.py).
import * as g from '../js/game.js';
import { QUESTS, GROUPS } from '../js/story.js';
import * as sc from '../js/scene.js';
import * as w from '../js/world.js';
import { OBJ, DB, K } from '../js/data.js';
import * as rb from '../js/rueckblende.js';
import { closePanel } from '../js/ui.js';
import { heroStats } from '../js/game.js';
import { Mob } from '../js/entities.js';
import { hasGift } from '../js/hearts.js';

const G = g.G;
export const PS = { res: [], now: '', stop: false, errs: [] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const key = k => { for (const t of [window, document]) { t.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true })); t.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: k, bubbles: true })); } };
const tick = (n, dt = 0.1) => { for (let i = 0; i < n; i++) g.update(dt); };
const END = QUESTS.findIndex(q => q.id === 'e1'); // Sammelziele des Nachspiels werden nicht durchgespielt

// ------------------------------------------------------------------ Fehler mitschneiden
let curQ = null;
function hookErrors() {
  if (PS.hooked) return; PS.hooked = 1;
  const oe = console.error.bind(console); console.error = (...a) => { PS.errs.push({ q: curQ, m: a.map(x => x?.stack || String(x)).join(' ').slice(0, 300) }); oe(...a); };
  window.addEventListener('error', e => PS.errs.push({ q: curQ, m: (e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno).slice(0, 300) }));
  window.addEventListener('unhandledrejection', e => PS.errs.push({ q: curQ, m: String(e.reason?.stack || e.reason).slice(0, 300) }));
}

// ------------------------------------------------------------------ Szenen und Fenster
let rnd = Math.random;
async function drive(rec) {
  let n = 0, lastI = -1, lastS = null;
  while (sc.sceneOn() && n < 1500) {
    if (G.panel) { try { closePanel(); } catch { G.panel = null; } } // offene Fenster halten auch Szenen an
    n++; tick(2, 0.06); const s = sc.sceneState();
    if (s && (s.i !== lastI || s.steps !== lastS)) { lastI = s.i; lastS = s.steps; if (s.cur?.ch && rec) { const k = (rnd() * s.cur.ch.length) | 0; for (let j = 0; j < k; j++) key('ArrowDown'); rec.wahl = (rec.wahl || '') + k; } }
    key('Enter'); await sleep(2);
  }
  if (rec) rec.scenes = (rec.scenes || 0) + 1;
}
async function undlg() {
  for (let i = 0; i < 12 && (G.dlg || G.panel) && !sc.sceneOn(); i++) {
    if (G.panel) { try { closePanel(); } catch { G.panel = null; } continue; }
    const D = document.getElementById('dialog');
    // Gespräch: weiterklicken; am Ende mit Auswahl (Handeln, Schmiede …) „Tschüss“ nehmen, sonst öffnet sich ein Fenster
    const bye = D?.querySelector('.opt.ghost'); if (bye) { bye.click(); await sleep(5); continue; }
    if (D) { D.click(); D.click(); await sleep(20); continue; }
    key('Escape'); await sleep(20);
  }
}
const heal = () => { for (const P of G.party) { const m = heroStats(P).max; P.hp = m; } };

// ------------------------------------------------------------------ Gegner
function killNear(r = 18) {
  let n = 0; const p = G.player;
  for (const m of [...G.mobs]) {
    if (m.dead || m.hp <= 0 || m.fled || m.D?.beh === 'passive') continue;
    if (!(m.anger || m.hostile || m.boss || m.D?.beh === 'caster')) continue;
    if (dist(m.x, m.y, p.x, p.y) > r) continue;
    for (let k = 0; k < 80 && G.mobs.includes(m) && !m.dead && !m.fled && !sc.sceneOn(); k++) { g.damageMob(m, 9999, { el: k % 4 }); if (m.immune || m.imm) tick(3); }
    n++; if (sc.sceneOn()) break;
  }
  return n;
}

// ------------------------------------------------------------------ Erreichbarkeit (A*, echte Laufregeln)
const P0 = { isPlayer: true };
function stepOk(L, ax, ay, bx, by) {
  const b = w.getB(L, bx, by); if (b === OBJ.PUSH) return false;
  // Lava mit Eishauch (Frost-Gabe): erstarrt beim Dagegenlaufen, also begehbar, wenn die Höhe passt
  if (L === 0 && w.getF(L, bx, by) === w.ID.lava && hasGift('frost')) return !w.isCliff(0, bx, by) && w.getH(0, ax, ay) === w.getH(0, bx, by) && !(b && b < 60000);
  return G.canStep(ax, ay, bx, by, P0);
}
function mineOk(L, ax, ay, bx, by) {
  const b = w.getB(L, bx, by), f = w.getF(L, bx, by);
  if (!f || f === w.ID.water || f === w.ID.lava || f === w.ID.bedrock) return false;
  if (b === OBJ.DOOR || b === OBJ.GATE || b === OBJ.PUSH) return false;
  if (L === 0 && w.getH(L, ax, ay) !== w.getH(L, bx, by)) return false;
  return true;
}
// A* mit Binärheap
function reachFast(L, sx, sy, tx, ty, mine, max = 220000) {
  sx = Math.floor(sx); sy = Math.floor(sy); tx = Math.floor(tx); ty = Math.floor(ty);
  const H = [], push = (f, x, y, c) => { H.push([f, x, y, c]); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
  const K = (x, y) => (x + 50000) * 100000 + (y + 50000), gS = new Map(), h = (x, y) => (Math.abs(x - tx) + Math.abs(y - ty)) * 1.2;
  push(h(sx, sy), sx, sy, 0); gS.set(K(sx, sy), 0); let nodes = 0;
  while (H.length) {
    const [, x, y, c] = pop(); if (c > (gS.get(K(x, y)) ?? 1e18)) continue;
    if (Math.abs(x - tx) + Math.abs(y - ty) <= 2) return { ok: true, len: c, nodes };
    if (++nodes > max) return { ok: null, nodes };
    const nb = [[x + 1, y, 1], [x - 1, y, 1], [x, y + 1, 1], [x, y - 1, 1]];
    if (L === 0 && w.isCliff(0, x, y + 1) && !w.isRamp(0, x, y + 1) && w.getH(0, x, y) - w.getH(0, x, y + 2) === 1 && w.walkable(0, x, y + 2)) nb.push([x, y + 2, 2]);
    for (const [nx, ny, k] of nb) {
      let cost = 0; if (k === 2 || stepOk(L, x, y, nx, ny)) cost = k; else if (mine && mineOk(L, x, y, nx, ny)) cost = 4; else continue;
      const kk = K(nx, ny), nc = c + cost; if ((gS.get(kk) ?? 1e18) <= nc) continue; gS.set(kk, nc); push(nc + h(nx, ny), nx, ny, nc);
    }
  }
  return { ok: false, nodes };
}
export function walkCheck(L, sx, sy, tx, ty) {
  const a = reachFast(L, sx, sy, tx, ty, false); if (a.ok) return 'zu Fuß';
  const b = reachFast(L, sx, sy, tx, ty, true); if (b.ok) return a.ok === null ? 'zu weit (mit Abbauen ok)' : 'nur mit Abbauen';
  return a.ok === null && b.ok === null ? 'zu weit zum Prüfen' : 'NICHT ERREICHBAR';
}

// ------------------------------------------------------------------ Bewegen und Bedienen
function freeNear(L, x, y, r1 = 5) {
  x = Math.floor(x); y = Math.floor(y);
  for (let r = 0; r <= r1; r++) for (let k = 0; k < Math.max(1, r * 8); k++) { const a = k / Math.max(1, r * 8) * 6.283, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r);
    if (w.walkable(L, X, Y) && !w.getB(L, X, Y) && !G.solidAt(X, Y) && w.getF(L, X, Y) !== w.ID.water) return [X, Y]; }
  return null;
}
function goNear(t) { const s = freeNear(G.L, t.x, t.y, 6); if (s) g.travel(G.L, s[0] + 0.5, s[1] + 0.5); else g.travel(G.L, t.x, t.y); tick(4); }
// Wie ein Spieler, der der Geschichte folgt: nur Story-Figuren ansprechen und nur Story-Dinge bedienen (Treppen, Herzen, Tore, Quest-Requisiten).
// Werkbank, Wegstein, Handel usw. würden Fenster öffnen, und solange ein Fenster offen ist, lösen die Akte keine Szene aus.
const SKIP = /Hinauf \(Etage\)|Wegstein|Werkbank|Ofen|Sägewerk|Webstuhl|Truhe|Handeln|Schmiede|Brauen|Kochen|Heim|Schlafen|Trinken|Rasten|Beten|Ziehen|Läuten|Schrein|Siegel|Untersuchen|Farbe schöpfen|Ausmalen|Brücke malen/;
// Am Ziel nichts zum Bedienen: Story-Dinge im Umkreis von 3 Feldern suchen (Herzkristall auf dem Podest, Zellentür, Ventil …) und davor treten
const OBJS = new Set(Object.values(OBJ));
function useAround(t, q) {
  const tx = Math.floor(t.x), ty = Math.floor(t.y);
  for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = tx + dx, y = ty + dy, b = w.getB(G.L, x, y); if (!b || !(OBJS.has(b) || b >= 60100) || b === OBJ.STAIR_UP || b === OBJ.STAIR_DN || b === OBJ.BED) continue; // Haustreppen führen nur in Etagen
    for (const [ox, oy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const X = x + ox, Y = y + oy; if (!w.walkable(G.L, X, Y) || w.getB(G.L, X, Y)) continue;
      g.travel(G.L, X + 0.5, Y + 0.5); tick(1); G.player.dir = oy > 0 ? 'up' : oy < 0 ? 'down' : ox > 0 ? 'left' : 'right';
      const lab = useHere(q); if (lab) return lab; break; } }
  return null;
}
let loose = false; // nach längerem Warten auch mit unmarkierten Story-Figuren reden (z. B. Gefangene mit dem Schlüssel befreien)
function useHere(q) {
  const it = g.findInteract(); if (!it) return null;
  if (it.kind === 'npc' && q?.s.talk && it.n.sid !== q.s.talk && it.n.role !== q.s.talk) PS.wrongTalk = (PS.wrongTalk || 0) + 1; // zählt, wie oft trotz Nähe die falsche Figur drankäme
  if (it.kind === 'npc') { const n = it.n; if (!(n.mark || n.role === 'captive' || n.role === 'heart' || (loose && n.sid) || (q?.s.talk && (q.s.talk === n.role || q.s.talk === n.sid)))) return null; }
  else if (it.kind === 'obj' && (SKIP.test(it.label || '') || it.b === OBJ.BED || it.b === OBJ.STAIR_UP)) return null;
  g.interact(it); return it.label || it.kind;
}
function puzzleShortcut() {
  const p = G.player; let n = 0;
  for (const st of w.structuresNear(G.L, p.x, p.y, 1)) { const P = st.puzzle; if (!P || G.puz[st.id]?.solved) continue; if (dist(st.x0 + st.w / 2, st.y0 + st.h / 2, p.x, p.y) > 18) continue;
    G.puz[st.id] = { prog: 0, solved: 1 }; if (P.door) w.setA(G.L, P.door[0], P.door[1], 1); G.stats.solved[P.kind] = (G.stats.solved[P.kind] || 0) + 1; G.stats.solvedIds.push(st.id); g.questEvent('solve', P.kind); n++; }
  return n;
}
function satisfy(q, rec) {
  const s = q.s; let did = '';
  if (s.get) { const k = (GROUPS[s.get] || [K(s.get)])[0]; g.give(k, s.n || 1, { quiet: true }); did = 'geschenkt'; }
  if (s.craft != null) { g.questEvent('craft', s.craft); did = 'hergestellt'; }
  if (s.tier) { const e = Object.entries(DB.tool).find(([, T]) => T.tier >= s.n && (s.tier === 'any' || T.tp === s.tier)); if (e) { g.give(isNaN(+e[0]) ? e[0] : +e[0], 1, { quiet: true }); did = 'Werkzeug geschenkt'; } }
  if (s.kill && !G.mobs.some(m => !m.dead && (s.kill === 'any' || [].concat(s.kill).includes(m.kind)))) { const kind = s.kill === 'any' ? 'slime' : [].concat(s.kill)[0], sp = freeNear(G.L, G.player.x + 3, G.player.y, 6);
    if (sp) { G.mobs.push(new Mob(kind, sp[0] + 0.5, sp[1] + 0.5, 1)); did = 'Gegner hergeholt'; } }
  if (did && !rec.note.includes(did)) rec.note.push(did);
}
async function memoryStep(rec) {
  rec.memIt = (rec.memIt || 0) + 1;
  if (rec.memIt > 14) { rb.rbSkip(); tick(6); await sleep(600); tick(6); if (!rec.note.includes('Rückblende übersprungen')) rec.note.push('Rückblende übersprungen'); return; }
  const t = rb.rbTarget();
  if (t && t.x != null) { if (dist(t.x, t.y, G.player.x, G.player.y) > 1.6) { const s = freeNear(G.L, t.x, t.y, 3); if (s) g.travel(G.L, s[0] + 0.5, s[1] + 0.5); tick(2); }
    const p = G.player; for (let r = 0; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = Math.floor(t.x) + dx, y = Math.floor(t.y) + dy, b = w.getB(G.L, x, y); if (b && rb.rbLabel(b, x, y)) { rb.rbUse(b, x, y); tick(3); return; } }
  }
  tick(10);
}

// ------------------------------------------------------------------ Eine Quest
async function playQuest(i, seedRec) {
  const q = QUESTS[i]; curQ = q.id;
  const rec = { id: q.id, ch: q.ch, st: 'offen', it: 0, scenes: 0, tg: null, walk: '-', hint: null, note: [], errs: 0 };
  const e0 = PS.errs.length, t0 = performance.now(); let atT = 0, lastKey = ''; loose = false;
  for (let it = 0; it < 90 && !PS.stop; it++) {
    rec.it = it; await sleep(25); if (G.qi !== i) break; // echte Zeit lassen: einige Abläufe hängen an setTimeout (Kiros Flucht, Heil-Meldungen)
    if (it === 3 || it === 20) satisfy(q, rec);
    await undlg(); heal();
    if (sc.sceneOn()) { await drive(rec); continue; }
    if (G.dead) { await sleep(2400); tick(3); rec.note.includes('Ohnmacht') || rec.note.push('Ohnmacht'); continue; }
    if (rb.memoryOn() || G.L === 104) { await memoryStep(rec); continue; }
    // in einer Hausetage gelandet (L50–99): wieder hinunter, dort gibt es keine Story-Ziele
    if (G.L >= 50 && G.L < 100) { g.travel(0, G.player.x, G.player.y + 1); tick(3); rec.note.includes('Hausetage') || rec.note.push('Hausetage'); continue; }
    // Kampf: höchstens 4 Runden am Stück, dann weiter zum Ziel (manche Wesen kommen ständig nach oder sind kurz unverwundbar)
    if ((rec.kr = (rec.kr || 0) + 1) <= 4 && killNear()) { await sleep(150); tick(4); continue; }
    if (rec.kr > 8) rec.kr = 0;
    // in einer Dimension, aber die Quest spielt in der Oberwelt: durchs Tor zurück
    if (G.L >= 100 && G.L <= 103 && q.id !== 'n4' && it % 4 === 1) { g.travel(G.L, 0.5, 0.5); tick(2); G.player.dir = 'up'; useHere(q) || useAround({ x: 0, y: -1 }, q); await sleep(1100); tick(4); G.player.dir = 'down'; continue; }
    let t = null; try { t = g.questTarget(); } catch (e) { PS.errs.push({ q: q.id, m: 'questTarget: ' + e.message }); }
    { const tr = 'L' + G.L + ' ' + Math.round(G.player.x) + ',' + Math.round(G.player.y) + ' → ' + (t ? (t.label || t.hint || '?') + (t.x != null ? ' @' + Math.round(t.x) + ',' + Math.round(t.y) : '') : '–');
      rec.trace ||= []; if (rec.trace[rec.trace.length - 1] !== tr) { rec.trace.push(tr); if (rec.trace.length > 8) rec.trace.shift(); } }
    if (t && t.x != null) {
      const tk = Math.round(t.x) + ',' + Math.round(t.y) + ',' + G.L;
      if (tk !== lastKey) { lastKey = tk; atT = 0;
        const wk = walkCheck(G.L, G.player.x, G.player.y, t.x, t.y);
        if (!rec.tg) { rec.tg = (t.label || 'Ziel') + ' @' + Math.round(t.x) + ',' + Math.round(t.y) + (G.L ? ' L' + G.L : ''); rec.walk = wk; }
        else if (wk === 'NICHT ERREICHBAR' && rec.walk !== wk) { rec.walk = wk + ' (' + (t.label || 'Ziel') + ')'; } }
      if (dist(t.x, t.y, G.player.x, G.player.y) > 2.4 && rec.goes !== tk) { rec.goes = tk; goNear(t); continue; } // ein Sprung je Ziel; danach gilt „da“
      atT++; tick(6); loose = atT > 10; // erst warten: die meisten Szenen starten von selbst, sobald man da ist
      if (loose && atT % 5 === 0) { const n = G.npcs.filter(o => o.sid && dist(o.x, o.y, t.x, t.y) < 10).sort((a, b) => dist(a.x, a.y, t.x, t.y) - dist(b.x, b.y, t.x, t.y))[(atT / 5) % 3 | 0];
        if (n) { g.travel(G.L, n.x, n.y + 1); tick(1); useHere(q); if (G.dlg && !sc.sceneOn()) await undlg(); } }
      if (atT >= 2 && atT % 2 === 0 && !sc.sceneOn() && !G.dlg) { const lab = useHere(q) || (atT % 4 === 0 && useAround(t, q)); if (G.dlg && !sc.sceneOn()) await undlg();
        // Tore und Treppen blenden über: abwarten und umdrehen, sonst geht es beim Ankommen gleich wieder zurück durchs Tor
        if (/Tor|Portal|Hinab|Hinauf/.test(lab || '')) { await sleep(1100); tick(4); G.player.dir = 'down'; lastKey = ''; } }
      if (atT === 14 && q.id === 'kf3') { const f = G.flags; f.kfP = { A: 1, B: 1, C: 1 }; rec.note.push('Pumpen-Rätsel abgekürzt'); }
      if (atT === 8 && puzzleShortcut()) rec.note.push('Rätsel abgekürzt');
    } else {
      if (t?.hint && !rec.hint) rec.hint = t.hint;
      // in einer Dimension ohne Ziel: zum Tor bei der Ankunft (führt zurück in die Oberwelt)
      if (G.L >= 100 && G.L <= 103 && atT >= 3 && /gefunden|Zurück/.test(t?.hint || '') && atT % 3 === 0) { g.travel(G.L, 0.5, 0.5); tick(2); G.player.dir = 'up'; useHere(q) || useAround({ x: 0, y: -1 }, q); await sleep(1100); tick(4); G.player.dir = 'down'; }
      tick(8); atT++;
      if (atT === 6 && puzzleShortcut()) rec.note.push('Rätsel abgekürzt');
    }
    if (it > 25 && it % 6 === 0) { G.time += 0.17; if (!rec.note.includes('Zeit vorgedreht')) rec.note.push('Zeit vorgedreht'); }
    if (it > 40 && it % 10 === 0) { // letzte Hilfen: in der Nähe alles bedienen, Rätsel abkürzen
      puzzleShortcut(); }
  }
  if (G.qi === i) {
    rec.st = 'HÄNGT'; rec.wo = (G.L ? 'L' + G.L + ' ' : '') + Math.round(G.player.x) + ',' + Math.round(G.player.y);
    rec.qd = (q.d || '').slice(0, 140);
    g.questEvent('scene', q.id); tick(3); await undlg(); if (sc.sceneOn()) await drive(rec); if (G.qi === i) { G.qi++; G.qp = 0; }
  } else { rec.st = 'ok'; delete rec.trace; }
  delete rec.kr; delete rec.goes; delete rec.memIt;
  rec.errs = PS.errs.length - e0; if (rec.errs) rec.errT = PS.errs.slice(e0, e0 + 3).map(e => e.m);
  rec.ms = Math.round(performance.now() - t0);
  return rec;
}

// ------------------------------------------------------------------ Eine Welt
// Echter Start wie ein Spieler: frisch geladene Seite, Titelbild, „Neues Abenteuer“ mit vorgegebenem Seed (Math.random einmal festgelegt)
export async function boot(seed) {
  const btn = [...document.querySelectorAll('#t-btns button')].find(b => /Neues Abenteuer/.test(b.innerText)); if (!btn) return false;
  // während des Klicks liefert Math.random immer denselben Wert (Startgeräusche würfeln vorher auch), gleich danach wieder echt
  const R0 = Math.random; Math.random = () => (seed + 0.5) / 1e9; setTimeout(() => { Math.random = R0; }, 0);
  G.noSave = true; btn.click(); for (let i = 0; i < 40 && !document.body.classList.contains('playing'); i++) await sleep(100); await sleep(600); G.noSave = true; return G.seed;
}
export async function runSeed(seed, from = 0, to = END, booted = false) {
  hookErrors(); G.noSave = true;
  let s = seed >>> 0 || 1; rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0) / 4294967296);
  if (!booted) Object.assign(G, { flags: {}, puz: {}, known: new Map(), opened: new Set(), wps: [], jobs: [], qi: 0, qp: 0, lv: 1, xp: 0, coins: 0, time: 0.32, day: 1, home: null, dimReturn: null,
    stats: { kills: {}, solved: {}, solvedIds: [], bosses: {}, lore: [], dims: [], depthMax: 0, crafted: {}, steps: 0 }, mobs: [], npcs: [], drops: [], shots: [], inv: new Array(36).fill(null), equip: [null, null, null, null] });
  if (!booted) g.newGame(seed); tick(5); await undlg();
  const W = { seed, q: [], t0: Date.now() }; PS.cur = W;
  for (let i = from; i < to && !PS.stop; i++) {
    if (G.qi > i) continue; if (G.qi < i) G.qi = i;
    PS.now = 'Welt ' + seed + ' · Quest ' + QUESTS[i].id + ' (' + i + '/' + to + ')';
    const r = await playQuest(i, W); W.q.push(r);
    if (r.st !== 'ok') console.warn('[Prüfstand]', seed, r.id, r.st, r.tg, r.walk, r.note.join(','));
  }
  W.ms = Date.now() - W.t0; W.errs = PS.errs.length;
  try { await fetch('/__save/tools/pruefstand/story_' + seed + '.json', { method: 'POST', body: JSON.stringify(W) }); } catch {}
  return W;
}
// Im Hintergrund starten (Seite bleibt bedienbar), Stand über PS.now / PS.done abfragen
// Automatik über viele Welten: Warteschlange in localStorage, nach jeder Welt lädt die Seite neu (frische Module, wie ein neuer Spielstart)
//   localStorage.ps_queue = JSON.stringify([seed …]); location = '/blockcraft2d/?nosave=1&pruefstand=1'
export async function auto() {
  const Q = JSON.parse(localStorage.ps_queue || '[]'); if (!Q.length) { PS.now = 'Warteschlange leer'; return; }
  const seed = Q[0]; await sleep(1500); PS.now = 'startet ' + seed;
  const ok = await boot(seed); const W = await runSeed(ok ? G.seed : seed, 0, END, !!ok);
  localStorage.ps_queue = JSON.stringify(Q.slice(1)); localStorage.ps_last = JSON.stringify({ seed, at: Date.now(), ok: W.q.filter(r => r.st === 'ok').length, n: W.q.length });
  if (Q.length > 1) setTimeout(() => location.reload(), 800); else PS.now = 'alle fertig';
}
export const play = i => playQuest(i); // Test einer einzelnen Quest im aktuellen Spielstand
export const qIdx = id => QUESTS.findIndex(q => q.id === id);
export function start(seed, from = 0, to = END) { PS.done = null; PS.now = 'startet'; boot(seed).then(ok => runSeed(ok ? G.seed : seed, from, to, !!ok)).then(W => { PS.done = W; PS.now = 'fertig'; }, e => { PS.now = 'Abbruch: ' + (e?.stack || e); }); return 'läuft'; }
export async function run(seeds, o = {}) {
  PS.stop = false; PS.res = o.keep ? PS.res : [];
  for (const sd of seeds) {
    if (PS.stop) break; const W = await runSeed(sd, o.from || 0, o.to || END); PS.res.push(W);
    try { await fetch('/__save/tools/pruefstand_story.json', { method: 'POST', body: JSON.stringify(PS.res) }); } catch {}
  }
  PS.now = 'fertig'; return PS.res;
}
// Kurzfassung: je Welt die Quests, die hängen, nicht zu Fuß erreichbar sind oder Fehler werfen
export const summary = () => PS.res.map(W => ({ seed: W.seed, min: Math.round(W.ms / 60000), bad: W.q.filter(r => r.st !== 'ok' || r.errs || /NICHT|nur mit/.test(r.walk)).map(r => r.id + ':' + r.st + (r.errs ? ' E' + r.errs : '') + (/NICHT|nur mit/.test(r.walk) ? ' ' + r.walk : '')) }));
