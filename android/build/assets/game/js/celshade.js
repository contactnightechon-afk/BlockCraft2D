// Cel-Shading (abgenommen als „Test 3“, 11.12.2026): Figuren, Bäume und Objekte bekommen eine harte Licht- und eine kühle
// Schattenseite, ein warmes Randlicht oben links und einen schrägen Schlagschatten nach rechts unten. Der Boden bleibt, wie er ist.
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
  for (let i = 0; i < N; i++) { if (!D[i]) continue; const t = Math.min(1, D[i] / R), o = i * 4; Z[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * R + ((d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11) / 255) * 3; }
  let bottom = 0; for (let y = sh - 1; y >= 0 && !bottom; y--) for (let x = 0; x < sw; x++) if (D[y * sw + x]) { bottom = y; break; }
  const lx = mirror ? -LV[0] : LV[0];
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const i = y * sw + x, o = i * 4; if (!D[i]) continue;
    const zl = x > 0 ? Z[i - 1] : 0, zr = x < sw - 1 ? Z[i + 1] : 0, zu = y > 0 ? Z[i - sw] : 0, zd = y < sh - 1 ? Z[i + sw] : 0;
    const nx = (zl - zr) * 0.5, ny = (zu - zd) * 0.5, dot = (nx * lx + ny * LV[1] + LV[2]) / Math.hypot(nx, ny, 1);
    let r = d[o], gg = d[o + 1], b = d[o + 2];
    if (dot > 0.86) { r = r * 1.28 + 26; gg = gg * 1.24 + 20; b = b * 1.1 + 4; }       // Glanzlicht (warm)
    else if (dot > 0.5) { r = r * 1.08 + 6; gg = gg * 1.06 + 4; }                    // Lichtseite
    else { r = r * 0.62 + 4; gg = gg * 0.66 + 8; b = b * 0.8 + 30; }                 // Schattenseite (kühl, harte Kante)
    if (D[i] <= 1.2 && dot > 0.6) { r += 30; gg += 28; b += 18; }                    // Randlicht
    const ao = Math.max(0, (y - bottom * 0.7) / (bottom * 0.3 + 1)); r *= 1 - ao * 0.35; gg *= 1 - ao * 0.35; b *= 1 - ao * 0.25; // Bodennähe dunkler
    d[o] = cl(r); d[o + 1] = cl(gg); d[o + 2] = cl(b); }
  g.putImageData(id, 0, 0);
  const sil = document.createElement('canvas'); sil.width = sw; sil.height = sh; const sg = sil.getContext('2d');
  oDI.call(sg, img, sx, sy, sw, sh, 0, 0, sw, sh); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1a2440'; sg.fillRect(0, 0, sw, sh);
  return { c, sil, bottom };
}

// g: Zeichenfläche des Spiels. Nur während CEL.active (Welt-Sprites) wird schattiert; Boden-Bilder (512er), Effekte und Schrift nicht.
export function installCel(g) {
  const oDI = CanvasRenderingContext2D.prototype.drawImage;
  g.drawImage = function (img, ...a) {
    if (!CEL.on || !CEL.active || !img || !(img.width > 0) || img.noCel) return oDI.call(this, img, ...a);
    let sx = 0, sy = 0, sw = img.width, sh = img.height, dst;
    if (a.length === 8) { [sx, sy, sw, sh] = a; dst = a.slice(4); } else if (a.length === 4) dst = a; else if (a.length === 2) dst = [a[0], a[1], sw, sh];
    if (!dst || sw > 220 || sh > 220 || sw < 10 || sh < 10) return oDI.call(this, img, ...a);
    const T = this.getTransform(), mirror = T.a < 0, key = sx + ',' + sy + ',' + sw + ',' + sh + (mirror ? 'm' : '');
    let M = IMGS.get(img); if (!M) { M = new Map(); IMGS.set(img, M); }
    let s = M.get(key);
    if (s === undefined) {
      const now = performance.now(); if (now - frameT > 30) { frameT = now; spent = 0; }
      if (spent > BUDGET) return oDI.call(this, img, ...a); // später schattieren
      try { s = shadeSprite(oDI, img, sx, sy, sw, sh, mirror); } catch (e) { s = null; }
      spent += performance.now() - now; M.set(key, s);
    }
    if (!s) return oDI.call(this, img, ...a);
    const [dx, dy, dw, dh] = dst, Yb = dy + (s.bottom + 1) * (dh / sh), k = (mirror ? -SK : SK) * CELX.k, q = SQ * CELX.q;
    this.save(); this.globalAlpha *= SA * CELX.a; this.transform(1, 0, -k, -q, k * Yb, Yb * (1 + q)); oDI.call(this, s.sil, 0, 0, sw, sh, dx, dy, dw, dh);
    if (CELX.soft) { this.globalAlpha *= 0.45; oDI.call(this, s.sil, 0, 0, sw, sh, dx + CELX.soft, dy - CELX.soft, dw, dh); oDI.call(this, s.sil, 0, 0, sw, sh, dx - CELX.soft, dy + CELX.soft, dw, dh); }
    this.restore();
    return oDI.call(this, s.c, 0, 0, sw, sh, dx, dy, dw, dh);
  };
}
