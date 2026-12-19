// ---------- Pocket 1.0: Biom-Herzen ----------
// Jede Biom-Gruppe hat ein Herz: ein ummauertes Heiligtum mit farblosem Herzkristall.
//   1) Vorhof-Rätsel (je Gruppe eine eigene Rätselart) öffnet das Siegeltor.
//   2) Im Innenhof erwacht der Wächter (Phasen-Boss aus bosses.js).
//   3) Herz heilen → Farbsiegel (n/8) und eine Gabe, die neue Wege öffnet.
// Herzen liegen je 4×4 Oberwelt-Zellen einmal (wo das Gelände flach ist) und erscheinen ab 60 Feldern Nähe auf der Karte.
import { hash } from './util.js';
import { OBJ, DECO } from './data.js';
import { W, ID, getB, getF, setB, setF, walkable } from './world.js';

export const HEARTS = {
  meadow: { bi: ['meadow', 'flowers', 'birch'], n: 'Blütenherz', place: 'Blütenorgel', kind: 'bells', floor: 'bricks', wall: 'mossBricks', col: '#ffd23a', boss: 'roc',
    gift: 'pollen', gn: 'Pollenflug', gd: 'Am Rand von tiefem Wasser schwebst du bis zu vier Felder weit hinüber.' },
  forest: { bi: ['forest', 'autumn', 'taiga', 'ancient'], n: 'Hainherz', place: 'Hainherr-Wurzel', kind: 'runes', floor: 'mossBricks', wall: 'mossCobble', col: '#5fd06a', boss: 'treant',
    gift: 'root', gn: 'Wurzelruf', gd: 'Lauf gegen tiefes Wasser: Wurzeln wachsen zu einer festen Brücke (bis 12 Felder).' },
  swamp: { bi: ['swamp', 'jungle'], n: 'Moorherz', place: 'Versunkener Tempel', kind: 'levers', floor: 'mossBricks', wall: 'mossBricks', col: '#3fd0a8', boss: 'hydra',
    gift: 'bog', gn: 'Moorkraft', gd: 'Außerhalb von Kämpfen heilt die Gruppe langsam von selbst.' },
  desert: { bi: ['desert', 'savanna'], n: 'Sonnenherz', place: 'Sonnenwarte', kind: 'sundial', floor: 'sstone', wall: 'sstone', col: '#ff9a2a', boss: 'pharaoh',
    gift: 'sun', gn: 'Sonnenspiegel', gd: 'Sonnenuhren stellst du zu jeder Stunde. Dein Ausweichen blendet Gegner in der Nähe.' },
  snow: { bi: ['snow', 'mountain', 'highland'], n: 'Frostherz', place: 'Gipfelglocke', kind: 'plates', floor: 'psnow', wall: 'ice', col: '#8ae0ff', boss: 'frostqueen',
    gift: 'frost', gn: 'Eishauch', gd: 'Tiefes Wasser und Lava vor dir erstarren für einige Sekunden zu Eis und Kruste.' },
  mystic: { bi: ['mystic', 'cherry', 'wisteria', 'shroom'], n: 'Geisterherz', place: 'Geisterbaum', kind: 'runes', floor: 'mossBricks', wall: 'bricks', col: '#c58aff', boss: 'monarch',
    gift: 'spirit', gn: 'Geistersicht', gd: 'Ungeöffnete Truhen und ungelöste Rätsel in der Nähe leuchten auf.' },
  basalt: { bi: ['basalt'], n: 'Glutherz', place: 'Glutschmiede', kind: 'element', floor: 'basaltF', wall: 'basalt', col: '#ff5a2a', boss: 'wyrm',
    gift: 'ember', gn: 'Glutfaust', gd: 'Du baust Gestein und Erz doppelt so schnell ab.' },
  beach: { bi: ['beach'], n: 'Gezeitenherz', place: 'Leuchtturm-Ruine', kind: 'bells', floor: 'sstone', wall: 'bricks', col: '#4ab0ff', boss: 'kraken',
    gift: 'tide', gn: 'Gezeitenruf', gd: 'Du schwimmst durch tiefes Wasser, in das sonst niemand watet – auch hinaus aufs Meer.' },
};
const BIG = {}; for (const [k, H] of Object.entries(HEARTS)) for (const b of H.bi) BIG[b] = k;
export const heartGroup = bi => BIG[bi] || null;
const HSUP = 4;
export function isHeartCell(gx, gy) {
  const sx = Math.floor(gx / HSUP), sy = Math.floor(gy / HSUP);
  return gx === sx * HSUP + ((hash(sx, sy, W.seed + 701) * HSUP) | 0) && gy === sy * HSUP + ((hash(sx, sy, W.seed + 702) * HSUP) | 0);
}
const HPOS = new Map(); // "x,y" des Kristalls → Bauwerks-ID

// ---------------------------------------------------------------- Bau
// Innenhof 9×11 (Mauer, Siegeltor im Süden), Kristall auf Podest, Säulen, Feuerbecken; Vorhof mit dem Rätsel davor.
export function buildHeart(st, cx, cy, bi, rng, put) {
  const gk = BIG[bi], H = HEARTS[gk], F = ID[H.floor] || ID.bricks, Wl = ID[H.wall] || ID.mossBricks;
  Object.assign(st, { type: 'heart', heart: gk, name: H.place, x0: cx - 6, y0: cy - 11, w: 13, h: 20, hx: cx, hy: cy - 6, inner: [cx - 3, cy - 9, cx + 3, cy - 1] });
  for (let y = -10; y <= 0; y++) for (let x = -4; x <= 4; x++) {
    const edge = Math.abs(x) === 4 || y === -10 || y === 0, door = y === 0 && x === 0, gap = edge && y < 0 && y > -10 && rng() < 0.08;
    put(cx + x, cy + y, F, edge && !door && !gap ? (rng() < 0.18 ? ID.mossBricks || Wl : Wl) : 0, 0);
  }
  put(cx, cy, null, OBJ.DOOR, 0);
  for (let y = -8; y <= -5; y++) for (let x = -1; x <= 1; x++) put(cx + x, cy + y, (F === ID.bricks ? ID.sstone : ID.bricks) || F, null, 0);
  put(cx, cy - 6, null, OBJ.HEARTSTONE, 0); HPOS.set(cx + ',' + (cy - 6), st.id);
  put(cx - 2, cy - 8, null, OBJ.PILLAR, 0); put(cx + 2, cy - 8, null, OBJ.PILLAR, 0);
  put(cx - 3, cy - 2, null, OBJ.BRAZIER, 0); put(cx + 3, cy - 2, null, OBJ.BRAZIER, 0);
  // Vorhof
  const fx = cx, fy = cy + 4, F2 = ID.gravel || F;
  for (let y = 1; y <= 7; y++) for (let x = -5; x <= 5; x++) if (x * x * 0.55 + (y - 4) * (y - 4) <= 12) put(cx + x, cy + y, Math.abs(x) <= 1 ? F : F2, 0, 0);
  const P = { door: [cx, cy] };
  if (H.kind === 'bells') {
    const bells = []; for (let i = 0; i < 4; i++) { const p = [fx - 3 + i * 2, fy - 1]; bells.push(p); put(p[0], p[1], null, OBJ.BELL, i); }
    Object.assign(P, { kind: 'bells', bells, order: [0, 1, 2, 3, 1, 3].map(i => i).sort(() => rng() - 0.5).slice(0, 5).map(i => i % 4), hint: [fx, fy + 2] }); put(fx, fy + 2, null, OBJ.SIGN, 0);
  } else if (H.kind === 'runes') {
    const stones = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.9; const x = Math.round(fx + Math.cos(a) * 3.2), y = Math.round(fy + Math.sin(a) * 2.4); if (x === fx && y <= fy - 2) continue; stones.push([x, y]); put(x, y, null, OBJ.RUNE, 0); }
    put(fx, fy, null, OBJ.MONOLITH, 0); Object.assign(P, { kind: 'runes', stones, order: stones.map((_, i) => i).sort(() => rng() - 0.5), hint: [fx, fy] });
  } else if (H.kind === 'levers') {
    const levers = [], want = []; for (let i = 0; i < 4; i++) { levers.push([fx - 3 + i * 2, fy]); put(fx - 3 + i * 2, fy, null, OBJ.LEVER, 0); want.push(rng() < 0.5 ? 1 : 0); }
    if (!want.some(v => v)) want[1] = 1; if (want.every(v => v)) want[2] = 0;
    put(fx, fy + 2, null, OBJ.SIGN, 0); Object.assign(P, { kind: 'levers', levers, want, hint: [fx, fy + 2] });
  } else if (H.kind === 'plates') {
    const plates = [[fx - 3, fy - 1], [fx + 3, fy - 1]], pushes = [[fx - 2, fy + 1], [fx + 2, fy + 1]];
    plates.forEach(([x, y]) => put(x, y, null, OBJ.PLATE, 0)); pushes.forEach(([x, y]) => put(x, y, null, OBJ.PUSH, 0)); Object.assign(P, { kind: 'plates', plates, pushes });
  } else if (H.kind === 'sundial') {
    put(fx, fy, null, OBJ.SUNDIAL, 0); put(fx - 3, fy + 1, null, OBJ.PILLAR, 0); put(fx + 3, fy + 1, null, OBJ.PILLAR, 0);
    Object.assign(P, { kind: 'sundial', hour: [9, 12, 15][(rng() * 3) | 0], at: [fx, fy] });
  } else {
    put(fx, fy, null, OBJ.SH_FIRE, 0); Object.assign(P, { kind: 'element', el: 0, at: [fx, fy] }); st.el = 0;
  }
  st.puzzle = P;
}

// ---------------------------------------------------------------- Laufzeit
let C = null; // { G, UI, R, sfx, give, gainXp, Mob, mobLv, Bits, Txt, structuresNear, heroStats, questEvent }
export function heartsInit(ctx) { C = ctx; }
const F = k => C.G.flags[k];
const healed = st => !!F('hheal:' + st.id), beaten = st => !!F('hguard:' + st.id), opened = st => !!C.G.puz[st.id]?.solved;
export const heartSeals = () => Object.keys(HEARTS).filter(k => F('heart:' + k)).length;
export const hasGift = g => !!C?.G.flags['gift:' + g];
const heartById = (id, x, y) => C.structuresNear(0, x, y, 1).find(s => s.id === id);

export function heartLabel(b, x, y) {
  if (b !== OBJ.HEARTSTONE || C.G.L !== 0) return null;
  const st = heartById(HPOS.get(x + ',' + y), x, y); if (!st) return 'Herz';
  return healed(st) ? 'Herz ✦' : beaten(st) ? 'Herz heilen' : 'Farbloses Herz';
}
export const heartNoMine = b => b === OBJ.HEARTSTONE;
export function heartInteract(b, x, y) {
  if (b !== OBJ.HEARTSTONE) return false;
  const st = heartById(HPOS.get(x + ',' + y), x, y); if (!st) return true; const H = HEARTS[st.heart];
  if (healed(st)) { C.UI.say?.('Das ' + H.n + ' schlägt in Farbe.\nGabe „' + H.gn + '“: ' + H.gd); return true; }
  if (!beaten(st)) { C.UI.say?.('Der Kristall ist grau und kalt. Etwas wacht über ihn – besiege den Wächter, dann kannst du das Herz heilen.'); return true; }
  heal(st, H); return true;
}
function heal(st, H) {
  const G = C.G; G.flags['hheal:' + st.id] = 1;
  const first = !F('heart:' + st.heart); G.flags['heart:' + st.heart] = 1; G.flags['gift:' + H.gift] = 1;
  C.sfx('solve'); C.R.shake = 6; C.gainXp(first ? 900 : 250); G.coins += first ? 300 : 80;
  const n = heartSeals();
  C.UI.banner?.('Farbsiegel ' + n + '/8', H.n + ' geheilt', null);
  if (first) setTimeout(() => C.UI.say?.((n === 1 ? 'Dein erstes Farbsiegel! Jedes geheilte Herz schenkt eine Gabe, die neue Wege öffnet. Sieben weitere warten – das Tagebuch (Siegel) zeigt, was sie können.\n\n' : '') + 'Neue Gabe: ' + H.gn + '\n' + H.gd + (n >= 8 ?'\n\nAlle acht Siegel leuchten. Der Riss im Himmel antwortet.' : '')), 2200);
  // Farbe kehrt zurück: Blüten im ganzen Heiligtum, Funken in der Herzfarbe
  for (let y = st.hy - 9; y <= st.hy + 14; y++) for (let x = st.hx - 8; x <= st.hx + 8; x++) {
    if (getB(0, x, y) || !walkable(0, x, y) || hash(x, y, 91) > 0.16) continue; if (Math.abs(x - st.hx) <= 1 && y > st.hy) continue;
    const fl = ['tulipP', 'daisy', 'cornflower', 'poppy', 'lavender', 'tulipO'][(hash(x, y, 92) * 6) | 0]; if (DECO[fl]) setB(0, x, y, DECO[fl], 0);
  }
  if (!getB(0, st.hx + 2, st.hy + 2)) setB(0, st.hx + 2, st.hy + 2, OBJ.CHEST_G, 0);
  G.fx.push(new C.Bits(st.hx + 0.5, st.hy - 0.5, [H.col, '#ffffff', H.col, '#fff3c4'], 40, { v: 3, up: 2.4, dur: 1.2 }));
  C.questEvent?.('heart', st.heart);
}
export function heartKill(m) {
  if (typeof m.home !== 'string' || !m.home.startsWith('heart:')) return;
  const id = m.home.slice(6), G = C.G; if (G.flags['hguard:' + id]) return; G.flags['hguard:' + id] = 1;
  C.gainXp(400); setTimeout(() => { C.UI.banner?.('Wächter besiegt', 'Berühre das Herz, um es zu heilen', null); }, 2400);
}

// ---------------------------------------------------------------- Takt: Entdecken, Wächter, Gaben
const melts = []; let pushT = 0, regenT = 0, spiritT = 0;
export function heartTick(dt) {
  const G = C.G, p = G.player; if (!p || G.dead) return;
  if (G.L === 0) for (const st of C.structuresNear(0, p.x, p.y, 1)) {
    if (!st.heart) continue; const H = HEARTS[st.heart], d = Math.hypot(st.hx - p.x, st.hy - p.y);
    if (d < 60 && !G.known.has('heart:' + st.id)) { G.known.set('heart:' + st.id, { x: st.hx, y: st.hy, L: 0, type: 'heart', name: H.place }); C.UI.mapDirty?.(); C.UI.toast?.('Entdeckt: ' + H.place + ' (' + H.n + ')'); }
    if (d < 16) G.labels.push({ x: st.hx + 0.5, y: st.hy - 2.4, t: healed(st) ? H.n + ' ✦' : beaten(st) ? 'Heilen!' : opened(st) ? 'Wächter' : 'Siegel: Rätsel im Vorhof', c: healed(st) ? H.col : '#fff3c4' });
    // Wächter erwacht, sobald jemand den Innenhof betritt
    const [a, b, c, e] = st.inner, inside = p.x >= a && p.x <= c + 1 && p.y >= b && p.y <= e + 1;
    if (st._gm && !G.mobs.includes(st._gm)) st._gm = null;
    if (opened(st) && !beaten(st) && !st._gm && inside) {
      const m = new C.Mob(H.boss, st.hx + 0.5, st.hy + 1.5, C.mobLv(st.hx, st.hy) + 4, { home: 'heart:' + st.id }); G.mobs.push(m); st._gm = m;
      C.sfx('boss'); C.R.shake = 6; G.fx.push(new C.Bits(m.x, m.y - 0.5, ['#3a2a3a', '#7a6a7a', H.col], 24, { v: 2.4 }));
    }
  }
  // Gaben
  const I = G.input || {}, want = Math.hypot(I.mx || 0, I.my || 0) > 0.5 && !G.dlg && !G.panel;
  pushT = want && !p.moving && !p.jump ? pushT + dt : 0;
  if (pushT > 0.22) { pushT = -0.35; push(p); }
  for (let i = melts.length - 1; i >= 0; i--) { const q = melts[i]; q.t -= dt; if (q.t > 0) continue; if (Math.floor(p.x) === q.x && Math.floor(p.y) === q.y) { q.t = 0.5; continue; } setF(G.L, q.x, q.y, q.f); melts.splice(i, 1); }
  if (hasGift('bog') && (regenT += dt) > 1) { regenT = 0; if (!G.mobs.some(m => !m.passive && !m.D?.touch && Math.hypot(m.x - p.x, m.y - p.y) < 7)) for (const P of G.party) { const mx = C.heroStats(P).max; if (P.hp > 0 && P.hp < mx) P.hp = Math.min(mx, P.hp + mx * 0.02); } }
  if (hasGift('spirit') && (spiritT -= dt) <= 0) { spiritT = 0.25; G._spirit = [];
    for (const st of C.structuresNear(G.L, p.x, p.y, 1)) for (const q of st.put) { const [x, y, , b] = q; if ((b === OBJ.CHEST_W || b === OBJ.CHEST_G) && getB(G.L, x, y) === b && !G.opened.has(G.L + ':' + x + ',' + y) && Math.hypot(x - p.x, y - p.y) < 22) G._spirit.push([x, y]); } }
  if (G._spirit && hasGift('spirit')) for (const [x, y] of G._spirit) G.labels.push({ x: x + 0.5, y: y - 0.9, t: '✦', c: '#d8b0ff' });
}
// Gegen Wasser/Lava laufen: je nach Gabe hinüberschweben, Wurzelbrücke, Eis, Watt
function push(p) {
  const G = C.G, L = G.L, [dx, dy] = p.facing(), x0 = Math.floor(p.x), y0 = Math.floor(p.y), tx = x0 + dx, ty = y0 + dy, f = getF(L, tx, ty);
  const wet = f === ID.water, hot = f === ID.lava;
  if (!wet && !hot) return;
  if (wet && hasGift('pollen')) for (const k of [2, 3, 4]) { const lx = x0 + dx * k, ly = y0 + dy * k; if (walkable(L, lx, ly) || (getF(L, lx, ly) === ID.water && !C.deep(lx, ly))) {
    p.jump = { x0: p.x, y0: p.y, x1: lx + 0.5, y1: ly + 0.5, t: 0 }; C.sfx('dash'); G.fx.push(new C.Bits(p.x, p.y, ['#fff6a0', '#ffd23a', '#ffffff'], 12, { v: 1.2, up: 0.6 })); return; } }
  if (wet && hasGift('root')) { let n = 0; for (let k = 1; k <= 12; k++) { const x = x0 + dx * k, y = y0 + dy * k; if (getF(L, x, y) !== ID.water) break; setTimeout(() => { setF(L, x, y, ID.planks); setB(L, x, y, 0, 0); G.fx.push(new C.Bits(x + 0.5, y + 0.5, ['#7a5a32', '#5fd06a', '#a07a46'], 6, { v: 1 })); }, k * 90); n++; }
    if (n) { C.sfx('place'); C.UI.toast?.('Wurzeln wachsen über das Wasser.'); return; } }
  if (wet && !hasGift('frost')) { if (performance.now() - (G._deepT || 0) > 4000) { G._deepT = performance.now(); C.UI.toast?.('Zu tief! Weiter draußen kannst du nicht mehr durchs Wasser laufen. Mit einer Gabe der Biom-Herzen kommst du später hinüber.'); } return; }
  if (hasGift('frost')) {
    const to = hot ? (ID.basaltF || ID.stone) : ID.ice;
    for (let k = 1; k <= 3; k++) for (const s of [-1, 0, 1]) { const x = x0 + dx * k + (dy ? s : 0), y = y0 + dy * k + (dx ? s : 0), q = getF(L, x, y); if (q !== f) continue; setF(L, x, y, to); melts.push({ x, y, f: q, t: 7 + k }); }
    C.sfx(hot ? 'break' : 'place'); G.fx.push(new C.Bits(tx + 0.5, ty + 0.5, hot ? ['#3a3a40', '#ff8a3a'] : ['#cfefff', '#ffffff', '#8ae0ff'], 14, { v: 1.6 }));
  }
}
export function sunDash() { // Sonnenspiegel: Ausweichen blendet
  if (!hasGift('sun')) return; const G = C.G, p = G.player;
  for (const m of G.mobs) if (!m.boss && Math.hypot(m.x - p.x, m.y - p.y) < 2.6) { m.slow = 2; m.cd = Math.max(m.cd || 0, 1.2); G.fx.push(new C.Txt(m.x, m.y - 1.2, 'geblendet', '#ffe27a')); }
  G.fx.push(new C.Bits(p.x, p.y - 0.4, ['#fff6a0', '#ffd23a', '#ffffff'], 14, { v: 2.2, up: 0.4, dur: 0.4 }));
}

// ---------------------------------------------------------------- Zeichnen: Herzkristall auf Podest (16×28 Punkte à 2 px)
const HART = [
  '.......KK.......', '......KhmK......', '.....KhhmdK.....', '.....KhhmdK.....', '....KhhhmddK....', '....KhwhmddK....', '...KhhwhmdddK...', '...KhhhhmdddK...',
  '...KhhhhmdddK...', '...KhhhmmdddK...', '....KhhmmddK....', '.....KhmmdK.....', '......KhmK......', '.......KK.......', '................', '................',
  '..KKKKKKKKKKKK..', '..KttttttttttK..', '..KttgtttttgtK..', '..KSSSSSSSSSSK..', '...KssssssssK...', '...KsssRRsssK...', '...KssRssRssK...', '...KsssRRsssK...',
  '..KKKKKKKKKKKK..', '..KttttttttttK..', '..KSSSSSSSSSSK..', '..KKKKKKKKKKKK..'];
const CRACK = [[8, 3], [7, 4], [8, 5], [8, 6], [7, 7], [9, 8], [8, 9]];
const HIMG = new Map();
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
function heartImg(col, on) {
  const k = (on ? col : 'grey'); if (HIMG.has(k)) return HIMG.get(k);
  const P = on ? { K: '#1a1428', h: shade(col, 0.45), m: col, d: shade(col, -0.35), w: '#ffffff', t: '#d6cfbf', S: '#7c7468', s: '#a49b8c', g: shade(col, 0.2), R: col }
    : { K: '#1a1428', h: '#c4c0c8', m: '#94909a', d: '#66626e', w: '#e0dde4', t: '#bdb6a8', S: '#6c665c', s: '#8e877a', g: '#4c4858', R: '#5a5466' };
  const c = document.createElement('canvas'); c.width = 32; c.height = 56; const g = c.getContext('2d');
  HART.forEach((row, y) => [...row].forEach((ch, x) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(x * 2, y * 2, 2, 2); } }));
  if (!on) { g.fillStyle = '#2a2632'; for (const [x, y] of CRACK) g.fillRect(x * 2, y * 2, 2, 2); }
  HIMG.set(k, c); return c;
}
export function drawHeartStone(g, X, Y, x, y, G) {
  const st = C && heartById(HPOS.get(x + ',' + y), x, y), H = HEARTS[st?.heart] || HEARTS.meadow, on = st && healed(st);
  const im = heartImg(H.col, on), t = performance.now() / 1000, bob = on ? Math.round(Math.sin(t * 2) * 1.5) : 0, L0 = X - 16, T0 = Y - 56;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(L0 + 4, Y - 2, 24, 4);
  g.drawImage(im, 0, 32, 32, 24, L0, T0 + 32, 32, 24);
  g.drawImage(im, 0, 0, 32, 32, L0, T0 + bob - (on ? 2 : 0), 32, 32);
  if (on) { g.fillStyle = H.col; for (let i = 0; i < 4; i++) { const a = t * 1.4 + i * 1.57, px = Math.round(X + Math.cos(a) * 15), py = Math.round(T0 + 14 + Math.sin(a) * 6 + bob); g.fillRect(px - 1, py - 1, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(px, py, 1, 1); g.fillStyle = H.col; } }
}
