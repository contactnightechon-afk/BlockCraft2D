// Prüfstand Bilder (17.12.2026, Masterplan Etappe 9): Bilder-Rundgang je Welt. Fährt Orte an, wartet, bis der Boden gebacken ist,
// und legt Ausschnitte des Spielbilds (ohne Bedienleiste) als beschriftete Kontaktbögen ab:
//   orte       Startdorf und weitere Siedlungen verschiedener Völker (Möbel in allen Blickrichtungen, Stadttore, Dächer)
//   bauwerke   jede Bauwerksart der Oberwelt (Ruine, Dungeon-Abstieg, Wegstein, Lager, Rätselplätze, Haine, Tore …)
//   herzen     ein Herz je Biom-Gruppe
//   hoehlen    Ebene 1–5 an je zwei Stellen (mit Höhlenart) und je ein Dungeon in Ebene 1 und 3
//   dimens     die vier Dimensionen, Ankunft und eine Kernstätte
//   zeit       Startdorf und freie Landschaft um 6, 12, 18 und 23 Uhr
// Bögen: tools/pruefstand/bilder/<seed>_<teil>.png (POST /__save, serve.py). Automatik wie beim Story-Prüfstand:
//   localStorage.pb_queue = JSON.stringify([seed …]); location = '/blockcraft2d/?nosave=1&bilder=1'
import * as g from '../js/game.js';
import * as w from '../js/world.js';
import { SG, DG } from '../js/structures.js';
import { cityAt } from '../js/cities.js';
import { HEARTS, isHeartCell } from '../js/hearts.js';
import { R, draw } from '../js/render.js';
import { realmArrive } from '../js/realms.js';
import { QUESTS } from '../js/story.js';

const G = g.G;
export const PB = { now: '', views: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frames = n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
const CW = 360, CH = 270, COLS = 5;

// ------------------------------------------------------------------ Ein Bild
async function shot(L, x, y, label, hour = 12) {
  G.time = Math.floor(G.time) + hour / 24; G.dlg = null;
  if (L >= 100 && L <= 103) { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (!w.getF(L, Math.floor(x) + dx, Math.floor(y) + dy)) w.setF(L, Math.floor(x) + dx, Math.floor(y) + dy, w.ID.stone); }
  g.travel(L, x + 0.5, y + 0.5); if (L >= 100 && L <= 103) try { realmArrive(L); } catch {}
  G.fx.length = 0; G.fxTop.length = 0; // der Ankunfts-Wirbel von travel() läge sonst über der Figur
  // unverwundbar und am Leben: in tiefen Höhlen fiel die Figur sonst zwischen zwei Bildern in Ohnmacht (lila Wirbel statt Figur)
  const keep = () => { G.dead = false; G.player.iT = 999; for (const P of G.party) P.hp = g.heroStats(P).max; };
  // selbst zeichnen statt auf Bildwechsel des Browsers zu warten (die werden gebremst, wenn das Fenster nicht vorn ist):
  // jedes draw() backt ein Stück Boden weiter, nach ~14 Durchgängen ist der Ausschnitt fertig
  for (let i = 0; i < 14; i++) { keep(); g.update(0.03); if (i === 13) G.player.iT = 0; draw(G, 0.03); if (i % 4 === 3) await sleep(0); } // iT > 0 lässt die Figur blinken: fürs Bild aus
  const cv = R.cv || document.getElementById('game'), c = document.createElement('canvas'); c.width = CW; c.height = CH; const k = c.getContext('2d');
  const sw = Math.min(cv.width, cv.height * CW / CH), sh = sw * CH / CW;
  k.imageSmoothingEnabled = false; k.drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, 0, 0, CW, CH);
  k.fillStyle = 'rgba(10,8,24,.78)'; k.fillRect(0, CH - 22, CW, 22); k.fillStyle = '#fff3c4'; k.font = 'bold 13px sans-serif'; k.fillText(label.slice(0, 48), 6, CH - 7);
  PB.views++; return c;
}
async function sheet(seed, part, items) {
  const rows = Math.ceil(items.length / COLS), c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * rows + 26; const k = c.getContext('2d');
  k.fillStyle = '#0e1024'; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#ffd34a'; k.font = 'bold 16px sans-serif'; k.fillText('Welt ' + seed + ' · ' + part, 8, 18);
  items.forEach((im, i) => k.drawImage(im, (i % COLS) * CW, 26 + Math.floor(i / COLS) * CH));
  try { await fetch('/__save/tools/pruefstand/bilder/' + seed + '_' + part + '.png', { method: 'POST', body: c.toDataURL('image/png') }); } catch {}
}

// ------------------------------------------------------------------ Orte suchen
function cities(max = 4) {
  const out = [], civs = new Set();
  for (let r = 0; r <= 4 && out.length < max; r++) for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
    const c = cityAt(gx, gy); if (!c || c.cls === 'camp' || (civs.has(c.civ) && !c.start)) continue; civs.add(c.civ);
    const at = c.wp ? c.wp : [c.x0 + c.w / 2, c.y0 + c.h / 2]; out.push({ at, label: (c.start ? 'Startdorf ' : '') + c.name + ' (' + c.civ + ', ' + c.cls + ')' }); if (out.length >= max) break; }
  return out;
}
const TYPES = ['ruin', 'dungeon', 'waypoint', 'camp', 'runes', 'levers', 'plates', 'bells', 'eshrine', 'field', 'grove', 'sundial', 'meteor', 'staraltar', 'paint', 'cult', 'totem', 'gate'];
function structs() {
  const found = {};
  for (let r = 0; r <= 22; r++) { for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
      const st = w.structAt(0, gx, gy); if (!st || !st.type || st.heart || found[st.type]) continue; found[st.type] = { at: [st.x0 + st.w / 2, st.y0 + st.h / 2], label: st.type + ' · ' + (st.name || '') }; }
    if (TYPES.every(t => found[t])) break; }
  return TYPES.filter(t => found[t]).map(t => found[t]).concat(TYPES.filter(t => !found[t]).map(t => ({ miss: t })));
}
function hearts() {
  const found = {};
  for (let r = 0; r <= 40; r++) { for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r || !isHeartCell(gx, gy)) continue;
      const st = w.structAt(0, gx, gy); if (!st?.heart || found[st.heart]) continue; found[st.heart] = { at: [st.hx, st.hy + 4], label: HEARTS[st.heart].n + ' · ' + st.name }; }
    if (Object.keys(HEARTS).every(k => found[k])) break; }
  return Object.keys(HEARTS).map(k => found[k] || { miss: HEARTS[k].n });
}
function caveSpots(L, x0, y0) {
  for (let r = 0; r <= 160; r += 4) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r);
    let open = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (w.caveOpenAt(L, x + dx, y + dy)) open++;
    if (open >= 20) { let n = ''; try { n = w.caveBiome(L, x, y)?.n || ''; } catch {} return { at: [x, y], label: 'Ebene ' + L + ' · ' + n }; } }
  return null;
}
function dungeonAt(L) {
  for (let r = 0; r <= 6; r++) for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue;
    const st = w.structAt(L, gx, gy); if (st?.type === 'dungeon' && st.rooms?.length) { const rm = st.rooms.find(q => q.boss) || st.rooms[0]; return { at: [rm.x + rm.w / 2, rm.y + rm.h / 2], label: 'Dungeon Ebene ' + L + ' · ' + (st.name || '') }; } }
  return null;
}

// ------------------------------------------------------------------ Eine Welt
export async function tour(seed) {
  G.noSave = true; const end = QUESTS.findIndex(q => q.id === 'e1'); G.qi = end; G.flags.a3Done = 1; G.flags.nsDone = 1; // keine Story-Szenen unterwegs
  const sp = [G.spawn.x, G.spawn.y];
  const run = async (part, list) => { const ims = []; for (const it of list) { if (!it) continue; PB.now = seed + ' · ' + part + ' · ' + (it.label || it.miss);
    if (it.miss) { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const k = c.getContext('2d'); k.fillStyle = '#2a2034'; k.fillRect(0, 0, CW, CH); k.fillStyle = '#ff8a8a'; k.font = 'bold 14px sans-serif'; k.fillText('nicht gefunden: ' + it.miss, 10, CH / 2); ims.push(c); continue; }
    ims.push(await shot(it.L || 0, it.at[0], it.at[1], it.label, it.h ?? 12)); } await sheet(seed, part, ims); };
  await run('orte', cities(5));
  await run('bauwerke', structs());
  await run('herzen', hearts());
  const cav = []; for (let L = 1; L <= 5; L++) { const a = caveSpots(L, sp[0], sp[1]), b = caveSpots(L, sp[0] + 420, sp[1] - 260); if (a) cav.push({ ...a, L }); if (b) cav.push({ ...b, L }); }
  for (const L of [1, 3]) { const d = dungeonAt(L); if (d) cav.push({ ...d, L }); }
  await run('hoehlen', cav);
  const dims = []; for (const L of [100, 101, 102, 103]) { dims.push({ L, at: [0, 1], label: ['Sternenmeer', 'Flutenreich', 'Glutreich', 'Skizzenreich'][L - 100] + ' · Ankunft' }); }
  await run('dimens', dims);
  const wild = structs().find(s => s.label?.startsWith('field') || s.label?.startsWith('camp')) || { at: [sp[0] + 60, sp[1] + 40] };
  const tz = []; for (const h of [6, 12, 18.5, 23]) { tz.push({ at: sp, label: 'Startdorf ' + h + ' Uhr', h }); tz.push({ at: wild.at, label: 'Landschaft ' + h + ' Uhr', h }); }
  await run('zeit', tz);
  g.travel(0, sp[0] + 0.5, sp[1] + 0.5);
}
export async function auto() {
  const Q = JSON.parse(localStorage.pb_queue || '[]'); if (!Q.length) { PB.now = 'Warteschlange leer'; return; }
  const seed = Q[0]; await sleep(1500);
  const btn = [...document.querySelectorAll('#t-btns button')].find(b => /Neues Abenteuer/.test(b.innerText)); if (!btn) return;
  const R0 = Math.random; Math.random = () => (seed + 0.5) / 1e9; setTimeout(() => { Math.random = R0; }, 0);
  G.noSave = true; btn.click(); for (let i = 0; i < 40 && !document.body.classList.contains('playing'); i++) await sleep(100); await sleep(1500);
  document.getElementById('dialog')?.click();
  try { await tour(seed); } catch (e) { console.error('Bilder', e); try { await fetch('/__save/tools/pruefstand/bilder/' + seed + '_fehler.txt', { method: 'POST', body: String(e?.stack || e) }); } catch {} }
  // Warteschlange frisch lesen: sie darf während des Laufs gekürzt werden
  const Q2 = JSON.parse(localStorage.pb_queue || '[]').filter(s => s !== seed); localStorage.pb_queue = JSON.stringify(Q2);
  if (Q2.length) setTimeout(() => location.reload(), 800); else PB.now = 'alle fertig';
}
