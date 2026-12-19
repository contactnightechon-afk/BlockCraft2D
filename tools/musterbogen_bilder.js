// Aufnahmen für den Gestaltungs-Musterbogen und das Dimensionen-Konzept (nur Testfenster ?nosave=1, aus der Konsole):
//   const M = await import('/blockcraft2d/tools/musterbogen_bilder.js'); await M.alle();
// Speichert nach tools/konzept_bilder/<name>.png (POST /__save, serve.py). Ändert keine Spieldateien; NIGHT wird nach jedem Bild zurückgesetzt.
import * as g from '../js/game.js';
import * as w from '../js/world.js';
import { R, draw, NIGHT } from '../js/render.js';
import { realmArrive } from '../js/realms.js';
import { HEARTS, isHeartCell } from '../js/hearts.js';
import { QUESTS } from '../js/story.js';

const G = g.G, sleep = ms => new Promise(r => setTimeout(r, ms));
const N0 = { max: NIGHT.max, col: [...NIGHT.col] };

// wide = Übersicht: Maßstab 1 statt ~11 Felder auf der kurzen Seite (nur für das Bild, danach wie vorher)
export async function grab(name, L, x, y, hour = 12, night = null, W = 640, H = 480, wide = false) {
  const keepR = { scale: R.scale, vw: R.vw, vh: R.vh, lw: R.light.width, lh: R.light.height };
  if (wide) { const cv0 = R.cv; R.scale = 1; R.vw = cv0.width; R.vh = cv0.height; R.light.width = Math.ceil(R.vw / 4) + 2; R.light.height = Math.ceil(R.vh / 4) + 2; }
  try { return await grab0(name, L, x, y, hour, night, W, H); }
  finally { if (wide) { R.scale = keepR.scale; R.vw = keepR.vw; R.vh = keepR.vh; R.light.width = keepR.lw; R.light.height = keepR.lh; } }
}
async function grab0(name, L, x, y, hour, night, W, H) {
  if (night) { NIGHT.max = night.max; NIGHT.col = night.col; } else { NIGHT.max = N0.max; NIGHT.col = [...N0.col]; }
  G.time = Math.floor(G.time) + hour / 24; G.dlg = null;
  g.travel(L, x + 0.5, y + 0.5); if (L >= 100 && L <= 103) try { realmArrive(L); } catch {}
  G.fx.length = 0; G.fxTop.length = 0;
  const keep = () => { G.dead = false; G.player.iT = 999; for (const P of G.party) P.hp = g.heroStats(P).max; };
  for (let i = 0; i < 18; i++) { keep(); g.update(0.03); G.time = Math.floor(G.time) + hour / 24; if (i === 17) G.player.iT = 0; draw(G, 0.03); if (i % 4 === 3) await sleep(0); }
  const cv = R.cv || document.getElementById('game'), c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d');
  const sw = Math.min(cv.width, cv.height * W / H), sh = sw * H / W;
  k.imageSmoothingEnabled = false; k.drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, 0, 0, W, H);
  NIGHT.max = N0.max; NIGHT.col = [...N0.col];
  await fetch('/__save/tools/konzept_bilder/' + name + '.png', { method: 'POST', body: c.toDataURL('image/png') });
  return name;
}

// Nacht-Varianten: jetzt, A Mondblau, B Tiefe Nacht, C Mondlicht türkis
export const NAECHTE = { jetzt: N0, a: { max: 0.82, col: [12, 14, 52] }, b: { max: 0.9, col: [6, 7, 30] }, c: { max: 0.85, col: [8, 24, 46] } };

function find(test, R0 = 22) {
  for (let r = 0; r <= R0; r++) for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
    const st = w.structAt(0, gx, gy); if (st && test(st, gx, gy)) return st; }
  return null;
}
function crystal(L, x0, y0) {
  for (let r = 4; r <= 220; r += 2) for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r);
    if (w.getB(L, x, y) === 18) { let n = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (w.getB(L, x + dx, y + dy) === 18) n++; if (n >= 2) return [x, y + 2]; } }
  return null;
}

// Nachher-Bilder nach dem Einbau (17.12.2026): dieselben Orte wie alle(), Name mit _neu (Nacht ist jetzt Standard = Variante A)
export async function nachher() {
  G.noSave = true; G.qi = QUESTS.findIndex(q => q.id === 'e1'); G.flags.a3Done = 1; G.flags.nsDone = 1;
  const sp = [G.spawn.x, G.spawn.y], out = [];
  const wild = find(s => s.type === 'camp' || s.type === 'field'); const wl = wild ? [wild.x0 + wild.w / 2, wild.y0 + wild.h / 2] : [sp[0] + 60, sp[1] + 40];
  out.push(await grab('nacht_neu_dorf', 0, sp[0], sp[1], 23)); out.push(await grab('nacht_neu_land', 0, wl[0], wl[1], 23));
  for (const L of [2, 3, 4, 5]) { const c = crystal(L, sp[0], sp[1]); if (c) out.push(await grab('kristall_L' + L + '_neu', L, c[0], c[1], 12)); }
  const seen = {};
  for (let r = 0; r <= 40; r++) { for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r || !isHeartCell(gx, gy)) continue;
      const st = w.structAt(0, gx, gy); if (!st?.heart || seen[st.heart]) continue; seen[st.heart] = [st.hx, st.hy + 2]; }
    if (Object.keys(HEARTS).every(k => seen[k])) break; }
  for (const k of Object.keys(seen)) { out.push(await grab('herz_' + k + '_neu', 0, seen[k][0], seen[k][1], 12)); out.push(await grab('herz_' + k + '_weit', 0, seen[k][0], seen[k][1] + 1, 12, null, 640, 640, true)); }
  for (const t of ['runes', 'levers', 'plates', 'bells', 'eshrine', 'sundial']) { const st = find(s => s.type === t && !s.heart); if (st) out.push(await grab('raetsel_' + t + '_neu', 0, st.x0 + st.w / 2, st.y0 + st.h / 2, 12)); }
  g.travel(0, sp[0] + 0.5, sp[1] + 0.5);
  return out;
}

export async function alle() {
  G.noSave = true; G.qi = QUESTS.findIndex(q => q.id === 'e1'); G.flags.a3Done = 1; G.flags.nsDone = 1;
  const sp = [G.spawn.x, G.spawn.y], out = [];
  // Stilvorlage für die KI
  out.push(await grab('vorlage_oberwelt', 0, sp[0], sp[1], 12, null, 1024, 768));
  // Nacht: Dorf + Landschaft, je Variante
  const wild = find(s => s.type === 'camp' || s.type === 'field'); const wl = wild ? [wild.x0 + wild.w / 2, wild.y0 + wild.h / 2] : [sp[0] + 60, sp[1] + 40];
  out.push(await grab('nacht_abend', 0, sp[0], sp[1], 18.5));
  for (const v of Object.keys(NAECHTE)) { out.push(await grab('nacht_' + v + '_dorf', 0, sp[0], sp[1], 23, NAECHTE[v])); out.push(await grab('nacht_' + v + '_land', 0, wl[0], wl[1], 23, NAECHTE[v])); }
  // Kristall in Höhlen
  for (const L of [2, 3, 4, 5]) { const c = crystal(L, sp[0], sp[1]); if (c) out.push(await grab('kristall_L' + L, L, c[0], c[1], 12)); }
  // Herzen: alle gefundenen Höfe
  const seen = {};
  for (let r = 0; r <= 40; r++) { for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r || !isHeartCell(gx, gy)) continue;
      const st = w.structAt(0, gx, gy); if (!st?.heart || seen[st.heart]) continue; seen[st.heart] = [st.hx, st.hy + 2]; }
    if (Object.keys(HEARTS).every(k => seen[k])) break; }
  for (const k of Object.keys(seen)) out.push(await grab('herz_' + k, 0, seen[k][0], seen[k][1], 12));
  // Rätselplätze
  for (const t of ['runes', 'levers', 'plates', 'bells', 'eshrine', 'sundial']) { const st = find(s => s.type === t && !s.heart); if (st) out.push(await grab('raetsel_' + t, 0, st.x0 + st.w / 2, st.y0 + st.h / 2, 12)); }
  // Dimensionen heute, groß
  for (const L of [100, 101, 102, 103]) out.push(await grab('dim_jetzt_' + L, L, 0, 1, 12, null, 1024, 768));
  g.travel(0, sp[0] + 0.5, sp[1] + 0.5);
  return out;
}
