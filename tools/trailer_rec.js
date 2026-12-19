// Trailer-Recorder für BlockCraft Pocket: taktet das Spiel selbst (1/30 s), zeichnet Titel ins Bild und schickt jedes Bild
// als JPEG an den Entwicklungs-Server (POST /__save/trailer/frames/fNNNNN.jpg). Im Testfenster bei 960×540 Ansicht, Pixeldichte 2:
//   const T = await import('./tools/trailer_rec.js?' + Date.now()); await T.init(); T.SHOTS ...; T.run(shots) / T.still(shot, frame)
import { G, update, travel, skill, ult, attack, interact, swapHero, heroStats } from '../js/game.js';
import { draw, resize, R } from '../js/render.js';
import { realmArrive } from '../js/realms.js';
import { Mob } from '../js/entities.js';

export const FPS = 30;
let ready = false;
export async function init() {
  if (ready) return; ready = true;
  window.requestAnimationFrame = () => 0; // Spielschleife anhalten – ab jetzt taktet der Recorder
  Object.defineProperty(window, 'devicePixelRatio', { get: () => 2, configurable: true });
  localStorage.bcpGfx = 'hi'; resize(); G.noSave = true;
  const D = document.querySelector('#dialog'); if (D) { D.className = ''; D.innerHTML = ''; } G.dlg = null; G.panel = null;
  await document.fonts.load('40px PixelFont');
  window.__trailer = { frame: 0, done: false, err: null };
}
const hero = { draw: null };
export function hideHero(on) { if (on) G.player.draw = () => {}; else delete G.player.draw; }
export function heal() { for (const P of G.party) P.hp = heroStats(P).max; if (G.player) G.player.iT = 0; }
export function input(mx, my) { G.input.mx = mx; G.input.my = my; }

// ---------------------------------------------------------------- Text im Bild (Stil des Titelbildschirms)
export function txt(g, s, x, y, size, col, sh1, sh2, glow, spacing = 0, align = 'center') {
  g.font = `${size}px PixelFont, monospace`; g.textAlign = align; g.textBaseline = 'alphabetic';
  if ('letterSpacing' in g) g.letterSpacing = spacing + 'px';
  if (glow) { g.shadowColor = glow; g.shadowBlur = size * 0.5; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  if (sh2) { g.fillStyle = sh2; g.fillText(s, x, y + size * 0.19); }
  if (sh1) { g.fillStyle = sh1; g.fillText(s, x, y + size * 0.095); }
  g.fillStyle = col; g.fillText(s, x, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}
// Einblendung: Untertitel unten mittig (kleine Zeile darüber möglich)
export function caption(g, a, line, sub) {
  const W = R.cv.width, H = R.cv.height; g.globalAlpha = a;
  const grd = g.createLinearGradient(0, H * 0.62, 0, H); grd.addColorStop(0, 'rgba(8,8,24,0)'); grd.addColorStop(1, 'rgba(8,8,24,.72)'); g.fillStyle = grd; g.fillRect(0, H * 0.62, W, H * 0.38);
  if (sub) txt(g, sub, W / 2, H * 0.835, 30, '#cfe6ff', '#1a2050', null, null, 6);
  txt(g, line, W / 2, H * 0.915, 58, '#fff6e0', '#3a2a10', '#140c08', 'rgba(255,184,74,.35)', 2);
  g.globalAlpha = 1;
}
export function logo(g, a, k = 1, sub) {
  const W = R.cv.width, H = R.cv.height; g.globalAlpha = a;
  txt(g, 'BlockCraft', W / 2, H * 0.47, Math.round(190 * k), '#ffd36a', '#7a4210', '#3a1e08', 'rgba(255,184,74,.55)', 4);
  txt(g, 'A POCKET ADVENTURE', W / 2, H * 0.47 + 92 * k, Math.round(50 * k), '#e8f4ff', '#1a2050', null, 'rgba(102,204,255,.5)', 18);
  if (sub) txt(g, sub, W / 2, H * 0.47 + 168 * k, 32, '#fff6e0', '#1a2050', null, null, 4);
  g.globalAlpha = 1;
}
export function stamp(g, a, s, sc) { // „ALPHA 1.0“-Stempel
  const W = R.cv.width, H = R.cv.height; g.save(); g.globalAlpha = a; g.translate(W / 2, H * 0.73); g.scale(sc, sc); g.rotate(-0.04);
  g.fillStyle = 'rgba(20,12,36,.82)'; g.fillRect(-290, -70, 580, 104); g.fillStyle = '#ffd36a'; g.fillRect(-290, -70, 580, 8); g.fillRect(-290, 26, 580, 8); g.fillRect(-290, -70, 8, 104); g.fillRect(282, -70, 8, 104);
  txt(g, s, 0, 6, 74, '#ffd36a', '#7a4210', '#3a1e08', 'rgba(255,184,74,.6)', 10); g.restore();
}
export function black(g, a) { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = '#05040c'; g.fillRect(0, 0, R.cv.width, R.cv.height); g.globalAlpha = 1; }
export function flash(g, a, col = '#fff8e0') { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.fillRect(0, 0, R.cv.width, R.cv.height); g.globalAlpha = 1; }
const KEY = new Image(); KEY.src = 'art/gen/keyart.png';
export function keyart(g, a, zoom) { const W = R.cv.width, H = R.cv.height, s = Math.max(W / KEY.width, H / KEY.height) * zoom; g.globalAlpha = a; g.imageSmoothingEnabled = false; g.drawImage(KEY, (W - KEY.width * s) / 2, (H - KEY.height * s) / 2, KEY.width * s, KEY.height * s); g.globalAlpha = 1; }
// Ein- und Ausblendung eines Textes über die Bildfolge
export const env = (i, a, b, fin = 10, fout = 10) => i < a || i > b ? 0 : Math.min(1, (i - a) / fin, (b - i) / fout);

// ---------------------------------------------------------------- Takt
// Ein Spielschritt fürs Bild: ohne Auswahlrahmen (G.target), der sonst mitten im Bild läge
function step1() { update(1 / FPS); G.target = null; draw(G, 1 / FPS); }
export function tick(n = 1) { for (let i = 0; i < n; i++) step1(); }
async function cap(idx) {
  const b = R.cv.toDataURL('image/jpeg', 0.93); // als Daten-URL: toBlob ist im Testfenster sehr langsam, rohe Binärdaten nimmt der Server nicht immer an
  for (let k = 0; ; k++) { // der Entwicklungs-Server verliert selten eine Verbindung: kurz warten, nochmal
    try { const r = await fetch('/__save/trailer/frames/f' + String(idx).padStart(5, '0') + '.jpg', { method: 'POST', body: b }); if (r.ok) return; if (k >= 4) throw new Error('Speichern ' + r.status); }
    catch (e) { if (k >= 4) throw e; }
    await new Promise(r => setTimeout(r, 300));
  }
}
// Eine Einstellung: setup() einmal (danach `pre` Vorlauf-Bilder ohne Aufnahme), dann je Bild step(i) → Spiel takten → over(g, i) → speichern
export async function shot(S, start, capture = true, only = -1) {
  await S.setup?.(); heal(); for (let i = 0; i < (S.pre ?? 45); i++) { S.warm?.(i); heal(); step1(); }
  for (let i = 0; i < S.f; i++) {
    S.step?.(i); heal(); step1();
    const g = R.g; g.setTransform(1, 0, 0, 1, 0, 0); S.over?.(g, i);
    if (only >= 0) { if (i === only) return; continue; }
    if (capture) await cap(start + i);
    window.__trailer.frame = start + i;
  }
  input(0, 0);
}
export async function run(shots, from = 0) {
  let k = 0; window.__trailer.done = false; window.__trailer.err = null;
  try { for (let s = 0; s < shots.length; s++) { if (s >= from) await shot(shots[s], k); k += shots[s].f; window.__trailer.shot = s; } window.__trailer.done = true; }
  catch (e) { window.__trailer.err = String(e.stack); }
}
export async function still(S, at) { await shot(S, 0, false, at); }
export { G, travel, skill, ult, attack, interact, swapHero, realmArrive, Mob, R };
