// ---------- Pocket 1.0: Bosse mit Phasen ----------
// Jeder Boss kämpft in drei Phasen (100–66 %, 66–33 %, unter 33 %). Pro Phase eine feste Angriffsfolge, die sich wiederholt –
// lernbar statt Würfelglück. Der letzte Angriff einer Folge ist der Signaturangriff: danach ist der Boss kurz erschöpft
// (Sterne über dem Kopf, nimmt mehr Schaden). Phasenwechsel: kurz unverwundbar, Schockwelle, neue Folge, schneller.
// Jeder Boss hat eine Elementschwäche (Gegen-Element). Bodenwarnungen sind rote Felder im Raster (blockig, gut lesbar).
import { Shot, Ring, Bits, Txt, EL, moveBody, BOSS_MELEE } from './entities.js';
import { TS } from './art.js';
import { dist } from './util.js';

const EK = ['fire', 'orb', 'bolt', 'leaf'];
// eigene Geschosse je Boss (12.12.2026, Bilder in assets/sprites/shots.png) für Spirale und Wand; sonst nach Element
const BSHOT = { treant: 'thorn', pharaoh: 'scarab', roc: 'feather', kraken: 'ink', hydra: 'ice', frostqueen: 'ice', monarch: 'void', voidmouth: 'void', deity: 'star', kiro6: 'void', cydan1: 'ink', cydan2: 'ink', cydan3: 'ink' };
// [Phase 1, Phase 2, Phase 3], weak = Element, das besonders trifft
const SCRIPT = {
  titan: { weak: 0, ph: [['slam', 'rocks', 'quake'], ['cross', 'slam', 'rocks', 'quake'], ['quake', 'charge', 'cross', 'rain', 'quake']] },
  wyrm: { weak: 1, ph: [['breath', 'fireball', 'charge'], ['rain', 'breath', 'spiral'], ['cross', 'rain', 'breath', 'charge', 'spiral']] },
  frostqueen: { weak: 2, ph: [['shards', 'nova'], ['wall', 'shards', 'summon'], ['spiral', 'wall', 'rain', 'nova']] },
  voidmouth: { weak: 3, ph: [['void', 'pull'], ['pull', 'nova', 'spiral'], ['pull', 'quake', 'void', 'wall', 'summon']] },
  treant: { weak: 0, ph: [['roots', 'slam'], ['roots', 'summon', 'cross'], ['quake', 'roots', 'rain', 'summon']] },
  pharaoh: { weak: 1, ph: [['scarabs', 'charge'], ['xcross', 'scarabs', 'nova'], ['rain', 'xcross', 'charge', 'spiral']] },
  roc: { weak: 3, ph: [['feathers', 'charge'], ['bolts', 'feathers', 'cross'], ['rain', 'charge', 'bolts', 'spiral']] },
  kraken: { weak: 2, ph: [['ink', 'slam'], ['pull', 'ink', 'wall'], ['pull', 'quake', 'ink', 'spiral', 'summon']] },
  hydra: { weak: 3, ph: [['shards', 'breath'], ['bolts', 'breath', 'xcross'], ['spiral', 'breath', 'rain', 'bolts']] },
  colossus: { weak: 1, ph: [['slam', 'rocks'], ['charge', 'cross', 'rocks'], ['quake', 'cross', 'xcross', 'charge', 'nova']] },
  monarch: { weak: 3, ph: [['void', 'charge'], ['summon', 'wall', 'void'], ['spiral', 'charge', 'rain', 'wall', 'summon']] },
  // Akt III (akt3.js): Kiros letztes Duell und Cydan in drei Gestalten (Nachbar, Prophet, Nichts)
  kiro6: { weak: 1, ph: [['void', 'charge'], ['spiral', 'charge', 'void'], ['rain', 'charge', 'spiral', 'xcross']] },
  cydan1: { weak: 0, ph: [['void', 'nova'], ['wall', 'void', 'pull'], ['spiral', 'void', 'rain', 'nova']] },
  cydan2: { weak: 0, ph: [['paint', 'spiral'], ['wall', 'paint', 'pull'], ['rain', 'paint', 'spiral', 'quake']] },
  cydan3: { weak: 0, ph: [['quake', 'slam', 'void'], ['pull', 'xcross', 'rain', 'slam'], ['spiral', 'quake', 'wall', 'pull', 'rain', 'nova']] },
  deity: { weak: 0, ph: [['paint', 'bolts'], ['pull', 'paint', 'spiral', 'summon'], ['rain', 'wall', 'paint', 'quake', 'spiral', 'nova']] },
};
const PHN = ['', 'wird wütend!', 'kämpft um alles!'];
const NEW = new Set(['quake', 'cross', 'xcross', 'rain', 'spiral', 'wall']);

// Bodenwarnung: Felder blinken rot, dann Einschlag
class TileWarn {
  constructor(cells, dur, dmg, src, col) { Object.assign(this, { cells, dur, dmg, src, col: col || '#ff4a4a', t: 0, done: false }); }
  update(dt) {
    this.t += dt;
    if (!this.done && this.t >= this.dur) { this.done = true; const G = C.G, p = G.player, px = Math.floor(p.x), py = Math.floor(p.y);
      if (this.cells.some(([x, y]) => x === px && y === py)) G.hurtPlayer(this.dmg, this.src);
      for (let i = 0; i < this.cells.length; i += 3) { const [x, y] = this.cells[i]; G.fx.push(new Bits(x + 0.5, y + 0.5, [this.col, '#ffd08a', '#3a2a2a'], 4, { v: 1.4, up: 1 })); }
      C.R.shake = Math.max(C.R.shake, 4); }
    return this.t < this.dur + 0.18;
  }
  draw(g, ox, oy) {
    const k = this.t / this.dur, on = this.done || ((this.t * (k > 0.6 ? 14 : 7)) | 0) % 2 === 0;
    for (const [x, y] of this.cells) { const X = x * TS - ox, Y = y * TS - oy;
      if (this.done) { g.fillStyle = 'rgba(255,240,200,.85)'; g.fillRect(X + 2, Y + 2, 28, 28); continue; }
      g.fillStyle = on ? 'rgba(255,60,60,.38)' : 'rgba(255,60,60,.16)'; g.fillRect(X + 1, Y + 1, 30, 30);
      g.fillStyle = 'rgba(255,90,90,.9)'; const m = Math.round(14 * (1 - k)); g.fillRect(X + 1 + m, Y + 1 + m, 30 - m * 2, 2); g.fillRect(X + 1 + m, Y + 29 - m, 30 - m * 2, 2); }
  }
}
// Erschöpfung: kreisende Pixelsterne über dem Kopf
class Dizzy {
  constructor(m, dur) { this.m = m; this.t = 0; this.dur = dur; }
  update(dt) { this.t += dt; return this.t < this.dur && !this.m.dead; }
  draw(g, ox, oy) { const m = this.m; for (let i = 0; i < 3; i++) { const a = this.t * 4 + i * 2.09, X = Math.round(m.x * TS - ox + Math.cos(a) * 14), Y = Math.round(m.y * TS - oy - 58 + Math.sin(a) * 4);
    g.fillStyle = '#1a1230'; g.fillRect(X - 2, Y - 2, 5, 5); g.fillStyle = '#ffe27a'; g.fillRect(X - 1, Y - 1, 3, 3); g.fillRect(X - 2, Y, 5, 1); g.fillRect(X, Y - 2, 1, 5); } }
}

let C = null; // { G, UI, R, sfx, voice, bossAttack, setMood }
export function bossesInit(ctx) { C = ctx; }

export function bossBrain(m, dt, dp) {
  const G = C.G, p = G.player, S = SCRIPT[m.kind] || { weak: (m.D.el + 1) % 4, ph: [m.D.pat, m.D.pat, m.D.pat] };
  m.cd -= dt;
  if (!m.awake) { if (dp < 7 && !G.dead) { m.awake = 1; m.ph = 0; m.si = 0; m.q = []; C.G.bossStart(m); } else return; }
  if (G.dead) return;
  if (dp > 24 || dist(m.x, m.y, m.hx, m.hy) > 30) { if (G.boss === m) G.bossReset(); else Object.assign(m, { awake: 0, q: [], cast: null }); return; } // weggelaufen: Kampf von vorn
  // geplante Teil-Ereignisse (Spiralen, Regen, Wellen)
  for (let i = m.q.length - 1; i >= 0; i--) { const e = m.q[i]; e.t -= dt; if (e.t <= 0) { m.q.splice(i, 1); e.f(); } }
  // Phasenwechsel
  const want = m.hp < m.max * 0.33 ? 2 : m.hp < m.max * 0.66 ? 1 : 0;
  if (want > m.ph) { m.ph = want; m.si = 0; m.phase = want; m.immune = 1.6; m.cast = null; m.dizzy = 0; m.cd = 2;
    C.UI.banner?.(m.D.n, PHN[want], null); C.voice('roar'); C.sfx('boss'); C.R.shake = 10;
    G.fx.push(new Ring(m.x, m.y, 5, '#ffffff', 0.6)); G.fx.push(new Ring(m.x, m.y, 3, EL[m.D.el ?? 0].col, 0.8, true));
    const d = dist(p.x, p.y, m.x, m.y); if (d < 5) moveBody(G, p, (p.x - m.x) / (d || 1) * 18, (p.y - m.y) / (d || 1) * 18, 0.12); }
  if (m.immune > 0) { m.immune -= dt; return; }
  if (m.dizzy > 0) { m.dizzy -= dt; return; }
  const a = Math.atan2(p.y - m.y, p.x - m.x);
  if (m.cast) { m.cast.t -= dt; if (m.cast.t <= 0) { const k = m.cast.k, sig = m.cast.sig; m.cast = null; attack(m, k, a);
      m.cd = [2.1, 1.6, 1.2][m.ph];
      if (sig) { m.dizzy = 2.4; m.q.push({ t: 0.6, f: () => { G.fx.push(new Dizzy(m, 1.8)); G.fx.push(new Txt(m.x, m.y - 2.2, 'Erschöpft!', '#ffe27a', true)); } }); } }
    return; }
  const spd = [1.6, 1.9, 2.3][m.ph];
  if (dp > 2.4) m.walk(G, Math.cos(a) * spd, Math.sin(a) * spd, dt);
  if (m.cd <= 0) {
    const seq = S.ph[m.ph], k = seq[m.si % seq.length], sig = m.si % seq.length === seq.length - 1; m.si++;
    m.cast = { k, t: NEW.has(k) ? 0.35 : 0.75, sig }; if (!NEW.has(k)) C.G.bossTelegraph(m, k);
  }
}
// Schadens-Faktor: Phasenwechsel = unverwundbar, erschöpft = ×1,6, Schwäche-Element = ×1,4
export function bossDmgMult(m, o) {
  if (m.immune > 0) return 0;
  const S = SCRIPT[m.kind]; let k = 1;
  if (m.dizzy > 0) k *= 1.6;
  if (S && o.el === S.weak) { k *= 1.4; if (!m.weakShown) { m.weakShown = 1; C.UI.toast?.('Schwachstelle: ' + EL[S.weak].n + '!'); } }
  return k;
}

function attack(m, k, a) {
  const G = C.G, p = G.player, S = m.atk, el = m.D.el ?? 0, mx = Math.floor(m.x), my = Math.floor(m.y), shot = BSHOT[m.kind] || EK[el];
  m.atkShow = 0.5; m.atkMel = BOSS_MELEE.has(k); // Animationsblatt: Schlag bzw. Wurf kurz stehen lassen
  const warn = (cells, dur, mult, col) => G.fx.push(new TileWarn(cells, dur, S * mult, m, col));
  const later = (t, f) => m.q.push({ t, f });
  switch (k) {
    case 'quake': // drei Ringe wandern nach außen
      for (let r = 1; r <= 3; r++) { const cells = []; for (let y = -r * 2 - 1; y <= r * 2 + 1; y++) for (let x = -r * 2 - 1; x <= r * 2 + 1; x++) { const d = Math.hypot(x, y); if (d >= r * 2 - 0.8 && d < r * 2 + 0.8) cells.push([mx + x, my + y]); } later((r - 1) * 0.45, () => warn(cells, 0.8, 1.1)); }
      C.sfx('break'); break;
    case 'cross': case 'xcross': { const cells = [], dirs = k === 'cross' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [-1, 1], [1, -1], [-1, -1]];
      for (const [dx, dy] of dirs) for (let i = 1; i <= 8; i++) { cells.push([mx + dx * i, my + dy * i]); if (k === 'cross') cells.push([mx + dx * i + dy, my + dy * i + dx]); }
      warn(cells, 0.95, 1.3); break; }
    case 'rain': { // Einschläge auf und um die Spielerposition, in zwei Wellen
      for (let w = 0; w < 2; w++) later(w * 0.7, () => { const px = Math.floor(G.player.x), py = Math.floor(G.player.y), cells = [[px, py]];
        for (let i = 0; i < 5; i++) cells.push([px + ((Math.random() * 7) | 0) - 3, py + ((Math.random() * 5) | 0) - 2]);
        const big = []; for (const [x, y] of cells) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) big.push([x + dx, y + dy]); warn(big, 0.9, 1); });
      C.sfx('magic'); break; }
    case 'spiral': // zwei Arme drehen sich über 1,6 s
      for (let i = 0; i < 16; i++) later(i * 0.1, () => { for (const off of [0, Math.PI]) G.shots.push(new Shot({ x: m.x, y: m.y - 0.6, a: i * 0.42 + off, kind: shot, friendly: false, dmg: S * 0.6, src: m, spd: 4.6, life: 2.6 })); if (i % 4 === 0) C.sfx('shoot'); });
      break;
    case 'wall': { // Ring mit einer Lücke – hindurchlaufen
      const gap = a + Math.PI * (Math.random() < 0.5 ? 0.5 : -0.5), n = 26;
      for (let i = 0; i < n; i++) { const aa = i / n * 6.283; let dd = Math.abs(((aa - gap) % 6.283 + 9.425) % 6.283 - 3.1416); if (dd < 0.42) continue; G.shots.push(new Shot({ x: m.x, y: m.y - 0.6, a: aa, kind: shot, friendly: false, dmg: S * 0.7, src: m, spd: 3.6, life: 3 })); }
      C.sfx('magic'); break; }
    default: C.bossAttack(m, k, a);
  }
}
