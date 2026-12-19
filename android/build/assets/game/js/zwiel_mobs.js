// Zwiel-Wesen: sechs eigene, friedliche Wesen, die nur während Zwiel erscheinen – jedes nur in seiner Umgebung.
// Kein Kampf, keine Beute: man begegnet ihnen. Bilder: zwiel_wesen_art.js (Musterbogen tools/zwiel_wesen.html).
// Schwebling (Bäume, Höhlen) · Funkenzug (Wasser, Höhlen) · Scheuling (Wald, flieht durch Zerspringen) · Moosgänger (getarnt als Busch)
// Der Stille (offenes Land, weit weg, löst sich auf) · Formhüter (hütet Anomalien, äußerst selten).
import { G } from './game.js';
import { R } from './render.js';
import { TS, GKIND, spriteImg } from './art.js';
import { getF, getB, isTree, ID, walkable } from './world.js';
import * as W from './zwiel_wesen_art.js';
import { objInfo } from './data.js';
import { ZA } from './zwiel_audio.js';

// ---------------------------------------------------------------- Einstellungen
export const ZMC = {
  every: 3.5,                                           // Sekunden zwischen zwei Prüfungen, ob ein Wesen erscheint
  schweb: { max: 3, minK: 0.35, chance: 0.5 },          // häufig
  schwarm: { max: 1, minK: 0.4, chance: 0.35 },         // häufig, aber nur nahe Wasser / in Höhlen
  moos: { max: 2, minK: 0.5, chance: 0.25 },            // selten (braucht Büsche in der Nähe)
  scheu: { perEp: 0.6, minK: 0.6 },                     // selten: höchstens einer je Zwiel
  still: { perEp: 0.4, minK: 0.85 },                    // äußerst selten: höchstens einer je Zwiel
  hueter: { perEp: 0.22, minK: 0.9 },                   // äußerst selten: höchstens einer je Zwiel
  far: 26,                                              // weiter weg → verschwindet still
};
const TAU = Math.PI * 2, rnd = Math.random;
const inCave = () => G.L >= 1 && G.L <= 5;
const gk = (x, y) => GKIND[getF(G.L, Math.floor(x), Math.floor(y))];
const waterAt = (x, y) => getF(G.L, Math.floor(x), Math.floor(y)) === ID.water;
const free = (x, y) => walkable(G.L, Math.floor(x), Math.floor(y)) && !waterAt(x, y);
function treesNear(x, y, r) { let n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy; if (isTree(G.L, tx, ty) || objInfo(getB(G.L, tx, ty))?.deco === 't') n++; } return n; }
function waterNear(x, y, r) { for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) if (waterAt(x + dx, y + dy)) return true; return false; }
function bushNear(x, y, r) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const b = getB(G.L, Math.floor(x) + dx, Math.floor(y) + dy); if (b === ID.bush || b === ID.jbush) return b; } return 0; }
function ring(d0, d1, cond, tries = 16) { const p = G.player; for (let i = 0; i < tries; i++) { const a = rnd() * TAU, d = d0 + rnd() * (d1 - d0), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.8; if (cond(x, y)) return [Math.floor(x) + 0.5, Math.floor(y) + 0.5]; } return null; }
const onScreen = (x, y, m = 0) => Math.abs(x * TS - (R.ox + R.vw / 2)) < R.vw / 2 + m && Math.abs(y * TS - (R.oy + R.vh / 2)) < R.vh / 2 + m;
const dP = e => Math.hypot(e.x - G.player.x, e.y - G.player.y);
function blitFlip(g, img, X, Y, flip) { if (!flip) return g.drawImage(img, Math.round(X), Math.round(Y)); g.save(); g.translate(Math.round(X) + img.width, Math.round(Y)); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); }

// ---------------------------------------------------------------- Verwaltung
export const ZM = {
  list: [], parts: [], ep: -1, roll: {}, t: 0, k: 0, ctx: null, pv: [0, 0], pspd: 0,
  tick(dt, ctx) {
    this.ctx = ctx; const k = ctx.P.k, p = G.player; this.k = k;
    // Tempo der Figur (für Moosgänger und Stille)
    const sp = Math.hypot(p.x - this.pv[0], p.y - this.pv[1]) / Math.max(dt, 1e-3); this.pv = [p.x, p.y]; this.pspd += (Math.min(sp, 12) - this.pspd) * Math.min(1, dt * 4);
    if (ctx.Z.ep !== this.ep) { this.ep = ctx.Z.ep; this.roll = { scheu: rnd() < ZMC.scheu.perEp, still: rnd() < ZMC.still.perEp, hueter: rnd() < ZMC.hueter.perEp }; }
    if ((this.t -= dt) <= 0 && ctx.Z.st !== 'out') { this.t = ZMC.every * (0.6 + rnd() * 0.8); this.spawn(k, ctx); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i]; e.t += dt;
      if (ctx.Z.st === 'out' && !e.leaving) { e.leaving = 1; e.leaveAt = rnd() * 12; }
      if (e.leaving && e.t > 0 && (e.leaveAt -= dt) < 0) e.go = 1;
      e.a += ((e.go ? 0 : 1) - e.a) * Math.min(1, dt * (e.go ? 0.9 : 0.6));
      e.upd(dt);
      if ((e.go && e.a < 0.02) || dP(e) > ZMC.far) this.list.splice(i, 1);
    }
    for (let i = this.parts.length - 1; i >= 0; i--) { const q = this.parts[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * (q.drag || 0); q.vy = q.vy * (1 - dt * (q.drag || 0)) + (q.gy || 0) * dt; if (q.t > q.life) this.parts.splice(i, 1); }
    if (this.parts.length > 160) this.parts.splice(0, this.parts.length - 160);
  },
  n(kind) { let n = 0; for (const e of this.list) if (e.kind === kind) n++; return n; },
  spawn(k, ctx) {
    const cave = inCave(), surf = G.L === 0, on = ctx.Z.st === 'on';
    const C = ZMC, r = this.roll;
    if (k > C.schweb.minK && (surf || cave) && this.n('schweb') < C.schweb.max && rnd() < C.schweb.chance) { const s = ring(5, 12, (x, y) => cave ? free(x, y) : treesNear(x, y, 2) >= 2 && !waterAt(x, y)); if (s) this.list.push(new Schweb(s[0], s[1], cave)); }
    if (k > C.schwarm.minK && this.n('schwarm') < C.schwarm.max && rnd() < C.schwarm.chance) { const s = ring(6, 12, (x, y) => cave ? free(x, y) : surf && waterNear(x, y, 3)); if (s) this.list.push(new Schwarm(s[0], s[1])); }
    if (k > C.moos.minK && surf && this.n('moos') < C.moos.max && rnd() < C.moos.chance) { const s = ring(4, 9, (x, y) => free(x, y) && !getB(G.L, Math.floor(x), Math.floor(y)) && /grass|forest|jungle/.test(gk(x, y) || '') && bushNear(x, y, 3)); if (s) this.list.push(new Moos(s[0], s[1], bushNear(s[0], s[1], 3))); }
    if (on && k > C.scheu.minK && surf && r.scheu) { const s = ring(8, 12, (x, y) => free(x, y) && treesNear(x, y, 3) >= 2); if (s) { r.scheu = false; this.list.push(new Scheu(s[0], s[1])); } }
    if (on && k > C.still.minK && surf && r.still) { const s = ring(13, 17, (x, y) => free(x, y) && /grass|sand|desert|snow|path/.test(gk(x, y) || '') && treesNear(x, y, 3) === 0, 24); if (s) { r.still = false; this.list.push(new Still(s[0], s[1])); } }
    if (on && k > C.hueter.minK && (surf || cave) && r.hueter && ctx.Z.anoms.some(a => a.cls === 's')) { const s = ring(9, 13, (x, y) => free(x, y) && (cave || treesNear(x, y, 3) >= 1)); if (s) { r.hueter = false; this.list.push(new Hueter(s[0], s[1])); } }
  },
  ents(out, inV) { for (const e of this.list) if (inV(e.x, e.y, 60)) out.push(e); },
  lights(out, k) { for (const e of this.list) if (e.light) { const l = e.light(); if (l) { l[2] *= e.a * k; out.push(l); } } },
  emit(g, ox, oy, k) {
    for (const e of this.list) e.emit?.(g, ox, oy, e.a * k);
    for (const q of this.parts) { const a = Math.max(0, 1 - q.t / q.life) * (q.a ?? 1) * k; if (a < 0.03) continue; g.fillStyle = `rgba(${q.c[0]},${q.c[1]},${q.c[2]},${a})`; const s = q.s || 1; g.fillRect(Math.round(q.x * TS - ox), Math.round(q.y * TS - oy - (q.z || 0)), s, s); }
  },
  clear() { this.list.length = 0; this.parts.length = 0; this.ep = -1; },
  debug(kind) { const p = G.player, m = { schweb: Schweb, schwarm: Schwarm, moos: Moos, scheu: Scheu, still: Still, hueter: Hueter }[kind]; if (!m) return 'Arten: ' + Object.keys(ZMC).filter(k => typeof ZMC[k] === 'object').join(', ');
    const d = kind === 'still' ? 13 : kind === 'moos' ? 4 : 7, s = ring(d, d + 2, free, 40) || [p.x + d, p.y]; const e = new m(s[0], s[1], kind === 'moos' ? ID.bush : 0); e.a = 1; this.list.push(e); return kind + ' bei ' + s.map(v => v.toFixed(1)).join(','); },
};
const spark = (x, y, z, c, o = {}) => ZM.parts.push({ x, y, z, c, t: 0, life: 1, vx: 0, vy: 0, ...o });
const burst = (x, y, z, n, ux = 0, uy = 0) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = 0.6 + rnd() * 1.6; spark(x, y, z, rnd() < 0.5 ? W.WC.lime : rnd() < 0.5 ? W.WC.mint : W.WC.teal, { vx: Math.cos(a) * v + ux * 1.5, vy: Math.sin(a) * v * 0.7 + uy, life: 0.6 + rnd() * 0.7, drag: 2.5, s: rnd() < 0.3 ? 2 : 1 }); } };
// Treffer mit der Nahkampfwaffe: kein Schaden, kein Tod – jedes Wesen reagiert auf seine Art (flieht, zerspringt, löst sich auf)
function onSwing(px, py, ang, reach, arc) {
  for (const e of ZM.list) {
    if (e.go || e.a < 0.3 || !e.hit) continue;
    const dx = e.x - px, dy = e.y - 0.3 - py, d = Math.hypot(dx, dy); if (d > reach + 0.6) continue;
    let da = Math.abs(Math.atan2(dy, dx) - ang); if (da > Math.PI) da = TAU - da; if (da > arc && d > 0.7) continue;
    e.hit(dx / (d || 1), dy / (d || 1));
  }
}
(G.swingHooks ||= []).push(onSwing);

class Ent { constructor(kind, x, y) { this.kind = kind; this.x = x; this.y = y; this.t = 0; this.a = 0; } get A() { return this.a * Math.min(1, ZM.k * 1.6); } }

// ---------------------------------------------------------------- Schwebling: treibt in Pulszügen zwischen Bäumen, hält bei Anomalien inne
class Schweb extends Ent {
  constructor(x, y, cave) { super('schweb', x, y); this.cave = cave ? 1 : 0; this.z = 20 + rnd() * 14; this.h = rnd() * TAU; this.ph = rnd(); this.tx = x; this.ty = y; this.retT = 0; this.pause = 0; this.cd = 4; }
  hit(ux, uy) { if (this.fled) return; this.fled = 1; this.go = 1; this.fu = [ux, uy]; this.ph = 0; burst(this.x, this.y, this.z, 12, ux, uy); ZA.sfx('schweb'); }
  upd(dt) {
    this.ph = (this.ph + dt / 2.6) % 1; this.cd -= dt;
    if (this.fled) { this.ph = (this.ph + dt / 1.2) % 1; this.x += this.fu[0] * 2.6 * dt; this.y += this.fu[1] * 1.8 * dt; this.z += dt * 26; return; }
    if ((this.retT -= dt) <= 0) { this.retT = 6 + rnd() * 6; for (let i = 0; i < 8; i++) { const a = rnd() * TAU, d = 2 + rnd() * 5, x = this.x + Math.cos(a) * d, y = this.y + Math.sin(a) * d; if (this.cave ? free(x, y) : treesNear(x, y, 2) >= 1 && !waterAt(x, y)) { this.tx = x; this.ty = y; break; } } }
    const near = this.cd < 0 && ZM.ctx.Z.anoms.find(a => (a.cls === 's' || a.cls === 'm') && a.a > 0.5 && Math.hypot(a.x - this.x, a.y - this.y) < 2.2);
    if (near) { this.pause = 2.4; this.cd = 10 + rnd() * 8; ZM.ctx.wave(this.x, this.y, { v: 2.2, life: 1.6, col: 'mint' }); if (dP(this) < 9 && rnd() < 0.5) ZA.sfx('schweb'); }
    if (this.pause > 0) { this.pause -= dt; return; }
    const push = this.ph < 0.3 ? 1 : 0.18, want = Math.atan2(this.ty - this.y, this.tx - this.x);
    let dh = want - this.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.h += dh * dt * 0.6;
    this.x += Math.cos(this.h) * push * 0.75 * dt; this.y += Math.sin(this.h) * push * 0.55 * dt;
    this.z += ((this.ph < 0.3 ? 30 : 22) - this.z) * dt * 0.5;
  }
  get f() { return Math.floor(this.ph * W.SCHWEB_N) % W.SCHWEB_N; }
  draw(g, ox, oy) {
    const A = this.A; if (A < 0.02) return; const X = this.x * TS - ox, Y = this.y * TS - oy;
    W.pixShadow(g, X, Y, 6, 1, 0.16 * A);
    g.globalAlpha = A; g.drawImage(W.schwebImg(this.f, this.cave), Math.round(X - W.SCHWEB_CX), Math.round(Y - this.z - W.SCHWEB_CY)); g.globalAlpha = 1;
  }
  light() { return [this.x * TS, this.y * TS - this.z, 46 + (this.ph < 0.3 ? 10 : 0), this.cave ? '#7fe8ff' : '#9dffcf']; }
}

// ---------------------------------------------------------------- Funkenzug: Schwarm, der gemeinsam wendet und sich zu Figuren ordnet
const FORMS = ['kreis', 'dreieck', 'spirale', 'linie', 'doppelring'];
class Schwarm extends Ent {
  constructor(x, y) {
    super('schwarm', x, y); this.cx = x; this.cy = y; this.h = rnd() * TAU; this.mode = 'frei'; this.mt = 5 + rnd() * 4; this.form = 0; this.turnT = 2;
    this.m = Array.from({ length: 22 + ((rnd() * 8) | 0) }, (_, i) => ({ x: (rnd() - 0.5) * 50, y: (rnd() - 0.5) * 30, vx: 0, vy: 0, i, ph: rnd() * TAU }));
  }
  hit(ux, uy) { if (this.fled) return; this.fled = 1; this.go = 1; this.mode = 'frei'; this.h = Math.atan2(uy, ux); for (const q of this.m) { const a = rnd() * TAU; q.vx += Math.cos(a) * 90 + ux * 60; q.vy += Math.sin(a) * 60 + uy * 40; } ZA.sfx('turn'); }
  upd(dt) {
    const p = G.player, dp = dP(this);
    if (this.fled) { this.x += Math.cos(this.h) * 3 * dt; this.y += Math.sin(this.h) * 2 * dt; for (const q of this.m) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 1.5; q.vy *= 1 - dt * 1.5; } return; }
    // Zentrum: zieht Bögen, weicht der Figur im Bogen aus, bleibt in seiner Umgebung
    if ((this.turnT -= dt) < 0) { this.turnT = 2.5 + rnd() * 3; this.h += (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 1.4); if (dp < 12 && rnd() < 0.3) ZA.sfx('turn'); }
    if (dp < 3.5) { const a = Math.atan2(this.y - p.y, this.x - p.x) + 0.9; this.h += Math.atan2(Math.sin(a - this.h), Math.cos(a - this.h)) * dt * 3; }
    const v = this.mode === 'form' ? 0.25 : 1.2; let nx = this.x + Math.cos(this.h) * v * dt, ny = this.y + Math.sin(this.h) * v * 0.7 * dt;
    const home = inCave() ? free(nx, ny) || walkable(G.L, Math.floor(nx), Math.floor(ny)) : waterNear(nx, ny, 3);
    if (home) { this.x = nx; this.y = ny; } else this.h += Math.PI * 0.6;
    if ((this.mt -= dt) < 0) { if (this.mode === 'frei') { this.mode = 'form'; this.mt = 4.5 + rnd() * 2; this.form = (rnd() * FORMS.length) | 0; if (dp < 12) ZA.sfx('form'); } else { this.mode = 'frei'; this.mt = 6 + rnd() * 5; } }
    const n = this.m.length, T = this.t;
    for (const q of this.m) {
      const u = q.i / n; let tx, ty;
      if (this.mode === 'form') {
        const f = FORMS[this.form], a = u * TAU + T * 0.35;
        if (f === 'kreis') { tx = Math.cos(a) * 26; ty = Math.sin(a) * 18; }
        else if (f === 'dreieck') { const s = Math.floor(u * 3), w = (u * 3) % 1, P = [[0, -24], [24, 16], [-24, 16]], A = P[s], B = P[(s + 1) % 3]; tx = A[0] + (B[0] - A[0]) * w; ty = A[1] + (B[1] - A[1]) * w; }
        else if (f === 'spirale') { const r = 4 + u * 30; tx = Math.cos(u * 13 + T) * r; ty = Math.sin(u * 13 + T) * r * 0.7; }
        else if (f === 'linie') { tx = (u - 0.5) * 80; ty = Math.sin(u * 12 + T * 2) * 5; }
        else { const o = q.i % 2, r = o ? 14 : 28; tx = Math.cos(a * (o ? -1.6 : 1)) * r; ty = Math.sin(a * (o ? -1.6 : 1)) * r * 0.7; }
      } else { tx = Math.cos(T * 0.9 + u * 2.4) * 30 + Math.sin(T * 0.4 + q.ph) * 8; ty = Math.sin(T * 1.2 + u * 3.1) * 16; }
      q.vx += ((tx - q.x) * 3 - q.vx * 2.2) * dt; q.vy += ((ty - q.y) * 3 - q.vy * 2.2) * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
  }
  draw() {}
  emit(g, ox, oy, a) { if (a < 0.02) return; const X = this.x * TS - ox, Y = this.y * TS - oy - 26; for (const q of this.m) W.drawMote(g, X + q.x, Y + q.y, q.vx, q.vy, a * (0.75 + 0.25 * Math.sin(this.t * 5 + q.ph)), q.i % 5 === 0); }
  light() { return [this.x * TS, this.y * TS - 26, this.mode === 'form' ? 70 : 52, '#c6ff8a']; }
}

// ---------------------------------------------------------------- Scheuling: äst, lauscht, zerspringt bei Annäherung und setzt sich weiter weg neu zusammen
class Scheu extends Ent {
  constructor(x, y) { super('scheu', x, y); this.st = 'graze'; this.stT = 3; this.dir = rnd() < 0.5 ? 1 : -1; this.hops = 0; this.f = 0; this.ft = 0; this.wx = x; this.wy = y; this.frag = []; }
  upd(dt) {
    const dp = dP(this), p = G.player; this.stT -= dt; this.ft += dt;
    if ((this.st === 'graze' || this.st === 'look' || this.st === 'walk') && dp < 5) { this.st = 'flick'; this.stT = 0.6; this.dir = p.x > this.x ? 1 : -1; }
    if (this.st === 'graze') { this.f = Math.floor(this.ft * 2.5) % 2; if (this.stT < 0) { this.st = rnd() < 0.5 ? 'look' : 'walk'; this.stT = 1.5 + rnd() * 2; if (this.st === 'walk') { const a = rnd() * TAU; this.wx = this.x + Math.cos(a) * 2; this.wy = this.y + Math.sin(a) * 1.2; } } }
    else if (this.st === 'look') { this.f = Math.floor(this.ft * 1.5) % 2; if (dp < 8) this.dir = p.x > this.x ? 1 : -1; if (this.stT < 0) { this.st = 'graze'; this.stT = 2.5 + rnd() * 3; } }
    else if (this.st === 'walk') { this.f = Math.floor(this.ft * 7) % 4; const dx = this.wx - this.x, dy = this.wy - this.y, l = Math.hypot(dx, dy); if (l > 0.1 && free(this.x + dx / l * 0.3, this.y + dy / l * 0.3)) { this.x += dx / l * 0.8 * dt; this.y += dy / l * 0.8 * dt; this.dir = dx > 0 ? 1 : -1; } else this.stT = -1; if (this.stT < 0) { this.st = 'graze'; this.stT = 3 + rnd() * 3; } }
    else if (this.st === 'flick' && this.stT < 0) { this.shatter(); }
    else if (this.st === 'gone' && this.stT < 0) {
      if (this.hops >= 3) { this.go = 1; this.a = 0; return; }
      const a0 = Math.atan2(this.y - p.y, this.x - p.x); let ok = null;
      for (let i = 0; i < 20 && !ok; i++) { const a = a0 + (rnd() - 0.5) * 1.6, d = 8 + rnd() * 4, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.8; if (free(x, y) && treesNear(x, y, 3) >= 1) ok = [Math.floor(x) + 0.5, Math.floor(y) + 0.5]; }
      if (!ok) { this.go = 1; this.a = 0; return; }
      for (const q of this.frag) { q.sx = q.x; q.sy = q.y; q.ex = ok[0] + q.ox; q.ey = ok[1] + q.oy; }
      this.x = ok[0]; this.y = ok[1]; this.st = 'gather'; this.stT = 1.2;
    }
    else if (this.st === 'gather') { const e = 1 - Math.max(0, this.stT) / 1.2, s = e * e * (3 - 2 * e); for (const q of this.frag) { q.x = q.sx + (q.ex - q.sx) * s; q.y = q.sy + (q.ey - q.sy) * s - Math.sin(e * Math.PI) * 0.8; } if (this.stT < 0) { this.st = 'look'; this.stT = 2; this.frag.length = 0; this.dir = p.x > this.x ? 1 : -1; } }
    if (this.st === 'burst') { for (const q of this.frag) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 2.5; q.vy *= 1 - dt * 2.5; } if (this.stT < 0) { this.st = 'gone'; this.stT = 0.5; } }
  }
  hit() { if (['graze', 'look', 'walk', 'flick'].includes(this.st)) this.shatter(); }
  shatter() {
    this.st = 'burst'; this.stT = 1; this.hops++;
    this.frag = Array.from({ length: 14 }, () => { const ox = (rnd() - 0.5) * 0.9, oy = -(rnd() * 0.8), a = rnd() * TAU, v = 1.5 + rnd() * 2.5; return { x: this.x + ox, y: this.y + oy, ox, oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, c: rnd() < 0.5 ? W.WC.cL : W.WC.teal, s: rnd() < 0.4 ? 3 : 2 }; });
    if (dP(this) < 12) ZA.sfx('shatter');
  }
  draw(g, ox, oy) {
    const A = this.A; if (A < 0.02 || !['graze', 'look', 'walk', 'flick'].includes(this.st)) return;
    if (this.st === 'flick' && Math.floor(this.t * 20) % 2) return;
    const X = this.x * TS - ox, Y = this.y * TS - oy;
    W.pixShadow(g, X, Y, 11, 2, 0.28 * A);
    g.globalAlpha = A; blitFlip(g, W.scheuImg(this.st === 'flick' ? 'look' : this.st, this.f), X - W.SCHEU_W / 2, Y - W.SCHEU_FOOT, this.dir < 0); g.globalAlpha = 1;
  }
  emit(g, ox, oy, a) { if (!this.frag.length) return; for (const q of this.frag) { g.fillStyle = `rgba(${q.c[0]},${q.c[1]},${q.c[2]},${a * 0.95})`; const X = Math.round(q.x * TS - ox), Y = Math.round(q.y * TS - oy - 12); g.fillRect(X, Y, q.s, q.s - 1); g.fillRect(X, Y + q.s - 1, 1, 1); } }
  light() { return this.frag.length ? [this.x * TS, this.y * TS - 12, 40, '#9dffcf'] : [this.x * TS, this.y * TS - 18, 26, '#9dffcf']; }
}

// ---------------------------------------------------------------- Moosgänger: ein Busch – bis man still in seiner Nähe steht
class Moos extends Ent {
  constructor(x, y, bush) { super('moos', x, y); this.bush = bush || ID.bush; this.rev = 0; this.st = 'hide'; this.watch = 0; this.stT = 0; this.f = 0; this.blink = 0; this.look = 0; }
  upd(dt) {
    const dp = dP(this), p = G.player, calm = ZM.pspd < 1.2;
    if (this.st === 'hide') { this.rev = Math.max(0, this.rev - dt * 1.5); if (dp > 2 && dp < 6.5 && calm) this.watch += dt; else this.watch = Math.max(0, this.watch - dt * 2); if (this.watch > 1.8) { this.st = 'eyes'; this.stT = 2.2; } }
    else if (this.st === 'eyes') { this.rev = Math.min(0.38, this.rev + dt * 0.6); this.look = p.x > this.x ? 1 : p.x < this.x - 0.5 ? -1 : 0; if (!calm || dp < 1.8) { this.st = 'hide'; this.watch = -2; } else if ((this.stT -= dt) < 0) { this.st = 'walk'; const a = Math.atan2(this.y - p.y, this.x - p.x) + (rnd() - 0.5) * 1.2, d = 2 + rnd() * 2; this.wx = this.x + Math.cos(a) * d; this.wy = this.y + Math.sin(a) * d * 0.8; this.stT = 4; if (dp < 9) ZA.sfx('moos'); } }
    else if (this.st === 'walk') { this.rev = Math.min(1, this.rev + dt * (this.fast ? 4 : 1.2)); if (this.rev > 0.95) { const dx = this.wx - this.x, dy = this.wy - this.y, l = Math.hypot(dx, dy), v = this.fast ? 2.6 : 0.9; this.f = Math.floor(this.t * (this.fast ? 14 : 7)) % 4; if (l > 0.15 && free(this.x + dx / l * 0.4, this.y + dy / l * 0.4)) { this.x += dx / l * v * dt; this.y += dy / l * v * dt; this.look = dx > 0 ? 1 : -1; } else this.stT = -1; } if ((this.stT -= dt) < 0) { this.st = 'hide'; this.watch = -4; this.f = 0; this.fast = 0; } }
    if (this.blink > 0) this.blink -= dt; else if (rnd() < dt / 3) this.blink = 0.15;
  }
  hit(ux, uy) { if (this.fast) return; this.st = 'walk'; this.fast = 1; this.rev = Math.max(this.rev, 0.6); this.blink = 0; this.stT = 2.5; let ok = 0; for (let i = 0; i < 10 && !ok; i++) { const a = Math.atan2(uy, ux) + (rnd() - 0.5) * 1.4, d = 4 + rnd() * 2, x = this.x + Math.cos(a) * d, y = this.y + Math.sin(a) * d * 0.8; if (free(x, y)) { this.wx = x; this.wy = y; ok = 1; } } if (!ok) { this.wx = this.x + ux * 3; this.wy = this.y + uy * 3; } burst(this.x, this.y - 0.3, 14, 8, ux, uy); ZA.sfx('moos'); }
  draw(g, ox, oy) { const A = this.A; if (A < 0.02) return; const X = this.x * TS - ox, Y = this.y * TS - oy + 14; g.globalAlpha = A; W.drawMoss(g, X, Y, spriteImg(this.bush), this.rev, this.f, this.blink > 0, 0.55 * ZM.k * (0.6 + 0.4 * Math.sin(this.t * 2)), this.look); g.globalAlpha = 1; }
  light() { return this.rev > 0.1 ? [this.x * TS, this.y * TS - 6, 22 * Math.min(1, this.rev * 3), '#c6ff8a'] : null; }
}

// ---------------------------------------------------------------- Der Stille: steht weit weg, löst sich auf, wenn man ihm nahe kommt oder ihn zu lange ansieht
class Still extends Ent {
  constructor(x, y) { super('still', x, y); this.seen = 0; this.dis = 0; this.f = 0; }
  hit() { if (!this.dis) { this.dis = 0.001; ZA.sfx('still'); } }
  upd(dt) {
    this.f = Math.floor(this.t * 5) % W.STILL_N;
    if (onScreen(this.x, this.y, -20)) this.seen += dt;
    if (!this.dis && (dP(this) < 9 || this.seen > 16)) { this.dis = 0.001; ZA.sfx('still'); }
    if (this.dis) {
      this.dis += dt / 2.6;
      if (rnd() < dt * 26) spark(this.x + (rnd() - 0.5) * 0.4, this.y, 60 - this.dis * 50 + rnd() * 6, rnd() < 0.6 ? W.WC.lime : W.WC.teal, { vx: (rnd() - 0.5) * 0.3, vy: -0.2 - rnd() * 0.4, life: 1.2 + rnd(), gy: -0.3 });
      if (this.dis >= 1) { this.go = 1; this.a = 0; }
    }
  }
  draw(g, ox, oy) { const A = this.A; if (A < 0.02 || this.dis >= 1) return; const X = this.x * TS - ox, Y = this.y * TS - oy; W.pixShadow(g, X, Y, 7, 1, 0.28 * A * (1 - this.dis)); g.globalAlpha = A; g.drawImage(W.stillImg(this.f, this.dis), Math.round(X - W.STILL_W / 2), Math.round(Y - W.STILL_H + 2)); g.globalAlpha = 1; }
}

// ---------------------------------------------------------------- Formhüter: geht zu Anomalien, lässt sie über sich kreisen, verwandelt sie, lässt sie weiterziehen
const HELD_KINDS = ['cube', 'octa', 'tetra', 'ico', 'morph', 'ring', 'tess'];
class Hueter extends Ent {
  constructor(x, y) { super('hueter', x, y); this.st = 'seek'; this.stT = 0; this.tg = null; this.dir = 1; this.f = 0; this.done = 0; this.fl = 0; }
  hit(ux, uy) { if (this.hurt) return; this.hurt = 1; this.done = 3; if (this.st === 'tend') this.stT = 0; else this.st = 'leave'; burst(this.x, this.y, 40, 14, ux, uy); ZA.sfx('tend'); }
  upd(dt) {
    this.f = Math.floor(this.t * 7) % W.HUET_N; this.fl = Math.sin(this.t * 1.6) * 2;
    const Z = ZM.ctx.Z;
    if (this.st === 'seek') {
      if (!this.tg || !this.tg.alive || this.tg.fade < 0) { let best = null, bd = 12; for (const a of Z.anoms) if ((a.cls === 's') && a.a > 0.6 && !a.held) { const d = Math.hypot(a.x - this.x, a.y - this.y); if (d < bd) { bd = d; best = a; } } this.tg = best; if (!best) { if ((this.stT += dt) > 20) this.go = 1; return; } }
      const dx = this.tg.x - this.x, dy = this.tg.y - this.y, l = Math.hypot(dx, dy);
      if (l < 0.9) { this.st = 'tend'; this.stT = 7; const a = this.tg; a.held = this; a.beh = 'orbit'; a.cx = this.x; a.cy = this.y; a.orad = 0.55; a.oell = 0.35; a.osp = 1.4; a.oz = a.z; a.life = Math.max(a.life, a.t + 20); if (dP(this) < 12) ZA.sfx('tend'); return; }
      const nx = this.x + dx / l * 0.7 * dt, ny = this.y + dy / l * 0.7 * dt; if (free(nx, ny)) { this.x = nx; this.y = ny; } else { this.tg = null; this.stT += 2; }
      this.dir = dx > 0 ? 1 : -1;
    } else if (this.st === 'tend') {
      const a = this.tg; this.stT -= dt;
      if (a) { a.cx = this.x; a.cy = this.y; a.z += (54 - a.z) * dt * 1.5; if (this.stT < 3.6 && !a.changed) { a.changed = 1; a.kind = HELD_KINDS[(HELD_KINDS.indexOf(a.kind) + 1 + ((rnd() * 5) | 0)) % HELD_KINDS.length]; ZM.ctx.wave(this.x, this.y, { v: 3, life: 2, col: 'lime' }); } }
      if (this.stT < 0) { if (a) { a.beh = 'drift'; const an = rnd() * TAU; a.dvx = Math.cos(an) * 0.6; a.dvy = Math.sin(an) * 0.4; a.z = a.oz ?? 20; a.held = null; a.cx = a.x; a.cy = a.y; } this.tg = null; this.done++; this.st = this.done >= 3 ? 'leave' : 'seek'; this.stT = 0; }
    } else if (this.st === 'leave') { this.go = 1; }
  }
  draw(g, ox, oy) { const A = this.A; if (A < 0.02) return; const X = this.x * TS - ox, Y = this.y * TS - oy; W.pixShadow(g, X, Y, 8, 2, 0.3 * A); g.globalAlpha = A; blitFlip(g, W.huetImg(this.st === 'tend' ? 'tend' : 'idle', this.f), X - W.HUET_W / 2, Y - W.HUET_FOOT - 4 + Math.round(this.fl), this.dir < 0); g.globalAlpha = 1; }
  light() { return [this.x * TS, this.y * TS - 44, this.st === 'tend' ? 64 : 34, '#c6ff8a']; }
}
