// Spiellogik: Gruppe & Kampf, Abbau/Bauen/Graben, Wesen-Spawns, Bauwerke beleben, Rätsel, Quests, Heim, Inventar, Herstellen, Speichern
import { DB, OBJ, TOGGLE, K, name, isObj, objInfo, isSolid, digInfo, dropsOf, stackOf, block, DECOKIND, DECO } from './data.js';
import { indoorAt, citiesNear } from './cities.js';
import { TS, drawCell, sheetCell, iconImg, tileColor } from './art.js';
import { W, ID, CS, getF, getB, getA, getH, setF, setB, setA, chunk, walkable, canStep as wCanStep, isCliff, isRamp, isTree, surf, BIOMES, depthInfo, DIMS,
  structuresNear, structAt, rollLoot, lootIdx, serializeWorld, initWorld, findSpawn, unloadFar, CIVS, wonderHere } from './world.js';
import { EL, HEROES, REACT, MOBS, BOSSES, NPCLOOK, villagerLook, lookGender, Mob, Npc, Drop, Shot, Anim, Bits, Txt, Ring, moveBody, Fall } from './entities.js';
import { QUESTS, CHAPTERS, GROUPS, LORE, STORYTALK, HEROJOIN, npcName, npcNameG, npcLine, ROLE, makeJob, PUZZLEKINDS, TEACH, civWe } from './story.js';
import { sfx, step as stepSnd, mineTick, matOf, voice, setMood } from './audio.js';
import { R, darkness } from './render.js';
import { pgInit, pgTick, pgCanSpawn } from './pumpkin.js';
import { regionLv, caveOpenAt, setH, NATURALF, FL0, isFloorL } from './world.js';
import { placeAux } from './facing.js';
import { bossesInit, bossBrain, bossDmgMult } from './bosses.js';
import { heartSeals } from './hearts.js';
import { heartsInit, heartLabel, heartInteract, heartNoMine, heartKill, heartTick, sunDash, hasGift } from './hearts.js';
import { realmsInit, realmArrive, realmLabel, realmInteract, realmNoMine, realmSolved, realmKill, realmTick, realmBreak } from './realms.js';
import { hash, clamp, dist } from './util.js';
import { PH } from './phase.js'; // Weltphasen (Zwiel)
import { sceneTick, sceneOn } from './scene.js';
import { storyTick, storyTalk, storyTarget, idleLine } from './prolog.js';
import { akt1Tick, akt1Talk, akt1Target, akt1Idle, akt1Empty } from './akt1.js';
import { akt2Tick, akt2Talk, akt2Target, akt2Idle } from './akt2.js';
import { akt3Tick, akt3Talk, akt3Target } from './akt3.js';
import { travelTick, fireTalk } from './unterwegs.js';
import { gefTick, gefTalk, gefTarget } from './gefaehrten.js';
import { festTick, festTalk, festTarget, festLabel, festUse, festNoMine } from './festung.js';
import { rbTick, rbLabel, rbUse, rbNoMine, rbTarget } from './rueckblende.js';
import { whTick, whLabel, whUse, whTalk, whNoMine } from './wohltaten.js';
import { kpTick } from './kirospur.js';
import { nhTick, nhTalk, nhLabel, nhUse, nhNoMine } from './nebenherzen.js';
import { nsTick, nsLabel, nsUse, nsNoMine, nsTarget } from './nachspiel.js';
import { frBind, frLabel, frUse, coolLava } from './feuerreich.js';
import { SPRUNG } from './sprungfeder.js';
import { hasH } from './world.js';
import { wrSpawnKind } from './wasserreich.js';
import { lightLabel, lightUse, lightTick } from './lichtraetsel.js'; // Lichträtsel mit Spiegeln
const LAPI = { get G() { return G; }, get UI() { return UI; }, sfx: (...a) => sfx(...a), fx: (x, y) => G.fx.push(new Bits(x, y, ['#ffe27a', '#fff6c0', '#ffb84a'], 10, { v: 0.9, up: 1.2 })) }; // Wasserreich: Wesen je Boden // Feuerreich: Geysire, Lavaschmiede, Schrein, Sinterbrunnen, Lava kühlen
import { skBind, skLabel, skUse, drawLine, canDraw, skSpawnKind } from './skizzenreich.js'; // Kritzelreich: Bleistift, Radiergummi, Boote, Kranichtürme
import { hfx, heroFxSheet, HAnim, Zap } from './heldenfx.js'; // Helden-Effekte (Angriff, Treffer, E, Q)

export const UI = {}; // wird von ui.js gefüllt (toast, banner, dialog, panel, refresh…)
export const G = {
  L: 0, time: 0.32, day: 1, player: null, party: [], act: 0, inv: new Array(36).fill(null), sel: 0, equip: [null, null, null, null], coins: 0,
  mobs: [], npcs: [], drops: [], shots: [], fx: [], fxTop: [], labels: [], opened: new Set(), wps: [], known: new Map(), spawned: new Set(),
  flags: {}, stats: { kills: {}, solved: {}, solvedIds: [], bosses: {}, lore: [], dims: [], depthMax: 0, crafted: {}, steps: 0 }, puz: {}, qi: 0, qp: 0, jobs: [],
  home: null, homeChest: new Array(27).fill(null), chests: {}, fuel: 0, creative: false, lv: 1, xp: 0, target: null, mine: null, dig: null, hl: null, ctx: null,
  input: { mx: 0, my: 0, atk: false, mineHold: false, dig: false }, tap: null, dead: false, boss: null, seed: 1, playTime: 0, event: null,
};
const FURN = new Set([OBJ.BED, OBJ.DESK, OBJ.CHAIR, OBJ.SHELF, OBJ.STALL, OBJ.WELL, OBJ.LAMP, OBJ.FENCE, OBJ.POT, OBJ.ANVIL, OBJ.CAULDRON, OBJ.BARREL, OBJ.CRATE, OBJ.BANNER, OBJ.HEARTH, OBJ.PTREE, OBJ.HOMESTONE, OBJ.SIGN, OBJ.CAMPFIRE, OBJ.TENT, OBJ.PILLAR, OBJ.STATUE]);
export const hour = () => (G.time % 1) * 24;
export const isNight = () => { const h = hour(); return h > 20.5 || h < 5; };

// ---------------------------------------------------------------- Held (spielbare Figur)
class Hero {
  constructor() { this.x = 0.5; this.y = 0.5; this.dir = 'down'; this.fx = 1; this.t = 0; this.isPlayer = true; this.r = 0.26; this.atkT = 0; this.combo = 0; this.dashT = 0; this.iT = 0; this.flash = 0; this.jump = null; this.castT = 0; }
  get P() { return G.party[G.act]; }
  update(dt) {
    this.t += dt; this.iT = Math.max(0, this.iT - dt); this.flash = Math.max(0, this.flash - dt); this.castT = Math.max(0, this.castT - dt);
    if (this.bed) { this.bed.t += dt; this.moving = false; this.x = this.bed.x; this.y = this.bed.y; if (Math.random() < dt * 1.6) G.fx.push(new Txt(this.x + 0.35, this.y - 0.9, 'z', '#d8e4ff')); return; }
    if (this.seat && (this.seat.L !== G.L || G.dead)) this.seat = null; if (this.bed && (this.bed.L !== G.L || G.dead)) this.bed = null;
    if (this.seat) { const S = this.seat, I = G.input; S.t += dt; this.moving = false;
      if ((!G.dlg && !G.panel && (Math.hypot(I.mx, I.my) > 0.3 || I.atk)) || this.iT > 0) { this.seat = null; this.x = S.back.x; this.y = S.back.y; } // aufstehen
      else { this.x = S.x; this.y = S.y; S.rt = (S.rt || 0) + dt;
        if (S.rt >= 1.5) { S.rt = 0; if (!G.mobs.some(m => m.D?.beh !== 'passive' && dist(m.x, m.y, this.x, this.y) < 8)) { let up = false; for (const P of G.party) { const mx = heroStats(P).max; if (P.hp > 0 && P.hp < mx) { P.hp = Math.min(mx, P.hp + Math.ceil(mx * 0.03)); up = true; } } if (up) UI.refresh?.(); } }
        return; } }
    if (this.jump) { const j = this.jump; j.t += dt / (j.d || 0.32); const k = Math.min(1, j.t); this.x = j.x0 + (j.x1 - j.x0) * k; this.y = j.y0 + (j.y1 - j.y0) * k; this.z = Math.sin(k * Math.PI) * (j.hz || 0.5); if (k >= 1) { const f = j.land; this.jump = null; this.z = 0; sfx('place'); f?.(); } return; }
    const I = G.input; let mx = I.mx, my = I.my; const l = Math.hypot(mx, my);
    if (G.dlg || G.panel) mx = my = 0;
    const spd = (this.dashT > 0 ? 9 : 4.6) * (this.atkT > 0.05 ? 0.35 : 1) * (this.inWater ? (G.equip[0]?.k === 'wq_helmet' ? 0.88 : 0.55) : 1) * (this.inLava ? 0.5 : 1) * (G.spdMul ? G.spdMul(this) : 1);
    if (this.dashT > 0) { this.dashT -= dt; mx = this.dvx; my = this.dvy; }
    this.moving = false;
    if (Math.hypot(mx, my) > 0.12) {
      const n = Math.hypot(mx, my), vx = mx / Math.max(1, n) * spd, vy = my / Math.max(1, n) * spd;
      if (this.atkT <= 0 || this.dashT > 0) { if (Math.abs(mx) > Math.abs(my) * 0.8) { this.dir = mx > 0 ? 'right' : 'left'; this.fx = mx > 0 ? 1 : -1; } else this.dir = my > 0 ? 'down' : 'up'; }
      const ox = this.x, oy = this.y; moveBody(G, this, vx, vy, dt, this.r);
      this.moving = Math.abs(this.x - ox) + Math.abs(this.y - oy) > 0.001;
      if (this.moving) { G.stats.steps++; stepSnd(stepMat(Math.floor(this.x), Math.floor(this.y))); }
    }
    this.inWater = getF(G.L, Math.floor(this.x), Math.floor(this.y)) === ID.water;
    this.lavaTick(dt);
    if (this.atkT > 0) this.atkT -= dt;
  }
  // Lava: drinnen 12 % des Lebens je Treffer (Rüstung mindert, Glut-Helden nur die Hälfte; beim Ausweichen unverwundbar),
  // danach brennt man noch 3 s nach (3 % je Sekunde) – Wasser löscht sofort
  lavaTick(dt) {
    const fx = Math.floor(this.x), fy = Math.floor(this.y), b = getB(G.L, fx, fy);
    this.inLava = !this.jump && getF(G.L, fx, fy) === ID.lava && !(b && objInfo(b)?.step);
    if (G.dead || !this.P) return;
    const S = heroStats(this.P), fire = this.P.def.el === 0 ? 0.5 : 1;
    if (this.inLava) {
      this.burnT = 3;
      if (!G.flags.lavaTip) { G.flags.lavaTip = 1; UI.toast?.('Autsch, Lava! Schnell raus – oder mit Umschalt darüber hinweghuschen.'); }
      if (this.iT <= 0 && this.dashT <= 0) hurtPlayer(S.max * 0.12 * fire, null, 0);
      if (Math.random() < dt * 14) G.fx.push(new Bits(this.x, this.y - 0.2, ['#ff6a1a', '#ffd25a', '#ff9a2a'], 2, { v: 0.4, up: 0.9 }));
    } else if (this.burnT > 0) {
      if (this.inWater) { this.burnT = 0; sfx('splash'); G.fx.push(new Bits(this.x, this.y - 0.6, ['#e8f4ff', '#c8d8e8'], 6, { v: 0.5, up: 0.8 })); return; } // gelöscht
      const k0 = Math.floor(this.burnT); this.burnT -= dt;
      if (Math.floor(this.burnT) < k0 && this.burnT > 0) { this.P.hp = Math.max(1, this.P.hp - Math.max(1, Math.round(S.max * 0.03 * fire))); this.flash = 0.12; G.fx.push(new Txt(this.x, this.y - 1.4, Math.max(1, Math.round(S.max * 0.03 * fire)), '#ff9a3a')); UI.refresh?.(); }
      if (Math.random() < dt * 9) G.fx.push(new Bits(this.x + (Math.random() - 0.5) * 0.3, this.y - 0.7, ['#ff6a1a', '#ffd25a'], 1, { v: 0.2, up: 1 }));
    }
  }
  facing() { return { down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] }[this.dir]; }
  // Sitzen und Liegen: Bilder aus dem Bogen hero_pose (Reihe je Held: Brix, Mira, Volt, Fern; Spalte 0 Sitz vorn, 1 Sitz seitlich, 2 liegt schlafend, 3 Schneidersitz)
  drawRest(g, X, Y, P) {
    const row = Math.max(0, ['brix', 'mira', 'volt', 'fern'].indexOf(P.id ?? P.def?.id)), S = this.seat, pose = this.bed ? 2 : S.side ? 1 : 0, c = sheetCell('hero_pose', row * 4 + pose);
    const breathe = Math.sin((this.bed ? this.bed.t : S.t) * 2.2) * 0.6;
    if (c) {
      if (this.bed) drawCell(g, 'hero_pose', row * 4 + 2, X, Y + 4, { scale: 0.62 });
      else { g.fillStyle = 'rgba(20,14,40,.22)'; g.beginPath(); g.ellipse(X, Y + 2, 8, 3, 0, 0, 7); g.fill(); drawCell(g, 'hero_pose', row * 4 + pose, X, Y + 3 + breathe * 0.4, { scale: 0.62, flip: S.side < 0 }); }
      return; }
    // ohne Posenbogen: stehendes Bild, beim Sitzen unten abgeschnitten und tiefer, im Bett quer gelegt
    const H = P.def;
    if (this.bed) { g.save(); g.translate(Math.round(X), Math.round(Y - 6)); g.rotate(-Math.PI / 2); drawCell(g, H.sheet, 0, 0, 12, { scale: 0.62 }); g.restore(); return; }
    g.save(); g.beginPath(); g.rect(X - 30, Y - 60, 60, 54); g.clip(); drawCell(g, H.sheet, S.side ? 8 : 0, X, Y + 5 + breathe * 0.4, { scale: 0.62, flip: S.side < 0 }); g.restore();
  }
  draw(g, ox, oy) {
    const P = this.P, H = P.def, X = this.x * TS - ox, Y = this.y * TS - oy - (this.z || 0) * TS;
    if (this.seat || this.bed) return this.drawRest(g, X, Y, P);
    g.fillStyle = 'rgba(20,14,40,.3)'; g.beginPath(); g.ellipse(X, this.y * TS - oy + 1, 9, 3.5, 0, 0, 7); g.fill();
    let cell, flip = false;
    const wf = this.moving ? ((this.t * (this.dashT > 0 ? 14 : 9)) | 0) % 4 : 0;
    if (this.atkT > 0) { cell = this.atkT > this.atkDur * 0.55 ? 12 : 13; flip = this.fx < 0; }
    else if (this.castT > 0) cell = 14;
    else if (G.victoryT > 0) cell = 15;
    else if (this.dir === 'down') cell = wf; else if (this.dir === 'up') cell = 4 + wf; else { cell = 8 + wf; flip = this.dir === 'left'; }
    const blink = this.iT > 0 && ((this.t * 20) | 0) % 2;
    if (this.inWater || this.inLava) { g.save(); g.beginPath(); g.rect(X - 30, Y - 60, 60, this.inLava ? 52 : 56); g.clip(); } // in Lava sinkt man tiefer ein
    if (this.jump && G.equip[SPRUNG.slot]?.k === SPRUNG.k) { const s = sheetCell('sprungfeder', 2); if (s) g.drawImage(s.im, s.sx, s.sy, s.w, s.h, Math.round(X - 10), Math.round(Y - 8), 20, 20); } // Sprungfedern unter den Füßen
    if (!blink) drawCell(g, H.sheet, cell, X, Y, { scale: 0.62, flip });
    if (!blink && (this.inLava || this.burnT > 0) && ((this.t * 12) | 0) % 2) { // Glühen in Lava, Flackern beim Nachbrennen
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = this.inLava ? 0.5 : 0.3; g.filter = 'sepia(1) saturate(8) hue-rotate(-25deg)'; drawCell(g, H.sheet, cell, X, Y, { scale: 0.62, flip }); g.restore(); }
    if (this.inWater) { g.restore(); g.fillStyle = 'rgba(200,240,255,.7)'; g.fillRect(X - 9, Y - 4, 18, 1); }
    else if (this.inLava) { g.restore(); g.fillStyle = '#ffd25a'; g.fillRect(X - 10, Y - 8, 20, 1); g.fillStyle = 'rgba(255,106,26,.85)'; g.fillRect(X - 11, Y - 7, 22, 2); }
    // gehaltene Waffe beim Schlag
    const it = G.inv[G.sel];
    if (this.atkT > 0 && it && (DB.tool[it.k])) { const k = 1 - this.atkT / this.atkDur, a = (this.fx > 0 ? -1.2 + k * 2.2 : Math.PI + 1.2 - k * 2.2); g.save(); g.translate(X + this.fx * 6, Y - 16); g.rotate(a + Math.PI / 4); g.drawImage(iconImg(it.k), 0, -16, 16, 16); g.restore(); }
  }
}
function stepMat(x, y) { const f = getF(G.L, x, y); if (f === ID.water) return 'water'; const b = block(f); const m = matOf(b); return m === 'stone' && /Gras|Moos|Wald/.test(b?.n || '') ? 'grass' : m === 'leaf' ? 'grass' : m; }

// ---------------------------------------------------------------- Gruppe
export function heroStats(P) {
  const lv = G.lv, H = P.def; let def = H.def; for (const e of G.equip) if (e) def += (DB.eqw[e.k]?.d || 0) * 2;
  const homeB = G.home ? (G.home.lv - 1) * 0.05 : 0;
  return { max: Math.round(H.hp * (1 + (lv - 1) * 0.11) * (1 + homeB)), atk: Math.round(H.atk * (1 + (lv - 1) * 0.09) * (1 + (G.flags.trophy || 0) * 0.03)), def };
}
function addHero(id, silent) {
  if (G.party.some(p => p.id === id)) return; const def = HEROES.find(h => h.id === id); const P = { id, def, hp: 1, en: 0, cdE: 0 }; P.hp = heroStats(P).max; G.party.push(P);
  if (!silent) { UI.banner?.('Neues Gruppenmitglied', def.n + ' · ' + def.role, 'hero:' + id); UI.say?.(HEROJOIN[id]); sfx('levelup'); }
}
export function swapHero(i) {
  if (i === G.act || !G.party[i] || G.party[i].hp <= 0) return; G.act = i; sfx('swap');
  const p = G.player; G.fx.push(new Anim('fx2', 12, p.x, p.y - 0.5, { sc: 0.8 })); UI.refresh?.();
}

// ---------------------------------------------------------------- Inventar
export function give(k, n = 1, o = {}) {
  k = K(k); if (k === 'coin') { G.coins += n; sfx('coin'); return true; }
  const mx = stackOf(k); let left = n;
  for (let i = 0; i < G.inv.length && left > 0; i++) { const s = G.inv[i]; if (s && s.k === k && s.n < mx && !DB.tool[k]) { const a = Math.min(left, mx - s.n); s.n += a; left -= a; } }
  for (let i = 0; i < G.inv.length && left > 0; i++) if (!G.inv[i]) { const a = Math.min(left, mx); G.inv[i] = { k, n: a }; if (DB.tool[k]) G.inv[i].du = o.du ?? DB.tool[k].du; left -= a; }
  const got = n - left; if (got > 0) { if (!o.quiet) { UI.pickup?.(k, got); sfx('pickup'); } questEvent('get', k); UI.refresh?.(); }
  give.left = left; return left === 0;
}
export const count = k => { k = K(k); let n = 0; for (const s of G.inv) if (s && s.k === k) n += s.n; return n; };
const countAny = ks => ks.reduce((a, k) => a + count(k), 0);
export function take(k, n) { k = K(k); for (let i = G.inv.length - 1; i >= 0 && n > 0; i--) { const s = G.inv[i]; if (s && s.k === k) { const a = Math.min(n, s.n); s.n -= a; n -= a; if (!s.n) G.inv[i] = null; } } UI.refresh?.(); return n === 0; }
function dropItem(k, n, x, y, o) { const d = new Drop(k, n, x, y, o); G.drops.push(d); }

// ---------------------------------------------------------------- Herstellen
export function stationsNear() {
  const st = new Set(['hand']); const p = G.player, px = Math.floor(p.x), py = Math.floor(p.y);
  for (let y = py - 4; y <= py + 4; y++) for (let x = px - 4; x <= px + 4; x++) { const b = getB(G.L, x, y); if (!b) continue;
    if (b === DB.ids.table || b === OBJ.DESK) st.add('table'); if (b === DB.ids.saw) st.add('saw'); if (b === DB.ids.loom) st.add('loom'); if (b === DB.ids.furnace) st.add('furnace');
    if (b === OBJ.CAMPFIRE || b === OBJ.HEARTH) st.add('fire'); if (b === OBJ.ANVIL) { st.add('anvil'); st.add('table'); } if (b === OBJ.CAULDRON) st.add('cauldron');
    if (b === DECO.frForge) { st.add('furnace'); st.add('fire'); } if (b === DECO.frAnvil) { st.add('anvil'); st.add('table'); } } // Feuerreich: Lavaschmiede, Amboss
  if (G.creative) ['table', 'saw', 'loom', 'furnace', 'fire', 'anvil', 'cauldron'].forEach(s => st.add(s));
  return st;
}
export function canCraft(r, mult = 1) { if (G.creative) return true; for (const g of r.ing) if (countAny(g.alts) < g.n * mult) return false; return true; }
export function craft(r, times = 1) {
  let made = 0;
  for (let t = 0; t < times; t++) {
    if (!canCraft(r)) break;
    if (!G.creative) for (const g of r.ing) { let need = g.n; for (const k of g.alts) { const h = Math.min(need, count(k)); if (h) { take(k, h); need -= h; } if (!need) break; } }
    give(r.o, r.n, { quiet: true }); made++;
    G.stats.crafted[r.o] = (G.stats.crafted[r.o] || 0) + 1; questEvent('craft', r.o);
  }
  if (made) { sfx('craft'); UI.pickup?.(r.o, r.n * made); }
  return made;
}
// Schmelzen (Ofen) & Kochen (Feuer): SMELT-Tabelle aus BlockCraft
export const smeltList = () => Object.entries(DB.smelt).map(([i, o]) => ({ i: K(i), o: K(o) }));
export function smelt(i, o, n = 1) {
  let made = 0;
  for (let t = 0; t < n; t++) {
    if (count(i) < 1) break;
    if (G.fuel < DB.cookT && !G.creative) { // Brennstoff nachlegen
      const fu = Object.entries(DB.fuel).map(([k, v]) => [K(k), v]).filter(([k]) => count(k) > 0).sort((a, b) => b[1] - a[1])[0];
      if (!fu) { UI.toast?.('Kein Brennstoff (Kohle, Holz, Bretter …)'); sfx('error'); break; }
      take(fu[0], 1); G.fuel += fu[1];
    }
    take(i, 1); if (!G.creative) G.fuel -= DB.cookT; give(o, 1, { quiet: true }); made++;
  }
  if (made) { sfx('craft'); UI.pickup?.(o, made); }
  return made;
}

// ---------------------------------------------------------------- Welt-Hilfen für Wesen
G.solidAt = (x, y) => {
  const b = getB(G.L, x, y); if (!b) return false; if (isTree(G.L, x, y)) return true;
  if (b === OBJ.DOOR || b === OBJ.GATE) return !(getA(G.L, x, y) & 1);
  if (isRamp(G.L, x, y)) return false; return isSolid(b);
};
// Tiefes Wasser (kein Land im Umkreis von 3 Feldern) lässt sich nicht durchwaten – Gaben öffnen den Weg (hearts.js)
export const deepWater = (x, y) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (getF(0, x + dx, y + dy) !== ID.water) return false; return true; };
G.canStep = (ax, ay, bx, by, e) => {
  if (e.isPlayer && getB(G.L, bx, by) === OBJ.PUSH) { tryPush(ax, ay, bx, by); return false; }
  if (e.fly) return !G.solidAt(bx, by) && getF(G.L, bx, by) !== 0;
  if (!e.isPlayer && getF(G.L, bx, by) === ID.water && !e.D?.swim) return false;
  // Lava (18.12.): die Spielfigur kann hineinlaufen, -ausweichen oder hineingestoßen werden und verbrennt dann (Hero.update); Gegner meiden sie
  if (e.isPlayer && getF(G.L, bx, by) === ID.lava) { const b = getB(G.L, bx, by); return !isCliff(G.L, bx, by) && !(b && isSolid(b)) && getH(G.L, ax, ay) === getH(G.L, bx, by); }
  if (e.isPlayer && getF(G.L, bx, by) === ID.water) { const f = getF(G.L, bx, by); return !isCliff(G.L, bx, by) && !(getB(G.L, bx, by) && isSolid(getB(G.L, bx, by))) && (G.L > 0 || getH(G.L, ax, ay) === getH(G.L, bx, by)) && f === ID.water && (G.L > 0 || hasGift('tide') || !deepWater(bx, by)); }
  return wCanStep(G.L, ax, ay, bx, by);
};
G.tryLedge = e => { // Sprung über eine Kante nach Süden
  if (e.jump || G.L !== 0) return; const x = Math.floor(e.x), y = Math.floor(e.y);
  if (isCliff(0, x, y + 1) && !isRamp(0, x, y + 1) && getH(0, x, y) - getH(0, x, y + 2) === 1 && walkable(0, x, y + 2)) { e.jump = { x0: e.x, y0: e.y, x1: e.x, y1: y + 2.5, t: 0 }; sfx('dash'); }
};
function tryPush(ax, ay, bx, by) {
  const now = performance.now(); if (now - (G.pushT || 0) < 260) return; G.pushT = now;
  const dx = bx - ax, dy = by - ay, tx = bx + dx, ty = by + dy, tb = getB(G.L, tx, ty);
  if ((tb && tb !== OBJ.PLATE) || !walkable(G.L, tx, ty) && tb !== OBJ.PLATE) { sfx('error'); return; }
  const onPlate = getA(G.L, bx, by) === 2;
  setB(G.L, bx, by, onPlate ? OBJ.PLATE : 0, 0); setB(G.L, tx, ty, OBJ.PUSH, tb === OBJ.PLATE ? 2 : 0); sfx('lever');
  G.fx.push(new Bits(tx + 0.5, ty + 0.5, ['#c8c0b0', '#8a8478'], 6));
  checkPlates();
}

// ---------------------------------------------------------------- Kampf
export const shieldBlock = T => Math.min(0.45, 0.2 + (T.tier || 1) * 0.04);
function weaponOf() { const it = G.inv[G.sel]; if (it && DB.tool[it.k]) return { k: it.k, T: DB.tool[it.k], slot: it }; return null; }
export function attack() {
  const p = G.player, P = p.P; if (p.atkT > 0.08 || G.dead || p.jump) return;
  const W0 = weaponOf(), S = heroStats(P), H = P.def;
  // Der Kampfstil gehört dem Helden (HEROES.style): Spitzhacke, Schwert & Co. in der Hand ändern nur den Schaden.
  // Früher fiel jeder Held mit irgendeinem Werkzeug in der Hand auf Brix' Nahkampf zurück.
  const style = H.style || (H.ranged ? 'shot' : 'melee'), sling = style === 'melee' && W0?.T.tp === 'sling'; // Schleuder: nur Brix wirft Steine
  const tp = style === 'melee' ? W0?.T.tp : null; // Waffenform zählt nur beim Nahkampf
  const dur = style === 'blades' ? 0.18 : style === 'shot' ? 0.26 : tp === 'dagger' ? 0.2 : tp === 'hammer' || tp === 'axe' ? 0.42 : tp === 'spear' ? 0.34 : 0.28;
  p.atkT = p.atkDur = dur; p.combo = (p.combo + 1) % 3;
  autoFace(p);
  const [fx, fy] = p.facing(), base = S.atk + (W0 ? W0.T.dmg * 2.2 : 3), mult = p.combo === 2 ? 1.5 : 1;
  G.lastAtk = { hero: H.id, style }; // für Tests und Anzeige
  if (style === 'shot' || sling) {
    const a = aimAngle(p); sfx('shoot');
    const kind = style === 'shot' ? H.shot : 'rock';
    G.shots.push(new Shot({ x: p.x + Math.cos(a) * 0.4, y: p.y - 0.3 + Math.sin(a) * 0.4, a, kind, friendly: true, dmg: base * mult * 0.9, el: null, life: 0.9, hs: style === 'shot' ? heroFxSheet(H.id) : null, hero: H.id, pierce: H.id === 'fern' && p.combo === 2 ? 1 : 0 }));
    if (sling) wear(W0.slot);
    for (const h of G.swingHooks || []) h(p.x, p.y - 0.3, a, 1.3, 0.8); // Netze direkt vor dir zerreißt auch der Schuss
    return;
  }
  if (style === 'blades') return bladeAttack(p, P, base * mult, fx, fy);
  sfx(p.combo === 2 ? 'swing2' : 'swing');
  const reach = tp === 'spear' ? 2.2 : tp === 'dagger' ? 1.2 : tp === 'hammer' ? 1.7 : 1.55, arc = tp === 'spear' ? 0.5 : tp === 'scythe' ? 3.2 : tp === 'hammer' || tp === 'axe' ? 1.4 : 1.1;
  const cx = p.x + fx * 0.6, cy = p.y - 0.3 + fy * 0.6, ang = Math.atan2(fy, fx);
  if (!hfx(G, H.id, 'atk', cx, cy, { sc: (tp === 'hammer' ? 1.05 : 0.85) * (p.combo === 2 ? 1.2 : 1), flip: fx < 0, rot: fy ? ang : 0, dur: dur + 0.06, fade: 0.3 }))
    G.fx.push(new Anim('fx1', 0, cx, cy, { sc: tp === 'hammer' ? 0.9 : 0.7, flip: fx < 0, rot: fy ? ang : 0, dur: dur }));
  let hit = 0;
  for (const m of G.mobs) {
    const dx = m.x - p.x, dy = m.y - 0.3 - (p.y - 0.3), d = Math.hypot(dx, dy); if (d > reach + m.r) continue;
    let da = Math.abs(Math.atan2(dy, dx) - ang); if (da > Math.PI) da = 2 * Math.PI - da; if (da > arc && d > 0.6) continue;
    const kb = tp === 'hammer' ? 5 : tp === 'axe' ? 3.5 : 2.2;
    damageMob(m, base * mult * (0.9 + Math.random() * 0.2), { kb: [dx / (d || 1) * kb, dy / (d || 1) * kb], crit: Math.random() < 0.12, hero: H.id });
    hit++; P.en = Math.min(100, P.en + 2.5);
  }
  for (const h of G.swingHooks || []) h(p.x, p.y - 0.3, ang, reach, arc);
  // Pflanzen/Gras vor dir werden mitgemäht
  const tx = Math.floor(p.x + fx * 0.9), ty = Math.floor(p.y + fy * 0.9), b = getB(G.L, tx, ty);
  if (b && ((!isObj(b) && block(b)?.ns && !isTree(G.L, tx, ty)) || (isObj(b) && objInfo(b)?.deco === 'f' && objInfo(b).walk))) breakBlock(tx, ty, b);
  if (hit && W0) wear(W0.slot);
}
// Volt: schnelle Blitzklingen (kurz, breit), der erste Treffer springt als Kettenblitz auf einen weiteren Gegner über
function bladeAttack(p, P, dmg, fx, fy) {
  const W0 = weaponOf(), reach = 1.5, arc = 1.3, ang = Math.atan2(fy, fx), cx = p.x + fx * 0.55, cy = p.y - 0.3 + fy * 0.55;
  sfx(p.combo === 2 ? 'swing2' : 'swing');
  if (!hfx(G, 'volt', 'atk', cx, cy, { sc: p.combo === 2 ? 1.05 : 0.85, flip: fx < 0, rot: fy ? ang : 0, dur: 0.24, fade: 0.35 }))
    G.fx.push(new Anim('fx1', 12, cx, cy, { sc: 0.5, dur: 0.2 }));
  let first = null, hit = 0;
  for (const m of [...G.mobs]) {
    const dx = m.x - p.x, dy = m.y - 0.3 - (p.y - 0.3), d = Math.hypot(dx, dy); if (d > reach + m.r) continue;
    let da = Math.abs(Math.atan2(dy, dx) - ang); if (da > Math.PI) da = 2 * Math.PI - da; if (da > arc && d > 0.6) continue;
    damageMob(m, dmg * (0.9 + Math.random() * 0.2), { kb: [dx / (d || 1) * 1.6, dy / (d || 1) * 1.6], crit: Math.random() < 0.18, hero: 'volt' });
    first ||= m; hit++; P.en = Math.min(100, P.en + 2.5);
  }
  if (first) { // Kettenblitz
    let nb = null, bd = 3; for (const m of G.mobs) { if (m === first || m.dead || (!m.hostile && !m.boss && m.D.beh === 'passive')) continue; const d = dist(m.x, m.y, first.x, first.y); if (d < bd) { bd = d; nb = m; } }
    if (nb) { G.fx.push(new Zap(first.x, first.y - 0.5, nb.x, nb.y - 0.5)); damageMob(nb, dmg * 0.5, { hero: 'volt' }); }
  }
  for (const h of G.swingHooks || []) h(p.x, p.y - 0.3, ang, reach, arc);
  if (hit && W0) wear(W0.slot);
}
function wear(slot) { if (G.creative || slot.du == null) return; slot.du--; if (slot.du <= 0) { const i = G.inv.indexOf(slot); if (i >= 0) G.inv[i] = null; UI.toast?.(name(slot.k) + ' ist zerbrochen!'); sfx('break'); } UI.refresh?.(); }
function autoFace(p) { const m = nearestMob(p.x, p.y, 3.2); if (!m) return; const dx = m.x - p.x, dy = m.y - p.y; if (Math.abs(dx) > Math.abs(dy)) { p.dir = dx > 0 ? 'right' : 'left'; p.fx = dx > 0 ? 1 : -1; } else p.dir = dy > 0 ? 'down' : 'up'; }
function aimAngle(p) { const m = nearestMob(p.x, p.y, 8); if (m) return Math.atan2(m.y - 0.3 - (p.y - 0.3), m.x - p.x); const [fx, fy] = p.facing(); return Math.atan2(fy, fx); }
function nearestMob(x, y, r) { let b = null, bd = r; for (const m of G.mobs) { if (!m.hostile && !m.boss && m.D.beh === 'passive') continue; const d = dist(x, y, m.x, m.y); if (d < bd) { bd = d; b = m; } } return b; }
export function damageMob(m, dmg, o = {}) {
  if (m.dead) return; if (!o.dot) m.hurtT = 0.3; if (m.D.hit) { m.D.hit(m, dmg, o, G); return; }
  if (G.dmgMod) { dmg = G.dmgMod(m, dmg, o); if (!(dmg > 0)) return; }
  let mult = 1, react = null;
  if (o.el != null) {
    if (m.aura && m.aura.el !== o.el) { const key = [m.aura.el, o.el].sort().join('+'); react = REACT[key]; if (react) { mult *= react[1]; reactionFx(m, key, dmg); m.aura = null; } }
    else m.aura = { el: o.el, t: 6 };
  }
  if (o.crit) mult *= 1.8;
  if (m.boss) { const bm = bossDmgMult(m, o); if (!bm) { if (!o.dot) G.fx.push(new Txt(m.x, m.y - 1.3, 'Immun', '#cfd8ff')); return; } mult *= bm; }
  const d = Math.max(1, Math.round(dmg * mult * 60 / (60 + m.def * 3)));
  m.hp -= d; m.flash = 0.12; if (o.kb && !m.boss) m.kb = o.kb; if (m.D.beh === 'neutral' || m.D.beh === 'passive') { m.anger = m.D.beh === 'neutral'; m.flee = 3; }
  G.fx.push(new Txt(m.x, m.y - 1.3, d, o.crit ? '#ffd34a' : o.el != null ? EL[o.el].col : '#ffffff', o.crit || !!react));
  if (!o.dot) { sfx(o.crit ? 'crit' : 'hit'); if (!(o.hero && hfx(G, o.hero, 'hit', m.x, m.y - 0.5, { sc: o.crit ? 0.9 : 0.7, dur: 0.26, fade: 0.3 }))) G.fx.push(new Anim('fx2', 4, m.x, m.y - 0.5, { sc: 0.5, dur: 0.2 })); if (o.crit) R.shake = Math.max(R.shake, 3); }
  if (react) { UI.react?.(react[0]); sfx('react'); }
  if (m.D.snd && Math.random() < 0.4) voice(m.D.snd, 0.8);
  if (m.hp <= 0) killMob(m);
  if (m.boss) UI.bossBar?.(m);
}
function reactionFx(m, key, dmg) {
  G.fx.push(new Txt(m.x, m.y - 2, REACT[key][0], '#fff3a0', true));
  if (key === '0+2') { G.fx.push(new Anim('fx3', 12, m.x, m.y - 0.4, { sc: 0.9 })); for (const o of G.mobs) if (o !== m && dist(o.x, o.y, m.x, m.y) < 2.5) damageMob(o, dmg * 0.8, {}); R.shake = 5; }
  else if (key === '0+3') m.burn = 6;
  else if (key === '1+2') { let n = 0; for (const o of G.mobs) if (o !== m && n < 3 && dist(o.x, o.y, m.x, m.y) < 4) { n++; damageMob(o, dmg * 0.6, {}); G.fx.push(new Anim('fx1', 12, o.x, o.y - 0.5, { sc: 0.5 })); } }
  else if (key === '1+3') { for (const P of G.party) if (P.hp > 0) P.hp = Math.min(heroStats(P).max, P.hp + heroStats(P).max * 0.08); G.fx.push(new Anim('fx2', 12, G.player.x, G.player.y - 0.5, { sc: 0.7 })); }
  else if (key === '2+3') { G.party[G.act].en = Math.min(100, G.party[G.act].en + 12); }
  else if (key === '0+1') G.fx.push(new Anim('fx2', 8, m.x, m.y - 0.6, { sc: 0.8 }));
}
function killMob(m) {
  m.dead = true; const D = m.D; G.mobs.splice(G.mobs.indexOf(m), 1);
  for (const h of G.killHooks || []) h(m);
  if (m.boss && D.anim && sheetCell(D.anim, 12)) G.fx.push(new Fall(m)); // Bosstod aus dem Animationsblatt
  else G.fx.push(new Anim('fx2', 8, m.x, m.y - 0.4, { sc: 0.8 }));
  G.fx.push(new Bits(m.x, m.y - 0.4, ['#fff', '#ffd', '#cbb'], 10));
  for (const [k, a, b, p = 1] of D.drops || []) if (Math.random() < p) { const n = a + ((Math.random() * (b - a + 1)) | 0); if (n > 0) dropItem(k, n, m.x, m.y); }
  if (m.hostile || m.boss) { const c = Math.round((2 + m.lv * 0.8) * (m.boss ? 25 : m.elite ? 4 : 1)); if (Math.random() < 0.7 || m.boss) dropItem('coin', c, m.x, m.y); }
  G.stats.kills[m.kind] = (G.stats.kills[m.kind] || 0) + 1;
  { const n = G.stats.kills[m.kind], tier = n === 10 ? 1 : n === 30 ? 2 : n === 100 ? 3 : 0; if (tier && !m.boss) { gainXp(25 * tier * tier); G.coins += 12 * tier * tier; UI.toast?.('Wesenbuch: ' + (m.D?.n || m.kind) + ' ' + '★'.repeat(tier) + ' · +' + 12 * tier * tier + ' Münzen'); } }
  gainXp(Math.round((D.xp || 2) * (1 + m.lv * 0.25) * (m.elite ? 3 : 1) * (m.boss ? 1 : 1)));
  G.party[G.act].en = Math.min(100, G.party[G.act].en + (m.boss ? 40 : 6));
  questEvent('kill', m.kind, m); realmKill(m); heartKill(m);
  if (m.boss) {
    G.stats.bosses[m.kind] = (G.stats.bosses[m.kind] || 0) + 1; G.boss = null; UI.bossBar?.(null); sfx('levelup'); R.shake = 8;
    if (m.home) G.flags['boss:' + m.home] = 1; G.victoryT = 2.5;
    UI.banner?.('Boss bezwungen', D.n, null); questEvent('boss', m.kind);
    if (QUESTS[G.qi]?.s.free && !G.flags.captiveAt) { G.flags.captiveAt = { L: G.L, x: m.x, y: m.y }; captiveTick(9); }
    if (m.home && !G.flags['bosschest:' + m.home]) G.flags['bosschest:' + m.home] = 1;
    setMoodFor(true);
  }
}
export function hurtPlayer(dmg, src, el) {
  const p = G.player, P = p.P; if (p.iT > 0 || G.dead || p.dashT > 0) return;
  const W0 = weaponOf(), blk = W0?.T.tp === 'shield' ? 1 - shieldBlock(W0.T) : 1; if (blk < 1) wear(W0.slot); // Schild in der Hand fängt einen Teil ab
  const S = heroStats(P), d = Math.max(1, Math.round(dmg * 50 / (50 + S.def) * (G.shieldT > 0 ? 0.55 : 1) * blk));
  P.hp -= d; p.iT = 0.6; p.flash = 0.15; R.shake = Math.max(R.shake, 4); sfx('hurt');
  G.fx.push(new Txt(p.x, p.y - 1.4, d, '#ff6a6a'));
  if (src && !src.boss) { const a = Math.atan2(p.y - src.y, p.x - src.x); moveBody(G, p, Math.cos(a) * 10, Math.sin(a) * 10, 0.05); }
  UI.hurt?.();
  if (P.hp <= 0) { P.hp = 0; const nx = G.party.findIndex(q => q.hp > 0); if (nx >= 0) { G.act = nx; UI.toast?.(P.def.n + ' ist erschöpft – ' + G.party[nx].def.n + ' übernimmt!'); sfx('swap'); } else faint(); }
  UI.refresh?.();
}
G.damageMob = damageMob; G.hurtPlayer = hurtPlayer; G.MobClass = Mob; G.bossBrain = bossBrain;
bossesInit({ G, UI, R, sfx, voice, bossAttack: (m, k, a) => G.bossAttack(m, k, a) });
pgInit({ UI, isNight, R, heroStats, dropItem: (k, n, x, y) => dropItem(k, n, x, y), sfx, voice });
realmsInit({ G, UI, R, give: (k, n) => give(k, n), take: (k, n) => take(k, n), count: k => count(k), dropItem: (k, n, x, y) => dropItem(k, n, x, y), sfx, gainXp: n => gainXp(n), Anim, Bits, Txt, structAt, structuresNear });
heartsInit({ G, UI, R, sfx, give: (k, n) => give(k, n), gainXp: n => gainXp(n), Mob, mobLv: (x, y) => mobLv(x, y), Bits, Txt, structuresNear, heroStats: P => heroStats(P), questEvent: (...a) => questEvent(...a), deep: (x, y) => deepWater(x, y) });
G.shoot = (src, a, kind) => { sfx('shoot'); src.relT = 0.3; src.face = Math.cos(a) >= 0 ? 1 : -1; G.shots.push(new Shot({ x: src.x, y: src.y - 0.3, a, kind, friendly: false, dmg: src.atk, src, el: src.D.el })); };
G.spawnMob = (kind, x, y, lv) => { if (G.mobs.length < 40 && walkable(G.L, Math.floor(x), Math.floor(y))) G.mobs.push(new Mob(kind, x, y, lv)); };
G.give = give;
G.indoorAt = (x, y) => G.L === 0 && indoorAt(Math.floor(x), Math.floor(y)); // Tiere laufen nicht in Häuser
G.fullMsg = () => { if (performance.now() - (G._fullT || 0) > 5000) { G._fullT = performance.now(); UI.toast?.('Rucksack voll! Die Beute bleibt 5 Minuten liegen und blinkt, bevor sie verschwindet.'); sfx('error'); } };
// Bosskampf abbrechen (Ohnmacht, Weglaufen): Leiste weg, Bodenwarnungen und feindliche Geschosse weg,
// Boss geheilt und schlafend zurück an seinen Platz – der Kampf beginnt beim nächsten Herantreten von vorn
export function bossReset() {
  const m = G.boss; G.boss = null; UI.bossBar?.(null);
  for (let i = G.fx.length - 1; i >= 0; i--) if (G.fx[i].cells && G.fx[i].src) G.fx.splice(i, 1);
  for (let i = G.shots.length - 1; i >= 0; i--) if (!G.shots[i].friendly) G.shots.splice(i, 1);
  if (m && !m.dead) { Object.assign(m, { hp: m.max, awake: 0, cast: null, q: [], ph: 0, phase: 0, si: 0, immune: 0, dizzy: 0, cd: 2, x: m.hx, y: m.hy }); }
  setMoodFor(true);
}
G.bossReset = bossReset;
// Verzögerte Fertigkeitstreffer laufen über die Spielzeit (pausieren im Menü) und verfallen bei Reise und Ohnmacht
const SKT = [];
const skLater = (t, f) => SKT.push({ t, f });
function skTick(dt) { for (let i = SKT.length - 1; i >= 0; i--) if ((SKT[i].t -= dt) <= 0) { const f = SKT[i].f; SKT.splice(i, 1); f(); } }
function faint() {
  SKT.length = 0; G.dead = true; sfx('die'); if (G.boss) { const m = G.boss; m.q = []; m.cast = null; } UI.banner?.('Ohnmacht', 'Deine Gruppe erwacht am letzten Wegstein …', null);
  const fp = { L: G.L, x: G.player.x, y: G.player.y };
  setTimeout(() => {
    const lost = Math.floor(G.coins * 0.1); G.coins -= lost;
    // Die Münzen bleiben als Beutel am Ohnmachtsort liegen (ein älterer Beutel geht dabei verloren)
    if (lost) { G.flags.lostBag = { ...fp, n: lost }; G.known.set('lostbag', { x: Math.floor(fp.x), y: Math.floor(fp.y), L: fp.L, type: 'bag', name: 'Verlorene Münzen' }); bagDrop = null; }
    for (const P of G.party) P.hp = heroStats(P).max; G.dead = false; bossReset();
    const r = G.respawn || { L: 0, x: G.spawn.x, y: G.spawn.y }; travel(r.L, r.x, r.y);
    if (lost) UI.say?.(lost + ' Münzen sind dir aus der Tasche gefallen. Sie liegen noch dort, wo du umgefallen bist (auf der Karte markiert). Hol sie dir zurück!');
  }, 2200);
}
let bagDrop = null, bagT = 0;
function lostBagTick(dt) {
  const b = G.flags.lostBag, p = G.player; if (!b || b.L !== G.L || (bagT -= dt) > 0) return; bagT = 0.5; const d = dist(b.x, b.y, p.x, p.y);
  if (bagDrop && !G.drops.includes(bagDrop)) { if (d < 4) { delete G.flags.lostBag; G.known.delete('lostbag'); UI.toast?.('Deine Münzen sind wieder da!'); UI.mapDirty?.(); } bagDrop = null; return; }
  if (!bagDrop && d < 40) { bagDrop = new Drop('coin', b.n, b.x, b.y); bagDrop.keep = 1; bagDrop.vz = 0; bagDrop.vx = bagDrop.vy = 0; G.drops.push(bagDrop); }
}
// Fertigkeit (E) & Spezialangriff (Q)
export function skill() {
  const p = G.player, P = p.P, H = P.def; if (P.cdE > 0 || G.dead) { if (P.cdE > 0) sfx('error'); return; }
  P.cdE = H.skill.cd; p.castT = 0.35; autoFace(p); const S = heroStats(P), el = H.el, [fx, fy] = p.facing();
  sfx(EL[el].k);
  if (H.id === 'brix') {
    const cx = p.x + fx * 1.4, cy = p.y + fy * 1.4; if (!hfx(G, 'brix', 'skill', cx, cy + 0.2, { sc: 1.6, dur: 0.55, foot: true })) G.fx.push(new Anim('fx1', 4, cx, cy - 0.4, { sc: 1.1 })); R.shake = 4;
    for (const m of [...G.mobs]) if (dist(m.x, m.y, cx, cy) < 2) damageMob(m, S.atk * 2.2, { el, kb: [fx * 5, fy * 5], hero: 'brix' });
    // Feuer brennt Gestrüpp weg: nur durchlässige Pflanzen in freier Natur, nie Glas, Deko oder Blöcke in Bauwerken und Siedlungen
    const built = structuresNear(G.L, cx, cy, 1).some(st => cx >= st.x0 - 2 && cx <= st.x0 + st.w + 2 && cy >= st.y0 - 2 && cy <= st.y0 + st.h + 2);
    if (!built && G.L < FL0) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, b = getB(G.L, x, y), d = b && block(b); if (d && !isObj(b) && d.ns && !d.door && (d.h || 9) <= 1 && !isTree(G.L, x, y) && !sealedAt(x, y)) breakBlock(x, y, b); }
    hitShrines(cx, cy, 1.8, el);
  } else if (H.id === 'mira') {
    G.fx.push(new Ring(p.x, p.y, 3, EL[1].col, 0.5)); if (!hfx(G, 'mira', 'skill', p.x, p.y, { sc: 1.9, dur: 0.6, loop: 2, follow: p, dy: 0.05, ground: true })) G.fx.push(new Anim('fx1', 8, p.x, p.y - 0.4, { sc: 1.2 }));
    for (const m of [...G.mobs]) { const d = dist(m.x, m.y, p.x, p.y); if (d < 3.2) { damageMob(m, S.atk * 1.6, { el, hero: 'mira' }); if (!m.boss) m.kb = [(p.x - m.x) * 2, (p.y - m.y) * 2]; } }
    for (const Q of G.party) if (Q.hp > 0) Q.hp = Math.min(heroStats(Q).max, Q.hp + heroStats(Q).max * 0.08); sfx('heal'); hitShrines(p.x, p.y, 3.2, el);
  } else if (H.id === 'volt') {
    const a = aimAngle(p), dx = Math.cos(a), dy = Math.sin(a); p.dashT = 0.22; p.dvx = dx; p.dvy = dy; p.iT = 0.4;
    const vf = heroFxSheet('volt'); if (vf) G.fx.push(new HAnim(vf, 8, p.x + dx * 0.6, p.y - 0.35 + dy * 0.6, { sc: 1.5, dur: 0.34, rot: dx < 0 ? a - Math.PI : a, flip: dx < 0, vx: dx * 9, vy: dy * 9 })); // Blitzspur fliegt mit
    skLater(0.2, () => { for (const m of [...G.mobs]) if (dist(m.x, m.y, p.x, p.y) < 2.4) { damageMob(m, S.atk * 2, { el, hero: 'volt' }); if (!vf) G.fx.push(new Anim('fx1', 12, m.x, m.y - 0.5, { sc: 0.6 })); } hitShrines(p.x, p.y, 2.4, el); });
  } else if (H.id === 'fern') {
    const m0 = nearestMob(p.x, p.y, 7), cx = m0 ? m0.x : p.x + fx * 3, cy = m0 ? m0.y : p.y + fy * 3;
    G.fx.push(new Ring(cx, cy, 2.5, EL[3].col, 3, true)); if (!hfx(G, 'fern', 'skill', cx, cy + 0.3, { sc: 1.9, dur: 0.7, foot: true, fade: 0.35 })) G.fx.push(new Anim('fx2', 0, cx, cy - 0.4, { sc: 1 }));
    for (const m of [...G.mobs]) if (dist(m.x, m.y, cx, cy) < 2.6) { damageMob(m, S.atk * 1.5, { el, hero: 'fern' }); m.slow = 3; }
    for (const Q of G.party) if (Q.hp > 0) Q.hp = Math.min(heroStats(Q).max, Q.hp + heroStats(Q).max * 0.06); hitShrines(cx, cy, 2.6, el);
  }
  P.en = Math.min(100, P.en + 8); UI.refresh?.();
}
export function ult() {
  const p = G.player, P = p.P, H = P.def; if (P.en < H.ult.cost || G.dead) { sfx('error'); return; }
  P.en -= H.ult.cost; p.castT = 0.6; sfx('ult'); R.shake = 7; const S = heroStats(P), el = H.el;
  UI.ultFlash?.(H);
  if (H.id === 'brix') { G.fx.push(new Ring(p.x, p.y, 4, EL[0].col, 0.7)); const bs = heroFxSheet('brix'); if (bs) G.fx.push(new HAnim(bs, 12, p.x, p.y + 0.4, { sc: 3, dur: 0.9, foot: true, fade: 0.3, ground: true, G, gy: -0.45 })); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = p.x + Math.cos(a) * 2.6, y = p.y + Math.sin(a) * 2.1; if (bs) skLater(0.08 + i * 0.05, () => G.fx.push(new HAnim(bs, 8, x, y + 0.2, { sc: 1.1, dur: 0.5, foot: true }))); else G.fx.push(new Anim('fx1', 4, x, y - 0.3, { sc: 0.9, dur: 0.5 })); } for (const m of [...G.mobs]) if (dist(m.x, m.y, p.x, p.y) < 4.2) { damageMob(m, S.atk * 5, { el, hero: 'brix' }); m.burn = 5; } hitShrines(p.x, p.y, 4.2, el); }
  else if (H.id === 'mira') { const a = aimAngle(p), ms = heroFxSheet('mira'); if (ms) G.fx.push(new HAnim(ms, 12, p.x + Math.cos(a) * 0.8, p.y - 0.4 + Math.sin(a) * 0.8, { sc: 2.4, dur: 0.85, loop: 2, rot: Math.cos(a) < 0 ? a - Math.PI : a, flip: Math.cos(a) < 0, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8 })); else for (let i = 1; i <= 7; i++) G.fx.push(new Anim('fx1', 8, p.x + Math.cos(a) * i, p.y + Math.sin(a) * i - 0.4, { sc: 1, dur: 0.3 + i * 0.05 })); for (const m of [...G.mobs]) { const dx = m.x - p.x, dy = m.y - p.y, along = dx * Math.cos(a) + dy * Math.sin(a), side = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (along > 0 && along < 7.5 && side < 1.4) skLater(ms ? Math.max(0, along - 0.8) / 8 : 0, () => { if (G.mobs.includes(m)) damageMob(m, S.atk * 4.5, { el, kb: [Math.cos(a) * 6, Math.sin(a) * 6], hero: 'mira' }); }); /* trifft, wenn die Welle ankommt */ } for (const Q of G.party) if (Q.hp > 0) Q.hp = Math.min(heroStats(Q).max, Q.hp + heroStats(Q).max * 0.2); hitShrines(p.x, p.y, 7, el); }
  else if (H.id === 'volt') { const ts = G.mobs.filter(m => dist(m.x, m.y, p.x, p.y) < 7).slice(0, 8); const vs = heroFxSheet('volt'); ts.forEach((m, i) => skLater(i * 0.09, () => { if (!m.dead && G.mobs.includes(m)) { damageMob(m, S.atk * 2.5, { el, hero: 'volt' }); if (vs) { G.fx.push(new HAnim(vs, 12, m.x, m.y + 0.25, { sc: 2.2, dur: 0.45, foot: true })); const q = ts[i - 1] || p; G.fx.push(new Zap(q.x, q.y - 0.5, m.x, m.y - 0.5, { dur: 0.3 })); } else G.fx.push(new Anim('fx1', 12, m.x, m.y - 0.6, { sc: 0.9 })); sfx('bolt'); } })); hitShrines(p.x, p.y, 7, el); }
  else if (H.id === 'fern') { G.fx.push(new Ring(p.x, p.y, 5, EL[3].col, 4, true)); const fs = heroFxSheet('fern'); if (fs) G.fx.push(new HAnim(fs, 12, p.x, p.y + 0.4, { sc: 3, dur: 1.6, loop: 3, foot: true, follow: p, dy: 0.4, fade: 0.2, ground: true, G, gy: -0.45 })); for (let n = 1; n <= 8; n++) skLater(n * 0.45, () => { const cx0 = p.x, cy0 = p.y; for (const m of [...G.mobs]) if (dist(m.x, m.y, cx0, cy0) < 5) damageMob(m, S.atk * 0.9, { el, dot: 1 }); for (const Q of G.party) if (Q.hp > 0) Q.hp = Math.min(heroStats(Q).max, Q.hp + heroStats(Q).max * 0.03); const rx = cx0 + (Math.random() - 0.5) * 6, ry = cy0 + (Math.random() - 0.5) * 5; if (fs) G.fx.push(new HAnim(fs, 4, rx, ry - 0.4, { sc: 0.9, dur: 0.4 })); else G.fx.push(new Anim('fx2', 0, rx, ry, { sc: 0.7 })); }); hitShrines(p.x, p.y, 5, el); }
  UI.refresh?.();
}
export function dash() {
  const p = G.player; if (!p || p.dashT > 0 || (G.dashCd || 0) > 0 || G.dead) return; G.dashCd = 0.6; sunDash();
  let [dx, dy] = [G.input.mx, G.input.my]; if (Math.hypot(dx, dy) < 0.2) [dx, dy] = p.facing(); const l = Math.hypot(dx, dy); p.dvx = dx / l; p.dvy = dy / l; p.dashT = 0.18; p.iT = 0.25; sfx('dash');
  G.fx.push(new Bits(p.x, p.y, ['#fff', '#ddd'], 6, { v: 0.6, up: 0.2, g: 0 }));
}

// ---------------------------------------------------------------- Abbauen, Bauen, Graben
export function targetCell() {
  const p = G.player; if (G.tapT && G.tapT.until > performance.now()) return G.tapT;
  const [fx, fy] = p.facing(); const x = Math.floor(p.x + fx * 0.8), y = Math.floor(p.y - 0.1 + fy * 0.8);
  return { x, y };
}
export function mineStep(dt, tx, ty) {
  const b = getB(G.L, tx, ty); if (!b) { G.mine = null; return false; }
  if (TOGGLE.has(b) || b === OBJ.WAYPOINT || b === OBJ.PORTAL || b >= OBJ.GATE_STAR && b <= OBJ.SH_NATURE || b === OBJ.STAIRS || b === OBJ.LADDER || b === OBJ.HOLE || b === OBJ.MONOLITH || b === OBJ.BELL || b === OBJ.DOOR || b === OBJ.PUSH) { G.mine = null; return false; }
  if (sealedAt(tx, ty) && !(isObj(b) && (objInfo(b)?.walk || (objInfo(b)?.deco && (objInfo(b).h || 1) < 99))) && !isTree(G.L, tx, ty)) { sealWarn(tx, ty); G.mine = null; return false; } // Rätselort: Mauern erst nach dem Lösen
  if (b === OBJ.CHEST_W || b === OBJ.CHEST_G || realmNoMine(b, tx, ty) || heartNoMine(b) || festNoMine(b) || rbNoMine() || nsNoMine(tx, ty) || (G.L === 0 && (whNoMine(tx, ty) || nhNoMine(tx, ty)))) { G.mine = null; return false; }
  const W0 = weaponOf(), oi = isObj(b) ? objInfo(b) : null, tree = isTree(G.L, tx, ty) || !!oi?.tree;
  let info = digInfo(b, W0?.k); if (isObj(b) && FURN.has(b)) info = { time: 0.8, ok: true };
  if (oi?.deco && !oi.tree) info = { time: Math.max(0.15, (oi.h || 1) * (W0?.T.tp === 'pick' && oi.deco !== 'f' ? 0.35 : 0.6)), ok: true };
  if (oi?.deco && !oi.tree && oi.h >= 99) info = { time: Infinity, ok: false }; // fest verankert (Rätselsteine, Altäre, Spiegel …)
  if (tree) info = { time: (W0?.T.tp === 'axe' ? 0.9 / (W0.T.sp / 2) : 2.4), ok: true };
  if (hasGift('ember') && !tree && !oi && info?.time) info = { ...info, time: info.time * 0.5 }; // Glutfaust
  if (G.creative) info = { time: 0.12, ok: true };
  if (info.time > 1e6) { if (!G.mine || G.mine.warn !== b) { UI.toast?.('Zu hart – hier hilft kein Werkzeug.'); sfx('error'); } G.mine = { x: tx, y: ty, p: 0, warn: b }; return false; }
  if (!G.mine || G.mine.x !== tx || G.mine.y !== ty) G.mine = { x: tx, y: ty, p: 0, t: 0 };
  G.mine.p += dt / info.time; G.mine.t += dt;
  // Falsches Werkzeug: vor dem letzten Schlag anhalten und sagen, was gebraucht wird; erneut halten (binnen 5 s) bricht den Block trotzdem, ohne Ertrag
  if (!info.ok && G.mine.p >= 0.85) { const w = G._wrong, now = performance.now();
    if (!(w && w.x === tx && w.y === ty && w.re && now - w.t < 5000)) { if (!w || w.x !== tx || w.y !== ty || now - w.t > 5000) { const d = block(b); G._wrong = { x: tx, y: ty, t: now }; UI.toast?.(`Braucht ${{ pick: 'eine Spitzhacke', axe: 'eine Axt', shovel: 'eine Schaufel' }[d?.t] || 'besseres Werkzeug'}${d?.r ? ' ab Stufe ' + d.r : ''}. Sonst bricht der Block ohne Ertrag – noch einmal halten zum Zerschlagen.`); sfx('error'); } G.mine.p = 0.85; return false; } }
  const p = G.player; p.atkDur = 0.25; if (p.atkT <= 0) { p.atkT = 0.25; const dx = tx + 0.5 - p.x, dy = ty + 0.5 - p.y; if (Math.abs(dx) > Math.abs(dy)) { p.fx = Math.sign(dx) || 1; p.dir = dx > 0 ? 'right' : 'left'; } else p.dir = dy > 0 ? 'down' : 'up'; }
  if (G.mine.t > 0.24) { G.mine.t = 0; mineTick(tree ? 'wood' : matOf(block(b))); G.fx.push(new Bits(tx + 0.5, ty + 0.3, chipCol(b), 3, { v: 1, up: 1.4 })); }
  if (G.mine.p >= 1) { breakBlock(tx, ty, b, info.ok); G.mine = null; if (W0) wear(W0.slot); return true; }
  return false;
}
function chipCol(b) { if (isObj(b)) return ['#a89880', '#6a5f50']; const d = block(b); return d ? [tileColor(d.tl[0]), '#00000055'] : ['#888']; }
export function breakBlock(x, y, b, ok = true) {
  const tree = isTree(G.L, x, y), leaf = tree ? getA(G.L, x, y) : 0;
  setB(G.L, x, y, 0, 0); realmBreak(G.L, b, x, y);
  sfx('break'); G.fx.push(new Bits(x + 0.5, y + 0.3, chipCol(b), 12, { v: 1.8 }));
  if (tree) {
    dropItem(b, 3 + ((Math.random() * 3) | 0), x + 0.5, y + 0.5);
    if (Math.random() < 0.5) dropItem(leaf, 1 + ((Math.random() * 2) | 0), x + 0.5, y + 0.2);
    if (Math.random() < 0.15) dropItem('apple', 1, x + 0.5, y + 0.2); if (Math.random() < 0.4) dropItem('stick', 1 + ((Math.random() * 2) | 0), x + 0.5, y + 0.4);
    G.fx.push(new Anim('fx2', 0, x + 0.5, y - 1, { sc: 1 })); return;
  }
  if (isObj(b)) {
    const o = objInfo(b);
    if (o?.deco) { // Landschaftsdeko: feste Drop-Liste [Gegenstand, min, max]
      for (const [k, mn, mx] of o.dr || []) { const n = mn + ((Math.random() * (mx - mn + 1)) | 0); if (n > 0) dropItem(k, n, x + 0.5, y + 0.5); }
      if (o.tree) { if (!o.ns && Math.random() < 0.4) dropItem('stick', 1 + ((Math.random() * 2) | 0), x + 0.5, y + 0.4); G.fx.push(new Anim('fx2', 0, x + 0.5, y - 1, { sc: 1 })); }
      if (o.loot && Math.random() < 0.6) dropItem('coin', 2 + ((Math.random() * 6) | 0), x + 0.5, y + 0.5);
      return;
    }
    if (FURN.has(b)) dropItem(b, 1, x + 0.5, y + 0.5);
    else if (o?.drop) dropItem(o.drop, 1 + (b === OBJ.CRYSTAL ? (Math.random() * 2) | 0 : 0), x + 0.5, y + 0.5);
    if (o?.loot) { if (Math.random() < 0.6) dropItem('coin', 2 + ((Math.random() * 8) | 0), x + 0.5, y + 0.5); if (Math.random() < 0.3) dropItem(['bread', 'apple', 'coal', 'stick', 'berries'][(Math.random() * 5) | 0], 1 + ((Math.random() * 2) | 0), x + 0.5, y + 0.5); }
    if (b === OBJ.HOMESTONE) { G.home = null; UI.toast?.('Heimstein abgebaut.'); }
    return;
  }
  if (!ok) { UI.toast?.('Falsches Werkzeug – nichts erhalten.'); return; }
  for (const [k, n] of dropsOf(b)) dropItem(k, n, x + 0.5, y + 0.5);
}
// Nicht einmauern (19.12.): wäre der Spieler nach dem Setzen von (bx, by) in einem kleinen, geschlossenen Raum gefangen?
// Breitensuche über begehbare Felder (mit Höhenstufen wie beim Laufen); frei, sobald 10 Felder Abstand oder 160 Felder Raum erreicht sind.
function walledIn(bx, by) {
  const L = G.L, sx = Math.floor(G.player.x), sy = Math.floor(G.player.y), seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
  while (q.length) { const [x, y] = q.shift(); if (Math.abs(x - sx) + Math.abs(y - sy) >= 10 || seen.size >= 160) return false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || (nx === bx && ny === by) || !wCanStep(L, x, y, nx, ny)) continue;
      if (!walkable(L, nx, ny) && getB(L, nx, ny) !== OBJ.DOOR) continue; // eine Tür zählt als Ausgang
      seen.add(k); q.push([nx, ny]); } }
  return true;
}
const trapsPlayer = (bx, by) => walledIn(bx, by) && !walledIn(null, null); // war man schon eingeschlossen (Dungeonraum), wird nichts verboten
export function placeAt(x, y) {
  const it = G.inv[G.sel]; if (!it) return false; const k = it.k;
  if (k === 'fr_cool') { const p0 = G.player; return dist(x + 0.5, y + 0.5, p0.x, p0.y) <= 3.8 && coolLava(x, y); } // Feuerreich: Sinterwasser auf Lava
  if (k === 'sk_pencil') { const p0 = G.player; return dist(x + 0.5, y + 0.5, p0.x, p0.y) <= 3.8 && drawLine(x, y); } // Kritzelreich: Brückenlinie zeichnen
  if (k === 'sk_boat') { const p0 = G.player; if (dist(x + 0.5, y + 0.5, p0.x, p0.y) > 3.8 || getF(G.L, x, y) !== ID.water || getB(G.L, x, y)) return false; // Papierboot auf einen Teich setzen
    setB(G.L, x, y, DECO.skBoat, 0); take('sk_boat', 1); sfx('splash'); UI.toast?.('Das Papierboot schwimmt. Steig ein, um überzusetzen.'); return true; }
  const isBlock = typeof k === 'number' && (DB.B.has(k) || isObj(k)); if (!isBlock) return false;
  const p = G.player; if (dist(x + 0.5, y + 0.5, p.x, p.y) > 3.6) return false;
  if (Math.floor(p.x) === x && Math.floor(p.y) === y && isSolid(k)) return false;
  for (const m of G.mobs) if (Math.floor(m.x) === x && Math.floor(m.y) === y) return false;
  const f = getF(G.L, x, y), cur = getB(G.L, x, y);
  if (cur) return false;
  const d = block(k);
  if ((f === ID.water || f === ID.lava || f === 0) && d && !d.ns && !d.md) { setF(G.L, x, y, k); } // Brücke / Aufschütten
  else if (f === ID.water && !isObj(k)) return false;
  else { if (isCliff(G.L, x, y) && !(d && (d.shp === 'stair' || /Leiter/.test(d.n)))) return false;
    if (isSolid(k) && trapsPlayer(x, y)) { UI.toast?.('Damit würdest du dich einmauern – lass dir einen Ausgang.'); sfx('error'); return false; }
    setB(G.L, x, y, k, placeAux(k, p.x - x - 0.5, p.y - y - 0.5)); }
  if (k === OBJ.HOMESTONE) { G.home = { L: G.L, x, y, lv: G.home?.lv || 1 }; UI.banner?.('Heim gegründet', 'Tippe den Heimstein an, um dein Heim auszubauen.', null); }
  if (!G.creative) { it.n--; if (!it.n) G.inv[G.sel] = null; }
  sfx('place'); G.fx.push(new Bits(x + 0.5, y + 0.5, ['#fff', '#ccc'], 5, { v: 0.8 })); UI.refresh?.();
  return true;
}
// ---------------------------------------------------------------- Boden legen (Fundament): je Feld oder ganzer Raum
// Bodenmodus: der gehaltene Vollblock wird zum Boden des angetippten Feldes; ein früher gelegter Boden kommt zurück in den Rucksack.
// Zweimal auf dasselbe Feld eines geschlossenen Raums (Wände/Türen ringsum) → der ganze Raum bekommt das Fundament.
export const canFloor = k => { if (typeof k !== 'number' || isObj(k) || !DB.B.has(k)) return false; const d = block(k); return !!d && !d.shp && !d.ns && !d.md && isSolid(k) && !/Leiter|Glas|Fackel|Laterne|Truhe|Ofen|Werkbank|Erz/.test(d.n); };
const plantOn = (x, y) => { const b = getB(G.L, x, y); return b && DECOKIND[b] === 'f' ? b : 0; };
function roomAt(x, y) { // Flutfüllung innerhalb von Wänden; null, wenn offen oder zu groß
  const seen = new Set([x + ',' + y]), q = [[x, y]], out = [];
  while (q.length) { const [cx, cy] = q.pop(); out.push([cx, cy]); if (out.length > 160) return null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k);
      const b = getB(G.L, nx, ny), f = getF(G.L, nx, ny); if (b === OBJ.DOOR || b === OBJ.GATE || (b && isSolid(b) && !DECOKIND[b])) continue;
      if (f === ID.water || f === ID.lava || f === 0 || isCliff(G.L, nx, ny)) return null; q.push([nx, ny]); } }
  return out;
}
function layFloor(x, y, k) {
  const f = getF(G.L, x, y); if (f === k || f === ID.water || f === ID.lava || f === 0 || isCliff(G.L, x, y)) return false;
  const b = getB(G.L, x, y); if (b && !plantOn(x, y)) return false; if (b) setB(G.L, x, y, 0, 0);
  if (!NATURALF.has(f)) give(f, 1);
  setF(G.L, x, y, k); setH(G.L, x, y, getH(G.L, x, y)); return true;
}
export function floorTap(x, y) {
  const p = G.player; if (dist(x + 0.5, y + 0.5, p.x, p.y) > 3.6) return false;
  const it = G.inv[G.sel], k = it && canFloor(it.k) ? it.k : 0, f = getF(G.L, x, y);
  G.tapT = { x, y, until: performance.now() + 700 }; // Auswahlrahmen kurz auf dem angetippten Feld
  if (!k) { // ohne Bodenblock: Boden als 1×1-Feld abbauen – gelegter Boden → Erde; Gras/Waldboden → Erde; Erde/Sand/Kies … → Stein darunter
    const b = getB(G.L, x, y); if (f === 0 || f === ID.water || f === ID.lava || isCliff(G.L, x, y) || (b && !plantOn(x, y))) return false;
    const d = block(f); let under = ID.dirt;
    if (NATURALF.has(f)) { if (!d || d.t === 'pick') { UI.toast?.('Darunter liegt fester Fels – zum Tiefergehen die Schaufel (Graben) nutzen.'); sfx('error'); return false; }
      under = /Gras|Waldboden|Moos/.test(d.n) ? ID.dirt : ID.stone; }
    if (b) setB(G.L, x, y, 0, 0);
    give(NATURALF.has(f) ? dropsOf(f)[0]?.[0] ?? f : f, 1); setF(G.L, x, y, under); setH(G.L, x, y, getH(G.L, x, y) & 15);
    sfx('break'); G.fx.push(new Bits(x + 0.5, y + 0.5, chipCol(f), 6, { v: 1 })); UI.refresh?.(); return true; }
  const now = performance.now(), pend = G.floorFill;
  if (pend && pend.x === x && pend.y === y && now - pend.t < 2500) { // ganzer Raum
    G.floorFill = null; let n = 0;
    for (const [rx, ry] of pend.room) { const cur = G.inv[G.sel]; if (!cur || cur.k !== k) break; if (!layFloor(rx, ry, k)) continue; n++; if (!G.creative) { cur.n--; if (!cur.n) G.inv[G.sel] = null; } }
    sfx('place'); UI.toast?.(n ? `Fundament gelegt: ${n} Felder.` : 'Hier liegt schon überall dieser Boden.'); G.fx.push(new Bits(x + 0.5, y + 0.5, ['#fff', '#ffd36a'], 14, { v: 1.4 })); UI.refresh?.(); return true;
  }
  if (!layFloor(x, y, k)) return false;
  if (!G.creative) { it.n--; if (!it.n) G.inv[G.sel] = null; }
  sfx('place'); G.fx.push(new Bits(x + 0.5, y + 0.5, ['#fff', '#ccc'], 5, { v: 0.8 }));
  const room = roomAt(x, y); if (room && room.length > 1) { G.floorFill = { x, y, t: now, room }; UI.toast?.(`Raum erkannt (${room.length} Felder) – nochmal hier tippen: ganzer Boden als Fundament.`); }
  UI.refresh?.(); return true;
}
// Graben nach unten: Boden unter dir → Loch → nächste Tiefe
export function digDown(dt) {
  const p = G.player, x = Math.floor(p.x), y = Math.floor(p.y), f = getF(G.L, x, y);
  if (isFloorL(G.L)) { if (!G.dig || !G.dig.warn) UI.toast?.('Hier ist ein Holzboden – graben geht nur draußen.'); G.dig = { warn: 1, p: 0 }; return; }
  if (G.L >= 5 && G.L < 100) { if (!G.dig || !G.dig.warn) { UI.toast?.('Tiefer geht es nicht – unter dir liegt Grundgestein.'); sfx('error'); } G.dig = { warn: 1, p: 0 }; return; }
  if (G.L >= 100) { if (!G.dig || !G.dig.warn) UI.toast?.('Unter der Dimension ist nur Leere.'); G.dig = { warn: 1, p: 0 }; return; }
  if (sealedAt(x, y)) { if (!G.dig || !G.dig.warn) sealWarn(x, y); G.dig = { warn: 1, p: 0 }; return; } // kein Durchgraben unter Rätselorten
  if (f === ID.water || f === ID.lava) { if (!G.dig?.warn) UI.toast?.('Im Wasser kann man nicht graben.'); G.dig = { warn: 1, p: 0 }; return; }
  if (getB(G.L, x, y)) return;
  const W0 = weaponOf(), d = block(f), sp = W0 && d && W0.T.tp === d.t ? W0.T.sp : 1;
  const time = G.creative ? 0.2 : Math.max(0.6, ((d?.h || 1) * 2 + G.L * 0.8) / sp);
  if (!G.dig || G.dig.x !== x || G.dig.y !== y) G.dig = { x, y, p: 0, t: 0 };
  G.dig.p += dt / time; G.dig.t += dt; p.castT = 0.2;
  if (G.dig.t > 0.22) { G.dig.t = 0; mineTick(matOf(d)); G.fx.push(new Bits(x + 0.5, y + 0.6, chipCol(f), 4, { v: 1.2, up: 1.8 })); }
  if (G.dig.p >= 1) {
    G.dig = null; give(dropsOf(f)[0]?.[0] ?? f, 1); setB(G.L, x, y, OBJ.HOLE, 0); sfx('fall');
    descend(G.L + 1, x, y);
    if (W0) wear(W0.slot);
  }
}
export function prepArrival(L, x, y, ladder) {
  chunk(L, Math.floor(x / CS), Math.floor(y / CS));
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const b = getB(L, x + dx, y + dy); if (b && b !== OBJ.STAIRS && b !== OBJ.CHEST_W && b !== OBJ.CHEST_G) setB(L, x + dx, y + dy, 0, 0); const f = getF(L, x + dx, y + dy); if (f === ID.water || f === ID.lava || f === 0) setF(L, x + dx, y + dy, L >= 100 ? ID[DIMS[L].land] : ID.stone); }
  if (ladder) setB(L, x, y, OBJ.LADDER, 0);
}
export function descend(L, x, y) {
  prepArrival(L, x, y, true); travel(L, x + 0.5, y + 1.5);
  if (L > G.stats.depthMax && L < 100) { G.stats.depthMax = L; questEvent('depth', L); }
  UI.banner?.(depthInfo(L).n, 'Tiefe ' + L, null);
  if (L < 100 && !G.flags.ladderTip) { G.flags.ladderTip = 1; setTimeout(() => UI.say?.('Alte Bergmannsleitern an den Höhlenwänden führen jeweils eine Ebene hinauf. Gesehene Leitern stehen als grüner Pfeil auf der Karte, und eine Leiter vom Sägewerk kannst du auch selbst aufstellen.'), 1800); }
}
frBind({ G, UI, sfx: (...a) => sfx(...a), getB, getF, setF, walkable, travel: (...a) => travel(...a), count: k => count(k), take: (k, n) => take(k, n), give: (k, n) => give(k, n), time: () => R.t,
  fx: (x, y) => G.fx.push(new Anim('fx3', 4, x, y - 0.4, { sc: 0.7, dur: 0.5 })), maxHp: P => heroStats(P).max });
skBind({ G, UI, sfx: (...a) => sfx(...a), getB, getF, setB, setF, walkable, travel: (...a) => travel(...a), count: k => count(k), take: (k, n) => take(k, n), give: (k, n) => give(k, n), time: () => R.t,
  fx: (x, y) => G.fx.push(new Anim('fx3', 4, x, y - 0.4, { sc: 0.7, dur: 0.5 })), bits: (x, y, cols, n) => G.fx.push(new Bits(x, y, cols, n, { v: 1.2 })), gainXp: n => gainXp(n) });
export function travel(L, x, y) {
  SKT.length = 0; const changed = L !== G.L; G.L = L; G.player.x = x; G.player.y = y; R.cam.x = x * TS; R.cam.y = y * TS;
  if (changed) { G.mobs.length = 0; G.npcs.length = 0; G.drops.length = 0; G.shots.length = 0; G.spawned.clear(); G.boss = null; UI.bossBar?.(null); }
  G.fx.push(new Anim('fx3', 4, x, y - 0.6, { sc: 0.9, dur: 0.5 }));
  setMoodFor(); UI.refresh?.(); UI.mapDirty?.();
}

// ---------------------------------------------------------------- Interaktion (Aktionsknopf)
export function findInteract() {
  const p = G.player, px = p.x, py = p.y;
  // die nächste Figur, nicht die erste in der Liste; wer ein „!“ trägt (die Geschichte geht bei ihr weiter), gewinnt knapp (17.12.: auf vollen Marktplätzen sprach man sonst mit Fremden statt mit Volt)
  { let bn = null, bd = 1.4; for (const n of G.npcs) { const d = dist(n.x, n.y, px, py) - (n.mark ? 0.45 : 0); if (d < bd) { bd = d; bn = n; } } if (bn) return { kind: 'npc', n: bn, label: 'Reden' }; }
  for (const m of G.mobs) if (m.D.touch && dist(m.x, m.y, px, py) < 1.9) return { kind: 'mob', m, label: m.D.label(m, G) };
  const [fx, fy] = p.facing(), cells = [[Math.floor(px), Math.floor(py)], [Math.floor(px + fx * 0.8), Math.floor(py - 0.1 + fy * 0.8)], [Math.floor(px + fx * 1.6), Math.floor(py - 0.1 + fy * 1.6)]];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cells.push([Math.floor(px) + dx, Math.floor(py) + dy]);
  // offene Siegeltüren nur als letzte Wahl: wer in der Tür steht, will die Truhe dahinter öffnen, nicht das Siegel lesen
  let openDoor = null;
  for (const [x, y] of cells) { const b = getB(G.L, x, y); if ((b === OBJ.DOOR || b === OBJ.GATE) && (getA(G.L, x, y) & 1)) { openDoor ||= [b, x, y]; continue; } const lab = b && (rbLabel(b, x, y) || festLabel(b, x, y) || whLabel(b, x, y) || nhLabel(b, x, y) || nsLabel(b, x, y) || frLabel(b, x, y) || skLabel(b, x, y) || lightLabel(b) || realmLabel(b, x, y) || heartLabel(b, x, y) || interLabel(b, x, y)); if (lab) return { kind: 'obj', b, x, y, label: lab }; }
  // Sinterwasser in der Hand: Lava vor dir kühlen
  if (G.inv[G.sel]?.k === 'fr_cool') for (const [x, y] of cells) if (getF(G.L, x, y) === ID.lava) return { kind: 'cool', x, y, label: 'Kühlen' };
  // Bleistift in der Hand: Linie ins leere Papier vor dir zeichnen (Kritzelreich)
  if (G.inv[G.sel]?.k === 'sk_pencil') for (const [x, y] of cells.slice(1, 3)) if (canDraw(x, y)) return { kind: 'draw', x, y, label: 'Zeichnen' };
  if (openDoor) { const [b, x, y] = openDoor, lab = interLabel(b, x, y); if (lab) return { kind: 'obj', b, x, y, label: lab }; }
  return null;
}
function interLabel(b, x, y) {
  if (!b) return null;
  const T = { [OBJ.CHEST_W]: 'Öffnen', [OBJ.CHEST_G]: 'Öffnen', [OBJ.WAYPOINT]: 'Wegstein', [OBJ.LADDER]: 'Hinauf', [OBJ.STAIRS]: 'Hinab', [OBJ.HOLE]: 'Hinab', [OBJ.LEVER]: 'Ziehen', [OBJ.RUNE]: 'Berühren', [OBJ.MONOLITH]: 'Lesen', [OBJ.BELL]: 'Läuten', [OBJ.SIGN]: 'Lesen',
    [OBJ.SUNDIAL]: 'Ansehen', [OBJ.STARALTAR]: 'Beten', [OBJ.SAPLING]: 'Berühren', [OBJ.PAINTSTONE]: 'Lesen', [OBJ.SHELF]: 'Lesen', [OBJ.BED]: 'Schlafen', [OBJ.WELL]: 'Trinken', [OBJ.STALL]: 'Handeln', [OBJ.ANVIL]: 'Schmieden',
    [OBJ.CAULDRON]: 'Brauen', [OBJ.CAMPFIRE]: 'Rasten', [OBJ.HEARTH]: 'Kochen', [OBJ.HOMESTONE]: 'Heim', [OBJ.PORTAL]: 'Portal', [OBJ.GATE_STAR]: 'Tor', [OBJ.GATE_WATER]: 'Tor', [OBJ.GATE_BASALT]: 'Tor', [OBJ.GATE_SKETCH]: 'Tor',
    [OBJ.STAIR_UP]: 'Hinauf', [OBJ.STAIR_DN]: 'Hinab', [OBJ.SH_FIRE]: 'Schrein', [OBJ.SH_WATER]: 'Schrein', [OBJ.SH_BOLT]: 'Schrein', [OBJ.SH_NATURE]: 'Schrein', [OBJ.DOOR]: 'Siegel', [OBJ.ORB]: 'Berühren', [OBJ.TOTEM]: 'Berühren', [OBJ.METEOR]: 'Untersuchen' };
  if (T[b]) return T[b];
  if (inCaves() && isLadderB(b)) return 'Hinauf';
  if (isBed(b)) return 'Schlafen';
  if (isSeat(b)) return 'Hinsetzen';
  if (b === DB.ids.table) return 'Werkbank'; if (b === DB.ids.furnace) return 'Ofen'; if (b === DB.ids.saw) return 'Sägewerk'; if (b === DB.ids.loom) return 'Webstuhl'; if (b === DB.ids.chest) return 'Truhe'; if (b === 108) return 'Schlafen';
  return null;
}
export function interact(it) {
  if (!it) return; if (it.kind === 'npc') return talkTo(it.n); if (it.kind === 'cool') return coolLava(it.x, it.y); if (it.kind === 'draw') return drawLine(it.x, it.y); if (it.kind === 'mob') return it.m.D.touch(it.m, G);
  const { b, x, y } = it, key = G.L + ':' + x + ',' + y;
  sfx('click');
  if (rbUse(b, x, y) || festUse(b, x, y) || whUse(b, x, y) || nhUse(b, x, y) || nsUse(b, x, y) || frUse(b, x, y) || skUse(b, x, y) || lightUse(b, x, y, LAPI) || realmInteract(b, x, y) || heartInteract(b, x, y)) return;
  if (b === OBJ.CHEST_W || b === OBJ.CHEST_G) {
    if (G.opened.has(key)) { UI.toast?.('Leer.'); return; }
    G.opened.add(key); const idx = getA(G.L, x, y) || lootIdx('camp'); const items = rollLoot(idx, Math.random, 0);
    if (b === OBJ.CHEST_G) items.push(['coin', 30 + (isFloorL(G.L) ? 0 : G.L) * 40 + ((Math.random() * 40) | 0)]); else items.push(['coin', 5 + ((Math.random() * 15) | 0)]);
    sfx('chest'); G.fx.push(new Anim('fx3', 0, x + 0.5, y + 0.2, { sc: 0.7 }));
    for (const [k, n] of items) dropItem(k, n, x + 0.5, y + 0.8);
    questEvent('chest'); return;
  }
  if (b === OBJ.WAYPOINT) return useWaypoint(x, y);
  if (b === OBJ.STAIR_UP || b === OBJ.STAIR_DN) return useHouseStair(b, x, y);
  if (b === OBJ.LADDER || (inCaves() && isLadderB(b))) { const L = G.L - 1; if (L < 0) return; const up = findFree(L, x, y); travel(L, up.x + 0.5, up.y + 0.5); sfx('place'); leaveShaft(L, up.x, up.y); return; }
  if (b === OBJ.STAIRS || b === OBJ.HOLE) { if (G.L >= 5 && G.L < 100) { UI.toast?.('Darunter liegt nur Grundgestein.'); return; } sfx('fall'); descend(G.L >= 100 ? G.L : G.L + 1, x, y); return; }
  if (b === DB.ids.table) return UI.panel?.('craft', { st: 'table' }); if (b === DB.ids.saw) return UI.panel?.('craft', { st: 'saw' }); if (b === DB.ids.loom) return UI.panel?.('craft', { st: 'loom' });
  if (b === DB.ids.furnace || b === OBJ.HEARTH) return UI.panel?.('smelt'); if (b === DB.ids.chest) return UI.panel?.('chest', { key });
  if (b === OBJ.CAMPFIRE) { for (const P of G.party) P.hp = Math.max(P.hp, heroStats(P).max); sfx('heal'); UI.toast?.('Ihr rastet am Feuer. Alle sind erholt.'); if (fireTalk()) return; return UI.panel?.('smelt'); }
  if (isBed(b)) return sleepIn(x, y);
  if (isSeat(b)) return sitOn(x, y, b);
  if (b === OBJ.WELL) { for (const P of G.party) P.hp = Math.min(heroStats(P).max, P.hp + heroStats(P).max * 0.25); sfx('splash'); UI.toast?.('Klares Brunnenwasser – ihr fühlt euch erfrischt.'); return; }
  if (b === OBJ.STALL) return UI.panel?.('shop', { civ: nearestCiv() });
  if (b === OBJ.ANVIL) return UI.panel?.('smith');
  if (b === OBJ.CAULDRON) return UI.panel?.('brew');
  if (b === OBJ.HOMESTONE) return UI.panel?.('home');
  if (b === OBJ.SHELF) { UI.say?.('Im Regal: „' + LORE[(hash(x, y, 3) * LORE.length) | 0] + '“'); return; }
  if (b === OBJ.PORTAL) {
    if (count('starshard') <= 0) { UI.toast?.('Das Portal schläft. Ein Funke fehlt – vielleicht ein Sternensplitter?'); return; }
    take('starshard', 1); sfx('portal'); const p = G.player; let tx = null, ty = null, nm = null;
    // Ziel: ein noch unentdeckter Ort in 300–800 Feldern Entfernung (sonst ein beliebiger ferner Ort)
    for (let k = 0; k < 60 && tx == null; k++) { const a = Math.random() * 6.28, r = 6 + Math.random() * 8, st = structAt(0, Math.floor(p.x / 56 + Math.cos(a) * r), Math.floor(p.y / 56 + Math.sin(a) * r));
      if (st && st.name && !st.sub && !G.known.has(st.id) && st.type !== 'field') { tx = Math.round(st.x0 + st.w / 2); ty = Math.round(st.y0 + st.h + 3); nm = st.name; } }
    if (tx == null) { const a = Math.random() * 6.28, r = 300 + Math.random() * 500; tx = Math.round(p.x + Math.cos(a) * r); ty = Math.round(p.y + Math.sin(a) * r); }
    const f = findLand(tx, ty); travel(0, f.x + 0.5, f.y + 0.5); UI.toast?.(nm ? 'Das Portal trägt euch zu einem fremden Ort. Etwas ist ganz in der Nähe …' : 'Das Portal schleudert euch weit fort!'); return; }
  if (b >= OBJ.GATE_STAR && b <= OBJ.GATE_SKETCH) return useGate(b);
  if (b === OBJ.METEOR) { UI.say?.('Ein Stein vom Himmel. Er summt leise. Eine Spitzhacke der Sonnitstufe könnte ihn spalten.'); return; }
  if (b === OBJ.TOTEM) { UI.say?.('Das Totem zeigt einen Stern, darunter ein Auge, darunter einen Pinsel.'); return; }
  if (b === OBJ.DOOR) { UI.toast?.(getA(G.L, x, y) & 1 ? 'Das Siegel ist offen.' : 'Ein Siegel verschließt die Tür. Irgendwo ist ein Mechanismus.'); return; }
  puzzleInteract(b, x, y);
}
// Haustreppe: hinauf ins nächste Geschoss (Ebene FL0 + n) bzw. hinab; man kommt auf dem Zugangsfeld der Treppe an
function useHouseStair(b, x, y) {
  const up = b === OBJ.STAIR_UP, L = up ? (G.L === 0 ? FL0 + 1 : G.L + 1) : (G.L === FL0 + 1 ? 0 : G.L - 1);
  const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][getA(G.L, x, y) & 3], tx = x + dx, ty = y + dy;
  sfx('place'); UI.fade?.(() => { travel(L, tx + 0.5, ty + 0.6); if (isFloorL(L)) UI.toast?.((L - FL0) + '. Obergeschoss'); });
}
// Abkürzung: wer über eine Leiter hochsteigt, hinterlässt oben einen Schacht zurück an dieselbe Stelle (außer es gibt dort schon einen Abstieg)
function leaveShaft(L, x, y) {
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const b = getB(L, x + dx, y + dy); if (b === OBJ.STAIRS || b === OBJ.HOLE) return; }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1]]) { const X = x + dx, Y = y + dy; if (!getB(L, X, Y) && walkable(L, X, Y) && getF(L, X, Y) !== ID.water) { setB(L, X, Y, OBJ.HOLE, 0); UI.toast?.('Ein Schacht führt von hier zurück in die Tiefe.'); return; } }
}
function findFree(L, x, y) { for (let r = 1; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (walkable(L, x + dx, y + dy) && !getB(L, x + dx, y + dy)) return { x: x + dx, y: y + dy }; prepArrival(L, x, y + 1, false); return { x, y: y + 1 }; }
// Betten (alle Arten, auch Himmelbett, Eisenbett, Fellager, Schlafkapsel in den Städten): ab 18 Uhr bis zum Morgen schlafen,
// man wacht um 6:30 auf; tagsüber setzt das Bett nur den Erwachpunkt
let BEDS = null;
const isBed = b => { if (!b) return false; if (!BEDS) BEDS = new Set([OBJ.BED, 108, 109, ...['furBed', 'ironBed', 'sleepCapsule', 'canopyBed'].map(k => DECO[k]).filter(Boolean)]); return BEDS.has(b); };
function sleepIn(x, y) {
  G.respawn = { L: G.L, x: x + 0.5, y: y + 1.5 }; const h = hour();
  if (h >= 6 && h < 18) { UI.toast?.('Erwachpunkt gesetzt. Schlafen kannst du ab 18 Uhr.'); return; }
  if (G.mobs.some(m => m.D?.beh !== 'passive' && !m.boss && dist(m.x, m.y, G.player.x, G.player.y) < 9)) { UI.toast?.('Du kannst nicht schlafen – Gegner sind in der Nähe.'); return; }
  // man legt sich wirklich hinein (Liegebild aus hero_pose), Zzz steigt auf, dann wird es Morgen
  const p = G.player; p.bed = { x: x + 0.5, y: y + 0.55, t: 0, L: G.L }; p.seat = null;
  setTimeout(() => {
    const wake = 6.5 / 24, h2 = hour(); if (h2 >= 18) { G.time = Math.floor(G.time) + 1 + wake; G.day++; } else G.time = Math.floor(G.time) + wake;
    UI.sleep?.(); for (const P of G.party) P.hp = heroStats(P).max; G.event = null; sfx('heal');
    setTimeout(() => { if (p.bed) { p.bed = null; const s = freeSpotNear(x + 0.5, y + 0.5); if (s && !walkable(G.L, Math.floor(p.x), Math.floor(p.y))) { p.x = s.x + 0.5; p.y = s.y + 0.5; } } }, 900);
  }, 1500);
}
// ---------------------------------------------------------------- Sitzen (19.12.): Bänke, Stühle, Hocker, Stümpfe, liegende Stämme, Throne
// Man setzt sich auf das Feld (Sitzbild aus hero_pose, von vorn oder seitlich), steht mit jeder Bewegung wieder auf.
// Im Sitzen erholt sich die Gruppe langsam (außerhalb von Kämpfen), und die Zeit vergeht etwas schneller – eine kleine Rast.
let SEATS = null;
const isSeat = b => { if (!b) return false; if (!SEATS) SEATS = new Set([OBJ.CHAIR, ...['bench', 'stump', 'logF', 'marbleBench', 'a3Bench', 'spLogBench', 'stBench', 'skStool', 'skBench', 'frThrone', 'frCol', 'hollowLog', 'giantLog', 'petriLog', 'owMossLog', 'owFrogLog', 'owShroomLog', 'owHayRoll'].map(k => DECO[k]).filter(Boolean)]); return SEATS.has(b); };
function sitOn(x, y, b) {
  const p = G.player; if (p.seat || p.bed) return;
  const side = [DECO.logF, DECO.giantLog, DECO.petriLog, DECO.hollowLog, DECO.owMossLog, DECO.owFrogLog, DECO.owShroomLog, DECO.owHayRoll].includes(b) ? 0 : (p.x < x + 0.5 ? -1 : 1) * (Math.abs(p.y - y - 0.5) < 0.6 ? 1 : 0);
  p.seat = { x: x + 0.5, y: y + 0.62, side, back: { x: p.x, y: p.y }, t: 0, b, L: G.L }; p.x = x + 0.5; p.y = y + 0.62; p.dir = 'down'; sfx('click');
  if (b === DECO.frThrone && !G.flags.thronSay) { G.flags.thronSay = 1; UI.say?.('Ein Thron aus schwarzem Glas. Er ist warm, als hätte eben noch jemand darauf gesessen.'); }
  if (!G.flags.sitTip) { G.flags.sitTip = 1; UI.toast?.('Kurze Rast: Im Sitzen erholt ihr euch langsam. Zum Aufstehen einfach losgehen.'); }
}
function freeSpotNear(px, py) { const x0 = Math.floor(px), y0 = Math.floor(py); for (let r = 2; r < 8; r++) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + r, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r);
  if (walkable(G.L, x, y) && !getB(G.L, x, y) && getF(G.L, x, y) !== ID.water && getF(G.L, x, y) !== ID.lava && !G.solidAt(x, y)) return { x, y }; } return null; }
export function findLand(x, y) { for (let r = 0; r < 80; r += 2) for (let a = 0; a < 12; a++) { const X = Math.round(x + Math.cos(a / 12 * 6.28) * r), Y = Math.round(y + Math.sin(a / 12 * 6.28) * r); if (walkable(0, X, Y) && !surf(X, Y).water) return { x: X, y: Y }; } return { x, y }; }
function nearestCiv() { const p = G.player; for (const st of structuresNear(G.L, p.x, p.y, 1)) if (st.civ && dist(st.x0 + st.w / 2, st.y0 + st.h / 2, p.x, p.y) < 30) return st.civ; return 'meadowfolk'; }
// Prolog: Ansel gibt Holzaxt und Brot mit und weckt den Wegstein des Lichtungshains
export function starterPack() {
  if (G.flags.starter) return; G.flags.starter = 1;
  give('wood_axe', 1); give('bread', 3); UI.toast?.('Von Ansel: Holzaxt und 3 Brot');
  const sc = citiesNear(0, 0).find(c => c.start);
  if (sc?.wp) { const [x, y] = sc.wp, k = '0:' + x + ',' + y;
    if (!G.wps.some(w => w.k === k)) { G.wps.push({ k, L: 0, x, y, n: 'Lichtungshain' }); G.fx.push(new Anim('fx3', 0, x + 0.5, y + 0.2, { sc: 1 })); sfx('waypoint'); }
    G.respawn = { L: 0, x: x + 0.5, y: y + 1.5 }; UI.mapDirty?.(); }
}
function useWaypoint(x, y) {
  const k = G.L + ':' + x + ',' + y;
  if (!G.wps.some(w => w.k === k)) {
    const st = structuresNear(G.L, x, y, 1).find(s => Math.abs(s.x0 + s.w / 2 - x) < s.w && Math.abs(s.y0 + s.h / 2 - y) < s.h);
    G.wps.push({ k, L: G.L, x, y, n: st?.name || 'Wegstein' }); sfx('waypoint'); G.fx.push(new Anim('fx3', 0, x + 0.5, y + 0.2, { sc: 1 }));
    UI.banner?.('Wegstein aktiviert', st?.name || 'Wegstein', null); questEvent('wp'); gainXp(20);
  }
  G.respawn = { L: G.L, x: x + 0.5, y: y + 1.5 };
  for (const P of G.party) P.hp = heroStats(P).max; sfx('heal');
  UI.panel?.('travel');
}
export function travelTo(w) { sfx('portal'); UI.fade?.(() => travel(w.L, w.x + 0.5, w.y + 1.5)); }
function useGate(b) {
  const L = { [OBJ.GATE_STAR]: 100, [OBJ.GATE_WATER]: 101, [OBJ.GATE_BASALT]: 102, [OBJ.GATE_SKETCH]: 103 }[b];
  if (G.L >= 100) { const r = G.dimReturn || { L: 0, x: G.spawn.x, y: G.spawn.y }; sfx('portal'); UI.fade?.(() => travel(r.L, r.x, r.y)); return; } // Tor in der Dimension führt zurück
  if (G.qi < QUESTS.findIndex(q => q.id === 'u11')) { UI.say?.('Das Tor ist kalt. Hinter dem Rahmen wartet etwas, für das ihr noch nicht bereit seid. (Akt III)'); return; }
  const p = G.player; G.dimReturn = { L: G.L, x: p.x, y: p.y + 1 }; sfx('portal');
  W.dimArrive = { x: 0, y: 0 }; prepArrival(L, 0, 0, false); setB(L, 0, -1, b, 0);
  UI.fade?.(() => { travel(L, 0.5, 1.5); realmArrive(L); UI.banner?.(DIMS[L].n, 'Dimension', null); if (!G.stats.dims.includes(L)) G.stats.dims.push(L); questEvent('gate'); });
}

// ---------------------------------------------------------------- Rätsel
const SYM = ['◆', '▲', '●', '■', '✦', '✚'];
// Versiegelte Rätselorte (19.12.2026): Solange ein Rätsel ungelöst ist, lassen sich seine Mauern, Böden und Aufbauten nicht abbauen
// und man kann nicht darunter durchgraben – sonst könnte man sich einfach zur Truhe oder durch die Tür hineinbauen.
// Blumen und Gras (begehbare Pflanzen) bleiben pflückbar. Nach dem Lösen ist alles wieder normal.
function sealedAt(x, y) { if (G.creative) return false; for (const st of structuresNear(G.L, x, y, 1)) { const open = st.arena ? !!(G.flags['realm:' + G.L] || G.flags['boss:' + st.id]) : st.type === 'heart' ? !!(pz(st).solved && G.flags['hguard:' + st.id]) : !st.puzzle || pz(st).solved; if (open) continue; if (x >= st.x0 - 1 && x <= st.x0 + st.w && y >= st.y0 - 1 && y <= st.y0 + st.h) return st; } return null; }
function sealWarn(x, y) { const now = performance.now(); if (!G._sealT || now - G._sealT > 2500) { G._sealT = now; UI.toast?.('Ein uralter Bann hält diese Steine zusammen. Löse das Rätsel, dann gibt er nach.'); sfx('error'); }
  G.fx.push(new Bits(x + 0.5, y + 0.3, ['#7fe0ff', '#c8f4ff', '#5aa8ff'], 5, { v: 0.6, up: 0.8 })); }
function puzzleOf(x, y) { for (const st of structuresNear(G.L, x, y, 1)) if (st.puzzle) { const P = st.puzzle; const has = (P.stones || P.levers || P.bells || P.plates || [])?.some?.(([a, b]) => a === x && b === y) || (P.at && P.at[0] === x && P.at[1] === y) || (P.hint && P.hint[0] === x && P.hint[1] === y); if (has) return st; } return null; }
const pz = st => (G.puz[st.id] ||= { prog: 0, solved: 0 });
function solved(st, kind) {
  const S = pz(st); if (S.solved) return; S.solved = 1; sfx('solve'); R.shake = 3;
  G.stats.solved[kind] = (G.stats.solved[kind] || 0) + 1; G.stats.solvedIds.push(st.id);
  const total = G.stats.solvedIds.length;
  UI.banner?.('Rätsel gelöst', (PUZZLEKINDS[kind] || 'Rätsel') + ' · ' + total + ' gelöst', null);
  gainXp(60 + G.L * 40); G.coins += 20 + total * 2;
  const P = st.puzzle, rw = P.reward;
  const rwb = rw && getB(G.L, rw[0], rw[1]); // Bewuchs (zugewachsene Rätselplätze) weicht der Truhe
  if (rw && (!rwb || DECOKIND[rwb])) { setB(G.L, rw[0], rw[1], OBJ.CHEST_G, lootIdx(['shrine', 'grove', 'crystal', 'ruin'][total % 4])); G.fx.push(new Anim('fx3', 0, rw[0] + 0.5, rw[1] + 0.2, { sc: 0.9 })); }
  if (P.door) { setA(G.L, P.door[0], P.door[1], 1); G.fx.push(new Anim('fx3', 4, P.door[0] + 0.5, P.door[1], { sc: 0.8 })); }
  realmSolved(st); questEvent('solve', kind);
}
function puzzleInteract(b, x, y) {
  const st = puzzleOf(x, y); const P = st?.puzzle, S = st ? pz(st) : null;
  if (b === OBJ.SIGN && !P) { const near = nearestKnown(); UI.say?.(near ? 'Wegweiser: „' + near.name + ' – ' + dirWord(near.x - G.player.x, near.y - G.player.y) + '“' : 'Der Wegweiser ist verwittert.'); return; }
  if (!P) { if (b === OBJ.PAINTSTONE) return readLore(x, y); if (b === OBJ.RUNE) { sfx('rune'); return; } if (b === OBJ.BELL) { sfx('bell', getA(G.L, x, y)); return; } if (b === OBJ.SUNDIAL) { UI.toast?.('Der Schatten zeigt ' + Math.floor(hour()) + ' Uhr.'); return; } if (b === OBJ.STARALTAR) { UI.say?.('Der Altar schweigt.'); return; } if (b === OBJ.SAPLING) { UI.toast?.('Der Setzling flüstert unverständlich.'); return; } if (b >= OBJ.SH_FIRE && b <= OBJ.SH_NATURE) { UI.toast?.('Der Schrein ruht.'); return; } return; }
  if (S.solved && P.kind !== 'lore') { UI.toast?.('Hier ist alles gelöst.'); if (b === OBJ.BELL) sfx('bell', getA(G.L, x, y)); return; }
  switch (P.kind) {
    case 'runes': {
      if (b === OBJ.MONOLITH) { UI.say?.('Glyphen auf dem Monolithen: ' + P.order.map(i => SYM[i]).join('  ') + '\nBerühre die Runensteine in dieser Reihenfolge.'); return; }
      const i = P.stones.findIndex(([a, c]) => a === x && c === y); if (i < 0) return;
      if (P.order[S.prog] === i) { setA(G.L, x, y, 1); S.prog++; sfx('bell', i); G.fx.push(new Anim('fx3', 0, x + 0.5, y, { sc: 0.4, dur: 0.4 })); if (S.prog >= P.order.length) solved(st, 'runes'); }
      else { S.prog = 0; for (const [a, c] of P.stones) setA(G.L, a, c, 0); sfx('wrong'); UI.toast?.('Die Runen erlöschen …'); }
      return;
    }
    case 'levers': case 'dlevers': {
      if (b === OBJ.SIGN) { UI.say?.('In den Stein gemeißelt: ' + P.want.map(v => v ? '▲' : '▼').join(' ') + '\n(▲ = Hebel oben)'); return; }
      if (b !== OBJ.LEVER) return; setA(G.L, x, y, getA(G.L, x, y) ^ 1); sfx('lever');
      if (P.levers.every(([a, c], i) => (getA(G.L, a, c) & 1) === P.want[i])) solved(st, P.kind);
      return;
    }
    case 'bells': {
      if (b === OBJ.SIGN) { UI.say?.('Eine Notenzeile: ' + P.order.map(i => i + 1).join(' – ') + '\n(Glocken von links gezählt)'); return; }
      const i = P.bells.findIndex(([a, c]) => a === x && c === y); if (i < 0) return; sfx('bell', i);
      if (P.order[S.prog] === i) { S.prog++; if (S.prog >= P.order.length) solved(st, 'bells'); } else { S.prog = P.order[0] === i ? 1 : 0; sfx('wrong'); }
      return;
    }
    case 'element': { UI.say?.('Der ' + st.name + ' verlangt nach ' + EL[P.el].n + '. Triff ihn mit einer Fertigkeit dieses Elements.'); return; }
    case 'sundial': { const h = hour(); if (Math.abs(h - P.hour) < 1.2 || hasGift('sun')) solved(st, 'sundial'); else UI.say?.('Der Schatten zeigt ' + Math.floor(h) + ' Uhr. In den Rand ist eine ' + P.hour + ' geritzt.'); return; }
    case 'night': { if (isNight()) { sfx('night'); solved(st, 'night'); } else UI.say?.('„Komm, wenn die Sterne stehen.“ – Der Altar wartet auf die Nacht.'); return; }
    case 'spirit': { sfx('magic'); solved(st, 'spirit'); G.fx.push(new Anim('fx2', 12, x + 0.5, y, { sc: 1 })); return; }
    case 'lore': return readLore(x, y);
    case 'plates': { if (G._plRes === st.id && performance.now() - G._plT < 3000) { G._plRes = null; resetPlates(st, true); return; } G._plRes = st.id; G._plT = performance.now(); UI.toast?.('Schiebe die Blöcke auf die Druckplatten. Noch einmal antippen: Blöcke zurücksetzen.'); return; }
  }
}
// Plattenhalle zurücksetzen (Antippen einer Platte oder automatisch beim Weggehen): Schiebeblöcke zurück an ihren Anfang
function resetPlates(st, say) {
  const P = st.puzzle, home = P.pushes || P.blocks; if (!home || pz(st).solved) return false; const L = G.L, p = G.player;
  const at = home.every(([x, y]) => getB(L, x, y) === OBJ.PUSH); if (at) { if (say) UI.toast?.('Die Blöcke stehen schon am Anfang.'); return false; }
  if (home.some(([x, y]) => Math.floor(p.x) === x && Math.floor(p.y) === y)) { if (say) UI.toast?.('Geh einen Schritt zur Seite.'); return false; }
  for (let y = st.y0 - 2; y <= st.y0 + st.h + 2; y++) for (let x = st.x0 - 2; x <= st.x0 + st.w + 2; x++) if (getB(L, x, y) === OBJ.PUSH) setB(L, x, y, getA(L, x, y) === 2 ? OBJ.PLATE : 0, 0); // Platte unter dem Block bleibt
  for (const [x, y] of P.plates || []) if (!getB(L, x, y)) setB(L, x, y, OBJ.PLATE, 0);
  for (const [x, y] of home) { setB(L, x, y, OBJ.PUSH, 0); G.fx.push(new Bits(x + 0.5, y + 0.3, ['#ddd', '#aaa'], 6)); }
  if (say) { UI.toast?.('Die Blöcke gleiten zurück an ihren Platz.'); sfx('magic'); } return true;
}
let plT = 0;
function plateTick(dt) { // beim Verlassen einer ungelösten Plattenhalle setzt sie sich von selbst zurück
  if ((plT -= dt) > 0) return; plT = 2; const p = G.player;
  for (const st of structuresNear(G.L, p.x, p.y, 1)) { const P = st.puzzle; if (P?.kind !== 'plates' || pz(st).solved) continue; const d = dist(st.x0 + st.w / 2, st.y0 + st.h / 2, p.x, p.y);
    if (d < 10) st._in = 1; else if (st._in && d > 16) { st._in = 0; resetPlates(st, false); } }
}
function checkPlates() { const p = G.player; for (const st of structuresNear(G.L, p.x, p.y, 1)) { const P = st.puzzle; if (P?.kind !== 'plates' || pz(st).solved) continue; if (P.plates.every(([a, c]) => getB(G.L, a, c) === OBJ.PUSH && getA(G.L, a, c) === 2)) solved(st, 'plates'); } }
function hitShrines(cx, cy, r, el) {
  for (const st of structuresNear(G.L, cx, cy, 1)) { const P = st.puzzle; if (P?.kind !== 'element' || pz(st).solved) continue; if (dist(P.at[0] + 0.5, P.at[1] + 0.5, cx, cy) > r + 0.8) continue;
    if (P.el === el) solved(st, 'element'); else { UI.toast?.('Der Schrein weist ' + EL[el].n + ' ab. Er will ' + EL[P.el].n + '.'); sfx('wrong'); } }
}
function readLore(x, y) {
  const i = (hash(x, y, 17) * LORE.length) | 0; const fresh = !G.stats.lore.includes(i);
  if (fresh) { G.stats.lore.push(i); gainXp(25); questEvent('lore'); }
  UI.say?.('Farbfragment ' + (i + 1) + '/' + LORE.length + (fresh ? ' (neu)' : '') + ':\n„' + LORE[i] + '“'); sfx('magic');
  const st = puzzleOf(x, y); if (st?.puzzle?.kind === 'lore' && !pz(st).solved) solved(st, 'lore');
}
function updateLabels() {
  G.labels.length = 0; const p = G.player;
  for (const st of structuresNear(G.L, p.x, p.y, 1)) { const P = st.puzzle; if (!P || dist(st.x0 + st.w / 2, st.y0 + st.h / 2, p.x, p.y) > 14) continue;
    if (P.kind === 'runes') P.stones.forEach(([x, y], i) => G.labels.push({ x: x + 0.5, y: y - 0.9, t: SYM[i], c: getA(G.L, x, y) & 1 ? '#7ff' : '#fff3c4' }));
    if (P.kind === 'bells') P.bells.forEach(([x, y], i) => G.labels.push({ x: x + 0.5, y: y - 1, t: String(i + 1) }));
    if (P.kind === 'element' && !pz(st).solved) G.labels.push({ x: P.at[0] + 0.5, y: P.at[1] - 1.6, t: EL[P.el].n, c: EL[P.el].col });
  }
}
function nearestKnown() { let b = null, bd = 1e9; const p = G.player; for (const s of G.known.values()) { if (s.L !== G.L || s.type === 'ladder') continue; const d = dist(s.x, s.y, p.x, p.y); if (d > 12 && d < bd) { bd = d; b = s; } } return b; }
export function dirWord(dx, dy) { const a = Math.atan2(dy, dx) * 180 / Math.PI; const D = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten']; return D[((Math.round(a / 45) % 8) + 8) % 8]; }

// ---------------------------------------------------------------- NPCs & Gespräche
// Gefangener des Kults (Quest „Der Sturmläufer“): erscheint, wo der Boss fiel, und bleibt dort, bis man ihn befreit
let capT = 0;
function captiveTick(dt) {
  if ((capT -= dt) > 0) return; capT = 1; const q = QUESTS[G.qi], a = G.flags.captiveAt;
  if (!q?.s.free || !a || a.L !== G.L || G.npcs.some(n => n.role === 'captive') || dist(a.x, a.y, G.player.x, G.player.y) > 36) return;
  const sp = freeSpotNear(a.x, a.y) || { x: Math.floor(a.x), y: Math.floor(a.y) }, id = q.s.free;
  G.npcs.push(new Npc({ x: sp.x + 0.5, y: sp.y + 0.5, civ: null, role: 'captive', look: ['hero_' + id, 0, 1], seed: 7, id2: 'captive:' + id, name: HEROES.find(h => h.id === id)?.n || 'Gefangener', label: 'Gefangen', mark: '!', hero: id })); UI.refresh?.();
}
function freeCaptive(n) {
  UI.dialog?.(n, ['Die Ketten … sie sind aus Grau gemacht. Der Kult wollte meinen Blitz für sich.', 'Du hast ihren Wächter besiegt? Dann bin ich frei. Und ich weiß, wem ich jetzt folge.'], [], () => {
    G.npcs.splice(G.npcs.indexOf(n), 1); delete G.flags.captiveAt; G.fx.push(new Bits(n.x, n.y - 0.5, ['#ffd94a', '#fff6b8', '#9a5ae0'], 16)); sfx('bolt');
    addHero(n.hero); questEvent('free', n.hero); });
}
function talkTo(n) {
  n.talk = 4; sfx('click'); voice('chitter', 0.3);
  if (storyTalk(n) || akt1Talk(n) || akt2Talk(n) || akt3Talk(n) || gefTalk(n) || festTalk(n) || whTalk(n) || nhTalk(n)) return;
  if (n.role === 'captive') return freeCaptive(n);
  const q = QUESTS[G.qi];
  if (q && q.s.talk === n.role && (!q.s.civ || q.s.civ === n.civ)) {
    const lines = STORYTALK[q.id] || [n.name, npcLine(n, 0)]; UI.dialog?.(n, lines.slice(1), [], () => { if (q.id === 'p1') starterPack(); questEvent('talk', n.role); }); return;
  }
  const opts = [];
  if (n.role === 'trader' || n.role === 'nomad' || n.role === 'baker') opts.push({ t: 'Handeln', f: () => UI.panel?.('shop', { civ: n.civ, role: n.role }) });
  if (n.role === 'smith' || n.role === 'foreman') opts.push({ t: 'Schmiede', f: () => UI.panel?.('smith') });
  if (n.role === 'alchemist' || n.role === 'seer') opts.push({ t: 'Tränke', f: () => UI.panel?.('brew') });
  if (n.role === 'guard' || n.role === 'elder' || n.role === 'knight' || n.role === 'hunter') opts.push({ t: 'Aufträge', f: () => offerJob(n) });
  if (n.role === 'scholar' || n.role === 'priestess' || n.role === 'seer') opts.push({ t: 'Lehre mich', f: () => { const T = TEACH[n.role] || TEACH.scholar; n.tk = ((n.tk ?? (n.seed % T.length)) + 1) % T.length; UI.say?.(n.name + ': „' + T[n.tk] + '“'); } });
  const civ = CIVS[n.civ]; if (civ) opts.push({ t: 'Über dein Volk', f: () => UI.say?.(n.name + ': „Wir sind ' + civWe(civ.n) + '. ' + civ.d + '“') });
  const job = G.jobs.find(j => j.giver === n.id2 && j.done); if (job) opts.unshift({ t: 'Auftrag abgeben', f: () => finishJob(job) });
  UI.dialog?.(n, [idleLine(n) || akt1Idle(n) || akt2Idle(n) || npcLine(n, n.seed + G.day + (n.k = (n.k || 0) + 1))], opts);
}
function offerJob(n) {
  if (G.jobs.length >= 3) { UI.say?.(n.name + ': „Du hast schon genug zu tun. Komm später wieder.“'); return; }
  const tier = Math.min(3, Math.floor(G.lv / 8)), j = makeJob(n.seed * 7 + G.day * 13 + G.jobs.length, tier);
  j.giver = n.id2; j.gname = n.name; j.civ = n.civ;
  const txt = j.kind === 'kill' ? `Besiege ${j.n}× ${MOBS[j.m]?.n || j.m}` : j.kind === 'get' ? `Bring mir ${j.n}× ${j.label}` : 'Löse ein Rätsel in der Nähe';
  UI.dialog?.(n, [`Auftrag: ${txt}. Lohn: ${j.coins} Münzen.`], [{ t: 'Annehmen', f: () => { G.jobs.push(j); sfx('quest'); UI.toast?.('Auftrag angenommen: ' + txt); UI.refresh?.(); } }, { t: 'Ablehnen', f: () => 0 }]);
}
function finishJob(j) {
  if (j.kind === 'get') { const ks = GROUPS[j.k] || [j.k]; let need = j.n; for (const k of ks) { const h = Math.min(need, count(k)); if (h) { take(k, h); need -= h; } } if (need > 0) { UI.toast?.('Dir fehlen noch Gegenstände.'); return; } }
  G.jobs.splice(G.jobs.indexOf(j), 1); G.coins += j.coins; gainXp(j.xp); sfx('quest'); UI.banner?.('Auftrag erfüllt', '+' + j.coins + ' Münzen', null);
}
function jobEvent(t, k) {
  for (const j of G.jobs) { if (j.done) continue;
    if (j.kind === 'kill' && t === 'kill' && k === j.m) { j.have++; if (j.have >= j.n) { j.done = 1; UI.toast?.('Auftrag bereit zur Abgabe bei ' + j.gname); sfx('ding'); } }
    if (j.kind === 'solve' && t === 'solve') { j.done = 1; UI.toast?.('Auftrag bereit zur Abgabe bei ' + j.gname); }
    if (j.kind === 'get') { const ks = GROUPS[j.k] || [j.k]; if (ks.reduce((a, q) => a + count(q), 0) >= j.n) j.done = 1; }
  }
}

// ---------------------------------------------------------------- Quests (Leitfaden)
export function questEvent(t, k, m) {
  jobEvent(t, k);
  const q = QUESTS[G.qi]; if (!q) return; const s = q.s; let done = false;
  if (s.talk && t === 'talk' && k === s.talk) done = true;
  if (t === 'scene' && k === q.id) done = true;
  if (s.get) { const ks = GROUPS[s.get] || [K(s.get)]; if (ks.reduce((a, q2) => a + count(q2), 0) >= s.n) done = true; }
  if (s.craft != null && t === 'craft' && K(k) === K(s.craft)) done = true;
  if (s.tier && (t === 'craft' || t === 'get')) { for (const it of G.inv) if (it && DB.tool[it.k] && DB.tool[it.k].tier >= s.n && (s.tier === 'any' || DB.tool[it.k].tp === s.tier)) done = true; }
  if (s.kill && t === 'kill') { const ok = s.kill === 'any' ? (m?.hostile || m?.boss) : Array.isArray(s.kill) ? s.kill.includes(k) : k === s.kill; if (ok) { G.qp++; if (G.qp >= s.n) done = true; } }
  if (s.visit && t === 'visit' && s.visit.includes(k)) done = true;
  if (s.depth && G.stats.depthMax >= s.depth) done = true;
  if (s.solve && t === 'solve') { const n = s.solve === 'any' ? G.stats.solvedIds.length : (G.stats.solved[s.solve] || 0); if (n >= s.n) done = true; }
  if (s.free && t === 'free' && k === s.free) done = true;
  if (s.boss && Object.values(G.stats.bosses).reduce((a, b) => a + b, 0) >= s.boss) done = true;
  if (s.bosses && Object.keys(G.stats.bosses).length >= s.bosses) done = true;
  if (s.wp && G.wps.length >= s.wp) done = true;
  if (s.lore && G.stats.lore.length >= s.lore) done = true;
  if (s.gate && t === 'gate') done = true;
  if (s.dims && G.stats.dims.length >= s.dims) done = true;
  if (s.hearts && heartSeals() >= s.hearts) done = true;
  if (s.realms && [100, 101, 102, 103].filter(L => G.flags['realm:' + L]).length >= s.realms) done = true;
  if (done) completeQuest(q);
  UI.refresh?.();
}
function completeQuest(q) {
  if (QUESTS[G.qi] !== q) return; // schon weitergezählt
  // ERST weiterzählen, DANN belohnen: give() löst questEvent('get') aus – vorher schloss sich dieselbe Quest dadurch hunderte Male ab
  G.qi++; G.qp = 0; const nq = QUESTS[G.qi];
  const r = q.r || {}; sfx('quest');
  if (r.xp) gainXp(r.xp); if (r.coins) G.coins += r.coins; for (const [k, n] of r.items || []) give(k, n);
  UI.banner?.('Quest abgeschlossen', q.t, null);
  if (r.hero) setTimeout(() => addHero(r.hero), 1400);
  if (nq && nq.ch !== q.ch) setTimeout(() => UI.chapter?.(CHAPTERS[nq.ch]), 2600);
  setTimeout(() => questEvent('check'), 100);
}
const treeObjAt = (x, y) => { const b = getB(0, x, y); return !!b && isObj(b) && !!objInfo(b)?.tree; };
export function questTarget() { // Leitfaden: Richtung zum Ziel der aktuellen Quest
  const q = QUESTS[G.qi]; if (!q) return null; const s = q.s, p = G.player;
  if (G.L === 104) return rbTarget();
  if (q.ch === 0 && G.L === 0) { const t = storyTarget(q); if (t) return t; }
  if (q.ch === 1) { const t = akt1Target(q); if (t) return t; }
  if (q.ch >= 2 && q.ch <= 4) { const t = gefTarget(q) || akt2Target(q); if (t) return t; }
  if (q.ch >= 5 && q.ch <= 9) { const t = festTarget(q) || akt3Target(q); if (t) return t; }
  if (/^n\d$/.test(q.id)) { const t = nsTarget(q); if (t) return t; }
  if (s.talk) { for (const n of G.npcs) if (n.role === s.talk) return { x: n.x, y: n.y, label: n.name }; if (s.talk === 'elder' && G.L === 0) { const sc = citiesNear(0, 0).find(c => c.start); if (sc?.wp) return { x: sc.wp[0] + 1.5, y: sc.wp[1] + 1.5, label: 'Lichtungshain' }; } }
  if (s.free) { const c = G.npcs.find(n => n.role === 'captive'); if (c) return { x: c.x, y: c.y, label: c.name }; const a = G.flags.captiveAt; if (a && a.L === G.L) return { x: a.x, y: a.y, label: 'Gefangener' }; }
  // Kampfziele: nächstes passendes Wesen in Sicht
  if (s.kill) { const want = [].concat(s.kill); let m = null, md = 40;
    for (const o of G.mobs) { if (o.dead || o.D?.beh === 'passive' || (want.includes('any') ? o.D?.beh === 'neutral' : !want.includes(o.kind))) continue; const d = dist(o.x, o.y, p.x, p.y); if (d < md) { md = d; m = o; } }
    if (m) return { x: m.x, y: m.y, label: m.D?.n || 'Gegner' };
    if (want.includes('any') && G.L === 0) return { hint: 'Wesen streifen nachts und abseits der Dörfer umher' }; }
  // Sammel- und Herstell-Quests: kein Ort, sondern ein Hinweis, wie es geht
  const GETH = { stone: 'Felsen und Steinboden mit der Spitzhacke abbauen', raw_copper: 'Kupfererz steckt in Höhlenwänden: Graben (halten), dann mit Steinspitzhacke abbauen', copper_ingot: 'Ofen herstellen, an ihm Rohkupfer schmelzen' };
  if (s.get && GETH[s.get]) return { hint: GETH[s.get] };
  if (s.craft && s.craft !== 96) return { hint: 'An der Werkbank: ' + name(s.craft) + ' herstellen' };
  if (s.tier) return { hint: 'An der Werkbank: Werkzeug oder Waffe aus Kupferbarren herstellen' };
  if (s.realms) return { hint: 'Jede Dimension: drei Siegel zum Altar bringen, dann die Arena bezwingen' };
  // Unter der Erde: tiefer (Graben) oder zur nächsten bekannten Leiter hinauf
  if (G.L > 0 && G.L < FL0) {
    if (s.depth && G.L < s.depth) return { hint: 'Tiefer: Werkzeug → Graben (halten)' };
    if (s.kill || s.boss) return null;
    let lad = null, ld = 1e9; for (const k of G.known.values()) if (k.type === 'ladder' && k.L === G.L) { const d = dist(k.x, k.y, p.x, p.y); if (d < ld) { ld = d; lad = k; } }
    return lad ? { x: lad.x + 0.5, y: lad.y + 0.5, label: 'Leiter hinauf' } : { hint: 'Hinauf: Leitern suchen (grüner Pfeil) oder Wegstein' };
  }
  // Dimensionen: nächste noch nicht bezwungene Stätte
  if (G.L >= 100) { let b = null, bd = 1e9; for (const [id, k] of G.known) if (k.L === G.L && k.type === 'realm' && !G.flags['seal:' + id.replace(':site:', ':')]) { const d = dist(k.x, k.y, p.x, p.y); if (d < bd) { bd = d; b = k; } } return b ? { x: b.x, y: b.y, label: b.name } : null; }
  // Holz: nächster Baum
  if (s.get === 'logs' && G.L === 0) { const px = Math.floor(p.x), py = Math.floor(p.y); let b = null, bd = 1e9;
    for (let dy = -24; dy <= 24; dy++) for (let dx = -24; dx <= 24; dx++) { const d = dx * dx + dy * dy; if (d < bd && d > 2 && (isTree(0, px + dx, py + dy) || treeObjAt(px + dx, py + dy))) { bd = d; b = { x: px + dx + 0.5, y: py + dy + 0.5, label: 'Baum' }; } } if (b) return b; }
  if (s.craft === 96) return { hint: 'Rucksack → Herstellen → Werkbank' };
  if (s.hearts) { let b = null, bd = 1e9; for (const [id, k] of G.known) if (k.type === 'heart' && k.L === 0 && id.startsWith('heart:') && !G.flags['hheal:' + id.slice(6)]) { const d = dist(k.x, k.y, p.x, p.y); if (d < bd) { bd = d; b = k; } } if (b && G.L === 0) return { x: b.x, y: b.y, label: b.name }; }
  const types = s.visit || (s.solve && s.solve !== 'any' ? [{ runes: 'runes', element: 'eshrine', spirit: 'grove', night: 'staraltar', levers: 'levers' }[s.solve]] : null) || (s.depth || s.boss || s.free ? ['dungeon'] : null) || (s.lore ? ['paint'] : null) || (s.gate ? ['gate'] : null) || (s.wp ? ['waypoint', 'village'] : null)
    || (s.hearts ? ['heart'] : null) || (s.kill ? ['cult', 'civ:void', 'dungeon'] : null) || (s.talk === 'foreman' ? ['civ:clockwork'] : null)
    || (s.solve === 'any' ? ['runes', 'eshrine', 'levers', 'grove', 'staraltar', 'dungeon'] : null) || (s.dims ? ['gate'] : null) || (s.bosses ? ['dungeon', 'heart'] : null);
  if (!types || G.L !== 0) return null;
  const key = types.join(',') + ':' + Math.floor(p.x / 60) + ':' + Math.floor(p.y / 60);
  if (G._qtKey === key) return G._qt; G._qtKey = key; G._qt = null;
  let best = null, bd = 1e9;
  for (let r = 0; r <= 9 && !best; r++) for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
    const st = structAt(0, Math.floor(p.x / 56) + gx, Math.floor(p.y / 56) + gy); if (!st) continue;
    const ok = types.some(t => t === st.type || (t.startsWith('civ:') && st.civ === t.slice(4))); if (!ok) continue;
    if (s.wp && G.wps.some(w => Math.abs(w.x - (st.wp?.[0] ?? st.x0 + 5)) < 2)) continue;
    if (st.type === 'heart' && G.flags['hheal:' + st.id]) continue;
    const cx = st.x0 + st.w / 2, cy = st.y0 + st.h / 2, d = dist(cx, cy, p.x, p.y); if (d < bd) { bd = d; best = { x: cx, y: cy, label: st.name }; } }
  if (!best) best = { hint: 'Weit und breit nichts – frag in Siedlungen nach dem Weg' };
  G._qt = best; return best;
}

// ---------------------------------------------------------------- Erfahrung
export const xpNeed = lv => 120 + lv * 60 + lv * lv * 28; // Stufe 2 ≈ 210 EP, Stufe 10 ≈ 3400, Stufe 30 ≈ 27000
export function gainXp(n) {
  G.xp += n; let up = false; while (G.xp >= xpNeed(G.lv) && G.lv < 90) { G.xp -= xpNeed(G.lv); G.lv++; up = true; }
  if (up) { sfx('levelup'); for (const P of G.party) P.hp = heroStats(P).max; G.fx.push(new Anim('fx3', 0, G.player.x, G.player.y - 0.4, { sc: 1 })); UI.banner?.('Stufe ' + G.lv, 'Die ganze Gruppe wird stärker.', null); }
  UI.refresh?.();
}

// ---------------------------------------------------------------- Wesen erscheinen lassen
const SPAWN = {
  // jedes Biom hat eigene Leittiere (fett gewichtet), dazu wenige geteilte
  meadow: [['sheep', 3], ['horse', 2], ['cow', 2], ['chicken', 2], ['bunny', 2], ['butterfly', 2], ['pig', 1], ['slime', 2, 1]], flowers: [['butterfly', 4], ['bee', 3], ['bunny', 2], ['hedgehog', 1], ['slime', 1, 1]],
  forest: [['squirrel', 3], ['fox', 2], ['deer', 2], ['wolf', 1], ['bear', 0.5], ['bramble', 2, 1], ['slime', 1, 1]], birch: [['deer', 3], ['squirrel', 2], ['bunny', 2], ['crow', 1], ['bramble', 1, 1]],
  autumn: [['hedgehog', 3], ['raccoon', 3], ['squirrel', 2], ['crow', 1], ['shroom', 2, 1], ['scarecrowm', 1, 1]], cherry: [['butterfly', 3], ['bunny', 2], ['deer', 1], ['wisp', 1, 1]],
  wisteria: [['butterfly', 2], ['bee', 2], ['deer', 1], ['hedgehog', 1], ['wisp', 1, 1]], taiga: [['wolf', 2], ['goat', 2], ['fox', 1], ['bear', 1], ['owl', 1], ['frostwolf', 1, 1]],
  snow: [['penguin', 3], ['owl', 2], ['frostwolf', 2, 1], ['yeti', 1, 1], ['icesent', 0.5, 1]], desert: [['camel', 3], ['sandgolem', 2, 1], ['sunlizard', 2, 1], ['cscorp', 1, 1]],
  savanna: [['horse', 2], ['crow', 2], ['camel', 1], ['ram', 1, 1], ['sunlizard', 1, 1]], jungle: [['parrot', 3], ['firefly', 2], ['butterfly', 1], ['frog', 2, 1], ['panther', 1, 1]],
  swamp: [['duck', 3], ['snail', 2], ['firefly', 2], ['frog', 2, 1], ['bog', 2, 1]], mystic: [['pumpghost', 3], ['ghostcat', 2], ['firefly', 2], ['owl', 1], ['candleghost', 1, 1], ['wisp', 2, 1], ['starsprite', 1, 1], ['shadowcat', 1, 1]],
  basalt: [['lavahound', 2, 1], ['imp', 2, 1], ['magma', 1, 1], ['cultist', 1, 1]], beach: [['turtle', 3], ['duck', 1], ['crab', 2, 1]], mountain: [['goat', 3], ['ram', 2, 1], ['harpy', 1, 1], ['beetle', 1, 1], ['brute', 0.5, 1]],
  ancient: [['deer', 2], ['owl', 2], ['bear', 1], ['squirrel', 2], ['wolf', 1], ['bramble', 2, 1], ['wisp', 1, 1]], highland: [['goat', 3], ['ram', 2, 1], ['horse', 1], ['crow', 1], ['harpy', 0.5, 1]],
  shroom: [['snail', 2], ['firefly', 3], ['frog', 1], ['shroom', 3, 1], ['wisp', 1, 1]],
  ocean: [], night: [['zombie', 3, 1], ['skeleton', 2, 1], ['spider', 2, 1], ['phantom', 1, 1], ['lanternghost', 1, 1], ['banshee', 0.5, 1], ['poltergeist', 0.5, 1], ['ghostknight', 0.4, 1]],
};
const DEPTHSPAWN = [null, [['bat', 3], ['spider', 2], ['beetle', 2], ['zombie', 2], ['skeleton', 2], ['slime', 1], ['shroom', 1]],
  [['cscorp', 2], ['knight', 2], ['clockbug', 2], ['cturtle', 1], ['necro', 1], ['bat', 2], ['mimic', 0.5]],
  [['phantom', 2], ['shadowcat', 2], ['voidwraith', 1], ['mirror', 1], ['runegolem', 1], ['brute', 1]],
  [['magma', 2], ['lavahound', 2], ['imp', 2], ['brute', 1], ['runegolem', 1]], [['voidwraith', 3], ['starsprite', 1], ['mirror', 1], ['necro', 1]]];
const BOSSBY = { 1: ['titan', 'treant', 'pharaoh'], 2: ['frostqueen', 'hydra', 'pharaoh', 'roc'], 3: ['wyrm', 'colossus', 'kraken', 'roc'], 4: ['monarch', 'colossus', 'wyrm'], 5: ['deity', 'voidmouth', 'monarch'] };
const mobLv = (x, y) => clamp(G.L === 0 || isFloorL(G.L) ? regionLv(x, y) : Math.round(1 + Math.hypot(x, y) / 140 + (G.L >= 100 ? 40 : G.L * 6)), 1, 80); // Oberwelt: Stufe nach Biom (world.js)
function pickW(list, night) { const l = list.filter(e => !e[2] || night || G.L > 0 || e[0] === 'slime' || e[0] === 'bramble'); let t = l.reduce((a, b) => a + b[1], 0), r = Math.random() * t; for (const e of l) { if (r < e[1]) return e[0]; r -= e[1]; } return l[0]?.[0]; }
function spawnTick(dt) {
  G.spawnT = (G.spawnT || 0) - dt; if (G.spawnT > 0 || isFloorL(G.L)) return; G.spawnT = 0.7;
  const p = G.player; const near = G.mobs.filter(m => dist(m.x, m.y, p.x, p.y) < 22).length, cap = G.L > 0 ? 12 : isNight() ? 13 : 10;
  if (near >= cap) return;
  const a = Math.random() * 6.28, r = 11 + Math.random() * 6, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r);
  if (!walkable(G.L, x, y) || getB(G.L, x, y) || (G.L === 0 && indoorAt(x, y))) return;
  if (G.L === 0) { for (const st of structuresNear(0, x, y, 1)) if (st.type === 'village' && x > st.x0 - 4 && x < st.x0 + st.w + 4 && y > st.y0 - 4 && y < st.y0 + st.h + 4 && st.civ !== 'void') return; }
  let kind;
  if (G.L === 101) kind = wrSpawnKind(getF(101, x, y), getH(101, x, y), ID); // Wasserreich: Krabbenritter im Watt, Korallengolems auf den Riffterrassen …
  if (G.L === 103) kind = skSpawnKind(x, y); // Kritzelreich: Wesen je Gegend (Tintenkleckse im Moor, Kritzelgeister im Kritzelwald …)
  else if (G.L >= 100) { const D = DIMS[G.L]; kind = D.mobs[(Math.random() * D.mobs.length) | 0]; }
  else if (G.L > 0) kind = pickW(DEPTHSPAWN[Math.min(5, G.L)], true);
  else { const bi = surf(x, y).bi, night = isNight(); let list = SPAWN[bi] || SPAWN.meadow; if (night && bi !== 'ocean' && Math.random() < 0.55) list = SPAWN.night; if (G.event === 'ghost' && Math.random() < 0.5) list = [['phantom', 2], ['wisp', 2], ['shadowcat', 1]]; if (G.event === 'stars' && Math.random() < 0.5) list = [['starsprite', 3], ['wisp', 1]]; kind = pickW(list, night); if (bi === 'mystic' && night && Math.random() < 0.3) kind = 'pumpghost'; }
  if (!kind || !MOBS[kind]) return; if (kind === 'pumpghost' && !pgCanSpawn(G)) return;
  const lv = mobLv(x, y), elite = (G.L > 0 || isNight()) && Math.random() < 0.05;
  const n = MOBS[kind].beh === 'passive' && !MOBS[kind].solo ? 1 + ((Math.random() * 2) | 0) : 1;
  for (let i = 0; i < n; i++) G.spawnMob(kind, x + 0.5 + i * 0.6, y + 0.5, lv), elite && (G.mobs[G.mobs.length - 1].elite = true);
}
function structTick() {
  const p = G.player;
  for (const st of structuresNear(G.L, p.x, p.y, 1)) {
    const cx = st.x0 + st.w / 2, cy = st.y0 + st.h / 2, d = dist(cx, cy, p.x, p.y);
    if (!st.sub && d < Math.max(10, st.w * 0.6) && !G.known.has(st.id)) { G.known.set(st.id, { x: cx, y: cy, L: G.L, type: st.type, name: st.name, civ: st.civ }); questEvent('visit', st.type); if (st.civ) questEvent('visit', 'civ:' + st.civ); if (st.type === 'village' && st.civ) UI.banner?.(st.name, CIVS[st.civ].n + ' · ' + (st.place || CIVS[st.civ].place), null); else if (st.name) UI.toast?.('Entdeckt: ' + st.name); gainXp(10); UI.mapDirty?.(); }
    if (d < 30 && !G.spawned.has(st.id)) {
      G.spawned.add(st.id); (G._spSt || (G._spSt = new Map())).set(st.id, st);
      st.ents.forEach((e, i) => {
        if (e.k === 'npc') { if (akt1Empty(st)) return; const seed = (hash(st.gx || 0, st.gy || 0, i) * 1e6) | 0, role = e.role || 'villager', look = st.start && role === 'elder' ? NPCLOOK.elder : villagerLook(role, e.civ, st.id || (st.gx + ',' + st.gy)); // viele Gesichter je Rolle, im Ort ohne Wiederholung
          let nm = st.start && role === 'elder' ? 'Ansel' : null; // Namen in Sichtweite nicht doppelt vergeben, „Ansel“ gibt es nur einmal
          if (!nm) { const base = ((hash(st.gx || 0, st.gy || 0, 3) * 97) | 0) + i + (st.start ? 1 : 0); const lg = lookGender(look); for (let t = 0; t < 24; t++) { nm = npcNameG(e.civ, base + t, lg.g, lg.kid); if (nm !== 'Ansel' && !G.npcs.some(n => n.name === nm)) break; } }
          const free = (x, y) => walkable(G.L, x, y) && !G.solidAt(x, y) && getF(G.L, x, y) !== ID.water && getF(G.L, x, y) !== ID.lava, sp = free(e.x, e.y) ? { x: e.x, y: e.y } : freeSpotNear(e.x, e.y) || { x: e.x, y: e.y }; // nie im Fels
          G.npcs.push(new Npc({ x: sp.x + 0.5, y: sp.y + 0.5, civ: e.civ, role, look, ...((g => ({ g: g.g, kid: g.kid }))(lookGender(look))), seed, id2: st.id + ':' + i, name: nm, label: nm })); }
        else if (e.k === 'animal') { for (let k = 0; k < 3; k++) G.mobs.push(new Mob(['sheep', 'chicken', 'pig', 'cow'][(i + k) % 4], e.x + k, e.y + 0.5, 1, { home: null })); }
        else if (e.k === 'boss') { if (G.flags['boss:' + st.id]) return; const pool = G.L >= 100 ? DIMS[G.L].boss : BOSSBY[Math.min(5, G.L)] || BOSSBY[1]; const kind = e.kind || pool[(hash(st.gx, st.gy, 9) * pool.length) | 0]; const m = new Mob(kind, e.x + 0.5, e.y + 0.5, mobLv(e.x, e.y) + 3, { home: st.id }); G.mobs.push(m); }
        else if (e.k === 'mob') { const list = G.L >= 100 ? DIMS[G.L].mobs.map(k => [k, 1]) : G.L > 0 ? DEPTHSPAWN[Math.min(5, G.L)] : SPAWN.night; const n = e.pack ? 2 + ((Math.random() * 2) | 0) : 1;
          for (let k = 0; k < n; k++) { const kind = e.id || pickW(list, true); if (MOBS[kind]) G.mobs.push(new Mob(kind, e.x + 0.5 + k * 0.7, e.y + 0.5, mobLv(e.x, e.y), { home: [e.x, e.y], elite: k === 0 && e.pack && Math.random() < 0.3 })); } }
      });
    }
  }
}
G.bossStart = m => { G.boss = m; sfx('boss'); voice('roar'); UI.bossBar?.(m); UI.banner?.(m.D.n, 'Boss', null); setMood('boss'); };
G.bossTelegraph = (m, k) => { const col = EL[m.D.el ?? 0].col; G.fx.push(new Ring(m.x, m.y, k === 'nova' || k === 'slam' ? 4 : 2.5, '#ff4a4a', 0.75, true)); if (k === 'pull' || k === 'summon') voice('roar', 0.6); };
G.bossAttack = (m, k, a) => {
  const p = G.player, S = m.atk;
  const ring = (r, mult) => { if (dist(p.x, p.y, m.x, m.y) < r) hurtPlayer(S * mult, m); R.shake = 6; };
  switch (k) {
    case 'slam': case 'nova': ring(4, k === 'nova' ? 1.2 : 1.5); G.fx.push(new Anim('fx3', k === 'nova' ? 12 : 8, m.x, m.y - 0.4, { sc: 1.6 }));
      if (sheetCell('boss_fx', 0)) { G.fx.push(new Anim('boss_fx', k === 'nova' ? 12 : 0, m.x, m.y - (k === 'nova' ? 0.5 : 0.1), { sc: k === 'nova' ? 0.75 : 0.95, dur: 0.55 })); // Bodenstoß mit fliegenden Brocken / Wirbel
        for (let i = 0; i < 3; i++) setTimeout(() => G.fx.push(new Bits(m.x + (Math.random() - 0.5) * 3, m.y + (Math.random() - 0.5) * 2, ['#8a5a3a', '#c08050', '#ffd27a'], 4, { v: 1.2, up: 1.4 })), i * 90); }
      sfx('break'); break;
    case 'charge': { const vx = Math.cos(a), vy = Math.sin(a); let n = 0; const iv = setInterval(() => { if (G.boss !== m) { clearInterval(iv); return; } moveBody(G, m, vx * 12, vy * 12, 0.03, m.r); if (dist(p.x, p.y, m.x, m.y) < 1.4) hurtPlayer(S * 1.3, m); if (++n > 14) clearInterval(iv); }, 30); sfx('dash'); if (sheetCell('boss_fx', 4)) setTimeout(() => { if (G.boss === m) G.fx.push(new Anim('boss_fx', 4, m.x + Math.cos(a) * 0.8, m.y - 0.5 + Math.sin(a) * 0.5, { sc: 0.7, dur: 0.4, flip: Math.cos(a) < 0 })); }, 380); break; }
    case 'summon': for (let i = 0; i < 2; i++) G.spawnMob(G.L >= 100 ? DIMS[G.L].mobs[0] : ['skeleton', 'bat', 'phantom', 'imp', 'voidwraith'][Math.min(4, G.L)], m.x + (i ? 1.5 : -1.5), m.y + 1, m.lv - 2); break;
    case 'pull': { G.fx.push(sheetCell('boss_fx', 12) ? new Anim('boss_fx', 12, m.x, m.y - 0.5, { sc: 0.9, dur: 0.8 }) : new Anim('fx3', 4, m.x, m.y - 0.5, { sc: 1.4 })); const d = dist(p.x, p.y, m.x, m.y); if (d < 8) moveBody(G, p, (m.x - p.x) / d * 20, (m.y - p.y) / d * 20, 0.08); break; }
    case 'paint': for (let i = 0; i < 6; i++) { const x = p.x + (Math.random() - 0.5) * 5, y = p.y + (Math.random() - 0.5) * 5; G.fx.push(new Ring(x, y, 1.2, '#ff70d0', 0.8, true)); setTimeout(() => { if (G.boss !== m) return; G.fx.push(new Anim('fx3', 12, x, y - 0.3, { sc: 0.7 })); if (dist(p.x, p.y, x, y) < 1.3) hurtPlayer(S * 0.9, m); }, 800); } break;
    default: { const kinds = { breath: 'fire', fireball: 'fire', rocks: 'rock', shards: 'ice', bolts: 'bolt', feathers: 'feather', ink: 'ink', scarabs: 'scarab', void: 'void', roots: 'thorn' }; const kind = kinds[k] || 'orb', n = k === 'breath' ? 7 : k === 'bolts' ? 5 : 8, spread = k === 'breath' ? 0.8 : 6.28;
      if ((k === 'rocks' || k === 'fireball' || k === 'void') && sheetCell('boss_fx', 8)) for (let i = 0; i < 3; i++) { const x = p.x + (Math.random() - 0.5) * (i ? 5 : 1), y = p.y + (Math.random() - 0.5) * (i ? 4 : 1), cell = k === 'void' ? 12 : 8;
        G.fx.push(new Ring(x, y, 1.3, '#ff4a4a', 0.9, true));
        setTimeout(() => { if (G.boss !== m) return; G.fx.push(new Anim('boss_fx', cell, x - 0.6, y - 1.6, { sc: 0.55, dur: 0.25, n: 2 })); }, 450 + i * 160);
        setTimeout(() => { if (G.boss !== m) return; G.fx.push(new Anim('boss_fx', cell + 2, x, y - 0.4, { sc: 0.7, dur: 0.45, n: 2 })); R.shake = 4; sfx('break'); if (dist(p.x, p.y, x, y) < 1.4) hurtPlayer(S * 0.9, m); }, 700 + i * 160); }
      for (let i = 0; i < n; i++) { const aa = k === 'breath' ? a - spread / 2 + spread * i / (n - 1) : i / n * 6.28 + Math.random() * 0.2; G.shots.push(new Shot({ x: m.x, y: m.y - 0.6, a: aa, kind, friendly: false, dmg: S * 0.8, src: m, spd: 5.5, life: 2.2 })); } sfx(kind === 'fire' ? 'fire' : 'magic'); }
  }
};

// ---------------------------------------------------------------- Musik je Ort
let moodT = 0;
export function setMoodFor(force) {
  const p = G.player; if (!p) return; if (G.boss) return setMood('boss');
  const hostileNear = G.mobs.some(m => m.hostile && dist(m.x, m.y, p.x, p.y) < 7);
  if (hostileNear) return setMood('kampf');
  if (G.L >= 100) return setMood(DIMS[G.L].mus);
  if (isFloorL(G.L)) return setMood('dorf');
  if (G.L > 0) { const inD = structuresNear(G.L, p.x, p.y, 1).some(s => p.x > s.x0 && p.x < s.x0 + s.w && p.y > s.y0 && p.y < s.y0 + s.h); return setMood(inD ? 'dungeon' : 'hoehle'); }
  const vil = structuresNear(0, p.x, p.y, 1).some(s => s.type === 'village' && p.x > s.x0 - 6 && p.x < s.x0 + s.w + 6 && p.y > s.y0 - 6 && p.y < s.y0 + s.h + 6);
  if (vil) return setMood('dorf'); if (isNight()) return setMood('nacht');
  setMood(BIOMES[surf(Math.floor(p.x), Math.floor(p.y)).bi]?.mus || 'wiese');
}

// ---------------------------------------------------------------- Ereignisse der Welt
function eventTick(dt) {
  const h = hour();
  if (h > 20.5 && h < 20.6 && G.lastEvDay !== G.day) {
    G.lastEvDay = G.day; const r = Math.random();
    G.event = r < 0.18 ? 'stars' : r < 0.32 ? 'ghost' : r < 0.42 ? 'merchant' : null;
    if (G.event === 'stars') UI.banner?.('Sternschnuppennacht', 'Sternenfunken fallen vom Himmel …', null);
    if (G.event === 'ghost') UI.banner?.('Geisternacht', 'Die Schleier sind dünn heute Nacht.', null);
    // nur an der Oberfläche und nur auf einem freien, begehbaren Feld (sonst stand er mitunter im Fels)
    const mp = G.event === 'merchant' && G.L === 0 ? freeSpotNear(G.player.x, G.player.y) : null; if (G.event === 'merchant' && !mp) G.event = null;
    if (G.event === 'merchant') { G.npcs.push(new Npc({ x: mp.x + 0.5, y: mp.y + 0.5, civ: 'nomads', role: 'trader', look: NPCLOOK.nomad, seed: G.day, id2: 'merchant' + G.day, name: 'Wandernder Händler', label: 'Wandernder Händler' })); UI.toast?.('Ein wandernder Händler hat sein Lager aufgeschlagen!'); }
  }
  if (h > 6 && h < 6.1) G.event = null;
  if (G.event === 'stars' && G.L === 0 && Math.random() < dt * 0.15) { const p = G.player, x = p.x + (Math.random() - 0.5) * 16, y = p.y + (Math.random() - 0.5) * 12; G.fxTop.push(new Anim('fx3', 0, x, y, { sc: 0.4, dur: 0.6 })); if (Math.random() < 0.3) dropItem('starshard', 1, x, y); }
}

// ---------------------------------------------------------------- Haupt-Takt
// Sondergebiete: beim ersten Betreten eine Meldung, gezählt in G.stats.wonders (kein Wegpunkt, keine Karte – man findet sie selbst)
let wonderT = 0;
function wonderTick(dt) {
  if (G.L || (wonderT -= dt) > 0) return; wonderT = 0.6;
  const w = wonderHere(Math.floor(G.player.x), Math.floor(G.player.y)); if (!w || w.d > 0.8) return;
  const L = G.stats.wonders || (G.stats.wonders = []); if (L.includes(w.site.id)) return;
  L.push(w.site.id); sfx('quest'); UI.banner?.(w.site.n, 'Sondergebiet entdeckt · ' + L.length + ' Wunder gefunden', null);
}
// Höhlen: gesehene Leitern nach oben kommen auf die Karte (Minikarte zeigt die Richtung zur nächsten), verschwundene werden gelöscht
let LADIDS = null, ladT = 0;
export const isLadderB = b => { if (!b) return false; if (b === OBJ.LADDER) return true; if (!LADIDS) { LADIDS = new Set(); for (const [k, d] of DB.B) if (/Leiter/.test(d.n)) LADIDS.add(k); } return LADIDS.has(b); };
const inCaves = () => G.L >= 1 && G.L < FL0;
function ladderTick(dt) {
  if (!inCaves() || (ladT -= dt) > 0) return; ladT = 0.5;
  const px = Math.floor(G.player.x), py = Math.floor(G.player.y); let added = 0;
  for (let dy = -8; dy <= 8; dy++) for (let dx = -10; dx <= 10; dx++) { const x = px + dx, y = py + dy, k = G.L + ':lad:' + x + ',' + y, on = isLadderB(getB(G.L, x, y));
    if (on && !G.known.has(k)) { G.known.set(k, { x, y, L: G.L, type: 'ladder', name: 'Leiter hinauf' }); added++; }
    else if (!on && G.known.has(k)) { G.known.delete(k); added++; } }
  if (added) UI.mapDirty?.();
}
export function update(dt) {
  if (!G.player) return;
  G.playTime += dt; if (G.panel) { G.mine = null; G.target = null; G.dig = null; return; } // offene Fenster pausieren die Welt
  skTick(dt); if (!G.dlg) G.time += dt / 720; if (G.time % 1 < (G.time - dt / 720) % 1) G.day++;
  G.dashCd = Math.max(0, (G.dashCd || 0) - dt); G.victoryT = Math.max(0, (G.victoryT || 0) - dt);
  for (const P of G.party) P.cdE = Math.max(0, P.cdE - dt);
  const p = G.player;
  if (!G.dead) p.update(dt);
  if (sceneOn()) { sceneTick(dt); for (const n of [...G.npcs]) n.update(G, dt); for (const L of [G.fx, G.fxTop]) for (let i = L.length - 1; i >= 0; i--) if (!L[i].update(dt)) L.splice(i, 1); return; } // Szene: Welt hält an, nur Figuren und Effekte laufen
  rbTick(dt); // Rückblenden (Ebene 104): dort ruht die Geschichte der Akte
  if (G.L !== 104) { storyTick(dt); akt1Tick(dt); akt2Tick(dt); festTick(dt); akt3Tick(dt); gefTick(dt); whTick(dt); kpTick(dt); nsTick(dt); travelTick(dt); }
  // Eingaben: halten = abbauen / graben / angreifen
  const I = G.input;
  if (I.atk && !G.panel && !G.dlg) attack();
  // Ziel vor dir ist immer markiert (weißer Rahmen); im Bodenmodus baut „Abbauen“ das Bodenfeld ab bzw. legt den gehaltenen Block
  if (!G.panel && !G.dlg) { const t = targetCell(); G.target = t; const tb = getB(G.L, t.x, t.y);
    if (I.mineHold) { if (G.floorMode && (!tb || DECOKIND[tb] === 'f')) { if (!G._flHeld) { floorTap(t.x, t.y); G._flHeld = 1; } } else mineStep(dt, t.x, t.y); }
    else { G._flHeld = 0; if (G.mine) G.mine = null; if (G._wrong) G._wrong.re = 1; } }
  else { G.mine = null; G.target = null; }
  if (I.dig && !G.panel && !G.dlg) digDown(dt); else G.dig = null;
  // Wesen
  for (const m of [...G.mobs]) { m.update(G, dt); if (dist(m.x, m.y, p.x, p.y) > 34 && !m.boss && !m.g?.pet && G.mobs.includes(m)) G.mobs.splice(G.mobs.indexOf(m), 1); }
  pgTick(G, dt);
  for (const n of [...G.npcs]) { n.update(G, dt); if (dist(n.x, n.y, p.x, p.y) > 46) { G.npcs.splice(G.npcs.indexOf(n), 1); } }
  for (const s of [...G.shots]) if (!s.update(G, dt)) G.shots.splice(G.shots.indexOf(s), 1);
  for (const d of [...G.drops]) if (!d.update(G, dt)) G.drops.splice(G.drops.indexOf(d), 1);
  for (const L of [G.fx, G.fxTop]) for (let i = L.length - 1; i >= 0; i--) if (!L[i].update(dt)) L.splice(i, 1);
  // verlassene Bauwerke wieder freigeben (NPCs kommen zurück)
  for (const id of [...G.spawned]) { const st = G._spSt?.get(id); if (!st || (st.L || 0) !== G.L) continue; if (dist(st.x0 + st.w / 2, st.y0 + st.h / 2, p.x, p.y) > 52) G.spawned.delete(id); }
  structTick(); spawnTick(dt); eventTick(dt); updateLabels(); realmTick(dt); lightTick(dt, LAPI); heartTick(dt); nhTick(dt); wonderTick(dt); ladderTick(dt); captiveTick(dt); plateTick(dt); homeHealTick(dt); lostBagTick(dt);
  PH.tick(dt, G); // Weltphasen (Zwiel, phase.js)
  // Hervorhebung & Kontext
  const it = findInteract(); G.ctx = it; G.hl = it?.kind === 'obj' ? { x: it.x, y: it.y } : null;
  if ((moodT -= dt) < 0) { moodT = 1.5; setMoodFor(); }
  if ((G.unloadT = (G.unloadT || 0) - dt) < 0) { G.unloadT = 5; unloadFar(G.L, p.x, p.y, 4); }
  // Tiergeräusche in der Nähe
  if (Math.random() < dt * 0.25) { const m = G.mobs[(Math.random() * G.mobs.length) | 0]; if (m && m.D.snd && dist(m.x, m.y, p.x, p.y) < 9) voice(m.D.snd, 0.5); }
}
G.visibleEnts = (x0, y0, x1, y1) => { const out = []; const inV = e => e.x * TS > x0 && e.x * TS < x1 && e.y * TS > y0 && e.y * TS < y1; for (const a of [G.mobs, G.npcs, G.drops, G.shots]) for (const e of a) if (inV(e)) out.push(e); out.push(G.player); return out; };
G.lightEnts = () => { const out = [], p = G.player; out.push([p.x * TS, p.y * TS - 12, G.L > 0 ? 70 : 44, null]); for (const m of G.mobs) if (m.D.light) out.push([m.x * TS, m.y * TS - 12, 40, m.D.light]); for (const s of G.shots) out.push([s.x * TS, s.y * TS - 12, 22, s.col]); const it = G.inv[G.sel]; if ((it && (it.k === DB.ids.torch || it.k === 28)) || G.lightT > 0) out.push([p.x * TS, p.y * TS - 12, 130, '#ffcf7a']); return out; };
// Heimheilung je Sekunde (früher je Bild in lightEnts: auf 120-Hz-Geräten doppelt so schnell)
function homeHealTick(dt) { const p = G.player; if (G.home && G.home.L === G.L && dist(G.home.x, G.home.y, p.x, p.y) < 10) for (const P of G.party) if (P.hp > 0) P.hp = Math.min(heroStats(P).max, P.hp + 1.2 * (1 + G.home.lv) * dt); }

// ---------------------------------------------------------------- Neues Spiel / Laden / Speichern
export function newGame(seed) {
  G.seed = seed; initWorld(seed, {}); G.L = 0; G.player = new Hero(); G.party = []; addHero('brix', true);
  const s = findSpawn(); G.spawn = s; G.player.x = s.x; G.player.y = s.y; G.respawn = { L: 0, x: s.x, y: s.y };
  give('wood_sword', 1, { quiet: true }); give('apple', 4, { quiet: true }); give(DB.ids.torch, 8, { quiet: true });
  G.sel = 0;
}
// Spielstände: mehrere Plätze (slot1, slot2 …). Test-Fenster (?nosave) speichern getrennt, damit Tests nie echte Welten überschreiben
const DBN = /[?&]nosave/.test(location.search) ? 'bc_pocket_test' : 'bc_pocket', STORE = 'save';
G.slot = 'slot1';
function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export async function saveGame() {
  if (!G.player || G.noSave) return; const p = G.player; // G.noSave: automatische Tests
  const data = { v: 1, genV: GENV, seed: G.seed, world: serializeWorld(), L: G.L, x: p.x, y: p.y, time: G.time, day: G.day, party: G.party.map(P => ({ id: P.id, hp: P.hp, en: P.en })), act: G.act, inv: G.inv, sel: G.sel, equip: G.equip, coins: G.coins,
    opened: [...G.opened], wps: G.wps, known: [...G.known], flags: G.flags, stats: G.stats, puz: G.puz, qi: G.qi, qid: QUESTS[G.qi]?.id, qp: G.qp, jobs: G.jobs, home: G.home, homeChest: G.homeChest, chests: G.chests, fuel: G.fuel, creative: G.creative, lv: G.lv, xp: G.xp,
    respawn: G.respawn, spawn: G.spawn, playTime: G.playTime, dimReturn: G.dimReturn, saved: Date.now(), name: G.worldName, hero: G.party[G.act]?.id };
  const db = await idb(); await new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(data, G.slot); t.oncomplete = res; t.onerror = () => rej(t.error); });
  UI.saved?.();
}
// alle Spielstände, neuester zuerst: [{ slot, d }]
export async function listSaves() { try { const db = await idb(); return await new Promise(res => { const out = [], c = db.transaction(STORE).objectStore(STORE).openCursor();
  c.onsuccess = () => { const k = c.result; if (!k) return res(out.sort((a, b) => (b.d.saved || 0) - (a.d.saved || 0))); if (k.value?.party) out.push({ slot: String(k.key), d: k.value }); k.continue(); }; c.onerror = () => res(out); }); } catch { return []; } }
export async function loadSave() { return (await listSaves())[0]?.d || null; }
export async function deleteSave(slot = G.slot) { const db = await idb(); await new Promise(res => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(slot); t.oncomplete = res; }); }
export function freeSlot(saves) { for (let i = 1; ; i++) if (!saves.some(s => s.slot === 'slot' + i)) return 'slot' + i; }
const GENV = 8; // Weltgenerator-Version (7: Start auf Festland statt Insel, Startdorf vom Stadtplaner; 8: kein Basalt/Mystisch im Kernland um den Start): ältere Stände bekommen eine neu erzeugte Landschaft (Fortschritt bleibt)
export function applySave(d) {
  const regen = (d.genV || 1) !== GENV;
  G.seed = d.seed; initWorld(d.seed, regen ? {} : d.world);
  if (regen) { const sp = findSpawn(); d.L = 0; d.x = sp.x; d.y = sp.y; d.opened = []; } G.player = new Hero(); G.party = [];
  for (const q of d.party) { addHero(q.id, true); const P = G.party[G.party.length - 1]; P.hp = q.hp; P.en = q.en; }
  Object.assign(G, { L: d.L, time: d.time, day: d.day, act: d.act, inv: d.inv, sel: d.sel, equip: d.equip, coins: d.coins, opened: new Set(d.opened), wps: d.wps, known: new Map(d.known), flags: d.flags, stats: d.stats, puz: d.puz, qi: d.qi, qp: d.qp,
    jobs: d.jobs || [], home: d.home, homeChest: d.homeChest || new Array(27).fill(null), chests: d.chests || {}, fuel: d.fuel || 0, creative: !!d.creative, lv: d.lv, xp: d.xp, respawn: d.respawn, spawn: d.spawn, playTime: d.playTime || 0, dimReturn: d.dimReturn });
  G.player.x = d.x; G.player.y = d.y; R.cam.x = d.x * TS; R.cam.y = d.y * TS; G.worldName = d.name;
  // Reparatur: der Holz-Quest-Fehler zählte den Questzähler weit über das Ende hinaus (und gab hunderte Male Erfahrung).
  // Betroffen war immer der Abschluss von „Holz und Hände“ → zurück auf „Die erste Werkbank“, Stufe neu ab den echten Belohnungen.
  // Alte Quest-IDs auf die heutigen umrechnen: Prolog p1–p8 → Szenen-Prolog, altes Kapitel I → Akt I, alte Kapitel II und III → Akt II.
  // Stände ohne Quest-ID haben nur den Index der alten Liste.
  const PR = { p1: 'pr1', p2: 'pr3', p3: 'pr5', p4: 'pr6', p5: 'pr8', p6: 'pr11', p7: 'pr13', p8: 'pr17' };
  for (const k of ['c1a', 'c1b', 'c1c', 'c1d', 'c1e', 'c1f', 'c1g', 'c1h']) PR[k] = 'a1';
  for (const k of ['c2a', 'c2b', 'c2c', 'c2d', 'c2e', 'c2f', 'c2g', 'c3a', 'c3b', 'c3c', 'c3d', 'c3e', 'c3f', 'c3g']) PR[k] = 'w1a';
  // alte Kapitel IV und V (dort landete man nach Akt II) → Akt III von vorn
  for (const k of ['c4a', 'c4b', 'c4c', 'c4d', 'c4e', 'c4f', 'c5a', 'c5b', 'c5c']) PR[k] = 'b1';
  const OLD = ['p1','p2','p3','p4','p5','p6','p7','p8','c1a','c1b','c1c','c1d','c1e','c1f','c1g','c2a','c2b','c2c','c2d','c2e','c2f','c3a','c3b','c3c','c3d','c3e','c3f','c4a','c4b','c4c','c4d','c4e','c5a','c5b','c5c','e1','e2','e3'];
  const qid = d.qid || (d.qi > 0 && d.qi <= 38 ? OLD[d.qi] || 'e4' : null);
  if (qid) { const i = QUESTS.findIndex(q => q.id === (PR[qid] || qid)); if (i >= 0) G.qi = i; }
  if (G.qi > QUESTS.length) { G.qi = QUESTS.findIndex(q => q.id === 'pr5'); G.qp = 0; G.lv = 1; G.xp = 50; while (G.xp >= xpNeed(G.lv)) { G.xp -= xpNeed(G.lv); G.lv++; } for (const P of G.party) P.hp = Math.min(P.hp, heroStats(P).max); G.flags.questFix = 1; setTimeout(() => UI.toast?.('Deine Quests wurden repariert: weiter mit „Die erste Werkbank“.'), 2500); }
}
export function eat(slotI) {
  const s = G.inv[slotI]; if (!s) return; const F = DB.food[s.k]; if (!F) return; const P = G.party[G.act], S = heroStats(P);
  if (P.hp >= S.max) { UI.toast?.(P.def.n + ' ist satt und gesund.'); return; }
  P.hp = Math.min(S.max, P.hp + F.hp * 4 + S.max * 0.05); s.n--; if (!s.n) G.inv[slotI] = null; sfx('eat'); G.fx.push(new Anim('fx2', 12, G.player.x, G.player.y - 0.5, { sc: 0.5 })); UI.refresh?.();
}
export function equipItem(slotI) {
  const s = G.inv[slotI]; if (!s) return; const E = DB.eqw[s.k]; if (!E) return; const sl = E.s ?? 0; if (sl > 3) { UI.toast?.('Dieses Teil ist Zierde – es passt in keinen Rüstungsplatz.'); return; }
  const old = G.equip[sl]; G.equip[sl] = s.u != null ? { k: s.k, u: s.u } : { k: s.k }; G.inv[slotI] = old ? (old.u != null ? { k: old.k, n: 1, u: old.u } : { k: old.k, n: 1 }) : null; sfx('place'); UI.refresh?.();
}
export function unequip(sl) { const e = G.equip[sl]; if (!e) return;
  if (e.u != null) { const i = G.inv.indexOf(null); if (i < 0) { UI.toast?.('Der Rucksack ist voll.'); return; } G.inv[i] = { k: e.k, n: 1, u: e.u }; G.equip[sl] = null; } // abgenutzte Sprungfeder behält ihre Sprünge
  else if (give(e.k, 1, { quiet: true })) G.equip[sl] = null; UI.refresh?.(); }
// Sprungtaste (Leertaste / Knopf): nur mit angezogener Sprungfeder. Springt in Lauf- bzw. Blickrichtung eine Stufe hinauf oder hinunter –
// nordwärts über die Klippenwand auf die Terrasse dahinter, seitwärts auf das Nachbarfeld. Ohne Kante ein kleiner Hüpfer, der nichts verbraucht.
export function springJump() {
  const p = G.player; if (!p || G.dead || p.jump || G.dlg || G.panel || sceneOn()) return false;
  const e = G.equip[SPRUNG.slot];
  if (e?.k !== SPRUNG.k) { if (!G.flags.jumpTip || G.flags.jumpTip < 3) { G.flags.jumpTip = (G.flags.jumpTip || 0) + 1; UI.toast?.('Zum Springen brauchst du eine Sprungfeder an den Füßen (Ausrüstung).'); } return false; }
  const L = G.L, x0 = Math.floor(p.x), y0 = Math.floor(p.y), h0 = getH(L, x0, y0);
  let dx = G.input.mx, dy = G.input.my; if (Math.hypot(dx, dy) < 0.2) [dx, dy] = p.facing();
  if (Math.abs(dx) >= Math.abs(dy)) { dx = Math.sign(dx); dy = 0; } else { dy = Math.sign(dy); dx = 0; }
  const free = (x, y) => walkable(L, x, y) && !isCliff(L, x, y) && !G.mobs.some(m => Math.floor(m.x) === x && Math.floor(m.y) === y);
  let tx = null, ty = null;
  if (hasH(L)) {
    if (dy < 0 && isCliff(L, x0, y0 - 1) && getH(L, x0, y0 - 2) === h0 + 1 && free(x0, y0 - 2)) { tx = x0; ty = y0 - 2; } // hinauf über die Wand
    else if (dy > 0 && isCliff(L, x0, y0 + 1) && getH(L, x0, y0 + 2) === h0 - 1 && free(x0, y0 + 2)) { tx = x0; ty = y0 + 2; } // hinunter
    else if (dx && Math.abs(getH(L, x0 + dx, y0) - h0) === 1 && free(x0 + dx, y0)) { tx = x0 + dx; ty = y0; } // seitlich eine Stufe
  }
  if (tx == null) { p.jump = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, t: 0, hz: 0.3, d: 0.26 }; sfx('dash'); return false; }
  e.u = (e.u ?? SPRUNG.max) - 1;
  // Bogenhöhe je Richtung, damit jeder Sprung gleich hoch wirkt: nach oben wandert die Figur ohnehin 2 Felder den Bildschirm hinauf,
  // seitlich fehlt das – dort ein höherer Bogen (früher hing die Höhe nur an hinauf/hinunter, Seitensprünge wirkten flach)
  const hz = dx ? 1.6 : dy < 0 ? 1.25 : 1.1;
  p.jump = { x0: p.x, y0: p.y, x1: tx + 0.5, y1: ty + 0.55, t: 0, hz, d: 0.46, land: () => G.fx.push(new Bits(tx + 0.5, ty + 0.55, ['#efe3c4', '#fff7e0', '#ffd86a'], 10, { v: 0.9, up: 0.35 })) };
  p.iT = Math.max(p.iT, 0.3); sfx('dash'); G.stats.jumps = (G.stats.jumps || 0) + 1;
  if (e.u <= 0) { G.equip[SPRUNG.slot] = null; UI.toast?.('Knirsch – deine Sprungfeder ist ausgeleiert und zerbricht.'); }
  else if ([75, 50, 25, 10, 5, 3, 2, 1].includes(e.u)) UI.toast?.('Sprungfeder: noch ' + e.u + (e.u === 1 ? ' Sprung' : ' Sprünge'));
  UI.refresh?.(); return true;
}
export { addHero, FURN };
