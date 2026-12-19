// Akt III „Die Übermalung“ und Epilog (12.12.2026, docs/GESCHICHTE.md Abschnitt 8 und 9). Ziel: 5 bis 6 Stunden, die ganze Geschichte 12 bis 20.
//   Kapitel 1 „Allein“: Brix ohne Gefährten, Steckbriefe, Graue Jäger, das eigene Dorf schließt das Tor, Ansels Brief kommt trotzdem.
//   Kapitel 2 „Die Gefährten“: Mira am See, Volt an der Orgel, Fern im Kultlager – Reihenfolge frei. Dann ein Feuer für vier.
//   Kapitel 3 „Die sich erinnern“: drei Menschen aus Akt II besuchen, die Brix noch glauben. Jeder weiß ein Stück vom Weg.
//   Kapitel 4 „Die Übermalung“: Glutherz auf dem Schlachtfeld, Kultfestung, Kiros letztes Duell, das Ritual, Kiros Tod,
//     die Rückblende „Die Trauer“, die Versuchung, Cydan in drei Gestalten, der Fremde.
//   Epilog „Farbe“: Kiros Grab, das nachgeholte Fest, Ansel am Waldrand, Abspann, Ausblick (Haken für DLC).
// Quests: b1–b9 (Kapitel 1–3), u1–u11 (Kapitel 4), x1–x4 (Epilog). Zustand in G.flags.a3*.
// Bilder: a3_kult/a3_welt (Requisiten als DECO in data.js), a3_fig (Figuren), a3_bild (Gemälde, Szenenschritt paint), fin_* (Finale).
import { G, UI, questEvent, addHero, dirWord } from './game.js';
import { R } from './render.js';
import { MOBS, BOSSES, Mob, Npc, NPCLOOK, Bits, Anim, Txt, Fall } from './entities.js';
import { QUESTS } from './story.js';
import { citiesNear } from './cities.js';
import { setB, regionLv } from './world.js';
import { DECO } from './data.js';
import { HEARTS } from './hearts.js';
import { sceneOn, SPK } from './scene.js';
import { sfx, setMood } from './audio.js';
import { dist } from './util.js';
import { spotNear, castOf, runScene, fleeHit, endDuel } from './prolog.js';
import { startMemory } from './rueckblende.js';
import { mates, cityList } from './akt1.js';
import { A2 } from './akt2.js';
import { bossDmgMult } from './bosses.js';
import { voltFest } from './gefaehrten.js';
import { caseShow, caseEpilog, whCount } from './wohltaten.js';
import { kpGrave } from './kirospur.js';

SPK.uebermaler = { n: 'Cydan', c: '#a88ad0', look: ['a3_fig', 2] };
SPK.fremder = { n: '…', c: '#8a7aa8', look: null };
SPK.jaeger = { n: 'Grauer Jäger', c: '#7a86a0', look: ['a3_fig', 14] };
SPK.kind3 = { n: 'Kind', c: '#f0a0c0', look: ['a3_fig', 12] };
SPK.kultist = { n: 'Junger Kultist', c: '#8a8496', look: ['a3_fig', 10] };
SPK.gemalt = { n: 'Kiro', c: '#d8d0ff', look: ['a3_fig', 8] };
SPK.grau = { n: 'Ein Grauer', c: '#a8a4b0', look: ['story_a', 10] };

const F = () => G.flags;
const CAP = { 5: 'AKT III · ALLEIN', 6: 'AKT III · DIE GEFÄHRTEN', 7: 'AKT III · DIE SICH ERINNERN', 8: 'AKT III · DIE ÜBERMALUNG', 9: 'EPILOG · FARBE' };
const ALL = ['mira', 'volt', 'fern'];
const inParty = id => G.party.some(p => p.id === id);
const setHour = (h, nextDay) => { G.time = Math.floor(G.time) + (nextDay ? 1 : 0) + h / 24; if (nextDay) G.day++; };
const npc = sid => G.npcs.find(n => n.sid === sid);
const drop = sid => { const i = G.npcs.findIndex(n => n.sid === sid); if (i >= 0) G.npcs.splice(i, 1); };
const ctr = c => c.wp ? [c.wp[0] + 0.5, c.wp[1] + 0.5] : [c.x0 + c.w / 2, c.y0 + c.h / 2];
// gibt nur dann etwas zurück, wenn die Szene wirklich startet (sonst läuft gerade noch eine andere): Merker erst danach setzen
const run = (steps, actors, then) => { const q = QUESTS[G.qi]; return runScene(steps, actors || {}, then, { cap: CAP[q?.ch] || CAP[8] }); };
const done = id => () => questEvent('scene', id);
const near = (at, r) => at && dist(at[0], at[1], G.player.x, G.player.y) < r;
const where = at => dirWord(at[0] - G.player.x, at[1] - G.player.y) + ', ' + Math.round(dist(at[0], at[1], G.player.x, G.player.y)) + ' Felder';
const storyLv = d => 12 + d;
const lvAt = (x, y, d) => Math.min(storyLv(d), Math.max(8, regionLv(Math.round(x), Math.round(y)) + 1));

// ------------------------------------------------------------------ Gegner, Duelle, Bosse
MOBS.greyhunter = { n: 'Grauer Jäger', sheet: 'a3_fig', idle: 14, walk: 15, beh: 'melee', hp: 60, atk: 9, sc: 0.62, xp: 40, drops: [['bread', 0, 1]] };
BOSSES.kiro6 = { n: 'Kiro', sheet: 'story_b', cell: 10, anim: 'fin_kiro', hp: 480, atk: 22, def: 8, el: 2, sc: 0.64, light: '#b6f', drops: [], pat: ['void', 'charge'], hit: fleeHit(m => kiro6Out(m)) };
BOSSES.cydan1 = { n: 'Cydan, der Nachbar', sheet: 'story_a', cell: 4, anim: 'fin_cydan1', hp: 700, atk: 24, def: 10, el: 2, sc: 0.62, drops: [], pat: ['void', 'nova'], hit: cydHit(1) };
BOSSES.cydan2 = { n: 'Cydan, der Prophet', sheet: 'story_b', cell: 0, anim: 'fin_cydan2', hp: 800, atk: 26, def: 10, el: 2, sc: 0.66, drops: [], pat: ['paint', 'spiral'], hit: cydHit(2) };
BOSSES.cydan3 = { n: 'Das Nichts', sheet: 'story_a', cell: 6, anim: 'fin_cydan3', hp: 1100, atk: 30, def: 12, el: 2, sc: 0.95, drops: [], pat: ['quake', 'slam'], hit: cydHit(3) };

function foe(kind, x, y, lv, tag) { const s = spotNear(Math.round(x), Math.round(y), 0, 4); if (!s) return null; const m = new Mob(kind, s[0] + 0.5, s[1] + 0.5, lv); m.anger = true; m.a3 = tag; G.mobs.push(m); return m; }
const alive = tag => G.mobs.filter(o => o.a3 === tag && !o.dead && o.hp > 0).length;
function wave(tag, kind, n, at, lv) { for (let i = 0; i < n; i++) { const a = i / n * 6.283; foe(kind, at[0] + Math.cos(a) * 4, at[1] + Math.sin(a) * 3, lv, tag); } }
function startBoss(kind, x, y, lv) {
  const m = new Mob(kind, x, y, lv); Object.assign(m, { anger: true, awake: 1, ph: 0, si: 0, q: [], cd: 1.6 });
  // Paket 6: sabotierte Pumpen schwächen Cydans Gestalten um ein Sechstel
  if (/^cydan/.test(kind) && F().kfPumps) { m.max = Math.round(m.max * 0.85); m.hp = Math.min(m.hp, m.max); }
  G.mobs.push(m); G.bossStart(m); setMood('boss'); return m;
}
// Cydan: jede Gestalt fällt bei 1 Leben nicht, sie bricht – und die nächste steigt aus ihr heraus
function cydHit(n) {
  return function (m, dmg, o, G) {
    if (m.fled) return; const k = bossDmgMult(m, o); if (!k) { G.fx.push(new Txt(m.x, m.y - 1.6, '…', '#c8c0ff')); return; }
    const d = Math.max(1, Math.round(dmg * k * (o.crit ? 1.8 : 1))); m.hp -= d; m.flash = 0.12;
    G.fx.push(new Txt(m.x, m.y - 1.6, d, o.crit ? '#ffd34a' : '#ffffff', !!o.crit)); sfx(o.crit ? 'crit' : 'hit'); UI.bossBar?.(m);
    if (m.hp <= 1) { m.hp = 1; m.fled = 1; setTimeout(() => cydFall(n, m), 60); }
  };
}
const bigFx = (row, x, y, sc = 1.2, dur = 1) => G.fx.push(new Anim('fin_fx', row * 4, x, y, { sc, dur }));

// ------------------------------------------------------------------ Orte
const home = () => { const sc = citiesNear(0, 0).find(c => c.start); return sc?.wp ? [sc.wp[0] + 0.5, sc.wp[1] + 0.5] : null; };
const homeEdge = () => { const f = F(); return f.prEdge ? [f.prEdge[0] + 0.5, f.prEdge[1] + 0.5] : home(); };
const see = () => { const f = F(); return f.a1See ? [f.a1See[0] + 0.5, f.a1See[1] + 0.5] : f.a1P?.ufer?.c || null; };
function organ() { const H = A2.heart('meadow'); return H ? [H.hx + 0.5, H.hy + 10.5] : F().a1P?.stadt?.c || null; }
function fernVillage() { const P = F().a1P; return P?.fern?.c || (P?.hain ? [P.hain.hx + 0.5, P.hain.hy + 10.5] : null); }
// Kultlager vor Ferns Dorf: freies Stück Land 10–16 Felder vom Dorfplatz
function camp() {
  const f = F(); if (f.a3Camp) return f.a3Camp; const c = fernVillage(); if (!c) return null;
  for (let r = 10; r <= 18; r += 2) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = Math.round(c[0] + Math.cos(a) * r), y = Math.round(c[1] + Math.sin(a) * r); if (roomy(x, y, 3) >= 30) return (f.a3Camp = [x + 0.5, y + 0.5]); }
  const s = spotNear(Math.round(c[0]) + 12, Math.round(c[1]), 0, 8); return s ? (f.a3Camp = [s[0] + 0.5, s[1] + 0.5]) : null;
}
function roomy(x, y, r) { let n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (spotNear(x + dx, y + dy, 0, 0)) n++; return n; }
// Die nächste Siedlung für „Farbdieb“ (nicht die Stadt der Rede, nicht der Lichtungshain)
function town() {
  const f = F(); if (f.a3T) return f.a3T; const p = G.player, cs = cityList(Math.floor(p.x / 240), Math.floor(p.y / 240), 2).filter(c => c.name !== f.a2Tw3m?.name); if (!cs.length) return null;
  const best = cs.reduce((a, b) => dist(...ctr(b), p.x, p.y) < dist(...ctr(a), p.x, p.y) ? b : a); return (f.a3T = { c: ctr(best), name: best.name });
}
// Das Herz des Schlachtfelds: Glutherz, sonst das nächste andere Herz (eine Welt ohne Basalt in Reichweite)
export function field() {
  const f = F(); if (f.a3G && A2.heart(f.a3G)) return { g: f.a3G, H: A2.heart(f.a3G) };
  for (const g of ['basalt', 'desert', 'mystic', 'snow', 'swamp', 'beach', 'meadow', 'forest']) { const H = A2.heart(g); if (H) { f.a3G = g; return { g, H }; } }
  return null;
}
const fore = H => [H.hx + 0.5, H.hy + 10.5];
// Kultfestung: freie Fläche 24–40 Felder vom Herz (für neue Spielstände setzt festung.js den Ort weiter draußen, Paket 6)
export function fort() {
  const f = F(); if (f.a3Fort) return f.a3Fort; const L = field(); if (!L) return null; const { H } = L;
  for (let r = 24; r <= 44; r += 4) for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283, x = Math.round(H.hx + Math.cos(a) * r), y = Math.round(H.hy + 6 + Math.sin(a) * r); if (roomy(x, y, 4) >= 62) return (f.a3Fort = [x + 0.5, y + 0.5]); }
  const s = spotNear(Math.round(H.hx) + 28, Math.round(H.hy) + 8, 0, 12); return (f.a3Fort = s ? [s[0] + 0.5, s[1] + 0.5] : fore(H));
}
// Requisiten fest in die Welt setzen (nur auf freie Felder)
function prop(k, x, y) { const id = DECO[k]; if (!id) return null; const s = spotNear(Math.round(x), Math.round(y), 0, 1); if (!s) return null; setB(0, s[0], s[1], id); return s; }
function buildCamp(c) {
  const [x, y] = c; prop('a3Tent', x - 3, y - 2); prop('a3Tent', x + 3, y - 3); prop('a3Cage', x, y - 3); prop('a3Brazier', x - 1, y + 1); prop('a3Banner', x + 2, y + 1);
  prop('a3Palisade', x - 5, y); prop('a3Palisade', x + 5, y); prop('a3Ink', x + 1, y + 3); prop('a3Crystal', x - 4, y + 3);
}
function buildField(H) {
  const [x, y] = fore(H); prop('a3Ribs', x - 7, y - 3); prop('a3Skull', x + 7, y - 2); prop('a3Spear', x - 4, y + 3); prop('a3Trident', x + 5, y + 4);
  prop('a3Salt', x + 2, y + 6); prop('a3Salt', x - 6, y + 6); prop('a3LavaWave', x - 9, y + 2); prop('a3Ember', x + 9, y + 1); prop('a3Puddle', x + 3, y + 8);
}

// ------------------------------------------------------------------ Gefährten zurückgewinnen
const MATE = {
  mira: { at: see, look: ['hero_mira', 0, 1], txt: 'Mira am See im Uferweiler' },
  volt: { at: organ, look: ['hero_volt', 0, 1], txt: 'Volt an der Blütenorgel' },
  fern: { at: () => camp() || fernVillage(), look: ['hero_fern', 0, 1], txt: 'Fern im Kultlager vor ihrem Dorf' },
};
const back = id => !!(F().a3M || {})[id];
function rejoin(id) { (F().a3M ||= {})[id] = 1; drop('m_' + id); addHero(id, true); UI.banner?.('Wieder dabei', SPK[id].n, 'hero:' + id); sfx('levelup'); }
function stand(id) { const at = MATE[id].at(); if (!at || back(id) || npc('m_' + id) || !near(at, 50)) return; const s = spotNear(Math.round(at[0]), Math.round(at[1]), 0, 5); if (!s) return;
  const n = new Npc({ x: s[0] + 0.5, y: s[1] + 0.5, civ: null, role: 'story', look: MATE[id].look, seed: 7, id2: 'story:m_' + id, name: SPK[id].n, label: SPK[id].n, sid: 'm_' + id }); G.npcs.push(n); }

// ------------------------------------------------------------------ Die sich erinnern (Akt-II-Figuren)
const REM = {
  meadow: { sid: 'rosa', name: 'Rosa', look: NPCLOOK.baker, sp: 'rosa' },
  swamp: { sid: 'oskar', name: 'Oskar', look: ['story_c', 0, 1], sp: 'oskar', ok: () => !A2.late('swamp') },
  desert: { sid: 'sahar', name: 'Sahar', look: NPCLOOK.nomad, sp: 'sahar' },
  snow: { sid: 'ilse', name: 'Ilse', look: ['story_c', 6, 7], sp: 'ilse' },
  beach: { sid: 'henne', name: 'Henne', look: ['story_c', 4, 5], sp: 'henne', ok: () => !A2.late('beach') },
  mystic: { sid: 'echo', name: 'Echo', look: ['story_c', 12, 13], sp: 'echo' },
};
function remList() { return Object.keys(REM).filter(g => A2.heart(g) && (!REM[g].ok || REM[g].ok())); }
const remNeed = () => Math.min(3, remList().length);
const remDone = () => Object.keys(F().a3R || {}).length;
function remAt(g) { const H = A2.heart(g); return H ? [H.hx + 3.5, H.hy + 12.5] : null; }
function remStand(g) { const R0 = REM[g], at = remAt(g), sid = 'r_' + R0.sid; if (!at || (F().a3R || {})[g] || npc(sid) || !near(at, 50)) return;
  const s = spotNear(Math.round(at[0]), Math.round(at[1]), 0, 5); if (!s) return; G.npcs.push(new Npc({ x: s[0] + 0.5, y: s[1] + 0.5, civ: null, role: 'story', look: R0.look, seed: 8, id2: 'story:' + sid, name: R0.name, label: R0.name, sid })); }

// ------------------------------------------------------------------ Questtexte
function qtext(q) {
  const f = F();
  if (q.id === 'b2') { const T = town(); if (T) q.d = 'Geh nach ' + T.name + ' (' + where(T.c) + '). Du brauchst Brot. Und jemanden, der dir noch in die Augen sieht.'; }
  if (q.id === 'b4') { const h = homeEdge(); if (h) q.d = 'Zurück in den Lichtungshain (' + where(h) + '). Dorthin, wo man dir einen Namen gegeben hat.'; }
  if (q.id === 'b6') q.d = ALL.map(id => (back(id) ? '✔ ' : '· ') + MATE[id].txt + (back(id) ? '' : (MATE[id].at() ? ' (' + where(MATE[id].at()) + ')' : ''))).join('\n');
  if (q.id === 'b8') { const L = remList(); q.t = 'Die sich erinnern (' + Math.min(remDone(), remNeed()) + '/' + remNeed() + ')'; q.d = 'Besucht die Menschen aus euren Reisen. Wer euch noch glaubt, weiß vielleicht, wo der Kult sich versteckt.\n' + L.map(g => ((f.a3R || {})[g] ? '✔ ' : '· ') + REM[g].name + ' (' + HEARTS[g].place + ')').join('\n') + (f.whOn ? '\nBeweise auf dem Ermittlungsbrett: ' + whCount() + '/5' + (f.whRing ? ', Kreis geschlossen' : '') : ''); }
  if (/^u[1-4]$/.test(q.id)) { const L = field(); if (L) { const nm = HEARTS[L.g].n; if (q.id === 'u1') q.d = 'Dort, wo die beiden fielen: ' + HEARTS[L.g].place + ' (' + where(fore(L.H)) + '). Das Hauptlager des Kults.'; if (q.id === 'u4') q.t = 'Das ' + nm; } }
}

// ------------------------------------------------------------------ Takt
let tickT = 0, waitT = 3;
export function akt3Tick(dt) {
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.25;
  const q = QUESTS[G.qi]; if (G.L === 0) keepAfter();
  if (!q || q.ch < 5 || q.ch > 9) return; qtext(q);
  if (G.L !== 0) return;
  const wait = () => (waitT -= 0.25) > 0 ? true : (waitT = 3, false);
  const S = STEP[q.id]; if (S) S(wait, F());
}
// Was nach der Geschichte bleibt: Kiros Grab am See
function keepAfter() {
  const f = F(); if (!f.a3Grave) return; const at = see(); if (!at || npc('grab') || !near(at, 40)) return;
  const s = spotNear(Math.round(at[0]) + 2, Math.round(at[1]), 0, 4); if (!s) return;
  G.npcs.push(new Npc({ x: s[0] + 0.5, y: s[1] + 0.5, civ: null, role: 'story', look: ['story_d', 7, 7], seed: 9, id2: 'story:grab', name: 'Kiros Grab', label: 'Kiro · Taro', sid: 'grab' }));
}

const STEP = {
  b1: w => w() || allein(),
  b2: () => { const T = town(); if (!T) return questEvent('scene', 'b2'); if (near(T.c, 26)) farbdieb(T); },
  b3: () => { if (!alive('hunt')) { const p = G.player, n = Math.max(1, 3 - G.qp); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; foe('greyhunter', p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 7, lvAt(p.x, p.y, 0), 'hunt'); } } },
  b4: () => { const h = homeEdge(); if (!h) return questEvent('scene', 'b4'); if (near(h, 10)) zuhause(h); },
  b5: w => w() || brief(),
  b6: (w, f) => {
    for (const id of ALL) stand(id);
    if (ALL.every(back)) return questEvent('scene', 'b6');
    if (!back('mira') && near(see(), 7) && !f.a3MiraW) return miraIn();
    if (f.a3MiraW === 1 && !alive('mira') && near(see(), 30)) return miraOut();
    if (!back('volt') && near(organ(), 9)) return voltIn();
    const c = camp(); if (c && !f.a3CampB && near(c, 45)) { f.a3CampB = 1; buildCamp(c); }
    if (!back('fern') && c && near(c, 11) && !f.a3FernW) return fernIn(c);
    if (!back('fern') && f.a3FernW && !alive('fern') && near(c, 30)) return fernOut(c);
  },
  b7: w => w() || feuer(),
  b8: (w, f) => {
    const L = remList(); for (const g of L) remStand(g);
    if (remDone() >= remNeed()) return questEvent('scene', 'b8');
    for (const g of L) { if ((f.a3R || {})[g]) continue; const n = npc('r_' + REM[g].sid); if (n && near([n.x, n.y], 4)) return erinnern(g, n); }
  },
  b9: w => w() || weg(),
  u1: (w, f) => { const L = field(); if (!L) return; if (!f.a3FieldB && near(fore(L.H), 45)) { f.a3FieldB = 1; buildField(L.H); } guardCap(L.H); if (near(fore(L.H), 22)) schlachtfeld(L); },
  u2: () => { const L = field(); if (L) { guardCap(L.H); if (G.puz[L.H.id]?.solved) elemente(L); } },
  u3: (w, f) => { const L = field(); if (L) { guardCap(L.H); if (f['hguard:' + L.H.id] && near([L.H.hx, L.H.hy], 16)) wurm(L); } },
  u4: (w, f) => { const L = field(); if (L && f['hheal:' + L.H.id]) w() || glutherz(L); },
  // u5, u6 und kf1–kf4: Kultfestung als Dungeon in festung.js
  u5: () => { if (!field()) questEvent('scene', 'u5'); },
  u7: (w, f) => { const c = fort(); if (!c || !near(c, 14)) return; if (!f.a3K) return kiroIn(c); if (!G.mobs.some(o => o.kind === 'kiro6')) startBoss('kiro6', c[0], c[1] - 2, storyLv(2)); },
  u8: w => w() || ritual(),
  u9: w => w() || trauer(),
  u10: w => w() || versuchung(),
  u11: (w, f) => { const c = fort(); if (!c || !near(c, 16) || f.a3End) return; const m = G.mobs.find(o => /^cydan[123]$/.test(o.kind)); if (!m) { if (!f.a3Final) return finalIn(c); if ((f.a3Ph || 1) > 3) return finale([c[0], c[1] - 3]); startBoss('cydan' + (f.a3Ph || 1), c[0], c[1] - 3, storyLv(3)); return; } cydFx(m); },
  x1: w => w() || farbe(),
  x2: () => { const at = see(); if (!at) return questEvent('scene', 'x2'); keepAfter(); if (near(at, 7)) grab(at); },
  x3: () => { const at = organ(); if (!at) return questEvent('scene', 'x3'); if (near(at, 10)) fest(at); },
  x4: () => { const f = F(), at = f.prSpot ? [f.prSpot[0] + 0.5, f.prSpot[1] + 0.5] : home(); if (!at) return questEvent('scene', 'x4'); if (near(at, 5)) heim(at); },
};
function guardCap(H) { const gm = G.mobs.find(m => m.home === 'heart:' + H.id); if (!gm || gm._a3) return; gm._a3 = 1; const lv = Math.min(gm.lv, storyLv(2)), D = gm.D; gm.lv = lv; gm.max = Math.round((D.hp || 20) * (1 + (lv - 1) * 0.22)); gm.hp = gm.max; gm.atk = Math.round((D.atk || 0) * (1 + (lv - 1) * 0.16)); }

// ------------------------------------------------------------------ Questpfeil, Gespräche
export function akt3Target(q) {
  if (G.L !== 0) return null; const f = F(), L = /^u[1-4]$/.test(q.id) ? field() : null;
  if (q.id === 'b2') { const T = town(); return T && { x: T.c[0], y: T.c[1], label: T.name }; }
  if (q.id === 'b3') { const m = G.mobs.find(o => o.a3 === 'hunt'); return m && { x: m.x, y: m.y, label: 'Grauer Jäger' }; }
  if (q.id === 'b4') { const h = homeEdge(); return h && { x: h[0], y: h[1], label: 'Lichtungshain' }; }
  if (q.id === 'b6') { let best = null, bd = 1e9; for (const id of ALL) { if (back(id)) continue; const at = MATE[id].at(); if (!at) continue; const d = dist(at[0], at[1], G.player.x, G.player.y); if (d < bd) { bd = d; best = { x: at[0], y: at[1], label: SPK[id].n }; } } return best; }
  if (q.id === 'b8') { let best = null, bd = 1e9; for (const g of remList()) { if ((f.a3R || {})[g]) continue; const at = remAt(g), d = dist(at[0], at[1], G.player.x, G.player.y); if (d < bd) { bd = d; best = { x: at[0], y: at[1], label: REM[g].name }; } } return best; }
  if (L) { const inner = q.id === 'u3' || q.id === 'u4'; return { x: L.H.hx + 0.5, y: inner ? L.H.hy + 1.5 : L.H.hy + 10.5, label: HEARTS[L.g].place }; }
  if (/^u([5-9]|1[01])$/.test(q.id)) { const c = fort(); return c && { x: c[0], y: c[1], label: 'Kultfestung' }; }
  if (q.id === 'x2') { const at = see(); return at && { x: at[0], y: at[1], label: 'Uferweiler' }; }
  if (q.id === 'x3') { const at = organ(); return at && { x: at[0], y: at[1], label: 'Blütenorgel' }; }
  if (q.id === 'x4') { const at = f.prSpot ? [f.prSpot[0] + 0.5, f.prSpot[1] + 0.5] : home(); return at && { x: at[0], y: at[1], label: 'Der Farbfleck' }; }
  return null;
}
const IDLE = {
  grab: ['(Ein Holzkreuz am See. Daran ein hellblauer Knoten. Jemand hat frische Blumen hingelegt. Jeden Tag frische.)', '(„Taro“ steht darauf. Und darunter, kleiner, mit anderer Hand: „Kiro“.)'],
  m_mira: ['(Mira sieht aufs Wasser. Sie hat dich noch nicht bemerkt.)'], m_volt: ['(Volt sitzt vor der Orgel. Er spielt nicht.)'], m_fern: ['(Fern spannt die Schleuder. Sie zielt auf das Lager.)'],
};
export function akt3Talk(n) {
  const L = IDLE[n.sid]; if (!L) return false; n.ik = ((n.ik ?? -1) + 1) % L.length; runScene([{ say: 'brix', t: L[n.ik] }], { [n.sid]: n }); return true;
}

// ================================================================== Kapitel 1 – Allein
function allein() {
  run([
    { do: () => { setHour(6); G.party = G.party.filter(q => q.id === 'brix'); G.act = 0; UI.refresh?.(); } }, { mood: 'nacht' },
    { say: 'brix', t: '(Morgen. Tau auf dem Gras. Brix wacht auf, weil ihm kalt ist. Niemand hat ihm eine Decke übergelegt.)' },
    { say: 'brix', t: '(Er dreht sich um, um Mira zu wecken. Da ist keine Mira.)' },
    { emote: 'brix', e: '…' },
    { say: 'brix', t: '(Kein Wasser, das ihm den Weg bahnt. Keine Blitze in der Nacht. Keine Ranken, die ihn auffangen. Nur seine eigenen Hände.)' },
    { say: 'brix', t: '(Über ihm hängt der Riss im Himmel. Er ist breiter als gestern. Brix sieht weg. Dann wieder hin.)' },
    { ch: ['Aufstehen.', 'Noch liegen bleiben.'], key: 'b1' },
    { if: ['b1', 1], say: 'brix', t: '(Er bleibt liegen. Eine Wolke zieht über den Riss. Eine Ameise krabbelt über seine Hand und hat es eilig.| Irgendwann steht er trotzdem auf. Ameisen schämen einen.)' },
    { if: ['b1', 0], say: 'brix', t: '(Er steht auf. Das ist schon mal etwas.)' },
    { mood: 'wiese' },
    { say: 'brix', t: '(Der Magen knurrt. In der Nähe liegt eine Siedlung. Brot gibt es überall. Hofft er.)' },
  ], {}, done('b1'));
}
function farbdieb(T) {
  const p = G.player, at = (dx, dy) => [p.x + dx, p.y + dy];
  run([
    { say: 'brix', t: '(' + T.name + '. Am Eingang steht ein Brett. Darauf drei Zettel. Auf allen dreien: sein Gesicht. Mit einem roten Kreuz darüber.)' },
    { spawn: 'brett', look: ['a3_welt', 0, 0], at: at(2.5, -1.5), name: '' },
    { spawn: 'stand', look: ['a3_welt', 6, 6], at: at(-3, -2), name: '' },
    { spawn: 'kind', look: ['a3_fig', 12, 13], at: at(4, 1), name: 'Kind', dir: -1 },
    { spawn: 'h1', look: NPCLOOK.trader, at: at(-2, -1), name: 'Händlerin' },
    { say: 'brix', t: '(Er geht zum Marktstand. Die Händlerin sieht ihn. Und lässt den Laden herunter. Einfach so, mitten am Tag.)' },
    { say: 'haendler', t: 'Geschlossen.| Für dich ist geschlossen. Für immer, wenn’s geht.' },
    { emote: 'kind', e: '!' },
    { say: 'kind3', t: '[s]FARBDIEB![/s] Mama! Da ist der Farbdieb! Der, der die Götter hat sterben lassen!' },
    { pose: 'kind', i: 1 }, { sfx: 'hit' }, { shake: 0.2 },
    { say: 'brix', t: '(Ein Kieselstein trifft ihn an der Stirn. Ein kleiner. Er tut trotzdem weh. Kleine tun manchmal am meisten weh.)' },
    { ch: ['Ich hab niemanden sterben lassen.', '(nichts sagen)'], key: 'b2' },
    { if: ['b2', 0], say: 'kind3', t: 'Hast du doch! Der Prophet hat es gesagt! Und der Prophet lügt nie, weil er uns Brot bringt!' },
    { if: ['b2', 0], say: 'brix', t: '(Das Kind glaubt es. Wirklich. Mit dem ganzen Herzen, das ein Kind hat. Das ist das Schlimmste daran.)' },
    { if: ['b2', 1], say: 'kind3', t: 'Der sagt nix! Der sagt nix, weil er schuldig ist!' },
    { spawn: 'j1', look: ['a3_fig', 14, 15], at: at(9, -3), name: 'Grauer Jäger', dir: -1 },
    { spawn: 'j2', look: ['a3_fig', 14, 15], at: at(-9, 2), name: 'Grauer Jäger' },
    { say: 'jaeger', t: 'Da! Im Namen des Propheten! Der Farbdieb gehört ins Netz!' },
    { walk: 'j1', to: 'brix', near: 3.5, nowait: 1 }, { walk: 'j2', to: 'brix', near: 3.5 },
    { say: 'brix', t: '(Graue Mäntel, blaue Rüstung darunter. Netze. Laternen am helllichten Tag. Sie sehen nicht aus wie Mörder. Sie sehen aus wie Leute, die glauben, das Richtige zu tun.)' },
    { say: 'jaeger', t: 'Gib auf, Junge. Der Prophet ist gnädig. Er nimmt dir nur die Farbe. Es tut gar nicht weh, sagen die, die es hinter sich haben.' },
  ], { }, () => { const s = G.player; for (let i = 0; i < 3; i++) foe('greyhunter', s.x + [3, -3, 0][i], s.y + [-2, 2, 3][i], lvAt(s.x, s.y, 0), 'hunt'); UI.toast?.('Die Grauen Jäger greifen an!'); done('b2')(); });
}
function zuhause(h) {
  const f = F(); if (!f.a3HomeB) { f.a3HomeB = 1; f.a3HomeP = [prop('a3Gate', h[0], h[1]), prop('a3Wanted', h[0] + 2, h[1] - 1)].filter(Boolean); }
  const p = G.player, beh = [h[0] + (h[0] - p.x) * 0.2, h[1] + (h[1] - p.y) * 0.2];
  run([
    { say: 'brix', t: '(Der Lichtungshain. Der Weg ist derselbe. Der Waldrand ist derselbe. Aber da, wo der Weg ins Dorf führt, steht ein Tor, das es vorher nicht gab. Zugenagelt.)' },
    { spawn: 'wim', look: NPCLOOK.guard, at: [beh[0] + 1, beh[1] + 1.5], name: 'Wim', dir: -1 },
    { say: 'wim', t: 'Brix.| Ich… hallo.' },
    { say: 'wim', t: 'Ich darf dich nicht reinlassen. Der Dorfrat hat abgestimmt. Seit die Händler nicht mehr kommen, haben die Leute Angst. Gundel hat zuerst die Hand gehoben.' },
    { say: 'wim', t: 'Ich nicht. Ich hab die Hand nicht gehoben. Ich hab auch nicht dagegen gestimmt. Ich hab auf meine Schuhe geguckt.| Das ist schlimmer, oder?' },
    { ch: ['Nein. Du hattest Angst.', 'Ja.'], key: 'b4' },
    { if: ['b4', 0], say: 'wim', t: 'Ja. Hatte ich. Hab ich immer noch. Mein Opa war auch Wache. Er hat nie was gesehen. Ich hab jetzt was gesehen und mach trotzdem nichts.' },
    { if: ['b4', 1], say: 'wim', t: '…Ja. Danke, dass du es sagst. Alle anderen sagen mir, dass ich alles richtig mache.' },
    { spawn: 'lio', look: NPCLOOK.kid, at: [beh[0] - 1.5, beh[1] + 1], name: 'Lio' },
    { say: 'lio', t: 'BRIX! Brix, Brix, Brix! Wim, lass ihn rein! Er ist doch BRIX!' },
    { say: 'wim', t: 'Lio, geh nach Hause. Dein Opa…' },
    { say: 'lio', t: 'Ich hab dir was gemalt! Warte! Ich werf’s rüber!' },
    { do: () => { const n = npc('lio'); if (n) G.fx.push(new Bits(n.x, n.y - 1, ['#ffffff', '#ffd94a', '#7ed46a'], 10, { v: 1.6, up: 1.4 })); } },
    { say: 'brix', t: '(Ein Blatt Papier segelt über das Tor. Darauf, mit Kreide: ein Junge mit großen Augen und ein grüner Drache. Der Drache ist größer als der Junge. Beide lachen.)' },
    { say: 'lio', t: 'Das bist du! Und das ist ein Drache! Ich hab noch keinen gesehen, aber bestimmt bald!' },
    { say: 'brix', t: '(Brix faltet das Bild ganz vorsichtig. Er steckt es ein, da, wo man Dinge einsteckt, die man nicht verlieren will.)' },
    { remove: 'lio' }, { remove: 'wim' },
    { say: 'brix', t: '(Er geht. Hinter ihm ruft keiner. Doch, einer. Ganz leise, durch das Tor: „Bis bald, Brix!“)' },
  ], {}, done('b4'));
}
function brief() {
  run([
    { emote: 'brix', e: '♪' },
    { say: 'brix', t: '(Pips. Er landet auf Brix’ Schulter, als wäre nichts gewesen. Am Bein ein Brief. Mit Wachs versiegelt. Das hat Ansel noch nie gemacht.)' },
    { say: 'brief', t: 'Lieber Brix,| Wim sagt, du warst am Tor. Er hat geweint, als er es mir erzählt hat. Ich habe so getan, als hätte ich es nicht gesehen. Das tun wir hier jetzt alle: so tun.' },
    { say: 'brief', t: 'Sie sagen, du hättest uns verlassen.| Ich sage: Du bist [g]zurückgekommen[/g]. Das ist ein Unterschied, Junge. Ein großer.' },
    { say: 'brief', t: 'Ich habe gehört, was der Prophet in der Stadt gesagt hat. Dass du der Maler bist. Ich weiß nicht, ob es stimmt. Ich weiß nur, dass du meinem Enkel das Steinewerfen beigebracht hast. Schlecht. Er trifft nichts.' },
    { say: 'brief', t: 'Pips war unterwegs. Er findet jeden, den man ihm einmal gezeigt hat.| Die Fischerin sitzt am See im Uferweiler und redet mit niemandem. Der Musiker ist bei der großen Orgel und spielt nicht. Und die Waldläuferin…' },
    { say: 'brief', t: 'Die Waldläuferin ist allein zu ihrem Dorf gegangen. Vor ihrem Dorf steht jetzt ein Lager der Kutten. Pips sagt, es sind viele. Pips kann nicht zählen. Aber er hat gezittert.' },
    { say: 'brief', t: 'Sie sind nicht gegangen, weil sie dich hassen, Brix. Sie sind gegangen, weil es zu viel war.| Zu viel trägt man besser zu viert.| Ansel' },
    { say: 'brix', t: '(Brix liest den Brief dreimal. Beim dritten Mal liest er nur noch den einen Satz.)' },
  ], {}, done('b5'));
}

// ================================================================== Kapitel 2 – Die Gefährten
function miraIn() {
  const at = see(), n = npc('m_mira');
  if (run([
    { say: 'brix', t: '(Der Uferweiler. Der Seestein ist wieder blau. Daneben sitzt Mira, die Füße im Wasser. Sie wirft Steine. Sie titscht keinen einzigen.)' },
    ...(n ? [{ walk: 'brix', to: 'm_mira', near: 1.6 }] : []),
    { say: 'mira', t: 'Ich hab gewusst, dass du kommst. Ich hab nur nicht gewusst, was ich dann sag.' },
    { say: 'mira', t: 'Ich war bei Jost. Ich hab die Aufzeichnungen der Kutten gelesen, die wir damals mitgenommen haben. Die aus der Gruft. Hab sie zehnmal gelesen. Hundertmal.' },
    { say: 'mira', t: '„Zögling K., Fischerknoten, gefunden nach der Sturmnacht an der Leuchtturmküste.“| Zögling K.' },
    { say: 'mira', t: '[g]Kiro[/g], Brix. Kiro ist [s]Taro[/s].' },
    { emote: 'brix', e: '!' },
    { say: 'mira', t: 'Der Junge, der auf uns schießt. Der Junge, der dem Typen hinterherläuft wie ein Hund. Der, den ich am liebsten in den See geworfen hätte.| Das ist mein kleiner Bruder.' },
    { ch: ['Wir holen ihn da raus.', 'Mira… es tut mir leid.', '(sie in den Arm nehmen)'], key: 'b6m' },
    { if: ['b6m', 0], say: 'mira', t: 'Ja. Ja, wir. Hör mal, ich bin nicht zurück, weil ich’s verstanden hab. Das mit dem Maler. Ich versteh gar nichts.' },
    { if: ['b6m', 1], say: 'mira', t: 'Leid tun hilft nicht. Hab ich neun Jahre lang ausprobiert. Hör mal, ich bin nicht zurück, weil ich’s verstanden hab. Ich versteh gar nichts.' },
    { if: ['b6m', 2], say: 'mira', t: '…Du bist ganz schön knochig für einen Gott. Hör mal, ich bin nicht zurück, weil ich’s verstanden hab. Ich versteh gar nichts.' },
    { say: 'mira', t: 'Ich bin zurück, weil ich dich [g]brauch[/g].' },
    { spawn: 'nele', look: NPCLOOK.kid, at: [at[0] - 4, at[1] - 2], name: 'Nele' },
    { say: 'nele', t: 'MIRA! Weg da! Die Kutten kommen! Die sagen, sie bringen dich heim! Sie sagen, er hält dich gefangen!' },
    { say: 'mira', t: 'Nele. Nele, hör mir zu. Ich bin [g]hier[/g] daheim. Und keiner hält mich fest. Ich halte [g]ihn[/g] fest.| Siehst du?' },
    { say: 'brix', t: '(Mira packt Brix am Arm. Mit beiden Händen. Wie versprochen.)' },
    { shake: 0.3 }, { say: 'brix', t: '(Am Ufer tauchen graue Kutten auf. Drei. Mit Netzen und Kristallstäben.)' },
    { say: 'mira', t: 'Die wollen mich „retten“. Na dann. Zeigen wir ihnen, wie gerettet ich aussehe.' },
    { remove: 'nele' },
  ], castOf('m_mira'), () => { drop('m_mira'); addHero('mira', true); wave('mira', 'cultist', 3, at, lvAt(at[0], at[1], 0)); UI.toast?.('Mira kämpft mit dir!'); })) F().a3MiraW = 1;
}
function miraOut() {
  if (run([
    ...mates('mira'),
    { say: 'mira', t: 'HA! Gerettet! Ich bin so was von gerettet!' },
    { spawn: 'jost', look: NPCLOOK.fisher, at: [G.player.x + 3, G.player.y - 1], name: 'Jost', dir: -1 },
    { say: 'jost', t: 'Mira. Junge.| Ich hab in der Stadt gestanden, als der Prophet geredet hat. Ich hab gesagt: Komm nach Hause.' },
    { say: 'jost', t: 'Ich hab das falsche Haus gemeint. Entschuldige. Alte Männer verlaufen sich.' },
    { say: 'mira', t: 'Ach, Jost. Ich komm wieder. Mit Taro. Halt das Boot bereit.' },
    { remove: 'jost' },
    { say: 'mira', t: 'Und jetzt die anderen. Der Musiker sitzt bestimmt vor seiner Orgel und tut, als wär nix. Und Fern… Fern macht bestimmt was Dummes. Allein.' },
  ], {}, () => rejoin('mira'))) F().a3MiraW = 2;
}
function voltIn() {
  const n = npc('m_volt');
  run([
    ...mates('mira', 'fern'),
    { say: 'brix', t: '(Die Blütenorgel. Die Wiesen ringsum sind wieder bunt, aber leiser als früher. Vor den Tasten sitzt Volt. Die Hände über den Tasten. Ganz knapp darüber.)' },
    ...(n ? [{ walk: 'brix', to: 'm_volt', near: 1.4 }] : []),
    { say: 'volt', t: 'Na. Der Herr Maler. Soll ich mich verbeugen? Ich hab Rücken. Ich verbeug mich im Kopf.' },
    { say: 'brix', t: '(Brix setzt sich neben ihn auf die Bank. Volt rückt nicht weg. Er rückt aber auch nicht ran.)' },
    { say: 'volt', t: 'Ich krieg’s nicht hin. Ich sitz seit Tagen hier. Papa hat gesagt: Spiel sie wieder. Für die, die noch da sind.| Und ich krieg nicht mal den ersten Ton raus.' },
    { say: 'brix', t: '(Brix sagt lange nichts. Dann sagt er etwas. Zum ersten Mal, seit er aufgewacht ist, erzählt er selbst.)' },
    { say: 'brix', t: 'Ich hatte zwei.| Einen, der war wie Feuer. Der hat zu laut gelacht und sich dabei immer an sich selbst verbrannt. Und einen wie Wasser. Der hat mir die richtigen Töne vorgesummt, wenn ich falsch gemalt hab.' },
    { say: 'brix', t: 'Sie sind gestorben, weil sie vor mir standen. Und danach hab ich sie neu gemalt. Wieder und wieder. Sie sahen genauso aus.| Aber sie haben mich nicht gekannt.' },
    { say: 'brix', t: 'Da hab ich den Pinsel hingelegt. Und mich selbst so klein gemalt, dass ich mich nicht mehr erinnern muss.' },
    { say: 'brix', t: '(Volt sieht ihn an. Lange. So lange, wie Volt noch nie irgendwen angesehen hat, ohne einen Witz zu machen.)' },
    { say: 'volt', t: 'Du hast dich… weggemalt. Weil es wehtat.' },
    { say: 'volt', t: 'Ich hab Kneipen gespielt. Für Trinkgeld. Weil es wehtat. Ist im Grunde dasselbe, nur mit weniger Göttern und mehr Bier.' },
    { emote: 'volt', e: '…' },
    { say: 'volt', t: 'Weißt du, was das Gute an dir ist, Brix? Du bist der schlechteste Gott, den ich kenne. Und ich kenn nur dich.| …Das war ein Witz.' },
    { say: 'volt', t: 'Mein erster seit Wochen. Ich hab ihn mir aufgehoben. Für einen besonderen Anlass.' },
    { say: 'brix', t: '(Volt steht auf. Er spielt nicht. Aber er klappt den Deckel über den Tasten nicht zu. Das ist neu.)' },
    { say: 'volt', t: 'Na los. Erst holen wir die anderen. Dann holen wir Kiro. Dann spiel ich das Ding. Versprochen. Vielleicht.' },
  ], castOf('m_volt'), () => rejoin('volt'));
}
function fernIn(c) {
  if (run([
    ...mates('mira', 'volt'),
    { say: 'brix', t: '(Vor Ferns Dorf: ein Lager. Graue Zelte, ein violettes Feuer, ein Käfig. Im Käfig sitzen Menschen. Graue Menschen. Sie warten nicht mal mehr.)' },
    { cam: [c[0], c[1] - 2], t: 1.1 },
    { say: 'brix', t: '(Mitten zwischen den Zelten: Fern. Allein. Die Schleuder gespannt. Fünf Kutten um sie herum. Sie hat schon zwei Steine verschossen und keinen mehr übrig.)' },
    { say: 'fern', t: 'Das ist mein Dorf. Das da im Käfig ist meine Tante. Und der Bäcker. Und der Junge, der mir das Klettern beigebracht hat.| Ich hol sie raus. Allein. Ich brauch keinen.' },
    { say: 'kultist', t: 'Gib auf, Waldmädchen. Der Prophet will dich nicht mal grau. Er will dich nur [g]still[/g].' },
    { cam: null, t: 0.6 },
    { say: 'brix', t: '(Brix rennt.)' },
  ], {}, () => { wave('fern', 'cultist', 4, c, lvAt(c[0], c[1], 0)); UI.toast?.('Hilf Fern!'); })) F().a3FernW = 1;
}
function fernOut(c) {
  if (run([
    { do: () => drop('m_fern') },
    ...mates('mira', 'volt'),
    { spawn: 'fern2', look: ['hero_fern', 0, 1], at: [G.player.x + 1.5, G.player.y - 1], name: 'Fern', dir: -1 },
    { say: 'fern', t: '…' },
    { say: 'fern', t: 'Ich hatte das im Griff.' },
    { say: 'volt', t: 'Klar. Total. Man hat es gesehen. Vor allem an dem Teil, wo du keine Steine mehr hattest.' },
    { say: 'fern', t: 'Du bist der Maler.| Ich hab es seit der Wüste gewusst. Seit der Wand mit dem weinenden Mann. Seit der Steinriese vor dir gekniet hat.' },
    { say: 'fern', t: 'Und weißt du was?| Ist mir egal.' },
    { say: 'fern', t: 'Du bist der, der [g]gekommen[/g] ist. Jedes Mal. Zu mir in den leeren Hain. Zu Volt in die Gruft. Und jetzt hierher.' },
    { say: 'fern', t: 'Mein Dorf ist grau. Ihr wisst, wie man Grau heilt. Ihr habt es mir gezeigt.| Ich komm mit. Aber wir kommen zurück. Für die da.' },
    { ch: ['Versprochen.', 'Für die da.'], key: 'b6f' },
    { say: 'fern', t: 'Gut.| Und jetzt sagt keiner was Nettes. Ich kann das gerade nicht.' },
    { say: 'mira', t: 'FERN! Ich hab dich so vermisst!' },
    { say: 'fern', t: 'Was hab ich gerade gesagt.' },
    { remove: 'fern2' },
  ], {}, () => rejoin('fern'))) F().a3FernW = 2;
}
function feuer() {
  run([
    { fade: 1 }, { do: () => setHour(21) }, { mood: 'nacht' }, { fade: 0 },
    ...mates(...ALL),
    { say: 'brix', t: '(Ein Feuer. Vier Leute darum. Volt hat Stockbrot gemacht. Es ist verbrannt. Alle essen es trotzdem.)' },
    { say: 'mira', t: 'Also. Damit alle es wissen. Kiro ist mein Bruder. Taro. Er hat den Knoten von meiner Mutter. Ich hab den anderen.' },
    { say: 'volt', t: 'Der Junge, der uns sechsmal verhauen wollte. Dein Bruder.| Das erklärt einiges. Er ist auch so laut.' },
    { say: 'fern', t: 'Und Brix ist der Maler. Der die Welt gemalt hat. Und uns.' },
    { say: 'volt', t: 'Und ich bin Volt. Musiker. Kein Gott, kein Bruder, keine Waldläuferin. Ich fühl mich ein bisschen unterrepräsentiert.' },
    { say: 'brix', t: '(Mira lacht. Zum ersten Mal seit der Stadt. Laut, mit vollem Mund. Ein Stück Stockbrot fliegt ins Feuer.)' },
    { say: 'mira', t: 'Brix. Wenn du uns gemalt hast… hast du dann auch gemalt, dass ich so laut lache?' },
    { ch: ['Nein. Das kam von allein.', 'Ich weiß es nicht mehr.'], key: 'b7' },
    { if: ['b7', 0], say: 'mira', t: 'Gut. Dann gehört es mir.| Ha!' },
    { if: ['b7', 1], say: 'mira', t: 'Dann behaupte ich einfach, das war meine Idee. Wer will’s mir beweisen? Du nicht.' },
    { say: 'fern', t: 'Wir wissen nicht, wo der Kult sitzt. Keiner weiß es. Die Festung steht auf keiner Karte.' },
    { say: 'volt', t: 'Aber wir kennen Leute. Oskar. Sahar. Die Frostkönigin, die eigentlich nett ist. Leute, denen wir geholfen haben.' },
    { say: 'mira', t: 'Die glauben ihm vielleicht nicht. Die haben uns gesehen. Nicht nur gehört.' },
    { say: 'fern', t: 'Dann fragen wir sie. Wer sich erinnert, weiß was.' },
  ], {}, () => { setHour(7, true); done('b7')(); });
}

// ================================================================== Kapitel 3 – Die sich erinnern
const REMS = {
  meadow: (n, L) => [
    { say: 'rosa', t: 'Ihr! Ihr seid das! Der mit dem Heuschnupfen! Und der stille Junge!' },
    { say: 'rosa', t: 'Ich hab gehört, was sie über euch sagen. Ich glaub kein Wort davon. Der Prophet hat uns ein Lied gestohlen. Wer ein Lied stiehlt, stiehlt auch Wahrheiten.' },
    { say: 'volt', t: 'Rosa. Du bist die Erste, die mich nicht anguckt wie einen Komplizen.' },
    { say: 'rosa', t: 'Weil du keiner bist. Komplizen summen nicht so schön.' },
    { say: 'rosa', t: 'Aber hört: Die mit den grauen Bändern gehen fort. Alle in dieselbe Richtung. Zu einem „Fest der Übermalung“, sagen sie. Dahin, wo [g]der Himmel einmal gebrannt hat[/g].' },
  ],
  swamp: (n, L) => [
    { say: 'oskar', t: 'Der Junge mit den Lichtern. Ihr seid wiedergekommen.' },
    { say: 'oskar', t: 'Wenna redet manchmal im Schlaf. Sie war ja beim Kult, bevor sie grau wurde. Früher hat sie von unserem Jungen geredet. Jetzt redet sie nur noch ein Wort.' },
    { say: 'oskar', t: '[g]„Schmiede.“[/g]| Immer nur „Schmiede“. Eine Schmiede aus Glut, wo der Boden schwarz ist.' },
    { say: 'mira', t: 'Danke, Oskar. Wie geht’s ihr?' },
    { say: 'oskar', t: 'Sie hat gestern meinen Bart angesehen. Nur angesehen. Ich glaube, sie wollte was sagen.| Ich hab ihn trotzdem nicht gestutzt. Falls sie es noch sagt.' },
  ],
  desert: (n, L) => [
    { say: 'sahar', t: 'Wasser? Nimm. In der Wüste fragt man nicht.| Und dann sag mir, ob du wirklich der bist, auf den er gewartet hat.' },
    { ch: ['Ja.', 'Ich glaube schon.'], key: 'b8s' },
    { say: 'sahar', t: 'Dann hat meine Großmutter recht gehabt. Sie hat immer gesagt: Der, auf den er wartet, kommt zu spät. Aber er kommt.' },
    { say: 'sahar', t: 'Hör zu. Karawanen ziehen durch die Wüste, seit Wochen. Graue Menschen, die nicht reden. Sie gehen nach Osten, in [g]das Land aus schwarzem Stein[/g]. Keiner kommt zurück.' },
    { say: 'fern', t: 'Schwarzer Stein. Basalt.' },
  ],
  snow: (n, L) => [
    { say: 'ilse', t: 'Ihr. Ich habe auf euch gewartet. Diesmal ohne Eis.' },
    { say: 'ilse', t: 'Der Prophet hat mir einen Boten geschickt. Ich soll das Tal wieder einfrieren, für das Fest der Übermalung. Damit die Farben „sicher“ sind.| Ich habe den Boten in einen Schneemann verwandelt. Es geht ihm gut. Er ist nur etwas kalt.' },
    { say: 'volt', t: 'Ich mag sie. Ich hab Angst vor ihr, aber ich mag sie.' },
    { say: 'ilse', t: 'Von der Glocke oben sieht man weit. Seit Tagen steigt im Süden eine schwarze Säule auf, dick wie ein Turm. [g]Rauch, der nach unten fällt.[/g] Dort ist er.' },
    { say: 'ilse', t: 'Fern. Bewahren ist nicht dasselbe wie Leben. Ich hab es mir aufgeschrieben. Es hängt über meinem Bett.' },
  ],
  beach: (n, L) => [
    { say: 'henne', t: 'Ihr. Ich trinke weniger. Wollte nur, dass ihr das wisst. Weniger. Nicht nichts.' },
    { say: 'mira', t: 'Henne. Kiro ist Taro. Er lebt. Er ist beim Kult. Wo bringt der Kult seine Waisen hin?' },
    { say: 'henne', t: 'Damals. Das Schiff des netten Herrn. Es fuhr nicht nach Hause. Es fuhr die Küste runter, bis das Wasser [g]warm[/g] wurde und der Strand [g]schwarz[/g]. Ich hab es gesehen, vom Turm aus.' },
    { say: 'henne', t: 'Ich habe das Licht seitdem jede Nacht angemacht. Jede einzelne. Falls er zurückkommt.| Bring ihn zurück, Fischerin.' },
  ],
  mystic: (n, L) => [
    { say: 'echo', t: 'Der Maler. Ihr seid wieder da. Diesmal weißt du es, nicht wahr?' },
    { say: 'echo', t: 'Wir haben etwas gehört. Unter der Erde reden die Toten miteinander, und die ältesten reden vom Krieg.' },
    { say: 'echo', t: '[g]„Wo die beiden fielen, baut er sein Haus.“[/g]| Mehr wissen sie nicht. Oder sie wollen es nicht sagen. Die Alten sind so.' },
    { say: 'volt', t: 'Grüß meinen Papa. Sag ihm, ich ess genug.' },
    { say: 'echo', t: 'Er hört dich. Er sagt, du lügst. Aber er freut sich.' },
  ],
};
function erinnern(g, n) {
  const last = remDone() + 1 >= remNeed();
  if (run([...mates(...ALL), { face: 'r_' + REM[g].sid, to: 'brix' }, ...REMS[g](n), ...caseShow(g, REM[g].sp), { say: 'brix', t: '(Ein Stück vom Weg. ' + (last ? 'Das letzte.' : 'Noch nicht das ganze.') + ')' }], castOf('r_' + REM[g].sid))) (F().a3R ||= {})[g] = 1;
}
function weg() {
  const L = field();
  run([
    { fade: 1 }, { do: () => setHour(20) }, { mood: 'nacht' }, { fade: 0 },
    ...mates(...ALL),
    { say: 'fern', t: 'Der Himmel, der gebrannt hat. Schwarzer Stein. Eine Schmiede aus Glut. Rauch, der nach unten fällt.' },
    { say: 'mira', t: 'Wo die beiden fielen.| Brix. Du weißt, wo das ist. Oder?' },
    { say: 'brix', t: '(Brix weiß es. Er hat es nie gesehen, in diesem Leben. Aber seine Füße kennen den Weg. Sie wollen ihn nicht gehen.)' },
    { say: 'brix', t: 'Da, wo der Krieg war. Wo sie gefallen sind.' },
    { say: 'volt', t: 'Na super. Ein Schlachtfeld. Ich hab extra meine guten Schuhe an.' },
    { say: 'fern', t: 'Der Kult baut sein Fest auf ihren Gräbern.| Das ist nicht nur böse. Das ist Absicht.' },
    { say: 'brix', t: '(Brix sieht in den Himmel. Der Riss zeigt jetzt genau in eine Richtung. Als würde ihn jemand von dort aus aufziehen.)' },
    ...(L ? [{ say: 'brix', t: '(' + HEARTS[L.g].place + '. ' + where(fore(L.H)) + '.)' }] : []),
  ], {}, () => { setHour(7, true); done('b9')(); });
}

// ================================================================== Kapitel 4 – Die Übermalung
function schlachtfeld(L) {
  run([
    ...mates(...ALL), { mood: 'boss' },
    { say: 'brix', t: '(Schwarzer Stein bis zum Horizont. Wellen aus erstarrter Lava, die mitten im Brechen stehen geblieben sind. Weiße Krusten, wo einmal ein Meer war.)' },
    { say: 'brix', t: '(Und Knochen. Rippen, so hoch wie Häuser. Ein Schädel mit Hörnern, halb im Salz. Die Spitze eines Speers, rot wie Glut, und ein Dreizack, blau wie Tiefe.)' },
    { emote: 'brix', e: '…' },
    { say: 'volt', t: 'Sind das… Sind das die…' },
    { say: 'fern', t: 'Sag es nicht.' },
    { say: 'brix', t: '(Brix geht zum Speer. Er legt die Hand darauf. Er ist warm. Nach all der Zeit noch warm.)' },
    { say: 'mira', t: 'Brix. Komm. Bitte. Nicht hier stehen bleiben. Erst das Herz.' },
    { say: 'brix', t: '(Vor dem Herz der Schmiede: Feuerbecken, Wasserrinnen, und beides löscht sich gegenseitig aus, sobald man eins entzündet.)' },
    { say: 'fern', t: 'Feuer und Wasser. Die löschen sich nur aus, wenn sie gegeneinander arbeiten.| Die beiden damals haben zusammen gekämpft.' },
  ], {}, done('u1'));
}
function elemente(L) {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Feuer und Wasser fließen nebeneinander, ohne sich zu löschen. Dampf steigt auf und bildet über der Schmiede eine kleine Wolke. Sie ist weiß. Das Einzige hier, das weiß ist.)' },
    { shake: 0.5 }, { say: 'brix', t: '(Aus der Glut hebt sich etwas. Lang. Gepanzert. Es hat in den Resten des Krieges gelegen und gefressen, was übrig war.)' },
    { say: 'mira', t: 'Ein Wurm. Ein riesiger Glutwurm. Natürlich. Was auch sonst.' },
  ], {}, done('u2'));
}
function wurm(L) {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Der Glutwurm sinkt in die Glut zurück und wird still. Was übrig bleibt, ist kein Ungeheuer. Es ist ein Haufen Asche, der einmal hungrig war.)' },
    { say: 'volt', t: 'Wer frisst denn Reste von einem Krieg? Das ist wie Kuchen vom Boden essen. Nur trauriger.' },
  ], {}, done('u3'));
}
function glutherz(L) {
  const [x, y] = fore(L.H);
  run([
    ...mates(...ALL), { mood: 'nacht' },
    { say: 'brix', t: '(Das Herz der Schmiede glüht wieder. Brix geht zurück zwischen die Knochen. Er kniet.)' },
    { wait: 1.6 },
    { do: () => { G.fx.push(new Bits(x - 4, y + 3, ['#ff7a2a', '#ffd08a', '#ff4a2a'], 26, { v: 1.8, up: 2 })); sfx('fire'); } }, { wait: 1.2 },
    { do: () => { G.fx.push(new Bits(x + 3, y + 8, ['#6fb8ff', '#cfefff', '#ffffff'], 20, { v: 1.2, up: 0.8 })); sfx('splash'); } }, { wait: 1.4 },
    { say: 'brix', t: '(Die Glut flackert kurz auf. Wie ein Gruß. In einer Salzpfütze kräuselt sich das Wasser, obwohl kein Wind geht.)' },
    { wait: 1 },
    { say: 'brix', t: '(Niemand sagt etwas. Volt nicht. Mira nicht. Fern legt Brix eine Hand auf die Schulter und nimmt sie erst weg, als er aufsteht.)' },
    { mood: 'wiese' },
  ], {}, done('u4'));
}
function kiroIn(c) {
  const at = [c[0], c[1] - 2];
  if (run([
    ...mates(...ALL),
    { spawn: 'kiro', look: ['story_d', 4, 5], at, name: 'Kiro', dir: -1 },
    { do: () => { G.fx.push(new Bits(at[0], at[1] - 0.6, ['#2a2236', '#7c6aa8', '#b6f'], 30)); sfx('bolt'); } },
    { stage: 1 },
    { say: 'kiro', big: 1, other: 'brix', t: 'Das letzte Mal, Farbfleck. Der Meister sagt, wenn ich dich aufhalte, darf ich neben ihm stehen. Wenn das Bild neu gemalt wird.' },
    { say: 'kiro', big: 1, other: 'brix', t: 'Ich hab neue Tricks. Echte. Er hat mir Flügel gemacht. Aus Tinte. Guck.' },
    { say: 'mira', big: 1, other: 'kiro', t: 'Kiro. Kiro, hör mir zu. Nur einen Satz.' },
    { say: 'kiro', big: 1, other: 'mira', t: 'Nein! Nicht du! Du redest immer von deinem blöden Knoten! Ich will nichts von Knoten hören!' },
    { stage: 0 },
  ], {}, () => { startBoss('kiro6', at[0], at[1], storyLv(2)); UI.toast?.('Duell: Kiro! (sechstes und letztes Duell)'); })) F().a3K = 1;
}
function kiro6Out(m) {
  const at = [m.x, m.y]; endDuel(m); const p = G.player;
  run([
    ...mates(...ALL), { spawn: 'kiro', look: ['story_d', 0, 1], at, name: 'Kiro', dir: p.x > at[0] ? 1 : -1 }, { mood: 'nacht' },
    { do: () => G.fx.push(new Bits(at[0], at[1] - 0.8, ['#1a1420', '#2a2236', '#7c6aa8'], 26, { v: 1.4, up: 1 })) },
    { say: 'brix', t: '(Die Tintenflügel zerfallen. Kiro sitzt im Staub. Er sieht sehr klein aus. Er ist sehr klein.)' },
    { walk: 'mira', to: 'kiro', near: 1.2 },
    { say: 'mira', t: 'Der Knoten an deinem Arm. Hellblau, mit dem doppelten Schlag. Unsere Mutter hat ihn geknüpft. Für dich und für mich. Ich hab den anderen.' },
    { say: 'mira', t: 'Du hast Angst vor Gewitter. Du isst die Haut von der Milch, weil sonst keiner sie will. Du hast dir mit vier den Zeh an Josts Boot gebrochen und nicht geweint, weil ich zugesehen hab.' },
    { say: 'mira', t: 'Du heißt [g]Taro[/g].| Und ich bin deine Schwester.' },
    { say: 'kiro', t: 'Nein. Nein, das… Der Meister hat gesagt, ich hab keine Familie. Er hat gesagt, er ist meine Familie.' },
    { say: 'kiro', t: 'Der Zeh. Woher weißt du das mit dem Zeh?| Das weiß keiner. Das weiß nicht mal ich richtig.' },
    { emote: 'kiro', e: '!' },
    { say: 'kiro', t: '…Mira?' },
    { say: 'brix', t: '(Mira sagt nichts. Sie kann nichts sagen. Sie hält ihn fest. Er wehrt sich nicht.)' },
    { spawn: 'cyd', look: ['a3_fig', 2, 3], at: [at[0] + 4, at[1] - 3], name: 'Cydan', dir: -1 },
    { pose: 'cyd', i: 1 },
    { say: 'uebermaler', t: 'Hahaha! Wie rührend! Eine Familie! Kiro, mein Junge. Du hast nicht gedacht… du hast doch nicht wirklich gedacht…' },
    { say: 'uebermaler', t: 'Ein [g]Sohn[/g]? Du warst ein Werkzeug, Junge.| Ein gutes. Das gebe ich zu. Ein sehr gutes Werkzeug.' },
    { say: 'brix', t: '(Kiro sieht Cydan an. Zum ersten Mal sieht er ihn wirklich an. Was er sieht, ist nicht das, was er neun Jahre lang gesehen hat.)' },
    { remove: 'cyd' },
  ], {}, () => questEvent('scene', 'u7'));
}
function ritual() {
  const c = fort(), cx = c[0], cy = c[1];
  run([
    ...mates(...ALL), { mood: 'boss' },
    { spawn: 'kiro', look: ['story_d', 2, 3], at: [G.player.x + 1.5, G.player.y - 0.5], name: 'Kiro', dir: -1 },
    { spawn: 'cyd', look: ['a3_fig', 2, 3], at: [cx, cy - 5], name: 'Cydan' },
    { cam: [cx, cy - 2], t: 1.2 },
    { say: 'uebermaler', t: 'Genug geredet. Das Fest beginnt! Alle Farbe, die ihr mir gegeben habt, liebe Freunde, alle Freude und alle Trauer: [g]Jetzt[/g].' },
    { do: () => { bigFx(1, cx, cy - 2, 2.2, 2.6); sfx('boss'); R.shake = 12; } }, { shake: 1.2 }, { wait: 1.2 },
    { say: 'brix', t: '(Über dem Ritualkreis öffnet sich eine schwarze Sonne. Sie zieht. Die Farbe aus den Grauen. Die Farbe aus den Steinen. Die Farbe aus dem Himmel. Der Riss wird breiter.)' },
    ...(F().kfPumps ? [{ say: 'brix', t: '(Aber sie flackert. Unter der Erde stehen die Pumpen still, und die Rinnen sind leer. Die schwarze Sonne zieht nur noch halb so stark.)' }, { say: 'uebermaler', t: 'Was… wer hat… [s]Egal. Es reicht. Es reicht auch so.[/s]' }] : []),
    { say: 'fremder', t: '[s][w]Ja. Ja. Gleich.[/w][/s]' },
    { say: 'fern', t: 'Das hört nicht auf. Das kann man nicht von außen aufhalten. Das zieht alles rein!' },
    { say: 'kiro', t: 'Von außen nicht.' },
    { cam: null, t: 0.7 },
    { walk: 'kiro', to: 'mira', near: 1 },
    { say: 'brix', t: '(Kiro bindet den Knoten von seinem Handgelenk. Er drückt ihn Mira in die Hand. Er drückt ihre Finger darum zu.)' },
    { say: 'kiro', t: 'Halt den mal kurz.| Ich hol ihn mir wieder.' },
    { say: 'mira', t: 'Was… Taro, was machst du?' },
    { walk: 'kiro', to: 'brix', near: 1.2 },
    { say: 'kiro', t: 'Du bist besser als ich, Farbfleck. Warst du immer.| Ist okay.' },
    { ch: ['Kiro, warte!', 'Taro…', '(ihn festhalten wollen)'], key: 'u8' },
    { say: 'brix', t: '(Zu spät. Kiro ist schneller. Kiro war immer schneller.)' },
    { walk: 'kiro', to: [cx, cy - 1], near: 0.6 },
    { do: () => { const k = npc('kiro'); if (k) k.look = ['story_a', 2, 3]; } },
    { say: 'kiro', t: 'HEY! MEISTER! Guck mal her! [s]Guck mich EINMAL richtig an![/s]' },
    { flash: 1 }, { do: () => { bigFx(3, cx, cy - 1, 2, 1.6); bigFx(0, cx, cy, 2, 1.6); sfx('boss'); R.shake = 18; } }, { shake: 1.4 }, { remove: 'kiro' },
    { say: 'brix', t: '(Er springt. Mitten hinein. Die schwarze Sonne zuckt, als hätte sie sich verschluckt. Dann bricht sie, von innen.)' },
    { wait: 1.2 },
    { do: () => { G.fx.push(new Bits(cx, cy - 1, ['#ffd94a', '#58b6ff', '#7ed46a', '#ff8a4a', '#ffffff'], 60, { v: 2.4, up: 2.4, dur: 2 })); sfx('solve'); } },
    { say: 'brix', t: '(Farbe. Überall Farbe, die zurückfliegt, wohin sie gehört. In die Grauen. In die Steine. In den Himmel.)' },
    { mood: 'nacht' }, { wait: 1.6 },
    { say: 'brix', t: '(Und dann ist es still.)' },
    { wait: 1.4 },
    { spawn: 'kirot', look: ['story_a', 3, 3], at: [cx, cy], name: 'Kiro' },
    { walk: 'mira', to: 'kirot', near: 0.9 },
    { say: 'brix', t: '(Im Kreis liegt Kiro. Ganz ruhig. Seine Haare sind wieder blau, richtig blau, wie bei Mira.)' },
    { say: 'mira', t: 'Taro.| Taro, du hast gesagt, du holst ihn dir wieder.' },
    { say: 'mira', t: 'Du hast es [g]gesagt[/g].' },
    { say: 'brix', t: '(Mira hält den Knoten. Sie lacht nicht. Sie weint nicht. Sie hält ihn nur.)' },
    { remove: 'cyd' },
  ], {}, () => { F().a3KiroDead = 1; done('u8')(); });
}
// „Die Trauer“: spielbare Rückblende (js/rueckblende.js, Paket 1); die Gemälde 4–6 rahmen sie ein
function trauer() {
  run([
    { fade: 1 }, { mood: 'nacht' }, { wait: 1 },
    { paint: 4 }, { wait: 1.6 }, { paint: null },
  ], {}, () => { if (!startMemory('trauer', trauer2)) trauer2(); });
}
function trauer2() {
  run([
    { fade: 1 }, { wait: 0.6 }, { paint: 6 }, { wait: 1.4 }, { paint: null }, { wait: 0.6 },
    { say: 'erinnerung', t: '[w]Brix erinnert sich.[/w]| An alles.' },
    { fade: 0 },
  ], {}, done('u9'));
}
function versuchung() {
  const p = G.player;
  run([
    ...mates(...ALL), { mood: 'nacht' },
    { spawn: 'kirot', look: ['story_a', 3, 3], at: [p.x + 2, p.y - 1.5], name: 'Kiro' },
    { say: 'brix', t: '(Neben Kiro, im Staub, liegt Cydans Pinsel. So lang wie ein Speer. Die Spitze ist nicht mehr schwarz. Sie ist farblos. Sie wartet.)' },
    { say: 'brix', t: '(Brix hebt ihn auf. Er liegt in seiner Hand, als hätte er nie woanders gelegen.)' },
    { say: 'mira', t: 'Brix.| Brix, du kannst das. Du hast mich gemalt. Du hast den See gemalt und das Meer und die Fische darin. Du kannst [g]alles[/g] malen.' },
    { say: 'mira', t: 'Mal ihn zurück. Bitte. [s]Bitte.[/s] Nur ihn. Ich will nichts anderes. Nie wieder.' },
    { say: 'fern', t: 'Mira…' },
    { say: 'volt', t: 'Lass sie.' },
    { ch: ['(Den Pinsel heben.)', '(Den Pinsel heben.)'], key: 'u10' },
    { do: () => { G.fx.push(new Bits(p.x + 1, p.y - 1.5, ['#ffd94a', '#58b6ff', '#ff8a4a', '#7ed46a'], 30, { v: 1.4, up: 1.6 })); sfx('magic'); } },
    { spawn: 'gemalt', look: ['a3_fig', 8, 9], at: [p.x + 3, p.y - 0.5], name: 'Kiro', dir: -1 },
    { say: 'brix', t: '(Er malt. Jede Linie stimmt. Das blaue Haar. Die zu großen Ärmel. Das schiefe Grinsen.)' },
    { emote: 'gemalt', e: '♪' },
    { say: 'gemalt', t: 'Hallo!| …Wer seid ihr?' },
    { walk: 'mira', to: 'gemalt', near: 1 },
    { say: 'mira', t: 'Taro. Ich bin’s. Mira. Deine Schwester.' },
    { say: 'gemalt', t: 'Schwester? Ich hab eine Schwester?| Das ist schön. Wie heißt du noch mal?' },
    { say: 'brix', t: '(Er lächelt. Er ist freundlich. Er ist genau richtig. Und er kennt sie nicht. Er wird sie nie kennen. Er hat sich nie den Zeh an Josts Boot gebrochen.)' },
    { say: 'brix', t: '(Brix weiß, was jetzt kommt. Er hat es tausendmal getan. Und jedes Mal ist er danach weggelaufen.)' },
    { ch: ['(Ihn wegwischen.)'], key: 'u10b' },
    { pose: 'gemalt', i: 1 }, { wait: 0.8 },
    { do: () => { const n = npc('gemalt'); if (n) G.fx.push(new Bits(n.x, n.y - 0.8, ['#ffffff', '#d8d0ff', '#c8c0e0'], 30, { v: 1, up: 0.6 })); } },
    { remove: 'gemalt' },
    { say: 'brix', t: '(Brix lässt den Pinsel fallen. Und er weint. Laut, wie ein Kind, das noch nicht weiß, dass man sich dafür schämen soll.)' },
    { say: 'brix', t: '(Aber diesmal malt er sich nicht klein. Diesmal läuft er nicht weg.| [g]Er bleibt.[/g])' },
    { walk: 'mira', to: 'brix', near: 1 },
    { say: 'mira', t: 'Er hat mich nicht gekannt.' },
    { say: 'brix', t: 'Nein.' },
    { say: 'mira', t: 'Danke, dass du ihn weggemacht hast. Ich hätt’s nicht gekonnt.| Ich hätt ihn behalten. Für immer. Und jeden Tag wär’s schlimmer geworden.' },
    { say: 'brix', t: 'Ich weiß. Ich hab’s ausprobiert.' },
    { say: 'volt', t: 'Man kann die Toten nicht neu malen.| Man kann sie nur… mittragen. Oder?' },
    { say: 'fern', t: 'Zu viert trägt sich’s leichter.' },
    { shake: 0.8 }, { say: 'brix', t: '(Der Boden bebt. Am Thron richtet sich etwas auf. Etwas, das nicht mehr ganz Cydan ist.)' },
  ], castOf(), done('u10'));
}
function finalIn(c) {
  if (run([
    ...mates(...ALL), { mood: 'boss' },
    { spawn: 'cyd', look: ['a3_fig', 2, 3], at: [c[0], c[1] - 3], name: 'Cydan' },
    { cam: [c[0], c[1] - 2], t: 1 },
    { say: 'uebermaler', t: 'Was habt ihr getan? WAS HABT IHR GETAN? Das war mein Fest. Meins! Ich habe jahrelang gelächelt dafür!' },
    { say: 'uebermaler', t: 'Wisst ihr, wie das ist? Jeden Tag Brot backen für Leute, die einen nicht ansehen? Dächer flicken? Namen merken? Ich hab mir ALLE Namen gemerkt!| Wer hat sich [g]meinen[/g] gemerkt?' },
    { say: 'fremder', t: '[s][w]Ich. Nur ich. Nimm mehr.[/w][/s]' },
    { say: 'uebermaler', t: 'Ja. Ja. Mehr.' },
    { do: () => { bigFx(0, c[0], c[1] - 2, 1.8, 1.4); sfx('boss'); R.shake = 12; } }, { shake: 0.8 },
    { say: 'brix', t: '(Das Schwarz kriecht an ihm hoch. Es hält sein Gesicht wie eine Maske, ein freundliches Gesicht aus Porzellan. Das Lächeln kommt eine Sekunde zu spät. Wie immer.)' },
    { remove: 'cyd' }, { cam: null, t: 0.5 },
  ], {}, () => { const c2 = fort(); startBoss('cydan1', c2[0], c2[1] - 3, storyLv(3)); UI.toast?.('Endkampf: Cydan, der Übermaler'); })) { F().a3Final = 1; F().a3Ph = 1; }
}
// Riesen-Effekte im Kampf (nur Bild, kein Schaden): je Gestalt ein eigener, bei jedem Phasenwechsel der Maskensturm
let fxT = 0, shoutT = 0;
const SHOUT = { 1: ['Ich hab dir doch Brot gebracht!', 'Weißt du noch, das Dach?', 'Wir sind doch Freunde!'], 2: ['Kniet nieder!', 'Ich bin der neue Maler!', 'Seht, wie ich male!'], 3: ['SEHT MICH AN!', 'SEHT DOCH HER!', 'Wer… wer bin ich?', 'NICHT WEGSEHEN!'] };
function cydFx(m) {
  const n = +m.kind.slice(5); if (m.ph !== m._ph0) { if (m._ph0 != null) bigFx(3, m.x, m.y - 1.4, 1.6, 1.2); m._ph0 = m.ph; }
  if ((fxT -= 0.25) <= 0) { fxT = 6 + Math.random() * 3; if (n === 1) bigFx(0, m.x + (Math.random() - 0.5) * 6, m.y + 1, 1.3, 1.2); else if (n === 2) bigFx(1, m.x, m.y - 3, 1.4, 1.6); else { bigFx(2, G.player.x, G.player.y - 1, 1.6, 1.2); R.shake = 8; } }
  if ((shoutT -= 0.25) <= 0) { shoutT = 5 + Math.random() * 3; const L = SHOUT[n]; G.fx.push(new Txt(m.x, m.y - 3.2, L[(Math.random() * L.length) | 0], n === 3 ? '#e0c8ff' : '#f3ecdc', n === 3)); }
}
const TRANS = {
  1: at => [
    ...mates(...ALL), { wait: 2.4 },
    { say: 'uebermaler', t: 'Mein Gesicht. Ihr habt mein Gesicht kaputt gemacht.| Wisst ihr, wie lange man lächeln muss, bis es echt aussieht?' },
    { say: 'uebermaler', t: 'Egal. Ich brauch keins mehr. Ich hab ja jetzt ein besseres. Ein [g]heiliges[/g].' },
  ],
  2: at => [
    ...mates(...ALL), { wait: 2.4 },
    { say: 'prophet', t: 'Nein. Nein, nein, nein. Ich bin noch nicht fertig. Ich habe ihnen doch… ich habe doch…' },
    { say: 'fremder', t: '[s][w]Lass los. Du bist leer. Ich nehme den Rest.[/w][/s]' },
    { say: 'prophet', t: '[s]NEIN![/s] Das bin [g]ICH[/g]! Das ist MEIN Moment! Seht mich…' },
    { do: () => { bigFx(1, at[0], at[1] - 2, 2.4, 2); sfx('boss'); R.shake = 16; } }, { shake: 1 }, { wait: 0.8 },
    { say: 'brix', t: '(Die Tinte schluckt ihn ganz. Was aufsteht, hat Cydans Masken, alle auf einmal, und kein Gesicht darunter.)' },
    { say: 'volt', t: 'Okay. Okay. Das ist groß. Das ist sehr groß. Hat jemand einen Plan, der nicht „rennen“ heißt?' },
    { say: 'fern', t: 'Brix hat einen. Er weiß es nur noch nicht.' },
  ],
};
function cydFall(n, m) {
  const at = [m.x, m.y]; G.fx.push(new Fall(m)); endDuel(m); sfx('boss'); R.shake = 12; F().a3Ph = n + 1;
  if (n < 3) return run(TRANS[n](at), {}, () => { startBoss('cydan' + (n + 1), at[0], at[1], storyLv(3)); UI.toast?.(BOSSES['cydan' + (n + 1)].n); });
  finale(at);
}
function finale(at) {
  run([
    ...mates(...ALL), { wait: 0.6 },
    { say: 'brix', t: '(Brix hebt den Pinsel auf. Den farblosen. Er taucht ihn nicht in Schwarz. Er taucht ihn in alles, was er hat: das Grün vom ersten Baum. Das Blau von Miras See. Das Gelb von Volts Liedern. Das Rot vom Feuer, an dem sie zu viert saßen.)' },
    { do: () => { bigFx(2, at[0], at[1] - 1, 2, 1.6); sfx('magic'); } },
    { say: 'brix', t: '(Und er malt den Riss zu. Strich für Strich. Wie man eine Wunde verbindet.)' },
    { wait: 3 },
    { spawn: 'cyd0', look: ['story_d', 14, 15], at, name: 'Cydan' },
    { say: 'brix', t: '(Im Staub sitzt ein kleiner, grauer Mann. Er hat keine Maske mehr. Er hat kein Gesicht, an das sich irgendwer erinnert. Er weint.)' },
    { say: 'prophet', t: 'Seht mich an.| Bitte. Einer. Nur einer.' },
    { ch: ['(Ihn ansehen.)', '(Weggehen.)'], key: 'u11' },
    { if: ['u11', 0], say: 'brix', t: '(Brix kniet sich vor ihn. Er sieht ihn an. Lange. Nicht wütend. Nur so, wie man jemanden ansieht.)' },
    { if: ['u11', 0], say: 'prophet', t: '…Oh.| So fühlt sich das an.' },
    { if: ['u11', 1], say: 'brix', t: '(Brix dreht sich um. Hinter ihm sitzt der kleine Mann im Staub und ruft niemanden. Es ist niemand mehr da, den er rufen könnte.)' },
    { pose: 'cyd0', i: 1 },
    { say: 'brix', t: '(Cydan bekommt seine Farbe nicht zurück. Er hatte nie eigene. Er sitzt nur da, grau, und sieht auf seine Hände, als hätte er sie gerade erst bekommen.)' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 1.4 },
    { say: 'fremder', t: '[w]Du hast mich vergessen?[/w]' },
    { say: 'fremder', t: '[w]Wie schade.[/w]| [w]Ich habe dich nie vergessen.[/w]' },
    { wait: 1.6 },
    { say: 'erinnerung', t: 'Dann ist er still. So still, dass man fast glauben könnte, er wäre fort.' },
    { fade: 0 }, { remove: 'cyd0' },
  ], {}, () => { F().a3End = 1; F().a3Grave = 1; UI.banner?.('Ende von Akt III', 'Die Übermalung', null); done('u11')(); });
}

// ================================================================== Epilog – Farbe
function farbe() {
  run([
    ...mates(...ALL), { mood: 'wiese' }, { do: () => setHour(9, true) },
    { say: 'erinnerung', t: 'Die Farbe kommt zurück. Nicht auf einmal. Region für Region, wie wenn jemand langsam einen Vorhang aufzieht.' },
    { say: 'erinnerung', t: 'Im Moor sagt Wenna zu Oskar: „Du hast den Bart immer noch nicht gestutzt.“| Und dann bleibt sie. Sie bleibt einfach.' },
    { say: 'erinnerung', t: 'Ferns Dorf kommt nach Hause. Alle auf einmal. Ihre Tante hat einen Kuchen gebacken, er ist furchtbar, Fern isst drei Stücke.' },
    ...(F().gfF3 ? [{ say: 'erinnerung', t: 'Ivo kommt als Letzter. Ohne Kutte. Er bleibt am Dorfrand stehen, weil er nicht weiß, ob er darf. Fern geht hin und stellt ihn an den Kerbenbaum. Gerade. Nicht auf die Zehen.' }] : []),
    caseEpilog() || { say: 'erinnerung', t: '„Ich hab ihm mein Brot gegeben“, sagt eine Bäckerin in einer Stadt, deren Namen niemand behält. „Er hat mein Dach geflickt“, sagt ein Mann. „Ich hab’s ihm geglaubt.“| Alle sagen es. Keiner sieht dabei hoch.' },
    { say: 'erinnerung', t: 'An einem Tor im Lichtungshain zieht ein Mann namens Wim die Nägel aus den Brettern. Einen nach dem anderen. Er braucht den ganzen Tag. Er will es allein machen.' },
    { say: 'mira', t: 'Ich will ihn nach Hause bringen. Nach Hause an den See. Kommt ihr mit?' },
  ], {}, () => { F().a1FernBack = 1; const f = F(); for (const s of [...(f.a3HomeP || []), ...(f.gfFP || [])]) if (s) setB(0, s[0], s[1], 0); done('x1')(); });
}
function grab(at) {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Ein Holzkreuz am Ufer, dort, wo der Seestein steht. Daran der hellblaue Knoten. Darauf zwei Namen: „Taro“. Und darunter, kleiner: „Kiro“.)' },
    { spawn: 'jost', look: NPCLOOK.fisher, at: [at[0] - 3, at[1] - 1], name: 'Jost' }, { spawn: 'nele', look: NPCLOOK.kid, at: [at[0] - 4, at[1] + 1], name: 'Nele' },
    { say: 'mira', t: 'Er hat mal einen Frosch in Mamas Suppe gesetzt. Einen lebendigen. Der ist rausgesprungen, mitten beim Essen. Mama hat geschrien, Papa hat gelacht, bis er vom Stuhl gefallen ist.' },
    { say: 'mira', t: 'Und Taro saß da, ganz ernst, und hat gesagt: „Der wollte auch mal was Warmes.“| Ha!' },
    { say: 'brix', t: '(Mira lacht. Und dabei weint sie. Beides gleichzeitig, sehr laut, wie damals am Leuchtturm. Nur dass diesmal keiner lebt, um den man sich freuen kann.)' },
    { say: 'nele', t: 'Mira? Darf ich auch eine Blume hinlegen? Ich hab ihm mal eine Muschel geklaut. Als er klein war. Ich will mich entschuldigen.' },
    { say: 'mira', t: 'Leg zwei hin. Er hätte dir die Muschel eh nicht gegeben.' },
    { say: 'jost', t: 'Ich hab das Boot bereit gehalten. Wie du gesagt hast.| Ich halt’s weiter bereit. Man weiß nie.' },
    { say: 'volt', t: '(leise) Ich hab ein Lied für ihn. Es ist nicht traurig. Es ist laut. Er war ja auch laut.' },
    ...kpGrave(),
    { remove: 'jost' }, { remove: 'nele' },
    { say: 'mira', t: 'Und jetzt hat einer von uns ein Versprechen einzulösen. Nicht wahr, Musiker?' },
  ], {}, done('x2'));
}
function fest(at) {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Die Blütenorgel. Das Fest wird nachgeholt. Die Wiesen sind so bunt, dass es fast wehtut. Rosa hat Kuchen für hundert Leute gebacken. Es sind zweihundert gekommen.)' },
    { spawn: 'rosa', look: NPCLOOK.baker, at: [at[0] - 3, at[1] - 1], name: 'Rosa' }, { spawn: 'lene', look: ['story_c', 14, 15], at: [at[0] + 3, at[1] - 1], name: 'Lene' },
    { say: 'rosa', t: 'Volt! Junge! Spielst du? Bitte sag, dass du spielst!' },
    { say: 'volt', t: 'Ich…| …Ja. Ja, ich spiel.' },
    ...voltFest(),
    { say: 'brix', t: '(Volt setzt sich an die Orgel. Die Hände über den Tasten. Ganz knapp darüber.| Und dann nicht mehr darüber.)' },
    { do: () => { G.fx.push(new Bits(at[0], at[1] - 3, ['#ffd94a', '#ff8ad0', '#7ed46a', '#58b6ff'], 50, { v: 2, up: 2.4, dur: 2.2 })); sfx('solve'); } },
    { bark: 'volt', t: '♪ la, la-la, laaa, la-la… ♪' }, { wait: 2.4 },
    { say: 'brix', t: '(Das Wiegenlied. Richtig diesmal. Jeder Ton da, wo er hingehört. Die Vögel kommen zurück auf die Wiese. Lene tanzt. Rosa weint in einen Kuchen.)' },
    { bark: 'lene', t: 'Endlich! Endlich spielt einer!' }, { wait: 1.6 },
    { say: 'volt', t: '(nach dem letzten Ton, ganz leise) Für die, die noch da sind, Papa.| Und für einen, der zu laut war.' },
    { say: 'volt', t: 'So. Und jetzt spiel ich was Schnelles. Damit keiner sieht, dass ich heule. Ich heul nämlich nicht. Pollen.' },
    { remove: 'rosa' }, { remove: 'lene' },
    { say: 'fern', t: 'Einer fehlt noch, der auf dich wartet, Brix.' },
  ], {}, done('x3'));
}
function heim(at) {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Der Waldrand des Lichtungshains. Genau hier lag ein Fleck nasser Farbe. Genau hier ist er aufgewacht.)' },
    { spawn: 'ansel', look: NPCLOOK.elder, at: [at[0] + 1.5, at[1] - 1], name: 'Ansel', dir: -1 },
    { spawn: 'lio', look: NPCLOOK.kid, at: [at[0] + 3, at[1]], name: 'Lio', dir: -1 },
    { say: 'ansel', t: 'Da bist du ja.' },
    { say: 'lio', t: 'BRIX! Hast du einen Drachen gesehen? Hast du? HAST DU?' },
    { ch: ['Einen großen.', 'Noch nicht. Aber bald.'], key: 'x4' },
    { if: ['x4', 0], say: 'lio', t: 'WUSSTE ICH ES DOCH!' },
    { if: ['x4', 1], say: 'lio', t: 'Dann suchen wir zusammen! Morgen! Nein, heute!' },
    { say: 'ansel', t: 'Ich habe hier gestanden, an dem Morgen, als Lio dich gefunden hat. Du hast mich angesehen wie mein alter Hund. Ich habe dir seinen Namen gegeben, weil mir kein besserer eingefallen ist.' },
    { say: 'ansel', t: 'Jetzt weiß ich, dass du einen anderen Namen hast. Einen alten. Einen großen.' },
    { say: 'ansel', t: 'Willkommen zu Hause, Brix.| Oder wie immer du heißt.' },
    { say: 'brix', t: 'Brix ist gut.' },
    { say: 'ansel', t: 'Ja. Das finde ich auch.' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 1 },
    { paint: 3 },
    { say: 'erinnerung', t: '[w]BlockCraft: A Pocket Adventure[/w]' },
    { say: 'erinnerung', t: 'Oskar stutzt sich den Bart. Wenna lacht darüber. Ilse taut jeden Frühling ein Stück mehr von ihrem Tal auf und tanzt beim Fest in der ersten Reihe. Henne hat seit hundert Tagen nicht getrunken. Sie zählt mit, laut, jeden Abend.' },
    { say: 'erinnerung', t: 'Sahar bringt einem Haufen Sand Wasser, jeden Morgen, aus Gewohnheit. Das Auge des Wächters liegt in Brix’ Tasche und ist warm. Ferns Dorf hat ein neues Dach, und diesmal hat es keiner geflickt, der zu nett war.' },
    { say: 'erinnerung', t: 'Am See liegen jeden Tag frische Blumen. Manchmal auch ein lebendiger Frosch.| Mira sagt, das ist Tradition.' },
    { say: 'erinnerung', t: 'Und Cydan sitzt in einer Hütte am Rand einer Stadt, grau, und wartet, dass jemand vorbeikommt und ihn ansieht.| Manchmal kommt jemand.' },
    { paint: null },
    { say: 'erinnerung', t: '[g]Ende.[/g]| Fürs Erste.' },
    { wait: 1 },
    { say: 'erinnerung', t: 'Irgendwo im Basaltland liegt eine Salzpfütze. Kein Wind geht. Das Wasser kräuselt sich trotzdem.| Einmal. Dann noch einmal.' },
    { say: 'erinnerung', t: 'Und ganz am Rand der Welt, wo die Skizze anfängt, zieht sich ein einzelner schwarzer Strich über das Papier.| Ganz langsam.' },
    { fade: 0 }, { mood: 'wiese' }, { remove: 'ansel' }, { remove: 'lio' },
  ], {}, () => { F().a3Done = 1; UI.banner?.('Die Welt ist frei', 'Nachspiel: Dimensionen, Nebenherzen, alles', null); done('x4')(); });
}
