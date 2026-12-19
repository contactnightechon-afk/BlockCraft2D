// Weltphasen: gemeinsamer Einhängepunkt für Zustände der Welt neben Tag und Nacht (zuerst „Zwiel“, zwiel.js).
// Eine Phase ist ein Objekt { id, k, tick, dark, amb, lightMap, water, ground, over, emit, canA, ents, lights }.
// k = Stärke 0…1. Render und Spiel rufen nur PH.* auf; ohne aktive Phase (PH.on = false) kostet das nichts.
export const PHASES = [];
export function addPhase(p) { if (!PHASES.includes(p)) PHASES.push(p); }
const act = [];
export const PH = {
  on: false, kMax: 0, // kMax: Stärke der stärksten aktiven Phase (z. B. für das Abendrot, das in einer Phase verblasst)
  tick(dt, G) { act.length = 0; PH.kMax = 0; for (const p of PHASES) { p.tick?.(dt, G); if (p.k > 0) { act.push(p); PH.kMax = Math.max(PH.kMax, p.k); } } PH.on = act.length > 0; },
  // Licht: Dunkelheit und Umgebungsfarbe der Lichtkarte (render.js drawLight)
  dark(G, dk) { for (const p of act) if (p.dark) dk = p.dark(G, dk); return dk; },
  amb(dk, top) { let s = null; for (const p of act) if (p.amb) s = p.amb(dk, top) || s; return s; },
  lightMap(lg, lw, lh, ox, oy, dk) { for (const p of act) p.lightMap?.(lg, lw, lh, ox, oy, dk); },
  // Zeichen-Durchgänge: Wasser (unter dem Boden), Boden (unter Figuren), über allem (nach den Kronen), Leuchten (nach dem Licht)
  water(...a) { for (const p of act) p.water?.(...a); },
  ground(...a) { for (const p of act) p.ground?.(...a); },
  over(...a) { for (const p of act) p.over?.(...a); },
  emit(...a) { for (const p of act) p.emit?.(...a); },
  // Deckkraft einer Baumkrone (kurz durchsichtige Bäume)
  canA(x, y) { let a = 1; for (const p of act) if (p.canA) a *= p.canA(x, y); return a; },
};
