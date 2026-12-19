// Eigene Mechaniken der Monster (Konzept tools/wesen_mechaniken_konzept.html, Teil C, alle abgenommen).
// Jede besondere Fähigkeit hat eine sichtbare Vorwarnung (tele: Wesen duckt sich, „!“ blinkt, Bodenmarke), danach ein
// Ausweich-Fenster und oft eine kurze Schwäche. Felder wie in mob_tiere.js; always() läuft jedes Bild vor allem anderen.
// m.cd = 5 in always(): die normale Angriffslogik von Mob.update schießt/schlägt dann nicht doppelt.
import { G, hour, isNight } from './game.js';
import { Mob, Bits, Txt, Shot } from './entities.js';
import { R } from './render.js';
import { getF, getB, setB, walkable } from './world.js';
import { DECO, DECOKIND, OBJ, PROPCELL, block } from './data.js';
import { sfx, voice } from './audio.js';
import { TS, drawCell, sheetCell, footOf, propImg } from './art.js';
import { dist } from './util.js';
import {
  MTC, S0, rnd, pick, dP, dM, alive, daySurf, near, nearest, findTile, walkTo, walkFrom, face, spdOf, tele, leap, solid, waterAt, lavaAt,
  isTreeAt, freeAt, grassAt, sideOf, wetHit, holdsTorch, addDec, delDec, decNear, decCount, DEC, TICKS, rootP, pullP, pushFrom, hurtNear,
  packTick, PixRing, Thrown, box,
} from './mobkit.js';

const q2 = v => Math.round(v / 2) * 2;
const aim = m => Math.atan2(G.player.y - m.y, G.player.x - m.x);
const sees = m => dP(m) < (G.L > 0 ? 9 : 8) && !G.player.dead;
function shot(m, a, kind, k = 1, el) {
  const s = new Shot({ x: m.x, y: m.y - 0.3, a, kind, friendly: false, dmg: Math.max(1, Math.round(m.atk * k)), src: m, el: m.D.el });
  if (el !== undefined) s.el = el; G.shots.push(s);
  m.relT = 0.3; m.face = G.player.x >= m.x ? 1 : -1; // Wurf-Bild aus dem Animationsblatt
  return s;
}
function quiet(kind, x, y, lv) { MTC._quiet = 1; G.spawnMob(kind, x, y, lv); MTC._quiet = 0; }
function gone(m, S) { S.gone = 1; m.dead = true; const i = G.mobs.indexOf(m); if (i >= 0) G.mobs.splice(i, 1); }
function diamond(g, X, Y, c) { box(g, X - 1, Y - 4, 2, 2, c); box(g, X - 3, Y - 2, 6, 2, c); box(g, X - 1, Y, 2, 2, c); }
const say = (m, s, c = '#ffe680', big) => G.fx.push(new Txt(m.x, m.y - 1.5, s, c, big));
const bodyH = m => { const c = sheetCell(m.D.sheet, m.D.idle); return c ? (footOf(m.D.sheet, m.D.idle, c) - c.bb[1]) * (m.D.sc || 0.6) : 30; };

// Moosschleim: zwei kleine finden wieder zusammen
function merge(a, b) {
  const c = new Mob('slime', (a.x + b.x) / 2, (a.y + b.y) / 2, a.lv); c.hp = Math.min(c.max, Math.round((a.hp + b.hp) * 1.3)); S0(c).merged = 1;
  for (const o of [a, b]) { o.dead = true; const i = G.mobs.indexOf(o); if (i >= 0) G.mobs.splice(i, 1); }
  G.mobs.push(c); G.fx.push(new Bits(c.x, c.y - 0.3, ['#7fe07a', '#4fb04a', '#c8ffb0'], 10)); G.fx.push(new Txt(c.x, c.y - 1.3, 'Vereint!', '#9fe07a')); voice('slime', 0.8);
}
// Skelett: Platz finden, von dem aus ein Block zwischen ihm und der Figur steht
function coverSpot(m) {
  const p = G.player;
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * 6.28, r = rnd(4.5, 6.5), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, X = Math.floor(x), Y = Math.floor(y);
    if (!walkable(G.L, X, Y) || G.solidAt(X, Y) || dist(x, y, m.x, m.y) > 5) continue;
    for (let s = 0.25; s < 0.8; s += 0.15) if (G.solidAt(Math.floor(x + (p.x - x) * s), Math.floor(y + (p.y - y) * s))) return [X + 0.5, Y + 0.5];
  }
  return null;
}
function icicle(m, d) { G.fx.push(new Bits(d.px, d.py - 0.2, ['#dff6ff', '#9fd8ff', '#fff'], 8, { v: 1.2 })); sfx('break'); const p = G.player; if (dist(p.x, p.y, d.px, d.py) < 0.75 && !p.jump) G.hurtPlayer(Math.max(1, Math.round(m.atk * 0.9)), null, 1); }
function wakeMimic(m, S, hit) { S.disg = 0; sfx('chest'); voice('growl', 1); say(m, 'Schnapp!', '#ff6a6a', true); if (!hit) hurtNear(m, 1.5, 1.2); }
function wakeScare(m, S) { S.dorm = 0; if (S.crow) { S.crow = 0; G.fx.push(new Bits(m.x, m.y - 1.4, ['#1a1a24', '#3a3a4a'], 7, { v: 1.2, up: 2.4 })); voice('squawk', 1); } voice('rattle', 1); }
// Funken des Funkenwichts: wo sie landen, brennt trockenes Gras kurz
const SPARK = [], DRY = new Set(['deadShrub', 'tumbleweed', 'tallGrassF'].map(k => DECO[k]).filter(Boolean));
function burnAt(x, y) {
  const X = Math.floor(x), Y = Math.floor(y); if (waterAt(X, Y)) return; const b = getB(G.L, X, Y), dry = DRY.has(b);
  if (dry) { setB(G.L, X, Y, 0, 0); G.fx.push(new Bits(X + 0.5, Y + 0.4, ['#3a2a1a', '#ff7a2a'], 8)); }
  if ((dry || grassAt(X, Y)) && !decNear('fire', X + 0.5, Y + 0.5, 0.5)) addDec('fire', X + 0.5, Y + 0.55, { dur: 3 });
}
TICKS.push(() => { for (let i = SPARK.length - 1; i >= 0; i--) { const s = SPARK[i]; if (G.shots.includes(s)) continue; SPARK.splice(i, 1); burnAt(s.x, s.y); } });
// Glutspur (Magmagolem, Glutrüde): misst den Weg seit dem letzten Bild
function trail(m, S, every, dur) {
  if (S.lx != null) { S.trd = (S.trd || 0) + Math.abs(m.x - S.lx) + Math.abs(m.y - S.ly); if (S.trd > every) { S.trd = 0; if (decCount('ember') < MTC.embers.max && !waterAt(m.x, m.y)) addDec('ember', m.x, m.y + 0.05, { dur }); } }
  S.lx = m.x; S.ly = m.y;
}
const blink = () => Math.max(0, Math.sin(performance.now() / 1000 * 2.4)) ** 4;

export const MON = {
  slime: {
    pre(m, S, dt) {
      if (!S.small) return false; const q = S.mate; if (!alive(q)) { S.mate = null; return false; }
      const d = dM(m, q); if (d < 0.5) { if (m.id < q.id) merge(m, q); return true; }
      if (dP(m) > 1.4 || d < 3) { walkTo(m, q.x, q.y, spdOf(m) * (Math.sin(m.t * 6) > 0 ? 1.2 : 0.2), dt); return true; }
      return false;
    },
    kill(m, S) { // teilt sich in zwei kleine, die wieder zueinander wollen
      if (S.small || S.merged) return;
      const kids = [-1, 1].map(s => { const c = new Mob('slime', m.x + s * 0.4, m.y + 0.05, m.lv), T = S0(c); T.small = 1; T.smallK = 0.6; T.inited = 1; c.max = c.hp = Math.max(4, Math.round(m.max * 0.35)); c.atk = T.atk0 = Math.max(1, Math.round(m.atk * 0.6)); c.kb = [s * 3, 0]; return c; });
      kids[0].T.mate = kids[1]; kids[1].T.mate = kids[0]; G.mobs.push(...kids); voice('slime', 1);
    },
  },
  zombie: {
    pre(m, S, dt) {
      const p = G.player, d = dP(m);
      if (S.call > 0) { S.call -= dt; if (d > 7) { walkTo(m, p.x, p.y, spdOf(m) * 0.8, dt); return true; } }
      if (daySurf() && d > 4.5) { // tagsüber in den Schatten
        if ((S.shT = (S.shT || 0) - dt) <= 0) { S.shT = 8; const t = findTile(m.x, m.y, 8, (x, y) => freeAt(x, y) && isTreeAt(x, y - 1)); S.shade = t ? [t[0] + 0.5, t[1] + 0.5] : null; }
        if (S.shade) { if (dist(m.x, m.y, S.shade[0], S.shade[1]) > 0.4) walkTo(m, S.shade[0], S.shade[1], spdOf(m) * 0.5, dt); return true; }
      }
      return false;
    },
    post(m, S) { // ruft stöhnend die Nachbarn
      S.spd = daySurf() ? 0.65 : 1;
      if (!S.called && dP(m) < 8 && !G.player.dead) { S.called = 1; voice('groan', 1); say(m, 'Uuuh…', '#9fb08a'); for (const o of near(m, 14, o => o.kind === 'zombie')) { const T = S0(o); T.call = 8; T.called = 1; } }
      if (dP(m) > 16) S.called = 0;
    },
  },
  skeleton: { cour: 1,
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      if (!sees(m)) return false; const p = G.player, d = dP(m), a = aim(m);
      if (S.cd <= 0) { S.cd = rnd(2.4, 3.2); S.cover = null; tele(m, S, 'bow', 0.65, () => { for (const o of [-0.17, 0, 0.17]) shot(m, aim(m) + o, 'arrow', 0.75); sfx('shoot'); }); S.tel.track = 1; S.tel.col = '#ffd34a'; return true; }
      if ((S.covT = (S.covT || 0) - dt) <= 0) { S.covT = 3; S.cover = S.cd > 1 ? coverSpot(m) : null; }
      if (S.cover && S.cd > 1 && d > 3 && dist(m.x, m.y, S.cover[0], S.cover[1]) > 0.4) { walkTo(m, S.cover[0], S.cover[1], spdOf(m) * 0.85, dt); face(m, p.x); return true; }
      const k = d > 6.1 ? 1 : d < 4.3 ? -1 : 0; if (k) m.walk(G, Math.cos(a) * k * spdOf(m) * 0.7, Math.sin(a) * k * spdOf(m) * 0.7, dt);
      face(m, p.x); return true;
    },
    over(m, S, g, X, Y, top) { if (S.tel?.kind === 'bow') box(g, X + m.dir * 9, top + 18, 2, 2, ((m.t * 12) | 0) % 2 ? '#fff6c0' : '#ffd34a'); },
  },
  beetle: { cour: 1,
    pre(m, S, dt) { if (S.flip > 0) { S.flip -= dt; return true; } return false; },
    post(m, S) { // rollt als Kugel, prallt an der Wand ab und liegt kurz auf dem Rücken
      if (m.st === 'charge' && S.moved < 1e-4 && m.chT < 0.5) { S.flip = 2.2; m.st = 'idle'; m.cd = 2.5; G.fx.push(new Bits(m.x, m.y - 0.3, ['#998', '#776'], 8)); sfx('break'); say(m, 'Umgekippt!'); }
    },
    dmg(m, S, o) { if (S.flip > 0) { S.note = 'Bauch!'; return 2; } if (sideOf(m, o) === 'front') { S.note = 'Panzer'; return 0.3; } return 1; },
    look(m, S, L) { if (S.flip > 0) { L.rot = Math.PI; L.dy = 2; L.still = 1; } else if (m.st === 'charge') { L.rot = m.t * 14 * m.dir; L.sx = 0.82; L.sy = 0.82; L.still = 1; } },
  },
  bat: { group: [2, 3], wakeR: 4.2, noZzz: 1,
    act: (m, S) => G.L > 0 ? !S.woke : !isNight(),
    woke(m, S) { S.woke = 1; for (const o of near(m, 6, o => o.kind === 'bat')) { const T = S0(o); T.woke = 1; T.sleep = 0; } },
    pre(m, S, dt) { if (holdsTorch() && dP(m) < 4.5) { walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.2, dt); return true; } return false; }, // meidet Fackellicht
    post(m, S, dt) { if (S.moved > 0.001) { const a = m.t * 9 + m.id; m.x += Math.cos(a) * 1.6 * dt; if (!solid(m.x, m.y + Math.sin(a * 1.3) * 1.6 * dt)) m.y += Math.sin(a * 1.3) * 1.6 * dt; } }, // Zickzack
    look(m, S, L) { if (S.sleep) { L.rot = Math.PI; L.dy = -16; L.ground = 1; L.noShadow = 1; L.still = 1; L.sx = 1 + Math.sin(m.t * 1.5) * 0.03; } },
  },
  spider: { cour: 1,
    init(m, S) { S.lurk = G.L > 0 || Math.random() < 0.4; S.webT = rnd(4, 12); },
    pre(m, S, dt) {
      if (S.drop > 0) { S.drop -= dt; return true; }
      if (S.lurk) { if (dP(m) < 4.5 && !G.player.dead) { S.lurk = 0; S.drop = 0.55; voice('rattle', 1.2); } return true; } // seilt sich von oben ab
      if ((S.webT -= dt) <= 0) { // spinnt ein Netz zwischen die Blöcke
        S.webT = rnd(16, 30); const X = Math.floor(m.x), Y = Math.floor(m.y);
        if (decCount('web') < MTC.webs.max && decCount('web', w => w.owner === m.id) < 3 && !decNear('web', X + 0.5, Y + 0.6, 1.5) && !getB(G.L, X, Y)) addDec('web', X + 0.5, Y + 0.6, { dur: 300, owner: m.id });
      }
      if (dP(m) > 8) { const w = DEC.find(w => w.kind === 'web' && w.owner === m.id); if (w) { if (dist(m.x, m.y, w.px, w.py) > 0.3) walkTo(m, w.px, w.py, spdOf(m) * 0.6, dt); return true; } } // lauert im Netz
      return false;
    },
    look(m, S, L) { if (S.lurk) L.hide = 1; else if (S.drop > 0) { L.dy = -S.drop / 0.55 * 60; L.still = 1; } },
    over(m, S, g, X, Y) {
      if (S.drop > 0) { const h = Math.round(S.drop / 0.55 * 60); box(g, X, Y - h - 110, 1, 80, 'rgba(233,241,248,.7)'); }
      else if (S.lurk) box(g, Math.round(X), Y - 96, 1, 34, 'rgba(233,241,248,.22)');
    },
  },
  wisp: {
    pre(m, S, dt) { // weicht aus, wenn man ihm folgt, und lockt zu anderen Monstern
      if (S.dart > 0) { S.dart -= dt; m.walk(G, S.dv[0] * 4.4, S.dv[1] * 4.4, dt); return true; }
      const p = G.player, d = dP(m), I = G.input, il = Math.hypot(I.mx, I.my);
      if (d < 4 && il > 0.3 && ((m.x - p.x) * I.mx + (m.y - p.y) * I.my) / (d * il) > 0.6) {
        const o = nearest(m, 16, o => o.hostile && o.kind !== 'wisp' && !o.boss), a = o ? Math.atan2(o.y - m.y, o.x - m.x) : Math.atan2(m.y - p.y, m.x - p.x);
        S.dv = [Math.cos(a), Math.sin(a)]; S.dart = 0.7; G.fx.push(new Bits(m.x, m.y - 0.5, ['#6ff', '#cff'], 5, { v: 0.6 })); return true;
      }
      return false;
    },
  },
  bramble: {
    init(m, S) { S.camo = 1; },
    pre(m, S, dt) { // getarnt als Busch; wer ihn berührt, wird gestochen
      if (!S.camo) return false; const d = dP(m);
      if (d < 1.3) { S.camo = 0; voice('rattle', 1); if (d < 0.9) G.hurtPlayer(3, m, 3); G.fx.push(new Bits(m.x, m.y - 0.4, ['#5a7a3a', '#3f5a2a'], 8)); }
      return true;
    },
    dmg(m, S, o) { S.camo = 0; if (o.el === 0) { S.note = 'Brennt!'; return 2; } return 1; },
    look(m, S, L) { if (S.camo) L.hide = 1; },
    over(m, S, g, X, Y) { if (!S.camo) return; const sw = Math.sin(m.t * 1.6) * 0.03; g.fillStyle = 'rgba(16,12,40,.22)'; g.beginPath(); g.ellipse(X, Y - 1, 11, 4, 0, 0, 7); g.fill(); drawCell(g, 'trees2', 5, X, Y, { scale: 0.62, sx: 1 + sw, sy: 1 - sw }); },
  },
  magma: {
    always(m, S, dt) { trail(m, S, 0.7, 6); if (S.cool > 0) { S.cool -= dt; S.light = 0.25; } else S.light = 1; },
    dmg(m, S, o) { // Wasser kühlt ihn ab: Kruste dunkel, verwundbar
      if (wetHit(o)) { if (!(S.cool > 0)) { say(m, 'Abgekühlt', '#8fd8ff'); G.fx.push(new Bits(m.x, m.y - 0.5, ['#dde', '#aab'], 8)); } S.cool = 5; return 1.6; }
      return S.cool > 0 ? 2 : 0.75;
    },
    look(m, S, L) { if (S.cool > 0) { L.tint = '#2a2630'; L.tintA = 0.55; } },
  },
  icesent: {
    init(m, S) { S.shield = 3; },
    always(m, S, dt) {
      if ((S.iceT = (S.iceT || 0) - dt) <= 0) { // friert den Boden ein (rutschig)
        S.iceT = 0.6; const X = Math.floor(m.x), Y = Math.floor(m.y);
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy > 5 || waterAt(X + dx, Y + dy) || !walkable(G.L, X + dx, Y + dy)) continue;
          const e = decNear('ice', X + dx + 0.5, Y + dy + 0.5, 0.3); if (e) e.dur = e.t + 4; else addDec('ice', X + dx + 0.5, Y + dy + 0.5, { dur: 4 });
        }
      }
      if (!S.shield && (S.regen -= dt) <= 0) { S.shield = 3; say(m, 'Eisschild', '#bfefff'); }
    },
    dmg(m, S, o) { // der Eisschild muss erst zerschlagen werden
      if (S.shield > 0 && !o.dot) { S.shield--; G.fx.push(new Bits(m.x, m.y - 0.6, ['#dff6ff', '#9fd8ff', '#fff'], 7)); sfx('break'); if (!S.shield) { S.regen = 12; S.block = 'Schild zerbrochen!'; } else S.block = 'Eisschild'; return 0; }
      return 1;
    },
    over(m, S, g, X, Y) { for (let i = 0; i < S.shield * 2; i++) { const a = i / 6 * 6.283 + m.t * 0.8, x = Math.round(X + Math.cos(a) * 14), y = Math.round(Y - 16 + Math.sin(a) * 6); box(g, x - 2, y - 3, 4, 6, 'rgba(200,240,255,.55)'); box(g, x - 1, y - 2, 2, 2, '#ffffff'); } },
  },
  knight: {
    pre(m, S, dt) { // Schild vorn; nach seinem Schlag kurzes Konter-Fenster
      if (S.open > 0) { S.open -= dt; return true; }
      if (!sees(m)) return false; const d = dP(m);
      if (d < 1.4 && S.cd <= 0) { S.cd = 1.8; tele(m, S, 'swing', 0.45, () => { hurtNear(m, 1.5, 1); sfx('swing'); S.open = 1.2; }); S.tel.track = 1; return true; }
      if (d > 1) walkTo(m, G.player.x, G.player.y, spdOf(m), dt); face(m, G.player.x); return true;
    },
    dmg(m, S, o) { if (S.open > 0) { S.note = 'Konter!'; return 1.6; } if (sideOf(m, o) === 'front') { S.note = 'Schild'; return 0.15; } return 1; },
    look(m, S, L) { if (S.open > 0) L.sy = 0.96; },
    over(m, S, g, X, Y, top) { if (S.open > 0 && ((m.t * 8) | 0) % 2) diamond(g, X, top - 6, '#ffe680'); },
  },
  cultist: {
    pre(m, S, dt) { // zeichnet einen Heilkreis, flieht verwundet dorthin zurück
      const c = S.circle && DEC.includes(S.circle) ? S.circle : (S.circle = null);
      if (c) { const r = dist(m.x, m.y, c.px, c.py);
        if (r < c.r) { m.hp = Math.min(m.max, m.hp + m.max * 0.04 * dt); if (Math.random() < dt * 3) G.fx.push(new Bits(m.x, m.y - 0.5, ['#b6f', '#e6c9ff'], 2, { v: 0.6 })); }
        if (m.hp < m.max * 0.45 && r > 0.5) { walkTo(m, c.px, c.py, spdOf(m) * 1.15, dt); return true; } }
      if (!c && sees(m) && (S.cT = (S.cT || 0) - dt) <= 0) { S.cT = 14; tele(m, S, 'draw', 0.9, () => { S.circle = addDec('circle', m.x, m.y + 0.1, { dur: 90, r: 1.3, hp: 3, owner: m.id }); sfx('magic'); }); S.tel.col = '#b66dff'; return true; }
      return false;
    },
    kill(m, S) { if (S.circle) delDec(S.circle); },
  },
  mimic: {
    init(m, S) { S.disg = 1; },
    pre(m, S, dt) { if (!S.disg) return false; if (dP(m) < 1.2 && !G.player.dead) wakeMimic(m, S); return true; },
    dmg(m, S) { if (S.disg) wakeMimic(m, S, 1); return 1; },
    look(m, S, L) { if (S.disg) L.hide = 1; },
    over(m, S, g, X, Y) { // als Truhe: atmet ganz leicht
      if (!S.disg) return; const pc = propImg(OBJ.CHEST_W); if (!pc) return; const br = 1 + Math.max(0, Math.sin(m.t * 1.7)) * 0.03;
      g.fillStyle = 'rgba(16,12,40,.22)'; g.beginPath(); g.ellipse(X, Y - 1, 11, 4, 0, 0, 7); g.fill(); drawCell(g, pc[0], pc[1], X, Y, { scale: 0.56, sy: br, sx: 2 - br });
    },
  },
  cscorp: { cour: 1,
    init(m, S) { S.up = 2; },
    pre(m, S, dt) {
      const p = G.player, d = dP(m);
      if (S.bur) { // unter der Erde hinter die Figur, dann taucht er auf
        const [fx, fy] = p.facing(), tx = p.x - fx * 1.3, ty = p.y - fy * 1.3;
        if (dist(m.x, m.y, tx, ty) > 0.35 && (S.burT += dt) < 6) { walkTo(m, tx, ty, spdOf(m) * 1.1, dt); return true; }
        S.bur = 0; face(m, p.x); tele(m, S, 'emerge', 0.5, () => { G.fx.push(new Bits(m.x, m.y - 0.2, ['#7fd8ff', '#bfefff', '#5a4a3a'], 10)); sfx('break'); S.up = 6; }); return true;
      }
      if (S.up > 0) S.up -= dt; if (!sees(m)) return false;
      if (S.up <= 0 && d > 3 && d < 8) { S.bur = 1; S.burT = 0; G.fx.push(new Bits(m.x, m.y - 0.2, ['#5a4a3a', '#7a6a5a'], 8)); return true; }
      if (d < 1.5 && S.cd <= 0) { S.cd = 1.7; tele(m, S, 'sting', 0.45, () => hurtNear(m, 1.6, 1.1)); S.tel.track = 1; return true; }
      if (d > 1.1) walkTo(m, p.x, p.y, spdOf(m), dt); face(m, p.x); return true;
    },
    dmg(m, S) { if (S.bur) { S.block = ''; return 0; } return 1; },
    look(m, S, L) { if (S.bur || S.tel?.kind === 'emerge') L.hide = 1; },
    over(m, S, g, X, Y) {
      if (!S.bur && S.tel?.kind !== 'emerge') return; const sh = S.tel ? (((m.t * 20) | 0) % 2 ? 1 : -1) : 0;
      box(g, X - 8, Y, 16, 2, '#5a4a3a'); for (const [dx, h] of [[-5, 6], [0, 9], [5, 5]]) { box(g, X + dx + sh - 1, Y - h, 3, h, '#7fd8ff'); box(g, X + dx + sh, Y - h, 1, h - 2, '#dff6ff'); }
    },
  },
  phantom: {
    always(m, S, dt) { // nur im Licht gut sichtbar
      const lit = G.L === 0 ? 1 - (G.dark || 0) * 1.3 : 0, torch = holdsTorch() && dP(m) < 4.5 ? 0.8 : 0;
      S.vis = Math.max(0.1, Math.min(0.85, lit + torch)); S.light = S.vis;
    },
    pre(m, S, dt) { // springt kurz durch Wände
      if ((S.blT = (S.blT ?? rnd(5, 9)) - dt) > 0 || !sees(m)) return false; S.blT = rnd(6, 10);
      const a = aim(m), x = m.x + Math.cos(a) * 2.6, y = m.y + Math.sin(a) * 2.6;
      if (!solid(x, y) && getF(G.L, Math.floor(x), Math.floor(y)) !== 0) { addDec('puff', m.x, m.y, { dur: 0.6, col: '#9ef' }); m.x = x; m.y = y; addDec('puff', x, y, { dur: 0.6, col: '#9ef' }); }
      return false;
    },
    look(m, S, L) { L.alpha = S.vis ?? 0.78; },
  },
  shroom: {
    kill(m, S) { // Sporenwolke, danach wachsen kleine Pilze
      addDec('spore', m.x, m.y, { dur: 5, r: 1.6 }); voice('hiss', 0.8);
      if (Math.random() < 0.7) for (let i = 0, n = Math.random() < 0.5 ? 2 : 1; i < n; i++) {
        const t = findTile(m.x + rnd(-1.5, 1.5), m.y + rnd(-1.5, 1.5), 1, (x, y) => freeAt(x, y)), id = DECO[pick(['brownShroom', 'redShroom'])];
        if (t && id) addDec('grow', t[0] + 0.5, t[1] + 0.5, { dur: 5, end: () => { if (freeAt(t[0], t[1])) { setB(G.L, t[0], t[1], id, 0); G.fx.push(new Bits(t[0] + 0.5, t[1] + 0.4, ['#c86a5a', '#e8d8b8'], 5, { v: 0.6 })); } } });
      }
    },
  },
  sandgolem: {
    init(m, S) { S.under = 1; S.ut = 0; S.utot = 0; },
    pre(m, S, dt) {
      const p = G.player, d = dP(m);
      if (S.under) { // wandert als Hügel unter der Oberfläche, bricht unter der Figur hervor
        if (!sees(m)) return true;
        S.utot += dt; if (d > 0.45) { walkTo(m, p.x, p.y, 1.7, dt); S.ut = Math.max(0, S.ut - dt * 0.5); } else S.ut += dt * 1.6;
        if (Math.random() < dt * 8) G.fx.push(new Bits(m.x, m.y - 0.1, ['#e8cf8a', '#c8a860'], 2, { v: 0.5 }));
        if (S.ut > 0.9 || S.utot > 8) { S.under = 0; S.upT = 7; G.fx.push(new Bits(m.x, m.y - 0.3, ['#e8cf8a', '#c8a860', '#a88a50'], 14, { v: 1.6 })); sfx('break'); R.shake = Math.max(R.shake, 4); hurtNear(m, 1.1, 1.2); }
        return true;
      }
      if ((S.upT -= dt) <= 0 && d > 2.5) { S.under = 1; S.ut = 0; S.utot = 0; G.fx.push(new Bits(m.x, m.y - 0.2, ['#e8cf8a', '#c8a860'], 10)); return true; }
      return false;
    },
    dmg(m, S) { if (S.under) { S.block = ''; return 0; } return 1; },
    look(m, S, L) { if (S.under) L.hide = 1; },
    over(m, S, g, X, Y) { if (!S.under) return; const k = Math.min(1, S.ut / 0.9), w = q2(10 + k * 12), h = q2(3 + k * 5); box(g, X - w / 2, Y - h, w, h, '#d9bd78'); box(g, X - w / 2 + 2, Y - h - 2, w - 4, 2, '#e8cf8a'); box(g, X - w / 2 + 4, Y - h, 4, 2, '#f3e2a8'); },
  },
  sunlizard: { cour: 1,
    pre(m, S, dt) { if (S.scared > 0) { S.scared -= dt; walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.2, dt); return true; } return false; },
    post(m, S) { const day = daySurf(); S.spd = G.L === 0 ? (day ? 1.3 : 0.5) : 1; S.atkK = day ? 1.15 : G.L === 0 ? 0.85 : 1; }, // tags schnell und heiß, nachts träge
    dmg(m, S, o) { if (wetHit(o)) { S.scared = 3; S.note = 'Zisch!'; } return 1; },
    look(m, S, L) { if (G.L === 0 && !daySurf()) { L.sy = 0.94; L.tint = '#203040'; L.tintA = 0.25; } },
  },
  yeti: {
    pre(m, S, dt) {
      if (!sees(m) || S.cd > 0) return false; const p = G.player;
      if (dP(m) > 3.2) { S.cd = 2.4; tele(m, S, 'throw', 0.45, () => { shot(m, aim(m), 'orb', 0.7, 1).col = '#f4fbff'; voice('grunt', 0.8); }); S.tel.track = 1; return true; } // Schneeball
      S.cd = 3.4; tele(m, S, 'slam', 0.8, () => { // schlägt auf den Boden: Eiszapfen fallen, Schatten markieren die Stellen
        sfx('break'); R.shake = Math.max(R.shake, 3); G.fx.push(new Bits(m.x, m.y, ['#fff', '#dff'], 10, { v: 1.4 }));
        for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = i ? rnd(0.7, 1.9) : 0; addDec('shadow', p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, { dur: 1.0 + i * 0.15, icicle: 1, end: d => icicle(m, d) }); }
      });
      return true;
    },
    look(m, S, L) { if (S.tel?.kind === 'slam') { L.sy = 1.12; L.sx = 0.95; L.dy = -2; } },
  },
  frostwolf: { group: [2, 3], pack: 1, cour: 1,
    pre(m, S, dt) {
      if (!S.howl && sees(m)) { S.howl = 1; voice('hoot', 0.6); say(m, 'Auuu!', '#cfefff'); for (const o of near(m, 16, o => o.kind === 'frostwolf')) { const T = S0(o); T.howl = 1; T.call = 6; } } // heult das Rudel herbei
      if (S.call > 0 && dP(m) > 8) { S.call -= dt; walkTo(m, G.player.x, G.player.y, spdOf(m), dt); return true; }
      return packTick(m, S, dt);
    },
    look(m, S, L) { if (S.tel?.kind === 'leap') { L.sy = 0.86; L.sx = 1.08; } },
  },
  panther: { cour: 1,
    init(m, S) { S.amb = 1; },
    pre(m, S, dt) {
      const d = dP(m);
      if (S.amb) { if (d < 4.6 && !G.player.dead) { S.amb = 0; tele(m, S, 'crouch', 0.6, () => { const p = G.player; leap(m, S, p.x, p.y, 0.34, 12, () => hurtNear(m, 1, 1.2)); }); S.tel.track = 1; } return true; }
      if (d > 9) { S.out = (S.out || 0) + dt; if (S.out > 6) { S.amb = 1; S.out = 0; } } else S.out = 0;
      return false;
    },
    dmg(m, S) { S.amb = 0; return 1; },
    look(m, S, L) { if (S.amb) L.hide = 1; else if (S.tel?.kind === 'crouch') { L.alpha = 0.5 + (1 - S.tel.t / S.tel.T) * 0.5; L.sy = 0.86; L.sx = 1.1; } },
    over(m, S, g, X, Y) { // lauert unsichtbar im Gras – nur das Gras bewegt sich
      if (!S.amb) return; const f = Math.sin(m.t * 3.1) + Math.sin(m.t * 5.3);
      for (let i = 0; i < 5; i++) { const x = X - 10 + i * 5, h = 6 + ((i * 7) % 4), lean = Math.round(f * (i % 2 ? 1 : -1)); box(g, x + lean, Y - h, 2, h - 2, '#3f7a34'); box(g, x + lean * 2, Y - h - 2, 2, 2, '#5fa048'); }
    },
  },
  frog: {
    pre(m, S, dt) { // Zunge zieht die Figur heran
      if (S.tongue > 0) S.tongue -= dt; const d = dP(m);
      if (sees(m) && d < 4.6 && d > 1.4 && S.cd <= 0) { S.cd = 4.5; tele(m, S, 'tongue', 0.5, () => { S.tongue = 0.3; if (dP(m) < 4.9) { pullP(m.x, m.y, 10, 0.3); G.hurtPlayer(Math.max(1, Math.round(m.atk * 0.4)), null, 3); } voice('slime', 1.4); }); S.tel.track = 1; S.tel.col = '#ff8ad0'; return true; }
      return false;
    },
    over(m, S, g, X, Y, top, ox, oy) {
      if (!(S.tongue > 0)) return; const p = G.player, x1 = p.x * TS - ox, y1 = (p.y - 0.3) * TS - oy, x0 = X + m.dir * 6, y0 = top + 20, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2);
      g.fillStyle = '#ff6fa8'; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 2, 2);
    },
  },
  bog: {
    init(m, S) { S.sub = 1; },
    pre(m, S, dt) {
      const d = dP(m);
      if (S.sub) { if (d < 5 && !G.player.dead) { S.sub = 0; tele(m, S, 'rise', 0.6, () => { G.fx.push(new Bits(m.x, m.y - 0.2, ['#4a5a3a', '#6b7a4a', '#2a3a2a'], 10)); voice('groan', 0.7); }); } return true; } // taucht im Moor unter
      if (d > 9) { S.out = (S.out || 0) + dt; if (S.out > 5) { S.sub = 1; S.out = 0; } } else S.out = 0;
      if (d < 1.3 && S.cd <= 0) { S.cd = 4.5; tele(m, S, 'grab', 0.45, () => { if (dP(m) < 1.5) { rootP(1.6); hurtNear(m, 1.5, 0.6); G.fx.push(new Txt(G.player.x, G.player.y - 1.5, 'Festgehalten – bewegen!', '#c8d89a')); } }); S.tel.track = 1; return true; }
      return false;
    },
    dmg(m, S) { if (S.sub) { S.block = ''; return 0; } return 1; },
    look(m, S, L) { if (S.sub) L.hide = 1; else if (S.tel?.kind === 'rise') { L.dy = 10 * S.tel.t / S.tel.T; L.water = 4; } },
    over(m, S, g, X, Y) {
      if (!S.sub) return; const f = ((m.t * 2) | 0) % 3; box(g, X - 6, Y - 2, 12, 3, '#3a4a2e'); box(g, X - 4 + f * 2, Y - 5 - f, 2, 2, '#8fa070');
      if (((m.t * 0.7) | 0) % 3 === 0) { box(g, X - 4, Y - 4, 2, 2, '#e8f07a'); box(g, X + 2, Y - 4, 2, 2, '#e8f07a'); }
    },
  },
  firefly: { group: [3, 5], act: 'night', noZzz: 1,
    always(m, S) { S.light = G.L === 0 && isNight() ? 0.25 + 0.75 * blink() : 0.5; }, // blinken alle gemeinsam
    pre(m, S, dt) { // sammeln sich nachts über Wasser
      if (!(G.L === 0 && isNight())) return false;
      if ((S.wT = (S.wT || 0) - dt) <= 0) { S.wT = 8; const t = findTile(m.x, m.y, 10, (x, y) => waterAt(x, y)); S.wat = t ? [t[0] + 0.5, t[1] + 0.5] : null; }
      if (S.wat) { S.oa = (S.oa ?? Math.random() * 6.28) + dt * 0.9; walkTo(m, S.wat[0] + Math.cos(S.oa) * 1.4, S.wat[1] + Math.sin(S.oa) * 0.9, spdOf(m) * 0.6, dt); return true; }
      return false;
    },
    look(m, S, L) { if (S.sleep) { L.ground = 1; L.alpha = 0.8; } },
    over(m, S, g, X, Y, top) { if (G.L === 0 && isNight() && blink() > 0.5) box(g, X - 2, top + 18, 4, 4, 'rgba(255,255,140,.85)'); },
  },
  voidwraith: {
    always(m, S, dt) { S.ph = (S.ph ?? rnd(0, 3)) + dt; S.void = S.ph % 5.2 > 3; S.light = S.void ? 0.15 : 1; },
    pre(m, S, dt) { // in der Leere: unverwundbar, gleitet durch Wände
      if (!S.void) return false; const p = G.player, a = aim(m) + 1.2, k = dP(m) > 3 ? 1 : -0.3;
      m.x += Math.cos(a) * k * 2 * dt; m.y += Math.sin(a) * k * 2 * dt; face(m, p.x); m.moving = true; return true;
    },
    dmg(m, S) { if (S.void) { S.block = 'Leere'; return 0; } return 1; },
    look(m, S, L) { const c = S.ph % 5.2; L.alpha = S.void ? 0.14 : c > 2.6 && ((m.t * 12) | 0) % 2 ? 0.4 : 0.85; },
  },
  starsprite: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      if (S.fade != null) { S.fade -= dt * 0.5; walkFrom(m, G.player.x, G.player.y, spdOf(m), dt); if (S.fade <= 0) { G.fx.push(new Bits(m.x, m.y - 0.6, ['#fff6c0', '#ffe680', '#fff'], 10, { v: 0.8 })); gone(m, S); } return true; }
      if (G.L === 0) { const h = hour(); if (h > 5 && h < 7.5) { S.fade = 1; return true; } } // flieht bei Tagesanbruch
      if (!sees(m) || S.cd > 0) return false;
      S.cd = 3; const a = aim(m); S.lines = [a - 0.45, a, a + 0.45]; // Sternbild-Linien zuerst angedeutet
      tele(m, S, 'stars', 0.8, () => { for (const b of S.lines) shot(m, b, 'star', 0.8); S.lines = null; sfx('magic'); }); S.tel.col = '#ffe680'; return true;
    },
    look(m, S, L) { if (S.fade != null) L.alpha = Math.max(0, S.fade); },
    over(m, S, g, X, Y) {
      if (!S.lines || !S.tel) return; const k = 1 - S.tel.t / S.tel.T, y0 = Y - 20; g.fillStyle = '#ffe680';
      for (const b of S.lines) for (let s = 1; s <= 8; s++) { if (s / 8 > k + 0.1 || (s + ((m.t * 10) | 0)) % 2) continue; g.fillRect(Math.round(X + Math.cos(b) * s * 18) - 1, Math.round(y0 + Math.sin(b) * s * 18) - 1, 2, 2); }
    },
  },
  lavahound: { group: [2, 3], pack: 1, cour: 1,
    always(m, S) { trail(m, S, 0.8, 3); },
    pre(m, S, dt) {
      const nx = m.x + m.dir * 0.8; if (lavaAt(nx, m.y) && leap(m, S, m.x + m.dir * 2.4, m.y, 0.4, 14)) return true; // springt über Lava
      return packTick(m, S, dt);
    },
    look(m, S, L) { if (S.tel?.kind === 'leap') { L.sy = 0.86; L.sx = 1.08; } },
  },
  imp: { cour: 1,
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      if (S.run > 0) { S.run -= dt; walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.3, dt); return true; }
      if (!sees(m) || S.cd > 0) return false; S.cd = 2.4;
      tele(m, S, 'throw', 0.4, () => { const s = shot(m, aim(m), 'fire', 0.8); s.life = Math.min(1.6, (dP(m) + 0.4) / s.spd); SPARK.push(s); }); S.tel.track = 1; S.tel.col = '#ffb040'; return true;
    },
    dmg(m, S) { if (!(S.run > 0)) { S.run = 2; voice('giggle', 1); say(m, 'Hihi!', '#ffb040'); } return 1; }, // lacht und flieht
  },
  cturtle: {
    pre(m, S, dt) { if (S.shell > 0) { S.shell -= dt; return true; } if (!S.sd && m.hp < m.max * 0.5) { S.sd = 1; S.shell = 3; say(m, 'zieht sich ein', '#bfefff'); return true; } return false; },
    dmg(m, S, o) { if (S.shell > 0) { S.note = 'Panzer'; return 0.1; } const s = sideOf(m, o); if (s === 'front') { S.note = 'Kristall'; return 0.25; } if (s === 'back') { S.note = 'Schwachstelle!'; return 1.8; } return 1; },
    look(m, S, L) { if (S.shell > 0) { L.sy = 0.74; L.sx = 1.06; L.dy = 2; L.still = 1; } },
  },
  mirror: {
    dmg(m, S, o) { // wirft Geschosse zurück; nur von der Seite oder von hinten verwundbar
      const s = sideOf(m, o);
      if (o.src === 'shot' && s !== 'back') { shot(m, aim(m), 'orb', 0.5).col = '#dfe8ff'; S.block = 'Gespiegelt'; return 0; }
      if (s === 'front') { S.block = 'Geblockt'; return 0; }
      return 1.2;
    },
  },
  clockbug: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) { // läuft geradeaus bis zur Wand, muss sich dann aufziehen
      if (S.wind > 0) { S.wind -= dt; return true; }
      if (!sees(m) && !S.run) return false;
      if (!S.run) { const a = aim(m); S.run = [Math.cos(a), Math.sin(a)]; S.runT = 0; face(m, G.player.x); }
      if (!m.walk(G, S.run[0] * spdOf(m) * 1.7, S.run[1] * spdOf(m) * 1.7, dt)) { S.run = null; S.wind = 2.6; G.fx.push(new Bits(m.x, m.y - 0.4, ['#c8a060', '#998'], 6)); sfx('lever'); say(m, 'aufziehen…'); return true; }
      if ((S.hitCd = (S.hitCd || 0) - dt) <= 0 && hurtNear(m, 0.8, 1)) S.hitCd = 1;
      if ((S.runT += dt) > 4) S.run = null;
      return true;
    },
    dmg(m, S) { if (S.wind > 0) { S.note = 'Schwachstelle!'; return 2; } return 0.8; },
    over(m, S, g, X, Y, top) { // Aufziehschlüssel dreht sich
      if (!(S.wind > 0)) return; const f = ((m.t * 8) | 0) % 2, x = Math.round(X - m.dir * 10), y = Math.round(top + 14);
      box(g, x - 1, y, 2, 6, '#c89a40'); if (f) { box(g, x - 4, y - 4, 8, 2, '#ffd34a'); box(g, x - 4, y - 4, 2, 4, '#ffd34a'); box(g, x + 2, y - 4, 2, 4, '#ffd34a'); } else box(g, x - 2, y - 5, 4, 5, '#ffd34a');
    },
  },
  shadowcat: { cour: 1,
    always(m, S) { const dark = G.L > 0 ? 0.85 : (G.dark || 0), torch = holdsTorch() && dP(m) < 4 ? 0.6 : 0; S.vis = Math.max(0.08, Math.min(1, 1.15 - dark * 1.3 + torch)); }, // im Schatten unsichtbar
    pre(m, S, dt) { // springt von Schatten zu Schatten
      if (!sees(m) || (S.hopT = (S.hopT ?? rnd(3, 6)) - dt) > 0) return false; S.hopT = rnd(4, 7);
      const p = G.player, a = Math.random() * 6.28, x = p.x + Math.cos(a) * 2.6, y = p.y + Math.sin(a) * 2.6;
      if (!freeAt(Math.floor(x), Math.floor(y))) return false;
      addDec('puff', x, y, { dur: 0.5, col: '#1a1230' }); tele(m, S, 'hop', 0.4, () => { addDec('puff', m.x, m.y, { dur: 0.5, col: '#1a1230' }); m.x = x; m.y = y; face(m, p.x); }); S.tel.col = '#b6f'; return true;
    },
    look(m, S, L) { L.alpha = S.vis ?? 0.78; },
  },
  crab: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      const p = G.player, d = dP(m);
      if (S.bur) { if (d < 3) { S.bur = 0; G.fx.push(new Bits(m.x, m.y, ['#e8cf8a', '#c8a860'], 8)); } else return true; } // im Strand eingegraben
      if (!sees(m)) { if (G.L === 0 && Math.random() < dt * 0.05 && /Sand/.test(block(getF(G.L, Math.floor(m.x), Math.floor(m.y)))?.n || '')) S.bur = 1; return false; }
      if (d < 1.2 && S.cd <= 0) { S.cd = 1.5; tele(m, S, 'pinch', 0.3, () => hurtNear(m, 1.3, 1)); S.tel.track = 1; return true; }
      if (d > 1) { // läuft seitwärts
        if ((S.sideT = (S.sideT || 0) - dt) <= 0) { S.sideT = rnd(0.8, 1.4); S.sideS = -(S.sideS || 1); }
        const a = aim(m) + S.sideS * (d > 2 ? 1.1 : 0.4); if (!m.walk(G, Math.cos(a) * spdOf(m), Math.sin(a) * spdOf(m), dt)) S.sideS = -S.sideS;
      }
      face(m, p.x); return true;
    },
    dmg(m, S, o) { S.bur = 0; if (sideOf(m, o) === 'front') { S.note = 'Schere'; return 0.4; } return 1; },
    look(m, S, L) { if (S.bur) L.hide = 1; },
    over(m, S, g, X, Y) { if (!S.bur) return; box(g, X - 7, Y - 2, 14, 3, '#d9bd78'); box(g, X - 4, Y - 6, 2, 4, '#c0503a'); box(g, X + 2, Y - 6, 2, 4, '#c0503a'); box(g, X - 4, Y - 7, 2, 2, '#1a1230'); box(g, X + 2, Y - 7, 2, 2, '#1a1230'); },
  },
  jelly: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      const d = dP(m);
      if ((S.zap = (S.zap || 0) - dt) <= 0 && d < 0.75) { S.zap = 1; G.hurtPlayer(Math.max(1, Math.round(m.atk * 0.5)), m, 2); } // Berührung lädt elektrisch
      if (!sees(m)) return false;
      if (d < 3 && S.cd <= 0) { S.cd = 3.2; G.fx.push(new PixRing(m.x, m.y, 2, '#f9f', 0.8, m)); tele(m, S, 'pulse', 0.8, () => { G.fx.push(new PixRing(m.x, m.y, 2, '#fff', 0.3)); hurtNear(m, 2, 1, 2); sfx('bolt'); }); S.tel.col = '#f9f'; return true; }
      walkTo(m, G.player.x + Math.sin(m.t) * 1.2, G.player.y, spdOf(m) * 0.45, dt); return true; // treibt
    },
    over(m, S, g, X, Y, top) { if (S.tel?.kind === 'pulse' && ((m.t * 10) | 0) % 2) { box(g, X - 8, top + 8, 16, 2, '#ffd0ff'); box(g, X - 6, top + 22, 12, 2, '#ffd0ff'); } },
  },
  harpy: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      if (!sees(m)) return false; const p = G.player;
      if (S.dive > 0) { S.dive -= dt; return true; }
      if (S.cd <= 0) {
        S.cd = rnd(2.4, 3.2);
        if ((S.n = (S.n || 0) + 1) % 2) { // Sturzflug: der Schatten am Boden warnt
          addDec('shadow', p.x, p.y, { dur: 0.85, end: d => { leap(m, S, d.px, d.py, 0.25, -6, () => { hurtNear(m, 0.9, 1.2); G.fx.push(new Bits(m.x, m.y - 0.3, ['#cdf', '#fff'], 6)); }); } });
          S.dive = 0.9; voice('squawk', 0.8); return true;
        }
        tele(m, S, 'feathers', 0.4, () => { for (const o of [-0.25, 0, 0.25]) shot(m, aim(m) + o, 'feather', 0.6); sfx('shoot'); }); S.tel.track = 1; return true; // Federhagel
      }
      S.ca = (S.ca ?? 0) + dt * 0.8; walkTo(m, p.x + Math.cos(S.ca) * 4, p.y + Math.sin(S.ca) * 3, spdOf(m) * 1.1, dt); face(m, p.x); return true; // kreist
    },
  },
  ram: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) {
      if (S.daze > 0) { S.daze -= dt; return true; }
      if (S.ch) { // rammt geradeaus; an der Wand ist er benommen
        const C = S.ch; C.t -= dt;
        if (!m.walk(G, C.vx * spdOf(m) * 2.8, C.vy * spdOf(m) * 2.8, dt)) { S.ch = null; S.daze = 2; S.cd = 2.2; sfx('break'); G.fx.push(new Bits(m.x, m.y - 0.4, ['#998', '#ffd'], 8)); say(m, 'benommen'); return true; }
        if (!C.hit && dP(m) < 0.9) { C.hit = 1; hurtNear(m, 1, 1.3); pushFrom(m.x, m.y, 10, 0.25); }
        if (C.t <= 0) { S.ch = null; S.cd = 2.2; } return true;
      }
      if (!sees(m)) return false;
      if (dP(m) < 6 && S.cd <= 0) { tele(m, S, 'paw', 0.75, () => { const a = aim(m); S.ch = { vx: Math.cos(a), vy: Math.sin(a), t: 0.9, hit: 0 }; }); S.tel.track = 1; return true; } // scharrt
      walkTo(m, G.player.x, G.player.y, spdOf(m) * 0.6, dt); face(m, G.player.x); return true;
    },
    dmg(m, S) { if (S.daze > 0) { S.note = 'benommen'; return 1.5; } return 1; },
    over(m, S, g, X, Y, top) {
      if (S.tel?.kind === 'paw' && ((m.t * 8) | 0) % 2) { box(g, X - m.dir * 8, Y - 2, 2, 2, '#b8a888'); box(g, X - m.dir * 12, Y - 4, 2, 2, '#c8b898'); }
      if (S.daze > 0) for (let i = 0; i < 3; i++) { const a = m.t * 4 + i * 2.1; box(g, Math.round(X + Math.cos(a) * 8), Math.round(top + 2 + Math.sin(a) * 3), 2, 2, '#ffe680'); }
    },
  },
  necro: { cour: 1,
    always(m, S, dt) { if ((S.mT = (S.mT || 0) - dt) <= 0) { S.mT = 0.5; S.minions = near(m, 7, o => o.kind === 'skeleton').length; } },
    pre(m, S, dt) {
      if (!sees(m)) return false;
      if (S.minions < 2 && (S.sumT = (S.sumT ?? 3) - dt) <= 0) {
        S.sumT = 9; G.fx.push(new PixRing(m.x, m.y, 1.2, '#b6f', 0.9));
        tele(m, S, 'summon', 0.9, () => { const a = Math.random() * 6.28; quiet('skeleton', m.x + Math.cos(a) * 1.2, m.y + Math.sin(a) * 1.2, m.lv); G.fx.push(new Bits(m.x + Math.cos(a) * 1.2, m.y + Math.sin(a) * 1.2, ['#e8e0c8', '#b6f'], 8)); });
        S.tel.col = '#b6f'; return true;
      }
      return false;
    },
    dmg(m, S) { if (S.minions > 0) { S.note = 'Knochenschild'; return 0.3; } return 1; }, // zerfällt, wenn die Skelette fallen
    over(m, S, g, X, Y) { const n = Math.min(4, S.minions || 0); for (let i = 0; i < n; i++) { const a = m.t * 2 + i / n * 6.283, x = Math.round(X + Math.cos(a) * 14), y = Math.round(Y - 18 + Math.sin(a) * 6); box(g, x - 3, y, 6, 2, '#e8e0c8'); box(g, x - 4, y - 1, 2, 4, '#e8e0c8'); box(g, x + 2, y - 1, 2, 4, '#e8e0c8'); } },
  },
  brute: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) { // holt aus, Erdwelle (Ring vorher sichtbar)
      if (!sees(m)) return false; const d = dP(m);
      if (d < 2.4 && S.cd <= 0) { S.cd = 3; G.fx.push(new PixRing(m.x, m.y, 2.4, '#ff5050', 1.0, m)); tele(m, S, 'slam', 1.0, () => { sfx('break'); R.shake = Math.max(R.shake, 4); G.fx.push(new Bits(m.x, m.y, ['#998', '#776', '#cbb'], 16, { v: 2.2 })); if (hurtNear(m, 2.4, 1.1)) pushFrom(m.x, m.y, 9, 0.25); }); return true; }
      if (d > 1.2) walkTo(m, G.player.x, G.player.y, spdOf(m) * 0.75, dt); face(m, G.player.x); return true;
    },
    look(m, S, L) { if (S.tel?.kind === 'slam') { L.sy = 1.12; L.dy = -3; } },
  },
  runegolem: {
    always(m, S, dt) { S.rt = (S.rt || 0) + dt; S.rune = ((S.rt / 2.6) | 0) % 3; }, // Runen leuchten nacheinander
    dmg(m, S, o) { // nur die leuchtende Rune ist verwundbar: 0 = links, 1 = rechts, 2 = von oben/unten
      let ax = G.player.x; if (o.kb && (o.kb[0] || o.kb[1])) ax = m.x - o.kb[0];
      const s = ax < m.x - 0.3 ? 0 : ax > m.x + 0.3 ? 1 : 2; if (s === S.rune) { S.note = 'Rune!'; return 2; } S.block = 'Geblockt'; return 0;
    },
    over(m, S, g, X, Y) { const h = bodyH(m), off = ((m.t * 6) | 0) % 2; [[-14, 0.45], [14, 0.45], [0, 0.95]].forEach(([dx, k], i) => { const lit = i === S.rune, y = Math.round(Y - h * k); box(g, X + dx - 2, y - 2, 4, 4, lit ? (off ? '#bff6ff' : '#6cf') : '#2a4050'); if (lit) box(g, X + dx - 3, y - 3, 6, 1, 'rgba(160,240,255,.6)'); }); },
  },
  ratking: {
    always(m, S, dt) { if ((S.fT = (S.fT || 0) - dt) <= 0) { S.fT = 0.6; S.fol = near(m, 9, o => o.kind === 'bat').length; } },
    pre(m, S, dt) {
      if (!sees(m)) return false;
      if (S.fol < 3 && (S.sumT = (S.sumT ?? 2) - dt) <= 0) { S.sumT = 7; tele(m, S, 'call', 0.6, () => { quiet('bat', m.x + rnd(-1, 1), m.y + rnd(-1, 1), m.lv); voice('chitter', 0.8); }); return true; } // ruft Gefolge
      if (!S.fol && m.hp < m.max * 0.7) { walkFrom(m, G.player.x, G.player.y, spdOf(m) * 1.1, dt); return true; } // allein: flieht
      return false;
    },
  },
  lanternghost: {
    always(m, S, dt) { if (S.dim > 0) { S.dim -= dt; S.light = 0; S.atkK = 0.5; m.cd = Math.max(m.cd, 1); } else { S.light = 1; S.atkK = 1; } },
    pre(m, S, dt) { if (S.dim > 0) { walkFrom(m, G.player.x, G.player.y, spdOf(m) * 0.6, dt); return true; } return false; },
    dmg(m, S, o) { // Wasser oder ein gezielter Schlag löscht die Laterne: dann ist er schwach
      if (!(S.dim > 0) && (wetHit(o) || o.crit)) { S.dim = 8; say(m, 'Laterne erlischt', '#ffc86a'); G.fx.push(new Bits(m.x, m.y - 0.8, ['#555', '#888'], 6, { v: 0.6 })); }
      return S.dim > 0 ? 2 : 1;
    },
    look(m, S, L) { if (S.dim > 0) { L.alpha = 0.55; L.tint = '#202030'; L.tintA = 0.35; } },
  },
  banshee: {
    pre(m, S, dt) { // Klageschrei: stößt alles im Umkreis zurück
      if (!sees(m) || dP(m) > 4.5 || S.cd > 0) return false; S.cd = 4.5;
      tele(m, S, 'wail', 1.0, () => {
        voice('boo', 1); m.relT = 0.4; m.face = G.player.x >= m.x ? 1 : -1; G.fx.push(new PixRing(m.x, m.y, 3.5, '#9ef', 0.4)); if (hurtNear(m, 3.5, 0.6, 2)) pushFrom(m.x, m.y, 12, 0.3);
        for (const o of near(m, 3.5)) if (!o.boss) { const a = Math.atan2(o.y - m.y, o.x - m.x); o.kb = [Math.cos(a) * 6, Math.sin(a) * 6]; }
      });
      S.tel.col = '#9ef'; return true;
    },
    over(m, S, g, X, Y, top) {
      if (S.tel?.kind !== 'wail') return; const k = 1 - S.tel.t / S.tel.T; g.globalAlpha = 0.7; g.fillStyle = '#9ef';
      for (let r = 0; r < 3; r++) { const R = ((k * 3 + r) % 3) * 8 + 6; for (let i = -3; i <= 3; i++) { const a = i * 0.25; g.fillRect(Math.round(X + m.dir * (6 + Math.cos(a) * R)), Math.round(top + 16 + Math.sin(a) * R), 2, 2); } }
      g.globalAlpha = 1;
    },
  },
  poltergeist: {
    always(m) { m.cd = 5; },
    pre(m, S, dt) { // lässt lose Dinge schweben und wirft sie
      if (!sees(m) || S.cd > 0) return false; S.cd = 3.2;
      const t = findTile(m.x, m.y, 4, (x, y) => { const b = getB(G.L, x, y), k = DECOKIND[b]; return b && (k === 'f' || k === 'd') && PROPCELL[b] && !isTreeAt(x, y); });
      const img = t ? propImg(getB(G.L, t[0], t[1])) : ['decor1', 2], lx = t ? t[0] + 0.5 : m.x + rnd(-1, 1), ly = t ? t[1] + 0.6 : m.y + rnd(-1, 1);
      S.lift = { img, x: lx, y: ly };
      tele(m, S, 'lift', 0.8, () => {
        const p = G.player, s = new Thrown({ x: lx, y: ly - 0.6, a: Math.atan2(p.y - ly, p.x - lx), kind: 'rock', friendly: false, dmg: Math.max(1, Math.round(m.atk * 0.8)), src: m, img, spd: 6.5 });
        s.el = null; G.shots.push(s); S.lift = null; sfx('swing'); m.relT = 0.3; m.face = p.x >= m.x ? 1 : -1;
      });
      S.tel.col = '#b6f'; return true;
    },
    over(m, S, g, X, Y, top, ox, oy) {
      const L = S.lift; if (!L || !S.tel) return; const k = 1 - S.tel.t / S.tel.T, x = L.x * TS - ox + Math.sin(m.t * 20) * 1.5, y = L.y * TS - oy - k * 18;
      drawCell(g, L.img[0], L.img[1], x, y, { scale: 0.42, alpha: 0.9 }); box(g, Math.round(x - 3), Math.round(y + 2), 6, 1, 'rgba(182,102,255,.7)');
    },
  },
  candleghost: {
    always(m, S) { const dark = G.L > 0 || (G.dark || 0) > 0.5; if (S.out > 0) { S.light = 0; S.atkK = 0.5; S.spd = 1; } else { S.light = 1; S.atkK = dark ? 1.3 : 1; S.spd = dark ? 1.15 : 1; } }, // im Dunkeln stärker
    pre(m, S, dt) { if (S.out > 0) { S.out -= dt; walkFrom(m, G.player.x, G.player.y, spdOf(m) * 0.8, dt); return true; } return false; },
    dmg(m, S, o) { if (wetHit(o) && !(S.out > 0)) { S.out = 10; say(m, 'Gelöscht', '#8fd8ff'); G.fx.push(new Bits(m.x, m.y - 1, ['#888', '#bbb'], 6, { v: 0.6 })); } return S.out > 0 ? 2 : 1; },
    look(m, S, L) { if (S.out > 0) { L.alpha = 0.6; L.tint = '#203040'; L.tintA = 0.3; } },
  },
  ghostknight: {
    pre(m, S, dt) { // durchscheinend: nur direkt nach seinem eigenen Angriff verwundbar
      if (S.open > 0) { S.open -= dt; return true; }
      if (!sees(m)) return false; const d = dP(m);
      if (d < 1.4 && S.cd <= 0) { S.cd = 2; tele(m, S, 'swing', 0.5, () => { hurtNear(m, 1.5, 1); sfx('swing'); S.open = 1.6; m.relT = 0.3; m.face = G.player.x >= m.x ? 1 : -1; }); S.tel.track = 1; S.tel.col = '#7ff'; return true; }
      if (d > 1) walkTo(m, G.player.x, G.player.y, spdOf(m), dt); face(m, G.player.x); return true;
    },
    dmg(m, S) { if (S.open > 0) return 1.3; S.block = 'durchscheinend'; return 0; },
    look(m, S, L) { L.alpha = S.open > 0 ? 0.95 : 0.42; },
  },
  scarecrowm: {
    init(m, S) { S.dorm = G.L === 0 ? 1 : 0; S.crow = S.dorm; },
    pre(m, S, dt) { // steht reglos, eine Krähe sitzt auf ihm; erst wenn man vorbeigeht, dreht er den Kopf
      if (!S.dorm) return false; const d = dP(m);
      if (d < 3.2 && !G.player.dead) { S.turn = (S.turn || 0) + dt; face(m, G.player.x); if (S.turn > 1.3) wakeScare(m, S); } else S.turn = Math.max(0, (S.turn || 0) - dt);
      return true;
    },
    dmg(m, S) { if (S.dorm) wakeScare(m, S); return 1; },
    look(m, S, L) { if (S.dorm) { L.still = 1; if (!(S.turn > 0)) L.flip = false; } },
    over(m, S, g, X, Y) { if (S.crow) drawCell(g, 'animals3', 3 * 4 + 2, X + 2, Y - bodyH(m) + 4, { scale: 0.26, flip: Math.sin(m.t * 0.7) > 0.6 }); },
  },
  ghostcat: {
    pre(m, S, dt) { // folgt ein Stück und verschwindet, wenn man sich umdreht
      const p = G.player, d = dP(m); if (d > 8) return false;
      const [fx, fy] = p.facing(), vx = (m.x - p.x) / (d || 1), vy = (m.y - p.y) / (d || 1);
      if (fx * vx + fy * vy > 0.6 && d < 6) { S.seen = (S.seen || 0) + dt; if (S.seen > 0.3) { addDec('puff', m.x, m.y, { dur: 0.6, col: '#c9f' }); gone(m, S); return true; } } else S.seen = 0;
      const tx = p.x - fx * 2.3, ty = p.y - fy * 2.3; if (dist(m.x, m.y, tx, ty) > 0.5) walkTo(m, tx, ty, spdOf(m) * 0.75, dt); face(m, p.x); return true;
    },
  },
};
