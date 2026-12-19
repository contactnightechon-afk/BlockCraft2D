// Prüfstand für Pocket: spielt alle Inhalte automatisch durch und sammelt Fehler.
// Im Testfenster (?nosave=1) nach „Neues Abenteuer“:  const P = await import('./tools/pruefstand.js?' + Date.now()); await P.run()
// Einzeln: P.items(), P.mobs(), P.bosses(), P.world(), P.layers(), P.dims(), P.panels(), P.quests(), P.zwiel(), P.saveLoad()
import { G, update, give, damageMob, travel, descend, questTarget, saveGame, applySave, newGame } from '../js/game.js';
import { draw, R } from '../js/render.js';
import { frameUI, openPanel, closePanel } from '../js/ui.js';
import { MOBS, BOSSES, Mob } from '../js/entities.js';
import { DB, OBJ, name } from '../js/data.js';
import { iconImg, ART } from '../js/art.js';
import { surf, getF, getB, setB, walkable, DIMS, caveOpenAt, serializeWorld, W } from '../js/world.js';
import { QUESTS } from '../js/story.js';
import { realmArrive } from '../js/realms.js';

export const ERR = [];
const seen = new Set();
const log = (where, e) => { const msg = (e && (e.stack || e.message)) || String(e), k = where + '|' + String(msg).split('\n').slice(0, 2).join(' '); if (seen.has(k)) return; seen.add(k); ERR.push({ where, msg: String(msg).split('\n').slice(0, 4).join('\n') }); };
let hooked = false;
function hook() {
  if (hooked) return; hooked = true;
  const ce = console.error; console.error = (...a) => { log('console', a.map(x => x?.stack || x).join(' ')); ce.apply(console, a); };
  addEventListener('error', e => log('window', e.error || e.message));
  addEventListener('unhandledrejection', e => log('promise', e.reason));
}
const heal = () => { for (const P of G.party) { P.hp = 1e6; } G.dead = false; };
// n Schritte Spiel + Bild + Oberfläche
export function step(n, where = 'step', dt = 0.05) {
  for (let i = 0; i < n; i++) {
    try { heal(); update(dt); } catch (e) { log(where + ':update', e); }
    try { draw(G, dt); } catch (e) { log(where + ':draw', e); }
    try { frameUI(dt); } catch (e) { log(where + ':ui', e); }
  }
}
const near = (x, y, r = 6) => { for (let k = 0; k < 200; k++) { const a = Math.random() * 6.283, d = 1.5 + Math.random() * r, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (walkable(G.L, Math.floor(X), Math.floor(Y))) return [Math.floor(X) + 0.5, Math.floor(Y) + 0.5]; } return [x + 1.5, y]; };
const closeAll = () => { try { if (G.panel) closePanel(); } catch (e) { log('closePanel', e); } G.dlg = null; const D = document.querySelector('#dialog'); if (D) { D.className = ''; D.innerHTML = ''; } };

// ---------------------------------------------------------------- Gegenstände und Rezepte
export function items() {
  const out = { n: 0, noIcon: [], noName: [], badRecipe: [] };
  for (const [k] of DB.I) { out.n++; try { const im = iconImg(k); if (!im || !(im.width > 0)) out.noIcon.push(k); } catch (e) { out.noIcon.push(k); log('icon ' + k, e); } const nm = name(k); if (!nm || nm === k || /undefined/.test(nm)) out.noName.push(k); }
  const has = k => DB.I.has(String(k)) || DB.B.has(+k) || DB.B.has(k);
  for (const r of DB.recipes) { if (!has(r.o)) out.badRecipe.push('Ergebnis ' + r.o); for (const g of r.ing) if (!g.alts.some(has)) out.badRecipe.push(r.o + ' braucht ' + g.alts.join('/')); }
  return out;
}

// ---------------------------------------------------------------- Tiere & Monster
export function mobs(kinds = Object.keys(MOBS)) {
  const out = { n: 0, noSheet: [], noKill: [], err: [] }; const p = G.player;
  for (const k of kinds) {
    out.n++; const e0 = ERR.length; G.mobs.length = 0; G.shots.length = 0;
    const D = MOBS[k]; if (D.sheet && !ART.sheets[D.sheet] && !D.draw) out.noSheet.push(k + ' (' + D.sheet + ')');
    let m; try { const [x, y] = near(p.x, p.y, 3); m = new Mob(k, x, y, 5); G.mobs.push(m); } catch (e) { log('mob new ' + k, e); continue; }
    step(40, 'mob ' + k);
    try { damageMob(m, 3, { el: 0 }); damageMob(m, 3, { el: 2 }); } catch (e) { log('mob hit ' + k, e); }
    step(20, 'mob ' + k);
    for (let i = 0; i < 40 && G.mobs.includes(m); i++) { try { damageMob(m, 99999, {}); } catch (e) { log('mob kill ' + k, e); break; } step(2, 'mob ' + k); }
    if (G.mobs.includes(m) && !m.dead) out.noKill.push(k);
    step(10, 'mob ' + k + ' tod');
    if (ERR.length > e0) out.err.push(k);
  }
  G.mobs.length = 0; return out;
}

// ---------------------------------------------------------------- Bosse
export function bosses(kinds = Object.keys(BOSSES)) {
  const out = { n: 0, noSheet: [], noKill: [], err: [] }; const p = G.player;
  for (const k of kinds) {
    out.n++; const e0 = ERR.length; G.mobs.length = 0; G.shots.length = 0; G.boss = null;
    const D = BOSSES[k]; if (D.sheet && !ART.sheets[D.sheet]) out.noSheet.push(k + ' (' + D.sheet + ')');
    let m; try { const [x, y] = near(p.x, p.y, 4); m = new Mob(k, x, y, 20, { home: 'test:' + k }); G.mobs.push(m); } catch (e) { log('boss new ' + k, e); continue; }
    step(240, 'boss ' + k); // 12 s Muster
    for (let i = 0; i < 80 && G.mobs.includes(m); i++) { m.immune = 0; try { damageMob(m, m.max / 6 + 50, { el: i % 4 }); } catch (e) { log('boss hit ' + k, e); break; } step(5, 'boss ' + k); }
    if (G.mobs.includes(m)) out.noKill.push(k + ' hp ' + Math.round(m.hp) + '/' + m.max);
    step(20, 'boss ' + k + ' tod'); closeAll();
    if (ERR.length > e0) out.err.push(k);
  }
  G.mobs.length = 0; G.boss = null; return out;
}

// ---------------------------------------------------------------- Oberwelt: Biome und Rundreise
export function world(r = 2400, n = 24) {
  const bi = {}; for (let y = -r; y <= r; y += 40) for (let x = -r; x <= r; x += 40) { try { const b = surf(x, y).bi; bi[b] = (bi[b] || 0) + 1; } catch (e) { log('surf', e); } }
  if (G.L !== 0) travel(0, G.spawn.x, G.spawn.y);
  const tour = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283, d = 150 + (i % 6) * 320; let x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d);
    for (let k = 0; k < 60 && !walkable(0, x, y); k++) { x += 3; y += (k % 2) * 3; }
    const e0 = ERR.length; G.player.x = x + 0.5; G.player.y = y + 0.5; R.cam.x = G.player.x * 32; R.cam.y = G.player.y * 32;
    step(30, 'welt ' + x + ',' + y); tour.push([x, y, surf(x, y).bi, ERR.length - e0]);
  }
  G.player.x = G.spawn.x; G.player.y = G.spawn.y; step(5, 'welt zurück');
  return { biomes: bi, tour };
}

// ---------------------------------------------------------------- Höhlen-Ebenen
export function layers() {
  const out = []; const sx = Math.floor(G.spawn.x), sy = Math.floor(G.spawn.y);
  for (let L = 1; L <= 5; L++) {
    const e0 = ERR.length;
    try { descend(L, sx, sy); } catch (e) { log('descend ' + L, e); }
    step(80, 'ebene ' + L);
    // ein Stück durch die Höhle laufen
    G.input.mx = 1; step(40, 'ebene ' + L + ' laufen'); G.input.mx = 0;
    out.push([L, G.L, G.mobs.length, ERR.length - e0]); closeAll();
  }
  travel(0, G.spawn.x, G.spawn.y); step(5, 'zurück'); return out;
}

// ---------------------------------------------------------------- Dimensionen
export function dims() {
  const out = []; const qi0 = G.qi;
  for (const L of [100, 101, 102, 103]) {
    const e0 = ERR.length;
    try { G.dimReturn = { L: 0, x: G.spawn.x, y: G.spawn.y }; W.dimArrive = { x: 0, y: 0 }; travel(L, 0.5, 1.5); realmArrive(L); } catch (e) { log('dim ' + L, e); }
    step(60, 'dim ' + L); closeAll();
    // zu jedem Ziel der Dimension (Kernstätten, Arena) springen
    const goals = [...G.known.values()].filter(k => k.L === L);
    for (const k of goals) { G.player.x = k.x + 0.5; G.player.y = k.y + 3.5; R.cam.x = G.player.x * 32; R.cam.y = G.player.y * 32; step(40, 'dim ' + L + ' ' + k.name); closeAll(); }
    let qt = null; try { qt = questTarget(); } catch (e) { log('questTarget dim ' + L, e); }
    out.push([L, DIMS[L].n, goals.length, G.mobs.length, ERR.length - e0, qt?.label || qt?.hint || '-']);
  }
  G.qi = qi0; travel(0, G.spawn.x, G.spawn.y); step(5, 'zurück'); return out;
}

// ---------------------------------------------------------------- Fenster
export function panels() {
  const list = [['bag', {}], ['bag', { tab: 'craft' }], ['bag', { tab: 'gear' }], ['bag', { tab: 'party' }], ['map', {}], ['settings', {}],
    ...['story', 'seals', 'jobs', 'puz', 'lore', 'best', 'how'].map(t => ['journal', { tab: t }])];
  const out = [];
  for (const [k, o] of list) { const e0 = ERR.length; try { openPanel(k, { ...o }); step(3, 'fenster ' + k); } catch (e) { log('fenster ' + k + ' ' + (o.tab || ''), e); } closeAll(); out.push([k, o.tab || '', ERR.length - e0]); }
  return out;
}

// ---------------------------------------------------------------- Quests: Ziel/Pfeil für jede Quest
export function quests() {
  const qi0 = G.qi, out = [];
  for (let i = 0; i < QUESTS.length; i++) { G.qi = i; G.qp = 0; let t = null; try { t = questTarget(); } catch (e) { log('quest ' + QUESTS[i].id, e); } out.push([QUESTS[i].id, t ? (t.label || t.hint || (t.x != null ? 'Ort' : '?')) : 'kein Ziel']); }
  G.qi = qi0; return out;
}

// ---------------------------------------------------------------- Zwiel
export async function zwiel() {
  const e0 = ERR.length; try { const Z = await import('../js/zwiel.js'); Z.zwiel('start'); step(400, 'zwiel'); Z.zwiel('stop'); step(60, 'zwiel ende'); } catch (e) { log('zwiel', e); }
  return ERR.length - e0;
}

// ---------------------------------------------------------------- Speichern und Laden (ohne Datenbank)
export function saveLoad() {
  const e0 = ERR.length;
  try {
    const p = G.player, d = JSON.parse(JSON.stringify({ v: 1, genV: 7, seed: G.seed, world: serializeWorld(), L: G.L, x: p.x, y: p.y, time: G.time, day: G.day, party: G.party.map(P => ({ id: P.id, hp: P.hp, en: P.en })), act: G.act, inv: G.inv, sel: G.sel, equip: G.equip, coins: G.coins,
      opened: [...G.opened], wps: G.wps, known: [...G.known], flags: G.flags, stats: G.stats, puz: G.puz, qi: G.qi, qp: G.qp, jobs: G.jobs, home: G.home, homeChest: G.homeChest, chests: G.chests, fuel: G.fuel, creative: G.creative, lv: G.lv, xp: G.xp,
      respawn: G.respawn, spawn: G.spawn, playTime: G.playTime, dimReturn: G.dimReturn, name: G.worldName }));
    applySave(d); step(20, 'nach laden');
  } catch (e) { log('saveLoad', e); }
  return ERR.length - e0;
}

// ---------------------------------------------------------------- alles
export async function run(opt = {}) {
  hook(); G.noSave = true; ERR.length = 0; seen.clear(); closeAll();
  const t0 = performance.now(), res = {};
  const part = async (k, f) => { const t = performance.now(); try { res[k] = await f(); } catch (e) { log(k, e); res[k] = 'Abbruch'; } res[k + '_ms'] = Math.round(performance.now() - t); closeAll(); };
  await part('items', items);
  await part('panels', panels);
  await part('quests', quests);
  await part('mobs', () => mobs());
  await part('bosses', () => bosses());
  if (!opt.quick) await part('world', () => world());
  await part('layers', layers);
  await part('dims', dims);
  await part('zwiel', zwiel);
  await part('saveLoad', saveLoad);
  res.ms = Math.round(performance.now() - t0); res.errors = ERR.slice();
  window.__pruef = res; return res;
}
