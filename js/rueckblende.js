// Spielbare Rückblenden (13.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 1, Variante B) für „BlockCraft: A Pocket Adventure“.
// Jede Rückblende ist eine Papierinsel auf der Erinnerungsebene 104 (world.js: leer, kein Tor, keine Wesen).
// Alles ist zuerst Bleistift (Zusatz-Bit SK aus realms.js, dieselbe Skizzen-Optik wie im Skizzenreich). Brix malt als der Maler.
//   gruen  „Das erste Grün“ (Akt I, a19):  Ordnung der Schöpfung. Erst die Quelle, dann das Wasser bis zum Keim, dann wächst der Baum,
//          dann alles, was den Baum braucht (Schatten, Boden, Blüten). Was zu früh gemalt wird, welkt sofort zurück in die Skizze.
//   krieg  „Der Krieg“ (Akt II, Z2 w2l):     drei Wellen Schwarz kriechen auf die Götter zu. Wasserwände halten auf, Feuerwände vernichten,
//          beide werden aufgefressen. Die dritte Welle hält niemand: die Götter fallen.
//   trauer „Die Trauer“ (Akt III, u9):      der Maler malt seine Götter neu, jede Fassung genauer (Erinnerungen von der Insel zu ihnen tragen),
//          und jedes Mal sagen sie denselben Satz. Zuletzt malt er sich selbst, ganz klein.
// Anschluss: startMemory(k, then) aus den Akten; rbTick, rbLabel, rbUse, rbNoMine, rbTarget in game.js. Zustand nur zur Laufzeit (M);
// wer mitten in einer Rückblende lädt, landet wieder am Ausgangsort, und die Szene des Akts beginnt von vorn.
import { G, UI, travel } from './game.js';
import { Bits } from './entities.js';
import { QUESTS } from './story.js';
import { setB, getB, setF, getF, getA, setA, ID } from './world.js';
import { DECO } from './data.js';
import { drawCell, TS } from './art.js';
import { SPK, freeBark } from './scene.js';
import { SK as SKB, revealAt } from './realms.js';
import { sfx, setMood } from './audio.js';
import { dist } from './util.js';
import { runScene } from './prolog.js';

SPK.heiss = { n: 'Der Heiße', c: '#ff8a3a', look: null };
SPK.kuehl = { n: 'Der Kühle', c: '#6cc8ff', look: null };

const LM = 104;
const TITLE = { gruen: 'Das erste Grün', krieg: 'Der Krieg', trauer: 'Die Trauer' };
const CAPS = { gruen: 'ERINNERUNG · DAS ERSTE GRÜN', krieg: 'ERINNERUNG · DER KRIEG', trauer: 'ERINNERUNG · DIE TRAUER' };
const START = { gruen: [0, 9], krieg: [0, 6], trauer: [0, 8] };
const F = () => G.flags;
const K = (x, y) => x + ',' + y;
const GREEN = ['#7ed46a', '#4fae4a', '#c8f08a', '#ffffff'], INK = ['#1a1424', '#2a2034', '#4a3a5a'];
let M = null;
export const memoryOn = () => !!M;
export const memoryState = () => M; // für Tests in der Konsole
export const krieg3 = () => M?.k === 'krieg' && kFinal(M.st); // Test: gleich zur großen Welle
export const rbSkip = () => { if (M && M.in) finish(); }; // Test (Prüfstand): Rückblende beenden; die Inseln sind in jeder Welt gleich

// ------------------------------------------------------------------ Bausteine
const sk = (x, y) => !!(getA(LM, x, y) & SKB);
function put(x, y, k, sketch) { setF(LM, x, y, getF(LM, x, y) || ID.wool); setB(LM, x, y, DECO[k], sketch ? SKB : 0); }
function color(x, y, k) { if (k) setB(LM, x, y, DECO[k], 0); else setA(LM, x, y, getA(LM, x, y) & ~SKB); revealAt(x, y); }
function unpaint(x, y) { setA(LM, x, y, getA(LM, x, y) | SKB); }
function clearArea(R) { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { setB(LM, x, y, 0, 0); setF(LM, x, y, 0); } }
function island(R, seed) {
  for (let y = -R - 3; y <= R + 3; y++) for (let x = -R - 3; x <= R + 3; x++) {
    const a = Math.atan2(y, x), r = R + Math.sin(a * 3 + seed) * 1.4 + Math.sin(a * 5 + seed * 2.3) * 0.8;
    if (Math.hypot(x, y) < r) setF(LM, x, y, ID.wool);
  }
}
const later = (s, fn) => M && M.tm.push({ at: M.t + s, fn });
const think = t => freeBark('brix', t, 4.2);
const voice = (k, t) => freeBark(k, t, 4.2);
const scene = (steps, then) => runScene(steps, {}, then, { cap: CAPS[M?.k] || '' });
const burst = (x, y, cols, n = 18) => G.fx.push(new Bits(x + 0.5, y + 0.4, cols, n, { v: 1.6, up: 1.6, dur: 1.1 }));
// Kurz Farbe, dann zurück in die Skizze: so zeigt die Erinnerung, dass etwas noch nicht dran ist
function wilt(x, y, msg) { color(x, y); sfx('error'); M.wl.add(K(x, y)); later(0.9, () => { M.wl.delete(K(x, y)); unpaint(x, y); burst(x, y, ['#d8cfbd', '#a89c88'], 8); }); if (msg) think(msg); }
const open = (x, y) => sk(x, y) || !!M?.wl.has(K(x, y)); // noch Skizze oder gerade am Zurückwelken
function setText(t) { const q = QUESTS[G.qi]; if (!q || !M) return; if (M.qd == null) M.qd = q.d; if (q.d !== t) { q.d = t; UI.refresh?.(); } }

// ------------------------------------------------------------------ Start und Ende
export function startMemory(k, then) {
  if (M || !BUILD[k]) return false;
  const p = G.player; F().rbRet = { L: G.L, x: p.x, y: p.y };
  M = { k, then, t: 0, tm: [], act: G.act, in: false, st: {}, qd: null, wl: new Set() };
  UI.fade?.(() => {
    clearArea(26); BUILD[k](M.st);
    const bi = G.party.findIndex(h => h.id === 'brix'); if (bi >= 0) G.act = bi;
    travel(LM, START[k][0] + 0.5, START[k][1] + 0.5); M.in = true;
    if (k === 'krieg') setMood('boss');
    UI.banner?.(TITLE[k], 'Erinnerung', null); INTRO[k]?.(M.st);
  });
  return true;
}
function finish() {
  const m = M; if (!m || m.out) return; m.out = 1; const r = F().rbRet || { L: 0, x: G.spawn.x, y: G.spawn.y };
  UI.fade?.(() => { M = null; const q = QUESTS[G.qi]; if (q && m.qd != null) q.d = m.qd; if (G.party[m.act]) G.act = m.act; travel(r.L, r.x, r.y); UI.refresh?.(); m.then?.(); });
}
export function rbTick(dt) {
  if (!M) { if (G.L === LM) { const r = F().rbRet || { L: 0, x: G.spawn.x, y: G.spawn.y }; travel(r.L, r.x, r.y); } return; }
  if (!M.in || M.out) return;
  if (G.L !== LM) { const q = QUESTS[G.qi]; if (q && M.qd != null) q.d = M.qd; M = null; return; }
  M.t += dt;
  for (let i = M.tm.length - 1; i >= 0; i--) if (M.t >= M.tm[i].at) { const e = M.tm.splice(i, 1)[0]; try { e.fn(); } catch (err) { console.error(err); } if (!M) return; }
  TICK[M.k]?.(M.st, dt);
}
export function rbLabel(b, x, y) { if (!M || G.L !== LM || !b) return null; return LABEL[M.k]?.(M.st, b, x, y) || null; }
export function rbUse(b, x, y) { if (!rbLabel(b, x, y)) return false; USE[M.k]?.(M.st, b, x, y); return true; }
export const rbNoMine = () => G.L === LM;
export function rbTarget() { if (!M || G.L !== LM) return null; return AIM[M.k]?.(M.st) || null; }

// ================================================================== Das erste Grün
// Quelle → Wasserstriche (nur an schon gemaltes Wasser anschließend) → Keim → Baum → Grün breitet sich aus →
// Rohrkolben (am Wasser), Farn (im Schatten), Pilze (Schatten und feucht), Blumen (auf Boden), Beeren (Blüten in der Nähe)
// Danach der Funke: der Heiße schnippt Funken ins Gras, das Feuer frisst sich auf den Baum zu. Wasser am Bach schöpfen und löschen.
// Erreicht es den Baum, beginnt der Brand neu. Gelöscht bleibt das Gras grün; was ausbrennt, wird Asche, die Pflanze darauf wieder Skizze.
// Dann der erste Regen (der Kühle): ein Teich entsteht, die Asche ergrünt, und alles Verbrannte und ein paar neue Dinge wollen gemalt werden.
const G_PATH = [[-8, -7], [-7, -6], [-6, -6], [-5, -5], [-4, -4], [-3, -4], [-2, -3], [-1, -2], [0, -1]];
const G_ROCK = [-9, -8], G_SEED = [0, 0], G_BUCKET = [2, 8];
const G_ITEMS = [
  { k: 'cattail', at: [-7, -5], need: 'wet' }, { k: 'cattail', at: [-3, -3], need: 'wet' },
  { k: 'fernF', at: [-2, 1], need: 'shade' }, { k: 'fernF', at: [2, 1], need: 'shade' },
  { k: 'brownShroom', at: [1, -2], need: 'shroom' }, { k: 'brownShroom', at: [-2, -1], need: 'shroom' },
  { k: 'daisy', at: [5, 3], need: 'soil' }, { k: 'poppy', at: [-5, 3], need: 'soil' }, { k: 'cornflower', at: [4, -4], need: 'soil' },
  { k: 'blueberry', at: [5, -1], need: 'bloom' },
];
const G_ITEMS2 = [
  { k: 'lotus', at: [6, 6], need: 'pond' }, { k: 'cattail', at: [4, 6], need: 'wet' }, { k: 'cattail', at: [8, 5], need: 'wet' },
  { k: 'dandelion', at: [3, 4], need: 'soil' }, { k: 'tulipP', at: [-4, 7], need: 'soil' }, { k: 'clover', at: [-6, 0], need: 'soil' },
  { k: 'roseBush', at: [-3, 5], need: 'bloom' },
];
const G_SPARK = [[[7, 5], [-5, 6], [5, -6]], [[-7, 2], [2, 7]]];
const G_POND = [[5, 5], [6, 5], [7, 5], [5, 6], [6, 6], [7, 6], [6, 7]];
const G_BURN = 7, G_SPREAD = 2.1, G_P = 0.33, G_INK = 4, DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const FLOWERS = new Set(['daisy', 'poppy', 'cornflower', 'dandelion', 'tulipP']);
const isW = (x, y) => getB(LM, x, y) === DECO.rbStrokeW && !sk(x, y);
const wetNear = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isW(x + dx, y + dy) || getF(LM, x + dx, y + dy) === ID.water) return true; return false; };
const gAll = s => s.ph >= 3 ? G_ITEMS.concat(G_ITEMS2) : G_ITEMS;
class Rain { // der erste Regen: blockige Tropfen über der Insel (in der Welt, kein Bildschirm-Overlay)
  constructor(R, dur) { this.R = R; this.t = 0; this.dur = dur; this.d = []; for (let i = 0; i < 170; i++) this.d.push(this.drop(Math.random())); }
  drop(k) { return [(Math.random() * 2 - 1) * this.R, (Math.random() * 2 - 1) * this.R, k]; }
  update(dt) { this.t += dt; for (let i = 0; i < this.d.length; i++) { const d = this.d[i]; d[2] += dt * 1.5; if (d[2] > 1) this.d[i] = this.drop(d[2] - 1); } return this.t < this.dur && !!M; }
  draw(g, ox, oy) {
    g.globalAlpha = 0.8 * Math.max(0, Math.min(1, this.t, this.dur - this.t)); g.fillStyle = '#8ad0ff';
    for (const [x, y, k] of this.d) { const X = Math.round(x * TS - ox), Y = Math.round((y - 3 + k * 3) * TS - oy); if (k < 0.9) g.fillRect(X, Y, 2, 6); else { g.fillRect(X - 4, Y + 4, 3, 2); g.fillRect(X + 3, Y + 4, 3, 2); } }
    g.globalAlpha = 1;
  }
}
function gBuild(s) {
  island(12, 1); Object.assign(s, { dip: 0, tree: 0, grass: 0, gR: 0, said: {}, done: 0, ph: 0, fire: {}, ink: 0 });
  put(...G_ROCK, 'mossBoulder', 1);
  for (const [x, y] of G_PATH) put(x, y, 'rbStrokeW', 1);
  put(...G_SEED, 'rbSeed', 1);
  for (const it of G_ITEMS) put(...it.at, it.k, 1);
  put(...G_BUCKET, 'rbBucket', 0);
  for (const [x, y] of [[-10, 4], [9, -6], [8, 6], [-6, 8]]) put(x, y, 'pebbles', 1);
}
function gIntro() {
  scene([
    { say: 'erinnerung', t: 'Weißes Papier, so weit du sehen kannst.| Alles darauf ist nur vorgezeichnet. Ein Fels. Eine Rinne. Ein Keim, so klein wie ein Daumennagel.' },
    { say: 'erinnerung', t: 'Neben dir steht ein Eimer. Darin ist [g]jede Farbe[/g], die es noch nicht gibt.' },
  ]);
}
function gLeft(s) { let n = 0; if (open(...G_ROCK)) n++; for (const [x, y] of G_PATH) if (open(x, y)) n++; if (!s.tree) n++; for (const it of gAll(s)) if (open(...it.at)) n++; return n; }
const G_HINT = {
  wet: '(Rohrkolben stehen mit den Füßen im Wasser. Hier ist noch keins.)',
  shade: '(Farn will Schatten. Hier wirft noch nichts einen.)',
  soil: '(Blumen auf blankem Papier? Sie brauchen Boden unter den Wurzeln.)',
  bloom: '(Ohne Blüten keine Beeren. Wer sollte sie bestäuben?)',
};
function gNeedOk(it) {
  const [x, y] = it.at;
  if (it.need === 'wet') return wetNear(x, y) || G_HINT.wet;
  if (it.need === 'shade') return dist(x, y, ...G_SEED) < 3 && M.st.tree ? true : G_HINT.shade;
  if (it.need === 'shroom') { if (!M.st.tree) return '(Pilze wollen es dunkel. Und feucht. Hier ist es weder noch.)'; return wetNear(x, y) || '(Dunkel ist es jetzt. Aber trocken.)'; }
  if (it.need === 'soil') return getF(LM, x, y) === ID.grass || (getF(LM, x, y) === ID.ash ? '(Auf Asche wächst noch nichts. Erst muss sie wieder grün werden.)' : G_HINT.soil);
  if (it.need === 'bloom') return gAll(M.st).filter(o => FLOWERS.has(o.k) && getB(LM, ...o.at) === DECO[o.k] && !open(...o.at) && dist(o.at[0], o.at[1], x, y) < 4.2).length >= 2 || G_HINT.bloom;
  if (it.need === 'pond') return getF(LM, x, y) === ID.water || '(Eine Seerose auf trockenem Papier? Sie braucht einen Teich.)';
  return true;
}
// ---------- der Funke
function gSnap(s) { s.snap = []; for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) s.snap.push([x, y, getF(LM, x, y), getB(LM, x, y), getA(LM, x, y)]); }
function gRestore(s) { for (const [x, y, f, b, a] of s.snap) { setF(LM, x, y, f); setB(LM, x, y, b, a); } s.fire = {}; }
function fIgnite(s, x, y) {
  const k = K(x, y); if (s.fire[k] || getF(LM, x, y) !== ID.grass || wetNear(x, y) || (x === G_SEED[0] && y === G_SEED[1])) return false;
  const b = getB(LM, x, y); if (b && !gAll(s).some(it => DECO[it.k] === b)) return false;
  s.fire[k] = { x, y, t: Math.random() * 1.5, b, a: b ? getA(LM, x, y) : 0 }; setB(LM, x, y, DECO.rbStrokeF, 0); return true;
}
function fOut(s, f, burnt) {
  delete s.fire[K(f.x, f.y)];
  if (burnt) { setF(LM, f.x, f.y, ID.ash); setB(LM, f.x, f.y, f.b || 0, f.b ? SKB : 0); burst(f.x, f.y, ['#4a4048', '#7a7078', '#2a2034'], 6); }
  else { setB(LM, f.x, f.y, f.b || 0, f.a); burst(f.x, f.y, ['#c8ecff', '#ffffff', '#8ad0ff'], 10); }
}
function fStart(s, list) { let n = 0; for (const p of list) if (fIgnite(s, ...p)) { n++; burst(p[0], p[1], ['#ff8a3a', '#ffd94a'], 14); } if (n) sfx('fire'); }
function fIntro(s) {
  scene([
    { say: 'heiss', t: 'Hübsch. Ein bisschen zu hübsch.| Ich mach ihm etwas Platz, ja?' },
    { say: 'kuehl', t: 'Lass das.' },
    { say: 'erinnerung', t: 'Er schnippt mit den Fingern, und lachend fallen [s]Funken[/s] ins Gras.' },
    { do: () => { gSnap(s); s.ph = 1; s.fT = G_SPREAD; s.fAt = M.t; s.spark2 = 0; s.ink = 0; fStart(s, G_SPARK[0]); } },
  ], () => { if (!s.said.fire) { s.said.fire = 1; think('(Es frisst sich auf den Baum zu. Mit Farbe kann man kein Feuer löschen.)'); } });
}
function fTick(s, dt) {
  if (s.fFail || s.ph !== 1) return;
  s.fT -= dt; const spread = s.fT <= 0; if (spread) s.fT = G_SPREAD;
  const add = [];
  for (const k of Object.keys(s.fire)) { const f = s.fire[k]; f.t += dt;
    if (Math.max(Math.abs(f.x - G_SEED[0]), Math.abs(f.y - G_SEED[1])) <= 1) { fFail(s); return; }
    if (f.t >= G_BURN) { fOut(s, f, 1); continue; }
    if (spread) for (const [dx, dy] of DIR4) if (Math.random() < G_P) add.push([f.x + dx, f.y + dy]); }
  for (const p of add) fIgnite(s, ...p);
  if (!s.spark2 && M.t - s.fAt > 24) { s.spark2 = 1; voice('heiss', 'Huch. Da drüben auch.'); fStart(s, G_SPARK[1]); }
  if (s.spark2 && !Object.keys(s.fire).length && !s.fWon) { s.fWon = 1; later(0.8, () => fWin(s)); }
}
function fFail(s) {
  s.fFail = 1; sfx('hurt');
  scene([
    { shake: 0.5 }, { say: 'erinnerung', t: '[s]Nein.[/s]| So war es nicht. Der erste Baum hat nie gebrannt.' },
    { say: 'kuehl', t: 'Noch einmal. Schneller als er, Maler.' },
    { do: () => { gRestore(s); s.ink = 0; s.fFail = 0; s.fT = G_SPREAD; s.fAt = M.t; s.spark2 = 0; fStart(s, G_SPARK[0]); } },
  ]);
}
function fWin(s) {
  s.ph = 2; s.ink = 0;
  scene([
    { say: 'heiss', t: 'Au! Au, au, au.' },
    { say: 'erinnerung', t: 'Er hat die letzte Glut mit der bloßen Hand ausgedrückt. Jetzt hat er einen [g]Brandfleck[/g] darauf. Er lacht trotzdem.' },
    { say: 'kuehl', t: 'Idiot.| Lass mich mal.' },
    { do: () => { G.fx.push(new Rain(13, 9)); sfx('splash'); } }, { wait: 2.5 },
    { say: 'erinnerung', t: 'Er hebt die Hand. Und zum ersten Mal fällt etwas vom Himmel, den es noch gar nicht gibt.' },
    { say: 'erinnerung', t: 'Der [g]erste Regen[/g]. Er kostet einen Tropfen, bevor der den Boden berührt, und nickt zufrieden.' },
    { do: () => gRain(s) }, { wait: 1.5 },
  ], () => think('(Was verbrannt ist, ist wieder Skizze. Und der Regen hat Platz für Neues gemacht.)'));
}
function gRain(s) {
  const p = G.player;
  for (const [x, y] of G_POND) { setB(LM, x, y, 0, 0); setF(LM, x, y, ID.water); if (Math.floor(p.x) === x && Math.floor(p.y) === y) { p.x = 3.5; p.y = 3.5; } }
  s.ph = 3; s.rgT = 0;
  for (const it of G_ITEMS2) put(...it.at, it.k, 1);
}
function gRegrow(s, dt) { // die Asche ergrünt vom Rand her
  if ((s.rgT -= dt) > 0) return; s.rgT = 0.3; const turn = [];
  for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) if (getF(LM, x, y) === ID.ash && DIR4.some(([dx, dy]) => getF(LM, x + dx, y + dy) === ID.grass)) turn.push([x, y]);
  for (const [x, y] of turn) setF(LM, x, y, ID.grass);
}
function gTick(s, dt) {
  if (s.tree === 2 && s.gR < 9) { s.gT = (s.gT || 0) - dt; if (s.gT <= 0) { s.gT = 0.28; s.gR++;
    for (let y = -s.gR; y <= s.gR; y++) for (let x = -s.gR; x <= s.gR; x++) { const d = Math.hypot(x, y); if (d <= s.gR && d > s.gR - 1.5 && getF(LM, x, y) === ID.wool) setF(LM, x, y, ID.grass); }
    if (s.gR === 9) later(0.6, () => scene([
      { say: 'heiss', t: 'Zu viele Äste.' },
      { say: 'kuehl', t: 'Lass ihn. Er wird sie brauchen.' },
      { say: 'erinnerung', t: 'Jemand lacht neben dir. Zwei Stimmen, eine wie Feuer, eine wie Wasser.| Du drehst dich nicht um. Du weißt, wer es ist.' },
      { say: 'brix', t: '(Auf dem Papier wartet noch mehr. Ein Farn, Pilze, Blumen, ein Strauch. Alles will gemalt werden. Aber nicht alles gleichzeitig.)' },
    ])); } }
  if (s.ph === 1) fTick(s, dt);
  if (s.ph === 3) gRegrow(s, dt);
  const left = gLeft(s), nf = Object.keys(s.fire).length;
  if (s.ph === 1) setText('Feuer! Wasser im Pinsel: ' + '●'.repeat(s.ink) + '○'.repeat(G_INK - s.ink) + ' · Brände: ' + nf);
  else if (s.ph === 2) setText('Der erste Regen.');
  else setText(!s.dip ? 'Tauch den Pinsel in den Farbeimer.' : left ? (s.ph === 3 ? 'Male nach, was verbrannt ist, und was der Regen gebracht hat. Noch ' : 'Male das Bild aus. Noch ') + left + ' Skizzen.' : 'Das erste Grün.');
  if (s.ph === 0 && !left && s.tree === 2 && !s.next) { s.next = 1; later(1.2, () => fIntro(s)); }
  if (s.ph === 3 && !left && !s.done) { s.done = 1; later(1.2, gEnd); }
}
function gEnd() {
  scene([
    { say: 'erinnerung', t: 'Das [g]erste Grün[/g]. Es riecht nach Regen.| Weil es jetzt Regen gibt.' },
    { say: 'erinnerung', t: 'Du malst weiter, und die Welt wird größer. Dann wird das Papier hell, so hell, dass du die Augen schließen musst.' },
  ], finish);
}
function gLabel(s, b, x, y) {
  if (s.ph === 2) return null;
  if (s.ph === 1) { if (s.fire[K(x, y)]) return 'Löschen'; if (isW(x, y)) return 'Wasser schöpfen'; return null; }
  if (b === DECO.rbBucket) return 'Pinsel eintauchen';
  if (sk(x, y)) return 'Malen';
  return null;
}
function gUse(s, b, x, y) {
  if (s.ph === 1) {
    if (isW(x, y)) { s.ink = G_INK; sfx('splash'); burst(x, y, ['#50a0ff', '#8ad0ff', '#ffffff'], 12); return; }
    const f = s.fire[K(x, y)]; if (!f) return;
    if (!s.ink) { sfx('error'); think(s.said.dry ? '(Kein Wasser im Pinsel.)' : '(Die Farbe zischt nur und brennt mit. Ich brauche Wasser. Der Bach!)'); s.said.dry = 1; return; }
    s.ink--; fOut(s, f, 0); sfx('splash'); return;
  }
  if (b === DECO.rbBucket) { s.dip = 1; sfx('splash'); burst(x, y, ['#ff5a6a', '#ffe060', '#60d070', '#50a0ff'], 14); if (!s.said.dip) { s.said.dip = 1; think('(Der Pinsel saugt sich voll. Er wird nicht wieder leer.)'); } return; }
  if (!s.dip) { sfx('error'); think('(Der Pinsel ist trocken. Der Eimer steht gleich neben dir.)'); return; }
  if (x === G_ROCK[0] && y === G_ROCK[1]) { color(x, y); burst(x, y, ['#8ad0ff', '#c8ecff'], 16); sfx('splash'); think('(Aus dem Fels sickert es. Kalt und klar.)'); return; }
  const pi = G_PATH.findIndex(([px, py]) => px === x && py === y);
  if (pi >= 0) {
    const fed = (!sk(...G_ROCK) && Math.max(Math.abs(x - G_ROCK[0]), Math.abs(y - G_ROCK[1])) <= 1) || wetNear(x, y);
    if (!fed) { wilt(x, y, s.said.flow ? null : '(Die Farbe läuft nicht. Wasser braucht einen Anfang. Woher kommt es?)'); s.said.flow = 1; return; }
    color(x, y); sfx('splash'); burst(x, y, ['#50a0ff', '#8ad0ff'], 8); return;
  }
  if (x === G_SEED[0] && y === G_SEED[1]) {
    if (!wetNear(x, y)) { wilt(x, y, '(Der Keim wird grün … und welkt sofort wieder. Er hat Durst.)'); if (!s.said.seed) { s.said.seed = 1; later(1.4, () => voice('heiss', 'Zu früh, Maler. Was soll er denn trinken?')); } return; }
    color(x, y); s.tree = 1; sfx('solve'); burst(x, y, GREEN, 20);
    later(1.0, () => { color(x, y, 'rbYoung'); burst(x, y, GREEN, 24); sfx('place'); });
    later(2.2, () => { color(x, y, 'rbTree'); burst(x, y - 1, GREEN, 40); sfx('levelup'); s.tree = 2; s.gR = 0; });
    return;
  }
  const it = gAll(s).find(o => o.at[0] === x && o.at[1] === y);
  if (it) { const ok = gNeedOk(it); if (ok !== true) { wilt(x, y, ok); return; } color(x, y); sfx('place'); burst(x, y, GREEN, 10); return; }
  color(x, y); sfx('place');
}
function gAim(s) {
  if (s.ph === 1) { // ohne Wasser zum nächsten Bachstück, mit Wasser zum Brand, der dem Baum am nächsten ist
    const p = G.player; let best = null, bd = 1e9;
    if (!s.ink) { for (const [x, y] of G_PATH) { const d = dist(x, y, p.x, p.y); if (isW(x, y) && d < bd) { bd = d; best = { x: x + 0.5, y: y + 0.5, label: 'Bach' }; } } return best; }
    for (const f of Object.values(s.fire)) { const d = dist(f.x, f.y, ...G_SEED); if (d < bd) { bd = d; best = { x: f.x + 0.5, y: f.y + 0.5, label: 'Feuer' }; } }
    return best;
  }
  if (!s.dip) return { x: G_BUCKET[0] + 0.5, y: G_BUCKET[1] + 0.5, label: 'Farbeimer' };
  if (sk(...G_ROCK)) return { x: G_ROCK[0] + 0.5, y: G_ROCK[1] + 0.5, label: 'Skizze' };
  return null;
}

// ================================================================== Der Krieg
// Drei Spuren aus Schwarz laufen auf die Götter zu. Auf jeder Spur zwei Mauerplätze (Skizze einer Wand).
// Pinsel: Glut beim Heißen oder Wasser beim Kühlen aufnehmen (je 3 Striche). Wasserwand hält das Schwarz auf, bis sie gefressen ist (5 s).
// Feuerwand verbrennt jedes Schwarz, das sie berührt, aber nur dreimal. Erreicht das Schwarz die Götter, halten sie es mit bloßen Händen (8).
// Vorher: die drei Risse am Rand finden (erst dann zeigen sich Spuren und Mauerplätze). Welle 3 bringt Schnelle.
// Welle 4 bringt die Großen: Glut schüttelt das Große ab, Wasser frisst es dreimal so schnell. Nur Wasser und Glut auf derselben Wand
// (eine gemalte Wand mit der anderen Farbe übermalen) ergibt Dampf, und Dampf löst alles auf (3 Mal). Welle 5: alles zugleich.
const K_T = [0, -1], K_LANES = [[-11, -10], [0, -14], [11, -10]], K_HOLD = 8;
const K_FIRE = [-6, 4], K_WATER = [6, 4], K_GODS = { f: [-3, 1], w: [3, 1] };
const K_WAVES = [
  { lanes: [1], n: 5, gap: 2.6, v: 0.75 }, { lanes: [0, 2], n: 8, gap: 1.7, v: 0.85 }, { lanes: [0, 1, 2], n: 12, gap: 1.2, v: 0.95, fast: 4 },
  { lanes: [0, 2], n: 6, gap: 3, v: 0.55, big: 1 }, { lanes: [0, 1, 2], n: 21, gap: 0.95, v: 0.9, big: 3, fast: 5 },
];
const KN = K_WAVES.length;
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
function kLane(i) { const a = K_LANES[i], len = dist(a[0], a[1], K_T[0], K_T[1]); return { a, len, slots: [0.42, 0.7].map(k => { const p = lerp(a, K_T, k); return { x: Math.round(p[0]), y: Math.round(p[1]), s: k * len }; }) }; }
class Swarm { // zeichnet das kriechende Schwarz (Pixel-Sprite aus sp_rueck, blockig wackelnd)
  constructor(st) { this.st = st; }
  update(dt) { // die große Welle rollt auch während der Schluss-Szene weiter (Effekte laufen in Szenen)
    const st = this.st, w = st.wave3;
    if (w && w.y < -6) { w.y = Math.min(-6, w.y + dt * 3.2); for (const k of Object.keys(st.walls)) { const [x, y] = k.split(',').map(Number); if (y <= w.y + 1) kBreak(st, { x, y }, st.walls[k].c); } }
    return !!M && M.st === st;
  }
  draw(g, ox, oy) {
    const st = this.st;
    const t = M ? M.t : 0;
    for (const b of st.blobs) { const X = b.x * TS - ox, Y = b.y * TS - oy + Math.round(Math.sin(t * (b.v > 1.2 ? 12 : 6) + b.id) * 1.5);
      drawCell(g, 'sp_rueck', 4, X, Y - (b.big ? 8 : 0), { scale: b.big ? 0.68 : b.v > 1.2 ? 0.34 : 0.42, flip: b.id % 2 === 1 }); }
    for (const k of Object.keys(st.walls)) { if (st.walls[k].c !== 'd') continue; const [x, y] = k.split(',').map(Number); // Dampf: blockige Wölkchen
      for (let i = 0; i < 6; i++) { const ph = (t * 0.6 + i / 6) % 1, X = Math.round(x * TS - ox + 2 + (i % 3) * 10 + Math.sin(ph * 6 + i) * 4), Y = Math.round(y * TS - oy - 30 - ph * 48), s = ph < 0.5 ? 10 : ph < 0.8 ? 8 : 6;
        g.globalAlpha = Math.min(1, 1.6 * (1 - ph)); g.fillStyle = '#7d8aa6'; g.fillRect(X - 2, Y - 2, s + 4, s + 4); g.fillStyle = '#ffffff'; g.fillRect(X, Y, s, s); g.fillStyle = '#dfe8f8'; g.fillRect(X, Y + s - 2, s, 2); } g.globalAlpha = 1; }
    if (st.wave3) { const X = st.wave3.x * TS - ox, Y = st.wave3.y * TS - oy; for (const dx of [-12, -6, 0, 6, 12]) drawCell(g, 'sp_rueck', 5, X + dx * TS, Y + (dx % 12 ? 10 : 0), { scale: 1.5, flip: dx % 12 !== 0 }); }
  }
}
function kBuild(s) {
  island(15, 2); Object.assign(s, { lanes: K_LANES.map((_, i) => kLane(i)), walls: {}, blobs: [], id: 0, w: -1, hold: K_HOLD, ink: null, spawn: [], pause: 0, said: {}, end: 0, found: [0, 0, 0], fails: 0 });
  put(...K_GODS.f, 'rbFireGod', 0); put(...K_GODS.w, 'rbWaterGod', 0);
  put(...K_FIRE, 'rbStrokeF', 0); put(...K_WATER, 'rbStrokeW', 0);
  for (const a of K_LANES) put(...a, 'rbBlack', 1);
  for (const [x, y] of [[-13, 2], [13, 3], [-7, 11], [8, 11], [-12, -4], [12, -5], [4, -13]]) put(x, y, 'pebbles', 1);
  G.fx.push(new Swarm(s));
}
function kReveal(s, i) { // ein Riss ist gefunden: seine Spur und die Mauerplätze erscheinen
  const L = s.lanes[i];
  for (const sl of L.slots) put(sl.x, sl.y, 'rbWallW', 1);
  for (let k = 0.08; k < 0.95; k += 0.09) { const [x, y] = lerp(L.a, K_T, k).map(Math.round); if (!getB(LM, x, y)) put(x, y, 'pebbles', 1); }
}
function kIntro(s) {
  scene([
    { say: 'erinnerung', t: '[w]Stille.[/w]| Noch ist die Leinwand ruhig. Aber sie riecht nach Tinte, die niemand verschüttet hat.' },
    { say: 'kuehl', t: 'Maler. Da kommt etwas. Von draußen, vom Rand her. Ich weiß nicht, wo.' },
    { say: 'heiss', t: 'Dann sieh nach! Wir passen solange auf die Mitte auf.' },
  ]);
}
function kArm(s) {
  scene([
    { say: 'erinnerung', t: '[w]Schwarz.[/w]| Es quillt aus allen drei Rissen zugleich und kriecht über die Leinwand, wie Tinte durch Papier. Wo es hinkommt, ist nichts mehr.' },
    { say: 'kuehl', t: 'Maler! Hierher! Nimm Wasser von mir. Eine Wand aus Wasser hält es auf. Eine Weile.' },
    { say: 'heiss', t: 'Oder nimm Glut von mir. Feuer frisst es. Aber Feuer wird satt, merk dir das.' },
    { say: 'erinnerung', t: 'Auf den Spuren des Schwarz sind Mauern vorgezeichnet. Leer. Sie warten auf Farbe.' },
  ], () => kWave(s, 0));
}
function kWave(s, w) {
  const W0 = K_WAVES[w]; s.w = w; s.hold = K_HOLD; s.blobs.length = 0; s.spawn = [];
  for (let i = 0; i < W0.n; i++) {
    const big = W0.big === 1 || (W0.big > 1 && i % W0.big === W0.big - 1), fast = !big && W0.fast && i % W0.fast === W0.fast - 1;
    s.spawn.push({ at: M.t + 1.5 + i * W0.gap, lane: W0.lanes[i % W0.lanes.length], big, v: W0.v * (fast ? 1.7 : 1) * (0.9 + Math.random() * 0.2) });
  }
  sfx('boss');
}
function kWallOf(s, x, y) { return s.walls[K(x, y)]; }
function kTick(s, dt) {
  const inkTxt = s.ink ? (s.ink.c === 'w' ? 'Wasser' : 'Glut') + ' ' + '●'.repeat(s.ink.n) + '○'.repeat(3 - s.ink.n) : 'leer';
  const nf = s.found.filter(Boolean).length;
  setText(s.w < 0 ? (nf < 3 ? 'Such den Rand ab. Risse: ' + nf + '/3' : 'Das Schwarz kommt.') : 'Welle ' + (s.w + 1) + '/' + KN + ' · Die Götter halten: ' + '■'.repeat(Math.max(0, s.hold)) + '□'.repeat(K_HOLD - Math.max(0, s.hold)) + ' · Pinsel: ' + inkTxt);
  if (s.w < 0 || s.end) return;
  for (let i = s.spawn.length - 1; i >= 0; i--) if (M.t >= s.spawn[i].at) { const e = s.spawn.splice(i, 1)[0]; s.blobs.push({ id: s.id++, lane: e.lane, s: 0, v: e.v, big: e.big, x: K_LANES[e.lane][0], y: K_LANES[e.lane][1] }); }
  const byLane = [[], [], []]; for (const b of s.blobs) byLane[b.lane].push(b);
  for (const list of byLane) list.sort((a, b) => b.s - a.s);
  const dead = new Set();
  for (const list of byLane) list.forEach((b, i) => {
    const L = s.lanes[b.lane]; let lim = i > 0 ? list[i - 1].s - (b.big || list[i - 1].big ? 1.3 : 0.8) : 1e9, want = b.s + b.v * dt;
    for (const sl of L.slots) { const w = kWallOf(s, sl.x, sl.y); if (!w || b.s > sl.s - 0.55) continue;
      if (want < sl.s - 0.6) continue;
      if (w.c === 'd') { dead.add(b); w.n--; burst(sl.x, sl.y, ['#ffffff', '#c8ecff', ...INK], b.big ? 26 : 14); sfx('water'); if (w.n <= 0) kBreak(s, sl, 'd'); return; }
      if (w.c === 'f') { w.n--; burst(sl.x, sl.y, ['#ff8a3a', '#ffd94a', ...INK], 14); sfx('hit'); if (w.n <= 0) kBreak(s, sl, 'f');
        if (!b.big) { dead.add(b); return; }
        b.s = Math.max(0, sl.s - 1.8); want = b.s; lim = Math.min(lim, b.s);
        if (!s.said.bigF) { s.said.bigF = 1; think('(Das Große schüttelt die Glut einfach ab.)'); } continue; }
      lim = Math.min(lim, sl.s - 0.6); w.hp -= dt * (b.big ? 3 : 1); if (w.hp <= 0) kBreak(s, sl, 'w');
      if (b.big && !s.said.bigW) { s.said.bigW = 1; think('(Es frisst das Wasser, als hätte es Durst.)'); } }
    b.s = Math.max(b.s, Math.min(want, lim));
    if (b.s >= L.len - 0.4) { dead.add(b); s.hold -= b.big ? 2 : 1; burst(K_T[0], K_T[1], INK, b.big ? 28 : 16); sfx('hurt'); G.fx.push(new Bits(K_T[0] + 0.5, K_T[1], ['#ff8a3a', '#6cc8ff'], 10, { v: 1, up: 1.2, dur: 0.8 })); }
    [b.x, b.y] = lerp(L.a, K_T, b.s / L.len); b.x += 0.5; b.y += 0.5;
  });
  if (dead.size) s.blobs = s.blobs.filter(b => !dead.has(b));
  if (s.hold <= 0) { s.end = 1; s.blobs.length = 0; s.spawn = []; s.fails++;
    const hint = s.w === 3 && s.fails >= 1 && !s.said.steam ? [{ say: 'heiss', t: 'Nicht er oder ich, Maler! [s]Beides.[/s] Auf eine Wand!' }] : [];
    scene([
      { shake: 0.4 }, { say: 'erinnerung', t: '[s]Nein.[/s]| So war es nicht. So weit ist es damals nicht gekommen.' },
      { say: 'kuehl', t: 'Noch einmal, Maler. Wir halten. Du malst.' }, ...hint,
    ], () => { s.end = 0; kWave(s, s.w); }); return; }
  if (!s.spawn.length && !s.blobs.length) { s.end = 1; s.fails = 0; const w = s.w, next = () => { s.end = 0; kWave(s, w + 1); };
    if (w === 0) later(1, () => scene([
      { say: 'heiss', t: 'Ha! Siehst du? Es frisst, aber es ist dumm. Es kriecht immer geradeaus.' },
      { say: 'kuehl', t: 'Es kommt von zwei Seiten. Wir haben nur zwei Hände, Maler. Und du nur einen Pinsel.' },
    ], next));
    else if (w === 1) later(1, () => scene([
      { say: 'erinnerung', t: 'Du malst eine Wand aus Wasser. Das Schwarz frisst sie. Du malst eine Wand aus Feuer. Das Schwarz frisst auch die.' },
      { say: 'kuehl', t: 'Von allen Seiten jetzt. Und es wird schneller.' },
    ], next));
    else if (w === 2) later(1, () => scene([
      { shake: 0.3 }, { say: 'heiss', t: 'Hörst du das? Da hinten. Das ist nicht mehr dumm. Das ist [s]schwer[/s].' },
      { say: 'kuehl', t: 'Mein Wasser hält so etwas nicht lange.' },
      { say: 'heiss', t: 'Und meine Glut frisst es nicht. Es ist zu groß für mich allein.' },
      { say: 'erinnerung', t: 'Sie sehen sich an. Zum ersten Mal sehen sie sich an, als wären sie nicht zwei.' },
    ], next));
    else if (w === 3) later(1, () => scene([
      { say: 'heiss', t: 'Ha! Dampf! Hast du das gesehen? Das waren wir!' },
      { say: 'kuehl', t: 'Freu dich nicht zu früh. Jetzt kommt alles. Halte durch, Maler. Halte nur durch.' },
    ], next));
    else later(1.5, () => kFinal(s));
  }
}
function kBreak(s, sl, c) { delete s.walls[K(sl.x, sl.y)]; setB(LM, sl.x, sl.y, DECO.rbWallW, SKB); burst(sl.x, sl.y, INK, 18); sfx('break');
  if (!s.said['br' + c]) { s.said['br' + c] = 1; think(c === 'w' ? '(Das Schwarz hat die Wasserwand gefressen. Einfach so.)' : c === 'f' ? '(Die Feuerwand ist satt. Sie fällt in sich zusammen.)' : '(Der Dampf verweht. Die Wand ist wieder nur Bleistift.)'); } }
function kFinal(s) {
  s.end = 1; s.blobs.length = 0;
  scene([
    { cam: [0, -5], t: 1.2 },
    { do: () => { s.wave3 = { x: 0, y: -19 }; sfx('boss'); } }, { wait: 3.6 },
    { shake: 1 }, { say: 'erinnerung', t: 'Eine Welle, so hoch wie der Himmel, den es noch nicht gibt. Keine Wand hält sie.' },
    { say: 'erinnerung', t: 'Zwei riesige Gestalten stellen sich davor. Eine kühle. Eine heiße. Sie halten das Schwarz fest, mit bloßen Händen.' },
    { say: 'heiss', t: 'Geh zurück, Maler. Mal weiter. [s]Mal einfach weiter.[/s]' },
    { say: 'erinnerung', t: 'Die kühle sieht sich nach dir um. Sie sagt etwas. Du hörst es nicht, weil du schreist.' },
    { do: () => { color(...K_GODS.f, 'rbFireFall'); color(...K_GODS.w, 'rbWaterFall'); burst(K_GODS.f[0], K_GODS.f[1], ['#ff8a3a', ...INK], 30); burst(K_GODS.w[0], K_GODS.w[1], ['#6cc8ff', ...INK], 30); s.wave3 = null; } },
    { shake: 1.2 }, { wait: 1.2 },
    { say: 'erinnerung', t: '[w]Sie fallen.[/w]| Und mit ihnen fällt das Schwarz. Wo sie lagen, wird der Boden später Basalt sein, und Salz, und Knochen.' },
  ], finish);
}
function kLabel(s, b, x, y) {
  if (s.w < 0) return b === DECO.rbBlack && sk(x, y) ? 'Ansehen' : null;
  if (x === K_FIRE[0] && y === K_FIRE[1]) return 'Glut aufnehmen';
  if (x === K_WATER[0] && y === K_WATER[1]) return 'Wasser aufnehmen';
  if (b === DECO.rbWallW && sk(x, y)) return 'Wand malen';
  const w = s.walls[K(x, y)]; if (w && s.ink) return w.c === s.ink.c ? 'Nachmalen' : 'Übermalen';
  return null;
}
function kUse(s, b, x, y) {
  if (s.w < 0) { // Vorspiel: Risse finden
    const i = K_LANES.findIndex(a => a[0] === x && a[1] === y); if (i < 0 || s.found[i]) return;
    s.found[i] = 1; color(x, y); kReveal(s, i); sfx('hit'); burst(x, y, INK, 16);
    const n = s.found.filter(Boolean).length;
    think(['(Ein Riss im Papier. Dahinter ist nichts. Und das Nichts drückt.)', '(Noch einer. Er zeigt genau auf die Mitte.)', '(Der dritte. Alle drei zeigen auf die beiden.)'][n - 1]);
    if (n === 3) later(2.5, () => kArm(s));
    return;
  }
  if (x === K_FIRE[0] && y === K_FIRE[1]) { s.ink = { c: 'f', n: 3 }; sfx('splash'); burst(x, y, ['#ff8a3a', '#ffd94a'], 12); return; }
  if (x === K_WATER[0] && y === K_WATER[1]) { s.ink = { c: 'w', n: 3 }; sfx('splash'); burst(x, y, ['#50a0ff', '#8ad0ff'], 12); return; }
  if (!s.ink || s.ink.n <= 0) { sfx('error'); think('(Der Pinsel ist leer. Glut beim Heißen, Wasser beim Kühlen.)'); return; }
  const c = s.ink.c, old = s.walls[K(x, y)]; s.ink.n--; if (!s.ink.n) s.ink = null;
  if (old && old.c !== c) { // Wasser und Glut auf einer Wand: Dampf
    s.walls[K(x, y)] = { c: 'd', n: 3 }; color(x, y, 'rbWallW'); sfx('water'); burst(x, y, ['#ffffff', '#c8ecff', '#ff8a3a'], 22);
    if (!s.said.steam) { s.said.steam = 1; later(0.4, () => voice(c === 'f' ? 'kuehl' : 'heiss', 'Oh.| Das ist neu.')); }
    return;
  }
  color(x, y, c === 'f' ? 'rbWallF' : 'rbWallW'); s.walls[K(x, y)] = c === 'f' ? { c, n: 3 } : { c, hp: 5 };
  sfx('place'); burst(x, y, c === 'f' ? ['#ff8a3a', '#ffd94a'] : ['#50a0ff', '#8ad0ff'], 14);
}
export function kriegAt(n) { // Test: Risse überspringen und gleich Welle n (0–4) starten
  const s = M?.k === 'krieg' && M.st; if (!s) return false;
  s.found.forEach((f, i) => { if (!f) { s.found[i] = 1; color(...K_LANES[i]); kReveal(s, i); } }); s.end = 0; kWave(s, n); return true;
}
function kAim(s) {
  if (s.w < 0 || s.end) return null;
  if (!s.ink) { const fx = dist(G.player.x, G.player.y, K_FIRE[0], K_FIRE[1]) < dist(G.player.x, G.player.y, K_WATER[0], K_WATER[1]); const at = fx ? K_FIRE : K_WATER; return { x: at[0] + 0.5, y: at[1] + 0.5, label: fx ? 'Glut' : 'Wasser' }; }
  let best = null, bd = 1e9; for (const b of s.blobs) { const L = s.lanes[b.lane]; for (const sl of L.slots) { if (kWallOf(s, sl.x, sl.y) || sl.s < b.s) continue; const d = sl.s - b.s; if (d < bd) { bd = d; best = { x: sl.x + 0.5, y: sl.y + 0.5, label: 'Mauerplatz' }; } } }
  return best;
}

// ================================================================== Die Trauer
// Fassung 1: beide Götter einfach ausmalen. Fassung 2: je eine Erinnerung von der Insel zu ihnen tragen. Fassung 3: je zwei.
// Eine Erinnerung nehmen = sie ausmalen; der Pinsel trägt immer nur eine. Die falsche passt nicht („Das war nicht er“).
// Nach jeder Fassung derselbe Satz. Zuletzt: sich selbst klein malen, am Waldrand, in einem Fleck nasser Farbe.
// Auf der Insel liegen auch Dinge, die zu keinem der beiden gehören (das Schwarz, der Farbeimer). Nach jeder Fassung kehren die Erinnerungen
// zurück, aber vor der dritten rutschen sie weg, weit verstreut. Die dritte Fassung will alles, und zwar in der Reihenfolge, in der es geschah
// (Äste → Brandfleck → Feuerwand, Er wird sie brauchen → Regen → Wasserwand; wer „Das erste Grün“ und „Der Krieg“ gespielt hat, weiß sie).
const T_GODS = { f: [-3, -1], w: [3, -1] }, T_NEED = [0, 2, 3], T_SELF = [-1, 9], T_WOOD = [[1, 9], [-3, 9], [2, 11]];
const T_MEM = [
  { id: 'aeste', god: 'f', k: 'rbTree', t: '(Der erste Baum. „Zu viele Äste“, hat einer gesagt und dabei gegrinst.)' },
  { id: 'brand', god: 'f', k: 'rbStrokeF', t: '(Ein Brandfleck. Er hat ihn sich an sich selbst geholt, vor lauter Lachen.)' },
  { id: 'fwand', god: 'f', k: 'rbWallF', t: '(Eine Wand aus Feuer. Er hat sie vor dich gestellt, ohne zu fragen.)' },
  { id: 'brauchen', god: 'w', k: 'rbYoung', t: '(Ein junger Baum. „Lass ihn. Er wird sie brauchen“, hat einer gesagt, ganz leise.)' },
  { id: 'regen', god: 'w', k: 'rbStrokeW', t: '(Der erste Regen. Einer hat ihn gekostet, bevor er den Boden berührt hat.)' },
  { id: 'wwand', god: 'w', k: 'rbWallW', t: '(Eine Wand aus Wasser, die gehalten hat, solange sie konnte. Länger, als sie konnte.)' },
  { id: 'schwarz', god: null, k: 'rbBlack', t: '(Schwarz. Kalt in der Hand.)', no: '(Nein. Das war nicht er. Das ist das, was ihn …| Weg damit.)' },
  { id: 'eimer', god: null, k: 'rbBucket', t: '(Der Farbeimer. Er ist nie leer geworden.)', no: '(Der Eimer gehört dir, nicht ihm.)' },
];
const T_POS = [
  { aeste: [-11, 2], brand: [-11, -3], fwand: [-8, 7], brauchen: [11, 2], regen: [11, -3], wwand: [8, 7], schwarz: [0, -10], eimer: [5, 10] },
  null,
  { aeste: [9, -8], brand: [10, 5], fwand: [-2, -11], brauchen: [-9, 4], regen: [-10, -7], wwand: [-6, 10], schwarz: [6, -11], eimer: [12, -1] },
];
T_POS[1] = T_POS[0];
const T_ORDER = { f: ['aeste', 'brand', 'fwand'], w: ['brauchen', 'regen', 'wwand'] };
const tPos = (s, m) => T_POS[s.f][m.id];
const tMemAt = (s, x, y) => T_MEM.find(m => { const p = tPos(s, m); return p[0] === x && p[1] === y; });
function tLayout(s, from) { if (from != null) for (const m of T_MEM) setB(LM, ...T_POS[from][m.id], 0, 0); for (const m of T_MEM) put(...tPos(s, m), m.k, 1); }
function tBuild(s) {
  island(15, 3); Object.assign(s, { f: 0, got: { f: [], w: [] }, painted: { f: 0, w: 0 }, hold: null, said: {}, self: 0, wiping: 0 });
  put(...T_GODS.f, 'rbFireGod', 1); put(...T_GODS.w, 'rbWaterGod', 1);
  tLayout(s);
  for (const [x, y] of [[-6, -9], [6, -9], [-13, -1], [13, 2], [-5, 12], [7, 12], [0, -13]]) put(x, y, 'pebbles', 1);
}
function tIntro() {
  scene([
    { say: 'erinnerung', t: '[w]Damals.[/w]| Nach dem Krieg. Du stehst vor einer leeren Leinwand. Darauf, vorgezeichnet, zwei Gestalten.' },
    { say: 'erinnerung', t: 'Den Heißen. Den Kühlen. Du kennst jede Linie. Du hast sie ja gezogen.' },
  ]);
}
const godAt = (x, y) => x === T_GODS.f[0] && y === T_GODS.f[1] ? 'f' : x === T_GODS.w[0] && y === T_GODS.w[1] ? 'w' : null;
const woodLeft = () => T_WOOD.filter(p => sk(...p)).length;
function tTick(s) {
  const need = T_NEED[s.f] || 0;
  if (s.self) setText(s.self === 2 ? 'Und dann legst du den Pinsel hin.' : woodLeft() ? 'Male den Waldrand. Noch ' + woodLeft() + ' Bäume.' : 'Male dich. Ganz klein. Am Waldrand.');
  else setText('Fassung ' + (s.f + 1) + '/3' + (need ? (s.f === 2 ? ' · der Reihe nach' : '') + ' · Erinnerungen: Heißer ' + s.got.f.length + '/' + need + ', Kühler ' + s.got.w.length + '/' + need : '') + (s.hold ? ' · Pinsel: eine Erinnerung' : ''));
}
function tWipe(s, last) {
  s.wiping = last ? 0 : 1;
  for (const g of ['f', 'w']) { const [x, y] = T_GODS[g]; color(x, y, 'rbWiped'); burst(x, y, ['#d8cfbd', '#a89c88', ...INK], 20); }
  sfx('break');
  if (s.hold) { unpaint(...tPos(s, s.hold)); s.hold = null; }
  if (last) return;
  later(1.6, () => { for (const g of ['f', 'w']) put(...T_GODS[g], g === 'f' ? 'rbFireGod' : 'rbWaterGod', 1); s.painted = { f: 0, w: 0 }; s.got = { f: [], w: [] }; const from = s.f; s.f++; tLayout(s, from); s.wiping = 0;
    if (s.f === 2) for (const m of T_MEM) burst(...tPos(s, m), ['#d8cfbd', '#a89c88'], 8); });
}
function tVersion(s) {
  const f = s.f;
  if (f === 0) scene([
    { wait: 0.6 }, { say: 'erinnerung', t: 'Sie öffnen die Augen.' },
    { say: 'heiss', t: 'Wer bist du?' },
    { say: 'erinnerung', t: 'Höflich. Ganz höflich. Wie man einen Fremden fragt, der zu lange vor der Tür steht.' },
    { ch: ['(Noch einmal malen.)', '(Genauer malen.)'], key: 'u9a' },
    { do: () => tWipe(s) },
    { say: 'erinnerung', t: 'Genauer. Du weißt doch noch, wie sie waren. Auf dem Papier liegt alles herum, was du von ihnen weißt.' },
  ]);
  else if (f === 1) scene([
    { wait: 0.6 }, { say: 'erinnerung', t: 'Die Augen wärmer. Das Lachen lauter. Sie öffnen die Augen.' },
    { say: 'heiss', t: 'Wer bist du?' },
    { say: 'erinnerung', t: 'Höflich. Ganz höflich.' },
    { ch: ['(Noch einmal.)'], key: 'u9b' },
    { do: () => tWipe(s) },
    { say: 'erinnerung', t: 'Du wischst sie weg. Mit dem Ärmel. Und malst sie wieder. Die Welt um dich herum bleibt Skizze, weil du nur noch sie malst.' },
    { wait: 1.2 },
    { say: 'erinnerung', t: 'Die Erinnerungen liegen nicht mehr, wo sie lagen. Je öfter du sie anfasst, desto weiter rutschen sie weg.' },
    { say: 'erinnerung', t: 'Diesmal alles. [g]Jedes Ding zu seiner Zeit.[/g] Genau so, wie es war.' },
  ]);
  else scene([
    { wait: 0.6 }, { say: 'erinnerung', t: 'Jede Linie. Jeder Fleck. Alles, was du noch weißt. Sie öffnen die Augen.' },
    { say: 'kuehl', t: 'Wer bist du?' },
    { say: 'heiss', t: 'Wer bist du?' },
    { say: 'erinnerung', t: '[g]Ein gemaltes Abbild ist nicht derselbe.[/g]| Das weißt du jetzt. Du hast es gewusst, als du anfingst. Du wolltest es nicht wissen.' },
    { do: () => tWipe(s, 1) }, { wait: 1.2 },
    { say: 'erinnerung', t: 'Also malst du etwas anderes. Dich. Ganz klein. Einen Jungen, der schläft, am Rand eines Waldes, in einem Fleck nasser Farbe.' },
    { do: () => { put(...T_SELF, 'paintSplash', 1); for (const p of T_WOOD) put(...p, 'sketchT', 1); s.self = 1; } },
  ]);
}
function tLabel(s, b, x, y) {
  if (s.wiping || s.self === 2) return null;
  if (s.self) { if (x === T_SELF[0] && y === T_SELF[1] && sk(x, y)) return 'Dich malen'; return T_WOOD.some(p => p[0] === x && p[1] === y) && sk(x, y) ? 'Malen' : null; }
  if (godAt(x, y) && sk(x, y)) return 'Malen';
  if (tMemAt(s, x, y) && sk(x, y)) return 'Erinnern';
  return null;
}
function tUse(s, b, x, y) {
  if (s.self && T_WOOD.some(p => p[0] === x && p[1] === y)) { color(x, y); burst(x, y, GREEN, 18); sfx('place'); return; }
  if (s.self && woodLeft()) { sfx('error'); think('(Nicht ins Leere. Erst der Wald. Er soll nicht allein aufwachen.)'); return; }
  if (s.self) { color(x, y); burst(x, y, ['#ff5a6a', '#ffe060', '#60d070', '#50a0ff', '#b070ff'], 30); sfx('solve'); s.self = 2;
    later(1, () => scene([
      { say: 'erinnerung', t: 'Du malst ihm keine Erinnerungen. Du malst ihm keinen Namen. Du malst ihn nie fertig.' },
      { say: 'erinnerung', t: 'Und dann legst du den Pinsel hin.' },
    ], finish)); return; }
  const g = godAt(x, y);
  if (g) {
    const need = T_NEED[s.f];
    if (s.hold) { const m = s.hold, [mx, my] = tPos(s, m);
      if (!m.god) { sfx('error'); think(m.no); unpaint(mx, my); s.hold = null; return; }
      if (m.god !== g) { sfx('error'); think('(Nein. Das gehört nicht zu ' + (g === 'f' ? 'ihm, dem Heißen' : 'ihm, dem Kühlen') + '.)'); return; }
      if (s.got[g].length >= need) { think('(Für diese Fassung weißt du genug von ihm.)'); return; }
      if (s.f === 2 && T_ORDER[g][s.got[g].length] !== m.id) { // falsche Reihenfolge: alles, was er schon hatte, rutscht zurück
        sfx('error'); burst(x, y, ['#d8cfbd', '#a89c88', ...INK], 20); think('(Die Linien laufen ineinander. So war er nicht. Nicht in dieser Reihenfolge.)');
        for (const id of s.got[g]) put(...T_POS[2][id], T_MEM.find(o => o.id === id).k, 1);
        s.got[g] = []; unpaint(mx, my); s.hold = null; return; }
      s.hold = null; s.got[g].push(m.id); setB(LM, mx, my, 0, 0); burst(mx, my, ['#f3ecdc', '#d8cfbd'], 12); burst(x, y, g === 'f' ? ['#ff8a3a', '#ffd94a'] : ['#6cc8ff', '#c8ecff'], 16); sfx('ding'); think('(Ja. So war er.)'); return; }
    if (s.got[g].length < need) { sfx('error'); think(s.said.more ? '(Noch nicht genau genug.)' : '(Das wäre wieder nur ein Bild. Woran erinnerst du dich bei ihm?)'); s.said.more = 1; return; }
    color(x, y); s.painted[g] = 1; sfx('place'); burst(x, y, g === 'f' ? ['#ff8a3a', '#ffd94a'] : ['#6cc8ff', '#c8ecff'], 24);
    if (s.painted.f && s.painted.w) later(0.8, () => tVersion(s));
    return;
  }
  const m = tMemAt(s, x, y); if (!m) return;
  if (s.hold) unpaint(...tPos(s, s.hold));
  color(x, y); s.hold = m; sfx('ding'); think(m.t);
}
function tAim(s) {
  if (s.self === 1) { const p = woodLeft() ? T_WOOD.find(q => sk(...q)) : T_SELF; return { x: p[0] + 0.5, y: p[1] + 0.5, label: 'Waldrand' }; }
  return null;
}

// ------------------------------------------------------------------ Tabellen
const BUILD = { gruen: gBuild, krieg: kBuild, trauer: tBuild };
const INTRO = { gruen: gIntro, krieg: kIntro, trauer: tIntro };
const TICK = { gruen: gTick, krieg: kTick, trauer: tTick };
const LABEL = { gruen: gLabel, krieg: kLabel, trauer: tLabel };
const USE = { gruen: gUse, krieg: kUse, trauer: tUse };
const AIM = { gruen: gAim, krieg: kAim, trauer: tAim };
