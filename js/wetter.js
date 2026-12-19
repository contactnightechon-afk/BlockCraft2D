// ---------- Wetter (Oberwelt): klar, Regen, Gewitter, Nebel, Schnee ----------
// Gesetzt per Chat (/wetter …), gespeichert in G.flags.wx. Wechsel blendet über ~2,5 Sekunden über.
// Gezeichnet über Welt und Licht (render.js), in Pixeln wie das Spiel: Regenstriche mit Spritzern, Blitze, treibende Nebelbänke, Flocken.
import { hash, clamp } from './util.js';
import { mk } from './art.js';

export const WETTER = {
  klar: { n: 'Klar', alias: ['sonne', 'sonnig', 'clear'] },
  regen: { n: 'Regen', alias: ['rain'] },
  gewitter: { n: 'Gewitter', alias: ['sturm', 'blitz', 'thunder'] },
  nebel: { n: 'Nebel', alias: ['fog', 'dunst'] },
  schnee: { n: 'Schnee', alias: ['snow', 'schneefall'] },
};
const A = { regen: 0, gewitter: 0, nebel: 0, schnee: 0 };
let flash = 0, flash2 = 0, nextBolt = 4;
const wrap = (v, m) => ((v % m) + m) % m;

export function drawWeather(G, g, ox, oy, vw, vh, t, dt) {
  const cur = G.flags.wx || 'klar';
  for (const k in A) A[k] = clamp(A[k] + (k === cur ? 1 : -1) * dt / 2.5, 0, 1);
  const rain = Math.max(A.regen, A.gewitter), storm = A.gewitter, night = 1 - (G.dark || 0) * 0.55;
  if (rain + A.nebel + A.schnee + flash < 0.002) return;
  // Wolkendecke: etwas dunkler und kühler
  const ov = rain * 0.14 + storm * 0.16; if (ov > 0) { g.fillStyle = `rgba(28,36,62,${ov})`; g.fillRect(0, 0, vw, vh); }
  if (A.nebel > 0) drawFog(g, ox, oy, vw, vh, t, A.nebel);
  if (rain > 0) drawRain(g, ox, oy, vw, vh, t, rain, storm, night);
  if (A.schnee > 0) drawSnow(g, ox, oy, vw, vh, t, A.schnee, night);
  // Blitze: heller Schlag, kurz danach ein zweites Flackern
  if (storm > 0.6) { nextBolt -= dt; if (nextBolt <= 0) { flash = 1; flash2 = 0.25 + Math.random() * 0.2; nextBolt = 5 + Math.random() * 11; } }
  if (flash > 0) { g.fillStyle = `rgba(236,240,255,${flash * 0.5})`; g.fillRect(0, 0, vw, vh); flash = Math.max(0, flash - dt * 3.2); if (flash === 0 && flash2 > 0) { flash = 0.6; flash2 = 0; } }
}
function drawRain(g, ox, oy, vw, vh, t, a, storm, night) {
  const W2 = vw + 40, H2 = vh + 40, n = Math.round(vw * vh / 2400 * a * (1 + storm * 0.8)), wind = 0.22 + storm * 0.18;
  g.fillStyle = `rgba(186,206,255,${0.55 * night})`;
  for (let i = 0; i < n; i++) {
    const sp = 330 + hash(i, 1, 501) * 170 + storm * 90, len = 6 + ((hash(i, 2, 501) * 5) | 0);
    const y = wrap(hash(i, 3, 501) * H2 - oy + t * sp, H2) - 20, x = wrap(hash(i, 4, 501) * W2 - ox - t * sp * wind, W2) - 20;
    for (let j = 0; j < len; j += 2) g.fillRect(Math.round(x + j * wind), Math.round(y - j), 1, 2);
  }
  // Spritzer am Boden: kleine Kreuze, die kurz aufleuchten
  const m = Math.round(vw * vh / 5200 * a * (1 + storm));
  for (let i = 0; i < m; i++) { const ph = t * 2.6 + hash(i, 5, 501) * 9, cyc = Math.floor(ph), life = ph - cyc; if (life > 0.35) continue;
    const x = Math.round(wrap(hash(i, cyc, 502) * vw * 1.3 - ox * 0, vw)), y = Math.round(wrap(hash(cyc, i, 503) * vh * 1.3, vh)), r = life < 0.12 ? 1 : 2;
    g.fillStyle = `rgba(210,226,255,${(0.7 - life * 1.8) * night})`; g.fillRect(x - r, y, 1, 1); g.fillRect(x + r, y, 1, 1); g.fillRect(x, y - 1, 1, 1); }
}
// Nebelbank: weiche Pixelwolke aus 4-px-Blöcken (einmal gemalt)
let FOG = null;
function fogImg() {
  if (FOG) return FOG; const W2 = 48, H2 = 20; FOG = mk(W2 * 4, H2 * 4); const q = FOG.getContext('2d');
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const ex = (x - W2 / 2 + 0.5) / (W2 / 2), ey = (y - H2 / 2 + 0.5) / (H2 / 2), e = ex * ex + ey * ey + (hash(x >> 1, y, 507) - 0.5) * 0.35 + Math.sin(x * 0.5) * 0.08;
    if (e < 1) { q.fillStyle = `rgba(226,230,238,${e < 0.35 ? 0.5 : e < 0.7 ? 0.32 : 0.16})`; q.fillRect(x * 4, y * 4, 4, 4); } }
  return FOG;
}
function drawFog(g, ox, oy, vw, vh, t, a) {
  g.fillStyle = `rgba(206,212,224,${0.24 * a})`; g.fillRect(0, 0, vw, vh);
  const im = fogImg(), CW = 170, CH = 90; g.globalAlpha = a;
  for (let cy = Math.floor(oy / CH) - 1; cy <= Math.floor((oy + vh) / CH) + 1; cy++) for (let cx = Math.floor(ox / CW) - 2; cx <= Math.floor((ox + vw) / CW) + 1; cx++) {
    const h = hash(cx, cy, 508); if (h > 0.75) continue; const dx = (t * (6 + h * 8)) % (CW * 2);
    g.drawImage(im, Math.round(cx * CW + h * 60 + dx - ox) & ~1, Math.round(cy * CH + hash(cx, cy, 509) * 40 - oy) & ~1); }
  g.globalAlpha = 1;
}
function drawSnow(g, ox, oy, vw, vh, t, a, night) {
  g.fillStyle = `rgba(226,236,255,${0.07 * a})`; g.fillRect(0, 0, vw, vh);
  const W2 = vw + 20, H2 = vh + 20, n = Math.round(vw * vh / 1700 * a);
  for (let i = 0; i < n; i++) { const sp = 22 + hash(i, 1, 511) * 34, big = hash(i, 2, 511) < 0.35;
    const y = wrap(hash(i, 3, 511) * H2 - oy * 0.9 + t * sp, H2) - 10, x = wrap(hash(i, 4, 511) * W2 - ox * 0.9 + Math.sin(t * 1.3 + i) * 6 - t * 6, W2) - 10;
    g.fillStyle = `rgba(250,252,255,${(big ? 0.95 : 0.7) * night})`; g.fillRect(Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1); }
}
