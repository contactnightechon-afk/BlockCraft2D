// Szenen (12.12.2026, docs/GESCHICHTE.md Abschnitt 10): Story-Momente wie in den 2D-Pokémon-Spielen.
// Eine Szene ist eine Liste von Schritten. Während sie läuft, steht der Spieler still, Gegner warten, die Oberfläche blendet aus.
// Textbox: Pergament (Standard), Bühne (große Brustbilder, für große Momente), Sprechblase (Nebenbei-Satz).
// Im Text: [g]…[/g] hebt hervor, [s]…[/s] zittert, [w]…[/w] wellt, | ist eine kurze Pause.
//
// Schritte:
//   { say: 'ansel', t: 'Text' }                 Pergament-Box; big: 1 = Bühne, other: 'kiro' = zweites Brustbild (dunkel)
//   { ch: ['A', 'B'], key: 'c1' }             Wahl, Ergebnis in S.pick.c1 (und G.flags['sc_' + key])
//   { if: ['c1', 0], ...Schritt }             Schritt nur, wenn die Wahl passt
//   { emote: 'ansel', e: '!' }                ! ? … ♪ drop (Schweißtropfen) über dem Kopf
//   { walk: 'ansel', to: 'brix', near: 1.3 }  läuft auf begehbarem Weg hin (to: Akteur oder [x, y]); nowait: 1 = nicht abwarten
//   { face: 'ansel', to: 'brix' }             dreht sich hin
//   { cam: 'ansel' | [x, y] | null, t: 1 }    Kamera fährt hin (null = zurück zum Helden)
//   { wait: 0.6 }  { shake: 0.4 }  { flash: 1 }  { fade: 1 | 0 }  { stage: 1 | 0 }
//   { spawn: 'kiro', look: ['story_a', 0, 1], at: [x, y], name: 'Kiro' }   { remove: 'kiro' }
//   { bark: 'jorin', t: 'Text' }              Sprechblase ohne Warten
//   { pose: 'kiro', i: 1 }                    zeigt das zweite Bild der Figur (0 = erstes, null = normal)
//   { sfx: 'quest' }  { mood: 'cave' }  { do: () => … }
//   { paint: 4 }                              Erinnerungs-Gemälde (a3_bild) oben mittig, bis { paint: null }; Erinnerungstext rutscht darunter
//   { paint: 1, sh: 'sp_bild' }               dasselbe aus einem anderen Gemälde-Blatt (192er-Zellen)
// Außerhalb von Szenen: freeBark(k, text) zeigt eine Sprechblase über der gespielten Figur (js/unterwegs.js)
import { G } from './game.js';
import { R } from './render.js';
import { ART, TS, sheetCell, mk } from './art.js';
import { Npc, Bits, moveBody } from './entities.js';
import { canStep } from './world.js';
import { sfx, voice, setMood } from './audio.js';

const FONT = 'PixelFont, monospace', P = 3;
// Sprecher mit festem Bild; Dorfleute nehmen Name und Bild ihrer Figur
export const SPK = {
  ansel: { n: 'Ältester Ansel', c: '#e0a943', look: ['npcs1', 0] },
  brix: { n: 'Brix', c: '#6fb7ff', look: ['hero_brix', 0] },
  kiro: { n: 'Kiro', c: '#b07cf0', look: ['story_a', 0] },
  cydan: { n: 'Cydan', c: '#c9a06a', look: ['story_a', 4] },
  mira: { n: 'Mira', c: '#58b6ff', look: ['hero_mira', 0] },
  volt: { n: 'Volt', c: '#ffd94a', look: ['hero_volt', 0] },
  fern: { n: 'Fern', c: '#7ed46a', look: ['hero_fern', 0] },
};
const ROLECOL = { smith: '#d97a4a', baker: '#e8b04a', farmer: '#9ac24a', guard: '#7a9ad9', scholar: '#c08ad9', kid: '#f08aa8', trader: '#d9b34a', hunter: '#8ab070', fisher: '#58b6ff', seer: '#b07cf0', alchemist: '#6ad0b0', priestess: '#f0e08a' };

let S = null;               // laufende Szene
export const sceneOn = () => !!S;
export const sceneState = () => S; // für Tests in der Konsole

// ------------------------------------------------------------------ Start
/** Spielt eine Szene ab. actors: { name: Npc oder G.player }. Liefert ein Promise, das am Ende erfüllt wird. */
export function playScene(steps, actors = {}, o = {}) {
  if (S) return Promise.resolve(false);
  return new Promise(res => {
    S = { steps, i: -1, cur: null, ts: 0, now: 0, actors: { brix: G.player, ...actors }, pick: {}, emotes: {}, box: null, bark: null, stage: 0, stageT: 0,
      shake: 0, flash: -9, fade: 0, fadeT: -9, fadeTo: 0, cap: o.cap || '', done: res, spawned: [] };
    // In Szenen spielt man immer Brix: die Spielfigur IST „brix“. Wer gerade Mira/Volt/Fern steuert, stünde sonst doppelt da
    // (einmal als Spielfigur, einmal als Szenen-Figur daneben). Danach übernimmt wieder, wer vorher dran war.
    { const cur = G.party[G.act], bi = G.party.findIndex(h => h.id === 'brix'); S.prevHero = cur?.id; if (bi >= 0 && cur?.id !== 'brix') { G.act = bi; G.party[bi].hp = Math.max(1, G.party[bi].hp); } }
    G.dlg = 'scene'; G.input.mx = G.input.my = 0; G.input.atk = G.input.mineHold = G.input.dig = false;
    document.body.classList.add('scene');
    for (const [k, a] of Object.entries(S.actors)) if (!a) delete S.actors[k]; else if (a !== G.player) a.sc = 1;
    next();
  });
}
function end() {
  const s = S; if (!s) return; S = null;
  for (const a of Object.values(s.actors)) if (a && a !== G.player) { a.sc = 0; a.talk = 0; a.pose = null; }
  for (const n of s.spawned) { const i = G.npcs.indexOf(n); if (i >= 0 && !n.keep) G.npcs.splice(i, 1); }
  R.camT = null; R.camK = 0; G.dlg = null; document.body.classList.remove('scene');
  if (s.prevHero && s.prevHero !== 'brix') { const pi = G.party.findIndex(h => h.id === s.prevHero && h.hp > 0); if (pi >= 0) G.act = pi; }
  s.done(s.pick);
}
const actor = k => S ? S.actors[k] || G.npcs.find(n => n.sid === k) : null;

// Sprechblase außerhalb von Szenen (js/unterwegs.js): über der Figur, die man gerade spielt; der Text bringt den Namen des Sprechers mit
let FB = null;
export function freeBark(k, text, dur = 4.6) { FB = { k, text, t0: performance.now() / 1000, L: null, dur }; }
export const freeBarkOn = () => !!FB;
const spk = k => { const a = actor(k), d = SPK[k]; if (d) return d; if (a && a.look) return { n: a.name || k, c: ROLECOL[a.role] || '#c9b48a', look: [a.look[0], a.look[1]] }; return { n: k, c: '#c9b48a', look: null }; };

// ------------------------------------------------------------------ Ablauf
function next() {
  for (;;) {
    S.i++; const s = S.steps[S.i]; if (!s) { end(); return; }
    if (s.if && S.pick[s.if[0]] !== s.if[1]) continue;
    S.cur = s; S.ts = S.now; S.box = null;
    if (s.emote) { S.emotes[s.emote] = { e: s.e, t: S.now }; if (s.e === '!') sfx('ding'); continue; }
    if (s.face) { faceTo(actor(s.face), s.to); continue; }
    if (s.bark) { S.bark = { k: s.bark, text: s.t, t0: S.now, L: null }; continue; }
    if (s.shake) { R.shake = Math.max(R.shake || 0, 14); S.shake = S.now + s.shake; continue; }
    if (s.stage !== undefined) { S.stage = s.stage; S.stageT = S.now; continue; }
    if (s.sfx) { sfx(s.sfx); continue; }
    if (s.mood) { setMood(s.mood); continue; }
    if (s.paint !== undefined) { S.paint = s.paint == null ? null : { i: s.paint, t0: S.now, sh: s.sh }; continue; }
    if (s.do) { try { s.do(S); } catch (e) { console.error(e); } continue; }
    if (s.remove) { const a = actor(s.remove); if (a) { const i = G.npcs.indexOf(a); if (i >= 0) G.npcs.splice(i, 1); delete S.actors[s.remove]; } continue; }
    if (s.spawn) { const n = new Npc({ x: s.at[0], y: s.at[1], civ: null, role: s.role || 'story', look: s.look, seed: 1, id2: 'scene:' + s.spawn, name: s.name || s.spawn, sid: s.spawn });
      n.sc = 1; n.dir = s.dir || 1; G.npcs.push(n); S.actors[s.spawn] = n; S.spawned.push(n); if (s.keep) n.keep = 1; continue; }
    if (s.cam !== undefined) { const t = camPos(s.cam); R.camT = t; R.camK = 2.6; if (!t) { R.camK = 0; } if (s.snap && t) { R.cam.x = t[0]; R.cam.y = t[1]; } S.camEnd = S.now + (s.t ?? 0.9); return; }
    if (s.walk) { const a = actor(s.walk); if (!a) continue; a.walkHop = null; a.walkGoal = target(s.to); a.path = pathTo(a, a.walkGoal, s.near ?? 1.2); a.walkT = 0; a.walkStuck = 0; tighten(a);
      if (s.nowait) { (S.walkers ||= []).push(a); continue; } return; }
    if (s.wait) return;
    if (s.flash) { S.flash = S.now; sfx('bolt'); return; }
    if (s.fade !== undefined) { S.fadeFrom = S.fade; S.fadeTo = s.fade; S.fadeT = S.now; return; }
    if (s.pose) { const a = actor(s.pose); if (a && a !== G.player) a.pose = s.i; continue; }
    if (s.say) { S.bark = null; S.box = S.last = { k: s.say, text: s.t, t0: S.now, L: null, big: s.big, other: s.other }; voice('chitter', 0.25); return; }
    // Wahl: der letzte Satz bleibt stehen, darüber die Antworten
    if (s.ch) { const l = S.last; S.box = { k: s.t ? 'brix' : l ? l.k : 'brix', text: s.t || (l ? l.text : ''), t0: S.now - 99, L: null, ch: s.ch, sel: 0, key: s.key }; return; }
    return;
  }
}
function camPos(c) { if (c === null) return null; if (Array.isArray(c)) return [c[0] * TS, c[1] * TS - 10]; const a = actor(c); return a ? [a.x * TS, a.y * TS - 10] : null; }
function target(t) { if (Array.isArray(t)) return t; const a = actor(t); return a ? [a.x, a.y] : null; }
function faceTo(a, t) { const p = target(t); if (!a || !p) return; if (a === G.player) { const dx = p[0] - a.x, dy = p[1] - a.y; if (Math.abs(dx) > Math.abs(dy) * 0.8) { a.dir = dx > 0 ? 'right' : 'left'; a.fx = dx > 0 ? 1 : -1; } else a.dir = dy > 0 ? 'down' : 'up'; } else a.dir = p[0] > a.x ? 1 : -1; }

// Weg über begehbare Felder (Breitensuche, höchstens 48 Felder weit): Figuren laufen nie durch Wände.
// Geprüft wird mit denselben Regeln wie beim Laufen (G.canStep: NPCs meiden z. B. Wasser), sonst plant der Weg Felder, an denen die Figur hängen bleibt.
const stepOk = (a, x0, y0, x, y) => (a === G.player ? canStep(G.L, x0, y0, x, y) : G.canStep(x0, y0, x, y, a)) && !G.solidAt(x, y);
function pathTo(a, t, near) {
  if (!t) return []; const sx = Math.floor(a.x), sy = Math.floor(a.y);
  const key = (x, y) => (x - sx + 64) * 256 + (y - sy + 64), prev = new Map([[key(sx, sy), -1]]), Q = [[sx, sy]];
  let end = null;
  for (let qi = 0; qi < Q.length && qi < 12000; qi++) {
    const [x, y] = Q[qi]; if (Math.hypot(x + 0.5 - t[0], y + 0.5 - t[1]) <= Math.max(near, 0.8)) { end = [x, y]; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (Math.abs(X - sx) > 48 || Math.abs(Y - sy) > 48) continue; const k = key(X, Y); if (prev.has(k) || !stepOk(a, x, y, X, Y)) continue; prev.set(k, key(x, y)); Q.push([X, Y]); }
  }
  if (!end) { a.walkHop = t; return []; }
  const pts = []; let k = key(end[0], end[1]);
  while (k !== -1 && k !== undefined) { const x = Math.floor(k / 256) - 64 + sx, y = (k % 256) - 64 + sy; pts.unshift([x + 0.5, y + 0.55]); k = prev.get(k); }
  pts.shift();
  // Ziel selbst (nicht nur Feldmitte), solange es nah genug liegt
  const last = pts[pts.length - 1]; if (last && Math.hypot(last[0] - t[0], last[1] - t[1]) > near) pts.push([t[0], t[1]]);
  return pts;
}
// Kein Weg oder festgefahren: die Figur springt mit einer Staubwolke auf ein freies Feld neben dem Ziel, statt an der Wand zu kleben
function hop(a, t) {
  a.walkHop = null; if (!t || a === G.player) return;
  for (let r = 0; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = Math.floor(t[0]) + dx, y = Math.floor(t[1]) + dy;
    if (Math.hypot(x + 0.5 - G.player.x, y + 0.5 - G.player.y) < 0.9 || !stepOk(a, x, y, x, y)) continue;
    const dust = ['#d8cfb8', '#a89f88', '#f3ecdc'];
    G.fx.push(new Bits(a.x, a.y - 0.4, dust, 10, { v: 1, up: 0.8, s: 2 })); a.x = x + 0.5; a.y = y + 0.55; G.fx.push(new Bits(a.x, a.y - 0.4, dust, 10, { v: 1, up: 0.8, s: 2 })); return;
  }
}
// Laufwege in Szenen kurz halten (19.12.2026): niemand läuft minutenlang außer Sicht oder einen weiten Umweg.
// Wer außer Sicht ist oder einen Umweg hätte, steht sofort ein paar Schritte vor dem Ziel auf seinem Weg (begehbar, da Teil des Weges)
// und läuft nur das letzte Stück sichtbar. Die Spielfigur springt nie, läuft lange Wege aber schneller.
function tighten(a) {
  const p = a.path, g = a.walkGoal; if (!p || !p.length || !g) { a.walkSpd = 0; return; }
  const direct = Math.hypot(g[0] - a.x, g[1] - a.y), off = a !== G.player && Math.hypot(a.x - G.player.x, a.y - G.player.y) > 9;
  if (a !== G.player && (off || p.length > Math.max(7, direct * 1.6 + 2))) {
    const keep = off ? 4 : 5, i = Math.max(0, p.length - keep - 1);
    if (i > 0) { const [x, y] = p[i]; if (!off) G.fx.push(new Bits(a.x, a.y - 0.4, ['#d8cfb8', '#a89f88', '#f3ecdc'], 8, { v: 1, up: 0.8, s: 2 })); a.x = x; a.y = y; p.splice(0, i + 1); }
  }
  a.walkSpd = (a === G.player ? 3.2 : 3.0) * Math.min(2.2, Math.max(1, p.length / 7));
}
function walkStep(a, dt) {
  if (a.walkHop) { hop(a, a.walkHop); return true; }
  const p = a.path; if (!p || !p.length) return true;
  a.walkT = (a.walkT || 0) + dt;
  if (a.walkT > 4) { const t = p[p.length - 1]; p.length = 0; if (a === G.player) { a.x = t[0]; a.y = t[1]; } else hop(a, a.walkGoal || t); return true; } // spätestens nach 4 s da
  const [x, y] = p[0], dx = x - a.x, dy = y - a.y, l = Math.hypot(dx, dy);
  if (l < 0.18) { p.shift(); return !p.length; }
  const spd = a.walkSpd || (a === G.player ? 3.2 : 3.0), ox = a.x, oy = a.y;
  moveBody(G, a, dx / l * spd, dy / l * spd, dt, a.r || 0.28);
  if (a === G.player) { if (Math.abs(dx) > Math.abs(dy) * 0.8) { a.dir = dx > 0 ? 'right' : 'left'; a.fx = dx > 0 ? 1 : -1; } else a.dir = dy > 0 ? 'down' : 'up'; }
  else if (Math.abs(dx) > 0.05) a.dir = dx > 0 ? 1 : -1;
  a.moving = true;
  if (Math.hypot(a.x - ox, a.y - oy) < 0.002) { if ((a.walkStuck += dt) > 0.6) { const t = p[p.length - 1]; p.length = 0; hop(a, a.walkGoal || t); return true; } } else a.walkStuck = 0;
  return false;
}

// ------------------------------------------------------------------ Takt (aus game.update)
export function sceneTick(dt) {
  if (!S) return; S.now += dt; const s = S.cur || {}, el = S.now - S.ts;
  if (S.walkers) S.walkers = S.walkers.filter(a => !walkStep(a, dt));
  if (s.walk) { const a = actor(s.walk); if (!a || walkStep(a, dt)) { if (a && s.face !== 0) faceTo(a, s.to); next(); } return; }
  if (s.cam !== undefined && S.now >= S.camEnd) { next(); return; }
  if (s.wait && el >= s.wait) { next(); return; }
  if (s.flash && el > 0.5) { next(); return; }
  if (s.fade !== undefined) { S.fade = S.fadeFrom + (S.fadeTo - S.fadeFrom) * Math.min(1, el / 0.6); if (el >= 0.6) next(); return; }
  // Kamera folgt dem laufenden Ziel weiter
  if (R.camT && typeof S.camFollow === 'string') { const t = camPos(S.camFollow); if (t) R.camT = t; }
}
/** Tippen / Taste: Text ganz zeigen, weiter, oder Antwort wählen */
function tap(vx, vy) {
  if (!S) return; const b = S.box; if (!b) return;
  if (b.ch) {
    if (vx != null && b.hit) { const k = b.hit.findIndex(h => vx >= h[0] && vx <= h[0] + h[2] && vy >= h[1] && vy <= h[1] + h[3]); if (k < 0) return; b.sel = k; }
    S.pick[b.key] = b.sel; G.flags['sc_' + b.key] = b.sel; sfx('click'); next(); return;
  }
  if (b.L && S.now - b.t0 < b.L.dur) { b.t0 = S.now - 99; return; }
  sfx('click'); next();
}
addEventListener('keydown', e => {
  if (!S) return; const k = e.key;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.repeat) return;
  const b = S.box;
  if (b && b.ch && (k === 'ArrowDown' || k === 'ArrowRight' || k === 's' || k === 'd')) { b.sel = (b.sel + 1) % b.ch.length; sfx('tab'); return; }
  if (b && b.ch && (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'w' || k === 'a')) { b.sel = (b.sel + b.ch.length - 1) % b.ch.length; sfx('tab'); return; }
  if (k === ' ' || k === 'Enter' || k === 'f' || k === 'e') tap();
}, true);
addEventListener('pointerdown', e => {
  if (!S) return; e.preventDefault(); e.stopImmediatePropagation();
  const V = view(); tap(e.clientX * (R.cv.width / innerWidth) / V.k, e.clientY * (R.cv.height / innerHeight) / V.k);
}, true);
addEventListener('pointermove', e => {
  if (!S || !S.box || !S.box.hit) return; const V = view(), vx = e.clientX * (R.cv.width / innerWidth) / V.k, vy = e.clientY * (R.cv.height / innerHeight) / V.k;
  const k = S.box.hit.findIndex(h => vx >= h[0] && vx <= h[0] + h[2] && vy >= h[1] && vy <= h[1] + h[3]); if (k >= 0) S.box.sel = k;
}, true);

// ------------------------------------------------------------------ Zeichnen
// Die Oberfläche wird in einer festen „Bildschirm-Auflösung“ (~960 × 440) gemalt, ganzzahlig vergrößert und sauber
// auf die echte Größe gebracht: gleich große Pixel auf jedem Gerät, Schrift bleibt scharf.
let OFF = null;
R.post = g => sceneDraw(g);
function view() { const cv = R.cv, k = Math.max(0.6, Math.min(cv.height / 440, cv.width / 960)); return { k, W: Math.round(cv.width / k), H: Math.round(cv.height / k), q: Math.max(1, Math.ceil(k)) }; }
const toV = (V, wx, wy) => [((wx * TS - R.ox) * R.scale) / V.k, ((wy * TS - R.oy) * R.scale) / V.k];
export function sceneDraw(g) {
  if (!S && FB && (performance.now() / 1000 - FB.t0 > FB.dur || G.dlg || G.panel || !G.player)) FB = null;
  if (!S && !FB) return; const V = view();
  if (!OFF || OFF.width !== V.W * V.q || OFF.height !== V.H * V.q) OFF = mk(V.W * V.q, V.H * V.q);
  const c = OFF.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, OFF.width, OFF.height); c.setTransform(V.q, 0, 0, V.q, 0, 0); c.imageSmoothingEnabled = false;
  if (S) { FB = null; drawUI(c, V); } else drawBark(c, V, FB, G.player, performance.now() / 1000);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(OFF, 0, 0, R.cv.width, R.cv.height); g.restore(); g.imageSmoothingEnabled = false;
}
function drawUI(c, V) {
  const now = S.now, s = S.cur || {}, { W, H } = V, big = S.box && S.box.big;
  // Ausrufe über Köpfen
  for (const k in S.emotes) { const m = S.emotes[k], age = now - m.t, a = actor(k); if (age > 2.2 || !a || big) continue; const [x, y] = toV(V, a.x, a.y - 1.3 - (a === G.player ? 0.05 : 0)); emote(c, x, y, m.e, age); }
  // Sprechblase
  if (S.bark && now - S.bark.t0 < 3.2) { const a = actor(S.bark.k); if (a) drawBark(c, V, S.bark, a, now); }
  // Kinobalken
  const lb = S.stage ? Math.min(1, (now - S.stageT) * 4) : 0, bar = Math.round((big ? 0 : 34) * lb);
  if (bar) { c.fillStyle = '#07070b'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar); }
  // Abblenden (blockig) liegt unter der Textbox: so bleibt Text auf Schwarz lesbar
  if (S.fade > 0) { c.fillStyle = '#07070b'; if (S.fade >= 1) c.fillRect(0, 0, W, H); else for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) if (hash(x * 13 + y * 7) < S.fade) c.fillRect(x, y, 8, 8); }
  S.paintBot = S.paint ? drawPaint(c, V, S.paint, now) : 0;
  if (S.box) { if (SPK[S.box.k]?.mem) drawMem(c, V, S.box, now); else if (big) drawStage(c, V, S.box, now); else drawBox(c, V, S.box, now); }
  // Blitz (blockig)
  if (s.flash) { const k = (now - S.ts) / 0.5; c.fillStyle = '#fff'; if (k < 0.25) c.fillRect(0, 0, W, H); else for (let y = 0; y < H; y += 6) for (let x = (y / 6 & 1) * 6; x < W; x += 12) if (hash(x * 31 + y) > k) c.fillRect(x, y, 6, 6); }
}
// Erinnerung: Text mittig auf dem Schwarz, mit Farbtupfen in Malerfarben (blockig) links und rechts
function drawMem(c, V, b, now) {
  const { W, H } = V, el = now - b.t0, mw = Math.min(620, W - 80);
  c.font = '23px ' + FONT; if (!b.L) b.L = layout(c, parse(b.text || ''), mw, 34);
  const lw = Math.max(60, ...b.L.chars.filter(q => !q.pause).map(q => q.x + 12)), x = Math.round(W / 2 - lw / 2), y = S.paintBot ? Math.round(S.paintBot + 18) : Math.round(H / 2 - b.L.h / 2);
  const PAL = ['#7ed46a', '#58b6ff', '#ff8a4a', '#ffd94a'];
  for (let i = 0; i < 4; i++) { const a = Math.min(1, el * 2 - i * 0.2); if (a <= 0) continue; c.globalAlpha = a; c.fillStyle = PAL[i]; const by = y - 6 + i * 3 * P; c.fillRect(x - 40 - (i % 2) * P * 2, by, P * 3, P * 2); c.fillRect(x + lw + 26 + (i % 2) * P * 2, by + P * 4, P * 3, P * 2); }
  c.globalAlpha = 1; drawText(c, b.L, x, y + 20, el, '#f3ecdc', '#ffd94a', now);
  if (el >= b.L.dur) arrow(c, W / 2 - 2 * P, y + b.L.h + 28, now, '#f3ecdc');
}

// Erinnerungs-Gemälde (assets/sprites/a3_bild.png, 192er-Zellen): oben mittig im Holzrahmen, blockweise eingeblendet; gibt die Unterkante zurück
function drawPaint(c, V, p, now) {
  const cl = sheetCell(p.sh || 'a3_bild', p.i); if (!cl) return 0; const { W, H } = V, el = now - p.t0;
  const k = Math.max(1, Math.floor(Math.min(H * 0.56, W * 0.5) / 192 * 4) / 4), sz = Math.round(192 * k), x = Math.round(W / 2 - sz / 2), y = Math.round(Math.max(10, H * 0.07));
  cut(c, x - 5 * P, y - 5 * P, sz + 10 * P, sz + 10 * P, 1, '#3a2614'); c.fillStyle = '#6b4a26'; c.fillRect(x - 3 * P, y - 3 * P, sz + 6 * P, sz + 6 * P); c.fillStyle = '#1c130a'; c.fillRect(x - P, y - P, sz + 2 * P, sz + 2 * P);
  c.drawImage(cl.im, cl.sx, cl.sy, cl.w, cl.h, x, y, sz, sz);
  // blockig einblenden: Felder bleiben dunkel, bis ihre Zeit kommt
  const r = Math.min(1, el / 1.1); if (r < 1) { c.fillStyle = '#07070b'; const B = 8 * P; for (let by = 0; by < sz; by += B) for (let bx = 0; bx < sz; bx += B) if (hash(bx * 7 + by * 13 + p.i) > r) c.fillRect(x + bx, y + by, Math.min(B, sz - bx), Math.min(B, sz - by)); }
  return y + sz + 5 * P;
}
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }
function cut(c, x, y, w, h, k, col) { c.fillStyle = col; for (let i = 0; i <= k; i++) c.fillRect(x + (k - i) * P, y + i * P, w - 2 * (k - i) * P, h - 2 * i * P); }
function parchment(c, x, y, w, h, seed) {
  const cols = Math.ceil(w / P), tp = [], bt = [];
  for (let i = 0; i < cols; i++) { tp.push(Math.floor(hash(seed + i * 7) * 2.2 + hash(seed + ((i / 5) | 0)) * 1.6)); bt.push(Math.floor(hash(seed + 999 + i * 5) * 2.2 + hash(seed + 77 + ((i / 4) | 0)) * 1.6)); }
  c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < cols; i++) c.fillRect(x + i * P + P, y + tp[i] * P + 2 * P, P, h - (tp[i] + bt[i]) * P);
  c.fillStyle = '#8c6a3e'; for (let i = 0; i < cols; i++) c.fillRect(x + i * P, y + tp[i] * P - P, P, h - (tp[i] + bt[i]) * P + 2 * P);
  c.fillStyle = '#efe0bb'; for (let i = 0; i < cols; i++) c.fillRect(x + i * P, y + tp[i] * P, P, h - (tp[i] + bt[i]) * P);
  c.fillStyle = '#e3cfa2'; for (let i = 0; i < cols; i++) { c.fillRect(x + i * P, y + tp[i] * P, P, P * 2); c.fillRect(x + i * P, y + h - bt[i] * P - P * 3, P, P * 3); }
  c.fillStyle = '#d8c08e'; c.fillRect(x, y + 4 * P, P, h - 8 * P); c.fillRect(x + w - P, y + 4 * P, P, h - 8 * P);
}
function stroke(c, x, y, w, h, col, seed) {
  const cols = Math.ceil(w / P);
  for (let i = 0; i < cols; i++) { const e = Math.min(i, cols - 1 - i), tr = e < 3 ? 3 - e : 0, a = Math.floor(hash(seed + i) * 1.5); c.fillStyle = col; c.fillRect(x + i * P, y + (tr + a) * P, P, h - (2 * tr + a + Math.floor(hash(seed + 50 + i) * 1.5)) * P); }
  c.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 4; i < cols - 4; i++) if (hash(seed + 300 + i) > 0.35) c.fillRect(x + i * P, y + 2 * P, P, P);
}
function parse(t) { const o = []; let g = 0, s = 0, w = 0; for (let i = 0; i < t.length; i++) { if (t[i] === '[') { const e = t.indexOf(']', i), tag = t.slice(i + 1, e); if (tag === 'g') g = 1; else if (tag === '/g') g = 0; else if (tag === 's') s = 1; else if (tag === '/s') s = 0; else if (tag === 'w') w = 1; else if (tag === '/w') w = 0; i = e; continue; } if (t[i] === '|') { o.push({ pause: 1 }); continue; } o.push({ ch: t[i], g, s, w }); } return o; }
function layout(c, tok, maxW, lh) {
  const out = [], words = []; let x = 0, y = 0, cur = [];
  for (const t of tok) { if (t.pause) { cur.push(t); continue; } if (t.ch === ' ') { cur.push(t); words.push(cur); cur = []; continue; } cur.push(t); } if (cur.length) words.push(cur);
  for (const wd of words) { const ww = wd.reduce((a, t) => a + (t.pause || t.ch === ' ' ? 0 : c.measureText(t.ch).width), 0); if (x > 0 && x + ww > maxW) { x = 0; y += lh; }
    for (const t of wd) { if (t.pause) { out.push({ pause: 1 }); continue; } const cw = c.measureText(t.ch).width; out.push({ ...t, x, y }); x += cw; } }
  let tm = 0; for (const q of out) { q.t = tm; if (q.pause) { tm += 0.45; continue; } tm += 1 / 45; if (q.ch === ',' || q.ch === '—') tm += 0.15; if ('.!?…'.includes(q.ch)) tm += 0.28; }
  return { chars: out, dur: tm, h: y + lh };
}
function drawText(c, L, x, y, el, col, acc, now) {
  for (const q of L.chars) { if (q.pause || q.t > el) continue; let dx = 0, dy = 0;
    if (q.s) { dx = (hash(((now * 30) | 0) + q.x) * 2 - 1) * 2; dy = (hash(((now * 30) | 0) + q.x + 9) * 2 - 1) * 2; }
    if (q.w) dy = Math.round(Math.sin(now * 6 + q.x * 0.06) * 2);
    c.fillStyle = q.g ? acc : col; c.fillText(q.ch, Math.round(x + q.x + dx), Math.round(y + q.y + dy)); }
}
// Brustbild aus der 64er-Zelle: klein = Kopf (42 × 42), groß = Oberkörper (56 × 48)
function portrait(c, k, x, y, w, h, dim, talk) {
  const d = spk(k); if (!d.look) return; const cell = sheetCell(d.look[0], d.look[1]); if (!cell) return;
  const bigc = w >= 200, sx = cell.sx + (bigc ? 4 : 11), sy = cell.sy + (bigc ? 0 : 1), sw = bigc ? 56 : 42, sh = bigc ? 48 : 42;
  c.save(); c.imageSmoothingEnabled = false; if (dim) c.filter = 'brightness(42%) saturate(60%)';
  const b = talk ? (Math.floor(S.now / 0.14) % 2) * (bigc ? 4 : 2) : 0;
  if (!bigc) { c.beginPath(); c.rect(x, y, w, h); c.clip(); }
  c.drawImage(cell.im, sx, sy, sw, sh, x, y + b, w, h); c.restore();
}
function arrow(c, x, y, now, col) { const b = Math.round(Math.sin(now * 6) * 2); c.fillStyle = col; c.fillRect(x, y + b, 4 * P, P); c.fillRect(x + P, y + P + b, 2 * P, P); }
function cursor(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, P, 4 * P); c.fillRect(x + P, y + P, P, 2 * P); }
// Text passt immer in den Rahmen (19.12.2026): lange Zeilen → etwas kleinere Schrift; reicht das nicht, wächst der Rahmen nach oben mit
function fitText(c, b, maxW, lines) {
  if (b.L && b.Lw === maxW) return; b.Lw = maxW;
  for (const [fs, lh] of [[21, 27], [19, 24], [17, 22]]) { c.font = fs + 'px ' + FONT; b.L = layout(c, parse(b.text || ''), maxW, lh); b.fs = fs; if (b.L.h <= lines * lh) break; }
}
function drawBox(c, V, b, now) {
  const bw = Math.min(720, V.W - 24); fitText(c, b, bw - 150, 3);
  const d = spk(b.k), el = now - b.t0, talking = !!(b.L && el < b.L.dur), bh = Math.max(124, 40 + b.L.h - 6 + 22), bx = Math.round((V.W - bw) / 2), by = V.H - 12 - bh - (S.stage ? 34 : 0);
  parchment(c, bx, by, bw, bh, 7);
  c.fillStyle = '#5a3b1e'; c.fillRect(bx + 14, by + 16, 96, 96); c.fillStyle = '#c79a4a'; c.fillRect(bx + 17, by + 19, 90, 90); c.fillStyle = '#e8d5a8'; c.fillRect(bx + 20, by + 22, 84, 84); c.fillStyle = '#dcc394'; c.fillRect(bx + 20, by + 70, 84, 36);
  portrait(c, b.k, bx + 20, by + 22, 84, 84, false, talking);
  c.fillStyle = '#d9c393'; c.fillRect(bx + 120, by + bh - 14, bw - 150, P);
  c.font = '18px ' + FONT; stroke(c, bx + 120, by - 18, Math.max(150, c.measureText(d.n).width + 52), 30, d.c, d.n.length); c.fillStyle = 'rgba(40,20,10,.55)'; c.fillText(d.n, bx + 142, by + 5); c.fillStyle = '#fff8e6'; c.fillText(d.n, bx + 140, by + 3);
  c.font = b.fs + 'px ' + FONT;
  drawText(c, b.L, bx + 124, by + 40, el, '#3b2a17', '#a0461e', now);
  if (el >= b.L.dur && !b.ch) arrow(c, bx + bw - 30, by + bh - 22, now, '#7a4a1e');
  if (b.ch) {
    c.font = '19px ' + FONT; const cw = Math.max(230, ...b.ch.map(o => c.measureText(o).width + 60)), chh = b.ch.length * 32 + 24, cx = bx + bw - cw, cy = by - 22 - chh;
    parchment(c, cx, cy, cw, chh, 31); b.hit = [];
    b.ch.forEach((o, i) => { const oy = cy + 16 + i * 32; c.fillStyle = i === b.sel ? '#a0461e' : '#2b2433'; c.fillText(o, cx + 38, oy + 20); if (i === b.sel) cursor(c, cx + 18, oy + 6, c.fillStyle); b.hit.push([cx, oy, cw, 32]); });
  }
}
// Bühne: schwarze Balken, große Brustbilder links/rechts, wer schweigt, wird dunkler
function drawStage(c, V, b, now) {
  fitText(c, b, V.W - 290 - 40, 3);
  const d = spk(b.k), { W, H } = V, lb = Math.min(1, (now - (S.stageT || b.t0)) * 4), tb = Math.round(40 * lb), bb = Math.round(Math.max(126, 62 + b.L.h - 6 + 18) * lb);
  const right = b.k === 'kiro' || b.k === 'cydan' || (b.other === 'brix'), el = now - b.t0 - 0.25, talking = !!(b.L && el < b.L.dur);
  if (b.other) portrait(c, b.other, right ? 20 : W - 20 - 224, H - bb - 166, 224, 192, true);
  portrait(c, b.k, right ? W - 20 - 224 : 20, H - bb - 166 + Math.round((1 - lb) * 40), 224, 192, false, talking && lb >= 1);
  c.fillStyle = '#07070b'; c.fillRect(0, 0, W, tb); c.fillRect(0, H - bb, W, bb); c.fillStyle = d.c; c.fillRect(0, H - bb, W, P);
  if (lb < 1) return;
  if (S.cap) { c.font = '14px ' + FONT; c.fillStyle = '#e0a943'; const cw = c.measureText(S.cap).width; c.fillText(S.cap, W / 2 - cw / 2, 26); c.fillRect(W / 2 - cw / 2 - 30, 20, 18, P); c.fillRect(W / 2 + cw / 2 + 12, 20, 18, P); }
  const tx = right ? 40 : 290, mw = W - 290 - 40;
  c.font = '17px ' + FONT; c.fillStyle = d.c; c.fillText(d.n.toUpperCase(), tx, H - bb + 30);
  c.font = b.fs + 'px ' + FONT; drawText(c, b.L, tx, H - bb + 62, el, '#f3ecdc', d.c, now);
  if (el >= b.L.dur) arrow(c, right ? tx + mw - 10 : W - 40, H - 24, now, '#f3ecdc');
}
function box(c, x, y, w, h, o) { if (o.shadow) cut(c, x + P, y + P * 2, w, h, 2, 'rgba(0,0,0,.45)'); cut(c, x, y, w, h, 2, o.out); cut(c, x + P, y + P, w - 2 * P, h - 2 * P, 1, o.fill); }
function drawBark(c, V, b, a, now) {
  const d = spk(b.k), [hx, hy] = toV(V, a.x, a.y - 1.25), el = now - b.t0;
  c.font = '17px ' + FONT; if (!b.L) b.L = layout(c, parse(b.text), 300, 22);
  const bw = Math.min(328, Math.max(...b.L.chars.filter(q => !q.pause).map(q => q.x), 60) + 34), bh = b.L.h + 20;
  let x = Math.round(hx - bw / 2), y = Math.round(hy - bh - 18); x = Math.max(8, Math.min(V.W - bw - 8, x)); y = Math.max(8, y);
  box(c, x, y, bw, bh, { out: '#1b1a2a', fill: '#fffaf0', shadow: 1 });
  c.fillStyle = '#1b1a2a'; for (let k = 0; k < 4; k++) c.fillRect(Math.round(hx) - (3 - k) * P, y + bh + k * P - P, (3 - k) * 2 * P || P, P);
  c.fillStyle = '#fffaf0'; for (let k = 0; k < 3; k++) c.fillRect(Math.round(hx) - (2 - k) * P, y + bh + k * P - P, (2 - k) * 2 * P || P, P);
  c.fillStyle = d.c; c.fillRect(x + 2 * P, y + 2 * P, P * 2, bh - 4 * P);
  drawText(c, b.L, x + 20, y + 24, el, '#1d1b2a', d.c, now);
}
const EM = { '!': ['..#..', '..#..', '..#..', '..#..', '.....', '..#..'], '?': ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'], '…': ['.....', '.....', '.....', '.....', '.....', '#.#.#'], '♪': ['..##.', '..#.#', '..#..', '..#..', '###..', '##...'], drop: ['..#..', '.###.', '#####', '#####', '.###.', '.....'] };
function emote(c, sx, sy, k, age) {
  const pop = Math.min(1, age * 6), bob = Math.round(Math.sin(age * 5) * 1.5), bw = 11 * P, bh = 10 * P, x = Math.round(sx - bw / 2), y = Math.round(sy - bh - 4 * P - (1 - pop) * 8 + bob);
  if (k === 'drop') { const m = EM.drop; for (let r = 0; r < m.length; r++) for (let q = 0; q < 5; q++) if (m[r][q] === '#') { c.fillStyle = r < 2 ? '#cfefff' : '#58b6ff'; c.fillRect(sx + 12 + q * P, sy - 6 * P + r * P + (Math.round(age * 8) % 6), P, P); } return; }
  cut(c, x, y, bw, bh, 1, '#1b1a2a'); cut(c, x + P, y + P, bw - 2 * P, bh - 2 * P, 1, '#fffaf0'); c.fillStyle = '#1b1a2a'; c.fillRect(x + bw / 2 - P, y + bh, P * 2, P); c.fillRect((x + bw / 2 - P / 2) | 0, y + bh + P, P, P);
  const m = EM[k] || EM['?'], col = k === '!' ? '#e0453a' : k === '♪' ? '#3a7be0' : '#1b1a2a'; c.fillStyle = col;
  for (let r = 0; r < 6; r++) for (let q = 0; q < 5; q++) if (m[r][q] === '#') c.fillRect(x + 3 * P + q * P, y + 2 * P + r * P, P, P);
}