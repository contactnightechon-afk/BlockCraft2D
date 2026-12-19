// Helden-Effekte (18.12.2026, ChatGPT-Bögen hf_brix, hf_mira, hf_volt, hf_fern, gebacken mit tools/backe_bogen.py, je 4×4 Bilder à 64 px):
// Reihe 1 Grundangriff (Brix Gluthieb, Mira Wasserkugel im Flug, Volt Blitzklingen-Kreuzhieb, Fern Dornenpfeil im Flug)
// Reihe 2 Treffer · Reihe 3 Fertigkeit (E) · Reihe 4 Spezialangriff (Q). Ohne Bogen fallen alle Aufrufe auf die alten Effekte zurück.
import { TS, sheetCell } from './art.js';
import { Anim } from './entities.js';

export const HFX_ROW = { atk: 0, hit: 1, skill: 2, ult: 3 };
export const heroFxSheet = id => (sheetCell('hf_' + id, 0) ? 'hf_' + id : null);

// Bogen-Animation mit Extras: wandern (vx/vy in Feldern je s), wiederholen (loop), ausblenden (fade), Fußpunkt statt Mitte (foot)
// ground: liegt am Boden und wird mit den Figuren nach Tiefe sortiert (Figuren stehen im Strudel statt darunter); gy = Sortier-Versatz
const GROUND = new Set(); let hooked = false;
function hookGround(G) {
  if (hooked || !G.visibleEnts) return; hooked = true; const o = G.visibleEnts;
  G.visibleEnts = (x0, y0, x1, y1) => { const r = o(x0, y0, x1, y1); for (const a of GROUND) { if (a.t >= a.dur || !G.fx.includes(a)) { GROUND.delete(a); continue; } r.push(a.proxy); } return r; };
}
export class HAnim extends Anim {
  constructor(sheet, cell0, x, y, o = {}) { super(sheet, cell0, x, y, o); Object.assign(this, { vx: o.vx || 0, vy: o.vy || 0, loop: o.loop || 1, fade: o.fade ?? 0.25, foot: !!o.foot, grow: o.grow || 0, follow: o.follow || null, dx: o.dx || 0, dy: o.dy || 0, alpha: o.alpha ?? 1 });
    if (o.ground && o.G) { hookGround(o.G); const a = this, gy = o.gy ?? -0.05; this.ground = true; this.proxy = { get x() { return a.x; }, get y() { return (a.follow ? a.follow.y : a.y) + gy; }, draw: (g, ox, oy) => a.paint(g, ox, oy) }; GROUND.add(this); } }
  update(dt) { this.t += dt; this.x += this.vx * dt; this.y += this.vy * dt; if (this.follow) { this.x = this.follow.x + this.dx; this.y = this.follow.y + this.dy; } return this.t < this.dur; }
  draw(g, ox, oy) { if (!this.ground) this.paint(g, ox, oy); }
  paint(g, ox, oy) {
    const k = this.t / this.dur, f = Math.min(this.n - 1, ((k * this.n * this.loop) | 0) % this.n), c = sheetCell(this.sheet, this.cell0 + f); if (!c) return;
    const s = this.sc * (1 + this.grow * k), a = this.fade && k > 1 - this.fade ? (1 - k) / this.fade : 1;
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)) * this.alpha; g.translate(Math.round(this.x * TS - ox), Math.round(this.y * TS - oy)); if (this.rot) g.rotate(this.rot); if (this.flip) g.scale(-1, 1);
    // Fuß: unterste Motivzeile der ganzen Reihe (die KI-Bilder lassen unten etwas Luft) liegt auf y – kein Springen zwischen den Bildern
    if (this.foot && this.fb == null) { let b = 0; for (let i = 0; i < this.n; i++) b = Math.max(b, sheetCell(this.sheet, this.cell0 + i)?.bb?.[3] ?? c.h - 1); this.fb = b + 1; }
    g.drawImage(c.im, c.sx, c.sy, c.w, c.h, -c.w * s / 2, this.foot ? -this.fb * s : -c.h * s / 2, c.w * s, c.h * s); g.restore();
  }
}

/** Effekt eines Helden abspielen; gibt null zurück, wenn sein Bogen fehlt (dann zeichnet der Aufrufer den alten Effekt) */
export function hfx(G, id, row, x, y, o = {}) {
  const s = heroFxSheet(id); if (!s) return null;
  const a = new HAnim(s, HFX_ROW[row] * 4, x, y, { dur: 0.36, sc: 1, G, ...o }); G.fx.push(a); return a;
}

// Kettenblitz (Volt): gezackte Linie zwischen zwei Punkten, flackert kurz
export class Zap {
  constructor(x0, y0, x1, y1, o = {}) { Object.assign(this, { x0, y0, x1, y1, t: 0, dur: o.dur || 0.22, col: o.col || '#c07cff', seed: Math.random() * 99 }); }
  update(dt) { this.t += dt; return this.t < this.dur; }
  draw(g, ox, oy) {
    const k = this.t / this.dur, n = 7, A = [this.x0 * TS - ox, this.y0 * TS - oy], B = [this.x1 * TS - ox, this.y1 * TS - oy], fl = ((this.t * 30) | 0);
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? Math.sin(this.seed + i * 7.3 + fl * 2.1) * 7 : 0, nx = -(B[1] - A[1]), ny = B[0] - A[0], l = Math.hypot(nx, ny) || 1; pts.push([A[0] + (B[0] - A[0]) * u + nx / l * j, A[1] + (B[1] - A[1]) * u + ny / l * j]); }
    g.save(); g.globalAlpha = 1 - k * 0.7; g.lineJoin = 'miter';
    for (const [w, c] of [[5, this.col], [2, '#fff8ff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(Math.round(p[0]), Math.round(p[1])) : g.moveTo(Math.round(p[0]), Math.round(p[1])))); g.stroke(); }
    g.restore();
  }
}
