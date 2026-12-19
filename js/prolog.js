// Prolog „Der Riss im Bild“ (12.12.2026, docs/GESCHICHTE.md Abschnitt 4): Erwachen im Lichtungshain, Leute kennenlernen,
// der Herzstein, Kiro und Duell 1, die Nacht mit der ersten Erinnerung, Abschied mit Pips. Etwa 45 Minuten.
// Die Besetzung (Lio, Marte, Gundel, Wim) und der Herzstein des Dorfs werden hier gesetzt, nicht vom Stadtplaner:
// so gibt es sie in jeder Welt, egal welche Werkstätten das Dorf bekommen hat.
import { G, UI, questEvent, starterPack, give } from './game.js';
import { R } from './render.js';
import { TS } from './art.js';
import { MOBS, Mob, Npc, NPCLOOK, Txt, Anim, Bits } from './entities.js';
import { QUESTS } from './story.js';
import { citiesNear } from './cities.js';
import { walkable, getB, isWater } from './world.js';
import { heartImg } from './hearts.js';
import { playScene, sceneOn, SPK } from './scene.js';
import { sfx, setMood } from './audio.js';
import { dist } from './util.js';
import { uferDir } from './akt1.js';

SPK.erinnerung = { n: 'Erinnerung', c: '#f3ecdc', look: null, mem: 1 };
SPK.lio = { n: 'Lio', c: '#f08aa8', look: NPCLOOK.kid.slice(0, 2) };
SPK.marte = { n: 'Marte', c: '#d97a4a', look: NPCLOOK.smith.slice(0, 2) };
SPK.gundel = { n: 'Gundel', c: '#e8b04a', look: NPCLOOK.baker.slice(0, 2) };
SPK.wim = { n: 'Wim', c: '#7a9ad9', look: NPCLOOK.guard.slice(0, 2) };

// ------------------------------------------------------------------ Orte
const CAST = [
  ['lio', 'Lio', 'kid', -2, 3], ['marte', 'Marte', 'smith', 6, 2], ['gundel', 'Gundel', 'baker', -5, -1], ['wim', 'Wim', 'guard', 3, -5],
];
const startCity = () => citiesNear(0, 0).find(c => c.start);
const free = (x, y) => walkable(0, x, y) && !G.solidAt(x, y) && !isWater(0, x, y);
export function spotNear(x0, y0, r0 = 0, r1 = 6) {
  for (let r = r0; r <= r1; r++) for (let k = 0; k < Math.max(1, r * 8); k++) { const a = k / Math.max(1, r * 8) * 6.283, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r); if (free(x, y) && !getB(0, x, y)) return [x, y]; }
  return null;
}
// Herzstein: freies Feld am Dorfplatz; Farbfleck: freies Feld am Waldrand, 14–22 Felder vom Wegstein
function places() {
  const sc = startCity(); if (!sc?.wp) return null; const [wx, wy] = sc.wp, F = G.flags;
  if (!F.prHeart) { const p = spotNear(wx - 3, wy + 1, 0, 5); if (p) F.prHeart = p; }
  // Rahmen des Dorfs samt Vierteln: der Farbfleck liegt draußen am Waldrand, 3–12 Felder vor dem Rahmen
  const bx0 = sc.sx0 ?? sc.x0, by0 = sc.sy0 ?? sc.y0, bx1 = bx0 + (sc.sw ?? sc.w), by1 = by0 + (sc.sh ?? sc.h);
  const out = (x, y, m) => x < bx0 - m || x > bx1 + m || y < by0 - m || y > by1 + m;
  if (!F.prSpot) { let best = null, bd = -1;
    for (let r = 8; r <= 48; r += 2) for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, x = Math.round(wx + Math.cos(a) * r), y = Math.round(wy + Math.sin(a) * r); if (!out(x, y, 3) || out(x, y, 12) || !free(x, y) || getB(0, x, y)) continue;
      let trees = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (G.solidAt(x + dx, y + dy)) trees++; const sc2 = trees - r * 0.15; if (trees < 22 && sc2 > bd) { bd = sc2; best = [x, y]; } }
    if (best) { F.prSpot = best; const d = Math.hypot(best[0] - wx, best[1] - wy); for (let t = 0; t <= d; t++) { const x = Math.round(wx + (best[0] - wx) * t / d), y = Math.round(wy + (best[1] - wy) * t / d); if (out(x, y, 1)) { F.prEdge = [x, y]; break; } } } }
  return { wx, wy, heart: F.prHeart, spot: F.prSpot, edge: F.prEdge || F.prSpot };
}

// ------------------------------------------------------------------ Nebenherz (Requisite mit Licht, wird grau, als Figur sortiert)
// Zustand in G.flags[key]: 0 = farbig, 1 = halb grau, 2 = grau. Dorfherz des Lichtungshains: grün, key prHeartSt.
export class HeartProp {
  constructor(x, y, o = {}) { this.x = x + 0.5; this.y = y + 0.6; this.sid = o.sid || 'herz'; this.name = o.name || 'Herzstein'; this.col = o.col || '#8fe06a'; this.key = o.key || 'prHeartSt'; this.role = 'heart'; this.verb = 'Ansehen'; this.t = 0; this.r = 0.4; this.id = -7; }
  update(G, dt) { this.t += dt; }
  draw(g, ox, oy) {
    const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy), st = G.flags[this.key] || 0, drain = this.drain || 0, col = this.col;
    const on = st < 2 && drain < 0.9, im = heartImg(col, on), bob = on ? Math.round(Math.sin(this.t * 2) * 1.5) : 0, L0 = X - 16, T0 = Y - 56;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(L0 + 4, Y - 2, 24, 4);
    g.drawImage(im, 0, 32, 32, 24, L0, T0 + 32, 32, 24);
    g.save(); g.drawImage(im, 0, 0, 32, 32, L0, T0 + bob - (on ? 2 : 0), 32, 32);
    // halb ausgesaugt: graue Hälfte über dem Kristall
    if (st === 1 || (drain > 0 && drain < 0.9)) { const gi = heartImg(col, false), k = st === 1 ? 0.55 : drain; g.drawImage(gi, 0, 0, 32, Math.round(28 * k), L0, T0 + bob - 2, 32, Math.round(28 * k)); }
    g.restore();
    if (on && st === 0) { g.fillStyle = col; for (let i = 0; i < 4; i++) { const a = this.t * 1.4 + i * 1.57, px = Math.round(X + Math.cos(a) * 15), py = Math.round(T0 + 14 + Math.sin(a) * 6 + bob); g.fillRect(px - 1, py - 1, 3, 3); } }
  }
}

// ------------------------------------------------------------------ Der Farbfleck: blockige Farbpfütze am Waldrand (2-px-Punkte), nass glänzend
let SPLASH = null;
function splashImg() {
  if (SPLASH) return SPLASH; const W = 80, H = 48, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const g = c.getContext('2d');
  const blobs = [[31, 24, 16, 0], [51, 20, 11, 1], [57, 32, 8, 2], [16, 31, 9, 1], [42, 36, 7, 0], [69, 25, 4, 2], [9, 18, 4, 2], [38, 10, 6, 1], [72, 12, 3, 0], [24, 41, 3, 2]];
  const PAL = [['#246b2a', '#3fb83a', '#a8f08a'], ['#1b4f9e', '#2f8fff', '#a8dcff'], ['#9a6a0a', '#f5c21a', '#fff0a0']];
  const hsh = (x, y) => { let n = x * 374761 + y * 668265; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967296; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let best = null, bv = 0; for (const [bx, by, r, k] of blobs) { const d = Math.hypot((x - bx) / r, (y - by) / (r * 0.62)); const v = 1 - d + (hsh(x, y) - 0.5) * 0.18; if (v > bv) { bv = v; best = k; } }
    if (best == null) continue; const P = PAL[best]; g.fillStyle = bv < 0.16 ? P[0] : bv > 0.62 && hsh(x + 9, y) > 0.55 ? P[2] : P[1]; g.fillRect(x * 2, y * 2, 2, 2);
  }
  SPLASH = c; return c;
}
class SplashProp {
  // y eine Reihe höher, damit die Pfütze vor allen Figuren auf dem Feld gemalt wird
  constructor(x, y) { this.x = x + 0.5; this.y = y - 0.5; this.t = 0; }
  draw(g, ox, oy) {
    this.t = performance.now() / 1000; const im = splashImg(), X = Math.round(this.x * TS - ox - im.width / 2), Y = Math.round((this.y + 1) * TS - oy - im.height / 2);
    g.drawImage(im, X, Y);
    // nasser Glanz: ein paar weiße Punkte wandern blinkend über die Pfütze
    for (let i = 0; i < 5; i++) { const ph = (this.t * 0.7 + i * 0.37) % 1; if (ph > 0.35) continue; const px = X + 30 + ((i * 37) % 100), py = Y + 20 + ((i * 23) % 50); g.fillStyle = '#ffffff'; g.fillRect(px, py, 2, 2); if (ph < 0.15) { g.fillRect(px - 2, py, 2, 2); g.fillRect(px + 2, py, 2, 2); } }
  }
}

// ------------------------------------------------------------------ Kiro im Duell: stirbt nie, gibt bei einem Drittel Leben auf (flee wird aufgerufen)
export const fleeHit = flee => function (m, dmg, o, G) {
  if (m.fled) return; const d = Math.max(1, Math.round(dmg * (o.crit ? 1.8 : 1)));
  m.hp -= d; m.flash = 0.12; G.fx.push(new Txt(m.x, m.y - 1.3, d, o.crit ? '#ffd34a' : '#ffffff', !!o.crit)); sfx(o.crit ? 'crit' : 'hit'); G.fx.push(new Anim('fx2', 4, m.x, m.y - 0.5, { sc: 0.5, dur: 0.2 }));
  if (o.kb) m.kb = o.kb; UI.bossBar?.(m);
  if (m.hp <= m.max * 0.34) { m.fled = 1; m.hp = Math.max(1, m.hp); setTimeout(() => flee(m), 60); }
};
MOBS.kiro1 = { n: 'Kiro', sheet: 'story_b', idle: 10, walk: 11, anim: 'kiro_anim', beh: 'caster', hp: 95, atk: 6, sc: 0.62, xp: 60, shot: 'void', el: 2, light: '#b6f', solo: 1, drops: [], hit: fleeHit(m => kiroFlees(m)) };
export function startDuel(x, y, kind = 'kiro1', lv = 2) {
  const m = new Mob(kind, x, y, lv); m.anger = true; m.awake = 1; G.mobs.push(m); G.bossStart(m); setMood('boss'); return m;
}
/** Kiro (oder ein anderer Duellgegner) verschwindet: Mob weg, Bossleiste aus, seine Geschosse weg */
export function endDuel(m) {
  const i = G.mobs.indexOf(m); if (i >= 0) G.mobs.splice(i, 1); G.boss = null; UI.bossBar?.(null);
  for (const s of [...G.shots]) if (!s.friendly) G.shots.splice(G.shots.indexOf(s), 1);
}

// ------------------------------------------------------------------ Takt: Besetzung setzen, Szenen auslösen
let tickT = 0, splash = null, hooked = false;
export function storyTick(dt) {
  if (!hooked && G.visibleEnts) { hooked = true; const o = G.visibleEnts; G.visibleEnts = (x0, y0, x1, y1) => { const r = o(x0, y0, x1, y1); if (splash && G.L === 0 && splash.x * TS > x0 && splash.x * TS < x1 && splash.y * TS > y0 && splash.y * TS < y1) r.push(splash); return r; }; }
  if (G.L !== 0 || sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.25;
  const P = places(); if (!P) return; const p = G.player;
  if (P.spot && (!splash || splash.x !== P.spot[0] + 0.5 || splash.y !== P.spot[1] - 0.5)) splash = new SplashProp(P.spot[0], P.spot[1]);
  const near = dist(P.wx, P.wy, p.x, p.y) < 40;
  if (near) {
    for (const [sid, name, role, dx, dy] of CAST) if (!G.npcs.some(n => n.sid === sid)) {
      const at = sid === 'wim' && P.edge ? [P.wx + (P.edge[0] - P.wx) * 0.85, P.wy + (P.edge[1] - P.wy) * 0.85] : [P.wx + dx, P.wy + dy];
      const sp = spotNear(Math.round(at[0]), Math.round(at[1]), 0, 5); if (!sp) continue;
      G.npcs.push(new Npc({ x: sp[0] + 0.5, y: sp[1] + 0.5, civ: 'meadowfolk', role, look: NPCLOOK[role], seed: 3, id2: 'story:' + sid, name, label: name, sid }));
    }
    if (P.heart && !G.npcs.some(n => n.sid === 'herz')) G.npcs.push(new HeartProp(P.heart[0], P.heart[1]));
    const an = ansel(); if (an) an.sid = 'ansel';
  }
  const q = QUESTS[G.qi]; if (!q) return;
  // Ausrufezeichen über der Figur, mit der die Geschichte gerade weitergeht
  for (const n of G.npcs) if (n.sid && OWN.has(n.sid)) n.mark = q.ch === 0 && q.s.talk === n.sid && q.id !== 'pr1' ? '!' : null;
  // Erwachen: sobald die Kapitelkarte zu ist
  if (q.id === 'pr1' && near && ansel()) return wake();
  if (q.id === 'pr14' && P.spot && dist(P.spot[0] + 0.5, P.spot[1] + 0.5, p.x, p.y) < 2.6) return spotScene(P);
  if (q.id === 'pr15' && P.heart && dist(P.heart[0] + 0.5, P.heart[1] + 0.5, p.x, p.y) < 4) return kiroScene(P);
  // Duell: Kiro wieder hinstellen, falls er verschwunden ist (Spieler weggelaufen, gestorben)
  if (q.id === 'pr16' && near && P.heart && !G.mobs.some(m => m.kind === 'kiro1') && dist(P.heart[0], P.heart[1], p.x, p.y) < 14) { const m = startDuel(P.heart[0] + 0.5, P.heart[1] - 1.5); m.awake = 1; }
}
const OWN = new Set(['ansel', 'lio', 'marte', 'gundel', 'wim']);
const ansel = () => G.npcs.find(n => n.role === 'elder' && n.name === 'Ansel');
export const castOf = (...ids) => { const o = {}; for (const id of ids) { const n = G.npcs.find(q => q.sid === id); if (n) o[id] = n; } return o; };
const done = id => () => questEvent('scene', id);
// Figur in Rufweite holen (nicht durch halbe Dörfer laufen lassen)
export function bringNear(n, r = 7) { if (!n) return; const p = G.player; if (dist(n.x, n.y, p.x, p.y) <= r + 1) return; const s = spotNear(p.x, p.y, r - 2, r + 2); if (s) { n.x = s[0] + 0.5; n.y = s[1] + 0.5; } }
export function placeAt(n, x, y) { if (!n) return; const s = spotNear(x, y, 0, 3); if (s) { n.x = s[0] + 0.5; n.y = s[1] + 0.5; n.hx = n.x; n.hy = n.y; } }

// ------------------------------------------------------------------ Gespräche mit der Besetzung
const IDLE = {
  ansel: ['Der Riss ist heute wieder ein Stück breiter. Oder ich werde alt. Beides vielleicht.', 'Lio redet seit gestern nur noch von dir. Ich habe aufgehört mitzuzählen.', 'Der Wegstein summt, wenn du vorbeigehst. Hast du das gemerkt? Ich schon.'],
  lio: ['Weißt du, was ich werde, wenn ich groß bin? [g]Alles.[/g]', 'Opa sagt, ich soll nicht so viel fragen. Warum eigentlich?', 'Hast du schon mal einen Drachen gesehen? Ich auch nicht. Aber bestimmt bald!'],
  marte: ['Steh nicht im Licht. Ich seh die Glut nicht.', 'Gutes Werkzeug hält länger als schlechte Laune. Meistens.', 'Wenn du Erz findest, bring es her. Ich mach dir was draus. Nicht umsonst. Aber fast.'],
  gundel: ['Hast du schon gehört? Nein? Dann erzähl ich es dir. Später. Ich muss erst noch was hören.', 'Brot, Brix! Brot hält Leib und Seele zusammen. Und Butter den Rest.', 'Der nette Herr kommt bestimmt bald wieder. Er hat es versprochen.'],
  wim: ['Alles ruhig. Glaube ich. Ich hab den Überblick.', 'Mein Opa war auch Wache. Er hat nie was gesehen. Ich hoffe, ich auch nicht.', 'Wenn du nachts Geräusche hörst: Das bin ich nicht. Ich schlafe da.'],
};
/** Reden mit Ansel, der Besetzung oder dem Herzstein: true = erledigt (game.js fragt nicht weiter) */
export function storyTalk(n) {
  const q = QUESTS[G.qi], sid = n.sid; if (!sid) return false;
  if (sid === 'herz') { const st = G.flags.prHeartSt || 0; playScene([{ say: 'brix', t: st === 0 ? 'Der Herzstein summt leise. Er ist warm, wie etwas Lebendiges.' : st === 1 ? 'Der Herzstein ist zur Hälfte grau. Das Summen klingt jetzt wie ein Husten.' : 'Der Herzstein ist still.' }]); return true; }
  const S = SCN[q?.id]; if (S && q.s.talk === sid) { S(n); return true; }
  return false;
}
/** eigene Plauderzeile der Besetzung (der normale Dialog mit Handeln/Schmiede bleibt) */
export function idleLine(n) { const L = IDLE[n.sid]; if (!L) return null; n.ik = ((n.ik ?? -1) + 1) % L.length; return L[n.ik].replace(/\[\/?[gsw]\]|\|/g, ''); }

// ------------------------------------------------------------------ Questziele (Pfeil und Minikarte)
export function storyTarget(q) {
  const P = places(); if (!P) return null; const s = q.s;
  if (s.talk && typeof s.talk === 'string') { const n = G.npcs.find(o => o.sid === s.talk); if (n) return { x: n.x, y: n.y, label: n.name }; if (['lio', 'marte', 'gundel', 'wim', 'ansel'].includes(s.talk)) return { x: P.wx + 1.5, y: P.wy + 1.5, label: 'Lichtungshain' }; }
  if (q.id === 'pr14' && P.spot) return { x: P.spot[0] + 0.5, y: P.spot[1] + 0.5, label: 'Der Farbfleck' };
  if ((q.id === 'pr15' || q.id === 'pr16') && P.heart) { const m = G.mobs.find(o => o.kind === 'kiro1'); if (m) return { x: m.x, y: m.y, label: 'Kiro' }; return { x: P.heart[0] + 0.5, y: P.heart[1] + 0.5, label: 'Herzstein' }; }
  return null;
}

// ------------------------------------------------------------------ Szenen
let busy = false;
function run(steps, actors, then, o) { if (busy || sceneOn()) return; busy = true; return playScene(steps, actors, o).then(r => { busy = false; then?.(r); }); }
/** Szene abspielen, danach then(); nie zwei auf einmal (auch für akt1.js) */
export const runScene = (steps, actors, then, o) => { if (o?.force) busy = false; return run(steps, actors, then, o); };
const CAP = 'PROLOG · DER RISS IM BILD';

// Erwachen: Lio entdeckt, dass Brix wach ist, Ansel gibt ihm den Namen
function wake() {
  const A = { ansel: ansel(), ...castOf('lio') }; bringNear(A.lio, 6); bringNear(A.ansel, 9);
  run([
    { do: S => { S.fade = 1; } }, { wait: 0.6 }, { fade: 0 },
    { emote: 'brix', e: '…' }, { wait: 1.1 }, { emote: 'brix', e: '?' }, { wait: 0.6 },
    { emote: 'lio', e: '!' }, { bark: 'lio', t: 'Opa! OPA! Er ist [s]wach![/s]' }, { walk: 'lio', to: 'brix', near: 1.2 },
    { say: 'lio', t: 'Du bist wach! Du hast [g]zwei Tage[/g] geschlafen!| Na gut, einen. Aber einen ganz langen!' },
    { say: 'lio', t: 'Ich bin Lio. [g]Ich[/g] hab dich gefunden! Am Waldrand, in so einem Fleck aus Farbe.| Du warst ganz bunt. Wie ein Bild.' },
    { walk: 'ansel', to: 'brix', near: 1.5 }, { face: 'lio', to: 'ansel' },
    { say: 'ansel', t: 'Lio, lass ihn atmen.| …Na sieh mal einer an. Du bist ja [g]wach[/g].' },
    { say: 'ansel', t: 'Lio hat recht. Ausnahmsweise.| Du lagst am Waldrand, mitten in einem Fleck Farbe.| Nass.| Als hätte jemand gerade erst den Pinsel weggelegt.' },
    { ch: ['Wer bin ich?', 'Farbe …?', '(schweigen)'], key: 'pr1a' },
    { if: ['pr1a', 0], say: 'ansel', t: 'Wenn ich das wüsste, Junge.| Aber du bist hier. Das ist schon mal ein Anfang.' },
    { if: ['pr1a', 1], say: 'ansel', t: 'Blau, Grün, ein bisschen Gold.| Ich hab so was noch nie gesehen. Und ich hab [w]viel[/w] gesehen.' },
    { if: ['pr1a', 1], say: 'lio', t: 'Ich hab mir die Hände bunt gemacht! Es geht nicht ab! Guck!' },
    { if: ['pr1a', 1], emote: 'ansel', e: 'drop' },
    { if: ['pr1a', 2], say: 'ansel', t: 'Schon gut. Reden wird überschätzt.| Mein Hund hat auch nie geredet. Bester Zuhörer, den ich je hatte.' },
    { say: 'ansel', t: 'Weißt du, wie du heißt?' },
    { emote: 'brix', e: '…' }, { say: 'brix', t: 'Ich …| ich weiß es nicht.' },
    { say: 'ansel', t: 'Hm. Einen Namen brauchst du trotzdem.| Ich hatte mal einen Hund, der hieß [g]Brix[/g].| Der hat genauso geguckt.' },
    { say: 'lio', t: 'OPA! Du kannst ihn doch nicht wie den [s]Hund[/s] nennen!' },
    { say: 'ansel', t: 'Das war ein sehr guter Hund, Lio.' },
    { emote: 'brix', e: 'drop' }, { say: 'brix', t: '…[g]Brix[/g].| Na gut.| Brix.' },
    { emote: 'lio', e: '♪' }, { say: 'lio', t: 'Brix! Hallo, Brix! Ich bin immer noch Lio!' },
    { say: 'ansel', t: 'Willkommen im [g]Lichtungshain[/g], Brix. Klein, ruhig, zu viele Hühner.' },
    { say: 'ansel', t: 'Nur seit vorgestern ist es nicht mehr ruhig.| Über dem Wald hängt ein [g]Riss[/g] im Himmel. Als hätte jemand ins Bild gekratzt.' },
    { say: 'ansel', t: 'Die Tiere sind unruhig. Nachts kommen Wesen aus dem Wald, die es früher nicht gab.| Und du kamst genau in der Nacht, als der Riss kam.' },
    { ch: ['Hab ich was damit zu tun?', 'Ich kann helfen.', 'Ich will nach Hause.'], key: 'pr1b' },
    { if: ['pr1b', 0], say: 'ansel', t: 'Das hab ich nicht gesagt.| Ich hab nur gesagt, es war dieselbe Nacht.| Alte Männer reden gern, wenn es ruhig ist. Und noch lieber, wenn es das nicht ist.' },
    { if: ['pr1b', 1], say: 'ansel', t: 'Ha! Kaum wach und will schon anpacken. Das mag ich.' },
    { if: ['pr1b', 2], say: 'ansel', t: 'Das versteh ich. Nur weißt du nicht, wo das ist.| Bis du es weißt, ist hier dein Zuhause. Wenn du magst.' },
    { say: 'ansel', t: 'Hier. Eine Axt und Brot. Mehr hat ein Dorf nicht zu verschenken, aber das gibt es gern.' },
    { do: () => starterPack() }, { wait: 0.6 },
    { say: 'ansel', t: 'Oh. Der Wegstein dort hat dich gerade erkannt.| Komisch. Er erkennt sonst keinen so schnell.' },
    { say: 'ansel', t: 'Sieh dich um. Lern die Leute kennen.| [g]Marte[/g], unsere Schmiedin, flucht seit Tagen, weil ihr keiner Holz bringt. Fang dort an.' },
    { say: 'lio', t: 'Ich zeig dir alles! Wirklich [w]alles[/w]! Auch den Herzstein!' },
    { say: 'ansel', t: 'Den Herzstein heute Abend, Lio. Wie jeden Abend.' },
  ], A, done('pr1'), { cap: CAP });
}

const SCN = {
  pr1: () => wake(),
  // Marte: Holz für die Esse
  pr2: n => run([
    { face: 'marte', to: 'brix' },
    { say: 'marte', t: 'Hm? Du bist der Farbfleck.' },
    { say: 'brix', t: 'Ich heiße Brix.' },
    { say: 'marte', t: 'Wie Ansels Hund? Ha.| Armer Kerl. Also du, nicht der Hund. Der hatte es gut.' },
    { say: 'marte', t: 'Hör zu, Brix. Seit der Riss da oben hängt, traut sich keiner mehr in den Wald.| Und eine kalte Esse ist eine tote Esse.' },
    { say: 'marte', t: 'Bring mir [g]6 Holz[/g]. Stell dich vor einen Baum und schlag mit Ansels Axt zu, bis er fällt.' },
    { ch: ['Mach ich.', 'Warum gehst du nicht selbst?'], key: 'pr2' },
    { if: ['pr2', 0], say: 'marte', t: 'Gut. Keine Fragen. Das mag ich an dir.' },
    { if: ['pr2', 1], say: 'marte', t: 'Weil ich hier stehe und Hufeisen mache, während das halbe Dorf Angst hat.| …Und weil ich auch Angst habe. Zufrieden?' },
    { say: 'marte', t: 'Bleib am Waldrand. Was da drin rumläuft, will ich nicht in meiner Schmiede haben.' },
  ], castOf('marte'), done('pr2')),
  // Marte: zurück mit dem Holz, Werkbank und Spitzhacke
  pr4: n => run([
    { face: 'marte', to: 'brix' },
    { say: 'marte', t: 'Sechs Holz. Und du hast noch alle Finger. Gute Arbeit.' },
    { say: 'marte', t: 'Ich bau dir nichts. Aber ich zeig es dir.| Mach dir eine [g]Werkbank[/g]: Rucksack auf, Herstellen. Und dann eine [g]Holzspitzhacke[/g].' },
    { say: 'marte', t: 'Mit der Hacke kommst du an Stein. Mit Stein kommst du an alles andere. So fängt jeder Schmied an.' },
    { emote: 'marte', e: '…' },
    { say: 'marte', t: 'Mein Vater hat mir das genauso erklärt.| Er hat nur vergessen zu sagen, dass Eisen heiß ist.' },
    { say: 'marte', t: 'Ach, und behalt das Holz. Du brauchst es gleich selbst.| Das war ein Test.' },
    { emote: 'brix', e: '?' },
    { say: 'marte', t: 'Ob du wiederkommst. Die meisten kommen nicht wieder.' },
  ], castOf('marte'), done('pr4')),
  // Gundel: der Ofen und der nette Herr
  pr7: n => run([
    { face: 'gundel', to: 'brix' }, { emote: 'gundel', e: '!' },
    { say: 'gundel', t: 'Oh! Du bist der Neue! Der aus dem Farbfleck! Lio hat es [w]allen[/w] erzählt.| Zweimal.' },
    { say: 'gundel', t: 'Ich bin Gundel. Ich backe, ich höre zu, und ich erzähl es weiter. In der Reihenfolge.' },
    { say: 'gundel', t: 'Mein Ofen hat einen Riss. Nicht so einen wie da oben, einen kleinen. Aber er zieht schlecht.' },
    { say: 'gundel', t: 'Neulich war so ein [g]netter Herr[/g] hier, ein Händler. Graue Taschen, gute Schuhe.| Er hat mir den Ofen geflickt und wollte nicht mal Geld dafür.' },
    { say: 'gundel', t: 'Er hat sogar gefragt, wie meine Katze heißt.| Wer macht denn so was? So ein [g]Netter[/g].' },
    { say: 'gundel', t: 'Und er hat gefragt, ob jemand Neues ins Dorf gekommen ist. Da war ja noch keiner.| Jetzt bist ja du da. Schade. Er hätte dich bestimmt gemocht.' },
    { emote: 'brix', e: '…' },
    { say: 'gundel', t: 'Jedenfalls: Der Flicken hält nicht. Bring mir [g]8 Stein[/g], dann mauer ich ihn neu.| Mit der Spitzhacke geht das. Felsen gibt es am Waldrand genug.' },
  ], castOf('gundel'), done('pr7')),
  pr9: n => run([
    { face: 'gundel', to: 'brix' },
    { say: 'gundel', t: 'Acht Steine! Du bist ja ein Schatz.| Hier, frisches Brot. Noch warm.| Na gut. Lauwarm.' },
    { say: 'gundel', t: 'Und eine Neuigkeit gratis: [g]Wim[/g] steht am Waldrand Wache und zittert wie Pudding.' },
    { say: 'gundel', t: 'Seit der Riss da ist, kommen nachts Wesen aus dem Wald. Vielleicht kannst du ihm helfen.| Sag ihm aber nicht, dass ich Pudding gesagt hab.' },
  ], castOf('gundel'), done('pr9')),
  // Wim: die Wesen am Waldrand
  pr10: n => { const P = places(), sp = P.edge || [P.wx + 12, P.wy], ax = sp[0], ay = sp[1];
    return run([
      { face: 'wim', to: 'brix' }, { emote: 'wim', e: '!' },
      { say: 'wim', t: '[s]Halt![/s] Wer da?| …Ach, du bist es. Der Farbfleck. Ich hätte dich fast umgehauen.| Fast.' },
      { say: 'wim', t: 'Ich bin Wim. Wache. Also, [g]die[/g] Wache. Die einzige.' },
      { do: () => { for (let i = 0; i < 3; i++) { const s = spotNear(ax + i * 1.3, ay + (i % 2), 0, 3); if (s) G.mobs.push(new Mob(i === 1 ? 'zombie' : 'slime', s[0] + 0.5, s[1] + 0.5, 1)); } } },
      { cam: [ax, ay], t: 1.1 },
      { say: 'wim', t: 'Siehst du die da im Gras? Seit drei Nächten kommen die. [g]Moderlinge[/g] und so Glibberzeug.| Jetzt sogar am Tag.' },
      { cam: null, t: 0.8 },
      { say: 'wim', t: 'Ich würd ja hingehen. Aber einer muss hier stehen und, äh, den [g]Überblick[/g] behalten.' },
      { ch: ['Ich mach das.', 'Du hast Angst, oder?'], key: 'pr10' },
      { if: ['pr10', 0], say: 'wim', t: 'Echt? Ich mein: Natürlich. Wollte ich gerade vorschlagen.' },
      { if: ['pr10', 1], say: 'wim', t: 'Ich hab keine … [s]Ja.[/s]| Ja, hab ich. Zufrieden?| Mein Opa sagt, Angst ist nur Vorsicht mit schlechter Laune.' },
      { say: 'wim', t: 'Tipp: Wenn sie zuschlagen, [g]weich aus[/g]. Hab ich nie gemacht, aber es klingt richtig.' },
    ], castOf('wim'), done('pr10')); },
  pr12: n => run([
    { face: 'wim', to: 'brix' },
    { say: 'wim', t: 'Du hast … alle drei? Allein?| Ich hab zugeschaut. Also, ich hab den Überblick behalten. Genau.' },
    { say: 'wim', t: 'Danke, Brix. Ehrlich.| Und sag Marte nichts. Und Gundel erst recht nicht.' },
    { say: 'wim', t: 'Ach, und Lio sucht dich. Er will dir unbedingt was zeigen. Er hüpft schon den ganzen Tag.' },
  ], castOf('wim'), done('pr12')),
  // Lio: „Ich zeig dir, wo du lagst!“
  pr13: n => run([
    { face: 'lio', to: 'brix' }, { emote: 'lio', e: '!' },
    { say: 'lio', t: 'Brix! Endlich! Ich hab [w]überall[/w] gesucht! Sogar unter dem Bett von Gundel!' },
    { say: 'lio', t: 'Komm mit! Ich zeig dir, wo wir dich gefunden haben!| Die Farbe ist immer noch da. Ich hab nachgesehen. Dreimal.' },
    { say: 'lio', t: 'Ich lauf vor! Wer zuerst da ist!' },
    { do: () => { const P = places(), l = G.npcs.find(o => o.sid === 'lio'); if (P?.spot && l) { l.hx = P.spot[0] + 1.5; l.hy = P.spot[1] + 0.5; } } },
  ], castOf('lio'), () => { const P = places(), l = G.npcs.find(o => o.sid === 'lio'); if (P?.spot && l) placeAt(l, P.spot[0] + 1.5, P.spot[1]); questEvent('scene', 'pr13'); }),
};

// Der Farbfleck: die erste Erinnerung blitzt auf
function spotScene(P) {
  const l = G.npcs.find(o => o.sid === 'lio'); if (l && dist(l.x, l.y, G.player.x, G.player.y) > 6) placeAt(l, P.spot[0] + 1.5, P.spot[1]);
  run([
    { emote: 'lio', e: '!' },
    { say: 'lio', t: 'Hier! Genau hier lagst du!| Siehst du? Die Farbe ist immer noch [g]nass[/g]. Seit zwei Tagen!' },
    { say: 'lio', t: 'Farbe wird doch trocken. Oder? Opa sagt, alles wird irgendwann trocken. Sogar Gundels Kuchen.' },
    { walk: 'brix', to: [P.spot[0] + 0.5, P.spot[1] + 0.5], near: 0.4 },
    { emote: 'brix', e: '…' }, { wait: 0.8 },
    { say: 'brix', t: '(Die Farbe ist warm. Sie fühlt sich an wie …| wie etwas, das man vergessen hat.)' },
    { flash: 1 }, { fade: 1 }, { mood: 'nacht' },
    { say: 'erinnerung', t: '[w]Eine Hand.[/w]| Ein Pinsel.| Grün, das wächst, wo es den Boden berührt.' },
    { say: 'erinnerung', t: 'Jemand lacht. Zwei Stimmen.| Eine klingt wie Wasser, eine wie Feuer.' },
    { fade: 0 }, { mood: 'wiese' },
    { emote: 'lio', e: '?' },
    { say: 'lio', t: 'Brix? [s]BRIX![/s]| Du hast so komisch geguckt. Als würdest du schlafen. Im Stehen!' },
    { ch: ['Ich hab eine Hand gesehen.', 'Mir war nur schwindlig.'], key: 'pr14' },
    { if: ['pr14', 0], say: 'lio', t: 'Eine Hand? Wessen Hand?| …Das ist unheimlich. Cool, aber unheimlich.' },
    { if: ['pr14', 1], say: 'lio', t: 'Opa sagt, wenn einem schwindlig ist, soll man Brot essen.| Opa sagt das zu allem.' },
    { say: 'lio', t: 'Oh! Es wird bald dunkel! Heute Abend singen alle am [g]Herzstein[/g]. Das musst du sehen!| Komm zum Dorfplatz!' },
  ], castOf('lio'), () => { const l2 = G.npcs.find(o => o.sid === 'lio'); if (l2) { const Q = places(); placeAt(l2, Q.heart[0] + 1, Q.heart[1] + 2); } questEvent('scene', 'pr14'); }, { cap: CAP });
}

// Abend am Herzstein: Kiro saugt das Herz aus, Duell 1
function kiroScene(P) {
  const [hx, hy] = P.heart, A = { ansel: ansel(), ...castOf('lio', 'marte', 'gundel', 'wim', 'herz') }, H = A.herz;
  run([
    { fade: 1 },
    { do: () => { G.time = Math.floor(G.time) + 19 / 24; placeAt(A.ansel, hx + 0.5, hy + 2); placeAt(A.lio, hx - 1.5, hy + 2); placeAt(A.marte, hx + 2.5, hy + 1); placeAt(A.gundel, hx - 2.5, hy + 0.5); placeAt(A.wim, hx + 2, hy + 3);
      const s = spotNear(hx + 0.5, hy + 3, 1, 3); if (s) { G.player.x = s[0] + 0.5; G.player.y = s[1] + 0.5; } G.player.dir = 'up';
      for (const k of ['ansel', 'lio', 'marte', 'gundel', 'wim']) if (A[k]) A[k].dir = A[k].x < hx + 0.5 ? 1 : -1; } },
    { cam: [hx + 0.5, hy + 0.5], t: 0.1, snap: 1 }, { wait: 0.3 }, { fade: 0 },
    { emote: 'lio', e: '♪' }, { emote: 'gundel', e: '♪' }, { bark: 'gundel', t: '♪ Grün ist der Hain, und hell ist der Stein … ♪' }, { wait: 1.6 },
    { say: 'ansel', t: 'Jeden Abend singen wir dem Herzstein ein Lied. Damit er weiß, dass wir noch da sind.' },
    { say: 'ansel', t: 'Jedes Land hat ein Herz, Brix. Solange es leuchtet, wächst hier alles.| Das hier ist nur ein kleines. Aber es ist [g]unseres[/g].' },
    { say: 'lio', t: 'Und es summt zurück! Hör mal!' },
    { wait: 1.2 },
    { do: () => { H && (H.drain = 0.25); sfx('hurt'); } }, { shake: 0.3 },
    { emote: 'marte', e: '!' }, { say: 'marte', t: 'Ansel. Das Licht.' },
    { do: () => { H && (H.drain = 0.55); } }, { shake: 0.5 },
    { emote: 'ansel', e: '!' }, { emote: 'lio', e: '!' }, { emote: 'wim', e: '!' }, { emote: 'gundel', e: '!' },
    { spawn: 'kiro', look: ['story_b', 10, 11], at: [hx + 0.5, hy - 1.6], name: 'Kiro', dir: -1 }, { pose: 'kiro', i: 1 },
    { do: () => { G.fx.push(new Bits(hx + 0.5, hy - 1, ['#2a2236', '#7c6aa8', '#8fe06a'], 18)); sfx('bolt'); } },
    { stage: 1 },
    { say: 'kiro', big: 1, other: 'ansel', t: '[s]Ha![/s] Singt ruhig weiter.| Das Herz hört euch eh nicht mehr lange zu.' },
    { say: 'ansel', big: 1, other: 'kiro', t: 'Junge … was machst du da? Geh da weg.| [s]Sofort.[/s]' },
    { say: 'kiro', big: 1, other: 'ansel', t: 'Junge? Ich hab einen Namen, alter Mann. [g]Kiro[/g].| Merk ihn dir. Bald kennt ihn jeder.' },
    { say: 'kiro', big: 1, other: 'ansel', t: 'Der Meister braucht Farbe. Und euer kleines Herz hier hat noch ein bisschen.' },
    { stage: 0 }, { emote: 'brix', e: '!' }, { walk: 'brix', to: [hx + 0.5, hy + 1.3], near: 0.4 },
    { stage: 1 },
    { say: 'kiro', big: 1, other: 'brix', t: 'Und wer bist du? Noch so ein Dörfler mit Mistgabel?' },
    { ch: ['Lass das Herz in Ruhe.', 'Wer ist dein Meister?', '(Brix stellt sich vor das Herz)'], key: 'pr15' },
    { if: ['pr15', 0], say: 'kiro', big: 1, other: 'brix', t: 'Oh, ein [g]Held[/g].| Wie [w]süß[/w].' },
    { if: ['pr15', 1], say: 'kiro', big: 1, other: 'brix', t: 'Einer, der mehr für die Welt tut als ihr alle zusammen.| Er hat mich aufgehoben, als mich keiner wollte. Mehr musst du nicht wissen.' },
    { if: ['pr15', 2], say: 'kiro', big: 1, other: 'brix', t: '…Mutig.| Oder dumm. Meistens ist das dasselbe.' },
    { stage: 0 }, { pose: 'kiro', i: 0 }, { emote: 'kiro', e: '…' },
    { say: 'kiro', t: 'Moment. Du … riechst komisch. Nach [g]Farbe[/g].| Nach [g]frischer[/g] Farbe.' },
    { emote: 'kiro', e: '!' }, { pose: 'kiro', i: 1 },
    { say: 'kiro', big: 1, other: 'brix', t: 'Na gut, Farbfleck.| Zeig mal, was du kannst!' },
    { stage: 0 },
  ], A, () => {
    const k = G.npcs.find(o => o.sid === 'kiro'); const x = k ? k.x : hx + 0.5, y = k ? k.y : hy - 1.6; if (k) G.npcs.splice(G.npcs.indexOf(k), 1);
    if (H) H.drain = 0; G.flags.prHeartSt = 1; questEvent('scene', 'pr15'); const m = startDuel(x, y); m.awake = 1;
    UI.toast?.('Duell: Kiro! Weich seinen schwarzen Kugeln aus.');
  }, { cap: CAP });
}
// Kiro gibt auf und flieht lachend
function kiroFlees(m) {
  const P = places(), [hx, hy] = P.heart, A = { ansel: ansel(), ...castOf('lio', 'marte', 'gundel', 'wim', 'herz') }, H = A.herz;
  const at = [m.x, m.y]; endDuel(m); busy = false;
  run([
    { spawn: 'kiro', look: ['story_b', 10, 11], at, name: 'Kiro', dir: G.player.x > at[0] ? 1 : -1 }, { pose: 'kiro', i: 0 },
    { emote: 'kiro', e: 'drop' }, { mood: 'wiese' },
    { say: 'kiro', t: '[s]Au![/s] …Okay. [s]Okay![/s]| Du schlägst zu wie … wie keiner hier.' },
    { say: 'kiro', t: 'Ha!| Ha ha! Das wird dem Meister [g]gefallen[/g]. Ein Farbfleck, der zurückschlägt!' },
    { stage: 1 },
    { say: 'kiro', big: 1, other: 'brix', t: 'Wir sehen uns, [g]Brix[/g].| Ja, ich hab gehört, wie sie dich nennen.| Nächstes Mal bin ich nicht allein. Und nicht so nett.' },
    { stage: 0 },
    { flash: 1 }, { do: () => { const k = G.npcs.find(o => o.sid === 'kiro'); if (k) G.fx.push(new Bits(k.x, k.y - 0.6, ['#2a2236', '#7c6aa8', '#b6f'], 22)); sfx('bolt'); } }, { remove: 'kiro' },
    { wait: 0.8 },
    { emote: 'lio', e: '!' }, { walk: 'ansel', to: [hx + 0.5, hy + 1.2], near: 0.6 },
    { do: () => { G.flags.prHeartSt = 1; if (H) H.drain = 0; } },
    { say: 'ansel', t: 'Er hat nicht alles genommen.| Es leuchtet noch. Ein bisschen.' },
    { say: 'marte', t: 'Ein Kind. Das war ein [g]Kind[/g], Ansel.| Mit einer Kugel voller … was war das?' },
    { say: 'ansel', t: 'Schwarz.| Das war [g]Schwarz[/g].' },
    { say: 'ansel', t: 'Meine Großmutter hat davon erzählt. Von einem Schwarz, das Farbe frisst.| Ich dachte, das sei eine Geschichte für unartige Kinder.' },
    { say: 'wim', t: 'Ich … ich hätte was tun sollen. Ich stand nur da.' },
    { say: 'gundel', t: 'Wir alle, Wim. Wir alle.' },
    { say: 'lio', t: 'Brix hat was getan! Brix hat ihn [w]verhauen[/w]!' },
    { face: 'ansel', to: 'brix' },
    { say: 'ansel', t: 'Ja. Das hat er.| Brix, komm heute Nacht zu mir. Wir müssen reden.' },
  ], A, () => questEvent('kill', 'kiro1', m), { cap: CAP });
}
// Die Nacht bei Ansel, die erste Erinnerung, der Morgen und der Abschied mit Pips
SCN.pr17 = n => {
  const A = { ansel: ansel(), ...castOf('lio') }; bringNear(A.lio, 5);
  run([
    { face: 'ansel', to: 'brix' },
    { say: 'ansel', t: 'Setz dich. Suppe?| Lio hat sie gekocht. Ich würde das Brot nehmen.' },
    { say: 'lio', t: 'OPA!' },
    { say: 'ansel', t: 'Was du vorhin gemacht hast …| Du hast dich vor das Herz gestellt, ohne nachzudenken.' },
    { say: 'ansel', t: 'Weißt du, warum Herzen leuchten, Brix?| Meine Großmutter sagte: weil jemand sie gemalt hat. Mit Liebe.| Und solange sich einer daran erinnert, bleibt die Farbe.' },
    { say: 'ansel', t: 'Es gibt [g]acht große Herzen[/g] in der Welt, sagt die Geschichte. Die Urherzen.| Wenn der Junge für einen Meister Farbe sammelt, dann war unser kleines Herz nur der Anfang.' },
    { ch: ['Ich halte ihn auf.', 'Warum ich?', 'Wer ist dieser Meister?'], key: 'pr17' },
    { if: ['pr17', 0], say: 'ansel', t: 'Ich weiß.| Ich hab es gesehen, als du vor dem Herz standst. Da hab ich es gewusst.' },
    { if: ['pr17', 1], say: 'ansel', t: 'Weil du der Einzige warst, der sich bewegt hat.| Und weil der Wegstein dich erkannt hat. Und weil der Junge dich gerochen hat.| Such dir einen Grund aus.' },
    { if: ['pr17', 2], say: 'ansel', t: 'Ich weiß es nicht.| Aber jemand, der ein Kind schickt, um Farbe zu stehlen, ist kein guter Meister.' },
    { say: 'ansel', t: 'Schlaf jetzt. Morgen sehen wir weiter.' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.6 }, { paint: 0 },
    { say: 'erinnerung', t: '[w]Eine Hand, die malt.[/w]| Erst einen Baum. Dann einen Fluss. Dann zwei Gestalten: eine aus Wasser, eine aus Feuer.' },
    { say: 'erinnerung', t: 'Sie lachen. Sie nennen dich bei einem Namen, den du nicht verstehst.' },
    { say: 'erinnerung', t: 'Und dann läuft [g]Schwarz[/g] über das Bild.| Langsam. Wie Tinte in Wasser.' },
    { do: () => { G.time = Math.floor(G.time) + 1 + 7 / 24; G.day++; G.flags.mem1 = 1; G.flags.prHeartSt = 1; UI.toast?.('Erinnerung im Tagebuch: „Eine Hand, die malt“'); } },
    { paint: null }, { wait: 0.8 }, { mood: 'wiese' }, { fade: 0 },
    { emote: 'brix', e: '!' },
    { say: 'ansel', t: 'Gut geschlafen? Du hast im Schlaf geredet.| Irgendwas von [g]Grün[/g]. Und von Feuer.' },
    { do: () => { if (A.ansel) { A.ansel.look0 = A.ansel.look; A.ansel.look = ['story_d', 8, 9]; } } }, { pose: 'ansel', i: 1 },
    { say: 'ansel', t: 'Das hier ist [g]Pips[/g]. Er bringt meine Briefe.| Er findet jeden, den er einmal gesehen hat. Pips, das ist Brix. Merk ihn dir.' },
    { emote: 'ansel', e: '♪' }, { wait: 0.6 },
    { say: 'ansel', t: 'Der Junge mit der Kugel ist nach [g]' + uferDir() + '[/g] gelaufen, zum Wasser.| Am Ufer liegt der [g]Uferweiler[/g]. Fischer. Laute Leute, gutes Herz.' },
    { say: 'ansel', t: 'Wenn dort auch ein Herz ist, ist der Junge vielleicht schon da.' },
    { say: 'lio', t: 'Darf ich mit?!' }, { say: 'ansel', t: 'Nein.' }, { say: 'lio', t: 'Aber …' }, { say: 'ansel', t: '[s]Nein.[/s]' },
    { emote: 'lio', e: '…' },
    { say: 'lio', t: '…Dann nimm wenigstens die Äpfel. Die hab ich selbst gepflückt.| Na gut, vom Boden aufgehoben. Aber selbst!' },
    { do: () => give('apple', 3) },
    { say: 'ansel', t: 'Pass auf dich auf, Brix.| Und wenn du nicht weiterweißt: Ich schreib dir.' },
    { do: () => { if (A.ansel && A.ansel.look0) A.ansel.look = A.ansel.look0; } },
  ], A, () => { if (A.ansel) A.ansel.pose = null; questEvent('scene', 'pr17'); }, { cap: CAP });
};
