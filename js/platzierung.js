// ---------- Platzierung mit Sinn (19.12.2026) ----------
// Wunsch: keine bunt gemischten Requisiten, die jedes Feld einzeln auswürfelt („100000× direkt hintereinander“),
// sondern Natur, die man lesen kann. Gemeinsam für Feuerreich und Oberwelt-Biome (Kritzelreich hat dieselbe Idee in skizzenreich.js):
//  1) Haine   – auf einem verwackelten Raster je Zelle höchstens ein Hain: EINE Baumart, Bäume locker (nie direkt nebeneinander),
//               außen ein Saum aus EINER Pflanzenart
//  2) Beete   – runde Flecken aus EINER Pflanzenart
//  3) Szenen  – kleine Gruppen, die zusammen etwas erzählen (gespiegelt, damit dieselbe Szene nicht gleich aussieht)
//  4) Einzelstücke – selten, nie gleich neben demselben Ding
// Aufruf: placeNature(c, { s, CS, ok(x, y) → darf hier etwas stehen?, cfg(x, y) → Regelsatz der Gegend oder null })
// Regelsatz: { gp: Hain-Wahrscheinlichkeit, trees: [[Art, …], …], ring: [Art, …], bp: Beet-W., beds: [Art, …], sp: Szenen-W., scenes: [[[dx, dy, Art], …], …],
//              rare: [Art, …], rp: Einzel-W. je Feld, gr: Hainradius (Standard 2.4–4.6) }
import { hash } from './util.js';

const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];
export function placeNature(c, o) {
  const { s, CS, ok, cfg } = o, x0 = c.cx * CS, y0 = c.cy * CS, GC = o.gc || 11, BC = o.bc || 7, SC = o.sc || 13;
  const inC = (x, y) => x >= x0 && y >= y0 && x < x0 + CS && y < y0 + CS, idx = (x, y) => (y - y0) * CS + (x - x0);
  const near = (x, y, b, r = 1) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx || dy) && inC(x + dx, y + dy) && c.b[idx(x + dx, y + dy)] === b) return true; return false; };
  const put = (x, y, b, noSame) => { if (!b || !inC(x, y) || c.b[idx(x, y)] || !ok(x, y) || (noSame && near(x, y, b))) return false; c.b[idx(x, y)] = b; return true; };
  const cells = (C, pad) => { const out = []; for (let gy = Math.floor((y0 - pad) / C); gy <= Math.floor((y0 + CS + pad) / C); gy++) for (let gx = Math.floor((x0 - pad) / C); gx <= Math.floor((x0 + CS + pad) / C); gx++) out.push([gx, gy]); return out; };
  // 3) Szenen zuerst (brauchen Platz)
  for (const [gx, gy] of cells(SC, 4)) {
    const cx = gx * SC + 3 + Math.floor(hash(gx, gy, s + 920) * (SC - 6)), cy = gy * SC + 3 + Math.floor(hash(gx, gy, s + 921) * (SC - 6)), R = cfg(cx, cy);
    if (!R?.scenes?.length || hash(gx, gy, s + 922) > (R.sp ?? 0.4)) continue;
    const sc = pick(R.scenes, hash(gx, gy, s + 923)), fl = hash(gx, gy, s + 924) < 0.5 ? 1 : -1;
    if (!sc.every(([dx, dy]) => ok(cx + dx * fl, cy + dy))) continue;
    for (const [dx, dy, b] of sc) put(cx + dx * fl, cy + dy, b);
  }
  // 1) Haine
  for (const [gx, gy] of cells(GC, 6)) {
    const cx = gx * GC + 2 + hash(gx, gy, s + 930) * (GC - 4), cy = gy * GC + 2 + hash(gx, gy, s + 931) * (GC - 4), R = cfg(Math.round(cx), Math.round(cy));
    if (!R?.trees?.length || hash(gx, gy, s + 932) > (R.gp ?? 0.5)) continue;
    const sp = pick(R.trees, hash(gx, gy, s + 933)), ring = R.ring?.length ? pick(R.ring, hash(gx, gy, s + 934)) : 0;
    const r = (R.gr?.[0] ?? 2.4) + hash(gx, gy, s + 935) * ((R.gr?.[1] ?? 4.6) - (R.gr?.[0] ?? 2.4));
    for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 2); y++) for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 2); x++) {
      if (!inC(x, y)) continue; const d = Math.hypot(x - cx, (y - cy) * 1.15) + (hash(x, y, s + 936) - 0.5) * 0.9, q = hash(x, y, s + 937);
      if (d < r && q < (R.td ?? 0.5) && !sp.some(b => near(x, y, b))) put(x, y, pick(sp, hash(x, y, s + 938)));
      else if (ring && d >= r - 0.4 && d < r + 1.4 && q < 0.42) put(x, y, ring); }
  }
  // 2) Beete
  for (const [gx, gy] of cells(BC, 3)) {
    const cx = gx * BC + 1 + hash(gx, gy, s + 940) * (BC - 2), cy = gy * BC + 1 + hash(gx, gy, s + 941) * (BC - 2), R = cfg(Math.round(cx), Math.round(cy));
    if (!R?.beds?.length || hash(gx, gy, s + 942) > (R.bp ?? 0.3)) continue;
    const b = pick(R.beds, hash(gx, gy, s + 943)), r = 1.1 + hash(gx, gy, s + 944) * 1.2;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (inC(x, y) && Math.hypot(x - cx, y - cy) < r && hash(x, y, s + 945) < 0.62) put(x, y, b);
  }
  // 4) Einzelstücke
  for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) { const x = x0 + lx, y = y0 + ly; const R = hash(x, y, s + 950) < 0.05 ? cfg(x, y) : null;
    if (R?.rare?.length && hash(x, y, s + 951) < (R.rp ?? 0.004) * 20) put(x, y, pick(R.rare, hash(x, y, s + 952)), true); }
}
