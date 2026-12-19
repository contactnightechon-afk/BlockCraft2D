// Zwiel – geometrische Anomalien: rotierende 3D-Formen, im Pixelraster gezeichnet (eigener kleiner Rasterizer:
// Kanten per Bresenham, Flächen gerastert-durchscheinend per Bayer-Muster, keine weichen Verläufe).
// Jede Anomalie ist ein „Wesen“ ohne Körper: Form, Bewegung, Größe, Lebensdauer. Sie wird wie eine Figur nach Reihen
// sortiert gezeichnet (kann hinter Bäumen schweben); große Formen hoch oben laufen mit Parallaxe im Über-Durchgang.
import { TS } from './art.js';

// ---------------------------------------------------------------- Farben (Smaragd, Limette, gedämpftes Türkis)
export const ZPAL = {
  lime: [168, 250, 84], mint: [206, 255, 222], teal: [70, 206, 190], emer: [34, 178, 120], deep: [16, 92, 76], jade: [104, 232, 164], pale: [160, 240, 210],
};
const EDGE = ['lime', 'lime', 'teal', 'jade', 'mint'];
const u32 = (c, a = 255) => ((a << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// ---------------------------------------------------------------- Rasterfläche je Anomalie (wiederverwendet)
class Rast {
  constructor() { this.cv = document.createElement('canvas'); this.cv.noCel = 1; this.w = this.h = 0; }
  size(w, h) {
    if (w !== this.w || h !== this.h) { this.w = this.cv.width = w; this.h = this.cv.height = h; this.g = this.cv.getContext('2d'); this.img = this.g.createImageData(w, h); this.u = new Uint32Array(this.img.data.buffer); }
    this.u.fill(0);
  }
  put(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.u[y * this.w + x] = c; }
  // Kante: Farbe a, im Lauf-Band (s nahe band) Farbe b
  line(x0, y0, s0, x1, y1, s1, a, b, band) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, n = Math.max(dx, -dy) || 1;
    let e = dx + dy, x = x0, y = y0, i = 0;
    for (;;) {
      const s = s0 + (s1 - s0) * (i / n); this.put(x, y, band != null && Math.abs(s - band) < 0.14 ? b : a);
      if (x === x1 && y === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } i++;
    }
  }
  // Dreieck, gerastert durchscheinend: nur Pixel, deren Bayer-Wert unter lvl (0…16) liegt
  tri(x0, y0, x1, y1, x2, y2, c, lvl) {
    if (lvl <= 0) return;
    const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(this.w - 1, Math.ceil(Math.max(x0, x1, x2)));
    const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(this.h - 1, Math.ceil(Math.max(y0, y1, y2)));
    const A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(A) < 0.5) return; const sg = A > 0 ? 1 : -1;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      if (BAYER[((y & 3) << 2) | (x & 3)] >= lvl) continue;
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) * sg, w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) * sg, w2 = ((x0 - px) * (y1 - py) - (x1 - px) * (y0 - py)) * sg;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) this.u[y * this.w + x] = c;
    }
  }
  flush() { this.g.putImageData(this.img, 0, 0); }
}

// ---------------------------------------------------------------- Formen (Einheitsgrößen, Radius ≈ 1)
const CUBE_V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(v => v.map(q => q * 0.62));
const CUBE_E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const CUBE_F = [[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6], [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7], [0, 3, 7], [0, 7, 4], [1, 5, 6], [1, 6, 2]];
const OCT_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OCT_F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
const TET_V = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(v => v.map(q => q * 0.62));
const TET_F = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
const edgesOf = F => { const s = new Set(), out = []; for (const f of F) for (let i = 0; i < 3; i++) { const a = f[i], b = f[(i + 1) % 3], k = Math.min(a, b) * 64 + Math.max(a, b); if (!s.has(k)) { s.add(k); out.push([a, b]); } } return out; };
const OCT_E = edgesOf(OCT_F), TET_E = edgesOf(TET_F);
const ICO_V = (() => { const p = (1 + Math.sqrt(5)) / 2, v = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]; const l = Math.hypot(1, p); return v.map(q => q.map(c => c / l)); })();
const ICO_E = (() => { const out = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const a = ICO_V[i], b = ICO_V[j]; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.1) out.push([i, j]); } return out; })();
const circle = (n, r = 1, axis = 2) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return axis === 2 ? [c, s, 0] : axis === 1 ? [c, 0, s] : [0, c, s]; });
const loopE = (n, o = 0) => Array.from({ length: n }, (_, i) => [o + i, o + (i + 1) % n]);
// Ziel-Umrisse für die Formwandler (12 Punkte auf dem Umfang)
const OUTLINE = n => Array.from({ length: 12 }, (_, i) => { const t = i / 12 * n, k = Math.floor(t), f = t - k, a0 = k / n * Math.PI * 2 - Math.PI / 2, a1 = (k + 1) / n * Math.PI * 2 - Math.PI / 2; return [Math.cos(a0) * (1 - f) + Math.cos(a1) * f, Math.sin(a0) * (1 - f) + Math.sin(a1) * f, 0]; });
const STAR = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; });
const MORPHS = [OUTLINE(3), OUTLINE(4), OUTLINE(6), STAR, OUTLINE(5)];

export const KINDS = ['cube', 'octa', 'tetra', 'tri', 'ico', 'ring', 'orb', 'lines', 'tess', 'morph', 'frag', 'cloud', 'grid', 'helix'];

// ---------------------------------------------------------------- Drehung
function rotM(ax, ay, az) {
  const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay), cc = Math.cos(az), sc = Math.sin(az);
  return [cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc, cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc, -sb, sa * cb, ca * cb];
}
const mul = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];

// ---------------------------------------------------------------- Anomalie
let AID = 1;
export class Anom {
  // o: { x, y (Boden in Feldern), z (px über Boden), R (px), kind, cls: 's'|'m'|'l'|'h', beh, pf (Parallaxe), life }
  constructor(o) {
    Object.assign(this, { id: AID++, t: 0, a: 0, fade: 0, z: 20, R: 6, kind: 'cube', cls: 's', beh: 'hover', pf: 1, life: 60, seed: Math.random() * 1000 }, o);
    const r = () => Math.random();
    this.rx = r() * 6; this.ry = r() * 6; this.rz = r() * 6;
    const sp = (this.cls === 'h' ? 0.06 : this.cls === 'l' ? 0.18 : 0.5) * (0.4 + r() * 1.2);
    this.vrx = sp * (r() < 0.5 ? -1 : 1) * (0.3 + r()); this.vry = sp * (r() < 0.5 ? -1 : 1) * (0.3 + r()); this.vrz = sp * 0.4 * (r() - 0.5);
    this.col = o.col || EDGE[(r() * EDGE.length) | 0]; this.face = r() < 0.5 ? 'emer' : 'teal';
    this.px = o.px || (this.R < 5 ? 1 : this.R < 90 ? 2 : 3);
    this.cx = this.x; this.cy = this.y; this.oa = r() * 6.28; this.orad = 1 + r() * 3; this.osp = (0.12 + r() * 0.35) * (r() < 0.5 ? -1 : 1); this.oell = 0.4 + r() * 0.6;
    this.dvx = (r() - 0.5) * 0.6; this.dvy = (r() - 0.5) * 0.4;
    this.sat = this.kind === 'orb' ? 2 + ((r() * 3) | 0) : 0; this.mi = (r() * MORPHS.length) | 0;
    if (this.kind === 'cloud') this.pts = Array.from({ length: 10 }, () => { const a = r() * 6.28, b = Math.acos(r() * 2 - 1); return { a, b, va: (r() - 0.5) * 0.5, vb: (r() - 0.5) * 0.3 }; });
    if (this.kind === 'lines') this.segs = Array.from({ length: 5 + ((r() * 5) | 0) }, (_, i) => ({ a: i / 7 * 6.28 + r() * 0.4, rr: 0.25 + r() * 0.6, len: 0.4 + r() * 0.9, ph: r() * 6.28, sp: 0.5 + r() * 1.5 }));
    this.ra = new Rast(); this.blinkT = this.beh === 'blink' ? 3 + r() * 6 : 0; this.dirT = 4 + r() * 6;
  }
  get alive() { return this.fade >= 0 || this.a > 0.01; }
  kill() { this.fade = -1; }
  update(dt, Z) {
    this.t += dt;
    // Ein- und Ausblenden: Lebensende oder fremder Befehl (fade < 0)
    if (this.t > this.life) this.fade = -1;
    const want = this.fade < 0 ? 0 : 1, sp = this.cls === 'h' ? 0.12 : this.cls === 'l' ? 0.25 : 0.7;
    this.a += Math.sign(want - this.a) * Math.min(Math.abs(want - this.a), dt * sp);
    const sync = Z.sync > 0 ? Z.sync : 0; // Einklang-Moment: alle drehen gemeinsam
    const k = 1 - sync;
    this.rx += this.vrx * dt * k + dt * 0.7 * sync; this.ry += this.vry * dt * k + dt * 0.7 * sync; this.rz += this.vrz * dt * k;
    if (sync > 0.01) { this.rx += (Z.syncA - this.rx) * dt * sync * 0.8; this.ry += (Z.syncB - this.ry) * dt * sync * 0.8; }
    // Bewegung
    const b = this.beh;
    if (b === 'orbit' || b === 'group') { this.oa += this.osp * dt * (this.gmul || 1); this.x = this.cx + Math.cos(this.oa) * this.orad; this.y = this.cy + Math.sin(this.oa) * this.orad * this.oell; }
    else if (b === 'curve') { const tt = this.t * 0.11 + this.seed; this.x = this.cx + Math.sin(tt * 1.3) * 3.2; this.y = this.cy + Math.sin(tt * 0.9 + 1.7) * 2.2; }
    else if (b === 'drift' || b === 'flock') {
      this.x += this.dvx * dt; this.y += this.dvy * dt;
      if (b === 'flock' && (this.dirT -= dt) < 0) { this.dirT = 2.5 + Math.random() * 4; } // Richtungswechsel steuert die Gruppe (zwiel.js)
    }
    else if (b === 'blink') {
      this.blinkT -= dt;
      if (this.blinkT < 0.6 && this.blinkT > 0) this.a = Math.min(this.a, this.blinkT / 0.6);
      if (this.blinkT <= 0) { const a2 = Math.random() * 6.28, d = 1.5 + Math.random() * 3; this.x += Math.cos(a2) * d; this.y += Math.sin(a2) * d * 0.7; this.blinkT = 3 + Math.random() * 7; this.a = 0; Z.onBlink?.(this); }
    } else { this.x = this.cx + Math.sin(this.t * 0.07 + this.seed) * 0.6; this.y = this.cy + Math.cos(this.t * 0.05 + this.seed) * 0.4; }
    this.zz = this.z + Math.sin(this.t * (this.cls === 's' ? 1.3 : 0.6) + this.seed) * (this.cls === 'h' ? 10 : 3);
  }
  // ---- Zeichnen in die Rasterfläche
  render(time) {
    if (this.rt === time && this.ra.w) return this.ra; this.rt = time; // je Bild nur einmal rastern (Spiegelung, Leuchten nutzen dasselbe Bild)
    const R = this.R, P = this.px, pad = 3, S = Math.ceil((R * 2.4) / P) + pad * 2, ra = this.ra; ra.size(S, S);
    const cx = S / 2, cy = S / 2, sc = R / P, M = rotM(this.rx, this.ry, this.rz);
    const edge = u32(ZPAL[this.col]), edgeB = u32(ZPAL.mint), back = u32(ZPAL.deep, 255), backT = u32(ZPAL.teal, 255), face = u32(ZPAL[this.face], 255), faceL = u32(ZPAL.jade, 255), dot = u32([240, 255, 244]);
    const band = ((time * 0.35 + this.seed) % 2.4) - 1.2;
    const proj = v => { const w = mul(M, v), f = 1 / (1 - w[2] * 0.18); return [cx + w[0] * sc * f, cy + w[1] * sc * f * 0.92, w[2], w[1]]; };
    const wire = (V, E, F, faces = true) => {
      const p = V.map(proj);
      if (F && faces) for (const f of F) { const a = p[f[0]], b = p[f[1]], c = p[f[2]], nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (nz <= 0) continue; const lit = (a[3] + b[3] + c[3]) < 0; ra.tri(a[0], a[1], b[0], b[1], c[0], c[1], lit ? faceL : face, lit ? 6 : 4); }
      for (const [i, j] of E) { const a = p[i], b = p[j], bk = a[2] + b[2] < -0.3; ra.line(a[0], a[1], a[3], b[0], b[1], b[3], bk ? backT : edge, edgeB, bk ? null : band); }
      for (const q of p) if (q[2] > 0.2) ra.put(q[0], q[1], dot);
      return p;
    };
    const k = this.kind, tt = this.t;
    if (k === 'cube') wire(CUBE_V, CUBE_E, CUBE_F);
    else if (k === 'octa') wire(OCT_V, OCT_E, OCT_F);
    else if (k === 'tetra') wire(TET_V, TET_E, TET_F);
    else if (k === 'tri') { const V = [[0, -1, 0], [0.87, 0.5, 0], [-0.87, 0.5, 0]], p = V.map(proj); ra.tri(p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1], u32(ZPAL.lime), 7 + Math.round(Math.sin(tt * 3) * 3)); for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) ra.line(p[i][0], p[i][1], 0, p[j][0], p[j][1], 0, dot, dot, null); }
    else if (k === 'ico') wire(ICO_V, ICO_E, null, false);
    else if (k === 'ring') { const V = circle(this.R > 40 ? 36 : 20), V2 = circle(this.R > 40 ? 28 : 14, 0.7, 1); wire(V, loopE(V.length)); const M2 = rotM(-this.rx * 1.7, this.ry * 0.5, 0); const p2 = V2.map(v => proj(mul(M2, v))); for (let i = 0; i < p2.length; i++) { const a = p2[i], b = p2[(i + 1) % p2.length]; if ((i + ((tt * 6) | 0)) % 4 === 0) continue; ra.line(a[0], a[1], 0, b[0], b[1], 0, backT, backT, null); } }
    else if (k === 'orb') {
      const V = [...circle(16), ...circle(16, 1, 1), ...circle(16, 1, 0)], E = [...loopE(16), ...loopE(16, 16), ...loopE(16, 32)]; wire(V, E, null, false);
      for (let s = 0; s < this.sat; s++) { const a = tt * (1.2 + s * 0.4) + s * 2.1, tilt = 0.6 + s * 0.5; for (let tr = 0; tr < 4; tr++) { const aa = a - tr * 0.12, v = [Math.cos(aa) * 1.7, Math.sin(aa) * 1.7 * Math.cos(tilt), Math.sin(aa) * 1.7 * Math.sin(tilt)], q = [cx + v[0] * sc, cy + v[1] * sc * 0.92]; ra.put(q[0], q[1], tr ? u32(ZPAL.teal) : dot); if (!tr) { ra.put(q[0] + 1, q[1], dot); ra.put(q[0], q[1] + 1, edge); } } }
    }
    else if (k === 'lines') { for (const s of this.segs) { const sl = Math.sin(tt * s.sp + s.ph) * 0.4, a = [Math.cos(s.a) * s.rr, Math.sin(s.a) * s.rr, -s.len + sl], b = [a[0], a[1], s.len + sl], p = proj(a), q = proj(b); ra.line(p[0], p[1], 0, q[0], q[1], 1, edge, edgeB, ((tt * 0.8 + s.ph) % 1.6) - 0.3); } }
    else if (k === 'tess') { const pu = 0.45 + Math.sin(tt * 1.6) * 0.2, inner = CUBE_V.map(v => v.map(c => c * pu)); const V = [...CUBE_V, ...inner], E = [...CUBE_E, ...CUBE_E.map(([a, b]) => [a + 8, b + 8]), ...Array.from({ length: 8 }, (_, i) => [i, i + 8])]; wire(V, E, null, false); }
    else if (k === 'morph') { const ph = (tt * 0.18) % 1, i0 = (this.mi + Math.floor(tt * 0.18)) % MORPHS.length, i1 = (i0 + 1) % MORPHS.length, e = ph < 0.6 ? 0 : (ph - 0.6) / 0.4, s = e * e * (3 - 2 * e); const V = MORPHS[i0].map((v, i) => [v[0] + (MORPHS[i1][i][0] - v[0]) * s, v[1] + (MORPHS[i1][i][1] - v[1]) * s, 0]); const inner = V.map(v => [v[0] * 0.5, v[1] * 0.5, 0.25]); wire([...V, ...inner], [...loopE(12), ...loopE(12, 12), ...[0, 3, 6, 9].map(i => [i, i + 12])], null, false); }
    else if (k === 'frag') { const ex = Math.max(0, Math.sin(tt * 0.5)) ** 2 * 1.4; const V = [], E = [], F = []; OCT_F.forEach((f, i) => { const c = f.reduce((s, j) => [s[0] + OCT_V[j][0] / 3, s[1] + OCT_V[j][1] / 3, s[2] + OCT_V[j][2] / 3], [0, 0, 0]), o = V.length, sp = ex * (0.8 + (i % 3) * 0.3); for (const j of f) V.push([OCT_V[j][0] + c[0] * sp, OCT_V[j][1] + c[1] * sp, OCT_V[j][2] + c[2] * sp]); E.push([o, o + 1], [o + 1, o + 2], [o + 2, o]); F.push([o, o + 1, o + 2]); }); wire(V, E, F); }
    else if (k === 'cloud') { const V = this.pts.map(q => { q.a += q.va * 0.016; q.b += q.vb * 0.016; return [Math.sin(q.b) * Math.cos(q.a), Math.sin(q.b) * Math.sin(q.a), Math.cos(q.b)]; }); const E = []; V.forEach((v, i) => { const d = V.map((w, j) => [j, Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2])]).filter(q => q[0] !== i).sort((a, b) => a[1] - b[1]); E.push([i, d[0][0]], [i, d[1][0]]); }); wire(V, E, null, false); }
    else if (k === 'grid') { const V = [], E = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) V.push([(i - 1.5) / 1.5, (j - 1.5) / 1.5, Math.sin(tt * 1.4 + i * 0.9 + j * 0.6) * 0.12]); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { if (i < 3) E.push([j * 4 + i, j * 4 + i + 1]); if (j < 3) E.push([j * 4 + i, (j + 1) * 4 + i]); } wire(V, E, null, false); }
    else if (k === 'helix') { const V = [], E = []; for (let s = 0; s < 2; s++) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 3 + s * Math.PI + tt; V.push([Math.cos(a) * 0.5, (i / 11) * 2 - 1, Math.sin(a) * 0.5]); if (i) E.push([s * 12 + i - 1, s * 12 + i]); } for (let i = 0; i < 12; i += 3) E.push([i, i + 12]); wire(V, E, null, false); }
    ra.flush(); return ra;
  }
  // Zeichnen am Bildschirm: X, Y = Bodenpunkt in Spielpixeln
  blit(g, X, Y, alpha, flip) {
    const ra = this.render(this.t + this.zz * 1e-9), P = this.px, w = ra.w * P, h = ra.h * P;
    g.globalAlpha = alpha;
    if (flip) { g.save(); g.translate(Math.round(X), Math.round(Y + this.zz)); g.scale(1 + Math.sin(this.t * 2) * 0.04, -0.8); g.drawImage(ra.cv, Math.round(-w / 2), Math.round(-h / 2), w, h); g.restore(); }
    else g.drawImage(ra.cv, Math.round(X - w / 2), Math.round(Y - this.zz - h / 2), w, h);
    g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- gerasterte Leuchtflecken (Boden unter Anomalien, Lichtwellen)
const SPOT = new Map();
export function spotImg(r, col = 'lime') {
  r = Math.max(2, Math.round(r / 2) * 2); const key = r + col; let c = SPOT.get(key); if (c) return c;
  const n = r * 2; c = document.createElement('canvas'); c.noCel = 1; c.width = n; c.height = Math.ceil(n * 0.55); const g = c.getContext('2d'), C = ZPAL[col];
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < n; x += 2) {
    const ex = (x + 1 - r) / r, ey = (y + 1 - c.height / 2) / (c.height / 2), e = ex * ex + ey * ey; if (e >= 1) continue;
    const lvl = e < 0.25 ? 9 : e < 0.6 ? 5 : 2; if (BAYER[(((y >> 1) & 3) << 2) | ((x >> 1) & 3)] >= lvl) continue;
    g.fillStyle = `rgba(${C[0]},${C[1]},${C[2]},.55)`; g.fillRect(x, y, 2, 2);
  }
  SPOT.set(key, c); return c;
}
// Kreis im 2-px-Raster (Lichtwelle, Bodenkreise): r in px, Lücken-Muster rotiert mit rot
export function pixRing(g, X, Y, r, col, alpha, gap = 0, rot = 0, sq = 0.55) {
  const C = ZPAL[col] || col; g.fillStyle = `rgba(${C[0]},${C[1]},${C[2]},${alpha})`;
  const n = Math.max(12, Math.round(r * 0.9));
  for (let i = 0; i < n; i++) {
    if (gap && ((i + Math.floor(rot)) % gap) === 0) continue;
    const a = i / n * Math.PI * 2 + (gap ? 0 : rot * 0.05), x = Math.round((X + Math.cos(a) * r) / 2) * 2, y = Math.round((Y + Math.sin(a) * r * sq) / 2) * 2;
    g.fillRect(x, y, 2, 2);
  }
}
export function clearGeoCache() { SPOT.clear(); }
export { TS };
