// Akt II „Die Wege des Bildes“ (12.12.2026, docs/GESCHICHTE.md Abschnitt 4–7): etwa 6 Stunden, drei Kapitel.
//   Kapitel 1: Blüten, Moor, Sonne – man spielt zwei, das dritte erreicht der Kult zuerst und wandert „zu spät“ in Kapitel 2.
//   Kapitel 2: der Rest + Frost + Gezeiten – wieder zwei. Kapitel 3: der Rest + Geist, beide.
//   Beim zweiten Herz jedes Kapitels stellt sich Kiro (Duell 3, 4, 5). Zwischenstücke Z1 „Der nette Nachbar“, Z2 „Krieg“, Z3 „Die Wahrheit als Waffe“.
// Die Quests heißen w{Kapitel}{Schritt}: a Wahl, b–e erstes Herz (Ankunft, Rätsel, Wächter, Heilen), f Wahl, g–k zweites Herz (mit i = Kiro), l–m Zwischenstück.
// Welches Herz in welchem Platz liegt, steht in G.flags.a2Ord; „zu spät“ in G.flags.a2Late; gefundene Herzen in G.flags.a2H.
import { G, UI, questEvent, dirWord } from './game.js';
import { R } from './render.js';
import { TS } from './art.js';
import { MOBS, Npc, NPCLOOK, Bits } from './entities.js';
import { QUESTS } from './story.js';
import { cityAt } from './cities.js';
import { structAt, regionLv } from './world.js';
import { SG } from './structures.js';
import { HEARTS, isHeartCell } from './hearts.js';
import { sceneOn, SPK } from './scene.js';
import { sfx, setMood } from './audio.js';
import { dist } from './util.js';
import { spotNear, castOf, placeAt, runScene, fleeHit, startDuel, endDuel } from './prolog.js';
import { startMemory } from './rueckblende.js';
import { caseStart } from './wohltaten.js';
import { mates, cityList } from './akt1.js';

SPK.prophet = { n: 'Cydan', c: '#c9a06a', look: ['story_b', 0] };
SPK.rosa = { n: 'Festmutter Rosa', c: '#f0a050', look: NPCLOOK.baker.slice(0, 2) };
SPK.lene = { n: 'Lene', c: '#f07ab0', look: ['story_c', 14] };
SPK.oskar = { n: 'Oskar', c: '#9ab08a', look: ['story_c', 0] };
SPK.wenna = { n: 'Wenna', c: '#a8a4b0', look: ['story_c', 2] };
SPK.sahar = { n: 'Sahar', c: '#e0b060', look: NPCLOOK.nomad.slice(0, 2) };
SPK.waechter = { n: 'Der Wächter', c: '#ff9a2a', look: null };
SPK.ilse = { n: 'Ilse', c: '#8ae0ff', look: ['story_c', 6] };
SPK.henne = { n: 'Henne', c: '#d0a070', look: ['story_c', 4] };
SPK.logbuch = { n: 'Hennes Logbuch', c: '#d8c8a0', look: null };
SPK.tagebuch = { n: 'Oskars Tagebuch', c: '#d8c8a0', look: null };
SPK.echo = { n: 'Echo', c: '#d8b0ff', look: ['story_c', 12] };
SPK.vater = { n: 'Echo des Orgelbauers', c: '#ffe08a', look: ['story_c', 8] };
SPK.kultkind = { n: 'Kultkind', c: '#a8a4b0', look: ['story_b', 12] };
SPK.prediger = { n: 'Prediger', c: '#8a8496', look: ['story_a', 8] };
SPK.wache = { n: 'Torwache', c: '#7a9ad9', look: NPCLOOK.guard.slice(0, 2) };
SPK.menge = { n: 'Die Menge', c: '#c9b48a', look: null };
SPK.haendler = { n: 'Händlerin', c: '#c9b48a', look: NPCLOOK.trader.slice(0, 2) };

const F = () => G.flags;
const CAP = { 1: 'AKT II · DIE WEGE DES BILDES', 2: 'AKT II · KÄLTE UND GEZEITEN', 3: 'AKT II · DIE STIMMEN' };
const POOL = { 1: ['meadow', 'swamp', 'desert'], 2: ['snow', 'beach'], 3: ['mystic'] };
const STEP = { b: [0, 'arrive'], c: [0, 'puzzle'], d: [0, 'guard'], e: [0, 'heal'], f: [1, 'choose'], g: [1, 'arrive'], h: [1, 'puzzle'], i: [1, 'kiro'], j: [1, 'guard'], k: [1, 'heal'] };
const ALL = ['mira', 'volt', 'fern'];
const inParty = id => G.party.some(p => p.id === id);
const hour = () => (G.time % 1) * 24;
const setHour = (h, nextDay) => { G.time = Math.floor(G.time) + (nextDay ? 1 : 0) + h / 24; if (nextDay) G.day++; };
const has = sid => G.npcs.some(n => n.sid === sid);
const npc = sid => G.npcs.find(n => n.sid === sid);
const drop = sid => { const i = G.npcs.findIndex(n => n.sid === sid); if (i >= 0) G.npcs.splice(i, 1); };
const ctr = c => c.wp ? [c.wp[0] + 0.5, c.wp[1] + 0.5] : [c.x0 + c.w / 2, c.y0 + c.h / 2];
const run = (c, steps, actors, then) => runScene(steps, actors || {}, then, { cap: CAP[c] });
// Z2: Brix wacht aus der Rückblende „Der Krieg“ auf
function krieg2() {
  run(2, [
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.3 }, { fade: 0 },
    ...mates(...ALL),
    { shake: 0.6 },
    { say: 'brix', t: '(Brix wacht schreiend auf. Mira ist sofort da, das Ruder in der Hand.)' },
    { say: 'mira', t: 'Brix! Brix, ich bin’s. Was hast du gesehen?' },
    { ch: ['Nichts.', 'Feuer.', '(schweigen)'], key: 'w_krieg' },
    { if: ['w_krieg', 0], say: 'mira', t: 'Nichts. Klar. Man schreit oft wegen nichts. Ich schrei auch dauernd wegen nichts.| …Gute Nacht, Brix.' },
    { if: ['w_krieg', 1], say: 'mira', t: 'Feuer. Nur Feuer?| …Na gut. Nur Feuer. Gute Nacht, Brix.' },
    { if: ['w_krieg', 2], say: 'mira', t: 'Okay. Okay. Ich bleib einfach hier sitzen. Muss ja keiner reden.' },
    { say: 'brix', t: '(Es war nicht nichts. Es war nicht nur Feuer. Und Schweigen ist auch eine Antwort.| Brix weiß, dass er gelogen hat. Mira weiß es auch.)' },
    { say: 'fern', t: '(aus der Dunkelheit, leise) Irgendwann musst du es jemandem sagen. Was auch immer es ist.' },
  ], {}, () => { setHour(7, true); done()(); });
}

// ------------------------------------------------------------------ Was jede Episode heißt
const EPN = {
  meadow: { t: 'Fest ohne Musik', go: 'Zur Blütenorgel', why: 'Das Blütenfest steht bevor, aber die Orgel schweigt. Hier hat Volts Vater gelebt.',
    puz: ['Die verstimmten Glocken', 'Volt summt die Melodie. Schlag die Glocken im Vorhof der Orgel in der richtigen Reihenfolge (das Schild hilft).'], boss: ['Der Riesenvogel', 'Betritt den Innenhof der Orgel. Der Riesenvogel kreist darüber.'] },
  swamp: { t: 'Irrlichter', go: 'Ins Moor', why: 'Lichter über dem Wasser locken Menschen fort, und keiner kommt zurück.',
    puz: ['Die Hebel des Tempels', 'Stell die Hebel im Vorhof des Versunkenen Tempels richtig. Glaub den Lichtern nicht – das Schild zeigt die Pfahlzeichen.'], boss: ['Die Hydra', 'Betritt den Innenhof. Die Hydra frisst die Irrlichter.'] },
  desert: { t: 'Der Wartende', go: 'Zur Sonnenwarte', why: 'Ein Wächter aus Sandstein wartet dort seit Jahrtausenden. Auf wen, weiß keiner.',
    puz: ['Der Schatten der Stunde', 'Stell die Sonnenuhr im Vorhof auf die richtige Stunde. Die Wand der Warte erzählt sie.'], boss: ['Der Wartende', 'Betritt den Innenhof. Der Wächter lässt niemanden hinein.'] },
  snow: { t: 'Das gefrorene Fest', go: 'Zur Gipfelglocke', why: 'Ein ganzes Tal des Frostvolks ist mitten im Fest eingefroren.',
    puz: ['Die Platten unter dem Eis', 'Schieb die Eisblöcke im Vorhof auf die Druckplatten. Jede taut jemanden auf.'], boss: ['Ilse', 'Betritt den Innenhof. Ilse lässt niemanden gehen.'] },
  beach: { t: 'Das Licht in der Sturmnacht', go: 'Zur Leuchtturm-Ruine', why: 'Der Leuchtturm, dessen Licht in Taros Sturmnacht ausging.',
    puz: ['Das Leuchtfeuer', 'Schlag die Glocken im Vorhof in der richtigen Reihenfolge, dann brennt das Feuer wieder (das Schild hilft).'], boss: ['Der Krake', 'Betritt den Innenhof. Der Krake hält die Bucht.'] },
  mystic: { t: 'Die Stimmen unter der Rinde', go: 'Zum Geisterbaum', why: 'Die Echos aller Verstorbenen verblassen. Sie wollen, dass jemand zuhört.',
    puz: ['Die Echos ordnen', 'Berühre die Runensteine im Vorhof in der Reihenfolge, die der Monolith verrät.'], boss: ['Der Schattenmonarch', 'Betritt den Innenhof. Ein Ritter aus Schatten trinkt das Licht der Echos.'] },
};

// Ortsnamen mit Artikel: [Nominativ, Akkusativ]
const PL = { meadow: ['die Blütenorgel', 'die Blütenorgel'], swamp: ['der Versunkene Tempel', 'den Versunkenen Tempel'], desert: ['die Sonnenwarte', 'die Sonnenwarte'],
  snow: ['die Gipfelglocke', 'die Gipfelglocke'], beach: ['die Leuchtturm-Ruine', 'die Leuchtturm-Ruine'], mystic: ['der Geisterbaum', 'den Geisterbaum'] };
const cap1 = s => s[0].toUpperCase() + s.slice(1);

// ------------------------------------------------------------------ Herzen suchen, Plätze, „zu spät“
function findHeart(g) {
  const p = G.player, gx0 = Math.floor(p.x / SG), gy0 = Math.floor(p.y / SG); let best = 0, bd = 1e9;
  for (let gy = gy0 - 48; gy <= gy0 + 48; gy++) for (let gx = gx0 - 48; gx <= gx0 + 48; gx++) {
    if (!isHeartCell(gx, gy)) continue; const st = structAt(0, gx, gy); if (!st || st.heart !== g) continue;
    const d = dist(st.hx, st.hy, p.x, p.y) + Math.max(0, regionLv(st.hx, st.hy) - 12) * 40; if (d < bd) { bd = d; best = { id: st.id, hx: st.hx, hy: st.hy }; } }
  return best;
}
function heart(g) { const A = F().a2H || (F().a2H = {}); if (A[g] === undefined) A[g] = findHeart(g); return A[g]; }
const ord = () => F().a2Ord || (F().a2Ord = []);
const late = g => !!(F().a2Late || {})[g];
const slotG = (c, s) => ord()[(c - 1) * 2 + s] || null;
function poolFor(c) { return [...(c > 1 ? leftover(c - 1) : []), ...POOL[c]].filter(g => heart(g)); }
function leftover(c) { const o = ord(), ch = [o[(c - 1) * 2], o[(c - 1) * 2 + 1]]; return poolFor(c).filter(g => !ch.includes(g)); }
const fore = H => [H.hx + 0.5, H.hy + 10.5];
// für Akt III (akt3.js): Herzen, Reihenfolge, „zu spät“, Figuren an den Herzen, Ortsnamen
export const A2 = { heart: g => heart(g), ord: () => ord(), late: g => late(g), PL };
const where = H => { const p = G.player, d = Math.round(dist(H.hx, H.hy, p.x, p.y)); return dirWord(H.hx - p.x, H.hy - p.y) + ', ' + d + ' Felder'; };
const guardian = H => G.mobs.find(m => m.home === 'heart:' + H.id);

// ------------------------------------------------------------------ Questtexte füllen (Vorlagen in story.js)
function qtext() {
  for (const q of QUESTS) { const m = /^w([123])([b-k])$/.exec(q.id); if (!m) continue; const c = +m[1], [s, kind] = STEP[m[2]], g = slotG(c, s), E = g && EPN[g], H = g && heart(g);
    if (!E) { q.t = kind === 'choose' ? 'Der nächste Weg' : 'Ein Herz'; q.d = 'Wählt, wohin es als Nächstes geht.'; continue; }
    if (kind === 'arrive') { q.t = E.go + ': ' + E.t; q.d = E.why + (late(g) ? ' Der Kult war zuerst dort.' : '') + (H ? ' (' + where(H) + ')' : ''); }
    else if (kind === 'puzzle') { q.t = E.puz[0]; q.d = E.puz[1]; }
    else if (kind === 'guard') { q.t = E.boss[0]; q.d = E.boss[1]; }
    else if (kind === 'heal') { q.t = 'Das ' + HEARTS[g].n; q.d = 'Berühre das Herz im Innenhof und heile es.'; }
    else if (kind === 'kiro') { q.t = 'Kiro'; q.d = 'Kiro stellt sich euch vor dem Herz in den Weg.'; }
    else if (kind === 'choose') { q.t = 'Der nächste Weg'; q.d = 'Wählt das zweite Herz dieses Kapitels.'; } }
}

// ------------------------------------------------------------------ Kiro, Duelle 3–5
const kiroHit = c => function (m, dmg, o, G) { return fleeHit(mm => kiroOut(c, mm))(m, dmg, o, G); };
MOBS.kiro3 = { n: 'Kiro', sheet: 'story_b', idle: 10, walk: 11, anim: 'kiro_anim', beh: 'caster', hp: 180, atk: 11, sc: 0.62, xp: 220, shot: 'void', el: 2, light: '#b6f', drops: [], hit: kiroHit(1) };
MOBS.kiro4 = { n: 'Kiro', sheet: 'story_b', idle: 10, walk: 11, anim: 'kiro_anim', beh: 'caster', hp: 220, atk: 13, sc: 0.62, xp: 320, shot: 'void', el: 2, light: '#b6f', drops: [], hit: kiroHit(2) };
MOBS.kiro5 = { n: 'Kiro', sheet: 'story_b', idle: 10, walk: 11, anim: 'kiro_anim', beh: 'caster', hp: 240, atk: 9, sc: 0.62, xp: 420, shot: 'void', el: 2, light: '#b6f', drops: [], hit: kiroHit(3) };
const storyLv = c => 6 + c * 2;
const kiroLv = (c, H) => Math.min(storyLv(c) - 1, Math.max(3 + c * 2, regionLv(H.hx, H.hy) + 1));

// ------------------------------------------------------------------ Eingefrorene Figuren (Frostherz): stehen still, ein Eisblock aus Pixeln darüber
class FrozenNpc extends Npc {
  update(G, dt) { if (!this.frozen) return super.update(G, dt); }
  draw(g, ox, oy) {
    super.draw(g, ox, oy); if (!this.frozen) return; const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy), L0 = X - 14, T0 = Y - 44;
    g.globalAlpha = 0.45; g.fillStyle = this.grey ? '#8e8a98' : '#bfe9ff'; g.fillRect(L0, T0, 28, 46); g.globalAlpha = 1;
    g.fillStyle = this.grey ? '#c4c0c8' : '#effaff'; g.fillRect(L0, T0, 28, 2); g.fillRect(L0, T0, 2, 46); g.fillRect(L0 + 4, T0 + 6, 4, 2); g.fillRect(L0 + 4, T0 + 8, 2, 4); g.fillRect(L0 + 18, T0 + 24, 2, 2);
    g.fillStyle = this.grey ? '#5c5866' : '#7fbfe0'; g.fillRect(L0 + 26, T0 + 2, 2, 44); g.fillRect(L0 + 2, T0 + 44, 26, 2);
  }
}

// ------------------------------------------------------------------ Figuren an den Herzen
function spawnAt(sid, name, look, x, y, o = {}) {
  const old = npc(sid); if (old) return old; const sp = spotNear(Math.round(x), Math.round(y), 0, 5); if (!sp) return null;
  const C = o.frozen != null ? FrozenNpc : Npc, n = new C({ x: sp[0] + 0.5, y: sp[1] + 0.5, civ: null, role: o.role || 'story', look, seed: 9, id2: 'story:' + sid, name, label: o.label ?? name, sid });
  if (o.frozen != null) { n.frozen = o.frozen; n.grey = o.grey; } G.npcs.push(n); return n;
}
const OWN = new Set(['rosa', 'lene', 'oskar', 'wenna', 'sahar', 'ilse', 'henne', 'f_tanz', 'f_kind', 'f_braut', 'f_mann']);
function castNear(g, H) {
  const L = late(g), x = H.hx, y = H.hy, f = F();
  if (g === 'meadow') { spawnAt('rosa', 'Rosa', NPCLOOK.baker, x - 4, y + 12); spawnAt('lene', 'Lene', ['story_c', 14, 15], x + 4, y + 12); }
  if (g === 'swamp') { spawnAt('oskar', 'Oskar', L ? ['story_a', 10, 11] : ['story_c', 0, 1], x - 3, y + 12); if (L || f['hguard:' + H.id]) spawnAt('wenna', 'Wenna', ['story_c', 2, 3], x - 2, y + 13); }
  if (g === 'desert') spawnAt('sahar', 'Sahar', NPCLOOK.nomad, x + 4, y + 12);
  if (g === 'snow') {
    if (!f.a2IlseIn) spawnAt('ilse', 'Ilse', ['story_c', 6, 7], x, y + 13);
    const thaw = !!f['hheal:' + H.id];
    spawnAt('f_tanz', 'Tänzerin', ['story_c', 14, 15], x - 4, y + 14, { frozen: thaw ? 0 : 1 });
    spawnAt('f_kind', 'Kind', NPCLOOK.kid, x - 2, y + 16, { frozen: thaw ? 0 : 1 });
    spawnAt('f_braut', 'Braut', NPCLOOK.priestess, x + 2, y + 15, { frozen: thaw && !L ? 0 : 1, grey: L });
    spawnAt('f_mann', 'Bräutigam', NPCLOOK.knight, x + 5, y + 15, { frozen: thaw && !L ? 0 : 1, grey: L });
    for (const s of ['f_tanz', 'f_kind', 'f_braut', 'f_mann']) { const n = npc(s); if (n && n.frozen && thaw && !(L && (s === 'f_braut' || s === 'f_mann'))) n.frozen = 0; }
  }
  if (g === 'beach' && !L) spawnAt('henne', 'Henne', ['story_c', 4, 5], x + 3, y + 12);
}

// ------------------------------------------------------------------ Takt
let tickT = 0, waitT = 4;
export function akt2Tick(dt) {
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.25;
  const q = QUESTS[G.qi]; if (!q || q.ch < 2 || q.ch > 4) return; qtext();
  if (G.L !== 0) return; const m = /^w([123])([a-m])$/.exec(q.id); if (!m) return;
  const c = +m[1], st = m[2], p = G.player, f = F();
  // Figuren an allen schon gewählten Herzen
  for (const g of ord()) { const H = g && heart(g); if (H && dist(H.hx, H.hy, p.x, p.y) < 60) castNear(g, H); }
  for (const n of G.npcs) if (n.sid && OWN.has(n.sid)) n.mark = null;
  const wait = () => (waitT -= 0.25) > 0 ? true : (waitT = 4, false);
  if (st === 'a') return wait() || choose(c, 0);
  if (st === 'f') return wait() || choose(c, 1);
  if (STEP[st]) {
    const [s, kind] = STEP[st], g = slotG(c, s), H = g && heart(g);
    if (!g || !H) return questEvent('scene', q.id);
    const near = r => dist(...fore(H), p.x, p.y) < r, gm = guardian(H);
    // Wächter auf die Kapitelstufe bringen (Herzen in fernen, harten Gegenden wären sonst unschaffbar); „zu spät“ ist er stärker
    if (gm && !gm._a2) { gm._a2 = 1; const lv = Math.min(gm.lv, storyLv(c) + (late(g) ? 1 : 0)), D = gm.D;
      gm.lv = lv; gm.max = Math.round((D.hp || 20) * (1 + (lv - 1) * 0.22) * (late(g) ? 1.35 : 1)); gm.hp = gm.max; gm.atk = Math.round((D.atk || 0) * (1 + (lv - 1) * 0.16)); }
    if (kind === 'arrive' && near(26)) return EP[g].arrive(c, g, H, late(g));
    if (kind === 'puzzle' && G.puz[H.id]?.solved) return EP[g].puzzle(c, g, H, late(g));
    if (kind === 'kiro' && near(16)) { if (!f['a2K' + c]) return kiroIn(c, g, H); if (!G.mobs.some(o => o.kind === 'kiro' + (c + 2))) startDuel(fore(H)[0], fore(H)[1] - 2, 'kiro' + (c + 2), kiroLv(c, H)); return; }
    if (kind === 'guard') { if (g === 'desert' && !late(g) && gm && gm.hp < gm.max * 0.55 && !f.a2Kneel) return kneel(c, H); if (f['hguard:' + H.id] && dist(H.hx, H.hy, p.x, p.y) < 16) return EP[g].guard(c, g, H, late(g)); }
    if (kind === 'heal' && f['hheal:' + H.id]) return wait() || EP[g].heal(c, g, H, late(g));
    return;
  }
  if (q.id === 'w1l' || q.id === 'w2l' || q.id === 'w3l') return wait() || INTER[q.id]();
  if (q.id === 'w1m' || q.id === 'w2m' || q.id === 'w3m') { const T = town(q.id); if (T && dist(...T.c, p.x, p.y) < (q.id === 'w2m' ? 40 : 28)) return INTER[q.id](T); }
}

// Städte der Zwischenstücke: Z1 und Z2 die nächste Siedlung, Z3 die größte in der Nähe
function town(id) {
  const k = 'a2T' + id, f = F(); if (f[k]) return f[k]; const p = G.player, cs = cityList(Math.floor(p.x / 240), Math.floor(p.y / 240), 2); if (!cs.length) return null;
  const rank = { metro: 3, town: 2, village: 1 }, used = [f.a2Tw1m?.name, f.a2Tw2m?.name];
  const sc = c => id === 'w3m' ? -(rank[c.cls] || 1) * 300 + dist(...ctr(c), p.x, p.y) : dist(...ctr(c), p.x, p.y) + (used.includes(c.name) ? 400 : 0);
  const best = cs.reduce((a, b) => sc(b) < sc(a) ? b : a); return (f[k] = { c: ctr(best), name: best.name });
}

// ------------------------------------------------------------------ Gespräche, Pfeil
const IDLE = {
  rosa: ['Das Fest ohne Orgel ist wie Brot ohne Salz. Man isst es. Aber man weint ein bisschen.', 'Bertolt hat immer gesagt: Eine Orgel ist ein Haus für Luft. Ich hab nie verstanden, was er meinte. Jetzt schon.'],
  lene: ['Ich tanze, auch wenn keiner spielt. Irgendwer muss ja anfangen.', 'Dein Freund mit dem Stirnband summt schön. Er tut nur so, als würde er es nicht tun.'],
  oskar: ['Ich gehe jeden Abend bis zum Rand. Weiter nicht. Wenn ich weiter gehe, sucht keiner mehr nach ihr.', 'Wenna hat Rüben gehasst. Ich koche trotzdem jeden Tag welche. Falls sie wiederkommt und sich ärgern will.'],
  wenna: ['…', 'Das Wasser. Es ist ruhig.', 'Kennen wir uns?'],
  sahar: ['Meine Großmutter sagte: Der Wächter wartet auf jemanden, der zu spät kommt. Ich dachte immer, sie meint meinen Großvater.', 'Wasser? Hier. Nimm. In der Wüste fragt man nicht, man trinkt.'],
  ilse: ['Kälte bewahrt. Das habe ich mir jeden Morgen gesagt. Es wurde nie wahrer.', 'Seht sie euch an. Sie lachen noch. Unter dem Eis lachen sie noch.'],
  henne: ['Neun Jahre trinke ich jetzt. Hilft nicht. Hilft nie. Ich bleib trotzdem dabei.', 'Das Meer war früher laut. Jetzt hört man nur noch mich.'],
  f_tanz: ['(Sie steht mitten im Sprung. Ihr Lachen ist im Eis eingeschlossen.)', 'Ich hab so lange getanzt! …Hab ich? Mir ist kalt.'],
  f_kind: ['(Ein Kind, die Hand nach einem Apfel ausgestreckt. Der Apfel ist auch gefroren.)', 'Meinen Apfel! Den ess ich jetzt. Den ganzen!'],
  f_braut: ['(Die Braut hält die Hand des Bräutigams. Sie sieht ihn an, als wäre die Welt gleich zu Ende.)', 'Wir haben noch gar nicht getanzt. Unser erster Tanz.'],
  f_mann: ['(Der Bräutigam sieht die Braut an. Unter dem Eis ist er grau geworden.)', 'Ich hab Ja gesagt. Hast du es gehört? Ich hab Ja gesagt.'],
};
export function akt2Idle(n) { const L = IDLE[n.sid]; if (!L) return null; if (n.frozen != null) return L[n.frozen ? 0 : 1]; n.ik = ((n.ik ?? -1) + 1) % L.length; return L[n.ik]; }
export function akt2Talk(n) {
  if (!n.sid || !OWN.has(n.sid)) return false; const t = akt2Idle(n); if (!t) return false;
  runScene([{ face: n.sid, to: 'brix' }, { say: n.frozen ? 'brix' : n.sid, t }], { [n.sid]: n }); return true;
}
export function akt2Target(q) {
  const m = /^w([123])([a-m])$/.exec(q.id); if (!m || G.L !== 0) return null; const c = +m[1], st = m[2];
  if (STEP[st]) { const [s, kind] = STEP[st], g = slotG(c, s), H = g && heart(g); if (!H) return null; const inner = kind === 'guard' || kind === 'heal'; return { x: H.hx + 0.5, y: inner ? H.hy + 1.5 : H.hy + 10.5, label: HEARTS[g].place }; }
  if (st === 'm') { const T = town(q.id); if (T) return { x: T.c[0], y: T.c[1], label: T.name }; }
  return null;
}

// ------------------------------------------------------------------ Die Wahl
const OPT = { meadow: 'Zur Blütenorgel', swamp: 'Ins Moor', desert: 'Zur Sonnenwarte', snow: 'Zur Gipfelglocke', beach: 'Zum Leuchtturm', mystic: 'Zum Geisterbaum' };
function choose(c, s) {
  const o = ord(), i = (c - 1) * 2 + s;
  if (s === 0 && c > 1) { const L = F().a2Late || (F().a2Late = {}); for (const g of leftover(c - 1)) L[g] = 1; }
  const opts = poolFor(c).filter(g => !o.includes(g)), id = 'w' + c + (s ? 'f' : 'a');
  const pick = g => { o[i] = g; qtext(); questEvent('scene', id); };
  if (!opts.length) { o[i] = null; return questEvent('scene', id); }
  const labels = opts.map(g => OPT[g] + ' (' + where(heart(g)) + ')' + (late(g) ? ' – spät' : ''));
  const ask = { ch: labels, key: id };
  const steps = s === 0 ? OPEN[c](opts) : [
    ...mates(...ALL),
    { say: 'mira', t: opts.length > 1 ? 'Ein Herz geheilt. Noch ' + ['', 'eins', 'zwei', 'drei'][opts.length] + ' zur Wahl. Und eins davon kriegt der Kult zuerst, wenn wir trödeln.' : 'Eins bleibt noch. Dann los, bevor die Kutten schneller sind.' },
    ...(opts.length > 1 ? [{ say: 'fern', t: 'Egal wohin. Das andere wird grauer, solange wir weg sind. Das muss man aushalten.' }, { say: 'volt', t: 'Ich halte gar nichts aus. Ich bin Musiker. Wir sind empfindlich.' }] : []),
  ];
  if (opts.length === 1) return run(c, [...steps, { say: 'brix', t: '(Es bleibt nur ein Weg: ' + OPT[opts[0]] + '.)' }], {}, () => pick(opts[0]));
  run(c, [...steps, ask, ...opts.map((g, k) => ({ if: [id, k], ...REACT[g] }))], {}, r => pick(opts[r?.[id] ?? 0]));
}
const REACT = {
  meadow: { say: 'volt', t: '…Natürlich. Natürlich die Blüten. Ha! Wird lustig. Wird sicher total lustig.' },
  swamp: { say: 'mira', t: 'Danke. Ich… danke. Ich will wissen, wohin die Lichter die Leute bringen.' },
  desert: { say: 'fern', t: 'Gut. Jemand, der so lange wartet, sollte nicht noch länger warten.' },
  snow: { say: 'fern', t: 'Eis. Endlich ein Ort, an dem keiner redet.' },
  beach: { say: 'mira', t: 'Der Leuchtturm. Jost hat ihn mir gezeigt, als ich klein war. …Gut. Gut. Ich bin bereit. Glaub ich.' },
  mystic: { say: 'volt', t: 'Ein Baum voller Toter. Super. Ich hab ein Lied darüber. Das ist auch traurig.' },
};
const OPEN = {
  1: opts => [
    ...mates(...ALL),
    { say: 'brix', t: '(Abends am Feuer. Fern hat Beeren gefunden. Volt hat die meisten davon gegessen und behauptet, es waren Eichhörnchen.)' },
    { say: 'mira', t: 'Also. Drei Herzen, sagt Ansel. [g]Blüten[/g], [g]Moor[/g], [g]Sonne[/g]. Und die Kutten sind auch unterwegs.' },
    { say: 'fern', t: 'Wir schaffen nicht alle drei, bevor die da sind. Eins bleibt liegen. Wo wir nicht hingehen, gehen die zuerst hin.' },
    { say: 'volt', t: 'Ich stimme für das, wo es Kuchen gibt.| …Das war ein Witz. Ich stimme für alles außer Blüten.' },
    { say: 'mira', t: 'Warum nicht Blüten? Da ist ein Fest! Mit Musik!' },
    { emote: 'volt', e: '…' },
    { say: 'volt', t: 'Eben. Feste. Zu viele Leute, die gut drauf sind. Verdächtig. Sehr verdächtig.' },
    { say: 'mira', t: 'Im Moor locken Lichter die Leute weg. Und keiner kommt zurück.| Ich will wissen, wohin. Ich muss das wissen.' },
    { say: 'fern', t: 'Und in der Wüste wartet einer. Seit sehr langer Zeit. Steht in Ansels Brief.' },
    { say: 'brix', t: '(Alle sehen Brix an. Das Feuer knackt.)' },
    { say: 'mira', t: 'Du entscheidest. Du bist der mit der Farbe in den Fingern.' },
  ],
  2: opts => [
    ...mates(...ALL),
    { emote: 'brix', e: '♪' },
    { say: 'brix', t: '(Pips. Er sieht zerzaust aus. Der Brief an seinem Bein ist mit zittriger Hand geschrieben.)' },
    { say: 'brief', t: 'Lieber Brix,| der freundliche Herr ist noch immer im Dorf. Er wohnt jetzt bei Gundel. Abends erzählt er am Herzstein Geschichten. Von einem Jungen, der Farbe stiehlt.' },
    { say: 'brief', t: 'Die Händler kommen nicht mehr zu uns. Sie sagen, wir hätten den Farbdieb versteckt. Marte schmiedet trotzdem. Sie sagt, wer nichts zu verbergen hat, hämmert laut.' },
    ...leftover(1).map(g => ({ say: 'brief', t: 'Aus der Gegend um ' + PL[g][1] + ' hört man nichts Gutes. Die grauen Kutten waren zuerst da. Ich weiß, dass du nicht überall sein kannst. Ich sage es nur, damit du es weißt.' })),
    { say: 'brief', t: 'Man erzählt auch von einem Tal im Frost, das mitten im Fest erstarrt ist. Und von dem alten Leuchtturm an der Küste, der wieder flackert, nachts, ganz kurz.| Ansel' },
    { emote: 'mira', e: '!' },
    { say: 'mira', t: 'Der Leuchtturm. Brix, das ist der Leuchtturm. Der von damals.' },
    { say: 'fern', t: 'Und das Tal im Frost? Die stehen da im Eis. Wer weiß, wie lange noch.' },
    { say: 'volt', t: 'Und das, was die Kutten schon haben, wird nicht besser vom Warten.| Ich sag ja nur. Ich sag immer nur.' },
  ],
  3: opts => [
    ...mates(...ALL),
    { say: 'brix', t: '(Pips landet. Er pickt nicht, er singt nicht. Er sitzt nur da und plustert sich auf.)' },
    { say: 'brief', t: 'Lieber Brix,| Cydan hat am Herzstein gepredigt. Er nennt sich nicht mehr Händler. Die Leute nennen ihn [g]Prophet[/g]. Er hat ihnen erzählt, woher du kommst. Aus einem Fleck am Waldrand, sagt er. Wie ein Pilz. Wie ein Mal.' },
    { say: 'brief', t: 'Lio trägt jetzt ein graues Band. Ich habe es ihm nicht verboten. Ich weiß nicht, warum nicht.' },
    { say: 'brief', t: 'Es heißt, der Geisterbaum verliert seine Stimmen. Geh hin, Brix. Hör ihnen zu. Ich glaube, die Toten wissen mehr über dich als wir Lebenden.| Ansel. Schreib mir, ob es dir gut geht. Pips wartet auf Antwort.' },
    { say: 'volt', t: 'Lio. Der kleine Lio mit den Drachen. Mit einem grauen Band.| Ich hab keinen Witz dafür. Merkt euch den Tag.' },
    { say: 'mira', t: 'Zwei Wege noch. Beide gehen wir. Fragt sich nur, welcher zuerst.' },
  ],
};

// ------------------------------------------------------------------ Kiro
function kiroIn(c, g, H) {
  const [fx, fy] = fore(H), at = [fx + 0.5, fy - 2], o = ord(), first = slotG(c, 0), prevLate = c > 1 ? leftover(c - 1)[0] : null;
  F()['a2K' + c] = 1;
  const L = {
    1: [
      { say: 'kiro', big: 1, other: 'brix', t: 'DA bist du! Weißt du, was du getan hast? Du hast mir meine Aufgabe [s]versaut[/s]!' },
      { say: 'kiro', big: 1, other: 'brix', t: (first ? cap1(PL[first][0]) + ' war MEINE Aufgabe! ' : '') + 'Und der Meister… der Meister hat mich drei Tage nicht angesehen. [g]Drei Tage[/g]!' },
      { say: 'mira', big: 1, other: 'kiro', t: 'Drei Tage nicht angesehen? Ist das alles? Meine Mutter hat mich mal eine Woche nicht angesehen, weil ich ihr Boot angemalt hab!' },
      { say: 'kiro', big: 1, other: 'mira', t: 'Das ist nicht DASSELBE! Er ist nicht irgendwer! Er ist der [g]Meister[/g]!' },
      { say: 'kiro', big: 1, other: 'brix', t: 'Ich hab neue Tricks. Ganz viele. Diesmal sieht er MICH an. Nicht dich.' },
    ],
    2: [
      { say: 'kiro', big: 1, other: 'brix', t: (prevLate ? 'Na? Wie war ' + PL[prevLate][0] + '? Schön grau? Wir waren zuerst da. [g]Ich[/g] war zuerst da!' : 'Na? Schon müde? Ich nicht. Ich bin nie müde.') },
      { say: 'kiro', big: 1, other: 'brix', t: 'Der Meister hat gesagt, ich hab es gut gemacht. Er hat meinen Namen gesagt. Vor allen!' },
      { say: 'mira', big: 1, other: 'kiro', t: 'Kiro. Der Knoten an deinem Arm. Wer hat ihn dir geknüpft?' },
      { say: 'kiro', big: 1, other: 'mira', t: '…Halt den Mund. HALT DEN MUND mit deinem Knoten!' },
      { say: 'volt', big: 1, other: 'kiro', t: 'Oh, ein wunder Punkt. Ich kenn mich aus mit wunden Punkten. Ich hab nur welche.' },
    ],
    3: [
      { say: 'kiro', big: 1, other: 'brix', t: 'Lass uns das einfach machen. Ich hab keine Lust auf Reden.' },
      { say: 'fern', big: 1, other: 'kiro', t: 'Du siehst müde aus.' },
      { say: 'kiro', big: 1, other: 'fern', t: 'Ich seh aus, wie ich will. Los jetzt.| …Los, hab ich gesagt.' },
    ],
  }[c];
  run(c, [...mates(...ALL), { spawn: 'kiro', look: ['story_b', 10, 11], at, name: 'Kiro', dir: -1 }, { do: () => { G.fx.push(new Bits(at[0], at[1] - 0.6, ['#2a2236', '#7c6aa8', '#b6f'], 20)); sfx('bolt'); } },
    { emote: 'kiro', e: '!' }, { stage: 1 }, ...L, { stage: 0 }], {}, () => { startDuel(at[0], at[1], 'kiro' + (c + 2), kiroLv(c, H)); UI.toast?.('Duell: Kiro! (' + ['', 'drittes', 'viertes', 'fünftes'][c] + ' Duell)'); });
}
function kiroOut(c, m) {
  const at = [m.x, m.y]; endDuel(m); const p = G.player;
  const base = [...mates(...ALL), { spawn: 'kiro', look: ['story_b', 10, 11], at, name: 'Kiro', dir: p.x > at[0] ? 1 : -1 }, { mood: 'wiese' }];
  const out = { flash: 1 }, gone = [{ do: () => { const k = npc('kiro'); if (k) G.fx.push(new Bits(k.x, k.y - 0.6, ['#2a2236', '#7c6aa8', '#b6f'], 22)); sfx('bolt'); } }, { remove: 'kiro' }];
  const S = {
    1: [
      { emote: 'kiro', e: 'drop' },
      { say: 'kiro', t: 'Das… das zählt nicht! Der Boden war schief! Und die Sonne! Die Sonne war in meinen Augen!' },
      { say: 'volt', t: 'Wir sind… ziemlich sicher, dass die Sonne hinter dir war.' },
      { say: 'kiro', t: 'Nächstes Mal hab ich noch mehr Tricks! Ich hab gaaanz viele! Und dann sieht er mich an. Dann sieht er MICH an!' },
      out, ...gone,
      { say: 'fern', t: '„Dann sieht er mich an.“ Er kämpft nicht gegen uns. Er kämpft um den.' },
      { say: 'mira', t: 'Ich kenn Kinder, die so reden. Am Hafen. Die, die keiner abholt.' },
    ],
    2: [
      { say: 'kiro', t: 'Nein. Nicht jetzt. Nicht schon wieder. Er hat doch meinen Namen gesagt…' },
      out, ...gone,
      { wait: 0.6 },
      { say: 'brix', t: '(Kiro rennt. Brix folgt ihm ein Stück, die anderen hinterher. Hinter einem Felsen: Stimmen. Fern zieht Brix in den Schatten. Alle ducken sich.)' },
      { spawn: 'cyd', look: ['story_b', 0, 1], at: [p.x + 7, p.y - 2], name: 'Cydan', dir: -1 },
      { spawn: 'kind2', look: ['story_b', 12, 13], at: [p.x + 5.5, p.y - 1.5], name: 'Kultkind' },
      { spawn: 'kiro2', look: ['story_d', 0, 1], at: [p.x + 7, p.y], name: 'Kiro', dir: -1 },
      { cam: [p.x + 6, p.y - 1], t: 1.2 },
      { say: 'prophet', t: 'Du hast versagt, kleiner Ben. Die Kutten am Herz haben auf dich gewartet, und du hast geschlafen.' },
      { say: 'kultkind', t: 'Bitte, Meister. Ich war so müde. Ich mach es nie wieder. Nie, nie wieder.' },
      { say: 'prophet', t: 'Ich weiß. Ich weiß, dass du es nie wieder machst.| Komm her. Ich nehme dir die Müdigkeit ab.' },
      { do: () => { const k = npc('kind2'); if (k) { G.fx.push(new Bits(k.x, k.y - 0.6, ['#8e8a98', '#c4c0c8', '#5c5866'], 26, { v: 1.2, up: 1 })); k.look = ['story_a', 10, 11]; } sfx('bolt'); } },
      { wait: 1 },
      { say: 'brix', t: '(Das Kind steht still. Es weint nicht mehr. Es tut gar nichts mehr. Es ist grau.)' },
      { say: 'prophet', t: 'Kiro. Du verstehst das, nicht wahr? Du verstehst immer alles.' },
      { emote: 'kiro2', e: '…' },
      { say: 'kiro', t: '…Ja, Meister.' },
      { say: 'brix', t: '(Kiro ballt die Faust. So fest, dass die Knöchel weiß werden. Er sagt nichts.)' },
      { walk: 'cyd', to: [p.x + 16, p.y - 3], near: 0.8, nowait: 1 }, { walk: 'kind2', to: [p.x + 15, p.y - 2], near: 0.8, nowait: 1 }, { wait: 1.2 },
      { remove: 'cyd' }, { remove: 'kind2' }, { remove: 'kiro2' }, { cam: null, t: 0.6 },
      { say: 'mira', t: '(flüstert) Er hat die Faust geballt. Hast du gesehen? Der Junge hat die Faust geballt.' },
      { say: 'volt', t: 'Er nimmt Kindern die Müdigkeit ab. Und alles andere gleich mit.| Ich… ich mach dazu keinen Witz. Ich kann nicht.' },
      { say: 'fern', t: 'Er hat es nicht mal heimlich gemacht. Er hat es vor Kiro gemacht. Damit Kiro es sieht.' },
    ],
    3: [
      { say: 'kiro', t: 'Hm. Na gut. Du hast gewonnen. Wie immer.' },
      { emote: 'kiro', e: '…' },
      { say: 'kiro', t: 'Sag mal, Farbfleck.| Hat er dir auch versprochen, dass alles gut wird?' },
      { ch: ['Er hat mir gar nichts versprochen.', 'Wer?', '(schweigen)'], key: 'w3kiro' },
      { if: ['w3kiro', 0], say: 'kiro', t: 'Nein? Dann hat er dich nicht gewollt. Glück gehabt. Mir hat er es versprochen. Jeden Abend. Seit ich klein war.' },
      { if: ['w3kiro', 1], say: 'kiro', t: 'Tu nicht so. Du weißt, wen ich mein.| Mir hat er es versprochen. Jeden Abend. Seit ich klein war.' },
      { if: ['w3kiro', 2], say: 'kiro', t: 'Schon gut. Ich weiß die Antwort eh. Mir hat er es versprochen. Jeden Abend.' },
      { say: 'kiro', t: 'Ist noch nicht passiert. Aber bald. Sagt er.' },
      out, ...gone,
      { say: 'mira', t: '(Mira sieht lange auf die Stelle, wo er stand. Sie dreht ihren Knoten am Handgelenk.)' },
    ],
  }[c];
  run(c, [...base, ...S], {}, () => questEvent('scene', 'w' + c + 'i'));
}

// Sonnenwarte: mitten im Kampf kniet der Wächter
function kneel(c, H) {
  F().a2Kneel = 1;
  const pose = f => () => { const m = G.mobs.find(o => o.kind === 'pharaoh'); if (m) m.pose = f; }; // Bilder 11/12 aus boss_waechter.png
  run(c, [...mates(...ALL), { shake: 0.4 }, { do: pose(10) },
    { say: 'brix', t: '(Mitten im Schlag hält der Wächter inne. Er sieht Brix an. Dann kniet er nieder, mit einem Geräusch, als würde sich ein Berg setzen.)' },
    { say: 'waechter', t: 'Du… bist…' }, { do: pose(11) }, { shake: 0.3 },
    { say: 'brix', t: '(Das Schwarz in seinen Rissen zuckt. Es zwingt ihn wieder hoch. Er schreit nicht. Steine schreien nicht.)' }, { do: pose(null) },
    { say: 'volt', t: 'Hahaha! Habt ihr das gesehen? Der verwechselt dich! Mit wem auch immer!' },
    { say: 'mira', t: 'Bestimmt mit jemand Hübschem. Ha!' },
    { say: 'brix', t: '(Brix lacht nicht.)' },
  ]);
}

// ------------------------------------------------------------------ Die sechs Episoden
const done = id => () => questEvent('scene', QUESTS[G.qi].id);
const memo = (...lines) => [{ fade: 1 }, { mood: 'nacht' }, { wait: 0.5 }, ...lines.map(t => ({ say: 'erinnerung', t })), { fade: 0 }, { mood: 'wiese' }];
const EP = {
  // ---------------------------------------------------------------- Blütenherz – Fest ohne Musik
  meadow: {
    arrive: (c, g, H, L) => { const [fx, fy] = fore(H), org = [H.hx + 0.5, H.hy + 2.5]; run(c, [
      ...mates(...ALL),
      ...(L ? [
        { say: 'brix', t: '(Wiesen, grau bis zum Horizont. Girlanden hängen noch zwischen den Bäumen, aber auch sie sind grau. Das Fest war schon.)' },
        { walk: 'rosa', to: 'brix', near: 1.5 },
        { say: 'rosa', t: 'Gäste? Ach. Das Fest ist vorbei. Es war wunderschön. Herr Cydan hat gespielt. Die ganze Nacht.' },
        { say: 'mira', t: 'Was hat er denn gespielt?' },
        { say: 'rosa', t: 'Was er… gespielt hat?| Ich… weiß es nicht mehr. Es war schön. Glaube ich. Ich weiß nur noch, dass es schön war.' },
        { say: 'lene', t: 'Ich hab getanzt. Glaub ich. Meine Füße wissen es nicht mehr.' },
        { say: 'brix', t: '(Alle tragen graue Bänder am Handgelenk. Wie Nele im Uferweiler.)' },
        { emote: 'volt', e: '…' },
        { say: 'volt', t: 'Er hat es ihnen vorgespielt. Und dann hat er es wieder mitgenommen. Das Lied. [g]Mein[/g] Lied.' },
        { say: 'mira', t: 'Dein Lied?' },
        { say: 'volt', t: 'Das Wiegenlied. Mein Vater hat es für mich geschrieben. Hier. An dieser Orgel. Es steht nirgends aufgeschrieben.' },
        { say: 'volt', t: 'Na gut. Dann bring ich es ihnen bei. Einer muss ja.' },
        { bark: 'volt', t: '♪ …la, la-la, laaa… ♪' }, { wait: 1.6 },
        { say: 'brix', t: '(Volt summt. Erst falsch. Dann richtig.)' },
        { say: 'rosa', t: '…Das kenn ich. Woher kenn ich das?' },
        { say: 'volt', t: 'Von einem Orgelbauer. Bertolt. Der hat Leute gemocht, die zu spät kommen. Er war selbst immer zu spät.' },
        { say: 'rosa', t: 'Die Glocken. Draußen vor der Orgel. Bertolt hat sie nach Gehör gestimmt. Wenn du das Lied kannst… dann kannst du sie stimmen.' },
      ] : [
        { say: 'brix', t: '(Wiesen, so weit man sieht. Mitten darin: eine riesige Orgel aus Stein, überwachsen mit Blüten. Sie schweigt. Die Blüten an ihr sind grau an den Rändern.)' },
        { walk: 'rosa', to: 'brix', near: 1.5 },
        { say: 'rosa', t: 'Gäste! Zum Blütenfest! Ihr seid früh dran. Oder spät. Kommt drauf an, ob die Orgel heute noch spielt.' },
        { say: 'rosa', t: 'Seit der alte [g]Bertolt[/g] tot ist, spielt sie keiner mehr. Er hat sie gebaut. Und gestimmt. Und jetzt ist sie stumm, und die Wiesen werden grau.' },
        { say: 'brix', t: '(Volt steht sehr still.)' },
        { say: 'mira', t: 'Volt? Alles gut?' },
        { say: 'volt', t: 'Klar. Bestens. Ich hab nur… Heuschnupfen. Viele Blüten hier. Zu viele.' },
        { spawn: 'cyd', look: ['story_a', 4, 5], at: [org[0] - 3, org[1] + 4], name: 'Cydan' },
        { say: 'lene', t: 'Da! Herr Cydan! Er ist gekommen! Er hat es versprochen!' },
        { walk: 'cyd', to: [org[0], org[1] + 3], near: 0.6 },
        { say: 'cydan', t: 'Liebe Leute! Ich habe von eurer Not gehört. Eine Orgel ohne Musik. Wie traurig. Wie [g]unnötig[/g].' },
        { do: () => { G.fx.push(new Bits(org[0], org[1], ['#8a8496', '#b8b2c0', '#6a6476'], 34, { v: 2, up: 1.8, dur: 1.2 })); sfx('bolt'); } }, { wait: 1 },
        { say: 'cydan', t: 'Ein wenig graue Farbe in die Pfeifen. So. Und nun…' },
        { bark: 'cyd', t: '♪ la, la-la, laaa, la-la… ♪' }, { wait: 2.2 },
        { say: 'brix', t: '(Die Melodie ist schön. Und ein bisschen schief. Als hätte sie jemand aus dem Gedächtnis nachgesummt, der sie nur einmal gehört hat.)' },
        { emote: 'volt', e: '!' },
        { say: 'volt', t: 'Das… das ist [g]mein[/g] Lied.' },
        { say: 'mira', t: 'Was?' },
        { say: 'volt', t: 'Das Wiegenlied. Mein Vater hat es geschrieben. Für mich. Es steht nirgends. Nirgends!' },
        { walk: 'cyd', to: 'brix', near: 1.6 },
        { say: 'cydan', t: 'Brix, mein Freund! Und Volt! Wie schön. Gefällt es dir? Ich habe es einem alten Freund abgehört. [g]Bertolt[/g].' },
        { say: 'cydan', t: 'Ich habe ihn oft besucht, als er krank war. Jemand musste ja.| Du warst damals auf Tour, nicht wahr? Er hat oft von dir gesprochen. Sehr oft.' },
        { say: 'brix', t: '(Volt sagt nichts. Zum ersten Mal, seit Brix ihn kennt, sagt Volt gar nichts.)' },
        { say: 'cydan', t: 'Das Fest kann beginnen! Nur die Glocken draußen sind ein wenig verstimmt. Aber das hört ja keiner.' },
        { walk: 'cyd', to: [fx + 9, fy + 2], near: 0.8, nowait: 1 }, { wait: 1 }, { remove: 'cyd' },
        { say: 'fern', t: 'Er hört es.| Volt hört es.' },
        { say: 'rosa', t: 'Die Glocken vor der Orgel… Bertolt hat sie nach Gehör gestimmt. Jeden Frühling. Seit er tot ist, klingen sie schief.' },
        { say: 'volt', t: 'Ich weiß, wie es klingen muss. Ich summe es euch vor.| Aber spielen tu ich nicht. Nicht an dem Ding.' },
      ]),
    ], castOf('rosa', 'lene'), done()); },
    puzzle: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'volt', t: 'Hört ihr? Jetzt klingen sie wie früher. Wie… früher.' },
      { say: 'rosa', t: 'Das Tor zur Orgel ist offen! Aber da oben… da kreist etwas.' },
      { shake: 0.4 },
      { say: 'brix', t: '(Ein Schatten fällt über die Wiese. Ein Riesenvogel, angelockt von der falschen Musik, die noch in den Blüten hängt.)' },
      { say: 'fern', t: 'Der landet nicht freiwillig. Wir müssen ihn runterholen.' },
    ], castOf('rosa'), done()),
    guard: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Der Riesenvogel taumelt, schüttelt graue Federn ab und fliegt davon. Diesmal mit dem Wind, nicht gegen ihn.)' },
      { say: 'mira', t: 'Weg ist er! Ha! Volt, hast du gesehen? …Volt?' },
      { say: 'brix', t: '(Volt steht vor der Orgel. Die Hände über den Tasten. Ganz knapp darüber.)' },
      { say: 'volt', t: 'Ha. Wisst ihr was, die Tasten sind voller Pollen. Ich spiel nicht mit Pollen. Allergie. Ganz schlimme.' },
      { walk: 'volt', to: [G.player.x + 6, G.player.y + 3], near: 0.6, nowait: 1 }, { wait: 0.8 },
      { ch: ['Ihm folgen.', 'Ihn lassen.'], key: 'w_volt' },
      { if: ['w_volt', 0], walk: 'brix', to: 'volt', near: 1.4 },
      { if: ['w_volt', 0], say: 'volt', t: 'Du bist mir gefolgt. Natürlich. Du folgst allem, was traurig guckt.' },
      { if: ['w_volt', 0], say: 'volt', t: 'Mein Vater hieß Bertolt. Er hat die Orgel gebaut. Und mir jeden Abend das Lied gespielt, bis ich zu alt dafür war. Dann hat er es trotzdem gespielt. Durch die Wand.' },
      { if: ['w_volt', 0], say: 'volt', t: 'Ich war auf Tour, als er starb. Ich hab an dem Abend in irgendeiner Kneipe gespielt. Für Trinkgeld.' },
      { if: ['w_volt', 0], say: 'volt', t: 'Und an seinem Bett saß der nette Mann. Nicht ich. [g]Er[/g].| Er hat sich das Lied gemerkt. Ich hab es mir nicht gemerkt. Ich hab es [g]gewusst[/g]. Das ist was anderes.' },
      { if: ['w_volt', 0], say: 'volt', t: 'Ich spiel die Orgel nicht. Noch nicht. Vielleicht nie.| …Danke, dass du nichts sagst. Du bist gut im Nichtssagen.' },
      { if: ['w_volt', 1], say: 'mira', t: 'Ich geh nach ihm gucken. Nein, du nicht. Manche Sachen sagt man nur, wenn keiner fragt.' },
      { if: ['w_volt', 1], say: 'fern', t: 'Er sitzt hinter der Orgel und wirft Steine. Er trifft nichts. Das ist bei Volt ein schlechtes Zeichen.' },
    ], castOf('rosa', 'lene'), done()),
    heal: (c, g, H, L) => run(c, [
      ...memo('Ein Pinsel tupft Gelb auf einen Ast. Daraus wird ein [g]Vogel[/g], der erste von allen. Er macht den Schnabel auf und singt. Falsch.',
        'Die Feuerstimme lacht: „Der klingt wie du.“| Die Wasserstimme summt ihm die richtige Melodie vor, ganz leise, bis er sie kann.'),
      ...mates(...ALL),
      ...(L ? [{ say: 'rosa', t: 'Ich weiß die Melodie wieder. Die ganze. Danke, Junge mit dem Heuschnupfen.' }, { say: 'volt', t: 'Gern. Singt sie öfter. Dann klaut sie keiner mehr.' }]
        : [{ say: 'rosa', t: 'Die Wiesen blühen! Und die Orgel… spielt die wieder?' }, { say: 'volt', t: 'Irgendwann. Wenn jemand kommt, der das Lied richtig kann.' }]),
      { say: 'volt', t: '(leise) Die Orgel bleibt stumm. Ich weiß. Ich weiß.' },
    ], castOf('rosa', 'lene'), done()),
  },
  // ---------------------------------------------------------------- Moorherz – Irrlichter
  swamp: {
    arrive: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Nebel. Pfahlhütten auf schwarzem Wasser. Über dem Moor tanzen Lichter, bunt wie Laternen auf einem Fest. Hier ist sonst nichts bunt.)' },
      ...(L ? [
        { say: 'brix', t: '(Am Ufer sitzen zwei Gestalten, Schulter an Schulter. Beide grau. Sie sehen aufs Wasser und blinzeln nicht.)' },
        { walk: 'mira', to: 'oskar', near: 1.6 },
        { say: 'mira', t: 'Hallo? …Hallo!' },
        { say: 'oskar', t: 'Hm. Ja. Das Moor. Es ist ruhig. Alles ist ruhig.' },
        { say: 'brix', t: '(Neben ihm liegt ein Tagebuch, aufgeschlagen und nass.)' },
        { say: 'tagebuch', t: '„Tag 94. Wenna hat heute meinen Namen nicht gesagt.“' },
        { say: 'tagebuch', t: '„Tag 95. Herr Cydan war da. So ein netter Mann. Er sagt, er kann mir die Traurigkeit abnehmen, wie bei ihr. Dann sind wir wieder gleich. Dann sind wir wieder zusammen.“' },
        { say: 'tagebuch', t: '„Tag 96. Ich habe Ja gesagt.“' },
        { say: 'brix', t: '(Mira klappt das Buch zu. Sehr vorsichtig, als könnte es zerbrechen.)' },
        { say: 'mira', t: 'Wir sind zu spät. Wir sind einfach… zu spät gekommen.' },
        { say: 'fern', t: 'Dann holen wir wenigstens das Herz. Damit es nicht noch mehr werden.' },
        { say: 'mira', t: 'Da. An den Pfählen. Fischerzeichen. Wer hat die hier reingeritzt? Die sind wie bei uns. Ich kann die lesen.' },
      ] : [
        { walk: 'oskar', to: 'brix', near: 1.6 },
        { say: 'oskar', t: 'Folgt den Lichtern nicht. Wer ihnen folgt, kommt nicht zurück.| Ich weiß das. Ich folge ihnen jede Nacht. Bis zum Rand. Dann bleib ich stehen.' },
        { say: 'oskar', t: 'Oskar. Ich suche meine Frau. [g]Wenna[/g]. Sie ist vor drei Monaten den Lichtern nachgegangen.' },
        { say: 'mira', t: 'Drei Monate? Und du suchst noch?' },
        { say: 'oskar', t: 'Was soll ich sonst tun? Aufhören?' },
        { say: 'oskar', t: 'Sie war traurig. Unser Junge ist im Winter gestorben. Fieber. Und Herr Cydan… so ein netter Mann. Jeden Tag hat er nach ihr gesehen. Tee gebracht.' },
        { say: 'oskar', t: 'Er hat gesagt: „Ich nehme dir die Traurigkeit ab, Wenna.“| Und dann war sie nicht mehr traurig. Gar nicht mehr. Sie war gar nichts mehr.' },
        { say: 'oskar', t: 'Eine Woche später ging sie den Lichtern nach.' },
        { say: 'brix', t: '(Eins der Lichter schwebt näher. Brix kennt die Farbe. Gelb, wie Gundels Ofenfeuer. Warm. Und verloren.)' },
        { ch: ['Die Lichter… sind Farbe.', 'Wir finden sie.', '(schweigen)'], key: 'w_moor' },
        { if: ['w_moor', 0], say: 'mira', t: 'Farbe? Aus… Menschen? Nein. Nein, nein. So was gibt es nicht.' },
        { if: ['w_moor', 0], say: 'fern', t: 'Gelb, Rot, Blau. Das da drüben war mal jemandes Freude.' },
        { if: ['w_moor', 1], say: 'oskar', t: 'Das sagen alle. Ihr seid die ersten, bei denen ich es fast glaube.' },
        { if: ['w_moor', 2], say: 'oskar', t: 'Du schweigst. Gut. Die anderen haben mir Mut gemacht. Mut hilft nicht. Schweigen schon eher.' },
        { say: 'oskar', t: 'Der Tempel liegt da hinten, halb unter Wasser. Die Alten haben Hebel gebaut, mit denen man das Wasser hebt und senkt. Die Lichter zeigen euch einen Weg. Glaubt ihnen nicht.' },
        { say: 'mira', t: 'Da. An den Pfählen. Fischerzeichen. Wer hat die hier reingeritzt? Die sind wie bei uns. Ich kann die lesen.' },
      ]),
    ], castOf('oskar', 'wenna'), done()),
    puzzle: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'mira', t: 'Ha! Das Wasser fällt! Die Pfahlzeichen hatten recht, die Lichter nicht. Merkt euch das: Glaubt nie einem Licht, das zu freundlich leuchtet.' },
      { say: 'volt', t: 'Gilt das auch für Leute?' },
      { say: 'mira', t: '[s]Vor allem[/s] für Leute.' },
      { shake: 0.4 }, { say: 'brix', t: '(Im Tempel bewegt sich etwas. Viele Hälse. Die Hydra. Sie schnappt nach den Lichtern und frisst sie.)' },
    ], {}, done()),
    guard: (c, g, H, L) => { const p = G.player; run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Die Hydra sinkt ins Wasser. Aus jedem Hals steigt ein Licht. Sie schweben nicht weg. Sie warten.)' },
      ...(L ? [
        { say: 'brix', t: '(Die Lichter schweben zu den beiden Grauen am Ufer. Für einen Herzschlag lächelt Oskar.)' },
        { say: 'oskar', t: 'Wenna…' },
        { say: 'brix', t: '(Dann nichts mehr.)' },
        { say: 'fern', t: 'Er hat es gehört. Irgendwo da drin hat er es gehört.' },
      ] : [
        { spawn: 'wen', look: ['story_c', 2, 3], at: [p.x + 4, p.y + 2], name: 'Wenna', dir: -1 },
        { do: () => { const o = npc('oskar'); if (o) { const s = spotNear(Math.round(p.x) - 2, Math.round(p.y) + 1, 0, 3); if (s) { o.x = s[0] + 0.5; o.y = s[1] + 0.5; } } } },
        { emote: 'oskar', e: '!' },
        { say: 'oskar', t: 'Wenna!' },
        { do: () => { const w = npc('wen'); if (w) G.fx.push(new Bits(w.x, w.y - 0.8, ['#ffd94a', '#fff0a0', '#ffffff'], 24, { v: 1.4, up: 1.2 })); sfx('solve'); } },
        { wait: 0.8 },
        { say: 'wenna', t: '…Oskar?' },
        { say: 'wenna', t: 'Du hast den Bart nicht gestutzt. Ich hab dir doch gesagt…' },
        { say: 'brix', t: '(Dann wird sie wieder grau. Langsam, wie ein Ofen, der ausgeht.)' },
        { say: 'oskar', t: 'Einen Moment. Für einen Moment war sie da.' },
        { say: 'oskar', t: 'Das reicht. Für heute reicht das.' },
        { remove: 'wen' },
      ]),
      { say: 'volt', t: 'Er nimmt nicht nur Farbe aus Steinen. Er nimmt sie aus Leuten.| Und die bedanken sich noch bei ihm.' },
    ], castOf('oskar', 'wenna'), done()); },
    heal: (c, g, H, L) => run(c, [
      ...memo('Ein Pinsel, zu nass. Die Farbe läuft über das Bild, über die Ränder, in alles hinein. „Jetzt ist sie hin“, sagt eine Stimme. [g]Deine[/g] Stimme.',
        'Die Wasserstimme lacht: „Nichts ist hin, was verläuft. Es ist nur woanders.“'),
      ...mates(...ALL),
      { say: 'brix', t: '(Mira sitzt am Steg. Sie lacht nicht. Mira lacht sonst immer.)' },
      { say: 'mira', t: 'Wenn Taro… wenn er auch so geworden ist. Grau. Und neben mir steht. Und ich erkenne ihn nicht.' },
      { ch: ['Wir finden ihn.', '(Hand auf ihre Schulter legen)'], key: 'w_mira' },
      { if: ['w_mira', 0], say: 'mira', t: 'Ja. Ja, klar. Wir finden ihn. Sag das noch mal. Nein, nicht nochmal. Es klingt jedes Mal ein bisschen weniger wahr.' },
      { if: ['w_mira', 1], say: 'mira', t: '…' },
      { say: 'mira', t: 'Ich lach gleich wieder. Gleich. Gib mir einen Moment.' },
    ], castOf('oskar'), done()),
  },
  // ---------------------------------------------------------------- Sonnenherz – Der Wartende
  desert: {
    arrive: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Sand. Hitze. Eine Warte aus Sandstein, so alt, dass der Wind ihre Kanten rund geschliffen hat. Dahinter, im Innenhof, steht eine riesige Gestalt aus Stein. Sie bewegt sich nicht. Aber sie sieht euch an.)' },
      { say: 'volt', t: 'Der guckt. Der guckt doch. Sagt mir, dass der nicht guckt.' },
      { say: 'fern', t: 'Er guckt.' },
      { walk: 'sahar', to: 'brix', near: 1.6 },
      ...(L ? [
        { say: 'sahar', t: 'Ihr kommt spät. Der Junge mit der schwarzen Kugel war wieder da. Mit vielen Grauen. Sie haben gesungen, drei Nächte lang.' },
        { say: 'sahar', t: 'Danach hat der Wächter aufgehört zu fragen. Er erkennt niemanden mehr. Nicht mal mich. Heute hab ich ihm Wasser gebracht, und er hat den Krug zerschlagen.' },
      ] : [
        { say: 'sahar', t: 'Der Wächter. Er steht da, seit es Sand gibt. Meine Großmutter hat ihm Wasser gebracht. Ihre Großmutter auch. Ich bin Sahar. Ich bringe es ihm jetzt.' },
        { say: 'sahar', t: 'Er spricht nie. Nur ein Wort, alle hundert Jahre: [g]„Wann?“[/g]| Seit die Grauen hier waren, fragt er nicht mehr. Er schlägt nur noch.' },
        { say: 'sahar', t: 'Sie haben Schwarz in seine Risse gegossen. Ich hab es gesehen. Ein Junge war dabei. Er hat gelacht.' },
        { say: 'mira', t: 'Kiro.' },
      ]),
      { say: 'sahar', t: 'Die Sonnenuhr vor dem Tor öffnet die Warte. Aber nur zur richtigen Stunde. Und die Stunde steht auf der Wand. Wer sie lesen kann.' },
      { say: 'brix', t: '(Auf der Mauer der Warte: ein Bild, Stunde für Stunde. Ein Mann mit einem Pinsel. Er malt. Er weint. Er legt den Pinsel weg.| Brix sieht schnell woanders hin.)' },
    ], castOf('sahar'), done()),
    puzzle: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Der Schatten trifft die letzte Stunde des Bildes. Der Mann auf der Wand legt den Pinsel nieder. Das Tor öffnet sich mit einem Geräusch wie ein Seufzer.)' },
      { say: 'brix', t: '(Fern sieht von der Wand zu Brix. Und wieder zurück. Sie sagt nichts.)' },
      { say: 'volt', t: 'Was für eine traurige Wand. Wer malt denn so was? Hätte doch auch ein Pferd sein können.' },
    ], {}, done()),
    guard: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      ...(L ? [
        { say: 'brix', t: '(Der Wächter fällt. Er sagt nichts. Er zerfällt zu Sand, und der Wind nimmt ihn mit, bevor jemand etwas sagen kann.)' },
        { say: 'sahar', t: 'Er hat gewartet. So lange. Und am Ende hat er nicht mal gemerkt, dass jemand gekommen ist.' },
      ] : [
        { say: 'brix', t: '(Der Wächter sinkt auf die Knie. Das Schwarz rieselt aus seinen Rissen wie dunkler Sand. Mit jedem Brocken, der fällt, bewegt sich sein Mund.)' },
        { say: 'waechter', t: '„Warte“…| …hast du gesagt…| …„bis ich wiederkomme“.' },
        { say: 'waechter', t: 'Du bist spät gekommen…| [g]Meister[/g].' },
        { say: 'brix', t: '(Er zerfällt zu Sand. Nur ein Auge bleibt liegen, rund und warm wie ein Stück Sonne. Brix hebt es auf. Es ist schwerer, als es aussieht.)' },
        { say: 'volt', t: '„Meister.“ Ha. Der hat dich echt verwechselt. Mit irgendeinem alten…| Brix?' },
      ]),
      { say: 'brix', t: '(Fern sieht Brix lange an.)' },
      { say: 'fern', t: '…' },
      { say: 'fern', t: 'Nichts. Gehen wir zum Herz.' },
    ], castOf('sahar'), done()),
    heal: (c, g, H, L) => run(c, [
      ...memo('Warmer Sand unter einem Pinsel. Daraus wächst ein Riese, der erste Wächter von allen. Er hat noch kein Gesicht.',
        '„Pass auf die Sonne auf“, sagt eine Stimme. [g]Deine[/g] Stimme. „Warte, bis ich wiederkomme.“| Der Riese nickt. Er hat noch keinen Mund. Aber er nickt.'),
      ...mates(...ALL),
      { say: 'sahar', t: 'Die Sonne ist wieder gelb. Richtig gelb. Meine Großmutter hätte geweint. Ich weine für sie mit.' },
      { say: 'mira', t: 'Brix? Du bist so still. Stiller als sonst. Und du bist sonst schon still.' },
      { ch: ['Mir ist nur heiß.', '(schweigen)'], key: 'w_sonne' },
      { if: ['w_sonne', 0], say: 'mira', t: 'Ja. Klar. Wüste. Heiß. Gut.| Du lügst schlecht, Brix. Das mag ich an dir.' },
      { if: ['w_sonne', 1], say: 'fern', t: 'Lass ihn.' },
    ], castOf('sahar'), done()),
  },
  // ---------------------------------------------------------------- Frostherz – Das gefrorene Fest
  snow: {
    arrive: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Ein Tal unter der Gipfelglocke. Es ist still. Zu still. Dann sieht Brix sie: Menschen. Mitten im Tanz. Aus Eis.)' },
      { say: 'volt', t: 'Die… die sind eingefroren. Mitten im Fest. Guck, der hat noch den Becher in der Hand.' },
      { say: 'brix', t: '(Ein Kind greift nach einem Apfel. Ein Brautpaar hält sich an den Händen. Eine Tänzerin steht mitten im Sprung.)' },
      ...(L ? [{ say: 'brix', t: '(Unter dem Eis des Brautpaars kriecht Grau. Langsam, wie Tinte in Wasser.)' }] : []),
      { say: 'ilse', t: 'Fasst sie nicht an.' },
      { walk: 'ilse', to: 'brix', near: 1.8 },
      { say: 'ilse', t: 'Ich bin [g]Ilse[/g]. Das hier war mein Fest. Meine Leute.| Ich habe das getan.' },
      { say: 'ilse', t: 'Ein Händler kam. Er sagte, das Grau kommt. Es nimmt alles: die Farbe, das Lachen, die Namen. Er sagte: [g]Kälte bewahrt[/g].' },
      { say: 'ilse', t: 'Ich wusste, dass er lügt. Ich habe es in seinem Lächeln gesehen. Es kam immer eine Sekunde zu spät.| Ich habe es trotzdem getan. Weil die Angst lauter war als ich.' },
      ...(L ? [{ say: 'ilse', t: 'Und jetzt ist das Grau doch da. Unter dem Eis. Bei den beiden zuerst. Es hat sich durchgefressen, während ich gewartet habe, dass jemand kommt.' }] : []),
      { ch: ['Taut sie auf.', 'Du wolltest sie schützen.', '(schweigen)'], key: 'w_ilse' },
      { if: ['w_ilse', 0], say: 'ilse', t: 'Und wenn das Grau dann kommt? Dann war alles umsonst. Dann habe ich sie für nichts eingefroren.' },
      { if: ['w_ilse', 1], say: 'ilse', t: 'Schützen. Ja. So nenne ich es auch. Nachts, wenn ich nicht schlafen kann.' },
      { if: ['w_ilse', 2], say: 'ilse', t: 'Du schweigst. Wie sie.' },
      { say: 'ilse', t: 'Unter dem Eis vor der Glocke liegen Platten. Wer die Blöcke richtig schiebt, taut sie auf. Wer es falsch macht, löst die Lawine.' },
      { say: 'ilse', t: 'Wenn ihr es wagt: Ich warte oben. Ich lasse sie nicht gehen. Nicht ohne Kampf.' },
      { walk: 'ilse', to: [H.hx + 0.5, H.hy + 2], near: 0.8, nowait: 1 }, { wait: 1 },
    ], castOf('ilse', 'f_tanz', 'f_kind', 'f_braut', 'f_mann'), () => { F().a2IlseIn = 1; drop('ilse'); done()(); }),
    puzzle: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Das Eis an der Tänzerin knackt. Ein Finger bewegt sich. Dann ein Fuß.)' },
      { do: () => { const n = npc('f_tanz'); if (n) { n.frozen = 0; G.fx.push(new Bits(n.x, n.y - 0.6, ['#cfefff', '#ffffff', '#8ae0ff'], 22)); } sfx('break'); } },
      { bark: 'f_tanz', t: '…war das schon das Ende vom Lied?' }, { wait: 1.6 },
      { say: 'ilse', t: '[s]Halt![/s] HALT! Was habt ihr getan?!' },
      { say: 'mira', t: 'Ich glaube, sie kommt runter. Und ich glaube, sie ist nicht gut drauf.' },
    ], castOf('f_tanz'), done()),
    guard: (c, g, H, L) => { const p = G.player; run(c, [
      ...mates(...ALL),
      { spawn: 'ilse2', look: ['story_c', 6, 7], at: [p.x + 2, p.y - 1], name: 'Ilse', dir: -1 },
      { say: 'ilse', t: 'Ich wollte sie behalten. Alle. Genau so, wie sie waren. Lachend.' },
      { walk: 'fern', to: 'ilse2', near: 1.3 },
      { say: 'fern', t: 'Bewahren ist nicht dasselbe wie Leben.' },
      { say: 'ilse', t: '…Nein.| Nein, ist es nicht.' },
      ...(L ? [{ say: 'ilse', t: 'Die beiden. Das Brautpaar. Sie sind grau. Das Eis hat sie nicht geschützt. Es hat nur verhindert, dass jemand sie rettet.' }] : []),
      { ch: ['Sie leben. Das zählt.', 'Ich verstehe dich.'], key: 'w_ilse2' },
      { if: ['w_ilse2', 0], say: 'ilse', t: 'Ja. Und ich muss ihnen in die Augen sehen. Jeden Tag. Das ist meine Strafe. Ich nehme sie.' },
      { if: ['w_ilse2', 1], say: 'ilse', t: 'Du? Du verstehst das?| …Ja. Ich glaube, das tust du. Das ist das Traurigste, was ich heute gehört habe.' },
      { remove: 'ilse2' },
    ], {}, done()); },
    heal: (c, g, H, L) => run(c, [
      ...memo('Zwei Gesichter, ein kühles und ein heißes. Eine Hand malt sie, wieder und wieder, und malt Eis darüber, damit sie nie verblassen.',
        'Unter dem Eis lächeln sie. Aber sie sehen dich nicht an. Sie sehen niemanden an.| Die Hand kratzt das Eis weg, und die Gesichter verlaufen.'),
      ...mates(...ALL),
      { do: () => { for (const s of ['f_tanz', 'f_kind', 'f_braut', 'f_mann']) { const n = npc(s); if (n && !(L && (s === 'f_braut' || s === 'f_mann'))) n.frozen = 0; } sfx('solve'); } },
      { bark: 'f_kind', t: 'Mein Apfel! Ich ess jetzt den ganzen!' }, { wait: 1.4 },
      ...(L ? [] : [{ bark: 'f_braut', t: 'Unser erster Tanz! Wir haben ihn noch gar nicht getanzt!' }, { wait: 1.4 }]),
      { say: 'brix', t: '(Später. Die anderen helfen beim Tauen. Fern steht neben Brix und sieht in den Schnee.)' },
      { say: 'fern', t: 'Das vorhin. Bewahren und leben.| Das galt auch dir.' },
      { say: 'fern', t: 'Ich weiß nur nicht, warum.' },
    ], castOf('f_tanz', 'f_kind', 'f_braut', 'f_mann'), done()),
  },
  // ---------------------------------------------------------------- Gezeitenherz – Das Licht in der Sturmnacht
  beach: {
    arrive: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Eine graue Küste. Das Meer liegt still wie Blei, keine Welle, kein Vogel. Am Ende der Landzunge: ein Leuchtturm. Ohne Licht.)' },
      { say: 'mira', t: 'Das ist er. Jost hat ihn mir gezeigt, als ich klein war. Von dem kam das Licht. Damals. Das dann ausging.' },
      ...(L ? [
        { say: 'brix', t: '(Die Tür steht offen. Drinnen: umgeworfene Stühle, eine leere Flasche, eine Spur aus grauem Staub zur Tür hinaus.)' },
        { say: 'volt', t: 'Hier war jemand. Und ist nicht mehr hier.' },
        { say: 'brix', t: '(Auf dem Tisch: ein Logbuch, die Seiten herausgerissen. Eine einzige Seite liegt unter dem Stuhl.)' },
        { say: 'logbuch', t: '„…der nette Herr gab mir zehn Goldstücke. Nur eine Nacht, sagte er. Nur das Licht aus.“' },
        { say: 'logbuch', t: '„Am Morgen kam er mit Decken und Brot. Er nahm die Waisen mit. Auch den kleinen Fischerjungen mit dem blauen Kn…“' },
        { say: 'brix', t: '(Dort ist die Seite abgerissen.)' },
        { say: 'mira', t: 'Blauer Knoten.| (Mira dreht ihren eigenen Knoten am Handgelenk.)' },
        { say: 'mira', t: 'Weiter. Da steht nicht weiter. [s]WARUM STEHT DA NICHT WEITER?![/s]' },
        { say: 'fern', t: 'Der Kult hat den Rest.' },
        { say: 'mira', t: 'Dann holen wir ihn uns.' },
      ] : [
        { walk: 'henne', to: 'brix', near: 1.6 },
        { say: 'henne', t: 'Wer da? Wenn ihr vom Kult seid: Ich hab nichts mehr. Wenn ihr nicht vom Kult seid: Ich hab auch nichts mehr. Aber Schnaps.' },
        { say: 'henne', t: 'Henne. Wärterin. War Wärterin. Jetzt bin ich nur noch alt.' },
        { say: 'mira', t: 'Vor neun Jahren. Die Sturmnacht. Warum ging das Licht aus?' },
        { say: 'brix', t: '(Henne sieht weg.)' },
        { say: 'henne', t: 'Sturm. Wind. Die Lampe war alt.' },
        { say: 'mira', t: 'Mein Bruder war auf dem Boot. [g]Taro[/g]. Neun Jahre alt.' },
        { say: 'brix', t: '(Die Flasche in Hennes Hand zittert.)' },
        { say: 'henne', t: '…Geht. Bitte. Draußen in der Bucht ist ein Krake. Seit die Kutten hier waren. Geht, bevor er euch holt.' },
        { say: 'volt', t: 'Ich glaube, sie will, dass wir bleiben. So redet nur jemand, der was loswerden will.' },
        { say: 'henne', t: 'Wenn ihr das Feuer wieder anzünden wollt: Glocken im Vorhof. Die Wracks am Strand zeigen, wohin das Licht muss. Damals… ach. Macht doch, was ihr wollt.' },
      ]),
    ], castOf('henne'), done()),
    puzzle: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Das Leuchtfeuer flammt auf. Das Licht fällt genau auf die Felsen, an denen damals die Schiffe zerbrachen.)' },
      ...(L ? [] : [{ say: 'henne', t: 'Genau da. Genau da sind sie… Ich hab jede Nacht davon geträumt.' }]),
      { shake: 0.5 }, { say: 'brix', t: '(Das Meer hebt sich. Aus dem Grau steigt ein Arm, dick wie ein Mast. Dann noch einer.)' },
      { say: 'mira', t: 'Komm nur. KOMM NUR! Ich hab neun Jahre auf jemanden gewartet, den ich anschreien kann!' },
    ], castOf('henne'), done()),
    guard: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Der Krake sinkt zurück ins Meer. Und das Meer bekommt wieder Wellen. Kleine, freche Wellen.)' },
      ...(L ? [
        { say: 'mira', t: 'Ich finde ihn trotzdem. Mit oder ohne Buch. Hört ihr? MIT ODER OHNE BUCH!' },
        { say: 'volt', t: 'Wir hören. Die Fische hören. Die Fische im nächsten Meer hören.' },
      ] : [
        { say: 'henne', t: 'Ich muss euch was zeigen. Ich hab es aufgeschrieben. Damals. Ich hab alles aufgeschrieben, weil ich dachte, irgendwann fragt einer.' },
        { say: 'logbuch', t: '„Sturmnacht. Der nette Herr gab mir zehn Goldstücke. Nur das Licht aus, sagte er, nur eine Nacht. Ich hatte Schulden. Ich habe es getan.“' },
        { say: 'logbuch', t: '„Am Morgen kam er mit Decken und Brot. Die Küste hat ihn geliebt. Er nahm die Waisen mit. Auch den kleinen Fischerjungen mit dem blauen Knoten. Er sagte: Ich kümmere mich.“' },
        { say: 'logbuch', t: '„Der Junge hat gelebt. Er hat geweint und nach seiner Schwester gerufen.“' },
        { say: 'brix', t: '(Mira liest es. Einmal. Zweimal.)' },
        { say: 'mira', t: 'Er… lebt. Er hat gelebt. Er hat nach mir [g]gerufen[/g].' },
        { say: 'brix', t: '(Mira lacht. Und weint. Beides gleichzeitig, sehr laut.)' },
        { walk: 'mira', to: 'henne', near: 1.2 },
        { say: 'mira', t: 'Du hast ihn mir weggenommen. Und du hast es aufgeschrieben.| …Danke.' },
        { say: 'henne', t: 'Du müsstest mich hassen.' },
        { say: 'mira', t: 'Morgen vielleicht. Heute nicht. Heute lebt er.' },
        { say: 'volt', t: '(Volt wischt sich übers Gesicht.) Sand. Überall Sand hier. Furchtbar.' },
      ]),
    ], castOf('henne'), done()),
    heal: (c, g, H, L) => run(c, [
      ...memo('Ein Pinsel malt das Meer. Er malt es zu ruhig, zu glatt, zu ordentlich.',
        'Die Wasserstimme wirft dir eine Welle ins Gesicht. Du prustest. Und alle drei lachen, bis der Himmel Wolken bekommt, weil keiner mehr aufpasst.'),
      ...mates(...ALL),
      { say: 'mira', t: 'Brix. Wenn wir den Kult finden, finden wir Taro. Versprich mir, dass wir ihn finden.' },
      { ch: ['Versprochen.', 'Ich versuche es.'], key: 'w_taro' },
      { if: ['w_taro', 0], say: 'mira', t: 'Gut. Ich halt dich dran fest. Am Arm. Mit beiden Händen. Ha!' },
      { if: ['w_taro', 1], say: 'mira', t: 'Versuchen. Ehrlich. Das ist besser als versprochen. Versprochen hat mir der nette Mann auch mal was.' },
    ], castOf('henne'), done()),
  },
  // ---------------------------------------------------------------- Geisterherz – Die Stimmen unter der Rinde
  mystic: {
    arrive: (c, g, H, L) => { const p = G.player; run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Ein Baum, so groß, dass sein Schatten ein eigenes Wetter hat. Zwischen seinen Wurzeln flackern Gestalten aus blassem Licht. Sie flüstern. Hunderte.)' },
      { spawn: 'e1', look: ['story_c', 12, 13], at: [p.x + 3, p.y - 2], name: 'Echo', dir: -1 },
      { bark: 'e1', t: '…hast du die Ziege gefüttert…' }, { wait: 1.2 },
      { bark: 'e1', t: '…nur noch ein Lied, dann geh ich…' }, { wait: 1.2 },
      { say: 'fern', t: 'Die Toten. Alle Toten der Welt, sagen die Alten. Der Baum bewahrt ihre Echos.' },
      { say: 'volt', t: 'Toll. Ein Friedhof, der redet. Genau das hat mir gefehlt.' },
      { say: 'brix', t: '(An den Wurzeln stecken graue Dornen, wie Zapfhähne in einem Fass. Mit jedem Tropfen werden die Stimmen leiser.)' },
      ...(L ? [{ say: 'echo', t: 'Ihr seid spät. Viele sind schon gegangen. Für immer, diesmal. Hört wenigstens die, die noch da sind.' }]
        : [{ say: 'echo', t: 'Ihr hört uns? Endlich hört uns einer. Wir verblassen. Hört uns zu, bevor wir weg sind.' }]),
      { say: 'echo', t: 'Unsere Sätze liegen durcheinander, wie Blätter nach dem Sturm. Setzt sie zusammen, an den Runen. Dann wissen wir wieder, wer wir waren.' },
      { remove: 'e1' },
    ], {}, done()); },
    puzzle: (c, g, H, L) => { const p = G.player, beach = ((F().a2Ord || []).includes('beach') && F()['hheal:' + heart('beach')?.id]) || F().gfM4; run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Die Runen leuchten. Die Echos werden heller, und für einen Moment sind sie fast Menschen.)' },
      { spawn: 'va', look: ['story_c', 8, 9], at: [p.x + 3, p.y - 1], name: 'Echo', dir: -1 },
      { emote: 'volt', e: '!' },
      { say: 'vater', t: 'Volt? Bist du das? Du bist groß geworden. Und dünn. Isst du genug?' },
      { say: 'volt', t: 'Papa. Ich… ich war nicht da. Ich war in einer Kneipe. Für Trinkgeld. Ich…' },
      { say: 'vater', t: 'Ich weiß. Ich hab dich trotzdem gehört. Bis in den Schlaf.' },
      { say: 'vater', t: 'Spiel die Orgel wieder. Nicht für mich.| Für die, die noch da sind.' },
      { say: 'brix', t: '(Volt macht keinen Witz. Er nickt nur. Immer wieder.)' },
      { remove: 'va' },
      { say: 'mira', t: 'Ich… ich muss das fragen. Ist [g]Taro[/g] bei euch? Ein Fischerjunge. Blauer Knoten.' },
      { say: 'echo', t: 'Er ist nicht bei uns.' },
      ...(beach ? [{ say: 'mira', t: 'Ich weiß! Ich weiß es! Ha! Er lebt! Das hab ich jetzt schriftlich UND von Geistern!' }]
        : [{ say: 'mira', t: 'Nicht bei euch. Nicht… tot?| Er lebt? Er LEBT?' }, { say: 'brix', t: '(Zum ersten Mal seit neun Jahren hat Mira echte Hoffnung. Man sieht es. Sie leuchtet fast heller als die Echos.)' }]),
      { say: 'fern', t: 'Und mein Dorf. Die mit Cydan gegangen sind.' },
      { say: 'echo', t: 'Nicht tot.| Aber grau.' },
      { say: 'fern', t: '…Grau kann man heilen. Das hab ich gelernt.' },
      { spawn: 'e2', look: ['story_c', 12, 13], at: [p.x - 2, p.y - 2], name: 'Erster Mensch' },
      { say: 'echo', t: 'Maler! Da bist du ja! Hahaha! Malst du uns diesmal die Füße fertig?' },
      { bark: 'e2', t: 'Hahaha! Die Füße!' }, { wait: 1.2 },
      { say: 'volt', t: 'Geistergerede. Die verwechseln alle mit irgendwem. Ehrlich, wer ist denn dieser Maler, dass ihn alle vermissen?' },
      { say: 'mira', t: 'Vielleicht sieht Brix einfach aus wie jeder. So ein Allerweltsgesicht. Ha!' },
      { say: 'brix', t: '(Brix sieht auf seine Füße. Sie sind fertig gemalt. Natürlich sind sie das.)' },
      { remove: 'e2' },
      { shake: 0.4 }, { say: 'brix', t: '(Zwischen den Wurzeln steht jemand auf. Eine Rüstung aus Schatten, mit einer Krone aus violettem Feuer. Sie trinkt das Licht der Echos.)' },
    ], {}, done()); },
    guard: (c, g, H, L) => run(c, [
      ...mates(...ALL),
      { say: 'brix', t: '(Der Schattenritter zerfällt zu Staub, der glitzert wie Sterne. Die Echos atmen auf, falls Echos atmen können.)' },
      { say: 'echo', t: 'Danke. Wir können wieder flüstern. Mehr wollten wir nie.' },
      { say: 'volt', t: 'Mein Vater hat „Isst du genug?“ gefragt. Von allem, was man sagen kann, wenn man tot ist.| Typisch. Typisch Papa.' },
    ], {}, done()),
    heal: (c, g, H, L) => run(c, [
      { fade: 1 }, { mood: 'nacht' }, { wait: 0.6 }, { paint: 3 },
      { say: 'erinnerung', t: 'Ein Feuer in der Nacht. Drei sitzen darum. Eine kühle Gestalt, eine heiße. Und du.' },
      { say: 'erinnerung', t: 'Die heiße erzählt etwas und verbrennt sich dabei an ihrem eigenen Arm. Die kühle prustet Wasser vor Lachen. Du lachst so sehr, dass dir der Pinsel aus der Hand fällt.' },
      { say: 'erinnerung', t: 'Niemand weiß mehr, worüber ihr gelacht habt. Nur [g]dass[/g].| Es ist das einzige glückliche Bild.' },
      { paint: null }, { fade: 0 }, { mood: 'wiese' },
      ...mates(...ALL),
      { say: 'mira', t: 'Brix. Du weinst ja.' },
      { ch: ['Rauch. Vom Feuer.', 'Ich weiß nicht, warum.'], key: 'w_geist' },
      { if: ['w_geist', 0], say: 'mira', t: 'Hier ist kein Feuer, Brix.' },
      { if: ['w_geist', 1], say: 'mira', t: 'Dann weinen wir mit. Volt fängt schon an. Volt, hör auf. Doch, du fängst an.' },
      { say: 'volt', t: 'Tu ich nicht. Ich bin allergisch. Gegen Bäume. Gegen große Bäume. Gegen Geisterbäume ganz besonders.' },
    ], {}, done()),
  },
};

// ------------------------------------------------------------------ Zwischenstücke
const INTER = {
  // Z1 „Der nette Nachbar“: Ansels Brief, dann Zettel in der nächsten Stadt
  w1l: () => run(1, [
    ...mates(...ALL),
    { emote: 'brix', e: '♪' }, { say: 'brix', t: '(Pips. Er landet auf Brix’ Kopf, nicht auf der Schulter. Das hat er noch nie gemacht.)' },
    { say: 'brief', t: 'Lieber Brix,| der freundliche Herr ist zurück. Er hat das Schuldach diesmal ganz neu gedeckt. Er wusste, dass Lio Angst vor Gewitter hat. Lio hat es ihm nicht erzählt. Ich auch nicht.' },
    { say: 'brief', t: 'In den Dörfern ringsum hängen Zettel. Ich habe einen abgerissen und lege ihn bei. Bitte erschrick nicht. Und bitte geh nicht in Städte, ohne dass dich jemand kennt.| Ansel' },
    { say: 'volt', t: 'Ein Zettel? Zeig her. Ist es ein Steckbrief? Ich wollte immer mal auf einem Steckbrief sein. Mit Belohnung!' },
    { say: 'fern', t: 'Lass uns in die nächste Stadt gehen. Ich will sehen, was die Leute glauben.' },
  ], {}, done()),
  w1m: T => run(1, [
    ...mates(...ALL),
    { say: 'brix', t: '(' + T.name + '. An jeder Wand, an jedem Brunnen, an jeder Tür: derselbe Zettel.)' },
    { say: 'menge', t: '[g]„Habt ihr diesen Jungen gesehen? Wo er war, werden die Herzen grau. Meldet ihn dem freundlichen Herrn.“[/g]' },
    { say: 'brix', t: '(Darunter ein Bild. Ein Junge mit großen Augen und einem Fleck Farbe an der Wange. Es sieht ihm ähnlich. Sehr ähnlich.)' },
    { spawn: 'h1', look: NPCLOOK.trader, at: [G.player.x + 3, G.player.y - 1], name: 'Händlerin', dir: -1 },
    { spawn: 'h2', look: NPCLOOK.farmer, at: [G.player.x - 3, G.player.y - 1], name: 'Bauer' },
    { bark: 'h1', t: 'Ist er das? Das ist er doch…' }, { wait: 1.3 },
    { bark: 'h2', t: 'Wo er war, werden die Herzen grau. Stimmt ja auch. Der Kult war überall, wo er war.' }, { wait: 1.6 },
    { say: 'haendler', t: 'Für dich hab ich nichts. Geh weiter. Bitte. Ich hab Kinder.' },
    { remove: 'h1' }, { remove: 'h2' },
    { say: 'volt', t: 'Gutes Bild von dir. Die Nase stimmt nicht. Die Nase ist viel zu hübsch. Wer hat das gemalt?' },
    { say: 'fern', t: 'Das ist nicht lustig, Volt.' },
    { say: 'volt', t: 'Ich weiß. Deswegen mach ich ja einen Witz drüber.' },
    { say: 'fern', t: 'Es stimmt halb. Das ist das Schlimme. Der Kult folgt uns. Wo wir waren, waren die Kutten auch.| Halb wahr ist schlimmer als gelogen. Gegen gelogen kann man was sagen.' },
    { say: 'mira', t: 'Und der freundliche Herr hängt die Zettel auf. Natürlich. Wer sonst.' },
    { say: 'fern', t: 'Dann hängen wir auch was auf. Ein Brett. Alles, was er angeblich Gutes getan hat. Und daneben, was wirklich passiert ist.' },
    { say: 'volt', t: 'Mit roten Fäden? Ich wollte schon immer ein Brett mit roten Fäden.' },
    { say: 'mira', t: 'In den Städten hier erzählen sie Geschichten über ihn. Ein Dach, ein Brunnen, eine Schule. Hören wir hin. Wer Beweise hat, dem glauben die Leute irgendwann.' },
    { do: () => caseStart() },
  ], {}, done()),
  // Z2 „Krieg“: Brix schläft ein, die spielbare Rückblende (js/rueckblende.js, Paket 1), dann wacht er schreiend auf
  w2l: () => run(2, [
    { fade: 1 }, { do: () => setHour(22) }, { mood: 'nacht' }, { fade: 0 },
    ...mates(...ALL),
    { say: 'brix', t: '(Ein Lager unter freiem Himmel. Volt schnarcht in Moll. Brix schläft ein.)' },
    { fade: 1 }, { mood: 'boss' }, { wait: 0.6 }, { paint: 2 }, { wait: 1.4 }, { paint: null },
  ], {}, () => { if (!startMemory('krieg', krieg2)) krieg2(); }),
  // „Das Zeichen des Fremden“: Cydan wird zum Propheten, die ersten Orte schließen die Tore
  w2m: T => run(2, [
    ...mates(...ALL),
    { say: 'brix', t: '(Vor ' + T.name + ': das Tor ist zu. Davor eine Wache, und auf dem Platz dahinter hört man eine Stimme, laut und ruhig zugleich.)' },
    { spawn: 'wa', look: NPCLOOK.guard, at: [G.player.x + 2, G.player.y - 1], name: 'Torwache', dir: -1 },
    { say: 'wache', t: 'Halt. Tor zu. Befehl vom Propheten. Keine Fremden mehr. Schon gar nicht…| …du.' },
    { say: 'prediger', t: '[g]…und am Waldrand des Lichtungshains lag ein Fleck. Ein Fleck aus Farbe, wo keine Farbe sein dürfte. Ein MAL! Das Mal des Fremden![/g]' },
    { say: 'prediger', t: '[g]Und aus dem Mal stieg ein Junge. Er hat keinen Namen, er hat keine Eltern. Wo er hingeht, wird es grau. So spricht der Prophet Cydan![/g]' },
    { say: 'menge', t: 'So spricht er! So spricht er!' },
    { say: 'volt', t: 'Prophet. Er war mal Händler. Dann Wohltäter. Jetzt Prophet. Was kommt als Nächstes? Gott?' },
    { say: 'fern', t: 'Sag das nicht zu laut. Sonst hört er es und hält es für eine gute Idee.' },
    { say: 'mira', t: 'Wir kommen hier nicht rein. Und ehrlich… ich will auch nicht.' },
    { remove: 'wa' },
  ], {}, done()),
  // Pips kommt ohne Brief
  w3l: () => run(3, [
    ...mates(...ALL),
    { say: 'brix', t: '(Pips. Er landet. An seinem Bein: kein Brief. Nur ein Faden. Und an dem Faden eine graue Feder, die nicht von ihm ist.)' },
    { say: 'mira', t: 'Kein Brief?' },
    { say: 'volt', t: 'Vielleicht hatte Ansel nur keine Zeit. Alte Leute haben viel zu tun. Kreuzworträtsel. Und…| …Ich hör schon auf.' },
    { say: 'fern', t: 'Alle reden. Überall reden sie von einer Rede. In der größten Stadt. Der Prophet spricht zu allen. Alle gehen hin.' },
    { say: 'mira', t: 'Dann gehen wir auch hin. In der Menge sieht uns keiner. Ich will hören, was er sagt. Einmal. Mit meinen eigenen Ohren.' },
  ], {}, done()),
  // Z3 „Die Wahrheit als Waffe“: die Rede, die Gruppe zerbricht, Brix flieht allein
  w3m: T => { const p = G.player, cx = T.c[0], cy = T.c[1], ring = (k, n) => [cx + Math.cos(k / n * 6.283) * 4.5, cy + 2 + Math.sin(k / n * 6.283) * 2.5]; run(3, [
    { do: () => { const s = spotNear(Math.round(cx), Math.round(cy) + 6, 0, 4); if (s) { p.x = s[0] + 0.5; p.y = s[1] + 0.5; } } },
    ...mates(...ALL),
    { say: 'brix', t: '(' + T.name + '. Der Platz ist voll. Hunderte Menschen, Schulter an Schulter. Viele tragen graue Bänder. Alle sehen nach vorn.)' },
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ spawn: 'm' + k, look: k % 3 === 0 ? ['story_d', 10, 11] : [NPCLOOK.baker, NPCLOOK.farmer, NPCLOOK.trader, NPCLOOK.fisher][k % 4], at: ring(k, 8), name: 'Bürger' })),
    { spawn: 'nele2', look: NPCLOOK.kid, at: [cx + 3, cy + 4.5], name: 'Nele' }, { spawn: 'jost2', look: NPCLOOK.fisher, at: [cx + 4, cy + 4.5], name: 'Jost' },
    { spawn: 'cyd', look: ['story_b', 0, 1], at: [cx + 0.5, cy - 1.5], name: 'Cydan' },
    { cam: [cx + 0.5, cy], t: 1.4 },
    { say: 'prophet', t: 'Ihr kennt mich. Ich habe eure Dächer geflickt. Eure Brunnen. Ich habe eure Kinder beim Namen gerufen.' },
    { say: 'prophet', t: 'Heute sage ich euch die Wahrheit. Auch wenn sie wehtut. Gerade weil sie wehtut.' },
    { say: 'prophet', t: 'Es gab einen, der diese Welt gemalt hat. Ihr nennt ihn den [g]Maler[/g]. Er hat euch gemacht. Und dann?| Dann hat er euch [s]verlassen[/s].' },
    { say: 'prophet', t: 'Er ließ eure Welt unfertig. Seht euch die Skizzenländer an! Er ließ eure Götter sterben, den Kühlen und den Heißen. Er stand daneben und hat zugesehen.' },
    { say: 'prophet', t: 'Und jetzt kommt er zurück. Als Junge. Mit großen Augen. Er tut, als wäre er einer von euch.' },
    { face: 'cyd', to: 'brix' }, { emote: 'cyd', e: '♪' },
    { say: 'prophet', t: 'Nicht wahr, Brix?| …Oder soll ich sagen: [g]Maler[/g]?' },
    { shake: 0.3 }, { say: 'menge', t: '…!' },
    { say: 'brix', t: '(Brix will widersprechen. Aber die Bilder sind da. Die Hand. Der Pinsel. Das Eis über den Gesichtern. Der Wächter, der gewartet hat. Die Wand, die nicht stand.)' },
    { ch: ['Das ist nicht wahr!', 'Ich… weiß es nicht.', '(schweigen)'], key: 'w_rede' },
    { if: ['w_rede', 0], say: 'prophet', t: 'Nicht wahr? Dann sag ihnen, wer du bist. Sag ihnen, woher du kommst.| …Nein? Er kann es nicht. Seht ihr? Er kann es nicht.' },
    { if: ['w_rede', 1], say: 'prophet', t: 'Er weiß es nicht. Hört ihr? Er weiß nicht einmal, wen er verlassen hat.' },
    { if: ['w_rede', 2], say: 'prophet', t: 'Er schweigt. Er schweigt, wie er damals geschwiegen hat, als eure Götter fielen.' },
    { say: 'nele', t: 'Mira! [s]Mira![/s] Komm weg von ihm! Der nette Herr sagt, er hält dich fest! Er hat dich verzaubert!' },
    { say: 'jost', t: 'Mira. Komm nach Hause. Bitte.' },
    { say: 'prophet', t: 'Seht ihr, wie sie ihn ansehen, seine Freunde? Sie wussten es nicht. Er hat auch sie belogen.' },
    { say: 'brix', t: '(Mira sieht Brix an. Volt sieht Brix an. Fern sieht Brix nicht an. Sie sieht auf den Boden, als hätte sie es schon die ganze Zeit gewusst.)' },
    { say: 'mira', t: 'Ich… ich brauch einen Moment.| Einen langen.' },
    { walk: 'mira', to: [cx + 4, cy + 4.5], near: 0.8, nowait: 1 }, { wait: 1 },
    { say: 'brix', t: '(Volt öffnet den Mund. Es kommt kein Witz. Zum ersten Mal kommt einfach kein Witz.)' },
    { walk: 'volt', to: [p.x - 9, p.y + 3], near: 0.8, nowait: 1 }, { wait: 1 },
    { say: 'brix', t: '(Fern dreht sich um und geht. Wortlos. In Richtung Wald.)' },
    { walk: 'fern', to: [p.x + 9, p.y + 4], near: 0.8, nowait: 1 }, { wait: 1.2 },
    { say: 'menge', t: '[s]Farbdieb![/s]' }, { say: 'menge', t: 'Er hat sie sterben lassen!' }, { say: 'menge', t: '[s]VERRÄTER![/s]' },
    { shake: 0.6 }, { sfx: 'hit' },
    { say: 'brix', t: '(Ein Stein trifft Brix an der Schulter. Dann noch einer.| Brix rennt.)' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.8 },
    { do: () => { const s = spotNear(Math.round(cx) + 40, Math.round(cy) + 30, 0, 12) || spotNear(Math.round(cx) - 40, Math.round(cy) + 30, 0, 12); if (s) { p.x = s[0] + 0.5; p.y = s[1] + 0.5; R.cam.x = p.x * TS; R.cam.y = p.y * TS; } setHour(22); } },
    { remove: 'mira' }, { remove: 'volt' }, { remove: 'fern' },
    { fade: 0 },
    { say: 'brix', t: '(Nacht. Ein Feld irgendwo. Brix ist allein. Kein Lachen. Keine Witze. Keine Schleuder, die im Dunkeln klickt.)' },
    { say: 'brix', t: '(Über ihm, im Himmel, der Riss. Er ist breiter geworden.)' },
  ], {}, () => { F().a2Left = ALL.filter(inParty); G.party = G.party.filter(q => q.id === 'brix'); G.act = 0; UI.refresh?.(); UI.banner?.('Ende von Akt II', 'Die Wahrheit als Waffe', null); questEvent('scene', 'w3m'); }); },
};
