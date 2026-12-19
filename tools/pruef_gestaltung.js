// Prüfung nach dem Einbau des Gestaltungs-Musterbogens (17.12.2026), nur Testfenster ?nosave=1, aus der Konsole:
//   const P = await import('/blockcraft2d/tools/pruef_gestaltung.js?' + Date.now()); await P.pruefe(40)
// Herz-Höfe: Tor zu → Innenhof unerreichbar; Tor offen → Wächterplatz erreichbar; vom Vorhof kommt man nach draußen;
//            Kristall, Tor, Truhenplatz, Wächterplatz frei. Rätselplätze: jedes Rätselteil hat ein erreichbares Nachbarfeld,
//            Schiebeblöcke und Platten liegen nicht unter Bewuchs, der Belohnungsplatz ist frei oder nur Bewuchs.
import * as w from '../js/world.js';
import { OBJ, DECOKIND } from '../js/data.js';
import { isHeartCell } from '../js/hearts.js';

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function reach(x0, y0, pass, lim, cx, cy) { // Felder, die von (x0,y0) aus erreichbar sind (Kasten ±lim um cx,cy)
  const seen = new Set([x0 + ',' + y0]), q = [[x0, y0]];
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const nx = x + a, ny = y + b, k = nx + ',' + ny; if (seen.has(k) || Math.abs(nx - cx) > lim || Math.abs(ny - cy) > lim || !pass(nx, ny)) continue; seen.add(k); q.push([nx, ny]); } }
  return seen;
}
export async function pruefe(R = 40) {
  const herz = { n: 0, fehler: [] }, raetsel = { n: 0, fehler: [] }, seenSt = new Set();
  for (let r = 0; r <= R; r++) {
    for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) {
      if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
      const st = w.structAt(0, gx, gy); if (!st || seenSt.has(st.id)) continue; seenSt.add(st.id);
      if (st.heart && isHeartCell(gx, gy)) {
        herz.n++; const { hx, hy } = st, cx = hx, cy = hy + 6, door = (x, y) => x === cx && y === cy;
        const zu = reach(cx, cy + 1, (x, y) => !door(x, y) && w.walkable(0, x, y), 18, cx, cy), auf = reach(cx, cy + 1, (x, y) => door(x, y) || w.walkable(0, x, y), 18, cx, cy);
        const innen = [...zu].some(k => { const [x, y] = k.split(',').map(Number); return x >= cx - 3 && x <= cx + 3 && y >= cy - 9 && y <= cy - 1; });
        const raus = [...zu].some(k => { const [x, y] = k.split(',').map(Number); return Math.hypot(x - cx, y - cy) >= 14; });
        const tb = w.getB(0, hx + 2, hy + 2), f = [];
        if (innen) f.push('Innenhof ohne Tor erreichbar'); if (!auf.has(hx + ',' + (hy + 1))) f.push('Wächterplatz unerreichbar'); if (!raus) f.push('Vorhof ohne Weg nach draußen');
        if (w.getB(0, hx, hy) !== OBJ.HEARTSTONE) f.push('Kristall fehlt'); if (w.getB(0, cx, cy) !== OBJ.DOOR) f.push('Tor fehlt'); if (tb && !DECOKIND[tb]) f.push('Truhenplatz belegt');
        if (f.length) herz.fehler.push({ herz: st.heart, at: [cx, cy], f });
      } else if (st.puzzle && ['runes', 'levers', 'plates', 'bells', 'eshrine', 'sundial'].includes(st.type)) {
        raetsel.n++; const P = st.puzzle, cx = Math.round(st.x0 + st.w / 2), cy = Math.round(st.y0 + st.h / 2), f = [];
        // Start: begehbares Nachbarfeld des ersten Rätselteils; von dort muss man ≥ 12 Felder weit hinauskommen
        const teile = [...(P.stones || []), ...(P.levers || []), ...(P.bells || []), ...(P.pushes || []), ...(P.at ? [P.at] : []), ...(P.hint ? [P.hint] : [])];
        let s0 = null; for (const [x, y] of teile) { for (const [a, b] of N4) if (!s0 && w.walkable(0, x + a, y + b)) s0 = [x + a, y + b]; if (s0) break; }
        if (!s0) { raetsel.fehler.push({ typ: st.type, at: [cx, cy], f: ['kein begehbares Feld am Rätsel'] }); continue; }
        const R0 = reach(s0[0], s0[1], (x, y) => w.walkable(0, x, y), 20, cx, cy);
        if (![...R0].some(k => { const [x, y] = k.split(',').map(Number); return Math.hypot(x - s0[0], y - s0[1]) >= 12; })) f.push('Platz eingeschlossen');
        for (const [x, y] of teile) if (!N4.some(([a, b]) => R0.has((x + a) + ',' + (y + b)))) f.push('Teil bei ' + (x - cx) + ',' + (y - cy) + ' nicht erreichbar');
        if (P.kind === 'plates') { const px = (P.plates[0][0] + P.plates[1][0]) / 2, py = P.plates[0][1] + 1; // Mitte aus den Platten (der Kasten wächst schief)
          for (let y = py - 3; y <= py + 3; y++) for (let x = px - 3; x <= px + 3; x++) { if ((x - px) ** 2 + (y - py) ** 2 > 10) continue; const b = w.getB(0, x, y); if (b && DECOKIND[b]) f.push('Bewuchs im Schieberaum ' + (x - px) + ',' + (y - py)); } }
        if (P.reward) { const b = w.getB(0, P.reward[0], P.reward[1]); if (b && !DECOKIND[b]) f.push('Belohnungsplatz belegt'); }
        if (f.length) raetsel.fehler.push({ typ: st.type, at: [cx, cy], f });
      }
    }
    if (r % 8 === 7) await new Promise(res => setTimeout(res, 0));
  }
  const art = {}; for (const e of raetsel.fehler) for (const t of e.f) { const k = e.typ + ': ' + t.replace(/-?\d+,-?\d+/, '…'); art[k] = (art[k] || 0) + 1; }
  return { herz: { n: herz.n, fehler: herz.fehler.length, liste: herz.fehler.slice(0, 12) }, raetsel: { n: raetsel.n, fehler: raetsel.fehler.length, arten: art, liste: raetsel.fehler.slice(0, 12) } };
}
