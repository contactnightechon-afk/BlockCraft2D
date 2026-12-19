// Anzeige der Zeitform neben der Heldenkarte: Tag, Nacht oder eine Weltphase (Zwiel). Kleines Pixel-Symbol + Wort.
// Liest nur: G (Uhrzeit, Ebene) und die Stärke der Phasen aus phase.js. Neue Phasen tragen sich in SHOW ein.
import { G, isNight } from './game.js';
import { PHASES } from './phase.js';

const ICON = {
  tag: ['....y....', '.y..y..y.', '..yyyyy..', '..yYYYy..', 'yyyYYYyyy', '..yYYYy..', '..yyyyy..', '.y..y..y.', '....y....'],
  nacht: ['..mmmm...', '.mmMm....', 'mmMm.....', 'mmM....s.', 'mmM......', 'mmMm..s..', '.mmMm....', '..mmmm...', '.........'],
  zwiel: ['....l....', '...lml...', '..l.m.l..', '.l..m..l.', 'lllllllll', '.t..m..t.', '..t.m.t..', '...tmt...', '....t....'],
  hoehle: ['.........', '...ggg...', '..g...g..', '.g.....g.', '.g..o..g.', '.g.ooo.g.', 'gggooogg.', '.........', '.........'],
};
const COL = { y: '#ffd34a', Y: '#fff3b0', m: '#b9c6ff', M: '#eef0ff', s: '#ffffff', l: '#b8ff60', t: '#46cebe', g: '#a89c8a', o: '#ffb84a' };
const LABEL = { tag: ['Tag', '#ffe9a8'], nacht: ['Nacht', '#c9d2ff'], zwiel: ['Zwiel', '#c6ff8a'], hoehle: ['Tiefe', '#e6d6c0'] };
// Weltphasen, die in der Anzeige erscheinen (ab halber Stärke): id → Schlüssel in ICON/LABEL
const SHOW = { zwiel: 'zwiel' };

const IMG = {};
function icon(k) {
  if (IMG[k]) return IMG[k]; const c = document.createElement('canvas'); c.width = c.height = 9; const g = c.getContext('2d');
  ICON[k].forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = COL[ch]; g.fillRect(x, y, 1, 1); } }));
  return (IMG[k] = c.toDataURL());
}
let el = null, cur = '';
function make() {
  el = document.createElement('div'); el.id = 'phase-badge';
  el.style.cssText = 'position:fixed;z-index:5;display:flex;align-items:center;gap:5px;padding:3px 8px 3px 5px;border-radius:10px;background:rgba(16,18,44,.78);border:1px solid rgba(255,216,140,.28);font:11px PixelFont,"Trebuchet MS",sans-serif;pointer-events:none;transition:opacity .6s,border-color 1s';
  el.innerHTML = '<img style="width:18px;height:18px;image-rendering:pixelated"><span></span>';
  document.body.append(el);
}
function upd() {
  const card = document.querySelector('#hero-card');
  if (!G.player || !card || !document.body.classList.contains('playing')) { if (el) el.style.opacity = 0; return; }
  if (!el) make();
  const r = card.getBoundingClientRect(); el.style.left = Math.round(r.right + 6) + 'px'; el.style.top = Math.round(r.top) + 'px'; el.style.opacity = 1;
  let k = isNight() ? 'nacht' : 'tag';
  for (const p of PHASES) if (SHOW[p.id] && p.k > 0.5) k = SHOW[p.id];
  if (k === cur) return; cur = k;
  el.querySelector('img').src = icon(k); const s = el.querySelector('span'); s.textContent = LABEL[k][0]; s.style.color = LABEL[k][1];
  el.style.borderColor = k === 'zwiel' ? 'rgba(184,255,96,.45)' : 'rgba(255,216,140,.28)';
}
setInterval(upd, 400);
