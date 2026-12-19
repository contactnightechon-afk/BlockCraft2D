// ---------- Sprungfeder (Wunsch 18.12.2026): anziehen (Platz „Füße“), mit der Sprungtaste (Leertaste / Knopf) 1 Stufe hohe Kanten
// hinauf- oder hinabspringen statt Treppen zu suchen. Hält 100 Sprünge (ein Hüpfer ohne Hindernis zählt nicht), dann zerbricht sie.
// Bild: ChatGPT-Bogen sprungfeder (0 Symbol, 1 ausgeleiert, 2 angezogen unter den Füßen, 3 Landestaub). Sprunglogik: game.js springJump().
import { DB, K } from './data.js';
import { setIcon, sheetCell, mk } from './art.js';

export const SPRUNG = { k: 'sprungfeder', max: 100, slot: 3 };
let done = false;
export function registerSprung() {
  if (done) return; done = true;
  const k = SPRUNG.k, kat = DB.I.get('ar_copper_boots')?.kat || 'Ausrüstung';
  DB.I.set(k, { k, typ: 'item', n: 'Sprungfeder', kat, st: 4, sx: 1, d: 'Stahlfeder auf einer Ledersohle. Angezogen (Füße) springst du mit der Leertaste eine Stufe hinauf oder hinunter – keine Treppe nötig. Hält 100 Sprünge.' });
  DB.eqw[k] = { s: SPRUNG.slot, d: 0 };
  DB.recipes.push({ o: k, n: 1, st: 'table', ing: [{ alts: [K('copper_ingot')], n: 3 }, { alts: [K(324)], n: 1 }, { alts: [K('stick')], n: 2 }], id: DB.recipes.length, custom: 1 });
  for (const t of ['fr_small', 'fr_forge', 'fr_mine']) if (DB.loot[t]) DB.loot[t].push([k, 1, 1, t === 'fr_forge' ? 0.25 : 0.1]);
  const s = sheetCell('sprungfeder', 0); if (s) { const c = mk(32, 32), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s.im, s.sx, s.sy, s.w, s.h, 0, 0, 32, 32); setIcon(k, c); }
}
