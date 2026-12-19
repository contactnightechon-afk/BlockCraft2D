// Dungeon-Requisiten (Phase D) als 3D-Abstandsfeld → Pixel-Art: gleiche Projektion wie das Spiel
// (64 px je Feldbreite wie die Requisiten-Bögen), Licht oben links,
// 7-stufige Farbrampen mit Farbtonverschiebung, schwaches Bayer-Dithering, 1 px Außenkontur, Innenkontur an Tiefensprüngen.
export const PW = 64, PH = 88;
const TH = 38 * Math.PI / 180, SN = Math.sin(TH), CN = Math.cos(TH); // Blick 38° von oben wie die übrigen Requisiten-Bögen (Fronten gut sichtbar)
const SX = 64, SV = 64; // 64 px je Feldbreite
const DIR = [0, -SN, -CN], UP = [0, CN, -SN];
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// ---------------------------------------------------------------- Farbrampen
function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255)); }
function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Rampe aus einer Mittelfarbe: dunkel → kühler/violetter, hell → wärmer
function ramp(mid, spread = 0.36, hs = 24) { const [h, s, l] = rgb2hsl(hex(mid)); const out = []; for (let i = 0; i < 7; i++) { const t = (i - 3) / 3; out.push(hsl2rgb(h + t * hs, Math.min(1, s * (t < 0 ? 1.08 : 1 + t * 0.06)), Math.max(0.07, Math.min(0.9, l + t * spread * (t < 0 ? 1.05 : 0.55))))); } return out; }
export const MAT = {
  stone: ramp('#857f75'), sand: ramp('#b08a52', 0.34, 18), sandL: ramp('#c4a066', 0.32, 18), gold: ramp('#e0a83a', 0.36, 30), turq: ramp('#3fae9f', 0.32, 20),
  bronze: ramp('#b07a3e', 0.36, 26), brass: ramp('#c9a040', 0.36, 30), iron: ramp('#5d6470', 0.3, 18), wood: ramp('#8a5a34', 0.32, 18),
  bark: ramp('#664530', 0.3, 16), moss: ramp('#567d2e', 0.3, 26), mstone: ramp('#717c6c', 0.33, 20), glyph: ramp('#ffd36b', 0.26, 18), glyphB: ramp('#7ff0ff', 0.24, 18),
  crystal: ramp('#fff0b8', 0.22, 22), water: ramp('#3aa7c8', 0.3, 18), lock: ramp('#d7a73e', 0.33, 28),
};
const OUTL = [20, 14, 26];

// ---------------------------------------------------------------- Abstandsfeld-Bausteine
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z), len2 = (x, y) => Math.sqrt(x * x + y * y);
export const sd = {
  box: (x, y, z, bx, by, bz, r = 0) => { const qx = Math.abs(x) - bx + r, qy = Math.abs(y) - by + r, qz = Math.abs(z) - bz + r; return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; },
  cylY: (x, y, z, r, h) => { const dx = len2(x, z) - r, dy = Math.abs(y) - h; return Math.min(Math.max(dx, dy), 0) + len2(Math.max(dx, 0), Math.max(dy, 0)); },
  cylZ: (x, y, z, r, h) => sd.cylY(x, z, y, r, h), cylX: (x, y, z, r, h) => sd.cylY(y, x, z, r, h),
  torZ: (x, y, z, R, r) => len2(len2(x, y) - R, z) - r,
  cap: (x, y, z, ax, ay, az, bx, by, bz, r) => { const px = x - ax, py = y - ay, pz = z - az, vx = bx - ax, vy = by - ay, vz = bz - az; const h = Math.max(0, Math.min(1, (px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz))); return len3(px - vx * h, py - vy * h, pz - vz * h) - r; },
  sph: (x, y, z, r) => len3(x, y, z) - r,
  oct: (x, y, z, s) => (Math.abs(x) + Math.abs(y) + Math.abs(z) - s) * 0.57735,
};
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const fr = x => x - Math.floor(x);
export const h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
export function noise3(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t, c = (a, b, d) => h3(ix + a, iy + b, iz + d);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w); }

// ---------------------------------------------------------------- Renderer
// scene(x,y,z) → [Abstand, Material]; paint(hit) darf Material/Ton ändern (Muster, Glyphen, Leuchten)
export function render(scene, opt = {}) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'), im = g.createImageData(PW, PH), d = im.data;
  const L = (() => { const v = opt.light || [-0.55, 0.78, 0.42], n = len3(...v); return v.map(q => q / n); })();
  const dep = new Float32Array(PW * PH).fill(1e9), matA = new Array(PW * PH).fill(null), toneA = new Int8Array(PW * PH).fill(-1);
  const base = opt.base ?? 0; // Bildzeile der Südkante des Feldes (von unten)
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const u = (px + 0.5 - PW / 2) / SX, v = (PH - 1 - base - py + 0.5) / SV - SN * 0.5;
    let ox = u, oy = v * UP[1] - DIR[1] * 6, oz = v * UP[2] - DIR[2] * 6, t = 0, hit = null;
    for (let s = 0; s < 140; s++) { const x = ox + DIR[0] * t, y = oy + DIR[1] * t, z = oz + DIR[2] * t; if (y < -0.02) break; const [dd, m] = scene(x, y, z); if (dd < 0.0012) { hit = [x, y, z, m]; break; } t += Math.max(dd * (opt.step ?? 0.8), 0.0015); if (t > 14) break; }
    if (!hit) continue; const [x, y, z, m0] = hit, e = 0.0025;
    let nx = scene(x + e, y, z)[0] - scene(x - e, y, z)[0], ny = scene(x, y + e, z)[0] - scene(x, y - e, z)[0], nz = scene(x, y, z + e)[0] - scene(x, y, z - e)[0]; const nl = len3(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), ao = Math.max(0, Math.min(1, scene(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06)[0] / 0.06)), sky = 0.5 + 0.5 * ny;
    let k = 0.16 + 0.62 * dif + 0.16 * sky; k *= 0.72 + 0.28 * ao;
    const h = { x, y, z, nx, ny, nz, m: m0, k, px, py };
    if (opt.paint) opt.paint(h);
    const i = py * PW + px; dep[i] = t; matA[i] = h.m;
    const bay = (BAY[(py & 3) * 4 + (px & 3)] / 16 - 0.5) * (opt.dither ?? 0.55);
    toneA[i] = h.tone != null ? h.tone : Math.max(0, Math.min(6, Math.round(h.k * 6.4 + bay)));
  }
  // Innenkontur: an Tiefensprüngen das hintere Pixel abdunkeln
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) { const i = py * PW + px; if (!matA[i]) continue;
    for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const j = (py + b) * PW + px + a; if (px + a < 0 || py + b < 0 || px + a >= PW || py + b >= PH || !matA[j]) continue; if (dep[i] - dep[j] > (opt.edge ?? 0.09)) { toneA[i] = Math.min(toneA[i], 1); break; } } }
  for (let i = 0; i < PW * PH; i++) { const m = matA[i]; if (!m) continue; const col = MAT[m][toneA[i]]; d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255; }
  // Außenkontur (1 px, dunkler Farbton des Nachbarmaterials)
  const out = new Uint8ClampedArray(d);
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) { const i = py * PW + px; if (matA[i]) continue; let m = null;
    for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = px + a, Y = py + b; if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue; if (matA[Y * PW + X]) { m = matA[Y * PW + X]; break; } }
    if (m) { const c0 = MAT[m][0]; out[i * 4] = (c0[0] + OUTL[0]) >> 1; out[i * 4 + 1] = (c0[1] + OUTL[1]) >> 1; out[i * 4 + 2] = (c0[2] + OUTL[2]) >> 1; out[i * 4 + 3] = 255; } }
  im.data.set(out); g.putImageData(im, 0, 0);
  if (opt.post) opt.post(g, { dep, matA, toneA });
  return c;
}

// ---------------------------------------------------------------- Glyphen (9×9) für die Drehsteine: Mittag, Sichel, Stern, Baum, Auge, Tor
export const GLYPH = [
  ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
  ['...####..', '..##.....', '.##......', '.##......', '.##......', '.##......', '.##......', '..##.....', '...####..'],
  ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.', '.#.....#.'],
  ['...###...', '..#####..', '.#######.', '..#####..', '.#######.', '...###...', '....#....', '....#....', '..#####..'],
  ['.........', '..#####..', '.##...##.', '##..#..##', '#..###..#', '##..#..##', '.##...##.', '..#####..', '.........'],
  ['..#####..', '.##...##.', '.#.....#.', '.#.....#.', '.#.....#.', '.#.....#.', '.#.....#.', '.#.....#.', '###...###'],
];
export const GLYPHN = ['Mittag', 'Sichel', 'Stern', 'Baum', 'Auge', 'Tor'];

// ---------------------------------------------------------------- Requisiten
export const PROPS = {
  // Drehstein: Steinscheibe auf Sockel, eingelassenes, leuchtendes Zeichen (6 Stellungen)
  dial: (s = 0, lit = 0) => render((x, y, z) => {
    let b = sd.box(x, y - 0.12, z + 0.04, 0.34, 0.12, 0.26, 0.03), m = 'stone';
    const disc = sd.cylZ(x, y - 0.6, z + 0.04, 0.33, 0.085) ; const rim = sd.torZ(x, y - 0.6, z - 0.05, 0.31, 0.03);
    const post = sd.box(x, y - 0.3, z + 0.04, 0.12, 0.12, 0.07, 0.02);
    let dd = Math.min(b, post); if (disc < dd) { dd = disc; m = 'stone'; } if (rim < dd) { dd = rim; m = 'stone'; }
    return [dd, m];
  }, { paint: h => {
    if (h.nz > 0.75 && len2(h.x, h.y - 0.6) < 0.27) { const gx = Math.floor((h.x + 0.225) / 0.05), gy = Math.floor((0.6 + 0.225 - h.y) / 0.05);
      const on = gx >= 0 && gy >= 0 && gx < 9 && gy < 9 && GLYPH[s][gy][gx] === '#';
      if (on) { h.m = lit ? 'glyphB' : 'glyph'; h.tone = 4 + (h.k > 0.6 ? 2 : 1); } else { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const X = gx + a, Y = gy + b; return X >= 0 && Y >= 0 && X < 9 && Y < 9 && GLYPH[s][Y][X] === '#'; }); if (nb) h.tone = 1; else h.k *= 0.92; } }
    if (h.m === 'stone') { const n = noise3(h.x * 10, h.y * 10, h.z * 10); h.k += (n - 0.5) * 0.08; if (h.y < 0.16 && h.ny < 0.5 && noise3(h.x * 7 + 3, h.y * 7, h.z * 7) > 0.68) h.m = 'moss'; }
  } }),
  // Wurzelsperre: verflochtene Wurzeln, die einen Durchgang verschließen
  roots: () => { const R = []; const add = (pts, r) => { for (let i = 0; i + 1 < pts.length; i++) R.push([...pts[i], ...pts[i + 1], r * (1 - i * 0.06)]); };
    for (let k = 0; k < 5; k++) { const y0 = 0.1 + k * 0.17, z0 = -0.08 + (k % 2) * 0.12, P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([-0.52 + t * 1.04, y0 + Math.sin(t * 6.3 + k * 1.7) * 0.07, z0 + Math.cos(t * 5 + k) * 0.07]); } add(k % 2 ? P.reverse() : P, 0.075 - k * 0.006); }
    for (let k = 0; k < 4; k++) { const x0 = -0.36 + k * 0.24, P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([x0 + Math.sin(t * 5 + k * 2) * 0.08, t * 0.95, 0.02 + Math.cos(t * 4 + k) * 0.06]); } add(P.reverse(), 0.07); }
    return render((x, y, z) => { let dd = 9; for (const q of R) { const v = sd.cap(x, y, z, q[0], q[1], q[2], q[3], q[4], q[5], q[6]); dd = smin(dd, v, 0.05); } return [dd, 'bark']; },
      { paint: h => { const n = noise3(h.x * 22, h.y * 60, h.z * 22); h.k += (n - 0.5) * 0.28; if (h.ny > 0.62 && noise3(h.x * 13, h.y * 13, h.z * 13) > 0.6) h.m = 'moss'; } }); },
  // Schleusenrad: Bronzerad auf Steinsockel mit Wasserrohr
  wheel: () => render((x, y, z) => {
    const base = sd.box(x, y - 0.16, z, 0.36, 0.16, 0.22, 0.03), pipe = sd.cylX(x, y - 0.16, z - 0.12, 0.1, 0.5), stem = sd.cylY(x, y - 0.42, z + 0.02, 0.05, 0.12);
    const rim = sd.torZ(x, y - 0.72, z + 0.02, 0.27, 0.04), hub = sd.cylZ(x, y - 0.72, z + 0.02, 0.07, 0.05);
    let sp = 9; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.2; sp = Math.min(sp, sd.cap(x, y, z, -Math.cos(a) * 0.26, 0.72 - Math.sin(a) * 0.26, -0.02, Math.cos(a) * 0.26, 0.72 + Math.sin(a) * 0.26, -0.02, 0.022)); }
    let knob = 9; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; knob = Math.min(knob, sd.sph(x - Math.cos(a) * 0.31, y - 0.72 - Math.sin(a) * 0.31, z + 0.02, 0.035)); }
    const br = Math.min(rim, hub, sp, knob, stem); let dd = base, m = 'mstone'; if (pipe < dd) { dd = pipe; m = 'bronze'; } if (br < dd) { dd = br; m = 'bronze'; } return [dd, m]; },
    { paint: h => { if (h.m === 'mstone') { h.k += (noise3(h.x * 10, h.y * 10, h.z * 10) - 0.5) * 0.1; if (h.ny > 0.6 && noise3(h.x * 6, 0, h.z * 6) > 0.6) h.m = 'moss'; } if (h.m === 'bronze' && h.ny > 0.4 && noise3(h.x * 12, h.y * 12, h.z * 12) > 0.8) h.m = 'turq'; } }),
  // Sarkophag: Sandsteintrog mit überstehendem, gewölbtem Deckel, Reliefband, goldene Ecken und türkiser Skarabäus vorn
  sarcophagus: () => render((x, y, z) => {
    const plinth = sd.box(x, y - 0.035, z, 0.46, 0.035, 0.28, 0.01);
    const body = sd.box(x, y - 0.2, z, 0.42, 0.14, 0.24, 0.015);
    const lid = sd.box(x, y - 0.385, z, 0.455, 0.045, 0.275, 0.015);
    const top = Math.max(sd.box(x, y - 0.45, z, 0.4, 0.06, 0.23, 0.02), y - 0.43 + Math.abs(z) * 0.32 - 0.06);
    const relief = sd.box(x, y - 0.21, z - 0.24, 0.36, 0.08, 0.015, 0.008);
    let corner = 9; for (const sx of [-1, 1]) corner = Math.min(corner, sd.box(x - sx * 0.41, y - 0.2, z - 0.235, 0.035, 0.145, 0.02, 0.005));
    const scarab = sd.sph((x) / 1.3, (y - 0.21) / 1.0, (z - 0.255) / 0.5, 0.055);
    let dd = Math.min(plinth, body), m = 'sand'; const lt = Math.min(lid, top); if (lt < dd) { dd = lt; m = 'sandL'; }
    if (relief < dd) { dd = relief; m = 'sand'; } if (corner < dd) { dd = corner; m = 'gold'; } if (scarab < dd) { dd = scarab; m = 'turq'; } return [dd, m]; },
    { paint: h => { if (h.m === 'sand' || h.m === 'sandL') h.k += (noise3(h.x * 11, h.y * 11, h.z * 11) - 0.5) * 0.1;
      if (h.m === 'sand' && h.nz > 0.8 && h.z > 0.25 && Math.abs(h.y - 0.21) < 0.075 && Math.abs(h.x) > 0.08 && Math.abs(h.x) < 0.35) { const gx = Math.floor((Math.abs(h.x) - 0.08) / 0.045), gy = Math.floor((h.y - 0.135) / 0.05);
        const pat = [[1, 0, 1, 1, 0, 1], [0, 1, 0, 1, 1, 0], [1, 1, 0, 0, 1, 1]]; if (pat[gy] && pat[gy][gx]) h.tone = 1; }
      if (h.m === 'sandL' && h.ny > 0.6 && Math.abs(h.z) < 0.012) h.tone = 2;
      if (h.m === 'gold' && h.ny > 0.5) h.tone = 6; } }),
  // Zahnradwerk: Eisenkasten, großes und kleines Messingrad (Zähne als Klötzchen), Kurbel
  gears: () => { const cog = (x, y, z, R, n, th) => { let d2 = sd.cylZ(x, y, z, R, th); const a = Math.atan2(y, x), sec = 2 * Math.PI / n, k = Math.round(a / sec) * sec, c = Math.cos(-k), s2 = Math.sin(-k);
      const rx = x * c - y * s2, ry = x * s2 + y * c; d2 = Math.min(d2, sd.box(rx - R, ry, z, 0.05, R * 0.16, th, 0.006));
      d2 = Math.max(d2, -Math.max(Math.abs(len2(x, y) - R * 0.6) - R * 0.17, -(z + th - 0.02)));
      return d2; };
    return render((x, y, z) => {
      const box = sd.box(x, y - 0.17, z + 0.06, 0.4, 0.17, 0.22, 0.02), lip = sd.box(x, y - 0.33, z + 0.06, 0.42, 0.02, 0.24, 0.01);
      const g1 = cog(x + 0.1, y - 0.6, z + 0.02, 0.21, 10, 0.05), g1h = sd.cylZ(x + 0.1, y - 0.6, z - 0.03, 0.05, 0.03);
      const g2 = cog(x - 0.24, y - 0.5, z + 0.0, 0.12, 7, 0.045), g2h = sd.cylZ(x - 0.24, y - 0.5, z - 0.045, 0.035, 0.03);
      const crank = Math.min(sd.cap(x, y, z, 0.4, 0.2, 0.06, 0.5, 0.2, 0.06, 0.025), sd.cap(x, y, z, 0.5, 0.2, 0.06, 0.5, 0.34, 0.06, 0.025), sd.sph(x - 0.5, y - 0.36, z - 0.06, 0.04));
      let dd = Math.min(box, lip), m = 'iron'; const br = Math.min(g1, g1h, g2, g2h); if (br < dd) { dd = br; m = 'brass'; } if (crank < dd) { dd = crank; m = 'wood'; } return [dd, m]; },
      { step: 0.5, paint: h => { if (h.m === 'iron') { h.k += (noise3(h.x * 14, h.y * 14, h.z * 14) - 0.5) * 0.08; const rv = [[-0.34, 0.08], [0.34, 0.08], [-0.34, 0.26], [0.34, 0.26]].some(([a, b]) => Math.abs(h.x - a) < 0.022 && Math.abs(h.y - b) < 0.022 && h.nz > 0.8); if (rv) { h.m = 'brass'; h.tone = 5; } } } }); },
  // Lichtquelle: leuchtender Kristall im Messing-Dreibein
  emitter: () => render((x, y, z) => {
    let legs = 9; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; legs = Math.min(legs, sd.cap(x, y, z, Math.cos(a) * 0.3, 0.0, Math.sin(a) * 0.24, Math.cos(a) * 0.08, 0.42, Math.sin(a) * 0.06, 0.03)); }
    const ring = sd.torZ(x, y - 0.46, z, 0.13, 0.03), ring2 = len2(len2(x, z) - 0.12, y - 0.44) - 0.028;
    const cx = x, cy = (y - 0.66) / 1.7, cz = z, crys = sd.oct(cx, cy, cz, 0.17) * 1.0;
    let dd = Math.min(legs, ring2), m = 'brass'; if (crys < dd) { dd = crys; m = 'crystal'; } return [dd, m]; },
    { paint: h => { if (h.m === 'crystal') { h.tone = h.nx < 0 ? (h.ny > 0 ? 6 : 4) : (h.ny > 0 ? 4 : 2); if (Math.abs(h.x) < 0.01) h.tone = 5; } },
      post: g => { g.fillStyle = '#fff6d0'; for (const [x, y] of [[20, 18], [44, 24], [16, 34], [47, 40]]) { g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 2, y, 5, 1); } g.fillStyle = '#ffe28a'; for (const [x, y] of [[26, 10], [40, 13]]) g.fillRect(x, y, 2, 2); } }),
};

// Vorhängeschloss für das Schlüsseltor (handgepixelt, 2 px je Punkt im Spiel)
export const PADLOCK = ['..####..', '.#....#.', '.#....#.', '########', '#ooooooo', '#oo##ooo', '#oo##ooo', '#ooo#ooo', '#ooooooo', '########'];
export function padlockImg() { const c = document.createElement('canvas'); c.width = 16; c.height = 20; const g = c.getContext('2d'), M = MAT.lock;
  PADLOCK.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; const col = ch === '#' ? (y < 3 ? M[2] : [40, 26, 22]) : y < 5 ? M[5] : y > 7 ? M[2] : M[4]; g.fillStyle = `rgb(${col})`; g.fillRect(x * 2, y * 2, 2, 2); }));
  g.fillStyle = 'rgb(' + M[6] + ')'; g.fillRect(2, 10, 2, 2); return c; }
