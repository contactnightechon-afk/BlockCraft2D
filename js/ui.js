import { registerStern } from './sternenmeer.js';
import { registerFeuer } from './feuerreich.js';
import { registerSkizze } from './skizzenreich.js';
import { registerWasser } from './wasserreich.js';
import { registerSprung, SPRUNG } from './sprungfeder.js';
import { springJump } from './game.js';
import { initChat, openChat, chatOpen } from './chat.js';
// Oberfläche: HUD, Touch-Steuerung, Tastatur, Fenster (Rucksack, Herstellen, Ofen, Truhe, Handel, Schmiede, Brauen, Heim, Karte, Reisen, Tagebuch, Optionen)
import { G, UI, attack, skill, ult, dash, interact, swapHero, give, count, take, craft, canCraft, stationsNear, smeltList, smelt, eat, equipItem, unequip, heroStats, xpNeed,
  travelTo, questTarget, dirWord, placeAt, saveGame, hour, isNight, FURN, travel , floorTap, canFloor, shieldBlock } from './game.js';
import { DB, OBJ, K, name, itemInfo, RARITY, STATION, stackOf, block, isObj , DECOKIND } from './data.js';
import { ART, sheetCell, iconImg, setIcon, mk, tileColor, GKIND } from './art.js';
import { EL, HEROES, MOBS, BOSSES, NPCLOOK } from './entities.js';
import { QUESTS, CHAPTERS, LORE, PUZZLEKINDS, PUZZLEGOAL, ROLE, roleName, HEROHINT } from './story.js';
import { CEL, setCel } from './celshade.js';
import { W, ID, getF, getB, getH, isTree, surf, depthInfo, DIMS, CIVS, regionLv, wonderHere, FL0, isFloorL } from './world.js';
import { citiesNear } from './cities.js';
import { R, screenToWorld, worldToScreen, resize as resizeView } from './render.js';
import { sfx, AU, setVol } from './audio.js';
import { registerRealmItems, realmTheme } from './realms.js';
import { HEARTS, heartSeals } from './hearts.js';
import { caseTab } from './wohltaten.js';
import { kiroTab, kiroTitle, kpCount } from './kirospur.js';
import { nhTab, nhAny } from './nebenherzen.js';
import { $, el, clamp, dist, fmt } from './util.js';

const ui = () => $('#ui');
let dirty = true;
// ---------------------------------------------------------------- Eigene Gegenstände (Tränke, Heimstein, Möbel-Rezepte)
export const CUSTOM = {
  pot_heal: { n: 'Heiltrank', d: 'Heilt die ganze Gruppe um 40 %.', col: ['#ff6a7a', '#c22a45'] },
  pot_energy: { n: 'Funkentrank', d: '+50 Energie für den aktiven Helden.', col: ['#ffe27a', '#c99a1a'] },
  pot_shield: { n: 'Steinhauttrank', d: '90 Sekunden lang deutlich weniger Schaden.', col: ['#7ac8ff', '#2a6ac2'] },
  pot_light: { n: 'Leuchttrank', d: 'Du leuchtest 3 Minuten lang hell – ideal für Höhlen.', col: ['#c8fff0', '#3ab8a0'] },
};
function potionIcon(c1, c2) {
  const c = mk(32, 32), g = c.getContext('2d'); const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(13, 4, 6, 3, '#8a5a2e'); px(12, 7, 8, 2, '#e8e0d0'); px(14, 9, 4, 4, '#d8e8f0'); px(9, 13, 14, 14, '#d8e8f0'); px(8, 15, 16, 10, '#d8e8f0');
  px(10, 16, 12, 10, c2); px(9, 17, 14, 7, c2); px(10, 15, 12, 4, c1); px(11, 17, 3, 5, '#ffffffaa'); px(9, 27, 14, 1, '#00000055');
  g.strokeStyle = '#1a1230'; g.lineWidth = 1; g.strokeRect(8.5, 13.5, 15, 14); return c;
}
export function registerCustom() {
  for (const [k, v] of Object.entries(CUSTOM)) { DB.I.set(k, { k, typ: 'trank', n: v.n, kat: 'Tränke', st: 2, sx: 16 }); setIcon(k, potionIcon(...v.col)); }
  registerRealmItems(); registerStern(); registerFeuer(); registerSprung(); registerSkizze(); registerWasser(); // Sternen-Dimension, Feuerreich, Kritzelreich: Drops, Beute, Rezepte, Wesen
  const planks = [...DB.B.values()].filter(b => /bretter$/i.test(b.n) && !b.shp).map(b => b.id).slice(0, 40);
  const P = [planks.length ? planks : [9]][0], add = (o, st, ...ing) => DB.recipes.push({ o, n: 1, st, ing: ing.map(([alts, n]) => ({ alts: Array.isArray(alts) ? alts : [alts], n })), id: DB.recipes.length, custom: 1 });
  add(OBJ.HOMESTONE, 'table', [3, 8], [P, 4], ['azurite', 1]);
  add(OBJ.BED, 'table', [104, 3], [P, 3]); add(OBJ.DESK, 'table', [P, 4]); add(OBJ.CHAIR, 'table', [P, 2], ['stick', 2]); add(OBJ.SHELF, 'table', [P, 4], [9, 2]);
  add(OBJ.LAMP, 'table', ['copper_ingot', 1], [DB.ids.torch, 2], [102, 1]); add(OBJ.FENCE, 'table', ['stick', 4]); add(OBJ.POT, 'table', [6, 2], [110, 1]);
  add(OBJ.BARREL, 'table', [P, 5]); add(OBJ.CRATE, 'table', [P, 4]); add(OBJ.BANNER, 'loom', [104, 4], ['stick', 1]); add(OBJ.HEARTH, 'table', [3, 8], ['coal', 2]);
  add(OBJ.PTREE, 'table', [6, 2], [8, 3]); add(OBJ.ANVIL, 'table', ['copper_ingot', 6]); add(OBJ.CAULDRON, 'table', ['copper_ingot', 4], [3, 2]); add(OBJ.WELL, 'table', [3, 12], ['stick', 4]);
  add(OBJ.STALL, 'table', [P, 6], [104, 2]); add(OBJ.SIGN, 'hand', [P, 2], ['stick', 1]); add(OBJ.CAMPFIRE, 'hand', ['stick', 3], ['coal', 1]);
  add('pot_heal', 'cauldron', ['berries', 3], [[135, 143], 1]); add('pot_energy', 'cauldron', ['starshard', 1], ['wheat', 2]); add('pot_shield', 'cauldron', ['azurite', 1], [[3, 2], 4]); add('pot_light', 'cauldron', [[155, 143], 2], ['coal', 1]);
}
export function usePotion(i) {
  const s = G.inv[i]; if (!s) return; const k = s.k; const P = G.party[G.act];
  if (k === 'pot_heal') G.party.forEach(Q => Q.hp = Math.min(heroStats(Q).max, Q.hp + heroStats(Q).max * 0.4));
  else if (k === 'pot_energy') P.en = Math.min(100, P.en + 50);
  else if (k === 'pot_shield') G.shieldT = 90; else if (k === 'pot_light') G.lightT = 180; else return;
  s.n--; if (!s.n) G.inv[i] = null; sfx('heal'); UI.toast(CUSTOM[k].n + ' getrunken.'); refresh();
}

// ---------------------------------------------------------------- kleine Bausteine
function uiIcon(idx, size = 40) { const c = mk(size, size), s = sheetCell('ui', idx); if (s) { const b = s.bb, w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, m = Math.max(w, h), k = size / m; c.getContext('2d').drawImage(s.im, s.sx + b[0], s.sy + b[1], w, h, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k); } c.className = 'uic'; return c; }
function itemCanvas(k, size = 32) { const c = mk(size, size); c.getContext('2d').drawImage(iconImg(K(k)), 0, 0, size, size); c.className = 'ico'; return c; }
function cellCanvas(sheet, idx, size = 48) { const c = mk(size, size), s = sheetCell(sheet, idx); if (s) { const b = s.bb, w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, m = Math.max(w, h), k = size / m; c.getContext('2d').drawImage(s.im, s.sx + b[0], s.sy + b[1], w, h, (size - w * k) / 2, size - h * k, w * k, h * k); } return c; }
const rarityOf = k => { if (DB.tool[k]) return Math.min(5, DB.tool[k].tier - 1); const i = itemInfo(k); return clamp(Math.round((i?.st || 0) / 2), 0, 5); };
function btn(txt, cls, f) { const b = el('button', 'btn ' + (cls || ''), txt); b.onclick = e => { e.stopPropagation(); sfx('click'); f?.(e); }; return b; }
export const refresh = () => (dirty = true);

// ---------------------------------------------------------------- HUD aufbauen
export function initUI() {
  const U = ui(); U.innerHTML = `
  <div id="hud">
    <div id="hero-card"><div class="hc-por"></div><div class="hc-info"><div class="hc-name"></div><div class="bar hp"><i></i><b></b></div><div class="bar en"><i></i></div><div class="hc-xp"><i></i></div></div></div>
    <div id="quest"><div class="q-ch"></div><div class="q-t"></div><div class="q-d"></div><div class="q-dist"></div></div>
    <div id="jobs"></div>
    <div id="topright"><div id="clock"></div><div id="coins"></div><canvas id="mini" width="96" height="96"></canvas><div id="loc"></div><div id="menu-btns"></div></div>
    <div id="party"></div>
    <div id="hotbar"></div>
    <div id="feed"></div>
    <div id="toast"></div>
    <div id="bossbar"><div class="bb-n"></div><div class="bar"><i></i></div></div>
    <div id="arrow"></div>
    <div id="pad"><div class="pad-base"><div class="pad-knob"></div></div></div>
    <div id="actions"></div>
    <div id="saved">Gespeichert</div>
  </div>
  <div id="banner"></div><div id="dialog"></div><div id="panel"></div><div id="fade"></div><div id="hurt"></div><div id="ultflash"></div>`;
  // Menüknöpfe
  const mb = $('#menu-btns');
  [['Rucksack', 0, () => openPanel('bag')], ['Herstellen', 1, () => openPanel('bag', { tab: 'craft' })], ['Karte', 2, () => openPanel('map')], ['Tagebuch', 13, () => openPanel('journal')], ['Optionen', 3, () => openPanel('settings')]]
    .forEach(([t, i, f]) => { const b = el('button', 'mbtn'); b.title = t; b.append(uiIcon(i, 30)); b.onclick = () => { sfx('open'); f(); }; mb.append(b); });
  // Aktionsknöpfe
  const A = $('#actions');
  const mk2 = (id, idx, lab, cls) => { const b = el('div', 'act ' + cls); b.id = id; b.append(uiIcon(idx, cls.includes('big') ? 56 : 34)); if (lab) b.append(el('span', 'lab', lab)); b.append(el('div', 'cd')); A.append(b); return b; };
  const bAtk = mk2('b-atk', 4, '', 'big'), bSk = mk2('b-sk', 8, '', 'sk'), bUl = mk2('b-ul', 9, '', 'ul'), bDa = mk2('b-da', 10, '', 'da'), bAc = mk2('b-ac', 11, 'Aktion', 'ac'), bMi = mk2('b-mi', 5, 'Abbauen', 'mi'), bDi = mk2('b-di', 7, 'Graben', 'di');
  hold(bAtk, v => G.input.atk = v); tapB(bSk, skill); tapB(bUl, ult); tapB(bDa, dash); hold(bMi, v => G.input.mineHold = v); hold(bDi, v => G.input.dig = v);
  const bFl = mk2('b-fl', 7, 'Boden', 'fl'); bFl.innerHTML = '<canvas width="28" height="28" class="flic"></canvas><span class="lab">Boden</span>'; drawFloorIcon(bFl.querySelector('canvas'));
  tapB(bFl, toggleFloor);
  const bJu = mk2('b-ju', 10, 'Springen', 'ju'); bJu.innerHTML = '<canvas width="32" height="32" class="juic"></canvas><span class="lab">Springen</span>'; tapB(bJu, springJump); // nur sichtbar mit angezogener Sprungfeder
  // Questbox antippen: einklappen
  const qb = $('#quest'); qb.classList.toggle('min', localStorage.bcpQmin === '1'); qb.onpointerdown = e => { e.stopPropagation(); qb.classList.toggle('min'); localStorage.bcpQmin = qb.classList.contains('min') ? '1' : '0'; };
  applyLayout();
  hold(bAc, v => { if (v) { if (G.ctx) { interact(G.ctx); G._acMine = false; } else { G.input.mineHold = true; G._acMine = true; } } else if (G._acMine) { G.input.mineHold = false; G._acMine = false; } });
  initPad(); initWorldTouch(); initKeys(); initChat($('#hud'));
  Object.assign(UI, { toast, banner, dialog, say, panel: openPanel, refresh, pickup, bossBar, hurt, react: () => 0, chapter, sleep, fade, ultFlash, saved: showSaved, mapDirty: () => (miniT = 0) });
}
const helpHTML = () => `<b>Steuerung am Handy</b><br>Links ziehen: laufen · ⚔ angreifen (halten) · E-Knopf: Fertigkeit · Stern: Ulti · Wind: ausweichen<br>Aktion: reden, öffnen, benutzen – sonst abbauen (halten) · Spitzhacke: abbauen (halten)<br>Block antippen und halten: abbauen · leeres Feld antippen: Block aus der Hand setzen<br>Graben (halten) = eine Ebene tiefer · Boden: Bodenfeld antippen = abbauen oder legen, doppelt tippen = ganzer Raum<br>Questbox antippen: ein- und ausklappen · Knopfgröße und Linkshänder: Optionen<br>Heldenbilder rechts antippen: Held wechseln · Helden nacheinander einsetzen löst Element-Reaktionen aus<br><br><b>Welt</b><br>Wegsteine berühren, dann über die Karte reisen · Betten: ab 18 Uhr schlafen, setzen den Erwachpunkt · Lagerfeuer heilen die Gruppe<br>In Höhlen führen Leitern je eine Ebene hinauf (grüner Pfeil auf der Karte) · Biom-Herzen heilen schenkt Gaben (Tagebuch → Siegel)<br>Ohnmacht: Die Gruppe erwacht am Erwachpunkt, 10 % der Münzen bleiben als Beutel am Ohnmachtsort liegen · offene Fenster halten das Spiel an<br><br><b>Tastatur</b><br>WASD laufen · J angreifen · K abbauen · G graben · E Fertigkeit · Q Ulti · Umschalt ausweichen · Leertaste springen (mit Sprungfeder) · F Aktion · H Held wechseln · T Chat (/hilfe: Befehle) · 1–9 Schnellleiste · I Rucksack · C Herstellen · M Karte · N Tagebuch · Esc Menü<br>Maus: Links abbauen/angreifen, Rechts bauen`;
// Knopfgröße und Linkshänder (Optionen)
function applyLayout() { const r = document.documentElement.style; r.setProperty('--bsz', localStorage.bcpBsz || '1'); document.body.classList.toggle('lefty', localStorage.bcpLefty === '1'); }
// ---------------------------------------------------------------- Einführung: Hinweise nur für Dinge, die später dazukommen
// (alle Knöpfe sind von Anfang an da – Ausweichen, Fertigkeit, Ulti, Graben und Boden stehen im Tagebuch unter „Wie geht das?“)
const LEARN = {
  party: ['Gruppe', 'Ein Gefährte ist dabei! Tippe auf sein Bild rechts (H), um zu wechseln. Elemente nacheinander eingesetzt lösen Reaktionen aus.'],
  craft: ['Herstellen', 'Herstellen: Im Rucksack unter „Herstellen“ baust du aus Holz eine Werkbank. An ihr entstehen Werkzeuge.'],
};
function learnTick() {
  // Wer schon gespielt hat (älterer Spielstand), bekommt sofort alle Knöpfe
  const F = G.flags; if (!F.learn) F.learn = G.qi > 1 || G.playTime > 120 ? Object.fromEntries(Object.keys(LEARN).map(k => [k, 1])) : {};
  const L = F.learn, P = G.party[G.act], p = G.player;
  if (!G.dlg && !G.panel && performance.now() > (learnTick.t || 0)) { // höchstens ein neuer Hinweis auf einmal
    const want = { party: () => G.party.length >= 2, craft: () => G.qi === 2 };
    for (const k in want) if (!L[k] && want[k]()) { L[k] = 1; const [t, d] = LEARN[k]; banner('Neu: ' + t, '', null); setTimeout(() => toastLong(d), 2300); learnTick.t = performance.now() + 9000; break; }
  }
}
function toastLong(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on', 'long'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on', 'long'), 6500); }
function drawFloorIcon(c) { const g = c.getContext('2d'), P = ['#5a3a22', '#a8743e', '#c99250', '#e2b06a'];
  for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const row = y >> 2, seam = (y & 3) === 3 || ((x + row * 5) % 7 === 0); g.fillStyle = x === 0 || y === 0 || x === 13 || y === 13 ? P[0] : seam ? P[1] : (x + y) % 9 === 0 ? P[3] : P[2]; g.fillRect(x * 2, y * 2, 2, 2); } }
export function toggleFloor() {
  G.floorMode = !G.floorMode; G.floorFill = null; $('#b-fl')?.classList.toggle('active', G.floorMode); sfx('tab');
  toast(G.floorMode ? 'Bodenmodus: Felder antippen → Boden aus dem gehaltenen Block. Im geschlossenen Raum zweimal tippen = ganzes Fundament. Ohne Block: Boden aufheben.' : 'Bodenmodus aus.');
}
function hold(b, f) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('on'); f(true); });
  const up = e => { b.classList.remove('on'); f(false); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
}
function tapB(b, f) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); f(); setTimeout(() => b.classList.remove('on'), 120); }); }

// Schwebender Stick (linke Bildschirmhälfte)
let padId = null, padO = null;
function initPad() {
  const pad = $('#pad'), base = pad.querySelector('.pad-base'), knob = pad.querySelector('.pad-knob');
  const cv = $('#game');
  const start = e => { if (padId !== null || (localStorage.bcpLefty === '1' ? e.clientX < innerWidth * 0.55 : e.clientX > innerWidth * 0.45) || G.panel || G.dlg) return false; padId = e.pointerId; padO = [e.clientX, e.clientY]; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; pad.classList.add('on'); return true; };
  cv.addEventListener('pointerdown', e => { if (start(e)) { e.preventDefault(); cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== padId) return; let dx = e.clientX - padO[0], dy = e.clientY - padO[1]; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx = dx / l * m; dy = dy / l * m; } knob.style.transform = `translate(${dx}px,${dy}px)`; G.input.mx = dx / m; G.input.my = dy / m; });
  const end = e => { if (e.pointerId !== padId) return; padId = null; pad.classList.remove('on'); knob.style.transform = ''; G.input.mx = G.input.my = 0; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
// Tippen in die Welt: Abbauen (halten), Bauen, Reden
function initWorldTouch() {
  const cv = $('#game'); let tid = null;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerId === padId || G.panel || G.dlg || !G.player) return; if (e.clientX < innerWidth * 0.45 && e.pointerType === 'touch') return;
    const w = screenToWorld(e.clientX, e.clientY), x = Math.floor(w.x), y = Math.floor(w.y + 0.25), p = G.player;
    for (const n of G.npcs) if (dist(n.x, n.y - 0.5, w.x, w.y) < 0.8 && dist(n.x, n.y, p.x, p.y) < 3) { interact({ kind: 'npc', n }); return; }
    for (const m of G.mobs) if (m.D.touch && dist(m.x, m.y - 1, w.x, w.y) < 0.9 && dist(m.x, m.y, p.x, p.y) < 3.5) { interact({ kind: 'mob', m }); return; }
    if (dist(x + 0.5, y + 0.5, p.x, p.y) > 3.8) { if (e.button === 0 && e.pointerType === 'mouse') attack(); return; }
    const b = getB(G.L, x, y);
    if (G.floorMode && (!b || DECOKIND[b] === 'f')) { floorTap(x, y); return; }
    if (e.button === 2 || (!b && G.inv[G.sel] && (typeof G.inv[G.sel].k === 'number' || G.inv[G.sel].k === 'fr_cool' || G.inv[G.sel].k === 'sk_pencil' || G.inv[G.sel].k === 'sk_boat'))) { if (placeAt(x, y)) return; }
    if (b) { const it = G.ctx; if (it?.kind === 'obj' && it.x === x && it.y === y && (e.button !== 0 || e.pointerType !== 'mouse' || true)) { const lab = it.label; if (!['Abbauen'].includes(lab) && isObj(b) && !FURN.has(b)) { interact(it); return; } }
      tid = e.pointerId; G.tapT = { x, y, until: 1e15 }; G.input.mineHold = true; cv.setPointerCapture(e.pointerId); return; }
    if (e.pointerType === 'mouse' && e.button === 0) attack();
  });
  const end = e => { if (e.pointerId !== tid) return; tid = null; G.tapT = null; G.input.mineHold = false; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('contextmenu', e => e.preventDefault());
}
const KEYS = {};
function initKeys() {
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (KEYS[k]) return; KEYS[k] = 1;
    if (k === 'escape') { if (G.panel) closePanel(); else if (G.dlg) closeDialog(); else openPanel('settings'); return; }
    if (G.dlg && (k === ' ' || k === 'enter' || k === 'f')) { $('#dialog').click(); return; }
    if (k === 'i' || k === 'tab') { e.preventDefault(); G.panel === 'bag' ? closePanel() : openPanel('bag'); return; }
    if (k === 'c') { G.panel === 'bag' && PO.tab === 'craft' ? closePanel() : openPanel('bag', { tab: 'craft' }); return; } if (k === 'm') { G.panel === 'map' ? closePanel() : openPanel('map'); return; } if (k === 'n') { G.panel === 'journal' ? closePanel() : openPanel('journal'); return; }
    if (G.panel) return;
    if ((k === 't' || k === '/') && !G.dlg && !chatOpen()) { e.preventDefault(); for (const q in KEYS) KEYS[q] = 0; G.input.mx = G.input.my = 0; G.input.atk = G.input.mineHold = G.input.dig = false; openChat(k === '/' ? '/' : ''); return; }
    if (k >= '1' && k <= '9') { G.sel = +k - 1; sfx('tab'); refresh(); }
    if (k === ' ') { e.preventDefault(); springJump(); } // Sprungtaste (nur mit Sprungfeder)
    if (k === 'e') skill(); if (k === 'q') ult(); if (k === 'shift') dash(); if (k === 'f') { if (G.ctx) interact(G.ctx); }
    if (k === 'b') toggleFloor(); if (k === 'j') G.input.atk = true; if (k === 'k') G.input.mineHold = true; if (k === 'g') G.input.dig = true;
    if (k === 'h') { for (let i = 1; i <= G.party.length; i++) { const j = (G.act + i) % G.party.length; if (G.party[j].hp > 0) { swapHero(j); break; } } }
    keyMove();
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); KEYS[k] = 0; if (k === 'j') G.input.atk = false; if (k === 'k') G.input.mineHold = false; if (k === 'g') G.input.dig = false; keyMove(); });
  addEventListener('wheel', e => { if (G.panel) return; G.sel = (G.sel + (e.deltaY > 0 ? 1 : 8)) % 9; refresh(); });
  addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = 0; G.input.mx = G.input.my = 0; G.input.atk = G.input.mineHold = G.input.dig = false; });
}
function keyMove() { if (padId !== null) return; const x = (KEYS.d || KEYS.arrowright ? 1 : 0) - (KEYS.a || KEYS.arrowleft ? 1 : 0), y = (KEYS.s || KEYS.arrowdown ? 1 : 0) - (KEYS.w || KEYS.arrowup ? 1 : 0); G.input.mx = x; G.input.my = y; }

// ---------------------------------------------------------------- HUD je Bild aktualisieren
let miniT = 0, feedN = 0, qtT = 0, qtC = null;
// Nur schreiben, was sich geändert hat: jede DOM-Änderung kostet am Handy Stil- und Layout-Arbeit
const setTxt = (e, v) => { if (e && e._t !== v) { e._t = v; e.textContent = v; } }, setHTML = (e, v) => { if (e && e._h !== v) { e._h = v; e.innerHTML = v; } };
const setW = (e, pct) => { const v = Math.round(Math.max(0, Math.min(100, pct)) * 2) / 2; if (e && e._w !== v) { e._w = v; e.style.width = v + '%'; } };
const setVar = (e, k, v) => { if (!e) return; const c = e._v || (e._v = {}); if (c[k] !== v) { c[k] = v; e.style.setProperty(k, v); } }, setDisp = (e, v) => { if (e._d !== v) { e._d = v; e.style.display = v; } };
export function frameUI(dt) {
  { const fb = $('#b-fl'); if (fb && !fb._on) { fb._on = 1; fb.classList.add('show'); } }
  { const jb = $('#b-ju'), on = G.equip[SPRUNG.slot]?.k === SPRUNG.k; if (jb && jb._on !== on) { jb._on = on; jb.classList.toggle('show', on); if (on) { const c = jb.querySelector('canvas'), cx = c.getContext('2d'); cx.clearRect(0, 0, 32, 32); cx.drawImage(iconImg(SPRUNG.k), 0, 0, 32, 32); } } } // Sprung-Knopf // Boden-Knopf immer da (am Handy gibt es keine B-Taste)
  if (!G.player) return;
  const P = G.party[G.act], S = heroStats(P);
  if (dirty) { dirty = false; drawHotbar(); drawParty(); drawQuest(); drawJobs(); $('#coins').innerHTML = '<i class="coin"></i>' + fmt(G.coins); }
  // Heldenkarte
  const hc = $('#hero-card'); if (hc.dataset.h !== P.id) { hc.dataset.h = P.id; const por = hc.querySelector('.hc-por'); por.innerHTML = ''; por.append(cellCanvas(P.def.sheet, 0, 52)); por.style.setProperty('--el', EL[P.def.el].col); }
  setHTML(hc.querySelector('.hc-name'), `<b>${P.def.n}</b> <span class="el" style="color:${EL[P.def.el].col}">${EL[P.def.el].n}</span> <span class="lv">Stufe ${G.lv}</span>`);
  setW(hc.querySelector('.hp i'), P.hp / S.max * 100); setTxt(hc.querySelector('.hp b'), Math.ceil(P.hp) + ' / ' + S.max);
  setW(hc.querySelector('.en i'), P.en); setW(hc.querySelector('.hc-xp i'), G.xp / xpNeed(G.lv) * 100);
  // Uhr
  const h = hour(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
  setHTML($('#clock'), `<span class="${isNight() ? 'moon' : 'sun'}"></span>Tag ${G.day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
  // Knöpfe: Abklingzeit, Energie, Kontext
  const sk = $('#b-sk .cd'); setVar(sk, '--p', Math.round(P.cdE / P.def.skill.cd * 50) / 50); setTxt(sk, P.cdE > 0 ? '' + Math.ceil(P.cdE) : '');
  const ul = $('#b-ul'); setVar(ul, '--e', Math.round(Math.min(1, P.en / P.def.ult.cost) * 50) / 50); ul.classList.toggle('ready', P.en >= P.def.ult.cost); setVar(ul, '--c', EL[P.def.el].col);
  setVar($('#b-sk'), '--c', EL[P.def.el].col);
  const ac = $('#b-ac .lab'), lab = G.ctx?.label || 'Abbauen'; setTxt(ac, lab); $('#b-ac').classList.toggle('hot', !!G.ctx);
  $('#b-di').classList.toggle('active', !!G.dig); setVar($('#b-di .cd'), '--p', G.dig ? Math.round((1 - G.dig.p) * 50) / 50 : 0);
  // Ort
  if ((miniT -= dt) <= 0) { miniT = 0.35; drawMini(); learnTick(); const p = G.player; $('#loc').textContent = G.L === 0 ? surfName(p) : isFloorL(G.L) ? floorName(p) + '\n' + (G.L - FL0) + '. Obergeschoss' : depthInfo(G.L).n + (G.L < 100 ? ' · Tiefe ' + G.L : ''); drawParty(); }
  // Leitfaden-Pfeil
  if ((qtT -= dt) <= 0) { qtT = 0.3; qtC = questTarget(); }
  const tg = qtC, ar = $('#arrow'); const p = G.player;
  if (tg?.hint) { setDisp(ar, 'none'); setTxt($('#quest .q-dist'), tg.hint); }
  else if (tg && dist(tg.x, tg.y, p.x, p.y) > 6) { const s = worldToScreen(tg.x, tg.y), cx = innerWidth / 2, cy = innerHeight / 2, a = Math.atan2(s.y - cy, s.x - cx), r = Math.min(innerWidth, innerHeight) * 0.36;
    setDisp(ar, 'block'); const tr = `translate(${Math.round(cx + Math.cos(a) * r)}px,${Math.round(cy + Math.sin(a) * r)}px) rotate(${a.toFixed(2)}rad)`; if (ar._tr !== tr) { ar._tr = tr; ar.style.transform = tr; }
    setTxt($('#quest .q-dist'), (tg.label ? tg.label + ' · ' : '') + Math.round(dist(tg.x, tg.y, p.x, p.y)) + ' m ' + dirWord(tg.x - p.x, tg.y - p.y)); }
  else { setDisp(ar, 'none'); setTxt($('#quest .q-dist'), tg ? 'Ziel in der Nähe' : ''); }
  if (G.shieldT > 0) G.shieldT -= dt; if (G.lightT > 0) G.lightT -= dt;
}
// Im Obergeschoss: Name der Stadt, in der das Haus steht (auch wenn sie noch nicht entdeckt ist)
function floorName(p) { const c = citiesNear(p.x, p.y).find(c => c.city && p.x >= c.x0 && p.y >= c.y0 && p.x < c.x0 + c.w && p.y < c.y0 + c.h); return c ? c.name : surfName(p).split('\n')[0]; }
function surfName(p) { const s = surf(Math.floor(p.x), Math.floor(p.y)), wz = wonderHere(Math.floor(p.x), Math.floor(p.y)); if (wz && wz.d < 0.9) return wz.site.n + '\nGegner Stufe ' + regionLv(Math.floor(p.x), Math.floor(p.y)); for (const st of G.known.values()) if (st.L === 0 && st.type === 'village' && dist(st.x, st.y, p.x, p.y) < 16) return st.name; return (BIOMES_N[s.bi] || s.bi) + '\nGegner Stufe ' + regionLv(Math.floor(p.x), Math.floor(p.y)); }
const BIOMES_N = { meadow: 'Sonnenwiese', flowers: 'Blütenfeld', forest: 'Eichenwald', birch: 'Birkenhain', autumn: 'Herbstwald', cherry: 'Kirschhain', taiga: 'Lärchentaiga', snow: 'Schneeland', desert: 'Glutwüste', savanna: 'Savanne', jungle: 'Smaragddschungel', swamp: 'Nebelsumpf', mystic: 'Mystischer Wald', basalt: 'Basaltland', beach: 'Muschelstrand', ocean: 'Weites Meer', mountain: 'Felsgebirge', wisteria: 'Glyzinienhain', ancient: 'Urwald', highland: 'Felshochland', shroom: 'Pilzwald' };
function drawHotbar() {
  const H = $('#hotbar'); H.innerHTML = '';
  for (let i = 0; i < 9; i++) { const s = G.inv[i], d = el('div', 'slot' + (i === G.sel ? ' sel' : '')); if (s) { d.append(itemCanvas(s.k, 30)); if (s.n > 1) d.append(el('b', 'n', s.n)); if (s.du != null && DB.tool[s.k]) { const q = s.du / DB.tool[s.k].du; const du = el('i', 'du', ''); du.style.cssText = `width:${q * 80}%;background:${q > 0.5 ? '#7fe07a' : q > 0.2 ? '#ffd34a' : '#ff5a5a'}`; d.append(du); } }
    d.append(el('span', 'k', i + 1));
    d.onpointerdown = e => { e.stopPropagation(); if (G.sel === i && s) { slotAction(i); return; } G.sel = i; sfx('tab'); refresh(); }; H.append(d); }
  const s = G.inv[G.sel]; const nm = $('#hotbar').appendChild(el('div', 'hb-name', s ? name(s.k) : ''));
}
function slotAction(i) { const s = G.inv[i]; if (!s) return; if (DB.food[s.k]) return eat(i); if (CUSTOM[s.k]) return usePotion(i); if (DB.eqw[s.k]) return equipItem(i); openPanel('bag', { sel: i }); }
function drawParty() {
  const P0 = $('#party'); P0.innerHTML = '';
  G.party.forEach((P, i) => { const S = heroStats(P), d = el('div', 'pm' + (i === G.act ? ' pm-on' : '') + (P.hp <= 0 ? ' down' : '')); d.style.setProperty('--c', EL[P.def.el].col);
    d.append(cellCanvas(P.def.sheet, 0, 40)); d.append(el('div', 'pm-hp', `<i style="width:${P.hp / S.max * 100}%"></i>`)); d.append(el('span', 'pm-k', i + 1));
    if (P.en >= P.def.ult.cost) d.append(el('span', 'pm-ult', '★'));
    d.onpointerdown = e => { e.stopPropagation(); swapHero(i); }; P0.append(d); });
}
function drawQuest() {
  const q = QUESTS[G.qi], Q = $('#quest');
  if (!q) { Q.querySelector('.q-ch').textContent = 'Alle Kapitel abgeschlossen'; Q.querySelector('.q-t').textContent = 'Freie Erkundung'; Q.querySelector('.q-d').textContent = 'Dimensionen, Rätsel und Bosse warten.'; return; }
  const ch = CHAPTERS[q.ch]; Q.querySelector('.q-ch').textContent = ch.n + ' · ' + ch.t; Q.querySelector('.q-t').textContent = q.t;
  let prog = ''; const s = q.s;
  if (s.kill) prog = ` (${G.qp}/${s.n})`; if (s.get) { const ks = { logs: 1, stone: 1 }[s.get] ? null : [K(s.get)]; const have = ks ? count(ks[0]) : (s.get === 'logs' ? [7, 6000, 6001, 6002, 6003, 6004, 6005, 6017, 250, 414, 682, 141] : [3, 2, 148, 149, 150]).reduce((a, k) => a + count(k), 0); prog = ` (${Math.min(have, s.n)}/${s.n})`; }
  if (s.solve) prog = ` (${Math.min(s.solve === 'any' ? G.stats.solvedIds.length : G.stats.solved[s.solve] || 0, s.n)}/${s.n})`; if (s.wp) prog = ` (${Math.min(G.wps.length, s.wp)}/${s.wp})`; if (s.lore) prog = ` (${Math.min(G.stats.lore.length, s.lore)}/${s.lore})`;
  const pr = (a, b) => ` (${Math.min(a, b)}/${b})`;
  if (s.hearts) prog = pr(heartSeals(), s.hearts); if (s.boss) prog = pr(Object.values(G.stats.bosses).reduce((a, b) => a + b, 0), s.boss); if (s.bosses) prog = pr(Object.keys(G.stats.bosses).length, s.bosses);
  if (s.depth) prog = ` (Tiefe ${Math.min(G.stats.depthMax || 0, s.depth)}/${s.depth})`; if (s.dims) prog = pr(G.stats.dims.length, s.dims); if (s.realms) prog = pr([100, 101, 102, 103].filter(L => G.flags['realm:' + L]).length, s.realms);
  if (s.free) prog = G.npcs.some(n => n.role === 'captive') ? ' (Befreie ihn!)' : G.flags.captiveAt ? ' (Kehre zum besiegten Wächter zurück)' : '';
  Q.querySelector('.q-d').textContent = q.d + prog;
}
function drawJobs() { const J = $('#jobs'); J.innerHTML = ''; for (const j of G.jobs) J.append(el('div', 'job' + (j.done ? ' done' : ''), (j.done ? '✓ ' : '') + (j.kind === 'kill' ? `${MOBS[j.m]?.n || j.m} ${j.have}/${j.n}` : j.kind === 'get' ? `${j.label} ×${j.n}` : 'Ein Rätsel lösen') + ` <small>· ${j.gname}</small>`)); }
// Minikarte
const KCOL = { grass: '#8ad66a', grass_deep: '#6fc062', forest: '#5fae5a', jungle: '#3fa85a', autumn: '#b5c560', cherry: '#93d47a', mystic: '#5fa89a', snow: '#eef6ff', sand: '#f1dc9c', desert: '#efc37a', dirt: '#b98a5a', mud: '#7b6a4e', path: '#d8bf8a', stone: '#8c8f9a', deep: '#6a6478', night: '#4c4660', basalt: '#4b4752', ash: '#8a8590', brick: '#9a9aa4', mossbrick: '#87987e', plank: '#c8955a' };
const colCache = new Map();
function colOf(id) { let c = colCache.get(id); if (c) return c; if (id === ID.water) c = '#4c96d8'; else if (id === ID.lava) c = '#ff7a2a'; else if (!id) c = '#00000000'; else if (GKIND[id]) c = KCOL[GKIND[id]]; else { const b = block(id); c = b ? tileColor(b.tl[0]) : '#888'; } c ||= '#888'; colCache.set(id, c); return c; }
function mapColor(L, x, y) { const b = getB(L, x, y); if (b) { if (isTree(L, x, y)) return '#2f6b3a'; if (isObj(b)) return '#ffd98a'; const d = block(b); if (d && !d.ns) return shadeC(colOf(b), 0.8); } const f = getF(L, x, y); let c = colOf(f); const h = L === 0 ? getH(L, x, y) : 0; return h ? shadeC(c, 1 + h * 0.08) : c; }
function shadeC(c, k) { if (c[0] !== '#') { const m = c.match(/\d+/g); if (!m) return c; return `rgb(${Math.min(255, m[0] * k) | 0},${Math.min(255, m[1] * k) | 0},${Math.min(255, m[2] * k) | 0})`; } const n = parseInt(c.slice(1, 7), 16); return `rgb(${Math.min(255, (n >> 16) * k) | 0},${Math.min(255, ((n >> 8) & 255) * k) | 0},${Math.min(255, (n & 255) * k) | 0})`; }
// Leiter nach oben (Höhlen): kleiner grüner Pfeil statt Quadrat
const UPPX = ['..#..', '.###.', '#####', '.###.', '.###.'];
function drawUp(g, X, Y) { X = Math.round(X) - 2; Y = Math.round(Y) - 2; g.fillStyle = '#10261a'; g.fillRect(X - 1, Y - 1, 7, 7); g.fillStyle = '#7dff9a'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (UPPX[y][x] === '#') g.fillRect(X + x, Y + y, 1, 1); }
const markCol = s => s.type === 'village' ? '#ffd34a' : s.type === 'dungeon' ? '#ff6a6a' : s.type === 'heart' ? '#ff8ad8' : '#7fe0ff';
// Kartensymbole (5×5 Pixel, dunkler Rand): eigene Form je Art statt bunter Quadrate
const MARKS = {
  village: ['..#..', '.###.', '#####', '.#.#.', '.###.'], dungeon: ['#.#.#', '#####', '#.#.#', '#####', '##.##'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'], place: ['..#..', '.###.', '#####', '.###.', '..#..'], wp: ['.###.', '.#.#.', '.###.', '.###.', '#####'], up: UPPX };
const MCOL = { village: '#ffd34a', dungeon: '#ff6a6a', heart: '#ff8ad8', place: '#7fe0ff', wp: '#b9a2ff', up: '#7dff9a' };
const markKind = s => s.type === 'village' || s.type === 'dungeon' || s.type === 'heart' ? s.type : s.type === 'ladder' ? 'up' : 'place';
function drawMark(g, X, Y, kind) { const P = MARKS[kind]; X = Math.round(X) - 2; Y = Math.round(Y) - 2; g.fillStyle = '#10121e'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (P[y][x] === '#') g.fillRect(X + x - 1, Y + y - 1, 3, 3); g.fillStyle = MCOL[kind]; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (P[y][x] === '#') g.fillRect(X + x, Y + y, 1, 1); }
const MURL = {};
function markImg(kind) { if (!MURL[kind]) { const c = mk(7, 7); drawMark(c.getContext('2d'), 3, 3, kind); MURL[kind] = c.toDataURL(); } return `<img class="lg-i" src="${MURL[kind]}">`; }
// Unerforschtes: dunkler Nebel mit Raster statt Meeresblau
let FOGP = null;
function fogFill(g, w, h, L) { if (L !== 0) { g.fillStyle = '#120e1c'; g.fillRect(0, 0, w, h); return; } if (!FOGP) { const c = mk(4, 4), q = c.getContext('2d'); q.fillStyle = '#23283a'; q.fillRect(0, 0, 4, 4); q.fillStyle = '#2b3147'; q.fillRect(0, 0, 2, 2); q.fillRect(2, 2, 2, 2); FOGP = g.createPattern(c, 'repeat'); } g.fillStyle = FOGP; g.fillRect(0, 0, w, h); }
function drawMini() {
  const c = $('#mini'), g = c.getContext('2d'), p = G.player, R0 = 48, px = Math.floor(p.x), py = Math.floor(p.y);
  const flo = isFloorL(G.L), ML = flo ? 0 : G.L; fogFill(g, 96, 96, ML);
  for (let y = -R0; y < R0; y++) for (let x = -R0; x < R0; x++) { if (x * x + y * y > R0 * R0) continue; const cx2 = Math.floor((px + x) / 32), cy2 = Math.floor((py + y) / 32); if (!W.chunks.has(ML + ':' + cx2 + ',' + cy2)) continue; g.fillStyle = flo && getF(G.L, px + x, py + y) ? mapColor(G.L, px + x, py + y) : mapColor(ML, px + x, py + y); g.fillRect(x + R0, y + R0, 1, 1); }
  let lad = null, ld = 1e9;
  for (const s of G.known.values()) if (s.L === G.L) { const X = s.x - px + R0, Y = s.y - py + R0;
    if (s.type === 'ladder') { const d = Math.hypot(s.x - px, s.y - py); if (d < ld) { ld = d; lad = s; } if ((X - R0) ** 2 + (Y - R0) ** 2 < (R0 - 3) ** 2) drawUp(g, X, Y); continue; }
    if ((X - R0) ** 2 + (Y - R0) ** 2 > (R0 - 3) ** 2) continue; drawMark(g, X, Y, markKind(s)); }
  for (const w of G.wps) if ((w.L ?? 0) === G.L) { const X = w.x - px + R0, Y = w.y - py + R0; if ((X - R0) ** 2 + (Y - R0) ** 2 < (R0 - 3) ** 2) drawMark(g, X, Y, 'wp'); }
  // nächste bekannte Leiter außerhalb der Minikarte: Pfeil am Rand zeigt die Richtung
  if (lad && ld > R0 - 4) { const X = (lad.x - px) / ld * (R0 - 5), Y = (lad.y - py) / ld * (R0 - 5); drawUp(g, X + R0, Y + R0); }
  for (const m of G.mobs) if (m.hostile) { g.fillStyle = '#ff4a4a'; g.fillRect(m.x - px + R0, m.y - py + R0, 2, 2); }
  for (const n of G.npcs) { g.fillStyle = '#fff'; g.fillRect(n.x - px + R0, n.y - py + R0, 2, 2); }
  const tg = qtC; if (tg && !tg.hint) { let X = tg.x - px, Y = tg.y - py; const l = Math.hypot(X, Y); if (l > R0 - 4) { X = X / l * (R0 - 4); Y = Y / l * (R0 - 4); } g.fillStyle = '#ffe27a'; g.save(); g.translate(X + R0, Y + R0); g.rotate(Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore(); }
  g.fillStyle = '#fff'; g.fillRect(R0 - 2, R0 - 2, 4, 4); g.fillStyle = '#1a1230'; g.fillRect(R0 - 1, R0 - 1, 2, 2);
}

// ---------------------------------------------------------------- Meldungen
let toastT = 0;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function pickup(k, n) { const F = $('#feed'), row = el('div', 'fr'); row.append(itemCanvas(k, 22)); row.append(el('span', '', `+${n} ${k === 'coin' ? 'Münzen' : name(k)}`)); F.prepend(row); setTimeout(() => row.classList.add('out'), 2200); setTimeout(() => row.remove(), 2700); while (F.children.length > 5) F.lastChild.remove(); }
const bannerQ = []; let bannerOn = false;
function banner(title, sub, icon) { bannerQ.push([title, sub, icon]); if (!bannerOn) nextBanner(); }
function nextBanner() { const b = bannerQ.shift(); if (!b) { bannerOn = false; return; } bannerOn = true; const B = $('#banner'); B.innerHTML = `<div class="bn-l"></div><div class="bn-t">${b[0]}</div><div class="bn-s">${b[1] || ''}</div><div class="bn-l"></div>`; if (b[2]) B.prepend(itemCanvas(b[2], 64)); B.className = 'on'; setTimeout(() => { B.className = ''; setTimeout(nextBanner, 350); }, 2400); }
function bossBar(m) { const B = $('#bossbar'); if (!m || m.dead) { B.classList.remove('on'); return; } B.classList.add('on'); B.querySelector('.bb-n').textContent = m.D.n + ' · Stufe ' + m.lv; B.querySelector('i').style.width = Math.max(0, m.hp / m.max * 100) + '%'; }
function hurt() { const h = $('#hurt'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); }
function ultFlash(H) { const f = $('#ultflash'); f.innerHTML = ''; f.append(cellCanvas(H.sheet, 15, 160)); f.append(el('div', 'uf-t', H.ult.n)); f.style.setProperty('--c', EL[H.el].col); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
function showSaved() { const s = $('#saved'); s.classList.add('on'); setTimeout(() => s.classList.remove('on'), 1400); }
function fade(f) { const F = $('#fade'); F.classList.add('on'); setTimeout(() => { f(); setTimeout(() => F.classList.remove('on'), 120); }, 380); }
function sleep() { fade(() => toast('Ihr schlaft bis zum Morgen. Alle sind erholt.')); }
function chapter(ch) { G.dlg = 'chapter'; const D = $('#dialog'); D.className = 'chapter on'; D.innerHTML = `<div class="ch-n">${ch.n}</div><div class="ch-t">${ch.t}</div><div class="ch-d">${ch.d}</div><div class="ch-tap">Tippen zum Fortfahren</div>`; sfx('quest'); D.onclick = () => { D.className = ''; G.dlg = null; sfx('click'); }; }

// ---------------------------------------------------------------- Dialoge
function say(text) { dialog(null, [text], []); }
function dialog(npc, lines, opts = [], onEnd) {
  G.dlg = 'talk'; let i = 0; const D = $('#dialog'); D.className = 'on';
  const show = () => {
    D.innerHTML = ''; const box = el('div', 'dlg');
    if (npc) { const por = el('div', 'dl-por'); por.append(cellCanvas(npc.look[0], npc.look[1], 72)); box.append(por); box.append(el('div', 'dl-name', `${npc.name} <small>${roleName(npc)}${CIVS[npc.civ] ? ' · ' + CIVS[npc.civ].n : ''}</small>`)); }
    const tx = el('div', 'dl-text'); box.append(tx); const full = lines[i]; let k = 0; tx.textContent = '';
    const tw = setInterval(() => { k += 2; tx.textContent = full.slice(0, k); if (k >= full.length) clearInterval(tw); }, 16);
    const last = i >= lines.length - 1;
    if (last && opts.length) { const ob = el('div', 'dl-opts'); for (const o of opts) ob.append(btn(o.t, 'opt', () => { close(); o.f(); })); ob.append(btn('Tschüss', 'opt ghost', close)); box.append(ob); }
    else box.append(el('div', 'dl-next', last ? '✕' : '▼'));
    D.append(box);
    D.onclick = e => { if (e.target.closest('.dl-opts')) return; if (k < full.length) { k = full.length; tx.textContent = full; return; } sfx('click'); if (last) { if (!opts.length) close(); } else { i++; show(); } };
  };
  const close = () => { D.className = ''; D.innerHTML = ''; G.dlg = null; onEnd?.(); };
  show();
}
function closeDialog() { const D = $('#dialog'); D.className = ''; D.innerHTML = ''; G.dlg = null; }

// ---------------------------------------------------------------- Fenster
let PO = {};
export function openPanel(kind, opts = {}) {
  G.panel = kind; PO = opts; const P = $('#panel'); P.className = 'on'; sfx('open'); G.input.mx = G.input.my = 0; G.input.atk = G.input.mineHold = false;
  renderPanel();
}
export function closePanel() { $('#panel').className = ''; $('#panel').innerHTML = ''; G.panel = null; sfx('close'); refresh(); }
function frame(title, tabs, cur, onTab) {
  const P = $('#panel'); P.innerHTML = ''; const w = el('div', 'win'); const hd = el('div', 'win-h');
  hd.append(el('div', 'win-t', title)); if (tabs) { const tb = el('div', 'tabs'); for (const [k, t] of tabs) { const b = el('button', 'tab' + (k === cur ? ' on' : ''), t); b.onclick = () => { sfx('tab'); onTab(k); }; tb.append(b); } hd.append(tb); }
  // Schnellwechsel zu den anderen Hauptfenstern (die Menüknöpfe liegen unter dem offenen Fenster)
  if (['bag', 'map', 'journal', 'settings'].includes(G.panel)) { const nv = el('div', 'win-nav'); for (const [t, i, k, o] of [['Rucksack', 0, 'bag', {}], ['Herstellen', 1, 'bag', { tab: 'craft' }], ['Karte', 2, 'map', {}], ['Tagebuch', 13, 'journal', {}], ['Optionen', 3, 'settings', {}]]) { const on = G.panel === k && (k !== 'bag' || (PO.tab === 'craft') === (o.tab === 'craft')); const b = el('button', 'mbtn' + (on ? ' on' : '')); b.title = t; b.append(uiIcon(i, 22)); b.onclick = () => { if (!on) openPanel(k, { ...o }); }; nv.append(b); } hd.append(nv); }
  hd.append(btn('✕', 'x', closePanel)); w.append(hd); const body = el('div', 'win-b'); w.append(body); P.append(w);
  P.onclick = e => { if (e.target === P) closePanel(); }; return body;
}
function renderPanel() {
  const k = G.panel; if (!k) return;
  ({ bag: pBag, craft: () => (PO.tab = 'craft', pBag()), smelt: pSmelt, chest: pChest, shop: pShop, smith: pSmith, brew: pBrew, home: pHome, map: pMap, travel: pMap, journal: pJournal, settings: pSettings }[k] || pBag)();
}
// Inventar-Raster
function grid(slots, onTap, selI, mark) {
  const g = el('div', 'grid' + (slots.length % 9 === 0 ? ' g9' : '')); slots.forEach((s, i) => { const d = el('div', 'slot' + (i === selI ? ' sel' : '') + (mark && i < 9 ? ' hb' : '')); if (s) { d.append(itemCanvas(s.k, 30)); if (s.n > 1) d.append(el('b', 'n', s.n)); d.style.setProperty('--r', RARITY[rarityOf(s.k)][1]); d.classList.add('has'); } d.onclick = () => { sfx('tab'); onTab(i); }; g.append(d); });
  function onTab(i) { onTap(i); } return g;
}
// Waffenzeile: Schaden je Schlag plus Schlagtempo (Axt/Hammer treffen härter, aber deutlich langsamer als Schwerter); Schilde blocken statt Schaden
const WDUR = tp => tp === 'dagger' ? 0.2 : tp === 'hammer' || tp === 'axe' ? 0.42 : tp === 'spear' ? 0.34 : 0.28;
function weaponLine(T) {
  if (T.tp === 'shield') return `In der Hand: fängt ${Math.round(shieldBlock(T) * 100)} % jedes Treffers ab`;
  if (T.tp === 'pick' || T.tp === 'shovel') return `Schaden ${T.dmg} · Werkzeug, Abbautempo ${T.sp}`;
  const d = WDUR(T.tp); return `Schaden ${T.dmg} je Schlag · ${d <= 0.2 ? 'sehr schnell' : d <= 0.28 ? 'schnell' : d <= 0.34 ? 'mittel' : 'langsam'} (${(T.dmg / d).toFixed(0)} pro Sekunde)`;
}
function itemDesc(k) {
  k = K(k); const T = DB.tool[k], F = DB.food[k], E = DB.eqw[k], C = CUSTOM[k], b = typeof k === 'number' ? block(k) : null, it = itemInfo(k), r = rarityOf(k);
  const L = [`<div class="it-n" style="color:${RARITY[r][1]}">${name(k)}</div><div class="it-r">${RARITY[r][0]}${it?.kat ? ' · ' + it.kat : b ? ' · Block' : isObj(k) ? ' · Einrichtung' : ''}</div>`];
  if (T) L.push(`<div class="it-s">${{ pick: 'Spitzhacke', axe: 'Axt', shovel: 'Schaufel', sword: 'Schwert', dagger: 'Dolch', spear: 'Speer', hammer: 'Hammer', shield: 'Schild', sling: 'Schleuder', scythe: 'Sense' }[T.tp] || T.tp} · Stufe ${T.tier}<br>${weaponLine(T)} · Haltbarkeit ${T.du}</div>`);
  if (F) L.push(`<div class="it-s">Nahrung · heilt ${F.hp * 4} LP</div>`); if (E) L.push(`<div class="it-s">Rüstung +${E.d * 2}${E.set ? ' · Set: ' + E.set : ''}</div>`); if (C) L.push(`<div class="it-s">${C.d}</div>`);
  if (b) L.push(`<div class="it-s">${b.r ? 'Braucht Werkzeugstufe ' + b.r + ' · ' : ''}${b.t ? { pick: 'Spitzhacke', axe: 'Axt', shovel: 'Schaufel' }[b.t] + ' empfohlen' : 'Von Hand abbaubar'}</div>`);
  if (isObj(k) && FURN.has(k)) L.push('<div class="it-s">Platzierbar. Hebt den Wohnkomfort deines Heims.</div>');
  return L.join('');
}
function pBag() {
  const tab = PO.tab || 'inv', tabs = [['inv', 'Rucksack'], ['craft', 'Herstellen'], ['gear', 'Ausrüstung'], ['party', 'Gruppe']]; if (G.creative) tabs.push(['cat', 'Katalog']);
  const body = frame(tabs.find(t => t[0] === tab)?.[1] || 'Rucksack', tabs, tab, t => { PO.tab = t; PO.sel = null; renderPanel(); });
  if (tab === 'inv') {
    const wrap = el('div', 'split'), left = el('div', 'col'), right = el('div', 'col info');
    left.append(el('div', 'sub', `Gegenstände · <span class="gold">${fmt(G.coins)} Münzen</span>`)); left.append(grid(G.inv, i => { if (PO.sel != null && PO.sel !== i && PO.move) { const a = G.inv[PO.sel]; G.inv[PO.sel] = G.inv[i]; G.inv[i] = a; PO.move = false; PO.sel = i; } else PO.sel = i; renderPanel(); refresh(); }, PO.sel, true));
    left.append(btn('Sortieren', 'small', () => { const items = G.inv.filter(Boolean); items.sort((a, b) => String(typeof a.k) + (DB.tool[a.k] ? 0 : 1) + String(a.k) < String(typeof b.k) + (DB.tool[b.k] ? 0 : 1) + String(b.k) ? -1 : 1); const hb = G.inv.slice(0, 9); const rest = items.filter(x => !hb.includes(x)); for (let i = 9; i < 36; i++) G.inv[i] = rest[i - 9] || null; renderPanel(); refresh(); }));
    const s = PO.sel != null ? G.inv[PO.sel] : null;
    if (s) { right.append(itemCanvas(s.k, 64)); right.append(el('div', '', itemDesc(s.k))); const acts = el('div', 'acts');
      if (DB.food[s.k]) acts.append(btn('Essen', 'gold', () => { eat(PO.sel); renderPanel(); }));
      if (CUSTOM[s.k]) acts.append(btn('Trinken', 'gold', () => { usePotion(PO.sel); renderPanel(); }));
      if (DB.eqw[s.k]) acts.append(btn('Anlegen', 'gold', () => { equipItem(PO.sel); renderPanel(); }));
      if (PO.sel >= 9) acts.append(btn('In die Hand', '', () => { const a = G.inv[G.sel]; G.inv[G.sel] = s; G.inv[PO.sel] = a; PO.sel = G.sel; renderPanel(); refresh(); }));
      acts.append(btn(PO.move ? 'Ziel wählen …' : 'Verschieben', '', () => { PO.move = true; renderPanel(); }));
      acts.append(btn('Wegwerfen', 'red', () => { dropOut(PO.sel); PO.sel = null; renderPanel(); refresh(); }));
      right.append(acts); }
    else right.append(el('div', 'hint', 'Tippe einen Gegenstand an.<br><br>Die oberste Reihe ist deine Schnellleiste. Doppeltippen in der Schnellleiste benutzt Essen, Tränke und Rüstung direkt.'));
    wrap.append(left, right); body.append(wrap);
  } else if (tab === 'craft') pCraft(body);
  else if (tab === 'gear') pGear(body);
  else if (tab === 'party') pParty(body);
  else if (tab === 'cat') pCatalog(body);
}
function dropOut(i) { const s = G.inv[i]; if (!s) return; G.inv[i] = null; import('./entities.js').then(m => { const p = G.player; G.drops.push(Object.assign(new m.Drop(s.k, s.n, p.x + 0.8, p.y), { t: -1.5, du: s.du })); }); }
// Herstellen
const CK = [['all', 'Alle'], ['ok', 'Möglich'], ['tool', 'Werkzeug & Waffen'], ['armor', 'Rüstung'], ['furn', 'Einrichtung'], ['food', 'Essen'], ['block', 'Blöcke'], ['misc', 'Material']];
function catOf(o) { if (DB.tool[o]) return 'tool'; if (DB.eqw[o]) return 'armor'; if (isObj(o) || o === 96 || o === 97 || o === 98 || o === DB.ids.saw || o === DB.ids.loom || o === 108) return 'furn'; if (DB.food[o] || CUSTOM[o]) return 'food'; if (typeof o === 'number') return 'block'; return 'misc'; }
function pCraft(body) {
  const st = stationsNear(); const cat = PO.cat || 'ok', q = (PO.q || '').toLowerCase();
  const top = el('div', 'craft-top'); const chips = el('div', 'chips');
  for (const [k, n] of [['hand', 'Rucksack'], ['table', 'Werkbank'], ['saw', 'Sägewerk'], ['loom', 'Webstuhl'], ['cauldron', 'Braukessel']]) chips.append(el('span', 'chip' + (st.has(k) ? ' on' : ''), (st.has(k) ? '● ' : '○ ') + n));
  top.append(chips); const inp = el('input', 'search'); inp.placeholder = 'Suchen …'; inp.value = PO.q || ''; inp.oninput = () => { PO.q = inp.value; PO.page = 0; clearTimeout(PO.qt); PO.qt = setTimeout(() => { renderPanel(); const n = $('#panel .search'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); }; top.append(inp);
  const cats = el('div', 'tabs small'); for (const [k, n] of CK) { const b = el('button', 'tab' + (k === cat ? ' on' : ''), n); b.onclick = () => { PO.cat = k; PO.page = 0; sfx('tab'); renderPanel(); }; cats.append(b); } top.append(cats); body.append(top);
  let list = DB.recipes.filter(r => (cat === 'all' || cat === 'ok' || catOf(r.o) === cat) && (!q || name(r.o).toLowerCase().includes(q)));
  const avail = r => st.has(r.st) && canCraft(r);
  if (cat === 'ok') list = list.filter(avail);
  const seen = new Set(); list = list.filter(r => { const k = r.o + ':' + r.st; if (seen.has(k) && !avail(r)) return false; seen.add(k); return true; });
  list.sort((a, b) => (avail(b) - avail(a)) || (st.has(b.st) - st.has(a.st)));
  const wrap = el('div', 'split'), left = el('div', 'col'), right = el('div', 'col info'); const per = 96, page = PO.page || 0;
  const g = el('div', 'grid recipes');
  list.slice(page * per, page * per + per).forEach(r => { const d = el('div', 'slot has' + (avail(r) ? ' ok' : st.has(r.st) ? '' : ' lock') + (PO.rec === r.id ? ' sel' : '')); d.append(itemCanvas(r.o, 30)); if (r.n > 1) d.append(el('b', 'n', r.n)); d.onclick = () => { PO.rec = r.id; sfx('tab'); renderPanel(); }; g.append(d); });
  left.append(el('div', 'sub', list.length ? `${list.length} Rezepte` : (cat === 'ok' ? 'Gerade nichts herstellbar. Sammle Material oder stell dich an eine Werkbank.' : 'Keine Rezepte gefunden.')));
  left.append(g);
  if (list.length > per) { const pg = el('div', 'pager'); pg.append(btn('◀', 'small', () => { PO.page = Math.max(0, page - 1); renderPanel(); })); pg.append(el('span', '', `${page + 1} / ${Math.ceil(list.length / per)}`)); pg.append(btn('▶', 'small', () => { PO.page = Math.min(Math.ceil(list.length / per) - 1, page + 1); renderPanel(); })); left.append(pg); }
  const r = DB.recipes[PO.rec];
  if (r) { right.append(itemCanvas(r.o, 64)); right.append(el('div', '', itemDesc(r.o))); right.append(el('div', 'sub', 'Zutaten' + (r.n > 1 ? ` · ergibt ${r.n}` : '')));
    const ul2 = el('div', 'ings'); for (const ig of r.ing) { const have = ig.alts.reduce((a, k) => a + count(k), 0), k0 = ig.alts.find(k => count(k) > 0) ?? ig.alts[0]; const row = el('div', 'ing' + (have >= ig.n ? ' ok' : '')); row.append(itemCanvas(k0, 24)); row.append(el('span', '', `${name(k0)}${ig.alts.length > 1 ? ' <small>(o. ä.)</small>' : ''}`)); row.append(el('b', '', `${Math.min(have, 999)}/${ig.n}`)); ul2.append(row); } right.append(ul2);
    if (!st.has(r.st)) right.append(el('div', 'warn', 'Benötigt: ' + ({ table: 'Werkbank', saw: 'Sägewerk', loom: 'Webstuhl', cauldron: 'Braukessel', hand: 'nichts' }[r.st] || r.st) + ' in der Nähe'));
    else { const acts = el('div', 'acts'); acts.append(btn('Herstellen', 'gold', () => { craft(r, 1); renderPanel(); })); acts.append(btn('×5', '', () => { craft(r, 5); renderPanel(); })); acts.append(btn('Max', '', () => { craft(r, 64); renderPanel(); })); right.append(acts); } }
  else right.append(el('div', 'hint', 'Wähle ein Rezept.<br><br>Goldener Rand: herstellbar. Grau: Station fehlt.<br>Werkbank, Sägewerk und Webstuhl wirken im Umkreis von 4 Feldern.'));
  wrap.append(left, right); body.append(wrap);
}
function pGear(body) {
  const wrap = el('div', 'split'), left = el('div', 'col'), right = el('div', 'col info');
  const SL = ['Kopf', 'Brust', 'Beine', 'Füße']; const eq = el('div', 'gear');
  SL.forEach((n, i) => { const e = G.equip[i], d = el('div', 'slot gslot' + (e ? ' has' : '')); if (e) d.append(itemCanvas(e.k, 30)); d.append(el('span', 'gl' + (e ? '' : ' in'), n)); d.onclick = () => { unequip(i); renderPanel(); }; eq.append(d); });
  left.append(el('div', 'sub', 'Angelegt · Tippen zum Ablegen')); left.append(eq);
  left.append(el('div', 'sub', 'Im Rucksack')); left.append(grid(G.inv.map(s => s && DB.eqw[s.k] ? s : null), i => { if (G.inv[i] && DB.eqw[G.inv[i].k]) { equipItem(i); renderPanel(); } }));
  const P = G.party[G.act], S = heroStats(P); right.append(cellCanvas(P.def.sheet, 0, 96)); right.append(el('div', 'stats', `<b>${P.def.n}</b><br>Leben ${S.max}<br>Angriff ${S.atk}<br>Rüstung ${S.def}${G.equip[SPRUNG.slot]?.k === SPRUNG.k ? '<br><br>Sprungfeder: noch ' + (G.equip[SPRUNG.slot].u ?? SPRUNG.max) + ' von ' + SPRUNG.max + ' Sprüngen (Leertaste)' : ''}<br><br><small>Rüstung gilt für die ganze Gruppe. Sie gibt nur Schutz – keine Zusatzeffekte.</small>`));
  wrap.append(left, right); body.append(wrap);
}
// Handy/Tablet: Knopfnamen statt Tastaturbuchstaben zeigen
const touchUI = () => matchMedia('(pointer: coarse)').matches;
function pParty(body) {
  const box = el('div', 'party-list');
  for (const H of HEROES) { const P = G.party.find(p => p.id === H.id), d = el('div', 'hero' + (P ? '' : ' locked'));
    d.style.setProperty('--c', EL[H.el].col); d.append(cellCanvas(H.sheet, 15, 110));
    const S = P ? heroStats(P) : null;
    d.append(el('div', 'h-info', `<div class="h-n">${H.n} <span style="color:${EL[H.el].col}">· ${EL[H.el].n}</span></div><div class="h-r">${H.role}</div>` + (P ? `<div class="h-s">Leben ${Math.ceil(P.hp)}/${S.max} · Angriff ${S.atk}</div><div class="h-k"><b>${touchUI() ? 'Fertigkeit' : 'E'} · ${H.skill.n}</b> – ${H.skill.d}</div><div class="h-k"><b>${touchUI() ? 'Ulti' : 'Q'} · ${H.ult.n}</b> – ${H.ult.d} (${H.ult.cost} Energie)</div>` : '<div class="h-s">Noch nicht in der Gruppe. ' + (HEROHINT[H.id] || '') + '</div>')));
    if (P) d.onclick = () => { swapHero(G.party.indexOf(P)); renderPanel(); };
    box.append(d); }
  body.append(el('div', 'sub', `Gruppenstufe ${G.lv} · Erfahrung ${G.xp}/${xpNeed(G.lv)} · Element-Reaktionen: Glut+Flut = Dampf, Glut+Blitz = Überladen, Glut+Moos = Brand, Flut+Blitz = Elektrisiert, Flut+Moos = Blüte, Blitz+Moos = Aufladung`)); body.append(box);
}
function pCatalog(body) {
  const ci = PO.ci || 0; const tabs = el('div', 'tabs small'); DB.cats.forEach((c, i) => { const b = el('button', 'tab' + (i === ci ? ' on' : ''), c.n); b.onclick = () => { PO.ci = i; renderPanel(); }; tabs.append(b); });
  const extra = el('button', 'tab' + (ci === -1 ? ' on' : ''), 'Spiel-Objekte'); extra.onclick = () => { PO.ci = -1; renderPanel(); }; tabs.append(extra); body.append(tabs);
  const ks = ci === -1 ? [...Object.values(OBJ).filter(o => o !== OBJ.HOLE), ...Object.keys(CUSTOM)] : DB.cats[ci].k; const g = el('div', 'grid recipes');
  ks.slice(0, 400).forEach(k => { const d = el('div', 'slot has'); d.append(itemCanvas(k, 30)); d.title = name(k); d.onclick = () => { give(k, DB.tool[k] || DB.eqw[k] ? 1 : stackOf(k)); }; g.append(d); }); body.append(g);
}
function pSmelt() {
  const body = frame('Ofen & Feuer'), st = stationsNear(); const list = smeltList().filter(s => count(s.i) > 0);
  const fuelHave = Object.keys(DB.fuel).reduce((a, k) => a + count(K(k)), 0);
  body.append(el('div', 'sub', `Glut im Ofen: ${Math.max(0, G.fuel).toFixed(0)} s · Brennstoff im Rucksack: ${fuelHave}` + (st.has('furnace') ? '' : st.has('fire') ? ' · Am Feuer kannst du Essen garen und Erz schmelzen.' : '')));
  if (!list.length) body.append(el('div', 'hint', 'Nichts zum Schmelzen dabei.<br>Erze, Sand, rohes Fleisch und Holz lassen sich hier verarbeiten.'));
  const box = el('div', 'smelt');
  for (const s of list) { const row = el('div', 'srow'); row.append(itemCanvas(s.i, 30)); row.append(el('span', 'ar', '➜')); row.append(itemCanvas(s.o, 30)); row.append(el('div', 'sn', `${name(s.i)} <small>(${count(s.i)})</small><br>→ ${name(s.o)}`));
    row.append(btn('×1', 'small', () => { smelt(s.i, s.o, 1); renderPanel(); })); row.append(btn('Alle', 'small gold', () => { smelt(s.i, s.o, count(s.i)); renderPanel(); })); box.append(row); }
  body.append(box);
}
function pChest() {
  const key = PO.key || 'home', store = key === 'home' ? G.homeChest : (G.chests[key] ||= new Array(27).fill(null));
  const body = frame(key === 'home' ? 'Heimtruhe' : 'Truhe'); body.append(el('div', 'sub', 'Tippe auf einen Gegenstand, um ihn hinüberzulegen.'));
  const move = (from, to, i) => { const s = from[i]; if (!s) return; let left = s.n; for (let j = 0; j < to.length && left; j++) { const t = to[j]; if (t && t.k === s.k && t.n < stackOf(s.k) && !DB.tool[s.k]) { const a = Math.min(left, stackOf(s.k) - t.n); t.n += a; left -= a; } } for (let j = 0; j < to.length && left; j++) if (!to[j]) { to[j] = { ...s, n: left }; left = 0; } if (left) s.n = left; else from[i] = null; sfx('pickup'); renderPanel(); refresh(); };
  body.append(el('div', 'sub', 'Truhe')); body.append(grid(store, i => move(store, G.inv, i)));
  body.append(el('div', 'sub', 'Rucksack')); body.append(grid(G.inv, i => move(G.inv, store, i), -1, true));
}
// Handel
const SHOP = {
  meadowfolk: [['bread', 4], ['apple', 2], ['carrot', 2], [DB_TORCH(), 1], ['wood_sword', 12], ['stone_pick', 18], ['stone_sword', 20], [104, 3], [102, 3], [OBJ.BED, 35], [OBJ.LAMP, 25], [OBJ.POT, 8], ['pot_heal', 25]],
  nomads: [['cactus_fruit', 3], ['sling', 25], ['starshard', 40], ['azurite', 32], [OBJ.TENT, 30], ['pot_energy', 35], [406, 2], ['stone_spear', 22]],
  frost: [['cooked_mutton', 6], [254, 2], [255, 1], ['stone_axe', 18], ['copper_spear', 60], [OBJ.HEARTH, 40], ['pot_shield', 40]],
  woodfolk: [['berries', 2], [143, 4], [694, 2], ['stone_dagger', 16], [OBJ.CAULDRON, 60], ['pot_heal', 22], ['pot_light', 20]],
  clockwork: [['copper_ingot', 12], ['copper_pick', 60], ['copper_sword', 70], ['copper_hammer', 80], [28, 10], [102, 3], [101, 3], [OBJ.ANVIL, 80], [OBJ.LAMP, 22], ['pot_shield', 35]],
  painters: [[64, 3], [72, 3], [80, 3], [88, 3], [40, 3], [52, 3], [OBJ.PAINTSTONE, 25], [OBJ.BANNER, 15], [OBJ.POT, 8], ['pot_light', 20]],
  stoneclan: [['cooked_mutton', 6], [7908, 3], [31, 4], ['stone_spear', 20], ['stone_axe', 18], ['pot_energy', 30]],
  marble: [['bread', 4], ['apple', 2], [149, 2], [6560, 3], [6559, 3], [6558, 4], ['copper_sword', 70], ['pot_heal', 22]],
  frontier: [['bread', 4], ['cactus_fruit', 3], [9, 1], [6288, 2], [28, 8], ['copper_pick', 60], ['sling', 25], ['pot_shield', 35]],
  lightcity: [[10701, 3], [10702, 6], [10703, 4], [102, 3], [858, 10], ['pot_light', 20], ['pot_energy', 30]],
  stars: [['starshard', 35], [164, 12], ['pot_heal', 20], ['pot_energy', 30], [OBJ.STARALTAR, 120]],
};
function DB_TORCH() { return 171; }
// Eine Preisliste für alle: Werkzeuge kaufen = Stufe² × 10, verkaufen = Stufe² × 4; der Schmied verkauft Meisterstücke (+50 % Haltbarkeit) für das 1,5-Fache
const buyOf = (k, pr) => DB.tool[k] ? DB.tool[k].tier * DB.tool[k].tier * 10 : pr;
function priceOf(k) { if (DB.tool[k]) return DB.tool[k].tier * DB.tool[k].tier * 4; if (DB.eqw[k]) return 8 + DB.eqw[k].d * 6; if (CUSTOM[k]) return 8; const i = itemInfo(k); if (typeof k === 'string') return Math.max(1, Math.round(1 + (i?.st || 0) * 3)); return 0; }
function pShop() {
  const civ = PO.civ || 'meadowfolk', tab = PO.tab || 'buy'; const body = frame('Handel · ' + (CIVS[civ]?.n || ''), [['buy', 'Kaufen'], ['sell', 'Verkaufen']], tab, t => { PO.tab = t; renderPanel(); });
  body.append(el('div', 'sub', `<span class="gold">${fmt(G.coins)} Münzen</span>`));
  const box = el('div', 'shop');
  if (tab === 'buy') for (const [k0, pr0] of (SHOP[civ] || SHOP.meadowfolk)) { const k = K(k0), pr = buyOf(k, pr0); if (!DB.I.has(String(k)) && !DB.B.has(k) && !isObj(k) && !DB.tool[k]) continue; const row = el('div', 'srow'); row.append(itemCanvas(k, 30)); row.append(el('div', 'sn', name(k))); row.append(btn(pr + ' ◎', G.coins >= pr ? 'small gold' : 'small dis', () => { if (G.coins < pr) { sfx('error'); return; } if (give(k, 1)) { G.coins -= pr; sfx('coin'); renderPanel(); refresh(); } })); box.append(row); }
  else G.inv.forEach((s, i) => { if (!s) return; const T = DB.tool[s.k], pr = T && s.du != null ? Math.max(1, Math.round(priceOf(s.k) * Math.min(1, s.du / T.du))) : priceOf(s.k); if (!pr) return; const row = el('div', 'srow'); row.append(itemCanvas(s.k, 30)); row.append(el('div', 'sn', `${name(s.k)} <small>×${s.n}${i < 9 ? ' · Schnellleiste' : ''}</small>`));
    row.append(btn('+' + pr + ' ◎', 'small', () => { s.n--; if (!s.n) G.inv[i] = null; G.coins += pr; sfx('coin'); renderPanel(); refresh(); }));
    if (s.n > 1) row.append(btn(`Alle · +${pr * s.n} ◎`, 'small', () => { G.coins += pr * s.n; G.inv[i] = null; sfx('coin'); renderPanel(); refresh(); })); box.append(row); });
  if (!box.children.length) box.append(el('div', 'hint', tab === 'sell' ? 'Blöcke kauft hier niemand – aber Erze, Edelsteine, Werkzeuge und Rüstung schon.' : 'Ausverkauft.'));
  body.append(box);
}
function pSmith() {
  const body = frame('Schmiede'); const it = G.inv[G.sel]; const tier = 2 + Math.floor(G.lv / 8);
  if (it && DB.tool[it.k]) { const T = DB.tool[it.k], miss = Math.max(0, T.du - (it.du ?? T.du)), cost = Math.ceil(miss / 8); const row = el('div', 'srow'); row.append(itemCanvas(it.k, 30)); row.append(el('div', 'sn', `${name(it.k)} <small>${it.du}/${T.du}</small>`)); row.append(btn(miss ? `Reparieren · ${cost} ◎` : 'Wie neu', miss && G.coins >= cost ? 'small gold' : 'small dis', () => { if (!miss || G.coins < cost) return sfx('error'); G.coins -= cost; it.du = T.du; sfx('craft'); renderPanel(); refresh(); })); body.append(el('div', 'sub', 'Werkzeug in der Hand')); body.append(row); }
  else body.append(el('div', 'hint', 'Nimm ein Werkzeug oder eine Waffe in die Hand, um sie reparieren zu lassen.'));
  body.append(el('div', 'sub', `Meisterstücke · bis Stufe ${tier} (steigt mit deiner Gruppenstufe) · 50 % haltbarer als Handelsware`)); const box = el('div', 'shop');
  for (const [k, T] of Object.entries(DB.tool)) { if (T.tier > tier || T.tier < 2) continue; const pr = Math.round(buyOf(k) * 1.5), du = Math.round(T.du * 1.5); const row = el('div', 'srow'); row.append(itemCanvas(k, 30)); row.append(el('div', 'sn', `${T.n} · Meisterstück <small>${weaponLine(T)} · Haltbarkeit ${du}</small>`)); row.append(btn(pr + ' ◎', G.coins >= pr ? 'small gold' : 'small dis', () => { if (G.coins < pr) return sfx('error'); if (give(k, 1, { du })) { G.coins -= pr; sfx('coin'); renderPanel(); refresh(); } })); box.append(row); }
  body.append(box);
}
// Tränke bei Alchemistin und Seherin: fertige Tränke kaufen; selbst brauen geht am Braukessel
function pBrew() {
  const body = frame('Tränke'); body.append(el('div', 'sub', `<span class="gold">${fmt(G.coins)} Münzen</span>`)); const box = el('div', 'shop');
  for (const [k, C] of Object.entries(CUSTOM)) { if (!k.startsWith('pot_')) continue; const pr = { pot_heal: 22, pot_energy: 30, pot_shield: 35, pot_light: 18 }[k] || 30;
    const row = el('div', 'srow'); row.append(itemCanvas(k, 30)); row.append(el('div', 'sn', `${C.n} <small>${C.d}</small>`)); row.append(btn(pr + ' ◎', G.coins >= pr ? 'small gold' : 'small dis', () => { if (G.coins < pr) return sfx('error'); if (give(k, 1)) { G.coins -= pr; sfx('coin'); renderPanel(); refresh(); } })); box.append(row); }
  body.append(box); body.append(el('div', 'hint', 'Selbst brauen: Stell dich an einen Braukessel und öffne „Herstellen“ (Reiter „Essen“). Die Zutaten stehen beim Rezept.'));
}
// Heim
const HOMEUP = [null, null, { need: [[9, 32], [3, 16]], coins: 30, d: 'Heimtruhe (27 Plätze) und +5 % Leben' }, { need: [[101, 16], [102, 8], ['copper_ingot', 6]], coins: 120, d: 'Erwachpunkt am Heim, +10 % Leben' },
  { need: [['azurite', 6], ['ruby', 2], [104, 12]], coins: 300, d: 'Gästezimmer: Händler besuchen dich, +15 % Leben' }, { need: [['moosit_ingot', 4], ['starshard', 6], [164, 4]], coins: 800, d: 'Trophäenhalle: jeder Boss gibt +3 % Angriff, +20 % Leben' }];
export function comfort() { const h = G.home; if (!h || h.L !== G.L) return 0; let c = 0; for (let y = h.y - 9; y <= h.y + 9; y++) for (let x = h.x - 9; x <= h.x + 9; x++) { const b = getB(h.L, x, y); if (!b) continue; if (FURN.has(b)) c += 3; else if (isObj(b)) c += 1; else { const d = block(b); if (d?.em) c += 2; else if (d?.ns) c += 0.5; else if (d?.md) c += 1.5; } } return Math.round(c); }
function pHome() {
  const body = frame('Heim'), h = G.home; if (!h) { body.append(el('div', 'hint', 'Stelle einen Heimstein auf, um ein Heim zu gründen. (Werkbank: 8 Bruchstein, 4 Bretter, 1 Azurit)')); return; }
  const c = comfort(), up = HOMEUP[h.lv + 1];
  body.append(el('div', 'home-h', `<div class="hl">Stufe ${h.lv}</div><div>Wohnkomfort <b>${c}</b> ${'★'.repeat(Math.min(5, Math.floor(c / 20)))}<br><small>Möbel, Lichter und Pflanzen im Umkreis von 9 Feldern zählen. Komfort lässt die Gruppe am Heim schneller heilen.</small></div>`));
  if (up) { body.append(el('div', 'sub', 'Nächster Ausbau: ' + up.d)); const ings = el('div', 'ings'); let ok = G.coins >= up.coins;
    for (const [k, n] of up.need) { const have = count(k); if (have < n) ok = false; const row = el('div', 'ing' + (have >= n ? ' ok' : '')); row.append(itemCanvas(k, 24)); row.append(el('span', '', name(k))); row.append(el('b', '', `${Math.min(have, n)}/${n}`)); ings.append(row); }
    ings.append(el('div', 'ing' + (G.coins >= up.coins ? ' ok' : ''), `<span>Münzen</span><b>${up.coins}</b>`)); body.append(ings);
    body.append(btn('Ausbauen', ok ? 'gold' : 'dis', () => { if (!ok) return sfx('error'); for (const [k, n] of up.need) take(k, n); G.coins -= up.coins; h.lv++; if (h.lv >= 3) G.respawn = { L: h.L, x: h.x + 0.5, y: h.y + 1.5 }; if (h.lv >= 5) G.flags.trophy = Object.keys(G.stats.bosses).length; sfx('levelup'); UI.banner('Heim ausgebaut', 'Stufe ' + h.lv, null); renderPanel(); refresh(); })); }
  else body.append(el('div', 'sub gold', 'Dein Heim ist vollständig ausgebaut.'));
  const acts = el('div', 'acts'); if (h.lv >= 2) acts.append(btn('Heimtruhe', '', () => openPanel('chest', { key: 'home' }))); body.append(acts);
}
// Karte & Reisen
function pMap() {
  const body = frame(G.panel === 'travel' ? 'Wegstein · Reisen' : 'Karte'); const wrap = el('div', 'split');
  const c = mk(192, 192); c.className = 'bigmap'; const g = c.getContext('2d'), p = G.player, px = Math.floor(p.x), py = Math.floor(p.y), sc = PO.z || 2;
  fogFill(g, 192, 192, G.L);
  for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) { const wx = px + (x - 96) * sc, wy = py + (y - 96) * sc; if (!W.chunks.has(G.L + ':' + Math.floor(wx / 32) + ',' + Math.floor(wy / 32))) continue; g.fillStyle = mapColor(G.L, wx, wy); g.fillRect(x, y, 1, 1); }
  for (const s of G.known.values()) if (s.L === G.L) drawMark(g, (s.x - px) / sc + 96, (s.y - py) / sc + 96, markKind(s));
  for (const w of G.wps) if ((w.L ?? 0) === G.L) drawMark(g, (w.x - px) / sc + 96, (w.y - py) / sc + 96, 'wp');
  g.fillStyle = '#10121e'; g.fillRect(93, 93, 7, 7); g.fillStyle = '#fff'; g.fillRect(94, 94, 5, 5);
  const left = el('div', 'col'); left.append(c); const zb = el('div', 'acts'); for (const z of [1, 2, 4]) zb.append(btn(z === 1 ? 'Nah' : z === 2 ? 'Mittel' : 'Weit', z === sc ? 'small gold' : 'small', () => { PO.z = z; renderPanel(); })); left.append(zb);
  left.append(el('div', 'legend', markImg('village') + 'Siedlung ' + markImg('dungeon') + 'Dungeon ' + (G.L === 0 ? markImg('heart') + 'Biom-Herz ' : '') + markImg('wp') + 'Wegstein ' + markImg('place') + 'Ort ' + (G.L > 0 && G.L < 50 ? markImg('up') + 'Leiter hinauf ' : '') + '<i style="background:#fff"></i>Du' + (G.L === 0 ? ' · <span style="color:#8a90a8">Raster = unerforscht</span>' : '')));
  const right = el('div', 'col'); right.append(el('div', 'sub', 'Wegsteine · Reisen'));
  const list = el('div', 'wps');
  if (G.home) { const r = el('div', 'srow'); r.append(el('div', 'sn', '<b>Heim</b> <small>Stufe ' + G.home.lv + '</small>')); r.append(btn('Reisen', 'small gold', () => { closePanel(); travelTo({ L: G.home.L, x: G.home.x, y: G.home.y }); })); list.append(r); }
  if (G.dimReturn && G.L >= 100) { const r = el('div', 'srow'); r.append(el('div', 'sn', '<b>Zurück in die Welt</b>')); r.append(btn('Reisen', 'small gold', () => { closePanel(); travelTo({ L: G.dimReturn.L, x: G.dimReturn.x, y: G.dimReturn.y - 1.5 }); })); list.append(r); }
  for (const w of G.wps) { const r = el('div', 'srow'); r.append(el('div', 'sn', `${w.n} <small>${w.L ? depthInfo(w.L).n : Math.round(dist(w.x, w.y, p.x, p.y)) + ' m'}</small>`)); r.append(btn('Reisen', 'small', () => { closePanel(); travelTo(w); })); list.append(r); }
  if (!G.wps.length) list.append(el('div', 'hint', 'Aktiviere Wegsteine, um zwischen ihnen zu reisen.'));
  right.append(list); wrap.append(left, right); body.append(wrap);
}
// Tagebuch
function pJournal() {
  const tab = PO.tab || 'story', TB = [['story', 'Geschichte'], ['seals', 'Siegel'], ['jobs', 'Aufträge'], ['puz', 'Rätselbuch'], ['lore', 'Farbfragmente'], ['best', 'Wesenbuch'], ['how', 'Wie geht das?']];
  if (G.flags.whOn) TB.splice(1, 0, ['case', 'Ermittlung']); if (kpCount()) TB.splice(G.flags.whOn ? 2 : 1, 0, ['kiro', kiroTitle()]);
  if (nhAny()) TB.splice(1 + (G.flags.whOn ? 1 : 0) + (kpCount() ? 1 : 0), 0, ['nh', 'Nebenherzen']);
  const body = frame('Tagebuch', TB, tab, t => { PO.tab = t; renderPanel(); });
  if (tab === 'case') caseTab(body, renderPanel);
  if (tab === 'kiro') kiroTab(body);
  if (tab === 'nh') { const box = el('div', 'story'); nhTab(box); body.append(box); }
  if (tab === 'how') { const L = G.flags.learn || {}, box = el('div', 'story');
    const seen = Object.entries(LEARN).filter(([k]) => L[k]); if (seen.length) { const d = el('div', 'chap'); d.append(el('div', 'ch-h', 'Schon gelernt')); for (const [, [t, s]] of seen) d.append(el('div', 'qrow done', `<b>${t}</b> – ${s}`)); box.append(d); }
    box.append(el('div', 'help', helpHTML())); body.append(box); }
  if (tab === 'story') { const box = el('div', 'story'); CHAPTERS.forEach((ch, ci) => { const qs = QUESTS.filter(q => q.ch === ci), cur = QUESTS[G.qi]?.ch; if (ci > (cur ?? 99) ) { box.append(el('div', 'chap lock', `${ch.n} · ???`)); return; }
      const d = el('div', 'chap' + (ci === cur ? ' cur' : '')); d.append(el('div', 'ch-h', `${ch.n} · ${ch.t}`)); d.append(el('div', 'ch-dd', ch.d));
      for (const q of qs) { const i = QUESTS.indexOf(q), st = i < G.qi ? 'done' : i === G.qi ? 'now' : 'later'; if (st === 'later') continue; d.append(el('div', 'qrow ' + st, (st === 'done' ? '✓ ' : '➤ ') + `<b>${q.t}</b> – ${q.d}`)); } box.append(d); }); body.append(box); }
  if (tab === 'seals') { // Farbsiegel der Biom-Herzen + Gaben, dazu die Siegel der Dimensionen
    const n = heartSeals(), p = G.player; body.append(el('div', 'sub', `Biom-Herzen geheilt: <b class="gold">${n}</b> / 8`)); const bar = el('div', 'bar big'), bi = el('i', '', ''); bi.style.width = n / 8 * 100 + '%'; bar.append(bi); body.append(bar);
    const dirW = (dx, dy) => ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
    const box = el('div', 'story');
    for (const [k, H] of Object.entries(HEARTS)) {
      const ok = G.flags['heart:' + k]; let near = null;
      for (const s2 of G.known.values()) if (s2.type === 'heart' && s2.L === 0 && s2.name === H.place) { const d = dist(s2.x, s2.y, p.x, p.y); if (!near || d < near.d) near = { d, x: s2.x, y: s2.y }; }
      const where = ok ? 'geheilt' : near ? `${H.place} · ${Math.round(near.d)} m ${dirW(near.x - p.x, near.y - p.y)}` + (G.L ? ' (Oberwelt)' : '') : `noch unentdeckt · in ${H.bi.map(b => BIOMES_N[b]).join(', ')}`;
      const d = el('div', 'qrow ' + (ok ? 'done' : near ? 'now' : 'later'));
      d.innerHTML = `<b style="color:${ok ? H.col : '#cfc8b8'}">${ok ? '✦' : '◇'} ${H.n}</b> – ${where}<br><small>Gabe „${H.gn}“: ${H.gd}${ok ? '' : ' (nach dem Heilen)'}${G.flags['gift2:' + H.gift] ? ' <b class="gold">Verstärkt:</b> ' + H.g2 : ''}</small>`; box.append(d);
    }
    body.append(box); body.append(el('div', 'sub', 'Dimensionen'));
    const box2 = el('div', 'story');
    for (const L of [100, 101, 102, 103]) { const T2 = realmTheme(L), sn = [0, 1, 2].filter(i => G.flags['seal:' + L + ':' + i]).length, done = G.flags['realm:' + L], seen = G.stats.dims.includes(L);
      box2.append(el('div', 'qrow ' + (done ? 'done' : seen ? 'now' : 'later'), `<b>${done ? '✦' : '◇'} ${seen ? T2.n : '???'}</b> – ${done ? 'vollendet' : seen ? `Siegel ${sn}/3 · dann ${T2.arena}` : 'Tor noch nicht durchschritten'}`)); }
    body.append(box2);
  }
  if (tab === 'jobs') { if (!G.jobs.length) body.append(el('div', 'hint', 'Keine Aufträge. Wachen, Älteste, Ritter und Jäger in Siedlungen haben Arbeit für dich.')); for (const j of G.jobs) body.append(el('div', 'qrow' + (j.done ? ' done' : ' now'), `${j.done ? '✓' : '➤'} <b>${j.kind === 'kill' ? `${MOBS[j.m]?.n} besiegen (${j.have}/${j.n})` : j.kind === 'get' ? `${j.n}× ${j.label} bringen` : 'Ein Rätsel lösen'}</b> – für ${j.gname} · ${j.coins} Münzen`)); }
  if (tab === 'puz') { const tot = G.stats.solvedIds.length; body.append(el('div', 'sub', `Gelöste Rätsel: <b class="gold">${tot}</b> · Großmeister der Rätsel ab ${PUZZLEGOAL}`)); const bar = el('div', 'bar big'), bi = el('i', '', ''); bi.style.width = Math.min(100, tot / PUZZLEGOAL * 100) + '%'; bar.append(bi); body.append(bar);
    const box = el('div', 'pz'); for (const [k, n] of Object.entries(PUZZLEKINDS)) box.append(el('div', 'pzr', `<b>${n}</b><span>${G.stats.solved[k] || 0}</span>`)); body.append(box);
    body.append(el('div', 'hint', 'Rätselorte: Runenkreise, Hebelsiegel, Plattenhallen, Glockenspiele, Elementschreine, Sonnenuhren, Sternenaltäre, Geistersetzlinge in Leuchthainen, Farbfelder und versiegelte Bosskammern in Dungeons. Jeder Ort ist einmalig, und die Welt hält immer neue bereit.')); }
  if (tab === 'lore') { body.append(el('div', 'sub', `${G.stats.lore.length} / ${LORE.length} Fragmente gelesen`)); const box = el('div', 'lore'); LORE.forEach((t, i) => box.append(el('div', 'lr' + (G.stats.lore.includes(i) ? '' : ' lock'), `<b>${i + 1}</b> ${G.stats.lore.includes(i) ? '„' + t + '“' : '··· an einem bemalten Stein verborgen ···'}`))); body.append(box); }
  if (tab === 'best') { const box = el('div', 'best'); for (const [k, D] of Object.entries({ ...MOBS, ...BOSSES })) { const n = (G.stats.kills[k] || 0); const d = el('div', 'bst' + (n ? '' : ' lock')); d.append(cellCanvas(D.sheet, D.cell ?? D.idle, 56)); d.append(el('div', '', `<b>${n ? D.n : '???'}</b><small>${n ? n + '× besiegt' + (BOSSES[k] ? '' : ' ' + '★'.repeat((n >= 10) + (n >= 30) + (n >= 100)) + '☆'.repeat(3 - (n >= 10) - (n >= 30) - (n >= 100))) : ''}</small>`)); box.append(d); } body.append(box); }
}
function pSettings() {
  const body = frame('Optionen');
  const sl = (lab, v, f) => { const r = el('div', 'opt-r'); r.append(el('span', '', lab)); const i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = 0.05; i.value = v; i.oninput = () => f(+i.value); r.append(i); return r; };
  body.append(sl('Musik', AU.vol.mus, v => { setVol('mus', v); localStorage.bcpMus = v; })); body.append(sl('Effekte', AU.vol.sfx, v => { setVol('sfx', v); localStorage.bcpSfx = v; sfx('click'); }));
  const cs = el('div', 'opt-r'); cs.append(el('span', '', 'Licht & Schatten <small>(Cel-Shading; aus = schneller auf alten Handys)</small>')); cs.append(btn(CEL.on ? 'An' : 'Aus', CEL.on ? 'small gold' : 'small', () => { setCel(!CEL.on); renderPanel(); })); body.append(cs);
  const gx = el('div', 'opt-r'); gx.append(el('span', '', 'Grafik <small>(Schnell = gröbere Pixel, flüssiger auf schwachen Handys)</small>')); const gv = localStorage.bcpGfx || 'auto';
  for (const [t, v] of [['Automatisch', 'auto'], ['Schön', 'hi'], ['Schnell', 'lo']]) gx.append(btn(t, gv === v ? 'small gold' : 'small', () => { localStorage.bcpGfx = v; R.low = 0; resizeView(); renderPanel(); })); body.append(gx);
  const bz = el('div', 'opt-r'); bz.append(el('span', '', 'Knopfgröße')); const bzv = localStorage.bcpBsz || '1';
  for (const [t, v] of [['Klein', '0.85'], ['Normal', '1'], ['Groß', '1.15']]) bz.append(btn(t, bzv === v ? 'small gold' : 'small', () => { localStorage.bcpBsz = v; applyLayout(); renderPanel(); })); body.append(bz);
  const lh = el('div', 'opt-r'); lh.append(el('span', '', 'Linkshänder <small>(Knöpfe links, Laufen rechts)</small>')); const lv = localStorage.bcpLefty === '1';
  lh.append(btn(lv ? 'An' : 'Aus', lv ? 'small gold' : 'small', () => { localStorage.bcpLefty = lv ? '0' : '1'; applyLayout(); renderPanel(); })); body.append(lh);
  const cr = el('div', 'opt-r'); cr.append(el('span', '', 'Kreativmodus <small>(alles herstellbar, Katalog im Rucksack)</small>')); cr.append(btn(G.creative ? 'An' : 'Aus', G.creative ? 'small gold' : 'small', () => { G.creative = !G.creative; renderPanel(); })); body.append(cr);
  const ch = el('div', 'opt-r'); ch.append(el('span', '', 'Chat <small>(Befehle wie /zeit, /wetter, /tp – Taste T)</small>')); ch.append(btn('Chat öffnen', 'small', () => { closePanel(); setTimeout(() => openChat(''), 30); })); body.append(ch);
  const acts = el('div', 'acts'); acts.append(btn('Speichern', 'gold', () => saveGame())); acts.append(btn('Vollbild', '', () => document.documentElement.requestFullscreen?.().catch(() => 0)));
  acts.append(btn('Steckst du fest? Zum letzten Wegstein', '', () => { closePanel(); const r = G.respawn || G.spawn; travelTo({ L: r.L ?? 0, x: Math.floor(r.x), y: Math.floor(r.y) - 1 }); }));
  acts.append(btn('Zum Titel', 'red', () => { saveGame().then(() => location.reload()); })); body.append(acts);
  body.append(el('div', 'help', helpHTML()));
}
