// ---------- 1.0: Helden als eigene Pixel-Art (statt KI-Bogen) ----------
// In Spielgröße gezeichnet (1 Bildpunkt = 1 Weltpixel, Zelle 32×44) → wird nie krumm verkleinert und bleibt scharf.
// Menschen sind kantig: Würfelkopf mit heller Oberseite (3/4-Draufsicht), Quaderkörper; Ecken der Kontur 1 px abgeschnitten (weicher),
// Kontur in dunkler Eigenfarbe, Licht von oben. Zellen wie der alte Bogen:
// 0–3 vorn laufen, 4–7 hinten laufen, 8–11 Seite (nach rechts) laufen, 12/13 Schlag (Seite), 14 Zauber (vorn), 15 Sieg (vorn).
export const FW = 32, FH = 44;
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tohex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const ol = c => { const [r, g, b] = hx(c[1]); return tohex([r * 0.5, g * 0.46, b * 0.58 + 14]); };

export const HPAL = {
  brix: { skin: ['#f4c39c', '#d6976c', '#ffe1c4'], hair: ['#7a4a26', '#53301a', '#a5703f'], top: ['#c94a3c', '#8f2d2a', '#ec7466'], top2: ['#4b5274', '#333852', '#68709a'],
    pants: ['#4b5274', '#333852', '#68709a'], boot: ['#6a4426', '#46291a', '#8a5c36'], hat: ['#f2902a', '#bf5a12', '#ffc06a'], acc: ['#ffd84e', '#d99a18', '#fff7c4'],
    pack: ['#8c5c32', '#5f3c20', '#b07c48'], roll: ['#5d8f4a', '#3d6630', '#7fb366'], eye: '#2b1a14', iris: '#6a4a2a', look: 'brix' },
  mira: { skin: ['#f6cfb0', '#dca383', '#ffe8d4'], hair: ['#3fa2e6', '#2569b0', '#86d6ff'], top: ['#2f62b0', '#1f3f7c', '#5590e0'], top2: ['#e9f4ff', '#b5cfe8', '#ffffff'],
    pants: ['#dfeeff', '#a9c3e0', '#ffffff'], boot: ['#3b5f94', '#26406a', '#5480c0'], hat: ['#a6dcff', '#5aa2d8', '#e0f6ff'], acc: ['#7ff0ff', '#2ab8d8', '#e0ffff'], pack: null, eye: '#1d2a52', iris: '#2f8ad8', look: 'mira' },
  volt: { skin: ['#f1c29a', '#d2936a', '#ffdfc2'], hair: ['#ece6ff', '#a99ae0', '#ffffff'], top: ['#5a3ea6', '#3a2672', '#8064d4'], top2: ['#ffd94a', '#d49a12', '#fff6b8'],
    pants: ['#2e2f48', '#1e1e30', '#4a4c70'], boot: ['#3c3c58', '#262638', '#5a5a80'], hat: ['#ffd94a', '#d49a12', '#fff6b8'], acc: ['#ffd94a', '#d49a12', '#fff6b8'], pack: null, eye: '#2a1838', iris: '#9a5ae0', look: 'volt' },
  fern: { skin: ['#f3c8a2', '#d49a72', '#ffe4ca'], hair: ['#c0682e', '#87421a', '#e0904e'], top: ['#4f9a3a', '#336a26', '#7cc45c'], top2: ['#8c5a30', '#5e3c1e', '#b07c48'],
    pants: ['#6b5a3e', '#4a3e2a', '#8e7a56'], boot: ['#5a3c22', '#3c2614', '#7a5434'], hat: ['#6cc04a', '#3f8a2a', '#a8e47c'], acc: ['#ff9bb5', '#d8607e', '#ffd0dc'], pack: ['#8c5a30', '#5e3c1e', '#b07c48'], eye: '#22301a', iris: '#4a8a2a', look: 'fern' },
};

function painter(c) {
  const R = (x, y, w, h, col) => { if (w <= 0 || h <= 0 || !col) return; c.fillStyle = col; c.fillRect(x, y, w, h); };
  // Quader: Kontur mit abgeschnittenen Ecken, Licht oben, Schatten unten und rechts
  const box = (x, y, w, h, p, o = {}) => {
    if (!o.noOl) { const k = ol(p); R(x - 1, y, w + 2, h, k); R(x, y - 1, w, h + 2, k); }
    R(x, y, w, h, p[0]);
    if (!o.noSh) { R(x, y + h - 1, w, 1, p[1]); if (!o.noSide) R(x + w - 1, y, 1, h, p[1]); }
    if (!o.noLi) { R(x, y, w - (o.noSide ? 0 : 1), 1, p[2]); if (o.left) R(x, y, 1, h - 1, p[2]); }
  };
  return { R, box };
}
const HY = 10; // Oberkante Kopf

// ---------------------------------------------------------------- Vorder-/Rückansicht
function legs(P, R, box, s, bob) {
  const hl = 5 + s, hr = 5 - s;
  box(11, 36 + bob, 4, hl, P.pants, { noSide: 1 }); box(17, 36 + bob, 4, hr, P.pants);
  box(11, 35 + bob + hl, 4, 2, P.boot); box(17, 35 + bob + hr, 4, 2, P.boot);
}
function torso(P, R, box, bob, back) {
  const y = 27 + bob, L = P.look;
  if (L === 'mira') box(9, y, 14, 10, P.top); else box(10, y, 12, 10, P.top);
  if (!back) {
    if (L === 'brix') { // Karohemd + Latzhose
      for (const x of [12, 15, 18]) R(x, y + 1, 1, 8, P.top[1]); R(10, y + 4, 12, 1, P.top[1]);
      box(12, y + 4, 8, 6, P.top2, { noOl: 1 }); R(12, y, 1, 4, P.top2[0]); R(19, y, 1, 4, P.top2[0]); R(15, y + 6, 2, 2, P.top2[2]); R(12, y + 4, 1, 1, P.acc[0]); R(19, y + 4, 1, 1, P.acc[0]);
    } else if (L === 'mira') { // Mantel mit hellem Kleid und Wasserbrosche
      box(12, y, 8, 10, P.top2, { noOl: 1 }); R(12, y + 8, 8, 1, P.top2[1]); box(14, y + 1, 4, 3, P.acc, { noOl: 0 }); R(14, y + 1, 1, 1, '#ffffff'); R(9, y + 9, 14, 1, P.acc[1]);
    } else if (L === 'volt') { // Jacke mit Blitz-Zickzack + Kragen
      R(10, y, 12, 2, P.top[2]); const zz = [[12, 3], [14, 4], [16, 5], [14, 6], [16, 7], [18, 8]]; for (const [x, yy] of zz) R(x, y + yy, 3, 1, P.top2[0]); R(15, y + 2, 2, 7, P.top[1]);
    } else if (L === 'fern') { // Tunika, Gürtel, Blattkragen
      R(10, y, 12, 2, P.hat[0]); R(12, y + 2, 2, 1, P.hat[0]); R(18, y + 2, 2, 1, P.hat[0]); box(10, y + 6, 12, 2, P.top2, { noOl: 1 }); R(15, y + 6, 2, 2, '#ffd84e');
    }
  } else {
    if (L === 'brix') { box(11, y - 1, 10, 9, P.pack); R(12, y, 8, 1, P.pack[2]); box(12, y + 2, 8, 3, P.roll, { noOl: 1 }); R(13, y + 6, 6, 2, P.pack[1]); R(15, y + 6, 2, 1, P.acc[0]); }
    if (L === 'mira') { R(10, y + 1, 12, 8, P.top[0]); R(16, y + 1, 1, 8, P.top[1]); R(9, y + 9, 14, 1, P.acc[1]); }
    if (L === 'volt') { R(11, y + 3, 10, 2, P.top2[0]); R(14, y + 5, 4, 2, P.top2[0]); }
    if (L === 'fern') { box(17, y - 6, 4, 13, P.pack); for (const x of [17, 19]) { R(x, y - 9, 1, 3, '#7a5434'); R(x, y - 10, 2, 1, '#e8e2d0'); } box(10, y + 6, 12, 2, P.top2, { noOl: 1 }); R(10, y + 2, 12, 1, P.pack[1]); }
  }
}
function arms(P, R, box, s, bob, pose, back) {
  const y = 28 + bob, sl = P.look === 'mira' ? P.top : P.top;
  if (pose === 'cast') { box(6, y - 1, 3, 6, sl); box(23, y - 1, 3, 6, sl); box(7, y + 4, 4, 3, P.skin); box(21, y + 4, 4, 3, P.skin); return; }
  if (pose === 'win') { box(5, y - 10, 3, 9, sl); box(24, y - 10, 3, 9, sl); box(5, y - 13, 3, 3, P.skin); box(24, y - 13, 3, 3, P.skin); return; }
  const al = -s, ar = s;
  box(7, y + al, 3, 6, sl); box(22, y + ar, 3, 6, sl);
  box(7, y + 6 + al, 3, 2, P.skin); box(22, y + 6 + ar, 3, 2, P.skin);
}
function eyes(P, R, x1, x2, y, blink) {
  for (const x of [x1, x2]) {
    if (blink) { R(x, y + 3, 2, 1, P.eye); continue; }
    R(x, y, 2, 4, P.eye); R(x, y + 2, 2, 2, P.iris); R(x, y + 3, 2, 1, P.eye); R(x, y, 1, 1, '#ffffff'); R(x + 1, y + 2, 1, 1, '#ffffff');
  }
}
function head(P, R, box, bob, back) {
  const y = HY + bob, L = P.look;
  box(8, y, 16, 17, P.skin); R(8, y, 15, 2, P.skin[2]);
  if (back) {
    box(8, y, 16, 15, P.hair); R(8, y, 15, 2, P.hair[2]);
    for (const x of [10, 14, 18]) R(x, y + 4, 1, 8, P.hair[1]); R(9, y + 13, 14, 1, P.hair[1]);
    if (L === 'mira') { box(9, y + 14, 14, 12, P.hair); for (const x of [12, 16, 20]) R(x, y + 15, 1, 10, P.hair[1]); R(10, y + 15, 1, 8, P.hair[2]); }
    if (L === 'fern') { box(13, y + 14, 6, 7, P.hair); R(13, y + 14, 6, 1, P.acc[0]); R(14, y + 20, 4, 1, P.hair[1]); }
    hat(P, R, box, y, 'back'); return;
  }
  eyes(P, R, 11, 19, y + 8, false);
  R(9, y + 12, 2, 1, '#f2a0a0'); R(21, y + 12, 2, 1, '#f2a0a0'); R(15, y + 13, 2, 1, P.skin[1]); R(14, y + 14, 4, 1, '#c4705a');
  const bang = (cols, base) => { R(8, y + 2, 16, base - 2, P.hair[0]); R(9, y + 2, 13, 1, P.hair[2]); cols.forEach((h, i) => R(8 + i * 2, y + base, 2, h, P.hair[0])); };
  if (L === 'brix') { bang([3, 2, 1, 2, 1, 2, 2, 3], 4); R(8, y + 4, 1, 7, P.hair[1]); R(23, y + 4, 1, 7, P.hair[1]); }
  if (L === 'mira') { bang([10, 4, 2, 1, 1, 2, 4, 10], 4); R(9, y + 5, 1, 9, P.hair[2]); R(22, y + 5, 1, 9, P.hair[1]); }
  if (L === 'volt') { bang([4, 3, 2, 3, 1, 2, 3, 4], 5); R(10, y + 3, 10, 1, P.hair[2]); }
  if (L === 'fern') { bang([7, 3, 2, 1, 2, 1, 3, 7], 4); R(9, y + 3, 9, 1, P.hair[2]); }
  hat(P, R, box, y, 'front');
}
function hat(P, R, box, y, v) {
  const L = P.look, side = v === 'side';
  if (L === 'brix') { // Bauhelm: Kuppel-Block, Krempe, Stirnlampe
    if (side) { box(8, y - 4, 14, 7, P.hat); R(9, y - 3, 10, 1, P.hat[2]); box(6, y + 2, 19, 2, P.hat); box(19, y - 2, 3, 3, P.acc); R(22, y - 1, 2, 1, '#fff7c4'); return; }
    box(8, y - 4, 16, 7, P.hat); R(9, y - 3, 13, 1, P.hat[2]); R(15, y - 4, 2, 7, P.hat[1]); box(6, y + 2, 20, 2, P.hat);
    if (v === 'front') { box(13, y - 2, 6, 4, P.acc); R(14, y - 1, 2, 1, '#ffffff'); R(13, y - 2, 6, 1, '#8c8c96'); }
  } else if (L === 'mira') { // Kapuze mit Tropfen-Spitze
    if (side) { box(7, y - 3, 16, 7, P.hat); R(8, y - 2, 13, 1, P.hat[2]); box(7, y + 4, 7, 14, P.hat); box(21, y - 1, 3, 3, P.acc); return; }
    box(6, y - 3, 20, 7, P.hat); R(7, y - 2, 17, 1, P.hat[2]);
    if (v === 'front') { box(6, y + 4, 3, 14, P.hat); box(23, y + 4, 3, 14, P.hat); box(14, y - 6, 4, 3, P.acc); R(14, y - 6, 1, 1, '#ffffff'); }
    else { box(6, y + 4, 20, 16, P.hat); R(15, y + 4, 2, 15, P.hat[1]); R(7, y + 5, 1, 12, P.hat[2]); box(14, y - 6, 4, 3, P.acc); }
  } else if (L === 'volt') { // kantige Strähnen nach oben + Blitzband
    const sp = side ? [[8, 4], [12, 7], [16, 5], [20, 3]] : [[7, 4], [11, 6], [15, 8], [19, 5]];
    for (const [x, h] of sp) { box(x, y - h + 2, 5, h, P.hair); R(x, y - h + 2, 4, 1, P.hair[2]); }
    if (side) { box(8, y + 4, 15, 2, P.acc); R(22, y + 5, 3, 3, P.acc[1]); return; }
    box(8, y + 4, 16, 2, P.acc); if (v === 'front') { R(15, y + 4, 2, 2, '#ffffff'); } else { R(10, y + 6, 2, 4, P.acc[1]); R(20, y + 6, 2, 3, P.acc[1]); }
  } else if (L === 'fern') { // Blattkappe mit Spross und Blüte
    if (side) { box(8, y - 3, 15, 6, P.hat); R(9, y - 2, 12, 1, P.hat[2]); box(14, y - 6, 2, 3, P.hat); R(16, y - 6, 2, 1, P.hat[2]); box(19, y + 1, 3, 3, P.acc); box(6, y + 4, 4, 9, P.hair); return; }
    box(7, y - 3, 18, 6, P.hat); R(8, y - 2, 15, 1, P.hat[2]); for (const x of [8, 12, 16, 20]) R(x, y + 2, 2, 1, P.hat[1]); box(15, y - 6, 2, 3, P.hat); R(17, y - 6, 2, 1, P.hat[2]);
    if (v === 'front') { box(21, y, 3, 3, P.acc); R(22, y + 1, 1, 1, '#ffffff'); }
  }
}

// ---------------------------------------------------------------- Seitenansicht (nach rechts)
function side(P, R, box, f, pose) {
  const st = [[-2, 2], [0, 0], [2, -2], [0, 0]][f], bob = f % 2 ? -1 : 0, L = P.look, y0 = 27 + bob;
  box(14 + st[1], 36 + bob, 4, 5, P.pants, { noLi: 1 }); box(14 + st[1], 40 + bob, 5, 2, P.boot);
  if (L === 'brix') { box(8, y0 - 1, 5, 9, P.pack); box(8, y0 + 1, 5, 3, P.roll, { noOl: 1 }); }
  if (L === 'fern') { box(9, y0 - 6, 4, 13, P.pack); R(9, y0 - 9, 1, 3, '#7a5434'); R(9, y0 - 10, 2, 1, '#e8e2d0'); }
  if (L === 'mira') box(10, y0, 11, 10, P.top); else box(12, y0, 9, 10, P.top);
  if (L === 'brix') { R(13, y0 + 1, 1, 8, P.top[1]); R(16, y0 + 1, 1, 8, P.top[1]); box(15, y0 + 4, 5, 6, P.top2, { noOl: 1 }); R(18, y0, 1, 4, P.top2[0]); }
  if (L === 'mira') { box(17, y0, 4, 10, P.top2, { noOl: 1 }); R(10, y0 + 9, 11, 1, P.acc[1]); }
  if (L === 'volt') { R(12, y0, 9, 2, P.top[2]); R(16, y0 + 3, 3, 1, P.top2[0]); R(17, y0 + 4, 3, 1, P.top2[0]); R(16, y0 + 5, 3, 1, P.top2[0]); R(17, y0 + 6, 3, 1, P.top2[0]); }
  if (L === 'fern') { R(12, y0, 9, 2, P.hat[0]); box(12, y0 + 6, 9, 2, P.top2, { noOl: 1 }); }
  box(14 + st[0], 36 + bob, 4, 5, P.pants); box(14 + st[0], 40 + bob, 5, 2, P.boot);
  // Würfelkopf, Gesicht rechts
  const y = HY + bob; box(9, y, 15, 17, P.skin); R(9, y, 14, 2, P.skin[2]);
  R(9, y + 2, 15, 3, P.hair[0]); R(9, y + 2, 8, 10, P.hair[0]); R(10, y + 3, 10, 1, P.hair[2]); R(17, y + 5, 2, 2, P.hair[0]); R(9, y + 12, 6, 1, P.hair[1]);
  if (L === 'mira') { R(9, y + 2, 8, 20, P.hair[0]); R(10, y + 5, 1, 14, P.hair[2]); R(12, y + 6, 1, 14, P.hair[1]); }
  if (L === 'fern') { R(9, y + 2, 7, 11, P.hair[0]); }
  if (L === 'volt') { R(9, y + 2, 15, 4, P.hair[0]); }
  R(20, y + 8, 2, 4, P.eye); R(20, y + 10, 2, 2, P.iris); R(20, y + 11, 2, 1, P.eye); R(20, y + 8, 1, 1, '#ffffff');
  R(21, y + 12, 2, 1, '#f2a0a0'); R(23, y + 10, 1, 2, P.skin[1]); R(20, y + 14, 3, 1, '#c4705a');
  hat(P, R, box, y, 'side');
  if (pose === 'a1') { box(15, y0 - 11, 3, 10, P.top); box(15, y0 - 14, 3, 3, P.skin); return; }
  if (pose === 'a2') { box(17, y0 + 1, 8, 3, P.top); box(25, y0 + 1, 3, 3, P.skin); return; }
  const ax = 15 - st[0]; box(ax, y0 + 1, 3, 6, P.top); box(ax, y0 + 7, 3, 2, P.skin);
}

function drawCellTo(c, id, cell) {
  const P = HPAL[id] || HPAL.brix, { R, box } = painter(c);
  if (cell >= 8 && cell <= 13) { side(P, R, box, cell <= 11 ? cell - 8 : 1, cell === 12 ? 'a1' : cell === 13 ? 'a2' : null); return; }
  const back = cell >= 4 && cell <= 7, f = cell < 8 ? cell % 4 : 1, s = cell < 8 ? [0, 1, 0, -1][f] : 0, bob = cell < 8 && f % 2 ? -1 : 0;
  const pose = cell === 14 ? 'cast' : cell === 15 ? 'win' : null;
  if (back) { arms(P, R, box, s, bob, pose, true); legs(P, R, box, s, bob); torso(P, R, box, bob, true); head(P, R, box, bob, true); return; }
  legs(P, R, box, s, bob); torso(P, R, box, bob, false); arms(P, R, box, s, bob, pose, false); head(P, R, box, bob, false);
  if (pose === 'cast') { const E = { brix: ['#ff9a3a', '#ffd27a'], mira: ['#3fc8ff', '#c8f6ff'], volt: ['#b77cff', '#f0dcff'], fern: ['#6cd04a', '#d4ffb8'] }[id]; R(13, 33, 6, 5, E[0]); R(14, 34, 4, 3, E[1]); R(15, 35, 2, 1, '#ffffff'); }
}

const CACHE = {};
export function heroSheet(id) {
  if (CACHE[id]) return CACHE[id];
  const cv = document.createElement('canvas'); cv.width = FW * 4; cv.height = FH * 4; const c = cv.getContext('2d');
  for (let i = 0; i < 16; i++) { const t = document.createElement('canvas'); t.width = FW; t.height = FH; drawCellTo(t.getContext('2d'), id, i); c.drawImage(t, (i % 4) * FW, ((i / 4) | 0) * FH); }
  return (CACHE[id] = cv);
}
// Zeichnen mit Fußpunkt (X,Y) = Mitte unten
export function drawHero(g, id, cell, X, Y, flip) {
  const S = heroSheet(id), sx = (cell % 4) * FW, sy = ((cell / 4) | 0) * FH;
  g.save(); g.translate(Math.round(X), Math.round(Y)); if (flip) g.scale(-1, 1); g.drawImage(S, sx, sy, FW, FH, -FW / 2, -FH + 2, FW, FH); g.restore();
}
