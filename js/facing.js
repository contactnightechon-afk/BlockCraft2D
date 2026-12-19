// Blickrichtung der Requisiten (13.12.2026, Musterbogen tools/richtung_kunst.html): Dinge zeigen dorthin, wohin sie gehören.
//   Möbel an der Wand schauen in den Raum, Stühle zum Tisch, Bänke zum Altar, Marktstände zum Platz, Laternen über die Straße, Tore nach außen.
// Die Richtung steht in den Hilfsbits des Feldes (aux), Bits 5–6: 0 Süd (Vorderbild, wie bisher), 1 Ost, 2 Nord, 3 West.
// Ansichten: e = Blick nach Osten (West = gespiegelt), n = Rückansicht. art 'SW' = Vorderbild schon schräg nach links vorn (Ost = gespiegelt),
//   art 'E' = Vorderbild zeigt nach rechts (Laternenarm; West = gespiegelt). Ohne passende Ansicht bleibt das Vorderbild.
// Tore (gateTower): Bits 3–4 = Volk (0 Wiesenvolk, 1 Marmorbund, 2 Kupferbund), Bit 7 = um ein halbes Feld zur Tormitte rücken.
// Diese Datei ist reine Datenlogik (auch für den Stadtplaner); gezeichnet wird in facing_draw.js.
import { DECO, OBJ } from './data.js';
export const FS = 0, FE = 1, FN = 2, FW = 3;
export const faceOf = a => (a >> 5) & 3;
export const faced = (a, f) => (a & ~96) | ((f & 3) << 5);
// Richtung aus einem Feldschritt (Süd = +y)
export const faceTo = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? FE : FW) : (dy < 0 ? FN : FS);
export const STEPV = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// Ansichten je Requisit (Schlüssel wie in data.js: DECO-Name oder OBJ-Name). Bögen: dir_side, dir_back (je 4×4, 128er-Zellen)
export const VIEWS = {
  canopyBed: { e: ['dir_side', 0], n: ['dir_back', 11] }, BED: { e: ['dir_side', 1], n: ['dir_back', 13] }, ironBed: { e: ['dir_side', 2], n: ['dir_back', 12] },
  bookshelfM: { e: ['dir_side', 3], n: ['dir_back', 9] }, scrollShelf: { e: ['dir_side', 4], n: ['dir_back', 15] }, SHELF: { e: ['dir_side', 5] },
  saloonCounter: { e: ['dir_side', 6], n: ['dir_back', 10] }, HEARTH: { e: ['dir_side', 7] }, ironStove: { e: ['dir_side', 8] },
  feltLoom: { e: ['dir_side', 9], n: ['dir_back', 14] }, amphoraRack: { e: ['dir_side', 10] }, hideRack: { e: ['dir_side', 11] },
  holoTerminal: { e: ['dir_side', 12] }, feltChest: { e: ['dir_side', 13] }, sleepCapsule: { e: ['dir_side', 14] },
  laurelStatue: { e: ['dir_side', 15], n: ['dir_back', 7] }, STATUE: { e: ['dir_back', 0], n: ['dir_back', 8] },
  marketStall: { e: ['dir_back', 1], n: ['dir_back', 3] }, STALL: { e: ['dir_back', 2], n: ['dir_back', 4] },
  CHAIR: { art: 'SW', n: ['dir_back', 5] }, bench: { art: 'SW', n: ['dir_back', 6] },
  streetLantern: { art: 'E' }, postLantern: { art: 'E' },
};
// Kann das Requisit in Richtung f zeigen, ohne verkehrt auszusehen?
export function canFace(name, f) {
  const v = VIEWS[name]; if (!v) return f === FS;
  return f === FS || (f === FN ? !!v.n : !!(v.e || v.art));
}
export const turns = name => !!VIEWS[name];
// Tore: Volk → Stil-Nummer
export const GATESTYLE = { meadowfolk: 0, marble: 1, clockwork: 2 };
// Selbst aufgestellt: das Stück schaut zur Figur, die es hinstellt (dx, dy = Figur minus Feldmitte)
let NID = null;
export function placeAux(id, dx, dy) {
  if (!NID) { NID = new Map(); for (const k in VIEWS) { const i = DECO[k] ?? OBJ[k]; if (i != null) NID.set(i, k); } }
  const nm = NID.get(id); if (!nm) return 0; const f = faceTo(dx, dy); return canFace(nm, f) ? faced(0, f) : 0;
}
