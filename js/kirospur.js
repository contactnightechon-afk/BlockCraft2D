// Kiros Spur (14.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 4, Variante B: nur die Seiten + Szene am Grab) für „BlockCraft: A Pocket Adventure“.
// Acht Seiten aus einem Kinderheft. Nach Kult-Kämpfen in Akt II und III (die Gruppen unten) liegt dort, wo die letzte Kutte fiel, ein Blatt im Gras.
// Die Seiten kommen immer der Reihe nach (Kinderschrift, die erwachsener wird), egal wo man sie findet. Lesen im Tagebuch („Ein Kinderheft“,
// ab Akt III Kapitel 3 „Kiros Heft“). Am Grab (Epilog x2) liest Mira die letzte Seite vor, wenn man alle acht hat (kpGrave).
// Zustand in G.flags.kp*: kpT (Gruppe hat schon eine Seite gegeben), kpD (abgelegte Seiten: Ort und Ebene), kpG (aufgehoben).
import { G, UI, gainXp } from './game.js';
import { QUESTS } from './story.js';
import { sheetCell, TS } from './art.js';
import { sceneOn, SPK, freeBark } from './scene.js';
import { sfx } from './audio.js';
import { dist } from './util.js';
import { runScene } from './prolog.js';

SPK.heft = { n: 'Ein Blatt aus einem Heft', c: '#d8c8a0', look: null };

const F = () => G.flags;
// Kampfgruppen mit Kutten: Akt II Gefährten-Geschichten (gv Schmiedin, gm Akten, gf Arbeitslager), Akt III (mira am See, fern im Kultlager),
// Kultfestung (kfG Vorhof, kfJ Zellen, kfBA–kfBC Pumpenbuchten unter der Erde)
const TAGS = new Set(['gv', 'gm', 'gf', 'mira', 'fern', 'kfG', 'kfJ', 'kfBA', 'kfBB', 'kfBC']);
const tagOf = m => m.gf || m.a3 || m.kf || null;
export const PAGES = [
  'HOITE HAT DER MEISTER MEINEN NAMEN GESAKT. ER IST NETT. ES GIBT BROT. ES RICHT NACH NIX ABER ES MACHT SATT.| Ich hab keinen Frosch gefunden. Hier gibt es keine Frösche.',
  'Wir sollen den alten Namen nicht mehr sagen. Ich sag ihn abends ganz leise ins Kissen. Buchstabe für Buchstabe.| Damit er nicht wegläuft.',
  'Der Meister sagt, ich hab keine Familie. Ich hab gesagt, ich hab eine Schwester. Er hat gelächelt und gesagt: [g]Hattest.[/g]| Ich hab drei Tage nichts gesagt. Dann hab ich wieder geredet, weil es Pudding gab.',
  'Heute Knoten geübt. Einmal rum, durch, zurück. Ich mach ihn falsch herum, so wie früher zu Hause. Der Lehrer sagt: falsch.| Ich weiß. Er ist trotzdem meiner.',
  'Ich hab jetzt einen neuen Namen. Der Meister sagt, es ist ein guter Name. Er hat ihn wieder falsch gesagt. Mit zu viel i.| Ich hab ihn nicht verbessert. Den Meister verbessert man nicht.',
  'Wir waren in einem Dorf. Ich hab Farbe aus einem Brunnen geholt, mit dem Schlauch. Ein Mädchen hat mich angesehen, als wär ich ein Gewitter.| Ich hab heute Nacht nicht geschlafen. Ich schreib das nur auf, damit es irgendwo steht.',
  'Der Meister sagt, der bunte Junge ist an allem schuld. Ich soll ihn finden. Ich hab ihn gesehen.| Er hat Farbe an der Wange und lacht wie einer, der nicht weiß, dass man das nicht darf.',
  'Wenn das hier jemand findet: Ich hatte eine Schwester. Sie hat laut gelacht.| Ich weiß ihren Namen nicht mehr. Ich weiß nur noch, wie man ihren Knoten bindet. Falsch herum. Damit sie nicht verloren geht.',
];
const AGE = ['ganz große, schiefe Buchstaben', 'Kinderschrift', 'Kinderschrift, sorgfältiger', 'Kinderschrift mit einem Knoten am Rand gemalt', 'ordentliche Schrift', 'schnelle Schrift, verwischt', 'schmale, harte Schrift', 'saubere Schrift, wie abgeschrieben'];
export const kpCount = () => Object.keys(F().kpG || {}).length;
export const kpAll = () => kpCount() >= PAGES.length;
// Ab Akt III „Die Gefährten“ (b6) weiß Mira, dass Kiro ihr Bruder Taro ist: dann heißt das Heft „Kiros Heft“
const kiroKnown = () => { const i = QUESTS.findIndex(q => q.id === 'b6'); return i >= 0 && G.qi >= i; };

// Ein Blatt im Gras (Pixel-Bild aus sp_items 5, blockig wippend, ein paar Funken)
class Page {
  constructor(i, d) { this.i = i; this.x = d.x; this.y = d.y; this.L = d.L; this.t = 0; }
  update(dt) { this.t += dt; const f = F(); return G.L === this.L && !!f.kpD?.[this.i] && !(f.kpG || {})[this.i]; }
  draw(g, ox, oy) {
    const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy), b = Math.round(Math.sin(this.t * 3) * 2), c = sheetCell('sp_items', 5);
    g.fillStyle = 'rgba(20,14,40,.25)'; g.fillRect(X - 8, Y + 2, 16, 3);
    if (c) g.drawImage(c.im, c.sx, c.sy, 32, 32, X - 12, Y - 22 + b, 24, 24); else { g.fillStyle = '#f3ecdc'; g.fillRect(X - 7, Y - 18 + b, 14, 16); }
    const k = Math.floor(this.t * 4) % 4; g.fillStyle = '#fff6c8'; g.fillRect(X - 12 + k * 6, Y - 26 + ((k * 7) % 10), 2, 2); g.fillRect(X + 10 - k * 5, Y - 14 - ((k * 5) % 8), 2, 2);
  }
}
const live = i => G.fx.some(o => o instanceof Page && o.i === i);

let seen = {}, tickT = 0;
export function kpTick(dt) {
  if ((tickT -= dt) > 0) return; tickT = 0.3;
  const f = F(), p = G.player, now = {};
  for (const m of G.mobs) { const t = tagOf(m); if (!t || !TAGS.has(t) || m.dead || m.hp <= 0) continue; const o = (now[t] ||= { n: 0 }); o.n++; o.x = m.x; o.y = m.y; o.L = G.L; }
  // Eine Gruppe ist ganz gefallen (nicht bloß zurückgelassen): dort liegt die nächste Seite
  for (const t of Object.keys(seen)) {
    if (now[t]) continue; const s = seen[t];
    if (!(f.kpT || {})[t] && s.L === G.L && dist(s.x, s.y, p.x, p.y) < 30 && (f.kpD || []).length < PAGES.length) drop(t, s);
    delete seen[t];
  }
  for (const t of Object.keys(now)) seen[t] = now[t];
  // Abgelegte Seiten wieder ins Bild holen (nach Reisen und Laden) und aufheben
  (f.kpD || []).forEach((d, i) => {
    if (!d || (f.kpG || {})[i] || d.L !== G.L) return;
    if (!live(i) && dist(d.x, d.y, p.x, p.y) < 40) G.fx.push(new Page(i, d));
    if (dist(d.x, d.y, p.x, p.y) < 1.1 && !sceneOn() && !G.dlg && !G.panel && !G.mobs.some(m => !m.dead && m.anger && dist(m.x, m.y, p.x, p.y) < 7)) take(i);
  });
}
function drop(t, s) {
  const f = F(), D = (f.kpD ||= []), i = D.length; if (i >= PAGES.length || (f.kpT || {})[t]) return; (f.kpT ||= {})[t] = 1;
  D.push({ x: Math.round(s.x * 2) / 2, y: Math.round(s.y * 2) / 2, L: s.L }); G.fx.push(new Page(i, D[i]));
  freeBark('brix', i ? '(Da liegt wieder ein Blatt.)' : '(Da, wo die Kutte stand, liegt ein Blatt Papier.)', 3.2);
}
function take(i) {
  const f = F(); (f.kpG ||= {})[i] = 1; sfx('ding'); gainXp(60);
  const first = kpCount() === 1, all = kpAll();
  runScene([
    ...(first ? [{ say: 'brix', t: '(Ein Blatt aus einem Schulheft. Liniert, eingerissen, schon oft gefaltet. Kein Name drauf.)' }] : []),
    { say: 'brix', t: '(Seite ' + (i + 1) + '. ' + AGE[i] + '.)' },
    { say: 'heft', t: PAGES[i] },
    ...(first ? [{ say: 'mira', t: 'Ein Kind hat das geschrieben. Ein Kind beim Kult.| Heb es auf, Brix. Irgendwer sollte es aufheben.' }] : []),
    ...(i === 3 ? (kiroKnown() ? [{ say: 'mira', t: 'Falsch herum.| So hat ihn nur einer gebunden.' }, { say: 'brix', t: '(Mira liest die Seite zweimal. Dann faltet sie sie sehr klein und gibt sie Brix zurück.)' }]
      : [{ say: 'brix', t: '(Mira liest die Seite zweimal. Dann gibt sie sie zurück und sagt nichts. Sie sagt den ganzen Abend nichts.)' }]) : []),
    ...(all ? [{ say: 'brix', t: '(Acht Seiten. Ein ganzes Heft, von den ersten schiefen Buchstaben bis zu den letzten geraden. Brix legt sie zusammen und trägt sie bei sich.)' }] : []),
  ], {}, null, { cap: kiroKnown() ? 'KIROS HEFT' : 'EIN KINDERHEFT' });
  UI.toast?.((kiroKnown() ? 'Kiros Heft' : 'Ein Kinderheft') + ': Seite ' + (i + 1) + ' (' + kpCount() + '/8 im Tagebuch)');
}

// ------------------------------------------------------------------ Tagebuch-Reiter „Kiros Heft“
const E = (tag, css, html) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; };
const fmt = s => s.replace(/\[g\](.+?)\[\/g\]/g, '<b>$1</b>').replace(/\|/g, ' ');
export const kiroTitle = () => kiroKnown() ? 'Kiros Heft' : 'Ein Kinderheft';
export function kiroTab(body) {
  const f = F(); body.append(E('div', 'margin:2px 0 8px;color:#cfc8b8;font-size:12px', 'Gefundene Seiten: <b style="color:#ffd34a">' + kpCount() + '</b> / 8' + (kpCount() < 8 ? ' · weitere liegen dort, wo Kutten gekämpft haben' : '')));
  PAGES.forEach((t, i) => {
    const ok = (f.kpG || {})[i];
    const d = E('div', 'margin:0 auto 8px;max-width:520px;padding:10px 12px 10px 28px;border-radius:4px;position:relative;transform:rotate(' + [-0.6, 0.5, -0.3, 0.7, -0.5, 0.3, -0.7, 0.4][i] + 'deg);' +
      (ok ? 'background:repeating-linear-gradient(#f6efdc 0 17px,#c8d4e8 17px 18px);color:#2a2a4a;box-shadow:0 2px 0 #0005' : 'background:#e8dfc933;color:#cfc8b8;border:1px dashed #cfc8b866'));
    d.append(E('i', 'position:absolute;left:16px;top:0;bottom:0;width:1px;background:#e07a7a'));
    d.append(E('div', 'font-size:10px;opacity:.7;margin-bottom:3px', 'Seite ' + (i + 1) + (ok ? ' · ' + AGE[i] : '')));
    d.append(E('div', 'font-size:13px;line-height:18px;' + (i < 2 ? 'letter-spacing:.5px' : ''), ok ? fmt(t) : '···'));
    body.append(d);
  });
}

// ------------------------------------------------------------------ Am Grab (Epilog x2)
export function kpGrave() {
  const n = kpCount(); if (!n) return [];
  if (n < PAGES.length) return [
    { say: 'mira', t: 'Brix. Die Seiten aus seinem Heft. Du hast sie noch.' },
    { say: 'brix', t: '(Brix gibt ihr die ' + n + ' Blätter. Mira legt sie unter den Knoten am Kreuz. Die anderen liegen noch irgendwo, in einem Lager, im Gras.)' },
  ];
  return [
    { say: 'mira', t: 'Brix. Die Seiten aus seinem Heft. Alle acht.' },
    { say: 'brix', t: '(Brix gibt sie ihr. Sie sind weich geworden vom Tragen. Mira blättert, bis zur letzten. Sie liest laut. Ihre Stimme ist ganz ruhig.)' },
    { say: 'mira', t: '„Wenn das hier jemand findet: Ich hatte eine Schwester. Sie hat laut gelacht.“' },
    { say: 'mira', t: '„Ich weiß ihren Namen nicht mehr. Ich weiß nur noch, wie man ihren Knoten bindet. Falsch herum. Damit sie nicht verloren geht.“' },
    { say: 'brix', t: '(Mira faltet das Blatt. Einmal rum, durch, zurück. Falsch herum. Sie steckt es unter den hellblauen Knoten am Kreuz.)' },
    { say: 'mira', t: 'Mira.| Ich heiß Mira, du Idiot. Jetzt weißt du’s.' },
    { say: 'brix', t: '(Und dann lacht sie. Laut. So laut, wie er es aufgeschrieben hat.)' },
  ];
}
// Für Tests in der Konsole
export const KP = { PAGES, drop: (t, s) => drop(t, s), take: i => take(i), seen: () => seen };
