// ---------- Kürbisgeist: der freundliche Geist aus dem Mystischen Wald (nach BlockCraft ghost.js) ----------
// Er schwebt, ist neugierig aber scheu, spielt, wenn man stehen bleibt (winken, jonglieren, Pirouette, Kuckuck-Buh),
// schleicht sich ab und zu halb durchsichtig von hinten an und ruft „Buuuh!“ – dreht man sich vorher um, ist er ertappt.
// Er tut nie weh. Essen macht ihn froh (Geschenk aus dem Wald), sein Lieblingsessen zählt doppelt. Bei voller Freundschaft
// wird er Begleiter: folgt überall hin (auch in Höhlen und Dimensionen), bringt Geschenke, tröstet bei Schaden, kommt nach
// einem „Puff“ zurück. Nachts leuchtet er und es sind mehr Geister unterwegs. Gespeichert wird nur der Begleiter (G.flags.pg).
import { MOBS, Bits, Txt } from './entities.js';
import { DB, K, name } from './data.js';
import { dist } from './util.js';

let API = {}; // von game.js: { UI, isNight, R, heroStats, dropItem, sfx, voice }
export const pgInit = a => { API = a; };

// ---------------------------------------------------------------- Bild: Atlas in doppelter Auflösung
// Köpfe vorn/Seite/hinten/Buh je 40×32, Körper 24×24 (x 160), Hand 12×12 (x 184). Grundformen wie im Hauptspiel (1 Pixel = 2×2),
// dazu feine Kanten-Lichter, weiche Schattenkante und glänzende Augen im feinen Raster.
function mkAtlas(tint) {
  const cv = document.createElement('canvas'); cv.width = 200; cv.height = 32; const c = cv.getContext('2d'); let ox = 0;
  const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x * 2, y * 2, w * 2, h * 2); };
  const f = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x, y, w, h); };
  const O = '#a3400f', P = '#f08a24', Pl = '#ffad55', Pd = '#d4650f', Pdd = '#b8530c', St = '#7a5230', Std = '#5e3d22', Lf = '#6cc040', Ll = '#9be06a', Ld = '#3f8a2a', Y = '#ffd24a', Yl = '#fff6c0', Ck = '#ff9bb5';
  const head = (n, ridge, face) => {
    ox = n * 40; r(9, 0, 2, 5, St); f(20, 0, 2, 10, Std); r(4, 1, 5, 2, Lf); f(8, 2, 8, 1, Ll); r(5, 3, 3, 1, Ld); r(11, 1, 5, 2, Lf); f(22, 2, 8, 1, Ll); r(12, 3, 3, 1, Ld); r(15, 0, 2, 1, Lf);
    r(1, 4, 18, 12, O); r(2, 5, 16, 10, P); for (const x of ridge) { r(x, 5, 1, 10, Pd); f(x * 2 + 2, 10, 1, 18, Pdd); }
    r(3, 6, 2, 3, Pl); f(4, 10, 32, 1, Pl); f(4, 10, 1, 14, Pl); r(2, 13, 16, 2, Pd); f(4, 29, 32, 1, Pdd); face();
  };
  const eye = (x, y, w, h) => { r(x, y, w, h, Y); f(x * 2 + 1, y * 2 + 1, 3, 3, Yl); f(x * 2 + w * 2 - 2, y * 2 + h * 2 - 2, 1, 1, Yl); };
  head(0, [6, 13], () => { eye(4, 8, 4, 3); eye(12, 8, 4, 3); r(8, 12, 4, 1, Y); r(7, 11, 1, 1, Y); r(12, 11, 1, 1, Y); r(3, 11, 2, 1, Ck); r(15, 11, 2, 1, Ck); });
  head(1, [8, 12], () => { eye(14, 8, 3, 3); r(14, 12, 3, 1, Y); r(17, 11, 1, 1, Y); r(13, 11, 2, 1, Ck); });
  head(2, [6, 10, 14], () => {});
  head(3, [6, 13], () => { r(3, 7, 5, 4, Y); r(4, 7, 3, 3, Yl); r(12, 7, 5, 4, Y); r(13, 7, 3, 3, Yl); r(7, 11, 6, 4, Y); r(8, 12, 4, 2, '#c2410c'); f(17, 24, 6, 1, '#8f2a08'); r(3, 12, 2, 1, Ck); r(15, 12, 2, 1, Ck); });
  ox = 160; const BO = '#8f7bc4', B = '#d8ccf7', Bl = '#f3eeff', Bs = '#b9a6e8';
  r(2, 0, 8, 6, BO); r(3, 0, 6, 5, B); r(4, 1, 2, 2, Bl); f(7, 1, 1, 6, Bl); r(3, 4, 6, 1, Bs); r(0, 1, 3, 3, BO); r(1, 2, 1, 1, B); r(9, 1, 3, 3, BO); r(10, 2, 1, 1, B);
  r(3, 6, 6, 2, BO); r(4, 6, 4, 1, Bs); r(4, 8, 4, 2, '#ff8a30'); r(5, 8, 2, 3, '#ffd060'); f(11, 17, 1, 3, '#fff6c0'); r(5, 11, 2, 1, '#ff8a30');
  ox = 184; r(1, 0, 4, 6, '#d86fa0'); r(0, 1, 6, 4, '#d86fa0'); r(1, 1, 4, 4, '#ffb3d6'); r(1, 1, 2, 2, '#ffe6f2'); f(3, 3, 1, 1, '#fff');
  if (tint) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = tint; c.fillRect(0, 0, 200, 32); }
  return cv;
}
let ATL = null, ATLR = null;
const atlas = red => { if (!ATL) { ATL = mkAtlas(); ATLR = mkAtlas('rgba(255,70,70,.65)'); } return red ? ATLR : ATL; };

// ---------------------------------------------------------------- Effekte: Pixel-Herzen
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
export function drawHeart(g, X, Y, col = '#ff6f9a', hi = '#ffd0e0') { for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) if (HEART[y][x] === '#') { g.fillStyle = y === 1 && x === 1 ? hi : col; g.fillRect(Math.round(X) + x - 3, Math.round(Y) + y - 3, 1, 1); } }
class Heart {
  constructor(x, y) { Object.assign(this, { x: x + (Math.random() - 0.5) * 0.6, y, z: 0.9 + Math.random() * 0.4, vx: (Math.random() - 0.5) * 0.5, t: 0, dur: 1 + Math.random() * 0.6 }); }
  update(dt) { this.t += dt; this.z += dt * 0.9; this.x += this.vx * dt; return this.t < this.dur; }
  draw(g, ox, oy) { const a = 1 - this.t / this.dur; g.globalAlpha = Math.min(1, a * 2.5); drawHeart(g, this.x * 32 - ox, (this.y - this.z) * 32 - oy); g.globalAlpha = 1; }
}
const SPARK = ['#ffb8e0', '#b8d8ff', '#fff0a0', '#d8c0ff'];
const burst = (G, m, n, heart) => { if (heart) for (let i = 0; i < n; i++) G.fxTop.push(new Heart(m.x, m.y)); else G.fx.push(new Bits(m.x, m.y - 0.9, SPARK, n, { v: 0.8, up: 0.6, g: -1.2, dur: 0.9, s: 2 })); };

// ---------------------------------------------------------------- Daten
const ANIM = { wave: 1.6, juggle: 2.4, shy: 1.6, spin: 1.2, peek: 3.2, scare: 1.3, hurt: 0.5, death: 0.9, spawn: 0.7 };
const FAVS = ['berries', 'apple', 'bread', 'cooked_pig', 'cooked_cow', 'cooked_mutton', 'cake', 'pumpkin_pie'];
const GIFTS = [['berries', 2, 5, 3], [135, 1, 2, 2], [143, 1, 3, 3], [110, 1, 2, 2], [117, 1, 2, 2], [121, 1, 3, 2], ['apple', 1, 2, 2], ['coal', 1, 3, 1], ['copper_ingot', 1, 1, 0.4], ['starshard', 1, 1, 0.25]];
const has = k => DB.I.has(String(K(k))) || DB.B.has(K(k)) || !!DB.food[K(k)];
const hearts = g => { const n = Math.round(g.fr * 5); return '♥'.repeat(n) + '♡'.repeat(5 - n); };
const pet = G => G.mobs.find(m => m.kind === 'pumpghost' && m.g?.pet);
const looksAt = (p, m, lim) => { const [fx, fy] = p.facing(), dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1; return (fx * dx + fy * dy) / d > lim; };
function play(m, n) { m.g.an = { n, t: 0, len: ANIM[n] || 1 }; if (n === 'spin' || n === 'shy' || n === 'wave') API.voice?.('giggle', 0.55); if (n === 'scare') API.voice?.('boo', 1); }

function init(m) {
  const fl = m.pgLoad; m.g = { st: 'spawn', an: null, bt: Math.random() * 4, op: 0, opT: 1, fr: fl?.fr || 0, pet: !!fl, fav: fl?.fav || FAVS.filter(has)[(Math.random() * FAVS.filter(has).length) | 0] || 'berries',
    scareT: (fl ? 70 : 25) + Math.random() * 40, idleT: 4 + Math.random() * 6, stare: 0, giftT: 0, giftCD: 240 + Math.random() * 160, treatCD: 0, petCD: 0, comfCD: 0, comfT: 0,
    hpSum: -1, side: Math.random() < 0.5 ? -1 : 1, vx: 0, vy: 0, fx: 0, fy: 1, hT: 0, wt: 0 };
  m.hx = m.x; m.hy = m.y; m.max = m.hp = 40; play(m, 'spawn');
}

// ---------------------------------------------------------------- Verhalten
function upd(m, G, dt) {
  if (!m.g) init(m); const g = m.g, p = G.player; m.t += dt; g.bt += dt; m.flash = Math.max(0, m.flash - dt); g.hT -= dt;
  g.treatCD -= dt; g.petCD -= dt; g.comfCD -= dt;
  if (g.an) { g.an.t += dt; if (g.an.t >= g.an.len) { if (g.an.n === 'death') { m.gone = true; G.mobs.splice(G.mobs.indexOf(m), 1); return; } g.an = null; } }
  if (g.st === 'die') return;
  g.op += (g.opT - g.op) * Math.min(1, dt * 3);
  const d = dist(m.x, m.y, p.x, p.y), still = !p.moving, look = looksAt(p, m, 0.55) && d < 9, idle = !g.an;
  const it = G.inv[G.sel], lure = !g.pet && it && K(it.k) === K(g.fav);
  if (g.pet && d > 14 && g.st !== 'stay') { const a = Math.random() * 6.28; m.x = p.x + Math.cos(a) * 2; m.y = p.y + Math.sin(a) * 1.5; play(m, 'spawn'); }
  // Geschenke & Trost (Begleiter)
  if (g.giftT > 0 && (g.giftT -= dt) <= 0) { gift(m, G); if (g.gift2) { g.gift2 = false; g.giftT = 0.8; } }
  if (g.pet && (g.giftCD -= dt) <= 0) { g.giftCD = 240 + Math.random() * 160; gift(m, G); API.UI.toast?.('Dein Kürbisgeist hat dir etwas mitgebracht!'); }
  if (g.pet) { const hs = G.party.reduce((a, P) => a + P.hp, 0); if (g.hpSum >= 0 && hs < g.hpSum - 0.5 && g.comfCD <= 0 && !G.dead) { g.comfCD = 90; g.comfT = 1.5; burst(G, m, 5, true); } g.hpSum = hs;
    if (g.comfT > 0 && (g.comfT -= dt) <= 0) { const P = G.party[G.act], S = API.heroStats(P); if (P.hp > 0) { P.hp = Math.min(S.max, P.hp + S.max * 0.15); G.fx.push(new Txt(p.x, p.y - 1.4, '+' + Math.round(S.max * 0.15), '#ff9bc8')); burst(G, p, 6, true); API.sfx('heal'); API.UI.toast?.('Dein Kürbisgeist tröstet dich.'); API.UI.refresh?.(); } } }
  let tx = m.x, ty = m.y, sp = 2.4;
  const anchor = () => { // Begleiter: beim Laufen seitlich voraus, im Stand fester Platz neben dir
    const [fx, fy] = p.facing();
    if (p.moving) { g.px = p.x + fx * 1.0 - fy * g.side * 1.4; g.py = p.y + fy * 0.8 + fx * g.side * 1.0; }
    else { const e = g.px === undefined ? 99 : dist(g.px, g.py, p.x, p.y); if (e > 4 || e < 1) { const a = Math.atan2(m.y - p.y, m.x - p.x); g.px = p.x + Math.cos(a) * 1.8; g.py = p.y + Math.sin(a) * 1.4; } }
    tx = g.px; ty = g.py;
  };
  switch (g.st) {
    case 'spawn': if (!g.an) g.st = g.pet ? 'follow' : 'wander'; break;
    case 'stay': tx = g.sx + Math.sin(m.t * 0.4) * 1.1; ty = g.sy + Math.cos(m.t * 0.3) * 0.8; sp = 1.2;
      if (d < 7 && still && idle && (g.idleT -= dt) <= 0) { g.idleT = 7 + Math.random() * 9; play(m, Math.random() < 0.5 ? 'wave' : 'juggle'); } break;
    case 'wander': if (d < (lure ? 12 : 8) || g.pet) { g.st = 'follow'; g.px = undefined; API.voice?.('giggle', 0.35); break; }
      if ((g.wt -= dt) <= 0) { g.wt = 3 + Math.random() * 4; g.wx = m.hx + (Math.random() - 0.5) * 8; g.wy = m.hy + (Math.random() - 0.5) * 6; } tx = g.wx ?? m.x; ty = g.wy ?? m.y; sp = 1; break;
    case 'follow': {
      if (g.pet) { anchor(); sp = 5.5; }
      else { // wild: neugierig, aber auf Abstand und im eigenen Revier
        if (d > (lure ? 15 : 12) || dist(p.x, p.y, m.hx, m.hy) > 17) { g.st = 'wander'; g.px = undefined; if (d < 18 && idle) play(m, 'wave'); break; }
        const cd = lure ? 1.4 : 4.5 - 2.5 * g.fr, e = g.px === undefined ? 99 : dist(g.px, g.py, p.x, p.y);
        if (Math.abs(e - cd) > 1.2) { const a = Math.atan2(m.y - p.y, m.x - p.x); g.px = p.x + Math.cos(a) * cd; g.py = p.y + Math.sin(a) * cd * 0.8; }
        const hx = g.px - m.hx, hy = g.py - m.hy, hl = Math.hypot(hx, hy); if (hl > 9) { g.px = m.hx + hx / hl * 9; g.py = m.hy + hy / hl * 9; }
        tx = g.px; ty = g.py; sp = 3;
        // scheu: wer auf ihn zustürmt, verscheucht ihn (ab mehr Freundschaft nicht mehr)
        if (p.dashT > 0 && d < cd + 2.5 && g.fr < 0.6 && !lure && looksAt(p, m, 0.3)) { flee(m, p.x, p.y, 1.6, 0.6); play(m, 'shy'); if (!G.flags.pgShy) { G.flags.pgShy = 1; API.UI.toast?.('Langsam … der Kürbisgeist ist noch scheu.'); } break; }
      }
      if (!G.dead && (g.scareT -= dt) <= 0 && idle) { g.st = 'sneak'; g.sneakT = 0; g.ready = 0; g.opT = 0.22; break; }
      if (look && d < 3.4 && still) { g.stare += dt; if (g.stare > 1.6 && idle) { g.stare = -8; play(m, 'shy'); } } else g.stare = Math.min(0, g.stare + dt);
      if (still && idle && d < 6 && (g.idleT -= dt) <= 0) { g.idleT = 6 + Math.random() * 9; const r = Math.random(); play(m, look ? (r < 0.35 ? 'wave' : r < 0.6 ? 'juggle' : r < 0.8 ? 'spin' : 'peek') : (r < 0.45 ? 'juggle' : r < 0.75 ? 'spin' : 'wave')); }
      break;
    }
    case 'sneak': { // von hinten anschleichen
      const [fx, fy] = p.facing(); g.sneakT += dt; tx = p.x - fx * 1.5; ty = p.y - fy * 1.2 + 0.1; sp = 3.8;
      if (d < 8 && g.sneakT > 0.4 && looksAt(p, m, 0.5)) { g.st = 'follow'; g.opT = 1; play(m, 'shy'); g.scareT = 30 + Math.random() * 40; API.UI.toast?.('Ertappt! Der Kürbisgeist wollte dich erschrecken …'); break; }
      if (dist(tx, ty, m.x, m.y) < 0.5) { if ((g.ready += dt) > 0.7) { g.st = 'boo'; g.opT = 1; play(m, 'scare'); g.booT = 0.35; } } else g.ready = 0;
      if (g.sneakT > 14 || G.dead) { g.st = 'follow'; g.opT = 1; g.scareT = 20 + Math.random() * 30; } break;
    }
    case 'boo': { const [fx, fy] = p.facing(); tx = p.x - fx * 1.1; ty = p.y - fy * 0.9 + 0.1; sp = 1.5;
      if (g.booT > 0 && (g.booT -= dt) <= 0) { API.R.shake = Math.max(API.R.shake, 6); burst(G, m, 10); }
      if (!g.an) { g.st = 'follow'; play(m, 'spin'); g.scareT = (g.pet ? 70 : 45) + Math.random() * 60; API.UI.toast?.('Buuuh! Der Kürbisgeist hat dich erschreckt – und kichert.'); } break; }
    case 'flee': { const a = Math.atan2(m.y - g.ay, m.x - g.ax); tx = m.x + Math.cos(a) * 3; ty = m.y + Math.sin(a) * 3; sp = 5; if ((g.fleeT -= dt) <= 0) { g.st = g.pet ? 'follow' : 'wander'; if (!g.pet) { m.hx = m.x; m.hy = m.y; } g.opT = 1; } break; }
  }
  // mehrere Geister drängeln nicht auf denselben Platz
  for (const q of G.mobs) { if (q === m || q.kind !== 'pumpghost') continue; const ex = m.x - q.x, ey = m.y - q.y, e = Math.hypot(ex, ey); if (e > 1.2 || e < 1e-3) continue; tx += ex / e * (1.2 - e) * 2; ty += ey / e * (1.2 - e) * 2; }
  // weich steuern; ein Geist schwebt durch alles hindurch
  const dx = tx - m.x, dy = ty - m.y, dd = Math.hypot(dx, dy), want = Math.min(sp, dd * 2.2), k = Math.min(1, dt * 3.5);
  g.vx += ((dd > 1e-3 ? dx / dd * want : 0) - g.vx) * k; g.vy += ((dd > 1e-3 ? dy / dd * want : 0) - g.vy) * k;
  m.x += g.vx * dt; m.y += g.vy * dt;
  const spd = Math.hypot(g.vx, g.vy); m.amp = Math.min(1, spd / 2.5);
  // Blickrichtung: beim Fliegen in Flugrichtung, sonst zum Spieler
  let fx = p.x - m.x, fy = p.y - m.y; if (spd > 1.1 && g.st !== 'boo' && g.st !== 'sneak') { fx = g.vx; fy = g.vy; } const fl = Math.hypot(fx, fy) || 1; g.fx += (fx / fl - g.fx) * Math.min(1, dt * 6); g.fy += (fy / fl - g.fy) * Math.min(1, dt * 6);
  if (g.op > 0.5 && Math.random() < dt * (0.8 + spd)) burst(G, m, 1);
  if (g.pet && g.op > 0.5 && Math.random() < dt * 0.25) burst(G, m, 1, true);
}
function flee(m, ax, ay, t, op) { const g = m.g; g.st = 'flee'; g.fleeT = t; g.ax = ax; g.ay = ay; g.opT = op; }
function gift(m, G) {
  const L = GIFTS.filter(q => has(q[0])); let s = 0; for (const q of L) s += q[3]; let r = Math.random() * s, q = L[0]; for (const e of L) { if ((r -= e[3]) < 0) { q = e; break; } }
  if (!q) return; const n = q[1] + ((Math.random() * (q[2] - q[1] + 1)) | 0); API.dropItem(q[0], n, m.x, m.y + 0.2); API.sfx('coin'); burst(G, m, 8);
}

// ---------------------------------------------------------------- Treffer, Antippen, Füttern
function hit(m, dmg, o, G) {
  if (!m.g) init(m); const g = m.g; if (g.st === 'die' || g.st === 'spawn') return true;
  const d = Math.max(1, Math.round(dmg)); m.hp -= d; m.flash = 0.2; g.fr = Math.max(0, g.fr - 0.3); G.fx.push(new Txt(m.x, m.y - 1.6, d, '#ffffff')); API.sfx('hit');
  if (m.hp <= 0) { g.st = 'die'; g.opT = 1; play(m, 'death'); burst(G, m, 14); if (g.pet) { G.flags.pg = { fr: 1, fav: g.fav }; PG.backT = 30; API.UI.toast?.('Dein Kürbisgeist hat sich in Luft aufgelöst … er kommt gleich wieder.'); } return true; }
  play(m, 'hurt'); API.voice?.('squeak', 0.6); const p = G.player; flee(m, p.x, p.y, 2.5, 0.45); g.scareT = Math.max(g.scareT, 40); return true;
}
function label(m, G) { const it = G.inv[G.sel]; return it && DB.food[K(it.k)] ? 'Füttern' : m.g?.pet ? 'Begleiter' : 'Streicheln'; }
function touch(m, G) {
  if (!m.g) init(m); const g = m.g, it = G.inv[G.sel], k = it ? K(it.k) : null; if (g.st === 'die') return;
  g.hT = 3;
  if (k != null && DB.food[k]) {
    if (g.treatCD > 0) { if (!g.an) play(m, 'shy'); API.UI.toast?.('Der Kürbisgeist ist noch satt.'); return; }
    if (!G.creative) { it.n--; if (!it.n) G.inv[G.sel] = null; } API.UI.refresh?.(); API.sfx('eat');
    const fav = k === K(g.fav); g.treatCD = 20; g.fr = Math.min(1, g.fr + (fav ? 0.5 : /^cooked|bread|cake|pie/.test(String(k)) ? 0.3 : 0.2)); play(m, 'spin'); g.giftT = 1.6; g.gift2 = fav; g.stare = -8;
    burst(G, m, fav ? 12 : 6, true); API.UI.toast?.(fav ? 'Sein Lieblingsessen! Der Kürbisgeist strahlt · ' + hearts(g) : 'Der Kürbisgeist nimmt ' + name(k) + ' – er freut sich · ' + hearts(g));
    if (g.fr >= 1 && !g.pet && !pet(G)) { g.pet = true; g.st = 'follow'; G.flags.pg = { fr: 1, fav: g.fav }; setTimeout(() => { API.UI.banner?.('Neuer Begleiter', 'Der Kürbisgeist folgt dir jetzt überall hin.', null); API.sfx('levelup'); }, 1800); }
    return;
  }
  if (g.pet) { // Begleiter: warten lassen oder mitnehmen
    if (!g.an) play(m, 'wave');
    API.UI.dialog?.(null, ['Dein Kürbisgeist kichert und dreht sich im Kreis. Freundschaft ' + hearts(g) + ' · Lieblingsessen: ' + name(g.fav)],
      [{ t: g.st === 'stay' ? 'Folge mir' : 'Warte hier', f: () => { if (g.st === 'stay') { g.st = 'follow'; g.px = undefined; play(m, 'spin'); } else { g.st = 'stay'; g.sx = m.x; g.sy = m.y; play(m, 'wave'); } } }, { t: 'Tschüss', f: () => 0 }]);
    return;
  }
  if (g.petCD <= 0) { g.petCD = 4; if (!g.an) play(m, Math.random() < 0.6 ? 'wave' : 'spin'); if (g.fr < 0.5) g.fr = Math.min(0.5, g.fr + 0.02); burst(G, m, 2, true);
    if (!G.flags.pgTold) { G.flags.pgTold = 1; API.UI.toast?.('Gib dem Kürbisgeist etwas zu essen – er bedankt sich mit einem Geschenk.'); }
    else API.UI.toast?.('Kürbisgeist · Freundschaft ' + hearts(g) + (g.fr >= 0.25 ? ' · mag am liebsten ' + name(g.fav) : '')); }
}

// ---------------------------------------------------------------- Zeichnen
function draw(m, g0, ox, oy) {
  if (!m.g) return; const g = m.g, a = g.an, n = a ? a.n : '', t = a ? a.t : 0, len = a ? a.len : 1;
  const w = a ? (n === 'spawn' || n === 'death' ? 1 : Math.max(0, Math.min(1, t / 0.15, (len - t) / 0.25))) : 0, pk = Math.sin(Math.PI * Math.min(1, t / len));
  let bob = Math.sin(g.bt * 2.2) * 2, tilt = Math.sin(m.t * 3) * 0.06 * (m.amp || 0), sc = 1, sx = 0, hf = null, spin = 0;
  const L = [-17, -5 + Math.sin(g.bt * 2.2 + 1) * 1.5], R = [17, -5 + Math.sin(g.bt * 2.2 + 2) * 1.5]; L[1] -= 3 * (m.amp || 0); R[1] -= 3 * (m.amp || 0);
  const mix = (A, x, y) => { A[0] += (x - A[0]) * w; A[1] += (y - A[1]) * w; };
  if (n === 'wave') { mix(R, 19 + Math.sin(t * 12) * 4, -21); tilt -= 0.08 * w; }
  else if (n === 'juggle') { mix(L, -11 + Math.sin(t * 6) * 5, -10 - Math.abs(Math.sin(t * 6)) * 16); mix(R, 11 + Math.sin(t * 6 + 1.6) * 5, -10 - Math.abs(Math.cos(t * 6)) * 16); }
  else if (n === 'shy') { mix(L, -8, -22); mix(R, 8, -22); tilt += Math.sin(t * 3) * 0.12 * w; bob += 1.5 * w; }
  else if (n === 'spin') spin = Math.min(1, t / Math.min(len, 1.2)) * Math.PI * 4;
  else if (n === 'peek') { if (t < 2) { mix(L, -8, -22); mix(R, 8, -22); } else { sc += 0.3 * Math.sin(Math.PI * Math.min(1, (t - 2) / 1.2)); hf = 3; mix(L, -22, -26); mix(R, 22, -26); } }
  else if (n === 'scare') { sc += 0.3 * pk; hf = 3; mix(L, -8, -12); mix(R, 8, -12); }
  else if (n === 'hurt') { sx = Math.sin(t * 40) * 2 * w; tilt += 0.25 * w; }
  else if (n === 'death') { sc *= Math.max(0, 1 - t / len); spin = t * 8; tilt += t * 2; }
  else if (n === 'spawn') { const k = Math.min(1, t / len); sc *= k < 0.7 ? k / 0.7 * 1.15 : 1.15 - (k - 0.7) / 0.3 * 0.15; }
  // Ansicht aus der Blickrichtung (Drehen = Ansichten durchlaufen): vorn = schaut nach unten zur Kamera
  let ang = Math.atan2(g.fx, g.fy) + spin; ang = Math.atan2(Math.sin(ang), Math.cos(ang)); const ar = Math.abs(ang);
  const side = ar >= 0.7 && ar <= 2.4, back = ar > 2.4, f = hf != null && !side && !back ? hf : ar < 0.7 ? 0 : back ? 2 : 1, flip = side && ang < 0;
  const X = Math.round(m.x * 32 - ox + sx), Y = m.y * 32 - oy, S = 0.72 * sc, hov = 15 + bob, A = atlas(m.flash > 0);
  // Schatten am Boden
  g0.fillStyle = 'rgba(20,14,40,.2)'; g0.beginPath(); g0.ellipse(X, Y, 8 * Math.min(1, sc), 2.6, 0, 0, 7); g0.fill();
  g0.save(); g0.globalAlpha = g.op * (n === 'death' ? 1 : 1); g0.translate(X, Math.round(Y - hov)); g0.rotate(tilt); g0.scale(S, S);
  const hx = side ? 0.35 : 1, hand = (P, behind) => { if (behind !== !!((back) || (side && ((P === L) !== flip)))) return; g0.drawImage(A, 184, 0, 12, 12, Math.round(P[0] * hx - 6), Math.round(P[1] - 6), 12, 12); };
  hand(L, true); hand(R, true);
  g0.drawImage(A, 160, 0, 24, 24, -12, -12, 24, 24);
  g0.save(); g0.translate(0, -24 + Math.round(bob * 0.3)); if (flip) g0.scale(-1, 1); g0.drawImage(A, f * 40, 0, 40, 32, -20, -16, 40, 32); g0.restore();
  hand(L, false); hand(R, false);
  g0.restore();
  // Freundschaft kurz über dem Kopf zeigen
  if (g.hT > 0 && g.st !== 'die') { g0.globalAlpha = Math.min(1, g.hT); const n5 = Math.round(g.fr * 5); for (let i = 0; i < 5; i++) drawHeart(g0, X - 16 + i * 8, Y - hov - 46, i < n5 ? '#ff6f9a' : 'rgba(60,40,80,.55)', i < n5 ? '#ffd0e0' : 'rgba(60,40,80,.55)'); g0.globalAlpha = 1; }
}

// ---------------------------------------------------------------- Erscheinen, Begleiter, Speichern
export const PG = { backT: 0 };
export function pgTick(G, dt) {
  const p = G.player; if (!p || G.dead) return;
  if (PG.backT > 0) { PG.backT -= dt; if (PG.backT <= 0) { spawnNear(G, true); API.UI.toast?.('Dein Kürbisgeist ist wieder da!'); } return; }
  if (G.flags.pg && !pet(G)) spawnNear(G, false);
}
function spawnNear(G, back) {
  const p = G.player, a = Math.random() * 6.28, m = new (G.MobClass)('pumpghost', p.x + Math.cos(a) * 2.5, p.y + Math.sin(a) * 1.8, 1);
  m.pgLoad = G.flags.pg || { fr: 1, fav: 'berries' }; G.mobs.push(m);
}
// wilde Geister: höchstens 2 (nachts 3) in der Nähe
export const pgCanSpawn = G => !G.mobs.some(m => m.kind === 'pumpghost' && !m.g?.pet) || G.mobs.filter(m => m.kind === 'pumpghost' && !m.g?.pet).length < (API.isNight?.() ? 3 : 2);

MOBS.pumpghost = { n: 'Kürbisgeist', sheet: null, beh: 'passive', solo: 1, fly: 1, hp: 40, sc: 0.6, drops: [], light: '#ffb070', upd: (m, G, dt) => upd(m, G, dt), draw, hit, touch, label };
