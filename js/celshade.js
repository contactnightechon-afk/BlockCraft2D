// Cel-Shading (abgenommen als „Test 3“, 11.12.2026; am 12.12.2026 auf Variante D umgestellt: sanfter Schatten + scharfes Skalieren,
// siehe tools/sprite_schaerfe.html): Figuren, Bäume und Objekte bekommen einen leichten, kühlen Schatten, ein Randlicht oben links und
// einen schrägen Schlagschatten nach rechts unten. Der Boden bleibt, wie er ist.
// Umsetzung: Die Zeichenfunktion der Spielfläche wird umhüllt. Jedes Sprite (Ausschnitt eines Bildes) wird beim ersten Zeichnen
// einmal schattiert und gemerkt; danach kostet es nur noch einen zusätzlichen Schattenaufruf. Gespiegelte Sprites bekommen eine
// eigene Fassung mit gespiegeltem Licht, damit das Licht immer von links oben kommt.
export const CEL = { on: localStorage.bcpCel !== '0', active: false };
export const setCel = v => { CEL.on = v; localStorage.bcpCel = v ? '1' : '0'; };
// Weltphasen (Zwiel, phase.js) verändern die Schlagschatten: a = Deckkraft, k = Schräge (negativ = andere Seite), q = Länge, soft = weiche Ränder (px)
export const CELX = { a: 1, k: 1, q: 1, soft: 0 };

const LV = (() => { const x = -0.55, y = -0.62, z = 0.56, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; })();
const SK = 0.75, SQ = 0.42, SA = 0.34;            // Schattenschräge, -stauchung, -deckkraft
const BUDGET = matchMedia('(pointer: coarse)').matches ? 2.5 : 5; // ms je Bild für neue Sprites (Handy knapper), der Rest folgt in den nächsten Bildern
const cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
const IMGS = new WeakMap();                        // Bild → Map(Ausschnitt → Ergebnis)
let spent = 0, frameT = 0;

function shadeSprite(oDI, img, sx, sy, sw, sh, mirror) {
  const c = document.createElement('canvas'); c.width = sw; c.height = sh; const g = c.getContext('2d', { willReadFrequently: true });
  oDI.call(g, img, sx, sy, sw, sh, 0, 0, sw, sh);
  const id = g.getImageData(0, 0, sw, sh), d = id.data, N = sw * sh; let tr = 0;
  for (let i = 0; i < N; i++) if (d[i * 4 + 3] < 100) tr++;
  if (tr <= N * 0.05 || tr >= N * 0.97) return null; // volle Kacheln (Wasser, Böden) und fast leere Bilder bleiben unverändert
  // Abstand zum Rand → Kuppelhöhe, dazu feines Relief aus der Helligkeit
  const D = new Float32Array(N); for (let i = 0; i < N; i++) D[i] = d[i * 4 + 3] < 100 ? 0 : 1e9;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const i = y * sw + x; if (!D[i]) continue; let v = D[i];
    v = x > 0 ? Math.min(v, D[i - 1] + 1) : 1; v = y > 0 ? Math.min(v, D[i - sw] + 1) : Math.min(v, 1);
    if (x > 0 && y > 0) v = Math.min(v, D[i - sw - 1] + 1.41); if (x < sw - 1 && y > 0) v = Math.min(v, D[i - sw + 1] + 1.41); D[i] = v; }
  for (let y = sh - 1; y >= 0; y--) for (let x = sw - 1; x >= 0; x--) { const i = y * sw + x; if (!D[i]) continue; let v = D[i];
    v = x < sw - 1 ? Math.min(v, D[i + 1] + 1) : Math.min(v, 1); v = y < sh - 1 ? Math.min(v, D[i + sw] + 1) : Math.min(v, 1);
    if (x < sw - 1 && y < sh - 1) v = Math.min(v, D[i + sw + 1] + 1.41); if (x > 0 && y < sh - 1) v = Math.min(v, D[i + sw - 1] + 1.41); D[i] = v; }
  let mx = 1; for (let i = 0; i < N; i++) if (D[i] < 1e8 && D[i] > mx) mx = D[i]; const R = Math.max(4, mx * 0.9);
  const Z = new Float32Array(N);
  for (let i = 0; i < N; i++) { if (!D[i]) continue; const t = Math.min(1, D[i] / R); Z[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * R; }
  let bottom = 0; for (let y = sh - 1; y >= 0 && !bottom; y--) for (let x = 0; x < sw; x++) if (D[y * sw + x]) { bottom = y; break; }
  const lx = mirror ? -LV[0] : LV[0];
  // Sanfte Fassung (12.12.2026, Variante D): Die harte Schattenhälfte und das grelle Glanzlicht haben die gemalten Details
  // der Sprites zugedeckt (halbe Gesichter blau, Bärte überstrahlt). Jetzt nur noch ein leichter, kühler Schatten, Randlicht und Bodennähe.
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const i = y * sw + x, o = i * 4; if (!D[i]) continue;
    const zl = x > 0 ? Z[i - 1] : 0, zr = x < sw - 1 ? Z[i + 1] : 0, zu = y > 0 ? Z[i - sw] : 0, zd = y < sh - 1 ? Z[i + sw] : 0;
    const nx = (zl - zr) * 0.5, ny = (zu - zd) * 0.5, dot = (nx * lx + ny * LV[1] + LV[2]) / Math.hypot(nx, ny, 1);
    let r = d[o], gg = d[o + 1], b = d[o + 2];
    if (dot < 0.42) { r *= 0.88; gg *= 0.9; b = b * 0.94 + 6; }
    if (D[i] <= 1.2 && dot > 0.7) { r += 18; gg += 16; b += 10; }
    const ao = Math.max(0, (y - bottom * 0.75) / (bottom * 0.25 + 1)); r *= 1 - ao * 0.18; gg *= 1 - ao * 0.18; b *= 1 - ao * 0.12;
    d[o] = cl(r); d[o + 1] = cl(gg); d[o + 2] = cl(b); }
  g.putImageData(id, 0, 0);
  const sil = document.createElement('canvas'); sil.width = sw; sil.height = sh; const sg = sil.getContext('2d');
  oDI.call(sg, img, sx, sy, sw, sh, 0, 0, sw, sh); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a2440'; sg.fillRect(0, 0, sw, sh);
  return { c, sil, bottom };
}

// g: Zeichenfläche des Spiels. Nur während CEL.active (Welt-Sprites) wird schattiert; Boden-Bilder (512er), Effekte und Schrift nicht.
// Scharfes Skalieren (12.12.2026, Variante D): Sprites werden fast nie ganzzahlig gezeichnet (Figuren z. B. 0,62 × Maßstab).
// Mit „nächstem Pixel“ fallen dabei Pixelreihen weg oder werden ungleich breit, Gesichter wirken schief. Darum: Bild einmal
// ganzzahlig hochrechnen (gemerkt) und dann geglättet auf die Zielgröße bringen. Ganzzahlige Maßstäbe bleiben wie bisher.
const BIG = new WeakMap();
function sharpDraw(ctx, oDI, src, sx, sy, sw, sh, dst, scale, holder, hkey) {
  const [dx, dy, dw, dh] = dst;
  if (Math.abs(scale - Math.round(scale)) < 0.03) return oDI.call(ctx, src, sx, sy, sw, sh, dx, dy, dw, dh);
  const k = Math.min(4, Math.max(1, Math.ceil(scale - 0.03)));
  let src2 = src, bx = sx, by = sy;
  if (k > 1) {
    let H = BIG.get(holder); if (!H) { H = new Map(); BIG.set(holder, H); }
    const key = hkey + '|' + k; let c = H.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = sw * k; c.height = sh * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; oDI.call(g, src, sx, sy, sw, sh, 0, 0, sw * k, sh * k); H.set(key, c); }
    src2 = c; bx = 0; by = 0; sw *= k; sh *= k;
  }
  const sm = ctx.imageSmoothingEnabled, sq = ctx.imageSmoothingQuality; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  oDI.call(ctx, src2, bx, by, sw, sh, dx, dy, dw, dh);
  ctx.imageSmoothingEnabled = sm; ctx.imageSmoothingQuality = sq;
}

export function installCel(g) {
  const oDI = CanvasRenderingContext2D.prototype.drawImage;
  g.drawImage = function (img, ...a) {
    if (!CEL.active || !img || !(img.width > 0) || img.noCel) return oDI.call(this, img, ...a);
    let sx = 0, sy = 0, sw = img.width, sh = img.height, dst;
    if (a.length === 8) { [sx, sy, sw, sh] = a; dst = a.slice(4); } else if (a.length === 4) dst = a; else if (a.length === 2) dst = [a[0], a[1], sw, sh];
    if (!dst || sw > 220 || sh > 220 || sw < 10 || sh < 10) return oDI.call(this, img, ...a);
    const T = this.getTransform(), mirror = T.a < 0, key = sx + ',' + sy + ',' + sw + ',' + sh + (mirror ? 'm' : '');
    const scale = Math.hypot(T.a, T.b) * Math.abs(dst[2]) / sw;
    if (!CEL.on) return sharpDraw(this, oDI, img, sx, sy, sw, sh, dst, scale, img, key);
    let M = IMGS.get(img); if (!M) { M = new Map(); IMGS.set(img, M); }
    let s = M.get(key);
    if (s === undefined) {
      const now = performance.now(); if (now - frameT > 30) { frameT = now; spent = 0; }
      if (spent > BUDGET) return sharpDraw(this, oDI, img, sx, sy, sw, sh, dst, scale, img, key);
      try { s = shadeSprite(oDI, img, sx, sy, sw, sh, mirror); } catch (e) { s = null; }
      spent += performance.now() - now; M.set(key, s);
    }
    if (!s) return sharpDraw(this, oDI, img, sx, sy, sw, sh, dst, scale, img, key);
    const [dx, dy, dw, dh] = dst, Yb = dy + (s.bottom + 1) * (dh / sh), k = (mirror ? -SK : SK) * CELX.k, q = SQ * CELX.q;
    this.save(); this.globalAlpha *= SA * CELX.a; this.transform(1, 0, -k, -q, k * Yb, Yb * (1 + q)); oDI.call(this, s.sil, 0, 0, sw, sh, dx, dy, dw, dh);
    if (CELX.soft) { this.globalAlpha *= 0.45; oDI.call(this, s.sil, 0, 0, sw, sh, dx + CELX.soft, dy - CELX.soft, dw, dh); oDI.call(this, s.sil, 0, 0, sw, sh, dx - CELX.soft, dy + CELX.soft, dw, dh); }
    this.restore();
    return sharpDraw(this, oDI, s.c, 0, 0, sw, sh, dst, scale, s, 'c');
  };
}
