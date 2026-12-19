// Einstellungen des Trailers „Alpha 1.0“ (Welt „Mondwasser“ im Testfenster). Bildzahlen passen auf die Takte der Musik
// (tools/trailer_musik.py: Takt = 75 Bilder bei 30 fps, Takt 26 ritardando = 86 Bilder, danach Nachhall).
import * as T from './trailer_rec.js';
import { HEROES } from '../js/entities.js';
import { getB, structAt } from '../js/world.js';
import { OBJ } from '../js/data.js';

const { G } = T;
const H = h => { G.time = Math.floor(G.time) + h / 24; };
const at = (L, x, y, h, hide = true) => { H(h); T.travel(L, x + 0.5, y + 0.5); T.hideHero(hide); G.mobs.length = 0; G.fx.length = 0; G.shots.length = 0; G.event = null; };
const near = (kind, n, cx, cy, r = 4, lv = 3) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random(), d = r * (0.4 + Math.random() * 0.6); G.spawnMob(kind, cx + Math.cos(a) * d, cy + Math.sin(a) * d, lv); } };
const pan = (dx, dy) => i => { G.player.x += dx; G.player.y += dy; };
export function party() {
  for (const id of ['brix', 'mira', 'volt', 'fern']) if (!G.party.some(p => p.id === id)) { const def = HEROES.find(h => h.id === id); G.party.push({ id, def, hp: 999, en: 100, cdE: 0 }); }
  G.lv = Math.max(G.lv || 1, 18);
}
const hero = id => { const i = G.party.findIndex(p => p.id === id); if (i >= 0) G.act = i; };
const charge = () => { for (const P of G.party) { P.en = 100; P.cdE = 0; } };
const cap = (line, sub, a = 12, b) => (g, i, n) => T.caption(g, T.env(i, a, b ?? n - 10, 14, 12), line, sub);
const fadeIn = (k = 24) => (g, i) => T.black(g, 1 - i / k);
const fadeOut = (n, k = 24) => (g, i) => T.black(g, (i - (n - k)) / k);
const flashAt = (k = 10, col) => (g, i) => T.flash(g, 0.85 * (1 - i / k), col);
const over = (...fs) => (g, i, n) => { for (const f of fs) f(g, i, n); };

export function build(B) { // B: Fundorte (Biome, Höhle, Stadt, Herz)
  const S = [];
  const add = (f, o) => { const s = { f, ...o }; const ov = s.over; s.over = ov ? (g, i) => ov(g, i, f) : null; S.push(s); };
  // 1  Takt 1–2: Morgen über der Blumenwiese
  add(150, { setup() { party(); at(0, B.flowers.x, B.flowers.y, 6.4); near('butterfly', 5, G.player.x + 4, G.player.y, 6); near('bee', 3, G.player.x + 6, G.player.y + 1, 4); },
    step: pan(0.028, 0), over: over(fadeIn(40), cap('Die Welt wurde gemalt …', null, 30)) });
  // 2  Takt 3–4: Nacht im Geisterwald – der Riss
  add(150, { setup() { at(0, B.mystic.x, B.mystic.y, 23.2); near('firefly', 8, G.player.x + 3, G.player.y, 6); },
    step: pan(-0.02, -0.004), over: over(fadeIn(12), cap('… doch durch das Bild zieht ein Riss.', null, 16)) });
  // 3  Takt 5–6: die Helden ziehen los, Pferdeherde
  add(150, { setup() { at(0, B.meadow.x, B.meadow.y, 9.5, false); hero('brix'); near('horse', 4, G.player.x + 7, G.player.y - 2, 3); near('deer', 3, G.player.x + 10, G.player.y + 2, 3); },
    step(i) { T.input(0.62, 0.05); }, over: cap('Erkunde eine endlose, gemalte Welt', 'BlockCraft: A Pocket Adventure', 10) });
  // 4  Takt 7–8: Dorf mit Bewohnern
  add(150, { setup() { at(0, B.city.x - 8, B.city.y, 11); }, step: pan(0.035, 0.008), over: cap('Lebendige Dörfer voller Bewohner', null, 10) });
  // 5  Takt 9–10: Biome im Wechsel
  const bio = [['taiga', 12, 'Nadelwälder'], ['desert', 13, 'Wüsten'], ['cherry2', 15, 'Kirschhaine'], ['basalt', 17, 'Basaltland']];
  bio.forEach(([k, h, n], j) => add(j % 2 ? 37 : 38, { setup() { at(0, B[k].x, B[k].y, h); }, step: pan(j % 2 ? -0.03 : 0.03, 0.01), pre: 30,
    over: (g, i) => T.caption(g, Math.min(1, i / 5, (36 - i) / 5), n, '21 Biome') }));
  // 6  Takt 11–12: Höhle mit Kristalllicht
  add(150, { setup() { at(B.cave.L, B.cave.x, B.cave.y, 12); near('bat', 3, G.player.x + 3, G.player.y - 2, 3, 6); }, step: pan(0.026, -0.006), over: cap('Tiefe Höhlen voller Kristalle', null, 10) });
  // 7  Takt 13 (Becken): Kampf – Brix
  // Gegner direkt setzen (ohne Gruppen-/Ruhe-Regeln), zäh genug, dass sie im Bild bleiben, bis die Einstellung endet
  const foes = (list, cx, cy) => { for (const [k, dx, dy] of list) { const m = new T.Mob(k, cx + dx, cy + dy, 14); m.anger = true; G.mobs.push(m); } };
  const tough = (i, n) => { for (const m of G.mobs) if (!m.boss && i < n - 12) m.hp = Math.max(m.hp, m.max * 0.35); };
  add(75, { setup() { at(0, B.meadow.x + 14, B.meadow.y + 6, 22.3, false); party(); hero('brix'); charge(); foes([['zombie', 1.6, -0.4], ['zombie', 2.2, 0.8], ['skeleton', 3.2, -1.2], ['zombie', -1.8, 0.6], ['spider', -2.4, -0.8]], G.player.x, G.player.y); }, pre: 14,
    step(i, n) { T.input(0, 0); if (i === 0 || i === 44) { G.player.dir = 'right'; G.player.fx = 1; charge(); T.skill(); } if (i === 20 || i === 30) T.attack?.(); tough(i, 75); }, over: flashAt(8) });
  // 8  Takt 14: Ulti – Volt
  add(75, { setup() { hero('volt'); charge(); foes([['zombie', 1.5, 1], ['zombie', -1.5, 1.2], ['skeleton', 2.6, -1], ['spider', -2.6, -0.6], ['zombie', 0.4, 2.2]], G.player.x, G.player.y); }, pre: 4,
    step(i) { tough(i, 75); if (i === 4) { charge(); T.ult(); } }, over: over((g, i) => T.flash(g, i >= 4 && i < 12 ? 0.5 * (1 - (i - 4) / 8) : 0, '#cfe8ff'), cap('Vier Helden, vier Elemente', null, 20)) });
  // 9  Takt 15: Mira – Welle
  add(75, { setup() { hero('mira'); charge(); foes([['slime', 2.5, 0], ['slime', 3.6, 0.5], ['zombie', 4.6, -0.4], ['slime', 5.6, 0.3]], G.player.x, G.player.y); }, pre: 4,
    step(i) { tough(i, 60); if (i === 2) { G.player.dir = 'right'; G.player.fx = 1; charge(); T.ult(); } if (i === 40) { charge(); T.skill(); } }, over: (g, i) => T.flash(g, i >= 2 && i < 10 ? 0.45 * (1 - (i - 2) / 8) : 0, '#bfe6ff') });
  // 10 Takt 16 (Paukenwirbel): ein Wächter erwacht
  add(75, { setup() { const { x, y } = B.boss; at(0, x, y + 5, 21, false); hero('fern'); G.mobs.push(new T.Mob(B.boss.kind, x + 0.5, y + 0.5, 12, { home: 'trailer' })); }, pre: 10,
    step(i) { T.input(0, i < 30 ? -0.4 : 0); }, over: cap('Mächtige Wächter', null, 8, 70) });
  // 11 Takt 17 (Becken): Bosskampf mit Ulti
  add(75, { pre: 0, step(i) { const b = G.mobs.find(m => m.boss); if (b) b.hp = Math.max(b.hp, b.max * 0.5); if (i === 0) { hero('brix'); charge(); T.ult(); } if (i === 30) { charge(); T.skill(); } if (i === 50) { hero('volt'); charge(); T.ult(); } },
    over: over(flashAt(10), (g, i) => T.flash(g, i >= 50 && i < 58 ? 0.5 * (1 - (i - 50) / 8) : 0, '#cfe8ff')) });
  // 12 Takt 18: Sternenmeer
  add(75, { setup() { at(100, 0, 1, 12); T.realmArrive(100); T.hideHero(true); }, step: pan(0.03, -0.01), pre: 30, over: over(flashAt(6, '#e8e0ff'), cap('Vier Dimensionen', 'Sternenmeer', 6)) });
  // 13 Takt 19: Flutenreich, Glutreich
  add(38, { setup() { at(101, 0, 1, 12); T.realmArrive(101); T.hideHero(true); }, step: pan(-0.03, 0.01), pre: 30, over: (g, i) => T.caption(g, Math.min(1, i / 4, (37 - i) / 4), 'Vier Dimensionen', 'Flutenreich') });
  add(37, { setup() { at(102, 0, 1, 12); T.realmArrive(102); T.hideHero(true); }, step: pan(0.03, 0.01), pre: 30, over: (g, i) => T.caption(g, Math.min(1, i / 4, (36 - i) / 4), 'Vier Dimensionen', 'Glutreich') });
  // 14 Takt 20: ein Herz wird geheilt – die Farbe kehrt zurück
  add(75, { setup() { const h = B.heart; at(0, h.hx, h.hy + 3, 17.5, false); hero('fern'); G.flags['hguard:' + h.id] = 1; G.puz[h.id] = { prog: 0, solved: 1 }; }, pre: 20,
    step(i) { if (i === 8) { const h = B.heart; G.player.x = h.hx + 0.5; G.player.y = h.hy + 1.5; T.interact({ kind: 'obj', b: getB(0, h.hx, h.hy), x: h.hx, y: h.hy }); G.dlg = null; const D = document.querySelector('#dialog'); if (D) { D.className = ''; D.innerHTML = ''; } } },
    over: over((g, i) => T.flash(g, i >= 8 && i < 20 ? 0.6 * (1 - (i - 8) / 12) : 0, '#fff4c0'), cap('Bring die Farbe zurück', null, 16, 72)) });
  // 15 Takt 21–22: Titel
  add(150, { setup() { at(0, B.flowers.x, B.flowers.y, 18.4); }, pre: 2, step() {},
    over: (g, i) => { T.keyart(g, 1, 1.0 + i * 0.0004); T.black(g, 0.25); T.flash(g, 1 - i / 14); T.logo(g, Math.min(1, i / 6), 1 + Math.max(0, 0.12 - i * 0.01), i > 60 ? null : null);
      if (i > 70) T.caption(g, Math.min(1, (i - 70) / 14), 'Ein BlockCraft-Ableger', null); } });
  // (Takt 23–26 der Musik werden im Schnitt herausgenommen: nach dem Titel kommt direkt der Schlussakzent.)
  // 16 Takt 27: „ALPHA 1.0“ landet auf demselben Titelbild
  add(75, { setup() {}, pre: 0, step() {},
    over: (g, i) => { T.keyart(g, 1, 1.06 + i * 0.0003); T.black(g, 0.25); T.logo(g, 1, 1); T.caption(g, 1, 'Ein BlockCraft-Ableger', null); const k = Math.min(1, i / 5); T.stamp(g, k, 'ALPHA 1.0', 1.7 - 0.7 * k); T.flash(g, i < 3 ? 0.9 : 0.9 * Math.max(0, 1 - (i - 3) / 10)); } });
  // 17 Takt 28 + Nachhall: halten, „Jetzt für Android“, ausblenden
  add(165, { setup() {}, pre: 0, step() {},
    over: (g, i) => { T.keyart(g, 1, 1.0825 + i * 0.0002); T.black(g, 0.25); T.logo(g, 1, 1); T.stamp(g, 1, 'ALPHA 1.0', 1); const a = Math.min(1, i / 16); T.caption(g, 1 - a, 'Ein BlockCraft-Ableger', null); T.caption(g, a, 'Jetzt für Android', 'Ein BlockCraft-Ableger'); T.black(g, (i - 115) / 50); } });
  return S;
}
export const total = S => S.reduce((a, s) => a + s.f, 0);
