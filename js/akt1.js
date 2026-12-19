// Akt I „Erste Farben“ (12.12.2026, docs/GESCHICHTE.md Abschnitt 4 und 5): etwa 2 Stunden.
//   Uferweiler: Mira und der graue Seestein, die Nachtwache, Mira kommt mit.
//   Die Stadt: Cydan „heilt“ den Brunnen und kennt Brix' Namen, Volts Spottlied, Volt verschwindet in der Nacht.
//   Die alte Gruft: Volt gefangen beim Wächter, Kiro stellt sich davor (Duell 2), Mira sieht seinen Fischerknoten.
//   Hainherz: Ferns leeres Dorf, Runen, der Waldhüter (heilen statt töten), das erste Urherz, Fern kommt mit.
// Die Orte werden in der Welt gesucht (nächste Siedlung = Uferweiler, nächste Stadt, Dungeon bei der Stadt, nächstes Waldherz)
// und in G.flags.a1P gemerkt; so funktioniert der Akt in jeder Welt.
import { G, UI, questEvent, give, addHero, dirWord } from './game.js';
import { R } from './render.js';
import { MOBS, Mob, Npc, NPCLOOK, Bits } from './entities.js';
import { QUESTS } from './story.js';
import { cityAt } from './cities.js';
import { structAt, surf, isWater, walkable, getB, setB, getF, setF, ID, regionLv } from './world.js';
import { OBJ } from './data.js';
import { SG } from './structures.js';
import { HEARTS } from './hearts.js';
import { sceneOn, SPK } from './scene.js';
import { sfx, setMood } from './audio.js';
import { dist } from './util.js';
import { spotNear, HeartProp, castOf, placeAt, bringNear, runScene, fleeHit, startDuel, endDuel } from './prolog.js';
import { startMemory } from './rueckblende.js';

SPK.mira = { n: 'Mira', c: '#58b6ff', look: ['hero_mira', 0] };
SPK.volt = { n: 'Volt', c: '#ffd94a', look: ['hero_volt', 0] };
SPK.fern = { n: 'Fern', c: '#7ed46a', look: ['hero_fern', 0] };
SPK.cydan = { n: 'Cydan', c: '#c9a06a', look: ['story_a', 4] };
SPK.jost = { n: 'Der alte Jost', c: '#6f9fc0', look: NPCLOOK.fisher.slice(0, 2) };
SPK.nele = { n: 'Nele', c: '#f0a0c0', look: NPCLOOK.kid.slice(0, 2) };
SPK.akolyth = { n: 'Graue Kutte', c: '#8a8496', look: ['story_b', 4] };
SPK.brief = { n: 'Brief von Ansel', c: '#e0a943', look: ['story_d', 8] };
SPK.kind = { n: 'Kind', c: '#f0a0c0', look: NPCLOOK.kid.slice(0, 2) };
SPK.b1 = { n: 'Bürgerin', c: '#c9b48a', look: NPCLOOK.baker.slice(0, 2) };
SPK.b2 = { n: 'Bürger', c: '#c9b48a', look: NPCLOOK.farmer.slice(0, 2) };
SPK.b3 = { n: 'Händler', c: '#c9b48a', look: NPCLOOK.trader.slice(0, 2) };

const F = () => G.flags;
const CAP = 'AKT I · ERSTE FARBEN';
const inParty = id => G.party.some(p => p.id === id);
const hour = () => (G.time % 1) * 24;
const setHour = (h, nextDay) => { G.time = Math.floor(G.time) + (nextDay ? 1 : 0) + h / 24; if (nextDay) G.day++; };
const ctr = c => c.wp ? [c.wp[0] + 0.5, c.wp[1] + 0.5] : [c.x0 + c.w / 2, c.y0 + c.h / 2];

// ------------------------------------------------------------------ Orte suchen (einmal je Welt)
export function cityList(gx0, gy0, r) { const o = []; for (let gy = gy0 - r; gy <= gy0 + r; gy++) for (let gx = gx0 - r; gx <= gx0 + r; gx++) { const c = cityAt(gx, gy); if (c && !c.start && c.civ !== 'void' && c.cls !== 'camp') o.push(c); } return o; }
// Abstand zum nächsten See-/Fluss-/Meerwasser (Gelände, nicht Feldgräben), null = keins in 100 Feldern
function wetDist(x, y, max = 100) { for (let r = 4; r <= max; r += 3) for (let k = 0; k < 48; k++) { const a = k / 48 * 6.283; if (surf(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r)).water) return r; } return null; }
// Die Treppe des Dungeon-Abstiegs. Früher galt „Ecke + 5“, aber der Rahmen um das Bauwerk (Weg, Bewuchs) verschiebt die Ecke:
// Pfeil und Szene lagen dann bis zu 7 Felder neben der Treppe (17.12.)
const stairsOf = st => { const s = st.put?.find(p => p[3] === OBJ.STAIRS); return s ? [s[0], s[1]] : [st.x0 + 5, st.y0 + 5]; };
function fixGruft(P) {
  if (!P?.gruft || P.gruftOk) return; const [x, y] = P.gruft, gx = Math.floor(x / SG), gy = Math.floor(y / SG);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const st = structAt(0, gx + dx, gy + dy); if (st?.type !== 'dungeon') continue; const at = stairsOf(st); if (dist(...at, x, y) < 14) { P.gruft = at; P.gruftOk = 1; return; } }
  P.gruftOk = 1;
}
function findPlaces() {
  const f = F(); if (f.a1P) { fixGruft(f.a1P); return f.a1P; }
  const cs = cityList(0, 0, 3); if (!cs.length) return null;
  // Akt I spielt in zahmen Gegenden: Gegnerstufe über 6 kostet viel (Basalt, Mystik, ferne Länder fallen raus)
  const hard = (x, y) => Math.max(0, regionLv(Math.round(x), Math.round(y)) - 6) * 70;
  // Uferweiler: nah am Start UND nah am Wasser (ein Fischerdorf ohne See wäre komisch)
  const score = c => { const [x, y] = ctr(c), w = wetDist(x, y); return Math.hypot(x, y) + (w == null ? 900 : w > 45 ? 500 + w : w * 4) + hard(x, y); };
  const ufer = cs.reduce((a, b) => score(b) < score(a) ? b : a), uc = ctr(ufer);
  // Stadt: lieber eine richtige Stadt, nicht weit vom Uferweiler und vom Start
  const rest = cs.filter(c => c !== ufer); if (!rest.length) return null;
  const sScore = c => { const [x, y] = ctr(c); return dist(x, y, ...uc) + Math.hypot(x, y) * 0.5 + (c.cls === 'town' || c.cls === 'metro' ? 0 : 160) + hard(x, y); };
  const stadt = rest.reduce((a, b) => sScore(b) < sScore(a) ? b : a), sc = ctr(stadt);
  // Gruft: nächster Dungeon-Abstieg bei der Stadt
  let gruft = null, gd = 1e9; const sgx = Math.floor(sc[0] / SG), sgy = Math.floor(sc[1] / SG);
  for (const R of [6, 14]) { if (gruft) break; // erst nah, sonst weiter suchen (ohne Gruft wäre „Die alte Gruft“ nicht lösbar)
    for (let gy = sgy - R; gy <= sgy + R; gy++) for (let gx = sgx - R; gx <= sgx + R; gx++) { const st = structAt(0, gx, gy); if (!st || st.type !== 'dungeon') continue; const at = stairsOf(st); const d = dist(...at, ...sc) + hard(...at); if (d < gd) { gd = d; gruft = at; } } }
  // Hainherz: nächstes Waldherz (sonst irgendein Herz) von der Stadt aus
  let hain = null, hd = 1e9;
  for (let gy = sgy - 14; gy <= sgy + 14; gy++) for (let gx = sgx - 14; gx <= sgx + 14; gx++) { const st = structAt(0, gx, gy); if (!st || !st.heart) continue; const d = dist(st.hx, st.hy, ...sc) + (st.heart === 'forest' ? 0 : 2000) + hard(st.hx, st.hy); if (d < hd) { hd = d; hain = { id: st.id, hx: st.hx, hy: st.hy, heart: st.heart }; } }
  // Ferns Dorf: Siedlung nahe am Herz (sonst steht Fern am Herz)
  let fern = null;
  if (hain) { const near = cityList(Math.floor(hain.hx / 240), Math.floor(hain.hy / 240), 1).filter(c => c !== ufer && c !== stadt && dist(...ctr(c), hain.hx, hain.hy) < 120);
    if (near.length) { const c = near.reduce((a, b) => dist(...ctr(b), hain.hx, hain.hy) < dist(...ctr(a), hain.hx, hain.hy) ? b : a); fern = { gx: c.gx, gy: c.gy, id: c.id, c: ctr(c), name: c.name }; } }
  f.a1P = { ufer: { gx: ufer.gx, gy: ufer.gy, c: uc }, stadt: { gx: stadt.gx, gy: stadt.gy, c: sc, name: stadt.name }, gruft, gruftOk: 1, hain, fern };
  return f.a1P;
}
/** Himmelsrichtung vom Lichtungshain zum Uferweiler (für Ansels Abschied im Prolog) */
export function uferDir() { const P = findPlaces(); return P ? dirWord(P.ufer.c[0], P.ufer.c[1]) : 'Osten'; }
// Questtexte mit Ortsnamen füllen (Vorlagen bleiben in q.t0/q.d0, falls eine andere Welt geladen wird)
let txtFor = null;
function places() {
  const P = findPlaces(); if (!P) return null;
  const u = cityAt(P.ufer.gx, P.ufer.gy); if (u && u.name !== 'Uferweiler') { u.name = 'Uferweiler'; u.place = 'Fischerdorf'; }
  if (txtFor !== P) { txtFor = P; const dir = P.gruft ? 'im ' + dirWord(P.gruft[0] - P.stadt.c[0], P.gruft[1] - P.stadt.c[1]) : 'draußen vor';
    for (const q of QUESTS) if (q.ch === 1) { q.t0 ??= q.t; q.d0 ??= q.d; q.t = q.t0.replace('{stadt}', P.stadt.name); q.d = q.d0.replace('{stadt}', P.stadt.name).replace('{richtung}', dir); } }
  return P;
}
const sub = t => { const P = F().a1P; return !P ? t : t.replaceAll('{stadt}', P.stadt.name).replaceAll('{fdorf}', P.fern?.name || 'mein Dorf').replaceAll('{richtung}', P.gruft ? dirWord(P.gruft[0] - P.stadt.c[0], P.gruft[1] - P.stadt.c[1]) : 'draußen'); };
const S = steps => steps.map(s => typeof s.t === 'string' ? { ...s, t: sub(s.t) } : s);
// Seestein: Uferfeld am nächsten See des Uferweilers (vom Wasser ein paar Schritte Richtung Dorf)
function seeSpot(P) {
  const f = F(); if (f.a1See) return f.a1See; const [cx, cy] = P.ufer.c, set = s => { f.a1See = s; f.a1SeeSt = f.a1SeeSt ?? 2; return s; };
  for (let r = 3; r <= 100; r++) for (let k = 0; k < r * 6; k++) { const a = k / (r * 6) * 6.283, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
    if (!surf(x, y).water) continue;
    // Plan sagt Wasser, die fertige Welt aber nicht (überbaut, Steg, Feldgraben): weitersuchen. Früher kam hier „null“ zurück, und zwar
    // für immer – dann gab es weder Seestein noch Mira am See, und Akt I blieb im Uferweiler stehen (Welt 8888, Prüfstand 17.12.)
    if (!isWater(0, x, y)) continue;
    for (let t = 1; t < 10; t++) { const lx = Math.round(x + (cx - x) * t / r), ly = Math.round(y + (cy - y) * t / r); if (walkable(0, lx, ly) && !G.solidAt(lx, ly) && !isWater(0, lx, ly) && !getB(0, lx, ly)) return set([lx, ly]); } }
  const s = spotNear(Math.round(cx) + 4, Math.round(cy) + 3, 0, 8); return s ? set(s) : null;
}

// ------------------------------------------------------------------ Kiro, Duell 2 (stärker, gibt bei einem Drittel auf)
MOBS.kiro2 = { n: 'Kiro', sheet: 'story_b', idle: 10, walk: 11, anim: 'kiro_anim', beh: 'caster', hp: 150, atk: 9, sc: 0.62, xp: 140, shot: 'void', el: 2, light: '#b6f', drops: [], hit(m, dmg, o, G) { return fleeHit(kiro2Flees)(m, dmg, o, G); } };
// Ferns Dorf bleibt leer, bis die Leute zurückkommen (Epilog)
export const akt1Empty = st => { const f = F().a1P?.fern; return !!f && !F().a1FernBack && (st.id === f.id || String(st.id).startsWith(f.id + ':')); };

// ------------------------------------------------------------------ Besetzung
const OWN = new Set(['mira', 'jost', 'nele', 'volt', 'cydan', 'fern', 'seestein']);
function spawnNpc(sid, name, role, look, at) { const sp = spotNear(Math.round(at[0]), Math.round(at[1]), 0, 6); if (!sp) return null; const n = new Npc({ x: sp[0] + 0.5, y: sp[1] + 0.5, civ: 'meadowfolk', role, look, seed: 5, id2: 'story:' + sid, name, label: name, sid }); G.npcs.push(n); return n; }
const has = sid => G.npcs.some(n => n.sid === sid);
const drop = sid => { const i = G.npcs.findIndex(n => n.sid === sid); if (i >= 0) G.npcs.splice(i, 1); };
// Gefährten, die schon in der Gruppe sind, stehen für Szenen kurz neben Brix
export function mates(...ids) { const p = G.player, out = []; let k = 0; for (const id of ids) { if (!inParty(id)) continue; const s = spotNear(Math.round(p.x) + (k % 2 ? 1 : -1) * (1 + (k >> 1)), Math.round(p.y) + 1, 0, 3); k++; if (s) out.push({ spawn: id, look: ['hero_' + id, 0, 1], at: [s[0] + 0.5, s[1] + 0.5], name: SPK[id].n, dir: s[0] < p.x ? 1 : -1 }); } return out; }

let tickT = 0;
export function akt1Tick(dt) {
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.25;
  const q = QUESTS[G.qi]; if (!q || q.ch !== 1) return;
  const P = places(); if (!P) return; const p = G.player, f = F();
  for (const n of G.npcs) if (n.sid && OWN.has(n.sid) && n.role !== 'heart' && n.role !== 'captive') n.mark = q.s.talk === n.sid ? '!' : null;
  if (G.L !== 0) return dungeonTick(q, P);
  const dU = dist(...P.ufer.c, p.x, p.y), dS = dist(...P.stadt.c, p.x, p.y);
  // Uferweiler
  if (dU < 55) {
    const see = seeSpot(P);
    if (see && !has('seestein')) G.npcs.push(new HeartProp(see[0], see[1], { sid: 'seestein', name: 'Seestein', col: '#4ab0ff', key: 'a1SeeSt' }));
    if (!inParty('mira') && !has('mira') && see) spawnNpc('mira', 'Mira', 'fisher', ['hero_mira', 0, 1], [see[0] + 1, see[1] + 1]);
    if (!has('jost') && see) spawnNpc('jost', 'Jost', 'fisher', NPCLOOK.fisher, [see[0] - 3, see[1] + 2]);
    if (!has('nele')) spawnNpc('nele', 'Nele', 'kid', NPCLOOK.kid, [P.ufer.c[0] + 2, P.ufer.c[1] + 2]);
    if (inParty('mira')) drop('mira');
  }
  // Stadt
  if (dS < 60) {
    if (!f.a1VoltGone && !has('volt')) spawnNpc('volt', 'Volt', 'trader', ['hero_volt', 0, 1], [P.stadt.c[0] + 4, P.stadt.c[1] + 3]);
    if (f.a1Cydan && !f.a1CydanGone && !has('cydan')) spawnNpc('cydan', 'Cydan', 'trader', ['story_a', 4, 5], [P.stadt.c[0] - 2, P.stadt.c[1] - 1]);
    if (f.a1CydanGone) drop('cydan');
  }
  // Hain: Fern wartet am Vorhof, bis sie mitkommt
  if (P.hain && f.a1FernMet && !inParty('fern') && !has('fern') && dist(P.hain.hx, P.hain.hy, p.x, p.y) < 50) spawnNpc('fern', 'Fern', 'hunter', ['hero_fern', 0, 1], [P.hain.hx + 3, P.hain.hy + 9]);
  if (inParty('fern')) drop('fern');
  // Auslöser
  if (q.id === 'a1' && dU < 26) return arrive(P);
  if (q.id === 'a7' && f.a1See && dist(f.a1See[0], f.a1See[1], p.x, p.y) < 6 && !G.mobs.some(m => m.kind === 'cultist' && dist(m.x, m.y, p.x, p.y) < 12)) return colorBack(P);
  if (q.id === 'a6' && f.a1See && dist(f.a1See[0], f.a1See[1], p.x, p.y) < 20 && !G.mobs.some(m => m.kind === 'cultist')) spawnKutten(f.a1See, 3 - (G.qp || 0));
  if (q.id === 'a8' && dS < 24) return stadtScene(P);
  if (q.id === 'a10' && dS < 40) { if ((waitT -= 0.25) > 0) return; waitT = 4; return nachtScene(P); }
  if (q.id === 'a16' && !f.a1Brief2) return brief2(P);
  if (q.id === 'a16' && P.hain && (P.fern ? dist(...P.fern.c, p.x, p.y) < 22 : dist(P.hain.hx, P.hain.hy, p.x, p.y) < 26)) return hainScene(P);
  if (q.id === 'a17' && P.hain && G.puz[P.hain.id]?.solved) return runenScene(P);
  if (q.id === 'a18' && P.hain && f['hguard:' + P.hain.id] && dist(P.hain.hx, P.hain.hy, p.x, p.y) < 14) return hueterScene(P);
  // Heilen zeigt erst Banner und Gaben-Hinweis von hearts.js; die Szene kommt danach
  if (q.id === 'a19' && P.hain && f['hheal:' + P.hain.id]) { if ((waitT -= 0.25) > 0) return; waitT = 4; return herzScene(P); }
  if (q.id === 'a20') { if ((waitT -= 0.25) > 0) return; waitT = 4; return brief3(P); }
}
let waitT = 4;
function spawnKutten(at, n) { for (let i = 0; i < Math.max(1, n); i++) { const s = spotNear(at[0] - 3 + i * 3, at[1] - 4, 0, 4); if (s) { const m = new Mob('cultist', s[0] + 0.5, s[1] + 0.5, 1); m.anger = true; G.mobs.push(m); } } }

// Gruft: Volt hängt beim Wächter, Kiro tritt dazwischen
// Der Wächter der Gruft (17.12.): Unter dem „Dungeon-Abstieg“ liegt eine zufällige Höhle, oft ohne Dungeon oder ohne Boss, und ein schon
// besiegter Boss kommt nie wieder. Volt erschien dann nie. Jetzt hat die Gruft immer eine eigene Kammer direkt beim Abstieg (freigeschlagen,
// mit Gang dorthin) und einen eigenen Wächter auf Akt-I-Stufe. Sein Fall setzt captiveAt (game.js, s.free), dort wartet Volt.
const GRUFT_L = 1;
const gruftMid = P => P.gruft && [P.gruft[0], P.gruft[1] + 9];
function gruftCarve(P) {
  const f = F(); if (f.a1GruftCut || G.L !== GRUFT_L || !P.gruft) return; f.a1GruftCut = 1;
  const [sx, sy] = P.gruft, [mx, my] = gruftMid(P), keep = b => b === OBJ.LADDER || b === OBJ.STAIRS || b === OBJ.CHEST_W || b === OBJ.CHEST_G;
  const open = (x, y) => { const b = getB(GRUFT_L, x, y); if (b && !keep(b)) setB(GRUFT_L, x, y, 0, 0); const fl = getF(GRUFT_L, x, y); if (fl === ID.water || fl === ID.lava || fl === 0) setF(GRUFT_L, x, y, ID.bricks || ID.stone); };
  for (let y = sy + 1; y <= my; y++) for (let x = sx - 1; x <= sx + 1; x++) open(x, y); // Gang
  for (let y = my - 4; y <= my + 4; y++) for (let x = mx - 6; x <= mx + 6; x++) if (((x - mx) / 6.5) ** 2 + ((y - my) / 4.5) ** 2 <= 1) open(x, y); // Kammer
  for (const [dx, dy, b] of [[-5, -2, OBJ.BRAZIER], [5, -2, OBJ.BRAZIER], [-2, -4, OBJ.BANNER], [2, -4, OBJ.BANNER]]) if (!getB(GRUFT_L, mx + dx, my + dy)) setB(GRUFT_L, mx + dx, my + dy, b, 0);
}
const gruftGuard = () => G.mobs.find(m => m.home === 'a1gruft' && !m.dead && m.hp > 0);
function gruftGuardTick(P) {
  const f = F(), p = G.player; if (f.captiveAt || f.a1Duel2 || G.L !== GRUFT_L || !P.gruft) return;
  const at = gruftMid(P); if (dist(at[0], at[1], p.x, p.y) > 30 || gruftGuard()) return;
  const lv = Math.max(3, Math.min(6, G.lv || 3)), m = new Mob('titan', at[0] + 0.5, at[1] + 0.5, lv, { home: 'a1gruft' }); m.anger = true; G.mobs.push(m);
}
function dungeonTick(q, P) {
  // ohne gefundene Gruft (sehr selten) zählt jeder Abstieg, damit die Geschichte weitergeht
  if (q.id === 'a11' && G.L > 0 && G.L < 100 && (!P.gruft || dist(P.gruft[0], P.gruft[1], G.player.x, G.player.y) < 70)) { gruftCarve(P); return gruftScene(); }
  if (q.id !== 'a12') return; gruftCarve(P); gruftGuardTick(P);
  const f = F(), c = G.npcs.find(n => n.role === 'captive' && n.hero === 'volt'), p = G.player; if (!c) return;
  c.sid = 'volt';
  if (!f.a1Duel2 && dist(c.x, c.y, p.x, p.y) < 7) return duel2Scene(c);
  if (f.a1Duel2 && !f.a1Duel2Done && !G.mobs.some(m => m.kind === 'kiro2') && dist(c.x, c.y, p.x, p.y) < 12) startDuel(c.x + 1.5, c.y - 1, 'kiro2', 3);
}

// ------------------------------------------------------------------ Gespräche
const IDLE = {
  mira: ['Wenn du Hunger hast: Ich hab Fisch. Grauen Fisch. Ich empfehle ihn nicht.', 'Taro hätte dich gemocht. Der mochte jeden, der komisch guckt.', 'Ich lach zu laut, sagen sie. Ich sag: Ihr lacht zu leise.'],
  jost: ['Siebzig Jahre am Wasser. So still war der See noch nie.', 'Früher hat der Leuchtturm uns heimgeleuchtet. Früher.', 'Die Mira, die gibt nicht auf. Das hat sie von ihrer Mutter. Leider.'],
  nele: ['Mein graues Band ist weg! Mira hat gesagt, es steht mir nicht.', 'Fische können nicht weinen. Aber heute sahen sie so aus.', 'Wenn ich groß bin, fange ich den größten Fisch der Welt. Und lass ihn wieder frei.'],
  volt: ['♪ Der nette Mann, der nette Mann, der fasst dich nur von hinten an … ♪ Zu viel? Zu viel.', 'Applaus nehm ich auch in Brot. Brot nehm ich auch ohne Applaus.', 'Ich spiel alles. Außer Orgel. Frag nicht.'],
  cydan: ['Brix, mein Freund! Du siehst müde aus. Ich mache mir Sorgen. Schläfst du genug?', 'Weißt du noch, das Brot, das ich dir gab? Gutes Brot, nicht wahr? Ich backe es selbst. Für alle.', 'Deine Freundin ist so laut. Das ist schön. Laute Menschen haben oft Angst, weißt du?', 'Wenn du etwas brauchst, frag nur. Ich frage dafür nie etwas zurück. Fast nie.'],
  fern: ['…', 'Sie haben gelacht. Alle. Als ich ihn einen Lügner nannte.', 'Der Wald redet nicht mit jedem. Mit dir schon. Komisch.'],
};
export function akt1Idle(n) { const L = IDLE[n.sid]; if (!L) return null; n.ik = ((n.ik ?? -1) + 1) % L.length; return L[n.ik]; }
export function akt1Talk(n) {
  const q = QUESTS[G.qi], sid = n.sid;
  if (n.role === 'captive' && n.hero === 'volt' && q?.id === 'a12') { if (!F().a1Duel2Done) { if (!F().a1Duel2) duel2Scene(n); else UI.toast?.('Erst muss Kiro weg!'); return true; } voltFree(n); return true; }
  if (!sid || !OWN.has(sid)) return false;
  if (sid === 'seestein') { const st = F().a1SeeSt ?? 2; runScene([{ say: 'brix', t: st === 2 ? '(Der Seestein ist grau. Feine schwarze Adern ziehen sich durch ihn, wie Risse in Eis.)' : '(Der Seestein leuchtet blau. Unter der Oberfläche schwimmen Fische vorbei. Bunte.)' }]); return true; }
  const T = TALK[q?.id]; if (T && q.s.talk === sid) { T(n); return true; }
  if (sid === 'cydan') { runScene(S([{ face: 'cydan', to: 'brix' }, { say: 'cydan', t: akt1Idle(n) }]), castOf('cydan')); return true; }
  return false;
}
export function akt1Target(q) {
  const P = F().a1P; if (!P) return null; const s = q.s;
  if (G.L === 0 && typeof s.talk === 'string') { const n = G.npcs.find(o => o.sid === s.talk); if (n) return { x: n.x, y: n.y, label: n.name }; }
  const at = (xy, label) => xy ? { x: xy[0], y: xy[1], label } : null;
  // In der Gruft: Pfeil zu Volt, zum Wächter oder zur Kammer
  if (G.L === GRUFT_L && q.id === 'a12' && P.gruft) { const c = G.npcs.find(n => n.role === 'captive' && n.hero === 'volt'); if (c) return { x: c.x, y: c.y, label: 'Volt' };
    const m = gruftGuard(); if (m) return { x: m.x, y: m.y, label: 'Wächter der Gruft' }; const cA = F().captiveAt; if (cA && cA.L === G.L) return { x: cA.x, y: cA.y, label: 'Volt' }; return at(gruftMid(P).map(v => v + 0.5), 'Wächter der Gruft'); }
  if (G.L !== 0) return null;
  // Nele steht im Dorf, nicht am See: bis man sie sieht, zeigt der Pfeil ins Dorf (sonst wartete man am Seestein, 55 Felder entfernt, ewig)
  if (q.id === 'a4') return at(P.ufer.c, 'Uferweiler');
  if (['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'].includes(q.id)) return F().a1See && q.id !== 'a1' ? at([F().a1See[0] + 0.5, F().a1See[1] + 0.5], 'Seestein') : at(P.ufer.c, 'Uferweiler');
  if (['a8', 'a9', 'a10'].includes(q.id)) return at(P.stadt.c, P.stadt.name);
  if (q.id === 'a11' || q.id === 'a12') return at(P.gruft && [P.gruft[0] + 0.5, P.gruft[1] + 0.5], 'Alte Gruft');
  if (P.hain && ['a16', 'a17', 'a18', 'a19'].includes(q.id)) return q.id === 'a16' && P.fern ? at(P.fern.c, P.fern.name) : at([P.hain.hx + 0.5, P.hain.hy + 0.5], HEARTS[P.hain.heart]?.place || 'Hainherz');
  return null;
}

// ------------------------------------------------------------------ Uferweiler
function arrive(P) {
  const see = seeSpot(P), A = castOf('mira', 'jost', 'nele'), m = A.mira;
  if (m) bringNear(m, 7);
  runScene(S([
    { emote: 'brix', e: '♪' },
    { say: 'brix', t: '(Pips dreht noch eine Runde über den Dächern, dann ist er weg. Es riecht nach Salz, Teer und … nichts. Kein Fischgeruch. Seltsam für ein Fischerdorf.)' },
    { bark: 'mira', t: 'Jetzt BEISS doch endlich, du graue Pfütze!' }, { wait: 1.2 },
    { emote: 'mira', e: '!' }, { walk: 'mira', to: 'brix', near: 1.4 },
    { say: 'mira', t: 'Oh! Ein Fremder! Ha! Hast du das gehört? Ich brüll mit einem See. Das ist normal hier. Fast.' },
    { say: 'mira', t: 'Ich bin [g]Mira[/g]. Fischerin. Die lauteste im Uferweiler, sagen alle.| Die einzige, die noch fischt, sag ich.' },
    { ch: ['Ich bin Brix.', 'Warum brüllst du mit dem See?', '(winken)'], key: 'a1a' },
    { if: ['a1a', 0], say: 'mira', t: 'Brix! Klingt wie ein Hund. Ein guter Hund. Ich mag Hunde.' },
    { if: ['a1a', 0], emote: 'brix', e: 'drop' },
    { if: ['a1a', 1], say: 'mira', t: 'Weil er seit drei Tagen keinen Fisch mehr hergibt. Und weil er [g]grau[/g] ist.| Ich brüll mit allem, was grau ist. Hilft nichts. Tut aber gut.' },
    { if: ['a1a', 2], say: 'mira', t: 'Ha! Ein Stiller. Gut. Dann red ich für zwei. Mach ich eh.' },
    { say: 'mira', t: 'Willst du was Komisches sehen? Komm mit ans Ufer. Und erschrick nicht. Ich hab mich auch erschrocken. Laut.' },
  ]), A, () => questEvent('scene', 'a1'), { cap: CAP });
}
const TALK = {
  a2: n => { const see = F().a1See, far = see && dist(see[0], see[1], G.player.x, G.player.y) > 12; runScene(S([
    ...(far ? [{ say: 'mira', t: 'Komm, der See liegt ein Stück draußen. Wir Fischer gehen gern zu Fuß. Ist gut gegen Gedanken.' }, { fade: 1 },
      { do: () => { const p = G.player, s = spotNear(see[0], see[1] + 2, 0, 3) || see; p.x = s[0] + 0.5; p.y = s[1] + 0.5; R.cam.x = p.x * 32; R.cam.y = p.y * 32; placeAt(G.npcs.find(o => o.sid === 'mira'), see[0] + 2, see[1] + 1); } }, { wait: 0.4 }, { fade: 0 }] : []),
    { walk: 'mira', to: see ? [see[0] + 1.2, see[1] + 0.6] : 'brix', near: 0.6 }, { walk: 'brix', to: see ? [see[0] - 0.8, see[1] + 1] : 'mira', near: 0.6 }, { face: 'mira', to: 'brix' },
    { say: 'mira', t: 'Das ist der [g]Seestein[/g]. Der war immer blau. So blau, dass man nachts ohne Laterne rausfahren konnte.' },
    { say: 'mira', t: 'Vor drei Tagen ist er grau geworden. Über Nacht. Seitdem kommen die Fische nicht mehr. Und die paar, die ich fang …| sind auch grau.' },
    { emote: 'brix', e: '!' },
    { say: 'brix', t: '(Feine schwarze Adern im Stein. Wie bei Kiros Kugel. Wie beim Herzstein im Lichtungshain.)' },
    { ch: ['Das hab ich schon mal gesehen.', 'Ein Junge mit einer schwarzen Kugel …', '(schweigen)'], key: 'a2a' },
    { if: ['a2a', 0], say: 'mira', t: 'Echt? Wo? Erzähl!| …Ein Junge hat euer Dorfherz ausgesaugt? Und du hast ihn verhauen? [s]Ha![/s] Ich mag dich jetzt noch mehr.' },
    { if: ['a2a', 1], say: 'mira', t: 'Ein Junge? Mit so was? Mit Kindern ist das so eine Sache. Man weiß nie, wer sie großzieht.' },
    { if: ['a2a', 2], say: 'mira', t: 'Du guckst, als hättest du so was schon mal gesehen. Hast du, oder? Ich seh das. Ich seh so was.' },
    { say: 'mira', t: 'Nachts schleichen hier [g]graue Kutten[/g] rum. Keiner will was gesehen haben. Alle haben was gesehen.' },
    { say: 'mira', t: 'Frag mal den alten [g]Jost[/g]. Der sitzt da hinten am Steg, seit es den Steg gibt. Und die kleine [g]Nele[/g]. Die sieht alles. Leider erzählt sie auch alles.' },
    { emote: 'mira', e: '…' },
    { say: 'brix', t: '(An Miras Handgelenk: ein geflochtener Knoten aus blauem Garn. Sie dreht ihn, während sie redet, ohne es zu merken.)' },
  ]), castOf('mira'), () => questEvent('scene', 'a2')); },
  a3: n => runScene(S([
    { face: 'jost', to: 'brix' },
    { say: 'jost', t: 'Hm. Ein Neuer. Setz dich, wenn du willst. Der Steg trägt noch zwei.' },
    { say: 'jost', t: 'Kutten? Ja. Drei, manchmal vier. Kommen nach Mitternacht, stehen am Seestein und murmeln. Als würden sie ihm was vorsingen.| Oder was absaugen.' },
    { say: 'jost', t: 'Ich bin zu alt zum Rennen. Also sitz ich hier und guck. Gucken kann ich noch.' },
    { ch: ['Kennst du Mira lange?', 'Warum tut keiner was?'], key: 'a3a' },
    { if: ['a3a', 0], say: 'jost', t: 'Seit sie so groß war wie mein Stiefel. Laut war sie damals schon.| Leiser wurde sie nur einmal. Nach der Sturmnacht.' },
    { if: ['a3a', 0], say: 'jost', t: 'Vor neun Jahren. Ihr kleiner Bruder, [g]Taro[/g], war mit auf dem Boot. Der Sturm kam schnell. Und das Licht vom [g]Leuchtturm[/g] … ging aus. Einfach so.' },
    { if: ['a3a', 0], say: 'jost', t: 'Taro haben sie nie gefunden. Alle sagen, er ist ertrunken. Mira sagt: Ein Boot, das man nicht findet, ist nicht gesunken.| Den Knoten am Arm, den hat er ihr geknüpft. Am Morgen davor.' },
    { if: ['a3a', 1], say: 'jost', t: 'Weil keiner weiß, was die wollen. Und weil der nette Herr gesagt hat, wir sollen uns keine Sorgen machen.' },
    { if: ['a3a', 1], say: 'jost', t: 'So ein Händler. Graue Taschen. Hat uns letzten Monat die Netze geflickt. Umsonst. Netter Mann.| Hat gesagt, die Kutten sind bestimmt nur Pilger.' },
    { say: 'jost', t: 'Pass auf Mira auf, ja? Sie würde für einen Fremden ins Feuer springen. Für einen Freund springt sie zweimal.' },
  ]), castOf('jost'), () => questEvent('scene', 'a3')),
  a4: n => runScene(S([
    { face: 'nele', to: 'brix' }, { emote: 'nele', e: '!' },
    { say: 'nele', t: 'Du bist der Neue! Ich bin Nele! Ich bin sechs! Fast sieben! Guck mal, mein [g]Band[/g]!' },
    { say: 'brix', t: '(Sie hält ein graues Stoffband hoch. Es ist so grau, dass es fast nicht da ist.)' },
    { say: 'nele', t: 'Das hat mir der nette Mann geschenkt! Er wusste, dass ich [g]Nele[/g] heiße. Ich hab’s ihm gar nicht gesagt!| Er weiß alles, glaub ich.' },
    { say: 'nele', t: 'Und nachts, da kommen die grauen Leute zum Stein. Ich hab sie gesehen. Vom Fenster. Ich darf nicht vom Fenster gucken.| Ich hab trotzdem.' },
    { say: 'nele', t: 'Einer hat gesagt: [g]„Der Meister braucht nur ein bisschen Blau. Der See merkt das gar nicht.“[/g]| Doch, merkt er! Der See ist ganz traurig!' },
    { ch: ['Darf ich das Band sehen?', 'Du warst sehr mutig.'], key: 'a4a' },
    { if: ['a4a', 0], say: 'brix', t: '(Das Band ist kalt. Kälter als Stoff sein sollte. Als würde es Wärme trinken.)' },
    { if: ['a4a', 0], say: 'nele', t: 'Mira mag es auch nicht. Sie sagt, es steht mir nicht. Grau steht keinem, sagt sie.' },
    { if: ['a4a', 1], say: 'nele', t: 'Ich weiß!| Mama sagt, mutig ist man erst, wenn man Angst hat. Ich hatte ganz viel Angst. Also war ich ganz viel mutig.' },
  ]), castOf('nele'), () => questEvent('scene', 'a4')),
  a5: n => { const see = F().a1See; runScene(S([
    { face: 'mira', to: 'brix' },
    { say: 'mira', t: 'Und? Was sagen die Leute?' },
    { say: 'brix', t: '„Der Meister braucht nur ein bisschen Blau.“ Sagt Nele. Nach Mitternacht.' },
    { emote: 'mira', e: '!' },
    { say: 'mira', t: 'Ein [g]Meister[/g]? Wer nennt sich denn Meister? Mein Meister war mein Vater, und der hat nur Netze geflickt und geflucht.' },
    { say: 'mira', t: 'Heute Nacht leg ich mich auf die Lauer. Mit dem Ruder. Die Kutten schulden mir Antworten.| Und drei Tage Fisch.' },
    { ch: ['Ich komm mit.', 'Allein ist das zu gefährlich.', 'Hast du einen Plan?'], key: 'a5a' },
    { if: ['a5a', 0], say: 'mira', t: 'Ha! Wusste ich. Du hast so ein Gesicht. So ein „Ich komm mit“-Gesicht.' },
    { if: ['a5a', 1], say: 'mira', t: 'Deshalb nehm ich dich ja mit. Hab ich das nicht gesagt? Doch, hab ich. In meinem Kopf.' },
    { if: ['a5a', 2], say: 'mira', t: 'Klar! Plan ist: Wir warten. Sie kommen. Ich hau zu. Du haust auch zu. Fertig.| Ich bin gut im Planen.' },
    { fade: 1 }, { mood: 'nacht' },
    { do: () => { setHour(0.4, true); const p = G.player; if (see) { const s = spotNear(see[0], see[1] + 3, 0, 3); if (s) { p.x = s[0] + 0.5; p.y = s[1] + 0.5; } R.cam.x = p.x * 32; R.cam.y = p.y * 32; } const mm = G.npcs.find(o => o.sid === 'mira'); if (mm && see) placeAt(mm, see[0] + 2, see[1] + 3); } },
    { wait: 0.6 }, { fade: 0 },
    { say: 'brix', t: '(Mitternacht. Das Wasser schmatzt am Steg. Irgendwo bellt ein Hund und hört plötzlich auf.)' },
    { spawn: 'akolyth', look: ['story_b', 4, 5], at: see ? [see[0] + 0.5, see[1] - 2.5] : [G.player.x, G.player.y - 4], name: 'Graue Kutte', dir: 1 },
    { walk: 'akolyth', to: see ? [see[0] + 0.5, see[1] - 1] : 'brix', near: 0.4 },
    { bark: 'akolyth', t: '…nur ein bisschen Blau. Der See merkt das gar nicht. Und ihr auch nicht …' }, { wait: 1.6 },
    { do: () => { const h = G.npcs.find(o => o.sid === 'seestein'); if (h) h.drain = 0.3; } },
    { say: 'mira', t: '[s]Ich merk das![/s]' }, { walk: 'mira', to: 'akolyth', near: 1.6 },
    { emote: 'akolyth', e: '!' }, { face: 'akolyth', to: 'brix' },
    { say: 'akolyth', t: 'Du …| Kiro hat von dir erzählt. Der [g]Farbfleck[/g].| Der Meister wird sich freuen, dass du so schnell zu uns kommst.' },
    { say: 'mira', t: 'Farbfleck? Kiro? Meister? Ich versteh gar nichts.| Aber ich versteh, dass du an meinem See rumsaugst!' },
    { do: () => { addHero('mira', true); UI.banner?.('Neues Gruppenmitglied', 'Mira · Fischerin · Flut', 'hero:mira'); sfx('levelup'); } },
    { say: 'mira', t: 'Brix! Ab jetzt sind wir zu zweit. Mein Wasser, deine Fäuste. Los!' },
    { say: 'akolyth', t: 'Brüder! Haltet sie auf. Ich bring die Farbe zum Meister.' },
    { do: () => { const a = G.npcs.find(o => o.sid === 'akolyth'); if (a) G.fx.push(new Bits(a.x, a.y - 0.6, ['#2a2236', '#7c6aa8', '#8a8496'], 18)); sfx('bolt'); } }, { remove: 'akolyth' },
  ]), castOf('mira', 'seestein'), () => { const h = G.npcs.find(o => o.sid === 'seestein'); if (h) h.drain = 0; drop('mira'); questEvent('scene', 'a5'); if (see) spawnKutten(see, 3); UI.toast?.('Kampf: Drei graue Kutten! Wechsle zu Mira, wenn Brix verletzt ist.'); }, { cap: CAP }); },
  a9: n => runScene(S([
    { face: 'volt', to: 'brix' },
    { say: 'volt', t: 'Ah! Publikum! Zwei Leute, die nicht buhen. Das ist für mich ein ausverkauftes Haus.' },
    { say: 'volt', t: 'Volt. Sänger, Dichter, Taschendieb im Ruhestand. Halber Ruhestand. Dreiviertel.' },
    { say: 'mira', t: 'Du hast Mut, so ein Lied über den Brotmann zu singen. Die ganze Stadt liebt den.' },
    { say: 'volt', t: 'Eben drum. Wenn alle jemanden lieben, muss einer die zweite Stimme singen.| Falsch, aber laut.' },
    { say: 'volt', t: 'Wisst ihr, was mich stört? Er merkt sich [g]alles[/g]. Namen, Geburtstage, wessen Hund krank ist.| Ich merk mir nicht mal meine eigenen Lieder.' },
    { say: 'volt', t: 'Und nachts fahren seine Leute Karren aus der Stadt. Abgedeckt. Richtung {richtung}, zur [g]alten Gruft[/g].| Wer fährt nachts Brot in eine Gruft?' },
    { ch: ['Graue Kutten?', 'Er kannte meinen Namen.', 'Sing noch was.'], key: 'a9a' },
    { if: ['a9a', 0], say: 'volt', t: 'Grau, Kapuzen, Gemurmel? Die Mode des Jahres. Ihr habt sie auch gesehen? Na wunderbar. Ich dachte schon, ich spinn.' },
    { if: ['a9a', 1], say: 'volt', t: 'Dich auch? Ha. Dann sind wir schon zwei mit dem Gefühl, dass uns jemand über die Schulter guckt. Drei, wenn man die Fischerin zählt.' },
    { if: ['a9a', 1], say: 'mira', t: 'Man zählt die Fischerin immer.' },
    { if: ['a9a', 2], say: 'volt', t: '♪ Eine Fischerin, ein Farbfleck und ein Narr, die gingen in die Gruft – und keiner kam zurück, nur ein Brot, das hat geruft ♪| …Ich arbeite noch dran.' },
    { say: 'volt', t: 'Heute Nacht sing ich noch mal. Vor der Taverne. Lauter. Mal sehen, wer zuhört.' },
    { emote: 'mira', e: '…' }, { say: 'mira', t: 'Ich glaub, wir bleiben über Nacht, Brix. Ich will sehen, wer da zuhört.' },
  ]), castOf('volt'), () => questEvent('scene', 'a9'), { cap: CAP }),
};
// Die Nacht in der Stadt (startet von selbst ein paar Sekunden nach dem Gespräch mit Volt)
function nachtScene(P) {
  const cy = G.npcs.find(o => o.sid === 'cydan'); runScene(S([
    ...mates('mira'),
    { say: 'mira', t: 'Ich hab ein Zimmer über der Taverne. Mit Blick auf den Markt. Und auf einen Sänger, der zu laut ist.' },
    { fade: 1 }, { mood: 'nacht' }, { do: () => setHour(23.2) }, { wait: 0.4 }, { fade: 0 },
    { bark: 'volt', t: '♪ Der nette Mann mit grauen Taschen, der lässt sich gern von allen naschen … ♪' }, { wait: 2.2 },
    { say: 'brix', t: '(Die Leute auf dem Markt lachen nicht. Sie stehen nur da. Dann gehen sie, einer nach dem anderen.)' },
    { bark: 'volt', t: '♪ … er schenkt dir Brot und nimmt dir dafür …♪' }, { wait: 1.2 },
    { shake: 0.3 }, { say: 'brix', t: '(Das Lied bricht ab. Mitten im Wort.)' },
    { fade: 1 }, { do: () => { F().a1VoltGone = 1; drop('volt'); setHour(7.5, true); } }, { mood: 'wiese' }, { wait: 0.8 }, { fade: 0 },
    { emote: 'mira', e: '!' }, { say: 'mira', t: 'Brix! [s]Brix![/s] Der Sänger ist weg! Seine Laute liegt noch auf dem Markt. Zerbrochen.' },
    { spawn: 'b1', look: NPCLOOK.baker, at: [G.player.x - 2, G.player.y - 1], name: 'Bürgerin' }, { spawn: 'b2', look: NPCLOOK.farmer, at: [G.player.x + 2, G.player.y - 1.5], name: 'Bürger', dir: -1 },
    { bark: 'b1', t: 'Endlich Ruhe. Der hat jede Nacht gesungen.' }, { wait: 1.6 },
    { bark: 'b2', t: 'Der ist bestimmt weitergezogen. Solche ziehen immer weiter.' }, { wait: 1.6 },
    { do: () => { const c = G.npcs.find(o => o.sid === 'cydan'); if (c) { const s = spotNear(Math.round(G.player.x) + 4, Math.round(G.player.y) + 2, 0, 3); if (s) { c.x = s[0] + 0.5; c.y = s[1] + 0.5; } } } },
    { walk: 'cydan', to: 'brix', near: 1.6 },
    { say: 'cydan', t: 'Brix, mein Freund. Guten Morgen. Du hast schlecht geschlafen, das sehe ich.' },
    { say: 'cydan', t: 'Wie traurig, das mit dem Sänger. Ich hoffe, er hat einen Ort gefunden, an dem man ihn versteht.| Manche Menschen passen einfach nirgends hin. Nicht wahr?' },
    { say: 'cydan', t: 'Ein Rat unter Freunden: Geh nicht zur [g]alten Gruft[/g]. Da unten ist es dunkel. Gefährlich.| Für jemanden wie dich.' },
    { emote: 'brix', e: '…' }, { say: 'mira', t: 'Für jemanden wie ihn? Was soll das heißen?' },
    { say: 'cydan', t: 'Für jemanden, der neu ist. Was denn sonst?' }, { emote: 'cydan', e: '♪' },
    { walk: 'cydan', to: [G.player.x + 7, G.player.y + 3], near: 0.6, nowait: 1 }, { wait: 0.8 },
    { spawn: 'kind', look: NPCLOOK.kid, at: [G.player.x - 1, G.player.y + 2], name: 'Kind' }, { walk: 'kind', to: 'brix', near: 1 },
    { say: 'kind', t: '(flüstert) Ich hab’s gesehen. Die grauen Männer haben den Sänger in einen Sack gesteckt. Und zur alten Gruft gebracht. Im {richtung}.' },
    { say: 'kind', t: 'Sag es nicht dem netten Herrn. Er mag es nicht, wenn man petzt. Hat er gesagt.' },
    { remove: 'kind' },
    { say: 'mira', t: 'Gut. Dann petzen wir nicht.| Wir holen ihn. Wer singt, muss weitersingen. Ich hab vorher nie gemerkt, wie still es ohne ihn ist.' },
  ]), castOf('cydan', 'volt'), () => { F().a1CydanGone = 1; drop('cydan'); questEvent('scene', 'a10'); }, { cap: CAP });
}

// Zurück am Seestein nach dem Kampf: Brix berührt den Stein, Farbe kehrt zurück. Am Morgen Pips mit dem ersten Brief.
function colorBack(P) {
  const see = F().a1See;
  runScene(S([
    ...mates('mira'),
    { say: 'mira', t: '[s]Ha![/s] Und weg sind sie! Rennen wie Krabben. Seitwärts und beleidigt.' },
    { say: 'mira', t: 'Aber der Stein … der ist immer noch grau. Die haben das Blau mitgenommen. Wie kriegt man Farbe zurück, die einer geklaut hat?' },
    { walk: 'brix', to: see ? [see[0] + 0.5, see[1] + 1.1] : 'mira', near: 0.3 }, { face: 'brix', to: see ? [see[0] + 0.5, see[1]] : 'mira' },
    { say: 'brix', t: '(Ohne nachzudenken legt Brix die Hand auf den Stein. Er ist kalt. Und dann … nicht mehr.)' },
    { flash: 1 }, { do: () => { F().a1SeeSt = 0; if (see) G.fx.push(new Bits(see[0] + 0.5, see[1] - 0.6, ['#4ab0ff', '#ffffff', '#a8dcff'], 36, { v: 3, up: 2.4, dur: 1.2 })); sfx('solve'); } },
    { wait: 0.8 }, { emote: 'mira', e: '!' },
    { say: 'mira', t: 'Wie … WIE hast du das gemacht?! Da, wo deine Hand war, ist er [g]blau[/g] geworden! Einfach so!' },
    { ch: ['Ich weiß es nicht.', 'Er wollte zurück.', '(auf die eigene Hand starren)'], key: 'a7a' },
    { if: ['a7a', 0], say: 'mira', t: 'Du weißt es nicht. Natürlich. Du weißt ja auch nicht, wo du herkommst. Du bist ein wandelndes „Weiß ich nicht“.| Ein nützliches.' },
    { if: ['a7a', 1], say: 'mira', t: 'Der Stein … wollte zurück? Du redest wie meine Oma. Die hat mit Booten geredet.| Die Boote haben nie widersprochen.' },
    { if: ['a7a', 2], say: 'mira', t: 'Ja, guck sie an. Ich würd sie auch angucken. Ganz normale Hand. Mit Farbe drin, anscheinend.' },
    { say: 'mira', t: 'Die Kutten sind Richtung [g]{stadt}[/g] geflohen. Und weißt du was? Ich komm mit dir.' },
    { say: 'mira', t: 'Nicht wegen dir. Na gut, auch wegen dir.| Weil graue Kutten hier rumschleichen, und die schulden mir [g]Antworten[/g].' },
    { emote: 'mira', e: '…' },
    { say: 'mira', t: 'Und weil … ach, nichts. Lange Geschichte. Nasse Geschichte. Ein andermal.' },
    { fade: 1 }, { do: () => setHour(7, hour() > 6.5) }, { mood: 'wiese' }, { wait: 0.5 }, { fade: 0 },
    { emote: 'brix', e: '♪' },
    { say: 'brix', t: '(Am Morgen landet ein kleiner, bunt gesprenkelter Fink auf Brix’ Schulter. Pips! An seinem Bein: eine Rolle Papier.)' },
    { say: 'brief', t: 'Lieber Brix,| Pips hat dich gefunden, also lebst du. Gut. Lio hat gefragt, ob du schon einen Drachen gesehen hast. Ich hab gesagt, du schreibst es uns.' },
    { say: 'brief', t: 'Der Herzstein ist noch halb grau. Lio singt ihm jeden Abend vor, damit er die andere Hälfte nicht auch noch vergisst. Er singt furchtbar. Ich glaube, es hilft trotzdem.' },
    { say: 'brief', t: 'Marte lässt ausrichten, du sollst deine Axt nicht verlieren. Gundel lässt ausrichten, dass Marte das sagt, weil sie dich vermisst. Marte bestreitet das.' },
    { say: 'brief', t: 'Pass auf dich auf. Iss etwas Warmes. Und wenn du jemanden triffst, der dir zu freundlich vorkommt: Iss trotzdem nichts von ihm.| Ansel' },
    { say: 'mira', t: 'Wer ist Ansel? Und warum soll man nichts von Freundlichen essen? Ich ess alles von Freundlichen.' },
  ]), castOf('seestein'), () => questEvent('scene', 'a7'), { cap: CAP });
}

// ------------------------------------------------------------------ Die Stadt
function stadtScene(P) {
  const p = G.player, [cx, cy] = P.stadt.c, well = spotNear(Math.round(cx) - 2, Math.round(cy) - 1, 0, 4) || [Math.round(cx), Math.round(cy)];
  F().a1Cydan = 1; if (!has('cydan')) spawnNpc('cydan', 'Cydan', 'trader', ['story_a', 4, 5], well);
  runScene(S([
    ...mates('mira'),
    { say: 'brix', t: '(Auf dem Platz von {stadt} drängen sich die Leute. Es riecht nach frischem Brot. Alle lächeln. Ein bisschen zu gleichzeitig.)' },
    { spawn: 'b1', look: NPCLOOK.baker, at: [well[0] - 2, well[1] + 2], name: 'Bürgerin' }, { spawn: 'b2', look: NPCLOOK.farmer, at: [well[0] + 2, well[1] + 2], name: 'Bürger', dir: -1 }, { spawn: 'b3', look: NPCLOOK.trader, at: [well[0], well[1] + 3], name: 'Händler' },
    { do: () => { const c = G.npcs.find(o => o.sid === 'cydan'); if (c) placeAt(c, well[0], well[1]); } },
    { cam: [well[0] + 0.5, well[1] + 1], t: 1.2 },
    { say: 'cydan', t: 'Liebe Leute! Euer Brunnen war krank. Bitteres Wasser, ich weiß, ich weiß. Ihr habt es mir erzählt, und ich habe [g]zugehört[/g].' },
    { say: 'cydan', t: 'Ein wenig von meiner Farbe, und …| siehe da.' },
    { do: () => G.fx.push(new Bits(well[0] + 0.5, well[1] - 0.4, ['#8a8496', '#b8b2c0', '#6a6476'], 30, { v: 2, up: 1.6, dur: 1.2 })) }, { wait: 1 },
    { bark: 'b1', t: 'Es schmeckt wieder! Es schmeckt nach gar nichts!' }, { wait: 1.4 },
    { bark: 'b2', t: 'Hoch lebe Herr Cydan!' }, { wait: 1.2 }, { bark: 'b3', t: 'Hoch!' }, { wait: 1 },
    { say: 'cydan', t: 'Nicht doch, nicht doch. Ich tue nur, was jeder tun würde. Jeder, der so viel Zeit hat wie ich.| Und Brot habe ich auch mitgebracht. Für alle.' },
    { cam: null, t: 0.8 },
    { face: 'cydan', to: 'brix' }, { emote: 'cydan', e: '!' },
    { walk: 'cydan', to: 'brix', near: 1.5 },
    { say: 'cydan', t: 'Und wen haben wir da? [g]Brix[/g]! Mein Freund! Wie schön, dass du endlich da bist.' },
    { emote: 'brix', e: '?' }, { emote: 'mira', e: '?' },
    { ch: ['Kennen wir uns?', 'Woher weißt du meinen Namen?', '(nicken)'], key: 'a8a' },
    { if: ['a8a', 0], say: 'cydan', t: 'Noch nicht. Aber ich kenne jeden, der Gutes tut. Und du tust Gutes, das sieht man.| An der Hand.' },
    { if: ['a8a', 1], say: 'cydan', t: 'Oh, man hört Dinge. Gute Dinge! Ein Junge, der Steine wieder blau macht? So etwas spricht sich herum.' },
    { if: ['a8a', 2], say: 'cydan', t: 'Ein Mann weniger Worte. Das mag ich. Die meisten reden zu viel. Ich zum Beispiel.' },
    { say: 'cydan', t: 'Ich heiße [g]Cydan[/g]. Händler. Ein bisschen Brunnenbauer. Ein bisschen Freund für alle, die einen brauchen.' },
    { say: 'cydan', t: 'Hier, nimm ein Brot. Frisch. Du siehst hungrig aus. Du siehst immer hungrig aus, glaube ich.' },
    { do: () => give('bread', 1) },
    { say: 'mira', t: '(leise) Der war im Uferweiler. Hat unsere Netze geflickt. Der weiß, wie Nele heißt.| Woher weiß der, wie [g]du[/g] heißt?' },
    { bark: 'volt', t: '♪ Oh, der nette Mann, der nette Mann, mit grauen Taschen kommt er an … ♪' }, { wait: 1.4 },
    { face: 'cydan', to: 'volt' },
    { bark: 'volt', t: '♪ … er flickt dein Dach und kennt dein Kind, und fragt nicht mal, wo die Farben sind! ♪' }, { wait: 1.8 },
    { bark: 'b1', t: 'Buuuh!' }, { wait: 0.6 }, { bark: 'b2', t: 'Halt den Mund, Krawallmacher!' }, { wait: 1.2 }, { bark: 'b3', t: 'Buh! Undankbarer!' }, { wait: 1 },
    { say: 'cydan', t: 'Ach, lasst ihn doch. Wer singt, hat Hunger. Junge, komm her, nimm ein Brot.' },
    { bark: 'volt', t: 'Ich ess nur Brot, das nicht lächelt.' }, { wait: 1.4 },
    { say: 'cydan', t: '(lacht) Ein Witzbold! Die brauchen wir. Ohne sie wüssten wir nicht, wie dankbar wir sein dürfen.' },
    { face: 'cydan', to: 'brix' },
    { say: 'cydan', t: 'Bleib eine Weile, Brix. Die Stadt wird dir gefallen. Ich zeige dir alles. Fast alles.' },
    { walk: 'cydan', to: [well[0], well[1]], near: 0.6, nowait: 1 },
    { say: 'mira', t: 'Ich mag den nicht. Ich weiß nicht, warum. Er war nett zu uns. Er war zu allen nett.| Vielleicht ist das der Grund.' },
    { say: 'mira', t: 'Lass uns mit dem Sänger reden. Der mag ihn auch nicht. Wer nicht mag, wen alle mögen, weiß meistens was.' },
  ]), castOf('cydan', 'volt'), () => questEvent('scene', 'a8'), { cap: CAP });
}

// ------------------------------------------------------------------ Die Gruft: Abstieg, Duell 2 und Volt
function gruftScene() {
  runScene(S([
    ...mates('mira'),
    { say: 'brix', t: '(Kalte Luft. Staub. Und darunter ein Geruch, den Brix kennt: [g]frische Farbe[/g]. Nur ohne Farbe.)' },
    { say: 'mira', t: 'Hier unten waren Karren. Siehst du die Spuren? Und da: graue Flecken an der Wand. Wie Fingerabdrücke.' },
    { emote: 'mira', e: '…' },
    { say: 'mira', t: 'Wenn die Volt irgendwo festhalten, dann ganz unten. Bei dem, was hier unten wacht. So machen die das. Wie bei uns am See.' },
    { say: 'brix', t: '(Irgendwo tief unter den Füßen: ein Summen. Zu leise für ein Lied. Zu traurig für keins.)' },
  ]), {}, () => questEvent('scene', 'a11'), { cap: CAP });
}
function duel2Scene(c) {
  F().a1Duel2 = 1; const at = [c.x + 1.5, c.y - 1];
  runScene(S([
    ...mates('mira'),
    { say: 'brix', t: '(Hinter dem gefallenen Wächter: ein Mann in Ketten aus grauem Licht. Volt.)' },
    { say: 'volt', t: 'Oh, Besuch! Schön. Ich würd ja aufstehen, aber ich bin gerade sehr angekettet.' },
    { spawn: 'kiro', look: ['story_b', 10, 11], at, name: 'Kiro', dir: -1 }, { do: () => { G.fx.push(new Bits(at[0], at[1] - 0.6, ['#2a2236', '#7c6aa8', '#b6f'], 20)); sfx('bolt'); } },
    { emote: 'kiro', e: '!' },
    { stage: 1 },
    { say: 'kiro', big: 1, other: 'brix', t: '[s]DU![/s] Schon wieder du! Weißt du, wie lange ich auf dem Stein im Lichtungshain sitzen musste, bis der Meister mich wieder angeguckt hat?' },
    { say: 'kiro', big: 1, other: 'brix', t: 'Diesmal hab ich geübt. Jeden Tag. Jede Nacht.| Diesmal lauf ich nicht weg.' },
    { say: 'mira', big: 1, other: 'kiro', t: 'Das ist der Junge? Der ist ja ein [g]Kind[/g]! Wer schickt denn Kinder in Grüfte?' },
    { say: 'kiro', big: 1, other: 'mira', t: 'Ich bin kein Kind! Ich bin [g]Kiro[/g]! Der Meister sagt, ich bin sein Bester!' },
    { say: 'volt', big: 1, other: 'kiro', t: 'Sagt er das allen? Ich frag nur. Fürs Lied.' },
    { stage: 0 },
  ]), { volt: c }, () => { startDuel(at[0], at[1], 'kiro2', 3); UI.toast?.('Duell: Kiro! Er ist stärker geworden.'); });
}
function kiro2Flees(m) {
  const at = [m.x, m.y]; endDuel(m); const c = G.npcs.find(n => n.role === 'captive' && n.hero === 'volt');
  runScene(S([
    ...mates('mira'),
    { spawn: 'kiro', look: ['story_b', 10, 11], at, name: 'Kiro', dir: G.player.x > at[0] ? 1 : -1 }, { pose: 'kiro', i: 0 }, { mood: 'wiese' },
    { emote: 'kiro', e: 'drop' },
    { say: 'kiro', t: 'Nein … nein, nein, nein! Ich hab [s]geübt[/s]!' },
    { say: 'brix', t: '(Kiro stolpert. Etwas löst sich von seinem Handgelenk und fällt fast zu Boden: ein geflochtener Knoten aus blauem Garn. Er fängt ihn auf, ohne hinzusehen.)' },
    { emote: 'mira', e: '!' },
    { say: 'mira', t: 'Warte! Der Knoten! [s]Wo hast du den Knoten her?![/s]' },
    { say: 'kiro', t: 'Was geht dich mein Knoten an, Fischweib? Den hab ich schon immer!' },
    { stage: 1 },
    { say: 'kiro', big: 1, other: 'brix', t: 'Der Meister wird das nicht erfahren. Hörst du? [g]Niemals[/g]. Ich komm wieder, und dann …' },
    { stage: 0 },
    { flash: 1 }, { do: () => { const k = G.npcs.find(o => o.sid === 'kiro'); if (k) G.fx.push(new Bits(k.x, k.y - 0.6, ['#2a2236', '#7c6aa8', '#b6f'], 22)); sfx('bolt'); } }, { remove: 'kiro' },
    { wait: 0.6 },
    { say: 'mira', t: '…' },
    { say: 'mira', t: 'Das war ein Fischerknoten. Blaues Garn, drei Schläge, ein Halbstich. So knüpft man das nur bei uns am Wasser.| So hat Taro …' },
    { emote: 'mira', e: '…' },
    { say: 'mira', t: 'Vergiss es. Ist bestimmt nichts. Viele Leute haben Knoten.| Los, hol den Sänger da raus, bevor er anfängt zu singen.' },
  ]), c ? { volt: c } : {}, () => { F().a1Duel2Done = 1; F().a1Knot = 1; });
}
function voltFree(n) {
  runScene(S([
    ...mates('mira'),
    { face: 'volt', to: 'brix' },
    { say: 'brix', t: '(Die grauen Ketten zerfallen, als Brix sie anfasst. Wie Asche.)' },
    { do: () => G.fx.push(new Bits(n.x, n.y - 0.5, ['#ffd94a', '#fff6b8', '#9a5ae0'], 16)) },
    { say: 'volt', t: 'Frei! Ha! Ich wusste, ihr kommt. Ich hab’s gehofft. Ich hab’s mir eingeredet. Das zählt auch.' },
    { say: 'volt', t: 'Wisst ihr, was die mit mir vorhatten? Die wollten meinen [g]Blitz[/g]. Den hab ich, seit ich klein bin. Kribbelt in den Fingern, wenn ich spiele.| Die wollten ihn abzapfen wie Bier.' },
    { say: 'volt', t: 'Und ich hab sie reden hören. Über einen [g]Hain[/g] im Wald, wo das Dorf schon leer ist. „Nur das Mädchen mit der Schleuder stört noch.“ Und: „Der Waldhüter erledigt den Rest.“' },
    { say: 'mira', t: 'Ein leeres Dorf? Ein Mädchen allein? Da müssen wir hin.' },
    { ch: ['Kommst du mit, Volt?', 'Ruh dich erst aus.'], key: 'a12a' },
    { if: ['a12a', 0], say: 'volt', t: 'Ob ich mitkomme? Ihr habt mich aus einer Gruft geholt. Das gibt mindestens drei Strophen. Die muss ich vor Ort recherchieren.' },
    { if: ['a12a', 1], say: 'volt', t: 'Ausruhen? In einer Gruft? Ich hab genug geruht. Ich war [g]angekettet[/g]. Das ist das Gegenteil von Urlaub.| Ich komm mit.' },
    { do: () => { const i = G.npcs.indexOf(n); if (i >= 0) G.npcs.splice(i, 1); delete G.flags.captiveAt; addHero('volt', true); UI.banner?.('Neues Gruppenmitglied', 'Volt · Straßenmusiker · Blitz', 'hero:volt'); sfx('levelup'); } },
    { say: 'volt', t: 'Aber gegen einen Baumriesen mit Holzstöcken? Ich schreib ein Lied darüber. Ein kurzes.| Wir brauchen [g]Kupfer[/g]. Ein Ofen, ein paar Barren, eine anständige Klinge. Dann reden wir mit dem Waldhüter.' },
  ]), { volt: n }, () => questEvent('free', 'volt'), { cap: CAP });
}

// ------------------------------------------------------------------ Hainherz
function brief2(P) {
  F().a1Brief2 = 1; const dir = P.hain ? dirWord(P.hain.hx - G.player.x, P.hain.hy - G.player.y) : 'Wald';
  runScene(S([
    ...mates('mira', 'volt'),
    { emote: 'brix', e: '♪' },
    { say: 'brix', t: '(Pips! Er landet auf Volts Kopf, pickt einmal hinein und fliegt zu Brix.)' },
    { say: 'volt', t: 'Au! Ist das ein Brief oder ein Angriff?' },
    { say: 'brief', t: 'Lieber Brix,| ein Händler war hier, ein netter Mann. Er hat das Dach der Schule geflickt und nach dir gefragt.| Ich habe ihm nicht gesagt, wohin du gegangen bist. Ich weiß nicht, warum nicht. Er war sehr nett.' },
    { say: 'brief', t: 'Ein Holzfäller erzählt von einem Dorf im Wald, im ' + dir + ', in dem alle fort sind. Nur ein Mädchen ist geblieben. Sie soll auf jeden schießen, der kommt.| Er sagt, sie trifft.' },
    { say: 'brief', t: 'Lio lässt ausrichten: Wenn du einen Drachen siehst, sollst du ihn grüßen.| Ansel' },
    { say: 'mira', t: 'Ein netter Mann, der Dächer flickt und nach dir fragt. Hm.| Es gibt viele nette Männer.' },
    { say: 'volt', t: 'Es gibt genau einen. Und der hat graue Taschen.' },
  ]), {}, null, { cap: CAP });
}
function hainScene(P) {
  F().a1FernMet = 1; const p = G.player, at = spotNear(Math.round(p.x) + 3, Math.round(p.y) - 3, 0, 4) || [p.x + 3, p.y - 3];
  runScene(S([
    ...mates('mira', 'volt'),
    P.fern ? { say: 'brix', t: '(Das Dorf {fdorf}. Die Türen stehen offen. Auf den Tischen stehen Teller, das Essen darauf ist grau und hart. Als wären alle mitten im Abendbrot aufgestanden und gegangen.)' } : { say: 'brix', t: '(Der Wald wird still. Kein Vogel, kein Wind. Zwischen den Bäumen: zerbrochene Äste, groß wie Häuser.)' },
    P.fern ? { say: 'brix', t: '(An einer Tür ein Zettel: „Wir sind mit Herrn Cydan gegangen. Er hat uns ein besseres Leben versprochen. Komm nach, Fern.“)' } : { wait: 0.2 },
    { say: 'volt', t: 'Gemütlich hier. Wie auf einer Beerdigung, bei der die Leiche den Kuchen mitgenommen hat.' },
    { sfx: 'hit' }, { shake: 0.2 }, { emote: 'volt', e: '!' },
    { bark: 'volt', t: 'AU! Wer schmeißt hier mit Steinen?!' }, { wait: 1 },
    { spawn: 'fern', look: ['hero_fern', 0, 1], at: [at[0] + 0.5, at[1] + 0.5], name: 'Fern', dir: -1, keep: 1 },
    { say: 'fern', t: 'Keinen Schritt weiter. Der nächste trifft nicht die Schulter.' },
    { say: 'mira', t: 'Ruhig! Wir sind nicht grau! Guck, ganz bunt! Ich bin sogar sehr bunt!' },
    { emote: 'fern', e: '…' }, { walk: 'fern', to: 'brix', near: 2 },
    { say: 'fern', t: P.fern ? 'Hm. Nicht grau. Gut.| Ich bin [g]Fern[/g]. Das hier war mein Dorf.' : 'Hm. Nicht grau. Gut.| Ich bin [g]Fern[/g]. Mein Dorf liegt hinter den Bäumen. Lag. Jetzt stehen da nur noch Teller.' },
    { say: 'fern', t: 'Vor einem Monat kam ein Händler. Er hat Brot verteilt. Er hat sich jeden Namen gemerkt. Er hat versprochen, dass es woanders besser ist.| Eine Woche später waren alle weg.' },
    { say: 'fern', t: 'Ich hab ihnen gesagt, dass er lügt. Laut. Vor allen.| Sie haben [g]gelacht[/g]. Meine Mutter auch.' },
    { ch: ['Ich glaube dir.', 'Cydan?', '(schweigen)'], key: 'a16a' },
    { if: ['a16a', 0], emote: 'fern', e: '!' },
    { if: ['a16a', 0], say: 'fern', t: '…Du glaubst mir. Einfach so.| Das hat seit einem Monat keiner gesagt.' },
    { if: ['a16a', 1], say: 'fern', t: 'Du kennst den Namen. Natürlich. Jeder kennt ihn. Jeder mag ihn.| Du auch?' },
    { if: ['a16a', 1], say: 'mira', t: 'Ich nicht. Seit gestern nicht mehr.' },
    { if: ['a16a', 2], say: 'fern', t: 'Du redest nicht viel. Gut. Die anderen haben zu viel geredet.' },
    { say: 'fern', t: 'Seitdem dreht der [g]Waldhüter[/g] durch. Der Baumriese an der Wurzel. Früher hat er den Hain beschützt. Jetzt schlägt er alles nieder, was kommt.' },
    { say: 'fern', t: 'In seiner Rinde sitzt etwas Schwarzes. Wie Teer. Ich halte ihn seit Wochen auf. Allein. Mit Steinen.| Ich werde langsam müde.' },
    { say: 'volt', t: 'Wir haben Kupfer. Und einen Farbfleck. Und mich. Das ist fast eine Armee.' },
    { say: 'fern', t: 'Das Herz liegt an der Wurzel. Davor ein Kreis aus Runen. Der Hüter lässt niemanden durch, der den Kreis nicht kennt.| Kommt. Und schlagt nicht den Hüter. Schlagt das [g]Schwarz[/g].' },
  ]), {}, () => { const fe = G.npcs.find(o => o.sid === 'fern'); if (fe) { fe.keep = 0; const i = G.npcs.indexOf(fe); if (i >= 0) G.npcs.splice(i, 1); } questEvent('scene', 'a16'); }, { cap: CAP });
}
function runenScene(P) {
  runScene(S([
    ...mates('mira', 'volt'),
    { say: 'fern', t: 'Der Kreis leuchtet. Du hast die Reihenfolge gefunden.| Woher wusstest du das? Die Runen sind älter als mein Dorf.' },
    { ch: ['Der Monolith hat es verraten.', 'Ich hab sie… erkannt.'], key: 'a17a' },
    { if: ['a17a', 0], say: 'fern', t: 'Der Monolith redet nur mit Leuten, die zuhören. Die meisten hören nicht zu.' },
    { if: ['a17a', 1], say: 'fern', t: '…Erkannt. Wie man ein Gesicht erkennt.| Du bist seltsam, Farbfleck.' },
    { shake: 0.4 }, { say: 'fern', t: 'Das war der Hüter. Er weiß jetzt, dass wir kommen. Wenn ihr in den Innenhof geht, wacht er auf.' },
  ]), castOf('fern'), () => questEvent('scene', 'a17'), { cap: CAP });
}
function hueterScene(P) {
  runScene(S([
    ...mates('mira', 'volt'),
    { say: 'brix', t: '(Der Waldhüter sinkt auf die Knie. Die schwarzen Knoten in seiner Rinde platzen auf und zerfallen zu grauem Staub. Darunter: frisches, grünes Holz.)' },
    { say: 'brix', t: '(Er hebt den Kopf. Er sieht Brix an. Dann verneigt er sich. Tief. Länger als nötig.)' },
    { say: 'fern', t: 'Er … verneigt sich. Vor dir.| Vor mir hat er sich nie verneigt. Und ich hab ihn jeden Tag gegossen.' },
    { say: 'volt', t: 'Vielleicht mag er Musik. Ich hab die ganze Zeit gesummt. Innerlich.' },
    { say: 'fern', t: 'Das Herz. Bring es zurück.' },
  ]), {}, () => questEvent('scene', 'a18'), { cap: CAP });
}
// Das Hainherz: erst die spielbare Rückblende „Das erste Grün“ (js/rueckblende.js, Paket 1), dann Fern
function herzScene(P) {
  runScene(S([
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.6 }, { paint: 1 },
    { say: 'erinnerung', t: '[w]Weißes Papier.[/w]| Eine Hand, die einen Strich zieht. Senkrecht. Dann zwei Bögen.' },
    { paint: null },
  ]), {}, () => { if (!startMemory('gruen', () => herzRest(P))) herzRest(P); }, { cap: CAP });
}
function herzRest(P) {
  runScene(S([
    { fade: 1 }, { wait: 0.4 }, { fade: 0 }, { mood: 'wiese' },
    ...mates('mira', 'volt'),
    { emote: 'brix', e: '…' },
    { say: 'mira', t: 'Brix? Du hast wieder so geguckt. Wie am See. Als wärst du ganz woanders.' },
    { ch: ['Ich hab einen Baum gemalt.', 'Alles gut.', '(schweigen)'], key: 'a19a' },
    { if: ['a19a', 0], say: 'volt', t: 'Gemalt? Im Kopf? Ich hab mal im Kopf ein ganzes Konzert gespielt. Großartig. Keiner hat applaudiert.' },
    { if: ['a19a', 1], say: 'mira', t: '„Alles gut“ sagt man nur, wenn nichts gut ist. Weiß ich. Sag ich auch dauernd.' },
    { if: ['a19a', 2], say: 'fern', t: 'Lasst ihn. Manche Dinge muss man erst allein anschauen.' },
    { do: () => { const p = G.player, s = spotNear(Math.round(p.x) + 2, Math.round(p.y), 0, 3); if (s && !has('fern')) spawnNpc('fern', 'Fern', 'hunter', ['hero_fern', 0, 1], s); } },
    { walk: 'fern', to: 'brix', near: 1.5 },
    { say: 'fern', t: 'Mein Dorf ist mit ihm gegangen. Irgendwohin, wo es „besser“ ist.| Wenn ich mit euch gehe, finde ich sie vielleicht.' },
    { say: 'fern', t: 'Und du bist der Erste, der nicht gelacht hat, als ich Cydan einen [g]Lügner[/g] nannte.| Das reicht mir als Grund.' },
    { do: () => { addHero('fern', true); UI.banner?.('Neues Gruppenmitglied', 'Fern · Waldläuferin · Moos', 'hero:fern'); sfx('levelup'); drop('fern'); } },
    { say: 'volt', t: 'Eine Fischerin, ein Sänger, eine Schützin und ein Farbfleck. Das klingt wie der Anfang eines Witzes.' },
    { say: 'mira', t: 'Oder wie der Anfang von was Großem.' },
    { say: 'fern', t: 'Oder wie vier Leute, die bald Hunger haben. Ich kenne eine Stelle mit Beeren.' },
  ]), castOf('fern'), () => questEvent('scene', 'a19'), { cap: CAP });
}
function brief3(P) {
  runScene(S([
    ...mates('mira', 'volt', 'fern'),
    { emote: 'brix', e: '♪' },
    { say: 'brix', t: '(Pips landet auf Ferns Schleuder. Sie zielt fast. Dann lässt sie ihn sitzen.)' },
    { say: 'brief', t: 'Lieber Brix,| ein Händler auf der Durchreise sagt, im Hain sei ein Herz wieder grün geworden. Ich hab gelacht und gesagt: Das war bestimmt er. Dann hab ich geweint. Alte Männer dürfen das.' },
    { say: 'brief', t: 'In den Wirtshäusern reden sie von anderen Herzen. Eines im [g]Blütenland[/g], wo eine riesige Orgel steht, die nicht mehr spielt. Eines im [g]Moor[/g], wo Lichter Menschen fortlocken. Eines an einer [g]Sonnenwarte[/g] in der Wüste, wo einer wartet, keiner weiß worauf.' },
    { say: 'brief', t: 'Man sagt, wo der Kult zuerst ankommt, bleibt es grau. Du kannst nicht überall gleichzeitig sein. Wähle gut. Und verzeih dir, wenn du nicht alle schaffst.' },
    { say: 'brief', t: 'Lio hat den Herzstein gestern zum Lachen gebracht. Ich schwöre es. Er hat geflackert.| Ansel' },
    { emote: 'volt', e: '…' },
    { say: 'volt', t: 'Eine Orgel. Im Blütenland.| …Kein Wort. Ich hab nichts gesagt. Weiter.' },
    { say: 'mira', t: 'Lichter, die Menschen fortlocken? Ich will dahin. Ich weiß nicht, warum. Doch, ich weiß es.' },
    { say: 'fern', t: 'Egal wohin. Er ist überall schon gewesen. Wir müssen nur schneller sein.' },
  ]), {}, () => questEvent('scene', 'a20'), { cap: CAP });
}
