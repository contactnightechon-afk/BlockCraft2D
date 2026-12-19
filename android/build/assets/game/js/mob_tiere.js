// Eigene Mechaniken der Tiere (Konzept tools/wesen_mechaniken_konzept.html, Teil B, alle abgenommen).
// Felder je Tier: act (Ruhezeit 'day'/'night'), group [min, max] (Herde), chain (geht in einer Reihe), food (Lieblingsfutter),
// prey (jagt diese Tiere), pack (Rudel), init/always/pre/post (Verhalten), dmg (Treffer-Faktor), kill, look (Haltung), over (Zeichen).
// Gemeinsame Bausteine (Schlaf, Herde, Füttern, Jagd, Flucht vor Jägern) stecken in mobtraits.js.
import { G, hour, isNight } from './game.js';
import { Mob, Bits, Txt, Drop } from './entities.js';
import { getB, setB, getH, walkable } from './world.js';
import { DECO, OBJ, lightOf } from './data.js';
import { voice } from './audio.js';
import { dist } from './util.js';
import {
  MTC, S0, rnd, pick, dP, alive, near, nearest, findTile, walkTo, walkFrom, face, spdOf, tele, leap, waterAt, isTreeAt, freeAt, grassAt,
  addDec, decNear, decCount, slowP, pushFrom, holdsTorch, packTick, PixHeart, Glob, box,
} from './mobkit.js';

// ---------------------------------------------------------------- kleine Bausteine
function busy(S, kind, t, then) { S.busy = kind; S.busyT = t; S.busyThen = then || null; }
function busyTick(S, dt) { if (!S.busy) return false; if ((S.busyT -= dt) > 0) return true; const f = S.busyThen; S.busy = null; S.busyThen = null; f?.(); return !!S.busy; }
function goal(S, x, y, t, then) { S.goal = [x, y]; S.goalT = t; S.goalThen = then || null; }
function goTick(m, S, dt, k = 0.5) {
  const g = S.goal; if (!g) return false;
  if (dist(m.x, m.y, g[0], g[1]) < 0.4 || (S.goalT -= dt) < 0) { S.goal = null; const f = S.goalThen; S.goalThen = null; f?.(); return true; }
  if (!walkTo(m, g[0], g[1], spdOf(m) * k, dt)) S.goalT -= dt * 2; return true;
}
const calmDown = (m, S) => { if (m.flee > 0 || S.fear) { S.busy = null; S.goal = null; return false; } return true; };
const nextToWater = (x, y) => waterAt(x + 1, y) || waterAt(x - 1, y) || waterAt(x, y + 1) || waterAt(x, y - 1);

// Blumen breiten sich aus, wo Falter und Bienen waren (echte Blumen-Deko neben einer besuchten Blume)
const FLOWERS = new Set(['poppy', 'dandelion', 'cornflower', 'tulipP', 'tulipO', 'daisy', 'lavender', 'sunflower', 'hydrangea', 'roseBush', 'clover'].map(k => DECO[k]).filter(Boolean));
let spreadT = -1e9, spreadN = 0;
function spreadFlower(fx, fy) {
  if (G.L !== 0 || G.playTime - spreadT < MTC.spread.gap || spreadN >= MTC.spread.max) return false;
  const id = getB(0, fx, fy); if (!FLOWERS.has(id)) return false;
  const t = findTile(fx + 0.5, fy + 0.5, 2, (x, y) => (x !== fx || y !== fy) && freeAt(x, y) && grassAt(x, y)); if (!t) return false;
  setB(0, t[0], t[1], id, 0); spreadT = G.playTime; spreadN++;
  G.fx.push(new Bits(t[0] + 0.5, t[1] + 0.4, ['#fff6a0', '#ffd0f0', '#b8ff9a'], 7, { v: 0.8 })); return true;
}
function flowerNear(m, r) { return findTile(m.x + rnd(-r / 2, r / 2), m.y + rnd(-r / 2, r / 2), Math.ceil(r / 2), (x, y) => FLOWERS.has(getB(G.L, x, y))); }
// Lichtquelle in der Nähe (Fackel in der Hand, Laternen, leuchtende Deko)
function lightNear(m, S) {
  if (holdsTorch() && dP(m) < 10) return [G.player.x, G.player.y - 0.9];
  if ((S.lampT = (S.lampT || 0) - 1) <= 0) { S.lampT = 300; S.lamp = findTile(m.x, m.y, 7, (x, y) => { const b = getB(G.L, x, y); return b && (lightOf(b) > 0 || b === OBJ.LAMP); }); }
  return S.lamp ? [S.lamp[0] + 0.5, S.lamp[1] - 0.4] : null;
}
// Hase: Haken schlagen, dann in den Bau
function zig(m, S, dt, f) {
  S.zigT = (S.zigT || 0) + dt; const s = ((S.zigT / 0.3) | 0) % 2 ? 1 : -1, a = Math.atan2(m.y - f.y, m.x - f.x) + s * 0.8, v = spdOf(m) * 1.45;
  if (!m.walk(G, Math.cos(a) * v, Math.sin(a) * v, dt)) walkFrom(m, f.x, f.y, v, dt);
  m.flee = Math.max(0, m.flee - dt);
  if (S.zigT > 1.4 && G.L === 0 && freeAt(Math.floor(m.x), Math.floor(m.y))) {
    addDec('hole', m.x, m.y + 0.05, { dur: 40 }); G.fx.push(new Bits(m.x, m.y, ['#6b4a2a', '#8a6236'], 6, { v: 0.8 }));
    S.hide = rnd(10, 18); S.zigT = 0; m.flee = 0; S.fear = null; S.light = 0;
  }
  return true;
}
// Henne: ein Küken schlüpft (klein, folgt einer Henne, wächst heran)
function hatch(d) {
  if (G.L !== 0) return; const c = new Mob('chicken', d.px, d.py, 1), S = S0(c);
  S.small = 1; S.smallK = 0.55; S.grow = MTC.eggs.grow; c.max = c.hp = 4; G.mobs.push(c);
  G.fx.push(new Bits(d.px, d.py - 0.2, ['#f4ead2', '#fff', '#ffe27a'], 8, { v: 0.8 })); voice('chirp', 0.8);
}
// Eichhörnchen: aus einer vergrabenen Nuss wird manchmal ein Jungbaum
function sprout(d) {
  if (G.L !== 0 || Math.random() > MTC.nuts.tree || !freeAt(d.tx, d.ty) || !DECO.youngTree) return;
  setB(0, d.tx, d.ty, DECO.youngTree, 0); G.fx.push(new Bits(d.tx + 0.5, d.ty + 0.4, ['#5fd06a', '#3f9a4a'], 8, { v: 0.8 }));
}
function dropLoot(m, S) { for (const [k, n, du] of S.loot || []) G.drops.push(new Drop(k, n, m.x, m.y, { du })); S.loot = []; S.carry = 0; }
export function angerBees(x, y) {
  let n = 0; for (const m of G.mobs) if (m.kind === 'bee' && dist(m.x, m.y, x, y) < 12) { m.anger = true; n++; }
  if (n) { voice('buzz', 1); G.fx.push(new Txt(x, y - 1.2, 'Bzzz!', '#ffd34a')); }
}

// ---------------------------------------------------------------- die Tiere
export const ANI = {
  sheep: { act: 'day', group: [3, 4], food: 'wheat',
    pre(m, S, dt) {
      if (!calmDown(m, S)) return false; if (busyTick(S, dt)) return true;
      if (!S.lure && Math.random() < dt * 0.07) {
        busy(S, 'graze', rnd(2, 4), () => { const x = Math.floor(m.x), y = Math.floor(m.y); if (G.L === 0 && grassAt(x, y) && !decNear('graze', m.x, m.y, 0.6)) addDec('graze', m.x, m.y + 0.05, { dur: 180 }); });
        return true;
      }
      return false;
    },
    look(m, S, L) { if (S.busy === 'graze') { L.sy = 0.93; L.dy = 1; L.still = 1; } },
  },
  pig: { act: 'day', food: 'carrot',
    pre(m, S, dt) {
      if (!calmDown(m, S)) return false; if (busyTick(S, dt) || goTick(m, S, dt)) return true;
      if (Math.random() < dt * 0.06) {
        busy(S, 'root', rnd(2, 3.5), () => {
          G.fx.push(new Bits(m.x + m.dir * 0.35, m.y, ['#6b4a2a', '#8a6236'], 5, { v: 0.7 }));
          if ((S.findT || 0) <= G.playTime && Math.random() < 0.22) { S.findT = G.playTime + 180; G.drops.push(new Drop(pick(['carrot', 'carrot', 'potato']), 1, m.x + m.dir * 0.4, m.y + 0.1)); voice('oink', 0.7); }
        });
        return true;
      }
      if (G.L === 0 && Math.random() < dt * 0.02) { const t = findTile(m.x, m.y, 4, (x, y) => freeAt(x, y) && nextToWater(x, y)); if (t) goal(S, t[0] + 0.5, t[1] + 0.5, 8, () => { busy(S, 'wallow', rnd(5, 9)); addDec('mud', m.x, m.y + 0.1, { dur: 60 }); }); }
      return false;
    },
    look(m, S, L) { if (S.busy === 'root') { L.sy = 0.94; L.dy = 1; L.sx = 1 + Math.sin(m.t * 20) * 0.03; L.still = 1; } else if (S.busy === 'wallow') { L.sy = 0.84; L.dy = 2; L.still = 1; } },
  },
  cow: { act: 'day', group: [2, 3], food: 'wheat',
    pre(m, S, dt) {
      const h = hour();
      if (S.lie) { if (m.flee > 0 || h < 11 || h > 15.5 || dP(m) < 1.2) { S.lie = 0; return false; } return true; }
      if (G.L !== 0 || !calmDown(m, S) || S.lure || h < 11 || h > 15) { S.goal = null; return false; }
      if (goTick(m, S, dt)) return true;
      if ((S.look = (S.look || 0) - dt) > 0) return false; S.look = 6;
      const t = findTile(m.x, m.y, 7, (x, y) => freeAt(x, y) && (isTreeAt(x, y - 1) || isTreeAt(x + 1, y) || isTreeAt(x - 1, y)));
      if (t) goal(S, t[0] + 0.5, t[1] + 0.6, 12, () => { S.lie = 1; });
      return false;
    },
    look(m, S, L) { if (S.lie) { L.sy = 0.82; L.dy = 2; L.still = 1; } },
  },
  chicken: { act: 'day', food: 'wheat',
    init(m, S) { S.eggT = rnd(...MTC.eggs.every); },
    pre(m, S, dt) {
      if (S.small && (S.grow -= dt) <= 0) S.small = 0;
      if (m.flee > 0) { // flattert davon, notfalls über ein Hindernis
        S.busy = null; m.flee -= dt; const p = G.player, a = Math.atan2(m.y - p.y, m.x - p.x);
        if (!m.walk(G, Math.cos(a) * spdOf(m) * 1.4, Math.sin(a) * spdOf(m) * 1.4, dt) && leap(m, S, m.x + Math.cos(a) * 1.8, m.y + Math.sin(a) * 1.8, 0.4, 12)) G.fx.push(new Bits(m.x, m.y - 0.4, ['#fff', '#eee'], 4, { v: 0.6 }));
        return true;
      }
      if (S.perch && !restNow2()) S.perch = null;
      if (restNow2() && !S.perch && G.L === 0 && (S.fenceT = (S.fenceT || 0) - dt) <= 0) { // abends auf einen Zaun
        S.fenceT = 8; const t = findTile(m.x, m.y, 5, (x, y) => getB(G.L, x, y) === OBJ.FENCE);
        if (t) { S.perch = [t[0] + 0.5, t[1] + 0.6]; S.leap = { x0: m.x, y0: m.y, x1: S.perch[0], y1: S.perch[1], t: 0, dur: 0.45 + dist(m.x, m.y, S.perch[0], S.perch[1]) * 0.12, h: 14 }; return true; }
      }
      if (S.small) { const mo = nearest(m, 7, o => o.kind === 'chicken' && !o.T?.small); if (mo) { const dm = dist(m.x, m.y, mo.x, mo.y); if (dm > 1.3) S.toHen = 1; else if (dm < 0.8) S.toHen = 0; if (S.toHen) { walkTo(m, mo.x, mo.y, spdOf(m) * 0.7, dt); return true; } } }
      if (busyTick(S, dt)) return true;
      if (Math.random() < dt * 0.1) { busy(S, 'peck', rnd(0.8, 1.6)); return true; }
      if (!S.small && G.L === 0 && (S.eggT -= dt) <= 0) {
        S.eggT = rnd(...MTC.eggs.every);
        if (near(m, 8, o => o.kind === 'chicken').length < MTC.eggs.max && decCount('egg') < 6) { addDec('egg', m.x, m.y + 0.1, { dur: MTC.eggs.hatch, end: hatch }); voice('cluck', 1); }
      }
      return false;
    },
    look(m, S, L) { if (S.busy === 'peck') { L.dy = ((m.t * 8) | 0) % 2 ? 2 : 0; L.sy = 0.95; L.still = 1; } if (S.perch && S.sleep) L.dy = (L.dy || 0) - 9; if (m.flee > 0) L.quick = 1; },
  },
  fox: { act: 'night', food: 'berries', prey: ['bunny', 'chicken'], pounceH: 16,
    gift(m, S, dt) { // zutraulich: bringt ab und zu einen Fund
      if ((S.giftT = (S.giftT ?? rnd(120, 200)) - dt) > 0) return; S.giftT = rnd(150, 240);
      G.drops.push(new Drop(pick(['stick', 'berries', 'coal', 'stick', 'starshard']), 1, m.x, m.y + 0.2)); G.fx.push(new PixHeart(m.x, m.y - 1)); voice('yip', 0.8);
    },
    look(m, S, L) { if (S.tel?.kind === 'pounce') { L.sy = 0.85; L.sx = 1.1; } },
  },
  bunny: { act: 'day', food: 'carrot',
    pre(m, S, dt) {
      if (m.flee > 0) { S.busy = S.goal = null; return zig(m, S, dt, G.player); }
      if (busyTick(S, dt) || goTick(m, S, dt, 0.6)) return true;
      if ((S.look = (S.look || 0) - dt) <= 0 && DECO.carrotF) { // knabbert an Möhrenbeeten
        S.look = rnd(6, 10); const t = Math.random() < 0.5 && findTile(m.x, m.y, 6, (x, y) => getB(G.L, x, y) === DECO.carrotF);
        if (t) goal(S, t[0] + 0.5, t[1] + 1.05, 8, () => busy(S, 'nibble', 4));
      }
      return false;
    },
    fleeFrom(m, S, dt, f) { S.busy = S.goal = null; return zig(m, S, dt, f); },
    unhide(m, S) { G.fx.push(new Bits(m.x, m.y, ['#6b4a2a', '#8a6236'], 6, { v: 0.8 })); S.light = 1; },
    look(m, S, L) { if (S.busy === 'nibble') { L.sx = 1 + Math.sin(m.t * 24) * 0.04; L.still = 1; } if (m.flee > 0) L.quick = 1; },
  },
  deer: { act: 'day', group: [2, 3], food: 'apple',
    pre(m, S, dt) {
      const p = G.player;
      if (S.alert > 0) { S.alert -= dt; face(m, p.x); if (S.alert <= 0) for (const o of [m, ...near(m, 8, o => o.kind === 'deer')]) if (!o.T?.tame) o.flee = Math.max(o.flee || 0, 3.5); return true; }
      if (m.flee > 0) { // flieht in Sprüngen
        m.flee -= dt; const a = Math.atan2(m.y - p.y, m.x - p.x), v = spdOf(m) * 1.35;
        if (!m.walk(G, Math.cos(a) * v, Math.sin(a) * v, dt) && !leap(m, S, m.x + Math.cos(a) * 2.2, m.y + Math.sin(a) * 2.2, 0.45, 14)) walkFrom(m, p.x, p.y, v, dt);
        return true;
      }
      if (S.lure || S.tame) return false;
      const d = dP(m);
      if (d < 8 && (p.moving || d < 4.5)) { if (!alive(S.lead)) { S.alert = 0.9; voice('bleat', 1.2); return true; } if (d < 5) { m.flee = 3; return true; } }
      return false;
    },
    look(m, S, L) { if (S.alert > 0) { L.sy = 1.06; L.still = 1; } if (m.flee > 0) L.quick = 1; },
  },
  turtle: { act: 'day', food: 'berries',
    pre(m, S, dt) {
      if (S.shell > 0) { S.shell -= dt; if (dP(m) < 2.2 && !S.tame) S.shell = Math.max(S.shell, 1.2); return true; }
      if ((!S.tame && dP(m) < 1.8) || m.flee > 0) { S.shell = 3.5; m.flee = 0; return true; }
      if (busyTick(S, dt)) return true;
      if (Math.random() < dt * 0.04) { busy(S, 'bask', rnd(6, 12)); return true; }
      return false;
    },
    dmg(m, S) { if (S.shell > 0) { S.note = 'Panzer'; return 0.15; } S.shell = 4; return 0.6; },
    look(m, S, L) { if (S.shell > 0) { L.sy = 0.72; L.sx = 1.06; L.dy = 2; L.still = 1; } else if (S.busy === 'bask') L.still = 1; },
  },
  wolf: { act: 'day', group: [3, 4], food: 'mutton', prey: ['sheep'], pack: 1, cour: 1,
    pre(m, S, dt) { return packTick(m, S, dt); },
    look(m, S, L) { if (S.tel?.kind === 'leap' || S.tel?.kind === 'pounce') { L.sy = 0.86; L.sx = 1.08; } },
  },
  bear: { act: 'day', food: 'ow_bl_honey', noCalm: 1,
    pre(m, S, dt) {
      if (m.anger) { if (dP(m) > 9) { S.calm = (S.calm || 0) + dt; if (S.calm > 5) { m.anger = false; S.calm = 0; } } else S.calm = 0; return false; }
      if (S.tame || S.lure) return false;
      // Revier: richtet sich brummend auf, greift erst danach an
      if (dP(m) < 4 && (S.warnCd = (S.warnCd || 0) - dt) <= 0) {
        S.warnCd = 7; S.busy = S.goal = null; voice('roar', 0.9);
        tele(m, S, 'rear', 1.3, () => { if (dP(m) < 3.3) { m.anger = true; G.fx.push(new Txt(m.x, m.y - 1.7, '!', '#ff5a5a', true)); } }); S.tel.track = 1; return true;
      }
      if (busyTick(S, dt) || goTick(m, S, dt)) return true;
      if ((S.look = (S.look ?? rnd(5, 15)) - dt) <= 0 && G.L === 0) {
        S.look = rnd(20, 35);
        const h = DECO.beehive && findTile(m.x, m.y, 10, (x, y) => getB(G.L, x, y) === DECO.beehive);
        if (h) goal(S, h[0] + 0.5, h[1] + 1.2, 12, () => { busy(S, 'hive', 6); for (const b of near(m, 9, o => o.kind === 'bee')) { const T = S0(b); T.swirl = m; T.swirlT = 6; } });
        else { const w = findTile(m.x, m.y, 5, (x, y) => freeAt(x, y) && nextToWater(x, y)); if (w) goal(S, w[0] + 0.5, w[1] + 0.5, 10, () => busy(S, 'fish', 6)); }
      }
      return false;
    },
    look(m, S, L) { if (S.tel?.kind === 'rear') { L.sy = 1.16; L.sx = 0.94; L.dy = -2; } else if (S.busy === 'fish') { L.sy = 0.95; L.still = 1; } else if (S.busy === 'hive') L.still = 1; },
    over(m, S, g, X, Y, top) {
      const f = ((m.t * 6) | 0) % 2;
      if (S.busy === 'hive' && f) { box(g, X + m.dir * 9, top + 16, 2, 2, '#ffd34a'); box(g, X + m.dir * 6, top + 20, 2, 2, '#ffb020'); }
      if (S.busy === 'fish' && ((m.t * 3) | 0) % 4 === 0) { box(g, X + m.dir * 14, Y - 4, 2, 2, '#dff4ff'); box(g, X + m.dir * 17, Y - 6, 2, 2, '#ffffff'); }
    },
  },
  owl: { act: 'night', wakeR: 1.2,
    pre(m, S, dt) {
      if (G.L !== 0 || !isNight()) return false;
      if ((S.diveT = (S.diveT ?? rnd(8, 20)) - dt) > 0) return false;
      S.diveT = rnd(14, 30);
      const t = findTile(m.x + rnd(-4, 4), m.y + rnd(-4, 4), 2, (x, y) => grassAt(x, y) && freeAt(x, y)); if (!t) return false;
      tele(m, S, 'dive', 0.4, () => leap(m, S, t[0] + 0.5, t[1] + 0.5, 0.5, -10, () => {
        G.fx.push(new Bits(m.x, m.y, ['#5d8a3f', '#86b35a'], 6, { v: 0.8 }));
        const q = nearest(m, 1.3, o => o.kind === 'bunny' && !o.T?.hide && !o.T?.tame);
        if (q && Math.random() < 0.35) { q.dead = true; G.mobs.splice(G.mobs.indexOf(q), 1); G.fx.push(new Bits(q.x, q.y - 0.3, ['#c8b090', '#fff'], 10)); voice('hoot', 1); }
      }));
      S.tel.col = '#cfd8ff'; return true;
    },
    look(m, S, L) { if (S.sleep) { L.flip = G.player.x < m.x; L.sy = 0.95; } if (S.leap) L.ground = 1; },
  },
  penguin: { act: 'day', group: [2, 3],
    pre(m, S, dt) {
      if (m.flee > 0) { m.flee -= dt; S.slide = 1; const p = G.player; walkFrom(m, p.x, p.y, spdOf(m) * 2.3, dt); if (Math.random() < dt * 6) G.fx.push(new Bits(m.x, m.y, ['#fff', '#dff'], 2, { v: 0.6 })); return true; }
      S.slide = 0; return false;
    },
    look(m, S, L) { if (S.slide) { L.rot = m.dir * 1.45; L.dy = -4; L.still = 1; } },
  },
  camel: { act: 'day', group: [2, 3], chain: 1, food: 'cactus_fruit',
    pre(m, S, dt) {
      const h = hour();
      if (G.L === 0 && h > 12 && h < 15 && !(m.flee > 0) && !S.lure && !S.tame) { if (!S.rest && Math.random() < dt * 0.3) S.rest = 1; if (S.rest) return true; } else S.rest = 0;
      return false;
    },
    dmg(m, S) { // spuckt zurück: die Figur ist kurz langsamer
      if ((S.spitAt || 0) <= G.playTime) { S.spitAt = G.playTime + 2; const p = G.player;
        G.fx.push(new Glob(m.x, m.y - 0.6, p.x, p.y - 0.3, '#b8e07a', () => { slowP(2.5, 0.55); G.fx.push(new Txt(p.x, p.y - 1.4, 'Bäh!', '#b8e07a')); })); voice('grunt', 1); }
      return 1;
    },
    look(m, S, L) { if (S.rest) { L.sy = 0.8; L.dy = 2; L.still = 1; } },
  },
  parrot: { act: 'day', group: [2, 3],
    pre(m, S, dt) {
      if ((S.mim = (S.mim ?? rnd(5, 10)) - dt) <= 0) { // ahmt Monster in der Nähe nach (eine Warnung)
        S.mim = rnd(9, 16); const h = nearest(m, 10, o => o.hostile && !o.boss);
        if (h) { voice(h.D.snd || (h.D.ghost ? 'boo' : h.D.el === 0 ? 'hiss' : 'growl'), 0.8); G.fx.push(new Txt(m.x, m.y - 1.3, '!', '#ffd34a')); }
      }
      if (goTick(m, S, dt, 1.1)) return true;
      if ((S.hop = (S.hop ?? rnd(4, 8)) - dt) <= 0) { S.hop = rnd(5, 9); const t = findTile(m.x + rnd(-5, 5), m.y + rnd(-5, 5), 3, isTreeAt); if (t) goal(S, t[0] + 0.5, t[1] + 1.2, 6); }
      return false;
    },
  },
  hedgehog: { act: 'night', food: 'berries', prey: ['snail'], pounceH: 4,
    pre(m, S, dt) {
      if (S.curl > 0) { S.curl -= dt; if (dP(m) < 2 && !S.tame) S.curl = Math.max(S.curl, 1); return true; }
      if ((!S.tame && dP(m) < 1.5) || m.flee > 0) { S.curl = 3; m.flee = 0; return true; }
      return false;
    },
    dmg(m, S, o) { // eingerollt: Treffer prallen mit Rückstoß ab
      if (S.curl > 0) { if (o.src !== 'shot' && !o.dot) { pushFrom(m.x, m.y, 9, 0.22); G.hurtPlayer(1, null); } S.note = 'Stacheln'; return 0.15; }
      S.curl = 3; return 0.7;
    },
    look(m, S, L) { if (S.curl > 0) { L.sx = 0.78; L.sy = 0.7; L.dy = 1; L.still = 1; } },
    over(m, S, g, X, Y) { if (S.curl > 0) for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; box(g, Math.round(X + Math.cos(a) * 9) - 1, Math.round(Y - 7 + Math.sin(a) * 7) - 1, 2, 2, '#5a4636'); } },
  },
  raccoon: { act: 'night', food: 'apple',
    pre(m, S, dt) {
      if (S.loot?.length) { // trägt Beute weg; nach einer Weile versteckt er sie (fällt hin)
        S.carry = (S.carry || 0) + dt; if (S.carry > 20) dropLoot(m, S); else if (dP(m) < 6) { walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.3, dt); return true; }
      }
      if (S.tame) return false;
      if ((S.scan = (S.scan || 0) - dt) <= 0) { S.scan = 1.5; S.tgt = null; let bd = 6; for (const d of G.drops) { if (d.keep || d.t < 1.5) continue; const r = dist(d.x, d.y, m.x, m.y); if (r < bd) { bd = r; S.tgt = d; } } }
      const d = S.tgt;
      if (d && G.drops.includes(d)) {
        if (dist(d.x, d.y, m.x, m.y) < 0.45) { G.drops.splice(G.drops.indexOf(d), 1); (S.loot ||= []).push([d.k, d.n, d.du]); S.carry = 0; S.tgt = null; voice('chitter', 0.9); G.fx.push(new Txt(m.x, m.y - 1.3, 'Hehe', '#ffd34a')); return true; }
        walkTo(m, d.x, d.y, spdOf(m) * 1.2, dt); return true;
      }
      if (busyTick(S, dt)) return true;
      if (G.L === 0 && Math.random() < dt * 0.03 && nextToWater(Math.floor(m.x), Math.floor(m.y))) { busy(S, 'wash', 4); return true; }
      return false;
    },
    dmg(m, S) { if (S.loot?.length) { dropLoot(m, S); S.note = 'lässt fallen'; } return 1; },
    kill(m, S) { dropLoot(m, S); },
    look(m, S, L) { if (S.busy === 'wash') { L.sx = 1 + Math.sin(m.t * 18) * 0.04; L.still = 1; } },
    over(m, S, g, X, Y, top) {
      if (S.loot?.length) { box(g, X - m.dir * 9 - 3, top + 14, 7, 6, '#8a6a3a'); box(g, X - m.dir * 9 - 2, top + 13, 5, 2, '#a88450'); }
      if (S.busy === 'wash' && ((m.t * 4) | 0) % 2) { box(g, X + m.dir * 8, Y - 6, 2, 2, '#dff4ff'); box(g, X + m.dir * 11, Y - 9, 2, 2, '#ffffff'); }
    },
  },
  butterfly: {
    pre(m, S, dt) {
      if (G.L === 0 && isNight()) { // nachts an Lichtern, sonst Ruhe
        const L = lightNear(m, S); S.goal = null;
        if (L) { S.rest = 0; S.oa = (S.oa || 0) + dt * 2.2; walkTo(m, L[0] + Math.cos(S.oa) * 0.9, L[1] + Math.sin(S.oa) * 0.5, spdOf(m) * 0.8, dt); return true; }
        S.rest = 1; return true;
      }
      S.rest = 0;
      if (S.hover > 0) { S.hover -= dt; if (S.hover <= 0 && S.fl) { S.visits = (S.visits || 0) + 1; if (S.visits % 4 === 0) spreadFlower(S.fl[0], S.fl[1]); S.fl = null; } return true; }
      if (goTick(m, S, dt, 0.8)) return true;
      if ((S.scan = (S.scan || 0) - dt) <= 0) { S.scan = rnd(3, 6); const t = flowerNear(m, 8); if (t) { S.fl = t; goal(S, t[0] + 0.5, t[1] + 0.4, 6, () => { S.hover = 2; }); } }
      return false;
    },
    look(m, S, L) { if (S.rest) { L.ground = 1; L.still = 1; } },
  },
  bee: { swarm: 1,
    pre(m, S, dt) {
      if (m.anger) return false; // wütend: sticht (normales Verhalten)
      if (alive(S.swirl) && S.swirlT > 0) { S.swirlT -= dt; S.oa = (S.oa || 0) + dt * 4; walkTo(m, S.swirl.x + Math.cos(S.oa), S.swirl.y - 0.4 + Math.sin(S.oa) * 0.6, spdOf(m) * 1.4, dt); return true; }
      if ((S.homeT = (S.homeT || 0) - dt) <= 0) { S.homeT = 10; const t = DECO.beehive && findTile(m.x, m.y, 12, (x, y) => getB(G.L, x, y) === DECO.beehive); S.hive = t ? [t[0] + 0.5, t[1] + 1.1] : null; }
      if (S.hover > 0) { S.hover -= dt; if (S.hover <= 0) { if (S.fl && Math.random() < 0.3) spreadFlower(S.fl[0], S.fl[1]); const back = !!S.fl && S.hive; S.fl = null; if (back) goal(S, S.hive[0], S.hive[1], 8, () => { S.hover = 1.2; }); } return true; }
      if (goTick(m, S, dt, 0.9)) return true;
      if ((S.scan = (S.scan || 0) - dt) <= 0) { S.scan = rnd(2, 4); const t = flowerNear(m, 8); if (t) { S.fl = t; goal(S, t[0] + 0.5, t[1] + 0.4, 6, () => { S.hover = 2; }); } }
      return false;
    },
  },
  duck: { act: 'day', group: [3, 4], chain: 1, chainSmall: 0.65,
    pre(m, S, dt) {
      if (m.flee > 0) { // fliegt übers Wasser davon
        S.busy = null; m.flee -= dt; if (!S.flyT) { S.flyT = 2.5; m.fly = 1; } S.flyT -= dt;
        walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.6, dt);
        if (S.flyT <= 0 || !(m.flee > 0)) { S.flyT = 0; m.fly = m.D.fly; m.flee = 0; }
        return true;
      }
      if (S.flyT) { S.flyT = 0; m.fly = m.D.fly; }
      if (busyTick(S, dt)) return true;
      if (waterAt(m.x, m.y) && (S.diveT = (S.diveT ?? rnd(8, 16)) - dt) <= 0) { S.diveT = rnd(8, 16); busy(S, 'dive', 1.6); return true; }
      return false;
    },
    look(m, S, L) { if (S.busy === 'dive') L.hide = 1; if (S.flyT > 0) L.quick = 1; },
    over(m, S, g, X, Y) { if (S.busy === 'dive') { box(g, X - 6, Y - 1, 4, 1, '#dff4ff'); box(g, X + 2, Y - 1, 4, 1, '#dff4ff'); } },
  },
  squirrel: { act: 'day', food: 'berries',
    pre(m, S, dt) {
      if (m.flee > 0) return toTree(m, S, dt, G.player);
      S.tree = null; if (busyTick(S, dt)) return true;
      if (G.L === 0 && (S.nutT = (S.nutT ?? rnd(...MTC.nuts.every)) - dt) <= 0) {
        S.nutT = rnd(...MTC.nuts.every); const x = Math.floor(m.x), y = Math.floor(m.y);
        if (grassAt(x, y) && freeAt(x, y)) { busy(S, 'dig', 2, () => addDec('nut', m.x, m.y + 0.05, { dur: MTC.nuts.wait, tx: x, ty: y, end: sprout })); return true; }
      }
      return false;
    },
    fleeFrom(m, S, dt, f) { return toTree(m, S, dt, f); },
    unhide(m, S) { G.fx.push(new Bits(m.x, m.y - 1.5, ['#4e8a3a', '#3d7030'], 5, { v: 0.6 })); S.light = 1; },
    look(m, S, L) { if (S.busy === 'dig') { L.sy = 0.9; L.sx = 1 + Math.sin(m.t * 26) * 0.05; L.still = 1; } if (m.flee > 0) L.quick = 1; },
  },
  goat: { act: 'day', food: 'wheat',
    pre(m, S, dt) {
      const p = G.player, d = dP(m);
      if (S.ram) { const R = S.ram; R.t -= dt; m.walk(G, R.vx * 7, R.vy * 7, dt); if (!R.hit && d < 0.85) { R.hit = 1; pushFrom(m.x, m.y, 11, 0.25); G.hurtPlayer(2, null); } if (R.t <= 0) S.ram = null; return true; }
      if (!S.tame && !S.lure && (d < 2.2 || (m.anger && d < 6)) && S.cd <= 0) { // scharrt, dann rammt sie (Rückstoß)
        S.cd = m.anger ? 2.5 : 4; tele(m, S, 'paw', 0.6, () => { const a = Math.atan2(p.y - m.y, p.x - m.x); S.ram = { vx: Math.cos(a), vy: Math.sin(a), t: 0.35, hit: 0 }; voice('bleat', 0.8); }); S.tel.track = 1; return true;
      }
      if (m.anger) { if (d < 6) { walkTo(m, p.x, p.y, spdOf(m) * 0.7, dt); face(m, p.x); return true; } if (d > 10) m.anger = false; }
      if (G.L === 0 && (S.climbT = (S.climbT ?? rnd(4, 8)) - dt) <= 0) { // klettert auf Kanten
        S.climbT = rnd(5, 9); const X = Math.floor(m.x), Y = Math.floor(m.y), h0 = getH(0, X, Y);
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.random(), tx = X + Math.round(Math.cos(a) * 1.6), ty = Y + Math.round(Math.sin(a) * 1.6);
          if (getH(0, tx, ty) > h0 && walkable(0, tx, ty) && !waterAt(tx, ty) && leap(m, S, tx + 0.5, ty + 0.5, 0.4, 12)) return true; }
      }
      return false;
    },
    look(m, S, L) { if (S.tel?.kind === 'paw') { L.sx = 1.05; L.sy = 0.92; } },
    over(m, S, g, X, Y) { if (S.tel?.kind === 'paw' && ((m.t * 8) | 0) % 2) { box(g, X - m.dir * 6, Y - 2, 2, 2, '#b8a888'); box(g, X - m.dir * 10, Y - 4, 2, 2, '#c8b898'); } },
  },
  horse: { act: 'day', group: [2, 4], food: 'apple',
    pre(m, S, dt) {
      if (!alive(S.lead) && !S.tame && !S.lure && !(m.flee > 0) && (S.galT = (S.galT ?? rnd(40, 90)) - dt) <= 0) { // die Herde galoppiert gemeinsam
        S.galT = rnd(60, 120); const a = Math.atan2(G.player.y - m.y, G.player.x - m.x) + rnd(1.2, 2.2) * (Math.random() < 0.5 ? 1 : -1);
        for (const o of [m, ...near(m, 8, o => o.kind === 'horse')]) { const T = S0(o); if (!T.tame) { T.gal = 3; T.ga = a; } }
      }
      if (S.gal > 0) { S.gal -= dt; S.ga += Math.sin(S.gal * 2) * dt * 0.6; const v = spdOf(m) * 1.6; if (!m.walk(G, Math.cos(S.ga) * v, Math.sin(S.ga) * v, dt)) S.ga += 1.2; return true; }
      return false;
    },
    look(m, S, L) { if (S.gal > 0 || m.flee > 0) L.quick = 1; },
  },
  snail: { act: 'night',
    init(m, S) { S.spd = 0.35; },
    pre(m, S, dt) {
      if (S.shell > 0) { S.shell -= dt; if (dP(m) < 2) S.shell = Math.max(S.shell, 1); return true; }
      if (dP(m) < 1.6 || m.flee > 0) { S.shell = 3; m.flee = 0; return true; }
      return false;
    },
    post(m, S) { S.tr = (S.tr || 0) + S.moved; if (S.tr > 0.35) { S.tr = 0; addDec('slime', m.x, m.y + 0.05, { dur: 60 }); } },
    dmg(m, S) { if (S.shell > 0) { S.note = 'Haus'; return 0.3; } S.shell = 3; return 1; },
    look(m, S, L) { if (S.shell > 0) { L.sy = 0.8; L.sx = 0.9; L.dy = 1; L.still = 1; } },
  },
  crow: { act: 'day',
    pre(m, S, dt) {
      if (m.flee > 0) { // fliegt auf und kreist
        m.flee -= dt; if (!S.c0) S.c0 = [m.x, m.y]; S.ca = (S.ca || 0) + dt * 2.4;
        walkTo(m, S.c0[0] + Math.cos(S.ca) * 3, S.c0[1] + Math.sin(S.ca) * 2, spdOf(m) * 1.5, dt); if (!(m.flee > 0)) S.c0 = null; return true;
      }
      const p = G.player, d = dP(m), t = G.target;
      if (G.input.mineHold && t && d < 12) { // pickt beim Abbauen Körner auf
        const tx = t.x + 0.5 + ((m.id & 1) ? 1.3 : -1.3), ty = t.y + 0.9;
        if (dist(m.x, m.y, tx, ty) > 0.4) walkTo(m, tx, ty, spdOf(m), dt); else { S.peck = 1; face(m, t.x + 0.5); } return true;
      }
      S.peck = 0;
      if (d > 8 && d < 16) S.tail = 1; else if (d < 6 || d >= 16) S.tail = 0; // folgt in Abstand (mit Spanne, sonst pendelt sie an der Grenze)
      if (S.tail) { const a = Math.atan2(m.y - p.y, m.x - p.x); walkTo(m, p.x + Math.cos(a) * 5, p.y + Math.sin(a) * 4, spdOf(m), dt); return true; }
      return false;
    },
    look(m, S, L) { if (m.flee > 0) { L.dy = -12; L.quick = 1; } if (S.peck) { L.ground = 1; L.dy = ((m.t * 8) | 0) % 2 ? 2 : 0; } },
  },
};
function restNow2() { if (G.L !== 0) return false; const h = hour(); return h > 20.5 || h < 5.5; }
// Eichhörnchen/Flucht in eine Baumkrone (versteckt sich dort eine Weile, man sieht nur den Schwanz)
function toTree(m, S, dt, f) {
  S.busy = null;
  if (!S.tree) S.tree = findTile(m.x, m.y, 8, isTreeAt) || 'none';
  if (S.tree === 'none') { walkFrom(m, f.x, f.y, spdOf(m) * 1.3, dt); m.flee = Math.max(0, m.flee - dt); return true; }
  const tx = S.tree[0] + 0.5, ty = S.tree[1] + 1.05;
  if (dist(m.x, m.y, tx, ty) < 0.6) {
    S.hide = rnd(9, 15); addDec('rustle', S.tree[0] + 0.5, S.tree[1] + 0.95, { dur: S.hide, tail: 1 });
    m.flee = 0; S.fear = null; S.tree = null; S.light = 0; voice('chitter', 1); return true;
  }
  if (!walkTo(m, tx, ty, spdOf(m) * 1.4, dt)) walkFrom(m, f.x, f.y, spdOf(m) * 1.3, dt);
  m.flee = Math.max(0.3, m.flee - dt); return true;
}
