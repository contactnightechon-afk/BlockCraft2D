// ---------- Chat (T oder /) wie in BlockCraft: Nachrichten und Befehle ----------
// Befehle: /zeit, /wetter, /tp (Dimensionen, Tiefen, Koordinaten), /hilfe. Antworten erscheinen im Chatverlauf links
// und verblassen nach 8 Sekunden; bei offenem Chat ist der ganze Verlauf zu sehen. Am Handy: Optionen → „Chat öffnen“.
import { G, UI, travel, prepArrival, findLand, hour } from './game.js';
import { W, DIMS, setB, getB, walkable, getF, ID } from './world.js';
import { OBJ } from './data.js';
import { realmArrive } from './realms.js';
import { sfx } from './audio.js';
import { WETTER } from './wetter.js';

let box = null, log = null, inp = null, hist = [], hi = -1;
const $c = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

export function chatMsg(s, cls) {
  if (!log) return; const d = $c('div', cls || '', s); log.append(d);
  setTimeout(() => d.classList.add('old'), 8000); while (log.children.length > 40) log.firstChild.remove();
}
export const chatOpen = () => !!box?.classList.contains('open');
export function openChat(pre = '') {
  if (!box || G.dlg || G.panel) return;
  box.classList.add('open'); inp.value = pre; hi = -1; inp.focus(); inp.setSelectionRange(pre.length, pre.length);
}
export function closeChat() { if (!box) return; box.classList.remove('open'); inp.blur(); }

// Kurzwahl (vor allem fürs Handy): antippen setzt den Befehl ins Eingabefeld
const CHIPS = ['/zeit morgen', '/zeit nacht', '/wetter regen', '/wetter gewitter', '/wetter klar', '/tp sternenmeer', '/tp wasserreich', '/tp feuerreich', '/tp kritzelreich', '/tp oberwelt', '/hilfe'];
export function initChat(root) {
  box = $c('div'); box.id = 'chat'; log = $c('div'); log.id = 'chatlog';
  const chips = $c('div'); chips.id = 'chatchips';
  for (const t of CHIPS) { const b = $c('button', 'chip', t); b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); inp.value = t + (t.endsWith(' ') ? '' : ''); inp.focus(); }; chips.append(b); }
  const bar = $c('div'); bar.id = 'chatbar'; inp = $c('input'); inp.id = 'chatin'; inp.maxLength = 120; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = 'Nachricht oder /befehl – /hilfe zeigt alle';
  const go = $c('button', 'go', '↵'); go.onpointerdown = e => { e.preventDefault(); send(); };
  const x = $c('button', 'go', '✕'); x.onpointerdown = e => { e.preventDefault(); closeChat(); };
  bar.append(inp, go, x); box.append(log, chips, bar); root.append(box);
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') send();
    else if (e.key === 'Escape') closeChat();
    else if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.min(hist.length - 1, hi + 1); inp.value = hist[hist.length - 1 - hi]; }
    else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.max(-1, hi - 1); inp.value = hi < 0 ? '' : hist[hist.length - 1 - hi]; }
  });
}
function send() {
  const v = inp.value.trim(); closeChat(); if (!v) return;
  if (hist[hist.length - 1] !== v) hist.push(v); if (hist.length > 30) hist.shift();
  try { run(v); } catch (e) { console.error('Chatbefehl', v, e); chatMsg('Fehler bei „' + v + '“: ' + e.message, 'err'); }
}

// ---------------------------------------------------------------- Befehle
const HELP = [
  '/zeit <Stunde|morgen|mittag|abend|nacht> – Uhrzeit setzen (z. B. /zeit 6:30), nicht in Dimensionen',
  '/wetter [klar|regen|gewitter|nebel|schnee] – ohne Wort: zeigt das Wetter, nicht in Dimensionen',
  '/tp <oberwelt|sternenmeer|wasserreich|feuerreich|kritzelreich> – in eine Dimension',
  '/tp tiefe <1–5> – in eine Höhlenebene · /tp <x> <y> – an eine Stelle',
];
function run(v) {
  if (v[0] !== '/') { chatMsg('<' + (G.party[G.act]?.def?.n || 'Du') + '> ' + v); return; }
  const [c, ...a] = v.slice(1).toLowerCase().split(/\s+/);
  if (['hilfe', 'help', '?', 'befehle'].includes(c)) { chatMsg('Befehle:', 'sys'); HELP.forEach(h => chatMsg(h, 'sys')); return; }
  const isZ = ['zeit', 'time', 'uhrzeit'].includes(c), isW = ['wetter', 'weather'].includes(c);
  // In den Dimensionen gelten eigene Gesetze: keine Uhrzeit, kein Wetter zum Umstellen
  if ((isZ || isW) && G.L >= 100) { chatMsg('Im ' + DIMS[G.L].n + ' ' + (isZ ? 'steht die Zeit still – /zeit' : 'gibt es kein Wetter – /wetter') + ' wirkt nur in deiner Welt.', 'err'); return; }
  if (isZ) return cmdZeit(a[0]);
  if (isW) return cmdWetter(a[0]);
  if (['tp', 'teleport', 'reise'].includes(c)) return cmdTp(a);
  chatMsg('Unbekannter Befehl: /' + c + ' – /hilfe zeigt alle Befehle', 'err');
}

const hhmm = h => { h = ((h % 24) + 24) % 24; const m = Math.round((h % 1) * 60) % 60; return String(Math.floor(h)).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const WORDS = { morgen: 7, frueh: 6, früh: 6, mittag: 12, tag: 12, nachmittag: 15, abend: 19, nacht: 23, mitternacht: 0 };
function cmdZeit(a) {
  if (!a) { chatMsg('Es ist ' + hhmm(hour()) + ' Uhr · So geht es: /zeit 8, /zeit 20:30 oder /zeit nacht', 'sys'); return; }
  let h = WORDS[a];
  if (h == null) { const m = a.match(/^(\d{1,2})(?:[:.,](\d{1,2}))?$/); if (m) h = +m[1] + (m[2] ? +m[2].padEnd(2, '0') / 60 : 0); }
  if (h == null || h >= 24) { chatMsg('Uhrzeit als Zahl (0–23, auch 6:30) oder morgen, mittag, abend, nacht', 'err'); return; }
  G.time = Math.floor(G.time) + h / 24; UI.refresh?.();
  chatMsg('Uhrzeit: ' + hhmm(h) + ' Uhr', 'sys');
}
function cmdWetter(a) {
  const cur = G.flags.wx || 'klar';
  if (!a) { chatMsg('Wetter: ' + WETTER[cur].n + ' · So geht es: /wetter ' + Object.keys(WETTER).join('|'), 'sys'); return; }
  const k = Object.keys(WETTER).find(k => k.startsWith(a) || WETTER[k].alias?.includes(a));
  if (!k) { chatMsg('Wetter gibt es als: ' + Object.keys(WETTER).join(', '), 'err'); return; }
  G.flags.wx = k; chatMsg('Wetter wechselt zu: ' + WETTER[k].n + (G.L !== 0 ? ' (zu sehen in der Oberwelt)' : ''), 'sys');
}

// Ziele: Wort → Ebene (Präfix reicht: /tp stern, /tp wasser …)
const DEST = [[0, ['oberwelt', 'welt', 'heim', 'overworld']], [100, ['sternenmeer', 'sternen', 'sterne', 'sterndimension']], [101, ['wasserreich', 'wasser', 'meer']], [102, ['glutreich', 'glut', 'feuerreich', 'feuer', 'lava']], [103, ['kritzelreich', 'kritzeldimension', 'kritzel', 'skizzenreich', 'skizze', 'skizzen', 'malreich']]];
const GATE = { 100: 'GATE_STAR', 101: 'GATE_WATER', 102: 'GATE_BASALT', 103: 'GATE_SKETCH' };
function cmdTp(a) {
  if (!a.length) { chatMsg('So geht es: /tp sternenmeer · /tp oberwelt · /tp tiefe 2 · /tp 120 -40', 'sys'); return; }
  if (a.length >= 2 && a.every(s => /^~?-?\d+$|^~$/.test(s))) return tpXY(a);
  if (['tiefe', 'hoehle', 'höhle', 'cave'].some(w => w.startsWith(a[0]))) return tpTiefe(+a[1]);
  const d = DEST.find(([, ws]) => ws.some(w => w.startsWith(a[0]) || a[0].startsWith(w)));
  if (!d) { chatMsg('Unbekanntes Ziel „' + a[0] + '“ – möglich: oberwelt, sternenmeer, wasserreich, feuerreich, kritzelreich, tiefe 1–5', 'err'); return; }
  if (d[0] === 0) return tpOberwelt();
  tpDim(d[0]);
}
function tpDim(L) {
  if (G.L === L) { chatMsg('Du bist schon im ' + DIMS[L].n + '.', 'sys'); return; }
  const p = G.player; if (G.L < 100) G.dimReturn = { L: G.L, x: p.x, y: p.y + 1 }; // von dort kommst du mit dem Tor oder /tp oberwelt zurück
  W.dimArrive = { x: 0, y: 0 }; prepArrival(L, 0, 0, false); setB(L, 0, -1, OBJ[GATE[L]], 0);
  sfx('portal'); chatMsg('Reise ins ' + DIMS[L].n + ' …', 'sys');
  const go = () => { travel(L, 0.5, 1.5); realmArrive(L); UI.banner?.(DIMS[L].n, 'Dimension', null); };
  UI.fade ? UI.fade(go) : go();
}
function tpOberwelt() {
  const p = G.player; let r;
  if (G.L === 0) { chatMsg('Du bist schon in der Oberwelt.', 'sys'); return; }
  if (G.L >= 100) r = G.dimReturn && G.dimReturn.L === 0 ? G.dimReturn : { L: 0, x: G.spawn.x + 0.5, y: G.spawn.y + 0.5 };
  else { const f = findLand(Math.floor(p.x), Math.floor(p.y)); r = { L: 0, x: f.x + 0.5, y: f.y + 0.5 }; }
  sfx('portal'); chatMsg('Zurück in die Oberwelt …', 'sys');
  const go = () => travel(0, r.x, r.y); UI.fade ? UI.fade(go) : go();
}
function tpTiefe(n) {
  if (!(n >= 1 && n <= 5)) { chatMsg('Tiefen gibt es von 1 bis 5 – z. B. /tp tiefe 2', 'err'); return; }
  const src = G.L >= 100 ? (G.dimReturn || { x: G.spawn.x, y: G.spawn.y }) : G.player, x = Math.floor(src.x), y = Math.floor(src.y);
  prepArrival(n, x, y, true); sfx('portal'); chatMsg('Hinab in Tiefe ' + n + ' – die Leiter neben dir führt wieder hinauf.', 'sys');
  const go = () => { travel(n, x + 0.5, y + 1.5); UI.banner?.('Tiefe ' + n, 'Teleport', null); }; UI.fade ? UI.fade(go) : go();
}
// /tp x y (auch ~ für „hier“, ~10 = 10 weiter): nächstes begehbares Feld in dieser Ebene
function tpXY(a) {
  const p = G.player, num = (s, b) => s[0] === '~' ? b + (+(s.slice(1)) || 0) : +s, X = Math.floor(num(a[0], p.x)), Y = Math.floor(num(a[1], p.y));
  let t = null;
  for (let r = 0; r < 24 && !t; r++) for (let dy = -r; dy <= r && !t; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = X + dx, y = Y + dy; if (walkable(G.L, x, y) && !getB(G.L, x, y) && getF(G.L, x, y) !== ID.water) { t = { x, y }; break; } }
  if (!t) { prepArrival(G.L, X, Y, false); t = { x: X, y: Y }; }
  sfx('portal'); travel(G.L, t.x + 0.5, t.y + 0.5); chatMsg('Teleportiert nach ' + t.x + ' / ' + t.y + (t.x !== X || t.y !== Y ? ' (nächster freier Platz)' : ''), 'sys');
}
