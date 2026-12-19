// Eigene Mechaniken für Tiere und Monster (Konzept tools/wesen_mechaniken_konzept.html, alles abgenommen; Doku docs/MECHANIKEN.md).
// Gemeinsame Bausteine: Tagesrhythmus (Schlaf), Herden und Rudel, eigene Flucht, Spuren in der Welt, Tier gegen Tier,
// Füttern und Vertrauen, angekündigte Angriffe, Mut und Rückzug, Gelände nutzen. Je Art: mob_tiere.js und mob_monster.js.
// Eingehängt über Mob.prototype (update/draw), G.dmgMod / G.killHooks / G.spdMul / G.swingHooks (je eine Zeile in game.js),
// G.spawnMob (Gruppen), G.visibleEnts (Bodenspuren), G.lightEnts (Lichter an/aus) und einen Takt über phase.js (k bleibt 0,
// zählt also nie als aktive Weltphase). Test: mobt('hilfe') in der Konsole.
import { G, UI, take, hour } from './game.js';
import { Mob, MOBS, Bits, Txt } from './entities.js';
import { addPhase } from './phase.js';
import { K } from './data.js';
import { getB } from './world.js';
import { DECO } from './data.js';
import { sfx, voice } from './audio.js';
import { TS } from './art.js';
import { dist } from './util.js';
import {
  MTC, S0, rnd, dP, dM, alive, near, nearest, walkTo, walkFrom, face, spdOf, restNow, tickBase, applySpd, teleTick, leapTick, leap, tele,
  PE, spdMul, peReset, DEC, delDec, TICKS, PixHeart, drawBody, drawZzz, drawWarn, drawHeartIcon, waterAt,
} from './mobkit.js';
import { moveBody } from './entities.js';
import { ANI, angerBees } from './mob_tiere.js';
import { MON } from './mob_monster.js';

export const TR = { ...ANI, ...MON };
for (const k of ['turtle', 'duck', 'penguin']) if (MOBS[k]) MOBS[k].swim = 1; // dürfen ins Wasser

// ---------------------------------------------------------------- Takt je Wesen
const baseUpd = Mob.prototype.update, baseDraw = Mob.prototype.draw;
const mine = m => MTC.on && !m.boss && !m.D.upd && !m.D.draw && TR[m.kind];
Mob.prototype.update = function (g, dt) {
  const T = mine(this); if (!T) return baseUpd.call(this, g, dt);
  const S = S0(this); if (!S.inited) { S.inited = 1; T.init?.(this, S); }
  S.age += dt; if (S.cd > 0) S.cd -= dt; if (S.wakeCd > 0) S.wakeCd -= dt;
  T.always?.(this, S, dt);
  calm(this, S, T, dt);
  if (own(this, S, T, dt)) { tickBase(this, dt); return; }
  const x0 = this.x, y0 = this.y;
  if (S.atkK != null) this.atk = Math.max(1, Math.round(S.atk0 * S.atkK));
  baseUpd.call(this, g, dt);
  S.moved = Math.abs(this.x - x0) + Math.abs(this.y - y0);
  applySpd(this, S.spd ?? 1, x0, y0, dt);
  T.post?.(this, S, dt);
};
// Reihenfolge: versteckt → Sprung → Vorwarnung → Schlaf → Füttern/zutraulich → Flucht vor Jägern → Eigenes → Jagd → Rückzug → Herde
function own(m, S, T, dt) {
  if (S.gone) return true;
  if (S.hide > 0) { S.hide -= dt; if (S.hide <= 0) { S.hide = 0; S.light = 1; T.unhide?.(m, S); } return true; }
  if (S.leap) { leapTick(m, S, dt); return true; }
  if (S.tel) { teleTick(m, S, dt); if (S.tel?.track) face(m, G.player.x); return true; }
  if (S.tame) { m.flee = 0; m.anger = false; }
  if (sleepTick(m, S, T, dt)) return true;
  if (feedTick(m, S, T, dt)) return true;
  if (fearTick(m, S, T, dt)) return true;
  if (T.pre?.(m, S, dt)) return true;
  if (huntTick(m, S, T, dt)) return true;
  if (courTick(m, S, T, dt)) return true;
  if (herdTick(m, S, T, dt)) return true;
  return false;
}
// Neutrale Tiere beruhigen sich, wenn man weit weg ist
function calm(m, S, T, dt) {
  if (m.D.beh !== 'neutral' || !m.anger || T.noCalm) return;
  if (dP(m) > 12) { S.calmT = (S.calmT || 0) + dt; if (S.calmT > 6) { m.anger = false; S.calmT = 0; } } else S.calmT = 0;
}

// ---------------------------------------------------------------- s1 Tagesrhythmus
function sleepTick(m, S, T, dt) {
  const act = T.act, beh = m.D.beh, hostile = beh !== 'passive' && beh !== 'neutral';
  if (!act || (!hostile && m.anger) || S.tame || m.flee > 0 || S.fear || S.hunt || S.lure) { if (S.sleep) wake(m, S); return false; }
  const rest = typeof act === 'function' ? act(m, S) : restNow(act);
  if (!S.sleep) {
    if (!rest || S.wakeCd > 0 || (hostile && dP(m) < 6) || Math.random() > dt * MTC.sleep.fall) return false;
    S.sleep = 1; m.st = 'idle';
  }
  if (!rest && Math.random() < dt * 0.08) { wake(m, S); return false; }
  const p = G.player, d = dP(m);
  if (d < (T.wakeR || MTC.sleep.near) || (d < MTC.sleep.run && (p.dashT > 0 || p.atkT > 0))) { wake(m, S, true); return false; }
  return true;
}
export function wake(m, S, startle) {
  if (!S.sleep) return; S.sleep = 0; S.wakeCd = rnd(...MTC.sleep.cd);
  if (startle) { G.fx.push(new Bits(m.x, m.y - 1, ['#fff', '#ffd'], 4, { v: 0.8 })); if (m.D.beh === 'passive' && !S.tame) m.flee = 1.5; TR[m.kind]?.woke?.(m, S); }
}

// ---------------------------------------------------------------- s6 Füttern und Vertrauen
const FK = {}; const foodKey = f => FK[f] ?? (FK[f] = K(f));
function feedTick(m, S, T, dt) {
  if (!T.food || (m.anger && !S.tame)) { S.lure = 0; return false; }
  const p = G.player, d = dP(m), it = G.inv[G.sel], holds = !!it && it.k === foodKey(T.food) && !p.dead;
  if (S.feedT < 0) S.feedT = Math.min(0, S.feedT + dt);
  if (holds && d < MTC.feed.near && (S.tame || !(m.flee > 0))) { // Lieblingsfutter in der Hand: kommt näher
    S.lure = 1; face(m, p.x);
    if (d > 1.15) { walkTo(m, p.x, p.y, spdOf(m) * 0.75, dt); return true; }
    if (p.moving || S.feedT < 0) return true;
    S.feedT += dt; if (S.feedT >= MTC.feed.eat) eat(m, S);
    return true;
  }
  S.lure = 0; if (S.feedT > 0) S.feedT = 0;
  if (S.tame) { // zutraulich: folgt einem, flieht nicht mehr
    m.flee = 0; T.gift?.(m, S, dt);
    if (d > 2.6 && d < 18) S.tameGo = 1; else if (d < 1.7 || d >= 18) S.tameGo = 0; // Spanne gegen Pendeln an der Grenze
    if (S.tameGo) { walkTo(m, p.x, p.y, spdOf(m) * (d > 6 ? 1.25 : 0.85), dt); return true; }
    m.home = [p.x, p.y];
  }
  return false;
}
function eat(m, S) {
  if (!G.creative && !take(TR[m.kind].food, 1)) return;
  S.feedT = -MTC.feed.pause; S.trust++; sfx('eat'); if (m.D.snd) voice(m.D.snd, 0.6);
  G.fx.push(new PixHeart(m.x, m.y - 1.2));
  if (!S.tame && S.trust >= MTC.feed.tame) { S.tame = 1; m.flee = 0; G.fx.push(new PixHeart(m.x - 0.35, m.y - 1.5), new PixHeart(m.x + 0.35, m.y - 1.6)); UI.toast?.(m.D.n + ' vertraut dir jetzt und folgt dir.'); }
}

// ---------------------------------------------------------------- s5 Tier gegen Tier
function fearTick(m, S, T, dt) {
  const f = S.fear; if (!f) return false;
  if (!alive(f) || dM(m, f) > 7 || S.tame) { S.fear = null; return false; }
  if (T.fleeFrom) return T.fleeFrom(m, S, dt, f);
  walkFrom(m, f.x, f.y, spdOf(m) * 1.35, dt); return true;
}
function huntTick(m, S, T, dt) {
  if (!T.prey || m.anger || S.tame || S.lure) { if (S.hunt) endHunt(m, S); return false; }
  if (S.eat > 0) { S.eat -= dt; if (((S.eat * 3) | 0) !== (((S.eat + dt) * 3) | 0)) G.fx.push(new Bits(m.x + m.dir * 0.3, m.y - 0.2, ['#c8b090', '#8a6a4a'], 2, { v: 0.5 })); return true; }
  if (!S.hunt) {
    if ((S.huntCd -= dt) > 0) return false; S.huntCd = 5;
    const q = nearest(m, MTC.hunt.look, o => T.prey.includes(o.kind) && !(o.T?.hide > 0) && !o.T?.tame);
    if (!q || Math.random() < 0.4) return false;
    S.hunt = q; S.huntT = 0; S0(q).fear = m;
  }
  const q = S.hunt;
  if (!alive(q) || q.T?.hide > 0 || (S.huntT += dt) > MTC.hunt.give) { endHunt(m, S); return false; }
  const d = dM(m, q); face(m, q.x);
  if (d > 2.3) { S.stalk = d > 5 ? 1 : 0; walkTo(m, q.x, q.y, spdOf(m) * (d > 5 ? 0.6 : 1.05), dt); return true; } // pirscht sich an, dann Sprung
  S.stalk = 0;
  tele(m, S, 'pounce', 0.35, () => {
    if (!alive(q) || !leap(m, S, q.x, q.y, 0.32, T.pounceH || 10, () => { if (alive(q) && dM(m, q) < 0.95 && Math.random() < MTC.hunt.catch) catchPrey(m, S, q); else endHunt(m, S); })) endHunt(m, S);
  });
  S.tel.col = '#ffb040'; return true;
}
function endHunt(m, S) { if (S.hunt?.T?.fear === m) S.hunt.T.fear = null; S.hunt = null; S.huntCd = rnd(...MTC.hunt.every); }
function catchPrey(m, S, q) {
  q.dead = true; const i = G.mobs.indexOf(q); if (i >= 0) G.mobs.splice(i, 1);
  G.fx.push(new Bits(q.x, q.y - 0.3, q.kind === 'chicken' ? ['#fff', '#eee', '#f0d080'] : ['#c8b090', '#fff'], 10));
  if (m.D.snd) voice(m.D.snd, 0.7); S.hunt = null; S.eat = 5; S.huntCd = rnd(...MTC.hunt.every) * 1.5;
}

// ---------------------------------------------------------------- s8 Mut und Rückzug
function courTick(m, S, T, dt) {
  if (!T.cour || !m.anger) return false;
  if (!S.courDone && m.hp < m.max * MTC.cour.at) { // wenig Leben: zieht sich zurück oder wird verzweifelt (schneller)
    S.courDone = 1; if (Math.random() < 0.5) { S.retreat = MTC.cour.flee; G.fx.push(new Txt(m.x, m.y - 1.4, '!', '#ffd34a')); } else S.spd = MTC.cour.desp;
  }
  if (S.retreat > 0) { S.retreat -= dt; walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.15, dt); if (S.retreat <= 0) S.spd = MTC.cour.desp; return true; }
  return false;
}

// ---------------------------------------------------------------- s2 Herden und Rudel
function herdTick(m, S, T, dt) {
  if (!T.group || m.anger || m.flee > 0 || S.tame || S.lure) return false;
  if ((S.herdT = (S.herdT || 0) - dt) <= 0) {
    S.herdT = 2.5 + Math.random();
    if (!alive(S.lead) || dM(S.lead, m) > MTC.herd.look * 1.6) { S.lead = findLead(m, T); if (S.lead && T.chainSmall && !S.small && !S.sized) { S.small = 1; S.smallK = T.chainSmall; } S.sized = 1; }
  }
  const L = S.lead; if (!alive(L)) return false;
  const d = dM(m, L);
  if (T.chain) { // in einer Reihe hinter dem Vordermann (Karawane, Entenküken)
    const tx = L.x - L.dir * MTC.herd.chain, ty = L.y;
    if (dist(m.x, m.y, tx, ty) > 0.35) walkTo(m, tx, ty, spdOf(m) * (d > 3 ? 0.9 : 0.55), dt); else face(m, L.x);
    return true;
  }
  // Spanne statt fester Grenze: erst ab gap nachlaufen, dann bis 0,6 × gap heran (sonst pendelt das Tier an der Grenze hin und her)
  if (d > MTC.herd.gap) S.herdGo = 1; else if (d < MTC.herd.gap * 0.6) S.herdGo = 0;
  if (S.herdGo) { if (!walkTo(m, L.x, L.y, spdOf(m) * (d > 5 ? 0.95 : 0.5), dt)) S.herdGo = 0; return true; }
  m.home = [L.x, L.y]; return false;
}
function findLead(m, T) {
  let b = null;
  for (const o of G.mobs) { if (o === m || o.kind !== m.kind || o.dead || o.id > m.id || dM(o, m) > MTC.herd.look) continue; if (!b || (T.chain ? o.id > b.id : o.id < b.id)) b = o; }
  return b;
}
// Gruppen entstehen beim Erscheinen: Herde, Rudel, Schwarm
const baseSpawn = G.spawnMob; let inSpawn = 0;
G.spawnMob = (kind, x, y, lv) => {
  const n0 = G.mobs.length; baseSpawn(kind, x, y, lv);
  if (inSpawn || MTC._quiet || !MTC.on || G.mobs.length === n0) return;
  const gr = TR[kind]?.group; if (!gr) return;
  const want = gr[0] + ((Math.random() * (gr[1] - gr[0] + 1)) | 0); let have = 0;
  for (const o of G.mobs) if (o.kind === kind && Math.abs(o.x - x) < 5 && Math.abs(o.y - y) < 5) have++;
  inSpawn = 1; for (let i = have; i < want; i++) { const a = Math.random() * 6.28, r = 0.8 + Math.random() * 1.6; baseSpawn(kind, x + Math.cos(a) * r, y + Math.sin(a) * r, lv); } inSpawn = 0;
};

// ---------------------------------------------------------------- Treffer, Tod, Tempo der Figur, Schläge
function alarm(m, S, T) { // eine Herde flieht gemeinsam, ein Rudel/Schwarm wird gemeinsam wütend, Krähen warnen
  const beh = m.D.beh;
  if (T.group && beh === 'passive') for (const o of near(m, 8, o => o.kind === m.kind)) if (!o.T?.tame) o.flee = Math.max(o.flee || 0, 3);
  if (T.pack || T.swarm) for (const o of near(m, 10, o => o.kind === m.kind)) if (!o.T?.tame) o.anger = true;
  if (beh === 'passive' && m.kind !== 'crow') for (const c of near(m, 12, o => o.kind === 'crow' && !o.T?.sleep)) {
    const CS = S0(c); if ((CS.cawAt || 0) > G.playTime) continue; CS.cawAt = G.playTime + 6;
    voice('squawk', 1); c.flee = 3; G.fx.push(new Txt(c.x, c.y - 1.5, 'Krah!', '#cfd8ff'));
    for (const o of near(c, 10, o => o.D.beh === 'passive' && !o.T?.tame && o.kind !== 'crow')) o.flee = Math.max(o.flee || 0, 2.5);
  }
}
G.dmgMod = (m, dmg, o) => {
  const T = mine(m); if (!T) return dmg;
  const S = S0(m); if (S.gone || S.hide > 0) return 0;
  if (S.sleep) wake(m, S, true);
  if (!o.dot) { S.trust = 0; if (S.tame) { S.tame = 0; G.fx.push(new Txt(m.x, m.y - 1.5, '…', '#cfd8ff')); } alarm(m, S, T); }
  S.block = null; S.note = null;
  const k = T.dmg ? T.dmg(m, S, o, dmg) ?? 1 : 1;
  if (k <= 0) { if (!o.dot && S.block !== '') { G.fx.push(new Txt(m.x, m.y - 1.3, S.block || 'Geblockt', '#cfd8ff')); sfx('lever'); } return 0; }
  if (S.note && !o.dot && (S.noteAt || 0) < G.playTime) { S.noteAt = G.playTime + 0.6; G.fx.push(new Txt(m.x, m.y - 1.9, S.note, k > 1 ? '#ffe680' : '#cfd8ff')); }
  return dmg * k;
};
(G.killHooks ||= []).push(m => { const T = mine(m); if (T?.kill) T.kill(m, S0(m)); });
G.spdMul = () => (MTC.on ? spdMul() : 1);
(G.swingHooks ||= []).push((px, py, ang, reach, arc) => {
  if (!MTC.on) return;
  for (const d of [...DEC]) { // Netze zerschneiden, Heilkreise zerschlagen
    if (d.kind !== 'web' && d.kind !== 'circle') continue;
    const dx = d.px - px, dy = d.py - py, r = Math.hypot(dx, dy); if (r > reach + 0.6) continue;
    let da = Math.abs(Math.atan2(dy, dx) - ang); if (da > Math.PI) da = 2 * Math.PI - da; if (da > arc && r > 0.8) continue;
    if (d.kind === 'web') { delDec(d); G.fx.push(new Bits(d.px, d.py - 0.2, ['#e9f1f8', '#fff'], 8, { v: 1 })); }
    else { d.hp--; G.fx.push(new Bits(d.px, d.py, ['#b66dff', '#7f3ed6'], 6)); sfx('rune'); if (d.hp <= 0) { delDec(d); G.fx.push(new Txt(d.px, d.py - 0.8, 'Kreis zerstört', '#e6c9ff')); } }
  }
  const p = G.player, [fx, fy] = p.facing(), tx = Math.floor(p.x + fx * 0.9), ty = Math.floor(p.y + fy * 0.9);
  if (DECO.beehive && getB(G.L, tx, ty) === DECO.beehive) angerBees(tx + 0.5, ty + 0.5); // Bienenstock geschlagen
  for (const m of G.mobs) if (m.T?.sleep && dP(m) < 3.2 && Math.random() < 0.5) wake(m, m.T, true); // Lärm weckt Schläfer
});

// ---------------------------------------------------------------- Zeichnen
Mob.prototype.draw = function (g, ox, oy) {
  const T = mine(this), S = this.T; if (!T || !S) return baseDraw.call(this, g, ox, oy);
  if (S.gone) return;
  const L = {};
  if (S.sleep) { L.sy = 0.86; L.still = 1; }
  if (S.tel) { L.sx = 1.08; L.sy = 0.9; }
  if (S.stalk) { L.sx = 1.06; L.sy = 0.9; }
  if (S.dy) L.dy = S.dy;
  if (S.small) L.sc = (this.D.sc || 0.6) * (S.smallK || 0.62);
  if (this.D.swim && !this.fly && waterAt(this.x, this.y)) L.water = 9;
  T.look?.(this, S, L);
  const X = this.x * TS - ox, Y = this.y * TS - oy;
  let top = Y - 30;
  if (S.hide > 0 || L.hide) this.moving = false; else top = drawBody(this, g, ox, oy, L);
  if (S.sleep && !T.noZzz && !L.hide) drawZzz(g, X, top + 6, this.t);
  if (S.tel && !T.noWarn && !(S.hide > 0)) drawWarn(g, X, top - 2, S.tel.t, S.tel.col);
  if (S.tame) drawHeartIcon(g, X, top - 4);
  T.over?.(this, S, g, X, Y, top, ox, oy);
};

// ---------------------------------------------------------------- Bodenspuren, Lichter, Takt
const baseVis = G.visibleEnts;
G.visibleEnts = (x0, y0, x1, y1) => {
  const out = baseVis(x0, y0, x1, y1); if (!MTC.on) return out;
  for (const d of DEC) if (d.px * TS > x0 && d.px * TS < x1 && d.py * TS > y0 && d.py * TS < y1 + 64) out.push(d);
  return out;
};
const baseLights = G.lightEnts;
G.lightEnts = () => { // Lichter einzelner Wesen dimmen (gelöschte Laterne, Glühwürmchen blinken, versteckte Wesen)
  const out = baseLights(); if (!MTC.on) return out; let mod = null;
  for (const m of G.mobs) if (m.D.light && m.T && (m.T.light ?? 1) !== 1) (mod ||= new Map()).set(m.x * TS + ',' + (m.y * TS - 12), m.T.hide > 0 ? 0 : m.T.light);
  if (!mod) return out;
  for (let i = out.length - 1; i >= 0; i--) { const e = out[i], k = mod.get(e[0] + ',' + e[1]); if (k == null) continue; if (k <= 0.02) out.splice(i, 1); else out[i] = [e[0], e[1], e[2] * k, e[3]]; }
  return out;
};
let lastL = null;
function tick(dt) {
  if (!G.player || !MTC.on) return;
  if (G.L !== lastL) { lastL = G.L; DEC.length = 0; peReset(); } // Spuren gehören zu einer Ebene
  const p = G.player; PE.zone = 1; PE.ice = 0; let burn = 0;
  for (let i = DEC.length - 1; i >= 0; i--) {
    const d = DEC[i]; d.t += dt; if (d.t >= d.dur) { DEC.splice(i, 1); d.end?.(d); continue; }
    if (Math.abs(d.px - p.x) < 1.6 && Math.abs(d.py - p.y) < 1.6) {
      const r = Math.hypot(d.px - p.x, d.py - p.y);
      if (d.kind === 'web' && r < 0.6) PE.zone = Math.min(PE.zone, MTC.webs.slow);
      else if (d.kind === 'spore' && r < d.r) PE.zone = Math.min(PE.zone, 0.55);
      else if (d.kind === 'ice' && r < 0.75) PE.ice = 1;
      else if ((d.kind === 'ember' || d.kind === 'fire') && r < 0.5 && !p.jump) burn = 1;
    }
    if (d.kind === 'web') for (const m of G.mobs) if (m.kind !== 'spider' && Math.abs(m.x - d.px) < 0.6 && Math.abs(m.y - d.py) < 0.6) m.slow = Math.max(m.slow, 0.25);
  }
  if (G.dead || p.dead) return;
  if ((PE.burnT -= dt) <= 0 && burn) { PE.burnT = 0.9; G.hurtPlayer(2, null, 0); }
  if (PE.slow > 0) { PE.slow -= dt; if (PE.slow <= 0) PE.slowK = 1; }
  const I = G.input, il = Math.hypot(I.mx, I.my);
  if (PE.root > 0) { PE.root -= dt * (il > 0.2 ? 2.2 : 1); if (Math.random() < dt * 6) G.fx.push(new Bits(p.x, p.y - 0.1, ['#4a5a3a', '#6b7a4a'], 2, { v: 0.6 })); } // bewegen befreit schneller
  if (PE.push) { const Q = PE.push; moveBody(G, p, Q.vx, Q.vy, dt); Q.vx *= 0.86; Q.vy *= 0.86; if ((Q.t -= dt) <= 0) PE.push = null; }
  if (PE.pull) { const Q = PE.pull, d = dist(p.x, p.y, Q.x, Q.y); if (d > 0.8) moveBody(G, p, (Q.x - p.x) / d * Q.spd, (Q.y - p.y) / d * Q.spd, dt); if ((Q.t -= dt) <= 0 || d <= 0.8) PE.pull = null; }
  { // Eis: Schwung bleibt, die Figur rutscht nach
    const vx = il > 0.12 ? I.mx / Math.max(1, il) * 4.6 : 0, vy = il > 0.12 ? I.my / Math.max(1, il) * 4.6 : 0, s = PE.slide;
    if (PE.ice) { const k = 1 - Math.exp(-dt * 1.2); s[0] += (vx - s[0]) * k; s[1] += (vy - s[1]) * k; } else { const k = Math.exp(-dt * 8); s[0] *= k; s[1] *= k; }
    if (Math.abs(s[0]) + Math.abs(s[1]) > 0.05) moveBody(G, p, s[0] * 0.7, s[1] * 0.7, dt);
  }
  for (const f of TICKS) f(dt);
}
addPhase({ id: 'mobtraits', k: 0, tick });

// ---------------------------------------------------------------- Test in der Konsole
window.mobt = (cmd = 'hilfe', a, b) => {
  const p = G.player;
  if (cmd === 'hilfe') return "mobt('spawn', art, anzahl) · mobt('zeit', stunde) · mobt('aus') / mobt('an') · mobt('stand') · mobt('futter', art) · mobt('spuren')";
  if (cmd === 'aus' || cmd === 'an') { MTC.on = cmd === 'an'; if (!MTC.on) { DEC.length = 0; peReset(); } return 'Mechaniken ' + (MTC.on ? 'an' : 'aus'); }
  if (cmd === 'spawn') { const n = b || 1; for (let i = 0; i < n; i++) { const an = Math.random() * 6.28; G.spawnMob(a, p.x + Math.cos(an) * 2.5, p.y + Math.sin(an) * 2.5, 3); } return G.mobs.filter(m => m.kind === a).length + '× ' + a; }
  if (cmd === 'zeit') { G.time = Math.floor(G.time) + a / 24; return 'Uhr ' + hour().toFixed(1); }
  if (cmd === 'futter') { const f = TR[a]?.food; if (!f) return 'kein Futter'; G.give(f, 10); return f + ' ×10'; }
  if (cmd === 'spuren') return DEC.reduce((o, d) => (o[d.kind] = (o[d.kind] || 0) + 1, o), {});
  if (cmd === 'stand') return G.mobs.filter(m => m.T).map(m => { const S = m.T; return m.kind + (S.sleep ? ' schläft' : '') + (S.tame ? ' zutraulich' : '') + (S.hunt ? ' jagt ' + S.hunt.kind : '') + (S.tel ? ' warnt:' + S.tel.kind : '') + (S.hide > 0 ? ' versteckt' : '') + (S.lead ? ' folgt' : '') + ' ' + dP(m).toFixed(1); });
  return '?';
};
