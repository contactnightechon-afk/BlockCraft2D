// Lichträtsel „Sonnenschrein“ (19.12.2026, Bogen raetsel): Ein Sonnenkristall wirft einen Lichtstrahl; Spiegel lenken ihn um.
// Spiegel drehen sich beim Benutzen eine Stellung weiter (4 Bilder; gerade Stellung = „/“, ungerade = „\“).
// Trifft der Strahl die Lichtschale, leuchtet sie, und eine goldene Truhe erscheint neben ihr. Alles steckt in den Blöcken selbst –
// der Zustand bleibt also mit der Welt gespeichert. Aufgestellt wird der Schrein als Landschafts-Szene (landscape.js, 'lightshrine').
import { DECO, OBJ, objInfo } from './data.js';
import { getB, setB, setA, lootIdx } from './world.js';
import { TS } from './art.js';

const MIR = () => [DECO.pzMirror0, DECO.pzMirror1, DECO.pzMirror2, DECO.pzMirror3];
const mirState = b => MIR().indexOf(b);
let beams = []; let scanT = 0;

export function lightLabel(b) {
  if (mirState(b) >= 0) return 'Spiegel drehen';
  if (b === DECO.pzSunOff) return 'Kristall wecken';
  if (b === DECO.pzTablet) return 'Lesen';
  return null;
}
/** api = { G, UI, sfx, fx(x, y) } – gibt true zurück, wenn etwas passiert ist */
export function lightUse(b, x, y, api) {
  const L = api.G.L, s = mirState(b);
  if (s >= 0) { setB(L, x, y, MIR()[(s + 1) % 4]); api.sfx('click'); scanT = 0; return true; }
  if (b === DECO.pzSunOff) { setB(L, x, y, DECO.pzSunOn); api.sfx('magic'); api.fx?.(x + 0.5, y + 0.2); scanT = 0;
    if (!api.G.flags.lightTip) { api.G.flags.lightTip = 1; api.UI.toast?.('Der Kristall erwacht und wirft einen Lichtstrahl. Dreh die Spiegel, bis er die Lichtschale trifft.'); } return true; }
  if (b === DECO.pzTablet) { api.UI.say?.('„Das Licht der Sonne kennt nur gerade Wege. Wer es lenken will, muss sich ihm in den Weg stellen.“'); return true; }
  return false;
}
// Strahl verfolgen: von jedem leuchtenden Kristall nach Osten
function trace(L, sx, sy) {
  const pts = [[sx + 0.5, sy + 0.5]]; let x = sx, y = sy, dx = 1, dy = 0, hit = null;
  for (let n = 0; n < 40; n++) {
    x += dx; y += dy; const b = getB(L, x, y), s = mirState(b);
    if (s >= 0) { pts.push([x + 0.5, y + 0.5]); if (s % 2 === 0) [dx, dy] = [-dy, -dx]; else [dx, dy] = [dy, dx]; continue; }
    if (b === DECO.pzRecvOff || b === DECO.pzRecvOn) { pts.push([x + 0.5, y + 0.5]); hit = [x, y, b]; break; }
    if (b && !objInfo(b)?.walk && b !== DECO.pzPlate && b !== DECO.pzPlateOn) { pts.push([x + 0.5 - dx * 0.4, y + 0.5 - dy * 0.4]); break; }
    if (n === 39) pts.push([x + 0.5, y + 0.5]);
  }
  return { pts, hit };
}
export function lightTick(dt, api) {
  const G = api.G, L = G.L, p = G.player; if (!p) return;
  scanT -= dt; if (scanT > 0) return; scanT = 0.2; beams = [];
  const px = Math.floor(p.x), py = Math.floor(p.y);
  for (let y = py - 14; y <= py + 14; y++) for (let x = px - 18; x <= px + 18; x++) {
    if (getB(L, x, y) !== DECO.pzSunOn) continue;
    const r = trace(L, x, y); beams.push(r.pts);
    if (r.hit && r.hit[2] === DECO.pzRecvOff) { const [hx, hy] = r.hit; setB(L, hx, hy, DECO.pzRecvOn);
      // Belohnung: goldene Truhe auf dem ersten freien Feld unter der Schale
      for (const [ox, oy] of [[0, 2], [1, 2], [-1, 2], [0, 1]]) if (!getB(L, hx + ox, hy + oy)) { setB(L, hx + ox, hy + oy, OBJ.CHEST_G); setA(L, hx + ox, hy + oy, lootIdx('shrine')); api.fx?.(hx + ox + 0.5, hy + oy + 0.3); break; }
      api.sfx('heal'); api.UI.toast?.('Die Lichtschale glüht auf – eine Truhe ist erschienen!'); }
  }
}
export function drawBeams(g, ox, oy, t) {
  if (!beams.length) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const pts of beams) for (const [w, a] of [[7, 0.18], [3, 0.55], [1, 0.95]]) {
    g.strokeStyle = `rgba(255,${w > 4 ? 200 : 236},${w > 4 ? 90 : 160},${a * (0.85 + Math.sin(t * 6) * 0.15)})`; g.lineWidth = w; g.beginPath();
    pts.forEach(([x, y], i) => { const X = x * TS - ox, Y = y * TS - oy - 14; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }
  g.restore();
}
