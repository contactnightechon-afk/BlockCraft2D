// ---------- Wasserreich 2.0 „Perlküste bei Ebbe“ (Ebene 101) ----------
// Konzeptblatt Dimensionen (17.12.2026): Variante A. Gelände je Welt aus dem Seed (kein festes Bild): große Inseln im türkisen Flachmeer,
// darin Lagunen mit Sandbänken, und fünf Gegenden, die weich ineinander übergehen:
//   Perlstrand (Muschelsand, Seesterne, einzelne Korallenbäume) · Korallengarten (Perlerde, dichte Korallenbäume und -büsche)
//   Perlmuttfeld (Perlmutt und Perlfels, Splitter, Perllaternen, Riesenmuscheln) · Tangwiese (Tang, Anemonen, Seeigel)
//   Watt (nasser Sand am Meer: Gezeitentümpel, Blaslöcher, Muscheln)
// Riffterrassen: Plateaus aus Riffstein (Höhe 1–2) mit Becken obenauf; wo ein Becken an die Südkante stößt, fällt ein Wasserfall.
// Böden: Kacheln aus aqua3 (data.js WRFLOOR), Pflanzen und Objekte: ChatGPT-Bögen wr_baeume / wr_flora / wr_objekte.
import { hash, fbm } from './util.js';
import { DECO, DB, K } from './data.js';
import { MOBS } from './entities.js';
import { setIcon, sheetCell, mk } from './art.js';

export const WR = 101;
const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];

/** Felder eines Chunks. ctx = { s, ID, RF, CS, ax, ay } (RF aus realms.js realmField: bump/link/near/away) */
export function genWasser(c, ctx) {
  const { s, ID, RF, CS } = ctx, x0 = c.cx * CS, y0 = c.cy * CS;
  const land0 = (x, y) => fbm(x / 34, y / 34, s, 4) + 0.16 + Math.max(0, 1 - Math.hypot(x, y) / 14) * 0.9 + RF.bump(x, y) * 0.8;
  const isLand = (x, y) => { const n = land0(x, y); if (n < 0) return RF.link(x, y) ? 1 : 0; // Sandbänke tragen die Pfade übers Meer
    if (!RF.link(x, y) && RF.away(x, y, 2) && fbm(x / 15, y / 15, s + 30, 3) > 0.3 && n > 0.12) return 0; // Lagune
    return 1; };
  const ter = (x, y) => { if (!RF.away(x, y, 4)) return 0; const t = fbm(x / 28, y / 28, s + 50, 3) + (land0(x, y) - 0.35) * 0.4; return t > 0.36 ? 2 : t > 0.2 ? 1 : 0; };
  // Riffterrassen auf einem groben Raster (Blöcke MW×MH Felder): gerade, ruhige Wände statt ausgefranster Rauschkanten.
  // Ein Block wird Terrasse, wenn er ganz auf festem Land liegt (Ecken + Mitte, keine Sandbank-Pfade, Abstand zu Schreinen);
  // benachbarte Blöcke unterscheiden sich höchstens um eine Stufe. Lagunenlöcher innerhalb einer Terrasse werden aufgefüllt.
  const MW = 6, MH = 4, MR = new Map(), MLv = new Map(), MP = new Map(), HB = new Map(), HM = new Map(), key = (x, y) => x * 131072 + y;
  const mRaw = (mx, my) => { const k = key(mx, my); let v = MR.get(k); if (v !== undefined) return v; v = 0; const ax = mx * MW, ay = my * MH, cx = ax + (MW >> 1), cy = ay + (MH >> 1);
    if (RF.away(cx, cy, MW) && [[ax, ay], [ax + MW - 1, ay], [ax, ay + MH - 1], [ax + MW - 1, ay + MH - 1], [cx, cy]].every(([px, py]) => land0(px, py) > 0.05 && !RF.link(px, py))) v = ter(cx, cy);
    MR.set(k, v); return v; };
  const mLev = (mx, my) => { const k = key(mx, my); let v = MLv.get(k); if (v === undefined) { v = Math.min(mRaw(mx, my), 1 + Math.min(mRaw(mx + 1, my), mRaw(mx - 1, my), mRaw(mx, my + 1), mRaw(mx, my - 1))); MLv.set(k, v); } return v; };
  // Natürlichere Kanten: das Raster wird leicht verschoben – senkrecht je Abschnitt von 3 Spalten (Wände bleiben mindestens 3 Felder lang,
  // keine einzelnen Wandstummel), waagerecht je 2 Zeilen. Dazu werden Außenecken abgerundet.
  const cl1 = v => Math.max(-1, Math.min(1, Math.round(v)));
  const dY = sg => cl1(fbm(sg * 0.55, 3.7, s + 71, 1) * 2.6), dX = rw => cl1(fbm(5.3, rw * 0.6, s + 72, 1) * 2.6);
  const pos = (x, y) => { const wx = x + dX(Math.floor(y / 2)), wy = y + dY(Math.floor(x / 3)), mx = Math.floor(wx / MW), my = Math.floor(wy / MH); return [mx, my, wx - mx * MW, wy - my * MH]; };
  const terAt = (x, y) => { const [mx, my, lx, ly] = pos(x, y), h = mLev(mx, my); if (!h) return 0;
    const sx = lx === 0 ? -1 : lx === MW - 1 ? 1 : 0, sy = ly === 0 ? -1 : ly === MH - 1 ? 1 : 0;
    return sx && sy && mLev(mx + sx, my) < h && mLev(mx, my + sy) < h && mLev(mx + sx, my + sy) < h ? h - 1 : h; };
  const landAt = (x, y) => isLand(x, y) || terAt(x, y) > 0;
  // Wasser auf den Terrassen: (1) Quelle – kleiner Teich hinten, ein 2 Felder breiter Bach läuft nach vorn über die Kante (Wasserfall)
  // in ein Auffangbecken auf der Stufe darunter; nur wo die Terrasse genau eine Stufe abfällt. (2) Selten ein stilles Becken mitten im Block.
  const mWater = (mx, my) => { const k = key(mx, my); let v = MP.get(k); if (v !== undefined) return v; const h = mLev(mx, my); v = 0;
    if (h && mLev(mx, my + 1) === h - 1 && hash(mx, my, s + 63) < 0.22) v = 10 + ((hash(mx, my, s + 64) * 3) | 0) + 1; // Quelle, Bachspalte 1..3
    else if (h && hash(mx, my, s + 61) < 0.15 && mLev(mx, my - 1) === h && mLev(mx - 1, my) === h && mLev(mx + 1, my) === h && mLev(mx, my + 1) === h) v = 1; // stilles Becken
    MP.set(k, v); return v; };
  // Uferlinien unregelmäßig: Eckfelder fallen zufällig weg, seitlich wachsen einzelne Felder dazu (nie am Blockrand, der Bach bleibt durchgehend)
  const fz = (x, y, k) => hash(x, y, s + k) < 0.5, inB = lx => lx >= 1 && lx <= MW - 2;
  const wetAt = (x, y) => { const [mx, my, lx, ly] = pos(x, y), w = mWater(mx, my);
    if (w === 1) { if (!inB(lx) || ly < 1 || ly > MH - 2) return false; const corner = (lx === 1 || lx === MW - 2) && (ly === 1 || ly === MH - 2); return !(corner && fz(x, y, 65)); }
    if (w > 10) { const c0 = w - 10; if (ly >= 1 && lx >= c0 && lx <= c0 + 1) return true; // Bach
      if (ly >= 1 && ly <= 2 && lx >= c0 - 1 && lx <= c0 + 2) return !((lx === c0 - 1 || lx === c0 + 2) && ly === 1 && fz(x, y, 66)); // Teich, hintere Ecken mal weg
      if (ly === 2 && (lx === c0 - 2 || lx === c0 + 3) && inB(lx) && fz(x, y, 67)) return true; } // Teich, seitliche Ausbuchtung
    const u = mWater(mx, my - 1); if (u > 10 && mLev(mx, my) === mLev(mx, my - 1) - 1) { const c0 = u - 10; // Auffangbecken
      if (ly >= 1 && ly <= 2 && lx >= c0 - 1 && lx <= c0 + 2) return !((lx === c0 - 1 || lx === c0 + 2) && ly === 2 && fz(x, y, 68));
      if (ly === 1 && (lx === c0 - 2 || lx === c0 + 3) && inB(lx) && fz(x, y, 69)) return true;
      if (ly === 3 && lx >= c0 && lx <= c0 + 1 && mLev(mx, my + 1) >= mLev(mx, my)) return true; }
    return false; };
  // Am offenen Wasser bleibt ein Strandstreifen auf Grundhöhe: keine Terrasse direkt neben Meer oder Lagune (harte, gerade Kante)
  const nearSea = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !landAt(x + dx, y + dy)) return true; return false; };
  const pond = wetAt;  const hb = (x, y) => { const k = key(x, y); let v = HB.get(k); if (v === undefined) { v = !landAt(x, y) || RF.link(x, y) || nearSea(x, y) ? 0 : terAt(x, y); HB.set(k, v); } return v; };
  // Sicherheitsnetz: zu begehbaren Nachbarn höchstens eine Stufe (Wasser zählt nicht, dort geht man ohnehin nicht)
  const h1 = (x, y) => { const k = key(x, y); let v = HM.get(k); if (v === undefined) { v = hb(x, y); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (landAt(x + dx, y + dy)) v = Math.min(v, 1 + hb(x + dx, y + dy)); HM.set(k, v); } return v; };
  // Einzelne Wandstummel glätten: eine 1 Feld breite Kerbe in der Terrassenkante wird aufgefüllt, eine 1 Feld breite Zunge abgesenkt –
  // nur wenn dabei zu keinem begehbaren Nachbarn mehr als eine Stufe entsteht.
  const HF = new Map(), wallAt = (x, y) => h1(x, y - 1) > h1(x, y);
  const nbOk = (x, y, t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => !landAt(x + dx, y + dy) || Math.abs(h1(x + dx, y + dy) - t) <= 1);
  const hAt = (x, y) => { const k = key(x, y); let v = HF.get(k); if (v !== undefined) return v; v = h1(x, y);
    if (landAt(x, y) && !wetAt(x, y) && !RF.link(x, y)) {
      const u = h1(x, y - 1), d = h1(x, y + 1);
      if (u === v + 1 && !wallAt(x - 1, y) && !wallAt(x + 1, y) && h1(x - 1, y) >= u && h1(x + 1, y) >= u && !wetAt(x, y - 1) && nbOk(x, y, u)) v = u; // Kerbe
      else if (d === v - 1 && !wallAt(x - 1, y + 1) && !wallAt(x + 1, y + 1) && h1(x - 1, y) < v && h1(x + 1, y) < v && !wetAt(x, y + 1) && nbOk(x, y, d)) v = d; } // Zunge
    HF.set(k, v); return v; };
  // Wasser nie seitlich oder hinten an eine andere Höhe: dort gäbe es eine harte, gerade Kante ohne Wand. Erlaubt ist nur vorn die tiefere Stufe (Wasserfall).
  const wetOk = (x, y) => { if (!wetAt(x, y)) return false; const h = hAt(x, y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (landAt(X, Y) && hAt(X, Y) !== h && !(dy === -1 && hAt(X, Y) === h + 1 && wetAt(X, Y))) return false; }
    return true; };
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx;
    if (!landAt(x, y)) { c.f[i] = ID.water; continue; }
    const n = land0(x, y), b1 = fbm(x / 44, y / 44, s + 40, 2), b2 = fbm(x / 38, y / 38, s + 41, 2), sp = fbm(x / 6, y / 6, s + 42, 2);
    const shore = !landAt(x + 1, y) || !landAt(x - 1, y) || !landAt(x, y + 1) || !landAt(x, y - 1);
    let h = hAt(x, y), f;
    if (wetOk(x, y)) f = ID.water; // Becken / Auffangbecken
    else if (h) { const tp = fbm(x / 9, y / 9, s + 80, 2); f = tp > 0.3 ? ID.wrRubble : tp < -0.32 ? ID.wrSoil : sp > 0.22 ? ID.wrRose : ID.wrReef; } // Terrassenoberfläche: Riffstein mit Flecken aus Korallenkies und Korallenerde
    else if (n < 0.1 || shore) f = sp > 0.25 ? ID.wrWatt : ID.wrWet; // Watt am Wasser
    else if (b2 > 0.34) f = sp > 0.15 ? ID.wrProck : ID.wrNacre; // Perlmuttfeld
    else if (b1 > 0.12) f = sp > 0.45 ? ID.wrRubble : sp > 0.25 ? ID.wrSand : ID.wrSoil; // Korallengarten (mit Flecken aus Korallenkies)
    else if (b1 < -0.22) f = sp > 0.32 ? ID.wrSand : ID.wrTang; // Tangwiese
    else f = sp < -0.4 ? ID.wrShellbank : sp > 0.5 ? ID.wrRubble : ID.wrSand; // Perlstrand
    if (RF.link(x, y)) f = ID.wrSand;
    c.f[i] = f; c.h[i] = h;
  }
  // Treppen: oben und unten fester Boden (die Rückseite einer Terrasse ist ohnehin ein sanfter Anstieg).
  // Jedes Wandstück ab 3 Feldern (zusammenhängende Wandfelder einer Reihe) bekommt mittig eine 2 Felder breite Treppe, lange Wände alle 9 Felder eine weitere.
  const wallOk = (x, y) => { const h0 = hAt(x, y); return hAt(x, y - 1) - h0 === 1 && landAt(x, y) && !pond(x, y) && !pond(x, y - 1) && landAt(x, y - 1) && landAt(x, y + 1) && hAt(x, y + 1) === h0 && !pond(x, y + 1) && !RF.link(x, y); };
  if (ID.stair) for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx; if (!wallOk(x, y)) continue;
    let xs = x, xe = x; while (xs > x - 40 && wallOk(xs - 1, y) && hAt(xs - 1, y - 1) === hAt(x, y - 1)) xs--; while (xe < x + 40 && wallOk(xe + 1, y) && hAt(xe + 1, y - 1) === hAt(x, y - 1)) xe++;
    const len = xe - xs + 1, o = x - xs, mid = len <= 9 ? ((len - 1) >> 1) : 3;
    if (len >= 3 && (o - mid + 90) % 9 <= 1 && o >= mid && (len > 9 || o <= mid + 1)) { c.b[i] = ID.stair; c.a[i] = 0; } // kurze Stufen an schrägen Kanten: seitlich begehbar, keine Treppe nötig
  }
  decorate(c, ctx, landAt, hAt);
}

// Bewuchs: Bäume in einem lockeren 3er-Raster (eine Stelle je Zelle), alles andere nach Gegend in Flecken
function decorate(c, ctx, isLand, hAt) {
  const { s, ID, RF, CS, ax, ay } = ctx, x0 = c.cx * CS, y0 = c.cy * CS, D = DECO;
  const TREES = [[D.wrTreeRed, D.wrTreePink, D.wrTreeRed, D.wrTreeGold], [D.wrTreeViolet, D.wrTreePink, D.wrTreeViolet], [D.wrTreeGold, D.wrTreeRed, D.wrTreeGold]];
  const CORAL = [D.wrCoralR, D.wrCoralP, D.wrCoralO, D.wrCoralV, D.wrCoralW, D.wrFan];
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
    const x = x0 + lx, y = y0 + ly, i = ly * CS + lx, f = c.f[i];
    if (c.b[i] || Math.hypot(x - ax, y - ay) < 4.5 || RF.near(x, y) || RF.link(x, y)) continue;
    const r = hash(x, y, s + 700), r2 = hash(x, y, s + 701), patch = fbm(x / 7, y / 7, s + 702, 2);
    // Kein Bewuchs an Terrassenkanten: sonst steckt er sichtbar in der Wand (gilt auch für flache Dinge auf der Wandfläche selbst)
    const h0 = hAt(x, y); let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if (hAt(x + dx, y + dy) !== h0) { edge = true; break; }
    if (edge && f !== ID.water) continue;
    if (f === ID.water) { // Trittsteine in der Lagune (nur nahe am Ufer, damit sie wie Wege aussehen)
      if (r < 0.035 && (isLand(x + 1, y) || isLand(x - 1, y) || isLand(x, y - 1) || isLand(x, y + 1)) && !c.h[i]) c.b[i] = r2 < 0.6 ? D.wrStep : D.wrStep2;
      continue;
    }
    const tc = ((x % 3) + 3) % 3 === ((hash(Math.floor(x / 3), Math.floor(y / 3), s + 703) * 3) | 0) && ((y % 3) + 3) % 3 === ((hash(Math.floor(x / 3), Math.floor(y / 3), s + 704) * 3) | 0);
    const fam = TREES[Math.max(0, Math.min(2, ((fbm(x / 30, y / 30, s + 705, 2) + 0.5) * 3) | 0))]; // Baumfamilie je Gegend
    if (c.h[i]) { // Riffterrasse: Korallenbüsche, ab und zu ein Baum
      if (tc && r < 0.22) c.b[i] = pick(fam, r2); else if (r < 0.12 && patch > -0.25) c.b[i] = pick(CORAL, r2); else if (r < 0.18) c.b[i] = pick([D.wrBrain, D.wrSponge, D.wrAnemone, D.wrFan, D.wrBrain], r2);
      else if (r < 0.3 && patch > -0.1) c.b[i] = pick([D.wrSprouts, D.wrStarP, D.wrAnemone, D.wrShells, D.wrUrchin, D.wrSprouts, D.wrStarO], r2); // Kleinbewuchs in Flecken
      else if (r < 0.305) c.b[i] = pick([D.wrClamPearl, D.wrNacre, D.wrRockS], r2);
      continue;
    }
    if (f === ID.wrWet || f === ID.wrWatt) { // Watt
      if (r < 0.006) c.b[i] = D.wrBlowhole; else if (r < 0.014) c.b[i] = D.wrTidePool; else if (r < 0.02) c.b[i] = r2 < 0.35 ? D.wrClamPearl : D.wrClam;
      else if (r < 0.09 && patch > -0.1) c.b[i] = pick([D.wrStarP, D.wrStarO, D.wrShells, D.wrSandDollar, D.wrShells], r2);
      else if (r < 0.1) c.b[i] = pick([D.wrDrift, D.wrRockS, D.wrShellPost], r2);
      continue;
    }
    if (f === ID.wrNacre || f === ID.wrProck) { // Perlmuttfeld
      if (r < 0.03 && patch > 0) c.b[i] = D.wrNacre; else if (r < 0.038) c.b[i] = D.wrPearlLamp; else if (r < 0.055) c.b[i] = pick([D.wrClamPearl, D.wrClam, D.wrClamOpen], r2);
      else if (r < 0.07) c.b[i] = pick([D.wrRockS, D.wrRockL, D.wrShellHeap], r2); else if (tc && r < 0.16) c.b[i] = D.wrWillow;
      else if (r < 0.12) c.b[i] = pick([D.wrSprouts, D.wrShells, D.wrSandDollar], r2);
      continue;
    }
    if (f === ID.wrSoil || ((f === ID.wrSand || f === ID.wrRubble) && fbm(x / 44, y / 44, s + 40, 2) > 0.12)) { // Korallengarten
      if (tc && r < 0.72) c.b[i] = pick(fam, r2); else if (r < 0.26 && patch > -0.2) c.b[i] = pick(CORAL, (r2 + Math.max(0, patch)) % 1);
      else if (r < 0.32) c.b[i] = pick([D.wrBrain, D.wrSponge, D.wrAnemone, D.wrSprouts], r2); else if (r < 0.335) c.b[i] = D.wrRockL;
      continue;
    }
    if (f === ID.wrTang) { // Tangwiese
      if (r < 0.3 && patch > -0.15) c.b[i] = D.wrKelp; else if (r < 0.36) c.b[i] = pick([D.wrAnemone, D.wrUrchin, D.wrKelp], r2); else if (tc && r < 0.4) c.b[i] = D.wrWillow;
      continue;
    }
    // Perlstrand
    if (tc && r < 0.14) c.b[i] = r2 < 0.35 ? D.wrWillow : pick(fam, r2); else if (r < 0.05 && patch > 0.05) c.b[i] = pick(CORAL, r2);
    else if (r < 0.1) c.b[i] = pick([D.wrStarP, D.wrStarO, D.wrShells, D.wrSandDollar, D.wrSprouts], r2);
    else if (r < 0.108) c.b[i] = pick([D.wrRockS, D.wrDrift, D.wrShellHeap, D.wrClam, D.wrJar, D.wrPearlLamp], r2);
  }
}

// ---------------------------------------------------------------- Wesen, Gegenstände, Beute, Rezepte (19.12.2026, Bögen wr_wesen2 / wr_items2)
const A = (r, side) => ({ sheet: 'wr_wesen2', idle: r * 4 + (side ? 2 : 0), walk: r * 4 + (side ? 3 : 1) });
const WRMOBS = {
  crabknight: { n: 'Krabbenritter', ...A(0, 0), beh: 'melee', hp: 72, atk: 12, def: 9, sc: 0.95, xp: 18, drops: [['wq_claw', 1, 2], ['wq_plate', 0, 1, 0.5]] },
  pearljelly: { n: 'Perlqualle', ...A(0, 1), beh: 'caster', fly: 1, hp: 44, atk: 10, sc: 0.95, xp: 15, el: 2, shot: 'spirit', light: '#fce', drops: [['wq_jellyjar', 0, 1, 0.35], ['wr_pearl', 0, 1, 0.5]] },
  coralgolem: { n: 'Korallengolem', ...A(1, 0), beh: 'melee', hp: 150, atk: 19, def: 13, sc: 1.08, xp: 30, drops: [['wq_coral', 2, 3], ['wq_seaglass', 0, 2, 0.6]] },
  urchin: { n: 'Stachelkugel', ...A(1, 1), beh: 'melee', hop: 1, hp: 34, atk: 11, def: 6, sc: 0.8, xp: 11, drops: [['wq_spine', 1, 3]] },
  seahorse: { n: 'Flügelseepferdchen', ...A(2, 0), beh: 'passive', fly: 1, hp: 12, sc: 0.85, drops: [['wq_scale', 0, 1]], snd: 'chirp' },
  otter: { n: 'Muschelotter', ...A(2, 1), beh: 'passive', hp: 16, sc: 0.85, drops: [['wq_shell', 0, 1], ['wq_fish', 0, 1, 0.4]], snd: 'squeak' },
  starfish: { n: 'Wanderstern', ...A(3, 0), beh: 'passive', hp: 10, sc: 0.75, drops: [['wq_star', 1, 1]], snd: 'chirp' },
  pearlturtle: { n: 'Perlschildkröte', ...A(3, 1), beh: 'passive', hp: 30, sc: 0.95, drops: [['wr_pearl', 0, 1], ['wq_scale', 1, 2]], snd: 'chirp' },
};
// Wer wo erscheint – nach Boden (Gewicht; passive Tiere zählen mit)
export function wrSpawnKind(f, h, ID) {
  const L = h ? [['coralgolem', 3], ['urchin', 2], ['seahorse', 2]]
    : f === ID.wrWet || f === ID.wrWatt ? [['starfish', 3], ['crabknight', 3], ['otter', 2], ['urchin', 1]]
    : f === ID.wrNacre || f === ID.wrProck ? [['pearljelly', 3], ['pearlturtle', 2], ['crabknight', 1]]
    : f === ID.wrTang ? [['urchin', 3], ['seahorse', 2], ['pearljelly', 2]]
    : f === ID.wrSoil || f === ID.wrRubble ? [['coralgolem', 2], ['seahorse', 2], ['crabknight', 2], ['jelly', 1]]
    : [['otter', 2], ['crabknight', 2], ['pearlturtle', 1], ['starfish', 2], ['crab', 1]];
  let t = L.reduce((a, e) => a + e[1], 0), r = Math.random() * t; for (const e of L) { if (r < e[1]) return e[0]; r -= e[1]; } return L[0][0];
}
// [Schlüssel, Name, Feld im Bogen wr_items2, Art, Beschreibung, (Essen: Hunger, Leben)] – Feld 0 (Perle) gibt es schon als wr_pearl
const ITEMS = [
  ['wq_coral', 'Rosenkoralle', 1, 'material', 'Zart und hart zugleich. Wächst im Korallengarten.'],
  ['wq_kelp', 'Seetang', 2, 'nahrung', 'Salzig und zäh – getrocknet ein guter Happen.', 3, 1],
  ['wq_seaglass', 'Meerglas', 3, 'material', 'Vom Meer rund geschliffen. Leuchtet im Licht türkis.'],
  ['wq_shell', 'Spiralmuschel', 4, 'material', 'Hält man sie ans Ohr, hört man das Watt.'],
  ['wq_claw', 'Krabbenschere', 5, 'material', 'Die Krabbenritter tragen sie wie ein Schwert.'],
  ['wq_jellyjar', 'Quallenglas', 6, 'material', 'Eine schlafende Perlqualle im Glas. Gibt sanftes Licht.'],
  ['wq_spine', 'Seeigelstachel', 7, 'material', 'Spitz wie eine Nadel. Vorsicht beim Aufheben.'],
  ['wq_fish', 'Gegrillter Fisch', 8, 'nahrung', 'Knusprig vom Spieß. Riecht nach Ferien.', 8, 6],
  ['wq_soup', 'Tangsuppe', 9, 'nahrung', 'Warm, grün und erstaunlich gut.', 10, 8],
  ['wq_necklace', 'Perlenkette', 10, 'material', 'Sechs Perlen auf einem Faden. Ein Geschenk, das jeder mag.'],
  ['wq_conch', 'Muschelhorn', 11, 'material', 'Bläst man hinein, antwortet irgendwo eine Schildkröte.'],
  ['wq_helmet', 'Taucherhelm', 12, 'helm', 'Kupfer und Glas. Im Wasser bewegst du dich damit fast so schnell wie an Land.'],
  ['wq_scale', 'Fischschuppe', 13, 'material', 'Schillert türkis. Leicht und biegsam.'],
  ['wq_star', 'Seestern', 14, 'material', 'Ein getrockneter Seestern. Glücksbringer der Watt-Leute.'],
  ['wq_plate', 'Krabbenpanzer', 15, 'material', 'Ein Rückenschild, hart wie Stein.'],
];
let regDone = false;
export function registerWasser() {
  if (regDone) return;
  for (const [k, n, , typ, d, hu, hp] of ITEMS) {
    if (!DB.I.has(k)) DB.I.set(k, { k, typ: 'item', n, kat: typ === 'nahrung' ? 'Nahrung' : typ === 'helm' ? 'Rüstung' : 'Materialien', st: /conch|helmet|necklace/.test(k) ? 9 : 3, sx: typ === 'helm' ? 1 : 64, d });
    if (typ === 'nahrung') DB.food[k] = { n, hp, f: hu * 2 };
  }
  DB.eqw.wq_helmet = { s: 0, d: 3, n: 'Taucherhelm', set: 'diver', glow: 0 };
  Object.assign(MOBS, WRMOBS);
  Object.assign(DB.loot, {
    wr_small: [['wr_pearl', 1, 3, 0.7], ['wq_coral', 1, 2, 0.6], ['wq_kelp', 2, 4, 0.6], ['wq_seaglass', 1, 2, 0.5], ['wq_fish', 1, 2, 0.4], ['wq_star', 1, 1, 0.3], ['pot_heal', 1, 1, 0.4], ['wq_conch', 1, 1, 0.08]],
    wr_wreck: [['oc_relic_coin', 2, 5, 0.8], ['wq_helmet', 1, 1, 0.25], ['wq_seaglass', 2, 3, 0.6], ['wr_pearl', 1, 3, 0.6], ['wq_necklace', 1, 1, 0.2], ['wq_conch', 1, 1, 0.15]],
  });
  const add = (o, n, st, ...ing) => DB.recipes.push({ o: K(o), n, st, ing: ing.map(([alts, m]) => ({ alts: (Array.isArray(alts) ? alts : [alts]).map(K), n: m })), id: DB.recipes.length, custom: 1 });
  add('wq_soup', 1, 'cauldron', ['wq_kelp', 3], ['wq_shell', 1]);
  add('wq_necklace', 1, 'loom', ['wr_pearl', 6]);
  add('wq_helmet', 1, 'table', ['wq_seaglass', 3], ['wq_plate', 2], ['wq_claw', 2]);
  add('pot_shield', 1, 'cauldron', ['wq_plate', 1], ['wq_spine', 2]);
  add('pot_heal', 2, 'cauldron', ['wq_kelp', 2], ['wq_star', 1]);
  add('pot_light', 1, 'cauldron', ['wq_jellyjar', 1]);
  add('wq_conch', 1, 'table', ['wq_shell', 4], ['wr_pearl', 2]);
  if (sheetCell('wr_items2', 1)) for (const [k, , cell] of ITEMS) { const sc = sheetCell('wr_items2', cell), cv = mk(32, 32); cv.getContext('2d').drawImage(sc.im, sc.sx, sc.sy, sc.w, sc.h, 0, 0, 32, 32); setIcon(k, cv); }
  regDone = true;
}
