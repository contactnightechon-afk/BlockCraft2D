// Einstellungen des mystischen Zwiel-Trailers (Welt „Mondwasser“ im Testfenster). Musik: tools/zwiel_trailer_musik.py,
// ein Takt = 100 Bilder bei 30 fps, 22 Takte + Nachhall = 2290 Bilder.
//   Tag (1–4) → Nacht (5–7) → „Doch dann …“ (8) → Zwiel erwacht (9–12) → Aufbau (13–18) → „ZWIEL“ (19–20) → Logo (21–22)
import * as T from './trailer_rec.js';
import { zwiel, ZWC, Z, phenStart } from '../js/zwiel.js';

const { G, R } = T;
const H = h => { G.time = Math.floor(G.time) + h / 24; };
const at = (x, y, h, hide = true) => { H(h); T.travel(0, x + 0.5, y + 0.5); T.hideHero(hide); G.mobs.length = 0; G.fx.length = 0; G.shots.length = 0; G.event = null; };
const near = (kind, n, cx, cy, r = 4, lv = 3) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random(), d = r * (0.4 + Math.random() * 0.6); G.spawnMob(kind, cx + Math.cos(a) * d, cy + Math.sin(a) * d, lv); } };
const pan = (dx, dy) => () => { G.player.x += dx; G.player.y += dy; };
const off = () => { zwiel('off'); G.flags.zwWait = 1e9; zoom(3); };
const zw = () => { zwiel('fast'); zoom(4); };
const env = T.env;

// Text mittig, ruhig und hell; Zwiel-Texte mit grünlichem Schein
function say(g, a, s, { y = 0.5, size = 64, col = '#f4f8ff', glow = 'rgba(200,220,255,.35)', sub } = {}) {
  if (a <= 0) return; const W = R.cv.width, Hh = R.cv.height; g.globalAlpha = a;
  const grd = g.createRadialGradient(W / 2, Hh * y, 40, W / 2, Hh * y, W * 0.42); grd.addColorStop(0, 'rgba(4,6,14,.5)'); grd.addColorStop(1, 'rgba(4,6,14,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, Hh);
  T.txt(g, s, W / 2, Hh * y + size * 0.35, size, col, '#101828', null, glow, 3);
  if (sub) T.txt(g, sub, W / 2, Hh * y + size * 0.35 + 64, 30, '#cfe6ff', '#101828', null, null, 8);
  g.globalAlpha = 1;
}
const ZG = { col: '#e8ffe4', glow: 'rgba(150,255,170,.55)' };
// Kamera näher (ganzzahliger Maßstab, wie render.js resize() ihn setzt) – die Formen sollen groß im Bild sein
function zoom(s) { R.scale = s; R.vw = Math.ceil(R.cv.width / s); R.vh = Math.ceil(R.cv.height / s); R.light.width = Math.ceil(R.vw / 4) + 2; R.light.height = Math.ceil(R.vh / 4) + 2; R.lg = R.light.getContext('2d'); }
// Farbstimmung nur für den Trailer: dunkler, grün-türkis, Vignette (k = Stärke)
function grade(g, k) {
  if (k <= 0) return; const W = R.cv.width, Hh = R.cv.height; g.save();
  g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(${Math.round(255 - 120 * k)},${Math.round(255 - 40 * k)},${Math.round(255 - 70 * k)},1)`; g.fillRect(0, 0, W, Hh);
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(110,255,200,${0.35 * k})`; g.fillRect(0, 0, W, Hh);
  g.globalCompositeOperation = 'source-over'; const v = g.createRadialGradient(W / 2, Hh / 2, Hh * 0.35, W / 2, Hh / 2, W * 0.62); v.addColorStop(0, 'rgba(2,10,8,0)'); v.addColorStop(1, `rgba(2,10,8,${0.75 * k})`); g.fillStyle = v; g.fillRect(0, 0, W, Hh);
  g.restore();
}
const Z1 = g => grade(g, 1);
// Wesen rufen und ins Bild holen (zwiel('wesen') setzt sie 7–9 Kacheln weit weg)
function wesen(kind, dx, dy) { zwiel('wesen', kind); const L = window.ZW.ZM.list, e = L[L.length - 1]; if (e) { e.x = G.player.x + dx; e.y = G.player.y + dy; if (e.tx != null) { e.tx = e.x; e.ty = e.y; } } }
const line = (s, a, b, o = {}) => (g, i) => say(g, env(i, a, b, 18, 16), s, o);
const over = (...fs) => (g, i, n) => { for (const f of fs) f(g, i, n); };
const fade = (k0, k1) => (g, i, n) => T.black(g, Math.max(k0 ? 1 - i / k0 : 0, k1 ? (i - (n - k1)) / k1 : 0));
const flashAt = (at, k, col) => (g, i) => T.flash(g, i >= at && i < at + k ? 0.8 * (1 - (i - at) / k) : 0, col);
// Großer Titel „ZWIEL“
function title(g, a, sc = 1) {
  const W = R.cv.width, Hh = R.cv.height; g.globalAlpha = a;
  const grd = g.createRadialGradient(W / 2, Hh * 0.46, 30, W / 2, Hh * 0.46, W * 0.5); grd.addColorStop(0, 'rgba(6,20,14,.55)'); grd.addColorStop(1, 'rgba(6,20,14,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, Hh);
  T.txt(g, 'ZWIEL', W / 2, Hh * 0.5, Math.round(230 * sc), '#eaffe6', '#2a5a3a', '#0c2418', 'rgba(140,255,160,.7)', 30);
  T.txt(g, 'WEDER TAG NOCH NACHT', W / 2, Hh * 0.5 + 92 * sc, Math.round(40 * sc), '#cfe6ff', '#101828', null, 'rgba(140,255,200,.4)', 16);
  g.globalAlpha = 1;
}

export function build(B) { // B: Fundorte { meadow, flowers, mystic, forest, village, lake }
  const S = [];
  const add = (f, o) => { const s = { f, ...o }; const ov = s.over; s.over = ov ? (g, i) => ov(g, i, f) : null; S.push(s); };
  // ---- Tag (Takt 1–4)
  add(200, { setup() { off(); at(B.flowers.x, B.flowers.y, 9.5); near('butterfly', 5, G.player.x + 3, G.player.y, 6); near('bee', 3, G.player.x + 5, G.player.y + 1, 4); },
    step: pan(0.02, 0), over: over(fade(45, 0), line('Es gibt den Tag.', 40, 185)) });
  add(200, { setup() { off(); at(B.meadow.x, B.meadow.y, 11.5, false); near('horse', 4, G.player.x + 6, G.player.y - 1, 3); near('deer', 2, G.player.x - 6, G.player.y + 2, 2); },
    step(i) { T.input(0.35, 0.02); }, over: line('… so wie du ihn kennst.', 20, 185) });
  // ---- Nacht (Takt 5–7): Abend wird Nacht im Zeitraffer, dann Glühwürmchen
  add(150, { setup() { off(); at(B.lake.x, B.lake.y, 18); }, step(i) { H(18 + 4.6 * i / 150); G.player.x += 0.012; }, over: line('Es gibt die Nacht.', 25, 140) });
  add(150, { setup() { off(); at(B.mystic.x, B.mystic.y, 23.4); near('firefly', 9, G.player.x + 2, G.player.y, 7); }, step: pan(-0.015, 0), over: line('… so wie du sie kennst.', 10, 140) });
  // ---- „Doch dann …“ (Takt 8): die Nacht wird schwarz und still
  add(100, { setup() { off(); at(B.forest.x, B.forest.y, 23.6, false); hero(0); G.player.dir = 'right'; }, pre: 30,
    over: over((g, i) => T.black(g, Math.min(0.88, i / 40)), line('Doch dann …', 30, 100, { size: 72 })) });
  // ---- Zwiel erwacht (Takt 9–12): dieselbe Stelle, das grüne Dämmerlicht kriecht herein
  add(200, { setup() { ZWC.rampIn = 9; zwiel('start'); }, pre: 0, step(i) { if (i === 120) phenStart('circles'); },
    over: over((g, i) => grade(g, Math.min(1, i / 150)), (g, i) => T.black(g, 0.88 * (1 - i / 50)), line('Weder Tag …', 90, 195, ZG)) });
  add(200, { setup() { at(B.lake.x + 4, B.lake.y, 23.9, true); zw(); }, pre: 40, warm(i) { if (i === 5) phenStart('lights'); if (i === 20) phenStart('waterform'); },
    step: pan(0.012, 0), over: over(Z1, line('… noch Nacht.', 20, 185, ZG)) });
  // ---- Aufbau (Takt 13–18)
  add(100, { setup() { at(B.meadow.x + 10, B.meadow.y + 4, 14); zw(); }, pre: 40, warm(i) { if (i === 10) phenStart('flock'); }, step: pan(-0.02, 0),
    over: over(Z1, flashAt(0, 8, '#d8ffd0'), line('Formen, die niemand gebaut hat', 8, 96, ZG)) });
  add(100, { setup() { at(B.forest.x + 6, B.forest.y + 3, 14); zw(); }, pre: 40, warm(i) { if (i === 5) wesen('schweb', -3, -1); if (i === 15) wesen('hueter', 3, 0.5); }, step: pan(0.015, 0),
    over: over(Z1, line('Wesen, die sonst niemand sieht', 8, 96, ZG)) });
  add(100, { setup() { at(B.forest.x - 6, B.forest.y - 2, 14); zw(); }, pre: 30, warm(i) { if (i === 10) phenStart('ghosttrees'); if (i === 20) phenStart('distort'); }, step: pan(0.02, 0.005), over: Z1 });
  add(100, { setup() { at(B.meadow.x - 8, B.meadow.y - 4, 14); zw(); }, pre: 50, warm(i) { if (i === 2) phenStart('giant'); if (i === 8) wesen('still', 4, 1); }, step: pan(0.01, 0),
    over: over(Z1, line('Es kommt, wann es will.', 8, 96, ZG)) });
  add(100, { setup() { at(B.flowers.x + 6, B.flowers.y, 14); zw(); }, pre: 50, warm(i) { if (i === 30) phenStart('unison'); if (i === 10) wesen('schweb', -2.5, -1); }, step: pan(-0.015, 0.005),
    over: over(Z1, flashAt(0, 6, '#d8ffd0')) });
  add(100, { setup() { at(B.forest.x, B.forest.y, 14, false); hero(0); G.player.dir = 'right'; zw(); }, pre: 40, warm(i) { if (i === 2) phenStart('huge'); if (i === 12) phenStart('circles'); },
    over: over(Z1, line('Und es geht, wie es kam.', 8, 96, ZG)) });
  // ---- „ZWIEL“ (Takt 19–20): Titelschlag über der Szene, dann Schimmern
  add(200, { setup() { at(B.forest.x + 2, B.forest.y + 1, 14); zw(); }, pre: 40, warm(i) { if (i === 5) phenStart('flock'); if (i === 25) phenStart('circles'); }, step: pan(0.006, 0),
    over: (g, i) => { grade(g, 1); T.black(g, 0.2); title(g, Math.min(1, i / 4), 1 + Math.max(0, 0.15 - i * 0.012)); T.flash(g, i < 10 ? 0.9 * (1 - i / 10) : 0, '#eaffe6'); } });
  // ---- Logo (Takt 21–22 + Nachhall)
  add(290, { setup() {}, pre: 0, step() {},
    over: (g, i) => { T.keyart(g, 1, 1.03 + i * 0.0002); T.black(g, 0.3); T.logo(g, 1, 1); T.stamp(g, 1, 'ALPHA 1.0', 1);
      T.caption(g, Math.min(1, i / 20), 'Zwiel – die dritte Tageszeit', 'Selten. Unvorhersehbar. Jetzt im Spiel.'); T.flash(g, i < 8 ? 0.9 * (1 - i / 8) : 0); T.black(g, (i - 215) / 70); } });
  return S;
}
function hero(i) { G.act = i; }
export const total = S => S.reduce((a, s) => a + s.f, 0);
