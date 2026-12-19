// Zwiel-Wesen: handgesetzte Pixel-Sprites (1 Kunstpixel = 1 Spielpixel, Licht von oben links, 1-px-Kontur, Bayer-Dithering statt Verläufe).
// Benutzt von zwiel_mobs.js (Spiel) und tools/zwiel_wesen.html (Musterbogen). Jedes Bild wird einmal gebacken und zwischengespeichert.
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bay = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const hs = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const WC = {
  ink: [8, 28, 32], deep: [16, 44, 46], deep2: [22, 56, 56], jade: [28, 104, 88], emer: [34, 170, 120], teal: [70, 206, 190],
  lime: [168, 250, 84], limeD: [104, 178, 70], mint: [206, 255, 222], white: [244, 255, 240],
  cL: [136, 236, 206], cLL: [178, 248, 228], cM: [54, 176, 146], cM2: [40, 140, 122], cD: [26, 106, 98], cDD: [18, 74, 72],
  st0: [40, 50, 52], st1: [70, 84, 82], st2: [104, 120, 112], st3: [146, 160, 142], st4: [180, 192, 172], moss: [74, 122, 62], moss2: [104, 156, 74], lich: [186, 198, 120],
};
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- Pixelpuffer
class PB {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  px(x, y, c, a = 1) {
    x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const d = this.d, o = (y * this.w + x) * 4, A = d[o + 3] / 255, na = a + A * (1 - a);
    for (let i = 0; i < 3; i++) d[o + i] = (c[i] * a + d[o + i] * A * (1 - a)) / na;
    d[o + 3] = na * 255;
  }
  al(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3] / 255; }
  // 1-px-Kontur um alles, was deckend genug ist (4er-Nachbarschaft)
  outline(c, a = 1, th = 0.3) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.al(x, y) < th && (this.al(x - 1, y) >= th || this.al(x + 1, y) >= th || this.al(x, y - 1) >= th || this.al(x, y + 1) >= th)) add.push(x, y);
    for (let i = 0; i < add.length; i += 2) this.px(add[i], add[i + 1], c, a);
  }
  over(o, dx = 0, dy = 0) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const q = (y * o.w + x) * 4, a = o.d[q + 3] / 255; if (a > 0) this.px(x + dx, y + dy, [o.d[q], o.d[q + 1], o.d[q + 2]], a); } }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.noCel = 1; c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}
function line(pb, x0, y0, x1, y1, c, a = 1, dots = 0) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
  for (;;) { if (!dots || n++ % 2 === 0) pb.px(x0, y0, c, a); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function poly(pb, pts, c, a = 1, c2 = null, dth = 0.5) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) if (inPoly(pts, x + 0.5, y + 0.5)) pb.px(x, y, c2 && bay(x, y) < dth ? c2 : c, a);
}
const edges = (pb, pts, c, a) => { for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; line(pb, p[0], p[1], q[0], q[1], c, a); } };
const mv = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);

const CACHE = new Map();
const memo = (k, f) => { let c = CACHE.get(k); if (!c) { c = f(); CACHE.set(k, c); } return c; };
export function clearWesenArt() { CACHE.clear(); PBC.clear(); }

// ---------------------------------------------------------------- Schwebling: durchscheinende Glocke mit Rippen, Innenglocke, Kern, Mundarmen und Perlfäden
export const SCHWEB_N = 24, SCHWEB_W = 38, SCHWEB_H = 54, SCHWEB_CX = 19, SCHWEB_CY = 15;
export function schwebImg(i, cave = 0) { return memo('sw' + i + cave, () => schweb(i, cave)); }
function schweb(i, cave) {
  const W = SCHWEB_W, H = SCHWEB_H, cx = SCHWEB_CX, cy = SCHWEB_CY, t = i / SCHWEB_N, c = 0.5 - 0.5 * Math.cos(t * TAU);
  const pb = new PB(W, H), bell = new PB(W, H);
  const rx = 13 - 2.6 * c, ry = 10.5 + 1.8 * c;
  const E = cave ? [44, 150, 176] : WC.emer, J = cave ? [24, 86, 108] : WC.jade, T = cave ? [96, 206, 236] : WC.teal, D = cave ? [16, 50, 70] : WC.deep2;
  // Perlfäden (hinter der Glocke): sechs dünne Fäden, Perlen alle 4 Pixel, leuchtende Spitze
  [-0.86, -0.56, -0.26, 0.26, 0.56, 0.86].forEach((u, k) => {
    const x0 = cx + u * rx * 0.92, y0 = cy + 2, len = 17 + 9 * (1 - Math.abs(u)) + 4 * c + (k % 2) * 3;
    let px = x0;
    for (let s = 0; s <= len; s++) {
      const far = s / len, x = x0 + Math.sin(s * 0.36 - t * TAU + k * 1.3) * far * 3.4 + u * s * 0.15 * (1 - c), y = y0 + s;
      if (far > 0.62 && bay(Math.round(x), y) > 1.25 - far) continue;
      const bead = s > 2 && s % 4 === 0 && far < 0.85;
      pb.px(x, y, bead ? (far < 0.5 ? WC.mint : T) : far < 0.45 ? T : J, bead ? 0.95 : 0.88 - far * 0.42);
      if (bead && far < 0.5) { pb.px(x - 1, y, J, 0.6); pb.px(x + 1, y, J, 0.6); }
      if (Math.abs(Math.round(x) - Math.round(px)) > 1) pb.px((x + px) / 2, y, J, 0.6);
      px = x;
      if (s === Math.floor(len)) { pb.px(x, y, WC.lime, 1); pb.px(x, y - 1, WC.limeD, 0.8); }
    }
  });
  // zwei gekräuselte Mundarme in der Mitte
  for (const sg of [-1, 1]) {
    const len = 13 + 4 * c;
    for (let s = 0; s <= len; s++) {
      const y = cy + 1 + s, x = cx + sg * 1.6 + Math.sin(s * 0.55 - t * TAU * 1.3 + sg) * 1.7 * (s / len + 0.3);
      const w = s < len * 0.75 ? 1 + (Math.sin(s * 1.3 + t * TAU * 2 + sg) > 0.2 ? 1 : 0) : 0;
      for (let q = -w; q <= w; q++) pb.px(x + q, y, q === 0 ? (s % 3 === 0 ? WC.mint : T) : Math.abs(q) === 2 ? E : J, q === 0 ? 0.92 : 0.72);
    }
  }
  // Glocke: Saum mit Bögen, Außenhaut gedithert, Innenglocke dunkler, Glanzbogen oben links
  for (let y = Math.floor(cy - ry) - 1; y <= cy + 4; y++) for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy; let d;
    if (dy > 0) { const yb = 0.8 + 1.8 * Math.abs(Math.sin((dx / rx) * Math.PI * 2.5 + t * TAU * 0.5)); if (dy > yb || Math.abs(dx) > rx * 0.97) continue; d = Math.max((dx / rx) ** 2, 0.82); }
    else { d = (dx / rx) ** 2 + (dy / ry) ** 2; if (d >= 1) continue; }
    const n = -dx / rx * 0.6 - dy / ry * 0.8, inner = dy < 0.6 && (dx / (rx * 0.6)) ** 2 + ((dy + 1.2) / (ry * 0.7)) ** 2 < 1;
    let col, al;
    if (d > 0.8) { col = n > 0.2 ? WC.mint : T; al = 0.96; }
    else if (inner) { col = bay(x, y) < 0.3 + 0.2 * n ? J : D; al = 0.72; if ((dx / (rx * 0.6)) ** 2 + ((dy + 1.2) / (ry * 0.7)) ** 2 > 0.78) { col = T; al = 0.6; } }
    else { col = bay(x, y) < 0.45 + 0.3 * n ? E : J; al = 0.58 + 0.15 * n; }
    if (n > 0.48 && d > 0.48 && d < 0.68) { col = WC.mint; al = 0.92; }
    if (n > 0.72 && d > 0.52 && d < 0.6) { col = WC.white; al = 1; }
    bell.px(x, y, col, al);
  }
  bell.outline(WC.ink, 0.85);
  // Rippen vom Scheitel zum Saum (gepunktet)
  for (let r = 0; r < 7; r++) { const ex = cx + (r / 6 * 2 - 1) * rx * 0.82; line(bell, cx, cy - ry * 0.82, ex, cy - 0.5, T, 0.32, 1); }
  // Lichter auf den Saumbögen
  for (let x = Math.ceil(cx - rx + 1); x < cx + rx - 1; x += 3) { const dx = x + 0.5 - cx, yb = cy + Math.round(0.8 + 1.8 * Math.abs(Math.sin((dx / rx) * Math.PI * 2.5 + t * TAU * 0.5))); bell.px(x, yb, ((x / 3 + i / 3) | 0) % 2 ? WC.lime : WC.mint, 0.95); }
  // Kern: kleine Raute in einem Leuchtring, wechselt die Form
  const kx = cx, ky = Math.round(cy - ry * 0.38 + c);
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const r = Math.hypot(x, y); if (r > 2.4 && r < 4.6 && bay(kx + x, ky + y) < 0.4) bell.px(kx + x, ky + y, WC.lime, 0.3); }
  const sq = (i >> 2) % 3;
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
    const on = sq === 0 ? Math.abs(x) + Math.abs(y) <= 2 : sq === 1 ? Math.max(Math.abs(x), Math.abs(y)) <= 1 || (Math.abs(x) === 2 && y === 0) || (Math.abs(y) === 2 && x === 0) : (x === 0 || y === 0 || Math.abs(x) === Math.abs(y)) && Math.max(Math.abs(x), Math.abs(y)) <= 2;
    if (on) bell.px(kx + x, ky + y, x === 0 && y === 0 ? WC.white : Math.abs(x) + Math.abs(y) <= 1 ? WC.mint : WC.lime, 1);
  }
  line(bell, kx - 1, ky + 3, cx - rx * 0.5, cy, WC.teal, 0.5, 1); line(bell, kx + 1, ky + 3, cx + rx * 0.5, cy, WC.teal, 0.5, 1);
  pb.over(bell);
  return pb.canvas();
}

// ---------------------------------------------------------------- Glas-Werkzeug (Stil des Schwebling): Abstandsfeld → durchscheinende Füllung, helle Kante, Glanzbogen oben links, Kontur
const sdE = (cx, cy, rx, ry) => (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const sdC = (ax, ay, bx, by, ra, rb = ra) => (x, y) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - dx * h, py - dy * h) - (ra + (rb - ra) * h); };
// konvexes Vieleck (Reihenfolge egal: die Normalen zeigen immer vom Schwerpunkt weg)
const sdP = pts => {
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const E = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; let nx = ey / l, ny = -ex / l; if ((mx - a[0]) * nx + (my - a[1]) * ny > 0) { nx = -nx; ny = -ny; } return [a[0], a[1], nx, ny]; });
  return (x, y) => { let d = -1e9; for (const [ax, ay, nx, ny] of E) d = Math.max(d, (x - ax) * nx + (y - ay) * ny); return d; };
};
const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
const uni = (k, ...fs) => (x, y) => { let d = fs[0](x, y); for (let i = 1; i < fs.length; i++) { const e = fs[i](x, y); d = k ? smin(d, e, k) : Math.min(d, e); } return d; };
const GP = {
  jade: { rl: WC.mint, r: WC.teal, f: WC.emer, f2: WC.jade, d: WC.deep2, al: 0.6 },
  mint: { rl: WC.mint, r: WC.cL, f: WC.cM, f2: WC.cM2, d: WC.cD, al: 0.64 },
  mintB: { rl: WC.cL, r: WC.cM, f: WC.cM2, f2: WC.cD, d: WC.cDD, al: 0.72 },
  dusk: { rl: WC.teal, r: WC.jade, f: WC.deep2, f2: WC.deep, d: WC.ink, al: 0.86 },
  shard: { rl: WC.white, r: WC.mint, f: WC.lime, f2: WC.limeD, d: WC.jade, al: 0.9 },
};
function glass(pb, sdf, P, o = {}) {
  const t = new PB(pb.w, pb.h), al = o.al ?? P.al, deep = o.deep ?? 3.5, sp = o.spec ?? 1;
  for (let y = 0; y < pb.h; y++) for (let x = 0; x < pb.w; x++) {
    const X = x + 0.5, Y = y + 0.5, d = sdf(X, Y); if (d >= 0) continue;
    const gx = sdf(X + 0.6, Y) - sdf(X - 0.6, Y), gy = sdf(X, Y + 0.6) - sdf(X, Y - 0.6), gl = Math.hypot(gx, gy) || 1, lit = (-0.6 * gx - 0.8 * gy) / gl, dep = -d;
    let c, a;
    if (dep < 1) { c = lit > 0.15 ? P.rl : lit < -0.55 ? P.f2 : P.r; a = 0.97; }
    else if (o.fill) [c, a] = o.fill(x, y, lit, dep);
    else { const v = 0.5 + 0.45 * lit - Math.max(0, dep - deep) * 0.08, b = bay(x, y);
      c = v > 0.62 ? P.f : v > 0.5 ? (b < (v - 0.5) / 0.12 ? P.f : P.f2) : v > 0.3 ? P.f2 : v > 0.18 ? (b < (v - 0.18) / 0.12 ? P.f2 : P.d) : P.d; a = al + 0.12 * lit + (c === P.d ? 0.08 : 0); }
    if (sp && lit > 0.5 && dep >= 1 && dep < 2.2) { c = P.rl; a = 0.92; }
    if (sp && lit > 0.8 && dep >= 1.1 && dep < 1.8) { c = WC.white; a = 1; }
    t.px(x, y, c, Math.min(1, a));
  }
  if (o.ol !== 0) t.outline(o.olc || WC.ink, o.ol ?? 0.85);
  pb.over(t); return t;
}
// Leuchten nur auf vorhandenen Pixeln (gedithert, kein Verlauf)
function glow(pb, x0, y0, R, c = WC.lime, k = 0.7) {
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const r = Math.hypot(dx, dy); if (r > R) continue; const x = Math.round(x0 + dx), y = Math.round(y0 + dy);
    if (pb.al(x, y) < 0.2) continue; const s = (1 - r / R) * k; if (bay(x, y) < s) pb.px(x, y, c, 0.3 + 0.5 * s);
  }
}
// Kern wie beim Schwebling: kleine Raute, Mitte weiß
function gem(pb, x, y, R = 1) { x = Math.round(x); y = Math.round(y); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const m = Math.abs(i) + Math.abs(j); if (m <= R) pb.px(x + i, y + j, m === 0 ? WC.white : m < R ? WC.mint : WC.lime, 1); } }
// Perlfaden: dünn, Perlen in festem Abstand, leuchtende Spitze, läuft am Ende im Raster aus
function strand(pb, x0, y0, len, ux, uy, wav, ph, o = {}) {
  const px = -uy, py = ux, T = o.c || WC.teal, J = o.c2 || WC.jade; let lx = null, ly = null;
  for (let s = 0; s <= len; s++) {
    const far = s / len, w = Math.sin(s * (o.fr || 0.45) + ph) * far * wav, x = Math.round(x0 + ux * s + px * w), y = Math.round(y0 + uy * s + py * w);
    if (lx !== null && Math.abs(x - lx) > 1) pb.px(Math.round((x + lx) / 2), Math.round((y + ly) / 2), J, 0.6);
    lx = x; ly = y;
    if (o.fade !== false && far > 0.65 && s < len && bay(x, y) > 1.3 - far) continue;
    const bead = s > 1 && s % (o.bead || 4) === 0 && far < 0.9;
    pb.px(x, y, s === len ? WC.lime : bead ? WC.mint : far < 0.5 ? T : J, s === len || bead ? 0.95 : (o.a ?? 0.9) - far * 0.35);
  }
}
// Zweig aus Licht (Geweih, Finger): Linien, Perlen an den Gelenken, Spitzen leuchten
function twig(pb, pts, a, tw) {
  for (let i = 1; i < pts.length; i++) line(pb, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], a > 0.8 ? WC.teal : WC.jade, a);
  for (let i = 1; i < pts.length - 1; i++) pb.px(pts[i][0], pts[i][1], WC.mint, a);
  const e = pts[pts.length - 1]; pb.px(e[0], e[1], tw ? WC.white : WC.lime, Math.min(1, a + 0.1)); if (a > 0.8) pb.px(e[0], e[1] + 1, WC.limeD, 0.6);
}
// Drahtgitter-Oktaeder (dreht sich), hintere Kanten dunkler
function octa(pb, x, y, r, ang, tilt, a = 1) {
  const c = Math.cos(ang), s = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
  const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([X, Y, Z]) => { const x1 = X * c + Z * s, z1 = -X * s + Z * c, y1 = Y * ct - z1 * st, z2 = Y * st + z1 * ct; return [x + x1 * r, y + y1 * r * 1.2, z2]; });
  const E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
  for (const [i, j] of E) { const back = V[i][2] + V[j][2] < -0.1; if (back) line(pb, V[i][0], V[i][1], V[j][0], V[j][1], WC.limeD, 0.45 * a); }
  for (const [i, j] of E) { const back = V[i][2] + V[j][2] < -0.1; if (!back) line(pb, V[i][0], V[i][1], V[j][0], V[j][1], WC.lime, a); }
  for (const v of V) if (v[2] > 0.2) pb.px(v[0], v[1], WC.white, a);
}
// Drahtgitter-Würfel (dreht sich, schräg gekippt): liest sich als Körper, nicht als Kreuz
function cube(pb, x, y, r, ang, tilt, a = 1) {
  const c = Math.cos(ang), s = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt), V = [];
  for (const X of [-1, 1]) for (const Y of [-1, 1]) for (const Z of [-1, 1]) { const x1 = X * c + Z * s, z1 = -X * s + Z * c, y1 = Y * ct - z1 * st, z2 = Y * st + z1 * ct; V.push([x + x1 * r, y + y1 * r, z2]); }
  const E = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if ([1, 2, 4].includes(i ^ j)) E.push([i, j]);
  const zs = V.map(v => v[2]).sort((p, q) => p - q), zb = zs[0];
  for (const [i, j] of E) { const back = V[i][2] === zb || V[j][2] === zb; line(pb, V[i][0], V[i][1], V[j][0], V[j][1], back ? WC.limeD : WC.lime, back ? 0.45 * a : a); }
  for (const v of V) if (v[2] > zs[5] - 1e-6) pb.px(v[0], v[1], WC.white, a);
}
const rot = (pts, bx, by, ang, k = 1) => { const c = Math.cos(ang), s = Math.sin(ang); return pts.map(([x, y]) => [Math.round(bx + (x * c - y * s) * k), Math.round(by + (x * s + y * c) * k)]); };
const PBC = new Map();

// ---------------------------------------------------------------- Der Stille: hohe Glasgestalt in dunklem Schleier, Kapuze ohne Gesicht, schwebt; Saum läuft in Perlfäden aus
export const STILL_N = 16, STILL_W = 32, STILL_H = 80;
export function stillImg(i, dis = 0) {
  const q = Math.round(dis * 10);
  return memo('st' + i + '_' + q, () => {
    let b = PBC.get('st' + i); if (!b) { b = still(i); PBC.set('st' + i, b); }
    const pb = new PB(STILL_W, STILL_H); pb.d.set(b.d);
    // Auflösen: oben zuerst, im Bayer-Raster (die Funken fliegen in zwiel_mobs.js davon)
    if (q) for (let y = 0; y < STILL_H; y++) for (let x = 0; x < STILL_W; x++) if (bay(x, y) * 0.75 + (y / STILL_H) * 0.35 < q / 10 * 1.1) pb.d[(y * STILL_W + x) * 4 + 3] = 0;
    return pb.canvas();
  });
}
function still(i) {
  const W = STILL_W, H = STILL_H, cx = 16, ph = i / STILL_N * TAU, pb = new PB(W, H);
  const sway = y => Math.sin(y * 0.11 - ph) * 0.9 * Math.max(0, (y - 22) / 44);
  const hem = x => 64 + Math.sin((x - cx) * 0.75 + ph) * 1.4;
  const veil = (x, y) => { const w = 5.4 + (y - 20) * 0.065 + Math.max(0, y - 48) * 0.06; return Math.max(Math.abs(x - cx - sway(y)) - w, 19 - y, y - hem(x)); };
  // kreisender Splitter: hinten
  const sa = ph, sx = cx + Math.cos(sa) * 11.5, sy = 34 + Math.sin(sa) * 2.6, front = Math.sin(sa) > 0;
  const shard = sdP([[sx, sy - 3.6], [sx + 1.9, sy], [sx, sy + 3.6], [sx - 1.9, sy]]);
  if (!front) glass(pb, shard, GP.shard, { al: 0.5, ol: 0.5 });
  // Saumfäden hinter dem Schleier
  for (let k = 0; k < 9; k++) { const x = cx - 7 + k * 1.75 + sway(64); strand(pb, x, hem(x) - 1, 6 + (k * 7) % 5, 0, 1, 1.6, ph + k * 0.9, { bead: 3 }); }
  // Füllung als weiche, senkrechte Falten (kein Raster): helle Faltenkämme links, dunkle Täler rechts
  const fold = (x, y, lit) => { const u = Math.sin((x + 0.5 - cx - sway(y)) * 1.25 + 0.4) + lit * 0.9 - Math.max(0, y - 50) * 0.02; return u > 0.95 ? [WC.jade, 0.88] : u > 0.35 ? [WC.deep2, 0.88] : u > -0.6 ? [WC.deep, 0.9] : [WC.ink, 0.92]; };
  glass(pb, uni(2, veil, sdE(cx, 22, 7.4, 3.8)), GP.dusk, { fill: fold });
  // Lichtadern im Schleier (gepunktet, wie die Rippen der Qualle) und ein ruhiger Kern
  for (const xs of [-2.4, 2.4]) line(pb, cx + xs * 0.4, 27, cx + xs + sway(60), 60, WC.teal, 0.22, 1);
  const pulse = 0.5 + 0.5 * Math.sin(ph * 2);
  glow(pb, cx, 31, 5, WC.lime, 0.3 + 0.35 * pulse); pb.px(cx - 1, 30, WC.mint); pb.px(cx, 30, pulse > 0.5 ? WC.white : WC.mint); pb.px(cx - 1, 31, WC.lime); pb.px(cx, 31, WC.mint);
  // Arme: lang, dünn, hängend; drei feine Finger
  for (const s of [-1, 1]) {
    const hx = cx + s * 7.6 + sway(44) * 0.5;
    glass(pb, sdC(cx + s * 6.6, 22.5, hx, 44, 1.7, 1.15), GP.dusk, { fill: (x, y, lit) => [lit > 0 ? WC.deep2 : WC.deep, 0.92] });
    [[-1, 3], [0, 4], [1, 3]].forEach(([o, l]) => { for (let j = 1; j <= l; j++) pb.px(hx + o, 44 + j, j === l ? WC.mint : WC.teal, j === l ? 0.9 : 0.75); });
  }
  // Kapuze mit nach hinten fallender Spitze, darin nur Dunkel
  glass(pb, uni(1.8, sdE(cx, 12.6, 5.4, 6.4), sdC(cx - 1, 9, cx - 4.8, 8, 3.4, 1.8)), GP.dusk, { fill: (x, y, lit, dep) => [lit > 0.3 && dep < 2.5 ? WC.deep2 : WC.deep, 0.92] });
  const vo = sdE(cx + 0.8, 14.2, 2.9, 4.1);
  for (let y = 7; y < 20; y++) for (let x = 10; x < 23; x++) { const d = vo(x + 0.5, y + 0.5); if (d < 0) pb.px(x, y, y > 16 && bay(x, y) < 0.3 ? WC.deep : WC.ink, 1); else if (d < 0.9) pb.px(x, y, x < cx ? WC.jade : WC.deep2, 1); }
  if (front) glass(pb, shard, GP.shard, { ol: 0.9 });
  return pb;
}

// ---------------------------------------------------------------- Scheuling: Glashirsch – durchscheinender Körper, leuchtendes Herz, Geweih aus Perlfäden, Schweif als Faden (blickt nach rechts)
export const SCHEU_W = 46, SCHEU_H = 52, SCHEU_FOOT = 50;
export function scheuImg(pose, f = 0) { return memo('sc' + pose + f, () => scheu(pose, f)); }
function scheu(pose, f) {
  const pb = new PB(SCHEU_W, SCHEU_H), OX = 4, OY = 8;
  const E = (x, y, rx, ry) => sdE(x + OX, y + OY, rx, ry), C = (ax, ay, bx, by, ra, rb) => sdC(ax + OX, ay + OY, bx + OX, by + OY, ra, rb), P = (x, y) => [x + OX, y + OY];
  const walk = pose === 'walk', graze = pose === 'graze', look = pose === 'look';
  const st = walk ? [2, 0, -2, 0][f % 4] : 0, bob = walk && f % 2 ? -1 : 0, hb = graze ? f % 2 : 0;
  // Beine: schlanker Oberschenkel, Knie/Sprunggelenk, dünner Lauf
  const front = (x, s, gy = 41.3) => [C(x, 26 + bob, x + 0.4, 33 + bob * 0.5, 1.8, 0.95), C(x + 0.4, 33 + bob * 0.5, x + s, gy, 0.9, 0.7)];
  const back = (x, s, gy = 41.3) => [C(x, 24 + bob, x + 1.8, 30.5 + bob, 2.6, 1.15), C(x + 1.8, 30.5 + bob, x - 1.2, 35.3, 1.1, 0.8), C(x - 1.2, 35.3, x - 0.6 + s * 0.8, gy, 0.8, 0.7)];
  let neck, head, ear, ear2, eye, ab, ang;
  if (graze) {
    neck = C(26.5, 23 + bob, 31.6, 30.5 + hb, 2.6, 1.9); head = uni(1.3, E(33.6, 33.4 + hb, 3.3, 3.9), C(34.3, 35 + hb, 35.8, 40 + hb, 2.3, 1.35));
    ear = C(31.4, 31.4 + hb, 28.3, 29.6 + hb, 1.4, 0.5); ear2 = C(32.4, 30.8 + hb, 30.4, 28 + hb, 1.1, 0.4); eye = P(34.8, 33.6 + hb); ab = P(34.4, 30.2 + hb); ang = 1.15;
  } else if (look) {
    neck = C(26.5, 22, 31, 10.5, 2.7, 1.9); head = uni(1.4, E(33.6, 8.6, 4.1, 3.3), C(35, 9.4, 39.6, 10.2, 2.4, 1.4));
    ear = C(31.4, 6.6, 29.4 - (f % 2), 2, 1.5, 0.5); ear2 = C(32.6, 6, 32 - (f % 2), 1.6, 1.1, 0.4); eye = P(34.8, 7.8); ab = P(33, 5.6); ang = -0.15;
  } else {
    neck = C(26.5, 22 + bob, 30.5, 12.5 + bob, 2.7, 1.9); head = uni(1.4, E(33, 10.8 + bob, 4.1, 3.3), C(34.5, 11.8 + bob, 39, 13.4 + bob, 2.4, 1.4));
    ear = C(30.8, 8.5 + bob, 27.6, 5.2 + bob, 1.5, 0.5); ear2 = C(32, 8 + bob, 30.6, 4.6 + bob, 1.1, 0.4); eye = P(34.2, 10 + bob); ab = P(32.4, 7.8 + bob); ang = 0;
  }
  const K = 1.35, tw = f % 5;
  // hinteres Geweih, fernes Ohr, ferne Beine (dunkler), Schweif
  for (const tg of [[[0, 0], [1.5, -4], [3.5, -7], [5, -10]], [[1.5, -4], [4.5, -4.5]], [[3.5, -7], [3, -10.5]], [[2.6, -5.6], [5.6, -7]]]) twig(pb, rot(tg, ab[0] + 1, ab[1], ang, K), 0.55);
  glass(pb, ear2, GP.mintB, { deep: 9 });
  glass(pb, uni(0.6, ...front(28.6, -st, 40.3)), GP.mintB); glass(pb, uni(0.6, ...back(15.6, st, 40.3)), GP.mintB);
  glass(pb, C(7, 21.5 + bob, 4, 18.6 + bob, 1.9, 0.7), GP.mint);
  { const [tx, ty] = P(4, 19 + bob); strand(pb, tx, ty, 11, -0.45, 0.9, 1.8, f * 1.6, { bead: 3 }); }
  // Körper, Hals und nahe Beine als ein Glas (keine Naht)
  const torso = uni(2.4, E(12.5, 23.5 + bob, 5.8, 5.2), E(19, 24.3 + bob, 7, 4.3), E(25.5, 24 + bob, 4.6, 5.4), neck);
  glass(pb, uni(0, torso, uni(0.6, ...back(12, -st)), uni(0.6, ...front(25, st))), GP.mint, { deep: 4 });
  // Lichtadern vom Herzen aus (gepunktet)
  const [hx, hy] = P(23.5, 24.5 + bob);
  for (const [x, y] of [[12, 24], [17, 28], [29.5, graze ? 28 : 15]]) { const q = P(x, y + bob); line(pb, hx, hy, q[0], q[1], WC.teal, 0.3, 1); }
  // Kopf und Ohr
  glass(pb, ear, GP.mint, { deep: 9 }); glass(pb, head, GP.mint);
  // Hufe leuchten
  for (const [x, k, y] of [[25 + st, 1, 42], [11.4 - st * 0.8, 1, 42], [28.6 - st, 0.5, 41], [15 + st * 0.8, 0.5, 41]]) { const q = P(Math.round(x), y); pb.px(q[0], q[1], WC.lime, k); pb.px(q[0] + 1, q[1], WC.limeD, k); }
  // vorderes Geweih: Perlfäden mit leuchtenden Spitzen
  [[[0, 0], [-1.5, -4], [-1, -8], [1, -11.5]], [[-1.5, -4], [-4.5, -5.5]], [[-1, -8], [-3.8, -10.8]], [[-0.7, -6.4], [1.9, -7.8]], [[-4.5, -5.5], [-5.6, -8]]].forEach((tg, k) => twig(pb, rot(tg, ab[0], ab[1], ang, K), 1, tw === k));
  for (const [x, y, k] of [[-4, -12], [2.5, -13]]) { const q = rot([[x, y + (f + k) % 2]], ab[0], ab[1], ang, K)[0]; pb.px(q[0], q[1], WC.lime, 0.7); }
  // Auge (dunkel, mit Glanz), Nase
  const ex = Math.round(eye[0]), ey = Math.round(eye[1]);
  pb.px(ex, ey, WC.ink); pb.px(ex + 1, ey, WC.mint); pb.px(ex, ey + 1, WC.ink); pb.px(ex + 1, ey + 1, WC.ink);
  // Herz: Ring und Raute wie beim Schwebling
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const r = Math.hypot(x, y); if (r > 2.4 && r < 4.4 && bay(hx + x, hy + y) < 0.4 && pb.al(hx + x, hy + y) > 0.3) pb.px(hx + x, hy + y, WC.lime, 0.3); }
  glow(pb, hx, hy, 6, WC.lime, 0.4); gem(pb, hx, hy, f % 2 ? 2 : 1);
  return pb.canvas();
}

// ---------------------------------------------------------------- Formhüter: schwebender Glaskörper mit drehendem Drahtgitter im Herzen, Prismenkopf, Kristallschultern, Bänder statt Beine
export const HUET_N = 16, HUET_W = 48, HUET_H = 70, HUET_FOOT = 62;
export function huetImg(pose, i) { return memo('hu' + pose + i, () => huet(pose, i)); }
function huet(pose, i) {
  const W = HUET_W, H = HUET_H, cx = 24, ph = i / HUET_N * TAU, pb = new PB(W, H), tend = pose === 'tend';
  const gl = tend ? 1 : 0.6 + 0.3 * Math.sin(ph), hy = Math.round(Math.sin(ph * 2) * 0.6);
  const orb = [0, Math.PI].map(o => { const a = ph + o; return [cx + Math.cos(a) * 11, 13 + Math.sin(a) * 3, Math.sin(a) > 0]; });
  for (const [x, y, fr] of orb) if (!fr) cube(pb, x, y, 1.4, ph * 2 + 0.7, 0.6, 0.5);
  // Bänder unter der Taille
  for (const s of [-1, 1]) {
    const pts = []; for (let k = 0; k <= 6; k++) pts.push([cx + s * (1.6 + k * 0.5) + Math.sin(k * 0.8 - ph + s) * k * 0.45, 42 + k * 3]);
    const fs = []; for (let k = 0; k < 6; k++) fs.push(sdC(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], 2.4 - k * 0.32, 2.4 - (k + 1) * 0.32));
    glass(pb, uni(0, ...fs), GP.jade, { al: 0.5 });
    const e = pts[6]; strand(pb, e[0], e[1], 7, 0, 1, 1.3, ph + s, { bead: 3 });
  }
  // Kristallschultern (hinter dem Körper)
  for (const s of [-1, 1]) {
    glass(pb, sdP([[cx + s * 11, 27], [cx + s * 9, 23.5], [cx + s * 12, 16.5], [cx + s * 13.6, 23]]), GP.mint, { al: 0.7 });
    glass(pb, sdP([[cx + s * 8.4, 25], [cx + s * 7, 22.5], [cx + s * 8.6, 19], [cx + s * 9.9, 22.5]]), GP.mint, { al: 0.7 });
  }
  // Körper: breite Schultern, schmale Taille
  glass(pb, uni(2.4, sdE(cx, 26.5, 9, 3.8), sdE(cx, 31.5, 6.6, 6.5), sdC(cx, 35, cx, 43, 4.2, 2)), GP.jade, { al: 0.55, deep: 4 });
  for (const [a, b] of [[[cx - 7, 27], [cx - 2, 42]], [[cx + 7, 27], [cx + 2, 42]], [[cx, 23], [cx, 27]]]) line(pb, a[0], a[1], b[0], b[1], WC.teal, 0.3, 1);
  glow(pb, cx, 32, 7, WC.lime, 0.35 * gl + 0.15); cube(pb, cx, 32, 2.6, ph + 0.6, 0.55, 0.75 + 0.25 * gl);
  // Arme
  for (const s of [-1, 1]) {
    const sh = [cx + s * 8.5, 27], el = tend ? [cx + s * 14, 21] : [cx + s * 12.5, 35 + Math.sin(ph + s) * 0.8], hd = tend ? [cx + s * 12, 11] : [cx + s * 11.5, 43 + Math.sin(ph + s) * 0.8];
    glass(pb, uni(0.6, sdC(sh[0], sh[1], el[0], el[1], 2, 1.4), sdC(el[0], el[1], hd[0], hd[1], 1.4, 1)), GP.jade, { al: 0.62, deep: 9 });
    const F = tend ? [[-0.45 * s, -1], [-0.15 * s, -1], [0.2 * s, -1]] : [[-0.3, 1], [0, 1], [0.3, 1]];
    for (const [ux, uy] of F) { const l = Math.hypot(ux, uy); strand(pb, hd[0] + ux, hd[1] + uy, tend ? 5 : 4, ux / l, uy / l, 0.6, ph + ux * 3, { bead: 2, fade: false }); }
    if (tend) glow(pb, hd[0], hd[1], 3, WC.lime, 0.8);
  }
  // Prismenkopf (schwebt knapp über den Schultern), Facetten gepunktet, Licht in der Mitte
  const HP = [[cx, 5.5 + hy], [cx + 5, 9 + hy], [cx + 4.6, 16.5 + hy], [cx, 20 + hy], [cx - 4.6, 16.5 + hy], [cx - 5, 9 + hy]];
  glass(pb, sdP(HP), GP.jade, { al: 0.55, deep: 2.2 });
  const HI = HP.map(([x, y]) => [cx + (x - cx) * 0.5, 12.6 + hy + (y - 12.6 - hy) * 0.5]); for (let k = 0; k < 6; k++) line(pb, HI[k][0], HI[k][1], HI[(k + 1) % 6][0], HI[(k + 1) % 6][1], WC.mint, 0.4, 1);
  glow(pb, cx, 12.5 + hy, 4, WC.lime, 0.5 * gl + 0.2); pb.px(cx - 1, 12 + hy, WC.white); pb.px(cx, 12 + hy, tend || i % 8 < 4 ? WC.white : WC.mint); pb.px(cx - 1, 13 + hy, WC.mint); pb.px(cx, 13 + hy, WC.lime);
  for (const [x, y, fr] of orb) if (fr) cube(pb, x, y, 1.4, ph * 2 + 0.7, 0.6, 1);
  return pb.canvas();
}

// ---------------------------------------------------------------- Moosgänger: ein dichter Blätterhügel (Tarnung) auf vier Glasbeinen, Augen hinter den Blättern
const LEAF = { ol: [12, 34, 24], d: [22, 56, 36], d2: [34, 82, 44], m: [56, 116, 54], l: [94, 156, 66], h: [152, 204, 92], hh: [200, 232, 130] };
export const MOSS_W = 40, MOSS_H = 34;
// Blätterhügel aus Laubballen (hinten zuerst): jeder Ballen als Kugel beleuchtet, darin einzelne Blätter mit Licht oben links und dunkler Fuge
const BALLS = [[11, 13, 7.5, 1], [29, 12.5, 7.5, 1], [20, 8.5, 8, 1], [7.5, 22, 6.8, 0], [32.5, 21.5, 6.8, 0], [20, 18, 9, 0], [13.5, 26, 6.5, 0], [26.5, 26, 6.8, 0]];
export function mossImg() { return memo('mo', () => {
  const W = MOSS_W, H = MOSS_H, pb = new PB(W, H), L = [-0.45, -0.7, 0.55];
  const pts = []; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) pts.push([i * 3.6 + hs(i, j, 61) * 2.4 + (j % 2) * 1.8, j * 3.1 + hs(i, j, 62) * 2]);
  for (const [bx, by, r, back] of BALLS) {
    for (let y = Math.floor(by - r - 2); y <= by + r + 2; y++) for (let x = Math.floor(bx - r - 2); x <= bx + r + 2; x++) {
      const X = x + 0.5, Y = y + 0.5; let d1 = 1e9, d2 = 1e9, n = null;
      for (const p of pts) { const d = Math.hypot(X - p[0], (Y - p[1]) * 1.2); if (d < d1) { d2 = d1; d1 = d; n = p; } else if (d < d2) d2 = d; }
      const dx = X - bx, dy = Y - by, rr = r + Math.max(0, 1 - d1 / 2.1) * 1.5; if (dx * dx + dy * dy >= rr * rr) continue;
      const q = Math.min(1, Math.hypot(dx, dy) / r), nz = Math.sqrt(Math.max(0, 1 - q * q)), nx = dx / r, ny = dy / r;
      const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      let v = 0.12 + 0.8 * lit - ((X - n[0]) * 0.07 + (Y - n[1]) * 0.12) - (back ? 0.12 : 0);
      let c = d2 - d1 < 0.75 ? (v > 0.7 ? LEAF.m : v > 0.35 ? LEAF.d2 : LEAF.d) : v > 0.86 ? LEAF.hh : v > 0.68 ? LEAF.h : v > 0.5 ? LEAF.l : v > 0.32 ? LEAF.m : v > 0.18 ? LEAF.d2 : LEAF.d;
      pb.px(x, y, c, 1);
    }
  }
  pb.outline(LEAF.ol, 1);
  return pb.canvas();
}); }
export function mossLegImg(f) { return memo('ml' + f, () => {
  const pb = new PB(46, 19), st = [-1, 0, 1, 0][f % 4];
  // Glasbeine: Hüfte unter dem Hügel, Knie nach außen, dünner Lauf, leuchtende Zehe
  const leg = (hx, kx, fx, s, gy) => { const up = s > 0 ? 1 : 0; return uni(0.6, sdC(hx, 1.5, kx, 7 - up, 1.8, 1.2), sdC(kx, 7 - up, fx + s, gy - up, 1.15, 0.75)); };
  const F = [[17, 12, 14, -st, 16, GP.mintB], [29, 34, 32, st, 16, GP.mintB], [14, 6, 9, st, 17.5, GP.mint], [32, 40, 37, -st, 17.5, GP.mint]];
  for (const [hx, kx, fx, s, gy, P] of F) glass(pb, leg(hx, kx, fx, s, gy), P);
  for (const [hx, kx, fx, s, gy, P] of F) { const up = s > 0 ? 1 : 0; pb.px(Math.round(fx + s), Math.round(gy - up), WC.lime, P === GP.mint ? 1 : 0.6); }
  return pb.canvas();
}); }
export function mossBellyImg() { return memo('mb', () => {
  const pb = new PB(34, 10); glass(pb, sdE(17, 4, 14, 4.4), GP.jade, { al: 0.72 });
  for (const [x, y] of [[8, 5], [13, 6], [20, 6], [26, 5]]) { pb.px(x, y, WC.lime, 0.9); pb.px(x, y - 1, WC.mint, 0.5); }
  return pb.canvas();
}); }
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const dot = (g, x, y, c, a) => { g.fillStyle = rgb(c, a); g.fillRect(x, y, 1, 1); };
/** Moosgänger zeichnen: X,Y = Fußpunkt (Mitte unten der Kachel), bush wird nicht mehr gebraucht (eigener Blätterhügel),
 *  rev 0…1 = wie weit er sich zeigt (Augen, dann Beine), f = Schrittbild, blink = Augen zu, buds = Knospen-Leuchten */
export function drawMoss(g, X, Y, bush, rev, f, blink, buds, look = 0) {
  X = Math.round(X); Y = Math.round(Y);
  const lift = Math.round(Math.max(0, rev - 0.4) / 0.6 * 11), bx = X - 20, by = Y - MOSS_H + 1 - lift;
  if (lift > 0) {
    const a = Math.min(1, lift / 3); g.globalAlpha *= a;
    g.drawImage(mossLegImg(f), X - 23, Y - 18); g.drawImage(mossBellyImg(), X - 17, by + MOSS_H - 8);
    // Perlfäden hängen unter den Blättern
    for (const [x, l] of [[10, 4], [16, 6], [24, 5], [30, 4]]) for (let j = 0; j < l; j++) { const sw = Math.round(Math.sin(f * 1.6 + x + j * 0.5) * 0.6 * j / l); dot(g, bx + x + sw, by + MOSS_H - 2 + j, j === l - 1 ? WC.lime : j % 2 ? WC.mint : WC.teal, j === l - 1 ? 0.95 : 0.7); }
    g.globalAlpha /= a;
  }
  g.drawImage(mossImg(), bx, by);
  if (buds > 0) for (const [x, y] of [[12, 8], [22, 4], [29, 9], [8, 18], [33, 17], [17, 13]]) { dot(g, bx + x, by + y, WC.lime, buds); dot(g, bx + x, by + y - 1, WC.mint, buds * 0.6); }
  if (rev > 0.08) {
    // die Blätter weichen auseinander: dunkle Mulde, darin zwei runde, leuchtende Augen
    const a = Math.min(1, (rev - 0.08) / 0.2), ey = by + 21, lk = Math.max(-1, Math.min(1, Math.round(look)));
    [8, 13, 16, 17, 16, 14, 9].forEach((w, j) => { g.fillStyle = rgb(j === 6 ? LEAF.d : LEAF.ol, a * (j === 6 ? 1 : 0.92)); g.fillRect(bx + 20 - (w >> 1) + (j % 2), ey - 3 + j, w, 1); });
    for (const ex of [bx + 14, bx + 22]) {
      if (blink) { g.fillStyle = rgb(LEAF.m, a); g.fillRect(ex, ey, 4, 1); g.fillStyle = rgb(LEAF.l, a); g.fillRect(ex + 1, ey - 1, 2, 1); continue; }
      g.fillStyle = rgb(WC.limeD, a); g.fillRect(ex, ey - 1, 4, 4); g.fillRect(ex - 1, ey, 6, 2);
      g.fillStyle = rgb(WC.lime, a); g.fillRect(ex, ey - 1, 4, 2); g.fillRect(ex - 1, ey, 1, 1);
      g.fillStyle = rgb(WC.ink, a); g.fillRect(ex + 1 + (lk > 0 ? 1 : 0), ey, 2 - (lk ? 1 : 0) + (lk ? 1 : 0), 2);
      dot(g, ex + (lk < 0 ? 0 : 1), ey - 1, WC.white, a); dot(g, ex + 3, ey + 2, WC.teal, a * 0.7);
    }
  }
}
/** Ein Lichtfalter des Schwarms: heller Körper, zwei schlagende Flügel quer zur Flugrichtung, kurzer Schweif */
export function drawMote(g, x, y, vx, vy, a, hot) {
  x = Math.round(x); y = Math.round(y); const l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l, px = -uy, py = ux;
  const fl = ((performance.now() / 110 + x * 0.37 + y * 0.21) | 0) % 2;
  dot(g, x - Math.round(ux * 5), y - Math.round(uy * 5), WC.jade, a * 0.25);
  dot(g, x - Math.round(ux * 3), y - Math.round(uy * 3), WC.teal, a * 0.45);
  dot(g, x - Math.round(ux * 2), y - Math.round(uy * 2), WC.teal, a * 0.6);
  for (const s of [-1, 1]) {
    if (fl) { dot(g, x + Math.round(px * s), y + Math.round(py * s), WC.mint, a * 0.75); dot(g, x + Math.round(px * s * 2 - ux), y + Math.round(py * s * 2 - uy), WC.cL, a * 0.55); }
    else dot(g, x + Math.round(px * s - ux), y + Math.round(py * s - uy), WC.mint, a * 0.6);
  }
  dot(g, x, y, hot ? WC.mint : WC.lime, a); dot(g, x + Math.round(ux), y + Math.round(uy), WC.white, a);
  if (hot) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) dot(g, x + dx, y + dy, WC.lime, a * 0.35);
}
/** blockiger Bodenschatten (Pixel-Ellipse, ohne Verlauf) */
export function pixShadow(g, X, Y, w, h, a) {
  g.fillStyle = `rgba(10,24,26,${a})`; X = Math.round(X); Y = Math.round(Y);
  for (let j = -h; j <= h; j++) { const s = Math.round(w * Math.sqrt(1 - (j / (h + 0.5)) ** 2)); g.fillRect(X - s, Y + j, s * 2, 1); }
}
