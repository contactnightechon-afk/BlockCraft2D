// Cydans Wohltaten (14.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 3, Variante A: Ermittlungsbrett) für „BlockCraft: A Pocket Adventure“.
// Ab „Der nette Nachbar“ (w1m) freiwillig bis zum Epilog: In fünf Städten hat Cydan „geholfen“ (Dach, Brunnen, Ofen, Schule, Doktor).
// Bei jedem Menschen erst reden, dann etwas ansehen, das nicht stimmt: ein Beweis (Andenken aus sp_items 0–4) und ein Zettel am Brett.
// Das Brett (Tagebuch, Reiter „Ermittlung“): Zettel mit roten Fäden selbst verbinden. Je zwei Zettel teilen ein Detail
// (grauer Mörtel, der Wagen mit dem grauen Rad, Schulbrot, Doktor Fahl, Lina); alle fünf Fäden ergeben einen Kreis, in der Mitte Cydan.
// Wirkung: Akt III „Die sich erinnern“ (b8) bekommt je Person eine Antwort auf die Beweise (caseShow), der Epilog einen anderen Satz (caseEpilog).
// Zustand in G.flags.wh*: whOn, whP (Orte), whS (Requisit-Felder), whT (geredet), whE (Beweis), whL (Fäden), whRing (Kreis geschlossen).
import { G, UI, give, gainXp, dirWord } from './game.js';
import { Npc, NPCLOOK, Bits } from './entities.js';
import { QUESTS } from './story.js';
import { setB, getB } from './world.js';
import { DECO, DB } from './data.js';
import { sheetCell, setIcon, mk } from './art.js';
import { sceneOn, SPK } from './scene.js';
import { sfx } from './audio.js';
import { dist } from './util.js';
import { spotNear, castOf, runScene } from './prolog.js';
import { mates, cityList } from './akt1.js';
import { closePanel } from './ui.js';

SPK.wh_hannes = { n: 'Hannes', c: '#c9a06a', look: NPCLOOK.farmer.slice(0, 2) };
SPK.wh_lina = { n: 'Lina', c: '#b0a8b8', look: NPCLOOK.kid.slice(0, 2) };
SPK.wh_ute = { n: 'Brunnenmeisterin Ute', c: '#7ab0d0', look: NPCLOOK.foreman.slice(0, 2) };
SPK.wh_frieda = { n: 'Bäckerin Frieda', c: '#e8b04a', look: NPCLOOK.baker.slice(0, 2) };
SPK.wh_bodo = { n: 'Lehrer Bodo', c: '#a8b878', look: NPCLOOK.scholar.slice(0, 2) };
SPK.wh_rike = { n: 'Pflegerin Rike', c: '#d8a0c0', look: NPCLOOK.priestess.slice(0, 2) };

const F = () => G.flags;
const ALL = ['mira', 'volt', 'fern'];
const CAP = 'AKT II · CYDANS WOHLTATEN';
const npc = sid => G.npcs.find(n => n.sid === sid);
const ctr = c => c.wp ? [c.wp[0] + 0.5, c.wp[1] + 0.5] : [c.x0 + c.w / 2, c.y0 + c.h / 2];
const near = (at, r) => !!at && dist(at[0], at[1], G.player.x, G.player.y) < r;
const run = (steps, actors, then) => runScene(steps, actors || {}, then, { cap: CAP });
const W1M = () => QUESTS.findIndex(q => q.id === 'w1m');

// ------------------------------------------------------------------ Die fünf Wohltaten
// link: die beiden Details, die der Zettel mit seinen Nachbarn im Kreis teilt (Reihenfolge im Kreis: 0–1–2–3–4–0)
const ST = [
  { k: 'dach', sid: 'wh_hannes', look: NPCLOOK.farmer, kid: 1, prop: 'wheelCrates', off: [-5, -7], look2: 'Übrige Ziegel ansehen', item: 'wh_tile', ic: 0,
    rumor: 'soll er ein Dach geflickt haben', title: 'Das Dach',
    note: 'Hof von Hannes in {t}. Cydan hat das Dach nach dem Sturm geflickt, mit [[grauem Mörtel]], der nach nichts riecht. Seitdem singt [[Lina]] nicht mehr.' },
  { k: 'brunnen', sid: 'wh_ute', look: NPCLOOK.foreman, prop: 'roofedWell', off: [9, 1], look2: 'Wasser kosten', item: 'wh_water', ic: 1,
    rumor: 'soll er einen vergifteten Brunnen geheilt haben', title: 'Der Brunnen',
    note: 'Brunnen in {t}. Neu gemauert mit [[grauem Mörtel]]. Das Wasser schmeckt nach nichts. Cydan holt es fässerweise ab, mit dem [[Wagen mit dem grauen Rad]].' },
  { k: 'ofen', sid: 'wh_frieda', look: NPCLOOK.baker, prop: 'ironStove', off: [-9, 3], look2: 'Brot ansehen', item: 'wh_bread', ic: 4,
    rumor: 'soll er einer Bäckerin einen Ofen geschenkt haben', title: 'Der Ofen',
    note: 'Bäckerei in {t}. Ein neuer Ofen von Cydan. Das Mehl kommt mit dem [[Wagen mit dem grauen Rad]]. Hundert Laibe [[Schulbrot]] die Woche, grau und ohne Geruch.' },
  { k: 'schule', sid: 'wh_bodo', look: NPCLOOK.scholar, prop: 'a3Lectern', off: [3, 9], look2: 'Liste lesen', item: 'wh_list', ic: 3,
    rumor: 'soll er eine Schule gebaut haben', title: 'Die Schule',
    note: 'Schule in {t}. Mittags [[Schulbrot]], danach sind die Kinder ganz ruhig. Eine Liste mit Häkchen, unterschrieben von [[Doktor Fahl]]: „begabt, Farbe hoch“. Die Begabten gehen fort.' },
  { k: 'doktor', sid: 'wh_rike', look: NPCLOOK.priestess, prop: 'spMedChest', off: [-2, -11], look2: 'Kiste öffnen', item: 'wh_pills', ic: 2,
    rumor: 'soll er einen Doktor bezahlen, der umsonst heilt', title: 'Der Doktor',
    note: 'Praxis in {t}. [[Doktor Fahl]] gibt graue Pillen „gegen zu viel Fühlen“. Cydan bezahlt ihn. In der Kiste ein leeres Tütchen mit dem Namen [[Lina]].' },
];
const ITEMS = [['wh_tile', 'Geflickter Dachziegel', 0, 'Ein roter Ziegel. Darunter klebt grauer Mörtel, der nach nichts riecht. Beweis vom Hof in {t}.'],
  ['wh_water', 'Wasser ohne Geschmack', 1, 'Eine Flasche Brunnenwasser. Klar, kalt, und es schmeckt nach gar nichts. Beweis aus {t}.'],
  ['wh_bread', 'Graues Brot', 4, 'Ein Laib Schulbrot. Grau innen wie außen, und es riecht nach nichts. Beweis aus {t}.'],
  ['wh_list', 'Die Schulliste', 3, 'Namen mit Häkchen in grauer Tinte: „begabt, Farbe hoch“. Unterschrieben: Dr. Fahl. Beweis aus {t}.'],
  ['wh_pills', 'Graue Pillen', 2, 'Papiertütchen mit grauen Pillen, „gegen zu viel Fühlen“. Auf einem steht „Lina“. Beweis aus {t}.']];
// Die richtigen Fäden: Nachbarn im Kreis
const RING = ['0-1', '1-2', '2-3', '3-4', '0-4'];
const edge = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);

let itemsOk = 0;
function items() {
  if (itemsOk) return; for (const [k, n, , d] of ITEMS) if (!DB.I.has(k)) DB.I.set(k, { k, typ: 'item', n, kat: 'Materialien', st: 1, sx: 1, d: d.replace(' aus {t}', '').replace(' vom Hof in {t}', '') });
  if (!sheetCell('sp_items', 0)) return;
  for (const [k, , i] of ITEMS) { const s = sheetCell('sp_items', i), c = mk(32, 32); c.getContext('2d').drawImage(s.im, s.sx, s.sy, 32, 32, 0, 0, 32, 32); setIcon(k, c); }
  itemsOk = 1;
}

// Die fünf Orte: die nächsten Städte um die Stadt von „Der nette Nachbar“ (sind es weniger, teilen sich Wohltaten eine Stadt)
export function whPlaces() {
  const f = F(); if (f.whP) return f.whP; const T = f.a2Tw1m || { c: [G.player.x, G.player.y], name: '' };
  const cs = cityList(Math.floor(T.c[0] / 240), Math.floor(T.c[1] / 240), 2).filter(c => c.name !== T.name).sort((a, b) => dist(...ctr(a), ...T.c) - dist(...ctr(b), ...T.c));
  const pool = cs.length ? cs.slice(0, 5).map(c => ({ c: ctr(c), name: c.name })) : (T.name ? [T] : []); if (!pool.length) return null;
  return (f.whP = ST.map((S, i) => { const c = pool[i % pool.length]; return { at: [c.c[0] + S.off[0], c.c[1] + S.off[1]], name: c.name }; }));
}
export const whCount = () => Object.keys(F().whE || {}).length;
export const whRing = () => !!F().whRing;
const has = i => !!(F().whE || {})[i];
const spot = i => { const s = (F().whS || [])[i]; return s ? [s[0] + 0.5, s[1] + 0.5] : null; };
const town = i => whPlaces()?.[i]?.name || '';

// Requisit und Menschen an den Ort stellen, sobald man in der Nähe ist
function build(i) {
  const f = F(), S = ST[i], P = whPlaces()[i]; if (!near(P.at, 45)) return;
  if (!(f.whS ||= [])[i]) { const id = DECO[S.prop], s = id && spotNear(Math.round(P.at[0]), Math.round(P.at[1]), 0, 4); if (s) { setB(0, s[0], s[1], id); f.whS[i] = s; } else return; }
  const at = spot(i); stand(S.sid, S.look, [at[0] + 1.5, at[1] + 1]);
  if (S.kid) stand('wh_lina', NPCLOOK.kid, [at[0] - 1.5, at[1] + 2], true);
}
class StillNpc extends Npc { update(G, dt) { this.t += dt; if (this.talk > 0) this.talk -= dt; } }
function stand(sid, look, at, still) {
  if (npc(sid) || !near(at, 50)) return; const s = spotNear(Math.round(at[0]), Math.round(at[1]), 0, 4); if (!s) return; const nm = SPK[sid].n, C = still ? StillNpc : Npc;
  G.npcs.push(new C({ x: s[0] + 0.5, y: s[1] + 0.5, civ: null, role: 'story', look, seed: 13, id2: 'story:' + sid, name: nm, label: nm, sid }));
}

// ------------------------------------------------------------------ Start (aus akt2.js, „Der nette Nachbar“)
export function caseStart() {
  const f = F(); if (f.whOn) return; f.whOn = 1; whPlaces();
  UI.toast?.('Neu im Tagebuch: Ermittlung'); sfx('quest');
}

// ------------------------------------------------------------------ Szenen
const TALK = [
  t => [
    { say: 'brix', t: '(Ein Hof am Rand von ' + t + '. Das Dach ist neu gedeckt, rot und ordentlich. Das einzige ordentliche Ding weit und breit.)' },
    { say: 'wh_hannes', t: 'Fremde? Dann habt ihr’s nicht gesehen. Der Sturm im Winter hat uns das halbe Dach genommen. Und am nächsten Morgen stand er da. Herr Cydan. Mit einem Wagen voller Ziegel.' },
    { say: 'wh_hannes', t: 'Er wollte nichts dafür. Nur, dass Lina ihm ein Lied singt. Sie hat gesungen. Sie hat ja immer gesungen.' },
    { say: 'brix', t: '(Auf der Bank sitzt ein Mädchen und sieht durch euch hindurch. Nicht traurig. Nicht froh. Einfach durch.)' },
    { say: 'mira', t: 'Hallo, Lina.' },
    { say: 'wh_hannes', t: 'Sie redet nicht mehr. Seit dem Winter. Der Doktor sagt, das ist der Schreck vom Sturm. Er gibt ihr Pillen dagegen. Herr Cydan hat ihn geschickt. So ein netter Mann.' },
    { say: 'fern', t: 'Hinter der Scheune liegen noch Ziegel.' },
  ],
  t => [
    { say: 'brix', t: '(Mitten in ' + t + ' ein Brunnen mit einem neuen Dach. Die Steine sind grau und glatt. Zu glatt.)' },
    { say: 'wh_ute', t: 'Ein Wunder, sag ich euch. Der Brunnen war vergiftet. Grünes Wasser, tote Fische. Herr Cydan hat ihn neu gemauert. Schöne graue Steine. Mit grauem Mörtel.' },
    { say: 'wh_ute', t: 'Und jeden Monat kommt er mit seinem Wagen und nimmt Proben mit. Damit wir sicher sind.' },
    { say: 'fern', t: 'Proben wovon?' },
    { say: 'wh_ute', t: 'Vom Wasser. Fässerweise. Ist ja genug da.' },
    { say: 'volt', t: 'Darf ich mal kosten? Ich bin Experte. Für Wasser. Und für alles, was man stattdessen trinken kann.' },
  ],
  t => [
    { say: 'brix', t: '(Eine Bäckerei in ' + t + '. Davor eine Schlange. Aber kein Duft. Bei einer Bäckerei riecht man immer zuerst den Duft.)' },
    { say: 'wh_frieda', t: 'Riecht ihr das? Nein? Eben! Mein neuer Ofen. Ein Geschenk von Herrn Cydan. Backt dreimal so schnell und braucht kein Holz.' },
    { say: 'wh_frieda', t: 'Das Mehl bringt er auch, jede Woche, mit seinem Wagen. Der mit dem grauen Rad. Und dafür backe ich für seine Schule. Schulbrot. Hundert Laibe die Woche.' },
    { say: 'mira', t: 'Hundert? Wie viele Kinder hat die Schule?' },
    { say: 'wh_frieda', t: 'Das fragt man nicht. Man backt.' },
  ],
  t => [
    { say: 'brix', t: '(Am Rand von ' + t + ' eine neue Schule. Drinnen ist es so still, dass man die Fliegen hört. Es sind vierzig Kinder drin.)' },
    { say: 'wh_bodo', t: 'Herr Cydan hat sie gebaut. Für die Kinder aus den Dörfern ringsum. Mittags gibt es Schulbrot, umsonst. Danach sind sie ganz ruhig. Endlich ruhig.' },
    { say: 'wh_bodo', t: 'Und einmal im Monat kommt Doktor Fahl und sieht sie sich an. Die Begabten dürfen dann auf die besondere Schule.' },
    { say: 'mira', t: 'Und wo ist die?' },
    { say: 'wh_bodo', t: 'Weit weg. Das ist ja das Schöne. Weit weg von hier.' },
    { say: 'volt', t: 'Auf dem Pult liegt was. Mit Häkchen. Ich liebe Listen mit Häkchen. Solange ich nicht drauf stehe.' },
  ],
  t => [
    { say: 'brix', t: '(Eine kleine Praxis in ' + t + '. Auf dem Schild: „Dr. Fahl. Hilfe für alle. Bezahlt von einem Freund.“)' },
    { say: 'wh_rike', t: 'Der Doktor ist nicht da, er ist bei den Kindern. Ich pass auf die Praxis auf.' },
    { say: 'wh_rike', t: 'Doktor Fahl hilft gegen alles. Gegen Fieber, gegen Kummer, gegen zu viel Weinen. Herr Cydan bezahlt ihn, damit er umsonst helfen kann.' },
    { say: 'wh_rike', t: 'Letzten Winter war er bei einem Mädchen draußen auf einem Hof. Die Kleine hat nur geweint, nach einem Sturm. Jetzt weint sie nicht mehr.' },
    { say: 'volt', t: 'Wie heißt sie?' },
    { say: 'wh_rike', t: 'Lina, glaub ich. Steht alles in der Kiste. Der Doktor schreibt alles auf.' },
  ],
];
const FIND = [
  t => [
    { say: 'brix', t: '(Ein Stapel übriger Ziegel. Brix dreht einen um. Darunter klebt Mörtel. [g]Grauer Mörtel.[/g] Nicht grau wie Stein. Grau wie etwas, aus dem man die Farbe herausgezogen hat.)' },
    { say: 'volt', t: 'Riecht nach nichts. Mörtel riecht immer nach irgendwas. Nach Keller wenigstens.' },
    { say: 'fern', t: 'Lina hat gesungen, und dann war sie still. Und das Dach ist grau verklebt.| Ich weiß nicht, was das heißt. Aber ich schreib es auf.' },
  ],
  t => [
    { say: 'brix', t: '(Das Wasser ist klar und kalt. Es schmeckt nach [g]nichts[/g]. Nicht nach Stein, nicht nach Erde. Als würde man Luft trinken.)' },
    { say: 'volt', t: 'Das ist kein Wasser. Das ist die Erinnerung an Wasser.' },
    { say: 'fern', t: 'Auf dem Weg sind Spuren. Ein Wagen. Ein Rad zieht eine graue Linie, die nicht verwischt.' },
    { say: 'brix', t: '(Brix füllt eine Flasche. Das Hinterrad des Wagens muss grau angestrichen sein. [g]Der Wagen mit dem grauen Rad.[/g])' },
  ],
  t => [
    { say: 'brix', t: '(Auf dem Ofen kühlt ein Laib ab. Er ist grau. Nicht verbrannt. Grau, innen wie außen. Er riecht nach nichts.)' },
    { say: 'volt', t: 'Brot, das nach nichts riecht. Das ist das Traurigste, was ich je in der Hand hatte. Und ich hab mal eine Laute mit einem Sprung gekauft.' },
    { say: 'mira', t: 'Hundert Laibe die Woche. Für Kinder.' },
  ],
  t => [
    { say: 'brix', t: '(Auf dem Pult eine Liste. Namen. Hinter manchen ein Häkchen, in grauer Tinte. Unterschrieben: [g]Dr. Fahl[/g].)' },
    { say: 'brix', t: '(Neben den Häkchen steht: „begabt“. Und darunter, kleiner: „Farbe: hoch“.)' },
    { say: 'fern', t: 'Er sucht keine klugen Kinder.| Er sucht bunte.' },
    { say: 'mira', t: '(sehr leise) Die besondere Schule.' },
  ],
  t => [
    { say: 'brix', t: '(In der Kiste kleine graue Pillen in Papiertütchen. Auf jedem ein Name. Auf einem steht [g]„Lina“[/g]. Es ist leer.)' },
    { say: 'mira', t: '„Gegen zu viel Fühlen.“ Steht hier drauf. Das steht da wirklich drauf.' },
    { say: 'volt', t: 'Ich fühl gerade ziemlich viel. Gibt’s dagegen auch was? Nein? Gut.' },
  ],
];
const LINE = { 0: 'Hof von Hannes', 1: 'Brunnen', 2: 'Bäckerei', 3: 'Schule', 4: 'Praxis' };
function talk(i, n) {
  const f = F(), S = ST[i], t = town(i), cast = castOf(S.sid, 'wh_lina');
  if (run([...mates(...ALL), { face: S.sid, to: 'brix' }, ...TALK[i](t)], cast)) (f.whT ||= {})[i] = 1;
}
function find(i) {
  const f = F(), S = ST[i], t = town(i), first = !whCount();
  if (run([...mates(...ALL), ...FIND[i](t),
    ...(first ? [{ say: 'mira', t: 'Das kommt ans Brett. Mit einem roten Faden dran. Irgendwann sieht man, woran es hängt.' }] : []),
  ], castOf(S.sid, 'wh_lina'), () => {
    (f.whE ||= {})[i] = 1; items(); give(S.item, 1); gainXp(120); sfx('ding');
    const at = spot(i); if (at) G.fx.push(new Bits(at[0], at[1] - 0.5, ['#ff5a5a', '#f3ecdc'], 16, { v: 1.2, up: 1.4, dur: 1.2 }));
    UI.toast?.('Neu auf dem Ermittlungsbrett: ' + S.title + ' (' + whCount() + '/5)');
  }));
}
// Der Kreis ist geschlossen: das Brett zeigt in die Mitte
function ringScene() {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Die roten Fäden laufen einmal rund ums Brett. Ein Kreis. In der Mitte ist ein leerer Fleck. Dort gehört ein Name hin.)' },
    { say: 'fern', t: 'Der Mörtel, der Wagen, das Brot, der Doktor, das Mädchen. Alles hängt aneinander.' },
    { say: 'volt', t: 'Farbe aus dem Brunnen. Duft aus dem Brot. Lieder aus den Kindern. Und die bunten Kinder auf eine Liste.' },
    { say: 'mira', t: 'Er hilft nicht.| Er erntet.' },
    { say: 'brix', t: '(Brix schreibt den Namen in die Mitte. Er drückt so fest, dass der Stift bricht.)' },
    { say: 'fern', t: 'Das hier ist mehr wert als jeder Zettel, den er an Wände hängt. Wenn uns einer nicht glaubt, zeigen wir ihm das.' },
  ], {}, () => { gainXp(600); sfx('solve'); UI.toast?.('Das Brett ist vollständig. Es zählt, wenn ihr später Menschen überzeugen müsst.'); });
}

// ------------------------------------------------------------------ Takt, Bedienen, Gespräche
let tickT = 0;
export function whTick(dt) {
  items();
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.4;
  const f = F(); if (!f.whOn) { if (W1M() >= 0 && G.qi > W1M()) f.whOn = 1; else return; }
  if (f.whRingP && !f.whRing) { f.whRing = 1; f.whRingP = 0; return ringScene(); }
  if (G.L !== 0 || !whPlaces()) return;
  for (let i = 0; i < 5; i++) {
    build(i); if (has(i)) continue;
    const n = npc(ST[i].sid); if (!(f.whT || {})[i] && n && near([n.x, n.y], 3.2)) return talk(i, n);
  }
}
const at = (i, x, y) => { const s = (F().whS || [])[i]; return !!s && s[0] === x && s[1] === y; };
export function whNoMine(x, y) { for (let i = 0; i < 5; i++) if (at(i, x, y)) return true; return false; }
export function whLabel(b, x, y) {
  if (G.L !== 0 || !F().whOn) return null;
  for (let i = 0; i < 5; i++) if (at(i, x, y) && (F().whT || {})[i] && !has(i)) return ST[i].look2;
  return null;
}
export function whUse(b, x, y) {
  if (!whLabel(b, x, y)) return false;
  for (let i = 0; i < 5; i++) if (at(i, x, y)) { find(i); return true; }
  return false;
}
const IDLE = {
  wh_hannes: ['Das Dach hält. Das muss man ihm lassen. Das Dach hält.', 'Lina hat früher beim Melken gesungen. Die Kühe geben seitdem weniger. Sagt man nicht laut.'],
  wh_lina: ['…', '…'],
  wh_ute: ['Er kommt am Ersten. Immer am Ersten. Pünktlicher als der Regen.', 'Ich trink jetzt Tee. Weiß nicht, warum. Das Wasser ist doch gut.'],
  wh_frieda: ['Hundert Laibe. Und für mich selbst back ich nachts einen kleinen. Im alten Ofen. Der riecht noch.', 'Das Mehl ist so weiß. So weiß war Mehl früher nie.'],
  wh_bodo: ['Ruhige Kinder sind glückliche Kinder. Steht in dem Buch, das er mir geschenkt hat.', 'Einer hat letzte Woche gelacht. Mitten im Unterricht. Der Doktor hat ihn gleich angesehen.'],
  wh_rike: ['Der Doktor schreibt alles auf. Alles. Ich weiß nicht, wem er es zeigt.', 'Ich nehm die Pillen nicht. Ich hab ja keinen Kummer. Glaub ich.'],
};
export function whTalk(n) {
  const i = ST.findIndex(S => S.sid === n.sid), f = F();
  if (i >= 0 && !(f.whT || {})[i]) { talk(i, n); return true; }
  const L = IDLE[n.sid]; if (!L) return false; n.ik = ((n.ik ?? -1) + 1) % L.length;
  runScene([{ face: n.sid, to: 'brix' }, { say: n.sid, t: L[n.ik] }], { [n.sid]: n }); return true;
}

// ------------------------------------------------------------------ Das Brett (Tagebuch-Reiter „Ermittlung“)
// Fünf Zettel im Fünfeck um die Mitte; antippen, dann einen zweiten antippen: passt es, bleibt ein roter Faden.
// Plätze gemischt (Dach oben links, Brunnen unten rechts, Ofen unten links, Schule oben rechts, Doktor oben Mitte): Nachbarn am Brett sind nicht die Lösung
const POS = [[18, 26], [82, 76], [18, 76], [82, 26], [50, 20]];
const norm = w => w.replace(/^grauem /, 'grauer ');
const shared = (a, b) => { const k = s => [...ST[s].note.matchAll(/\[\[(.+?)\]\]/g)].map(m => norm(m[1])), w2 = k(b); return k(a).find(w => w2.includes(w)) || null; };
const SAY = { 'grauer Mörtel': 'derselbe graue Mörtel', 'Wagen mit dem grauen Rad': 'derselbe Wagen mit dem grauen Rad', 'Schulbrot': 'das Schulbrot', 'Doktor Fahl': 'Doktor Fahl', 'Lina': 'Lina' };
let sel = -1, msg = '';
const E = (tag, css, html) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; };
export function caseTab(body, rerender) {
  const f = F(), L = new Set(f.whL || []), P = whPlaces() || [];
  body.append(E('div', 'margin:2px 0 6px;color:#cfc8b8;font-size:12px', 'Beweise: <b style="color:#ffd34a">' + whCount() + '</b> / 5 · Fäden: <b style="color:#ff7a6a">' + RING.filter(r => L.has(r)).length + '</b> / 5' + (f.whRing ? ' · <b style="color:#ffd34a">Kreis geschlossen</b>' : '')));
  const used = new Set(); for (const r of L) { const [a, b] = r.split('-').map(Number), w = shared(a, b); if (w) used.add(w); }
  const board = E('div', 'position:relative;width:100%;max-width:560px;height:min(300px,46vh);min-height:220px;margin:0 auto;border-radius:14px;background:#a7774a;box-shadow:inset 0 0 0 6px #6e4a2c,inset 0 0 24px rgba(0,0,0,.35);overflow:hidden');
  // Korkkrümel
  for (let i = 0; i < 70; i++) board.append(E('i', 'position:absolute;left:' + ((i * 37) % 100) + '%;top:' + ((i * 61) % 100) + '%;width:3px;height:3px;background:' + (i % 3 ? '#8d6038' : '#c08f5e')));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  for (const r of L) { const [a, b] = r.split('-').map(Number), ln = document.createElementNS(svg.namespaceURI, 'line');
    ln.setAttribute('x1', POS[a][0]); ln.setAttribute('y1', POS[a][1]); ln.setAttribute('x2', POS[b][0]); ln.setAttribute('y2', POS[b][1]);
    ln.setAttribute('stroke', '#d6201a'); ln.setAttribute('stroke-width', '1.1'); ln.setAttribute('vector-effect', 'non-scaling-stroke'); ln.style.strokeWidth = '3px'; svg.append(ln); }
  board.append(svg);
  // Mitte
  const mid = E('div', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-2deg);width:24%;padding:6px;text-align:center;font-size:11px;line-height:1.25;border-radius:6px;' + (f.whRing ? 'background:#f3ecdc;color:#2a2034;box-shadow:0 2px 0 #0004' : 'background:#0000;color:#f3ecdc99;border:2px dashed #f3ecdc66'),
    f.whRing ? '<b style="font-size:14px;color:#b3261e">CYDAN</b><br>Er hilft nicht. Er erntet.' : 'Was hängt woran?');
  board.append(mid);
  ST.forEach((S, i) => {
    const ok = has(i), [x, y] = POS[i], rot = [-3, 2, -1, 3, -2][i];
    const card = E('div', 'position:absolute;left:' + x + '%;top:' + y + '%;transform:translate(-50%,-50%) rotate(' + rot + 'deg);width:27%;max-width:150px;padding:8px 6px 5px;border-radius:4px;font-size:11px;line-height:1.2;text-align:center;cursor:pointer;' +
      (ok ? 'background:#f6efdc;color:#2a2034;box-shadow:0 3px 0 #0005' : 'background:#e8dfc955;color:#4a3a2a;border:1px dashed #6e4a2c') + (sel === i ? ';outline:3px solid #ffd34a' : ''));
    card.append(E('i', 'position:absolute;left:50%;top:-5px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#d6201a;box-shadow:0 1px 0 #0006'));
    if (ok) { const c = sheetCell('sp_items', S.ic); if (c) { const cv = mk(32, 32), g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c.im, c.sx, c.sy, 32, 32, 0, 0, 32, 32); cv.style.cssText = 'display:block;margin:0 auto 2px;image-rendering:pixelated'; card.append(cv); }
      card.append(E('div', 'font-weight:bold', S.title)); card.append(E('div', 'font-size:10px;opacity:.7', P[i]?.name || '')); }
    else card.append(E('div', 'padding:6px 0', '<b>?</b><br>' + S.title));
    card.onclick = () => { sfx('tab'); if (!ok || f.whRing) { sel = i; msg = ''; return rerender(); } if (sel < 0 || sel === i || !has(sel)) { sel = sel === i ? -1 : i; msg = ''; return rerender(); } tie(sel, i); sel = -1; rerender(); };
    board.append(card);
  });
  body.append(board);
  body.append(E('div', 'min-height:18px;margin:6px 2px 2px;color:#f3d9a8;font-size:12px;text-align:center', msg || (whCount() >= 2 && !f.whRing ? 'Tippe einen Zettel an und lies. Dann einen zweiten: Haben beide etwas gemeinsam, spannt Brix einen roten Faden.' : '')));
  // Der angetippte Zettel in voller Länge (Gemeinsamkeiten erst rot, wenn ein Faden sie gefunden hat)
  if (sel >= 0) { const S = ST[sel], t = P[sel]?.name || '';
    body.append(E('div', 'max-width:560px;margin:4px auto;padding:8px 10px;border-radius:6px;background:#f6efdc;color:#2a2034;font-size:12.5px;line-height:1.35',
      '<b>' + S.title + '</b> · ' + (has(sel) ? S.note.replace('{t}', t).replace(/\[\[(.+?)\]\]/g, (m, w) => used.has(norm(w)) ? '<b style="color:#b3261e">' + w + '</b>' : w) : (f.whOn && t ? 'In ' + t + ' ' + S.rumor + '. Noch nicht selbst angesehen.' : 'Noch nichts darüber gehört.')))); }
  // Wegweiser zu den Gerüchten
  if (f.whOn && P.length) { const box = E('div', 'margin-top:4px');
    P.forEach((p, i) => { if (has(i)) return; const d = Math.round(dist(p.at[0], p.at[1], G.player.x, G.player.y));
      box.append(E('div', 'padding:3px 6px;font-size:12px;color:#cfc8b8', '◇ ' + ST[i].title + ' · ' + p.name + ' · ' + (G.L ? 'Oberwelt' : dirWord(p.at[0] - G.player.x, p.at[1] - G.player.y) + ', ' + d + ' Felder'))); });
    body.append(box); }
}
function tie(a, b) {
  const f = F(), r = edge(a, b), L = (f.whL ||= []);
  if (L.includes(r)) { msg = '(Da hängt schon ein Faden.)'; return; }
  if (!RING.includes(r)) { msg = '(Brix hält den Faden zwischen die beiden. Nein. Da ist nichts, was beide teilen.)'; sfx('error'); return; }
  L.push(r); sfx('ding'); const same = shared(a, b); msg = '(Ein roter Faden: ' + (SAY[same] || ST[a].title + ' und ' + ST[b].title) + '.)';
  if (RING.every(x => L.includes(x))) { f.whRingP = 1; msg = '(Der Kreis ist geschlossen.)'; setTimeout(() => { if (G.panel === 'journal') closePanel(); }, 1100); }
}

// ------------------------------------------------------------------ Wirkung in Akt III und im Epilog
const SHOW = {
  meadow: [0, 'Ein Ziegel mit grauem Mörtel? Unsere Orgel hat er auch „ausbessern“ lassen. Vor dem Fest. Mit genau so grauem Zeug.'],
  swamp: [4, 'Graue Pillen. Wenna hatte auch welche, „gegen zu viel Kummer“. Ich hab sie weggeworfen und wusste nicht, warum. Jetzt weiß ich es.'],
  desert: [1, 'Wasser, das nach nichts schmeckt. In der Wüste merkt man das beim ersten Schluck. Die Karawanen tragen solche Fässer nach Osten.'],
  snow: [3, 'Eine Liste mit Häkchen. Sein Bote hatte auch so eine. Mit den Namen aus meinem Tal. Ich hab sie verbrannt.'],
  beach: [2, 'Graues Brot. Das hat der nette Herr am Morgen nach der Sturmnacht verteilt. An die Waisen. Danach hat keins mehr geweint.| Ich hab es gesehen. Und nichts gesagt.'],
  mystic: [-1, 'Die Toten sagen: Er hat ihnen die Farbe genommen, als sie noch lebten. Ganz langsam. Mit Brot und Freundlichkeit.'],
};
export function caseShow(g, sp) {
  const n = whCount(); if (!n) return [];
  const S = SHOW[g]; if (!S) return []; const own = S[0] < 0 || has(S[0]);
  const show = own && S[0] >= 0 ? ITEMS.find(it => it[2] === ST[S[0]].ic)?.[1] : null;
  return [
    { say: 'brix', t: '(Brix zeigt ' + (show ? 'den Beweis: ' + show : n >= 3 ? 'das Ermittlungsbrett. Die Zettel, die Fäden' : 'was ihr gefunden habt') + '.)' },
    { say: sp, t: own ? S[1] : 'Das… das hab ich auch gesehen. Ich hab nur nie hingesehen.' },
    ...(whRing() ? [{ say: sp, t: 'Ich erzähl es weiter. Jedem, der fragt. Und denen, die nicht fragen, auch.' }] : []),
  ];
}
export function caseEpilog() {
  if (whRing()) return { say: 'erinnerung', t: '„Er hat mein Dach geflickt“, sagt ein Mann in einer Stadt. „Ich hab’s ihm geglaubt.“| Dann sieht er hoch. Am Marktplatz hängt ein Brett mit roten Fäden. Jemand hat es abgeschrieben, und jemand anders hat es weitergetragen. Lina singt wieder. Falsch, und sehr laut.' };
  if (whCount() >= 3) return { say: 'erinnerung', t: '„Ich hab ihm mein Brot gegeben“, sagt eine Bäckerin. „Er hat mein Dach geflickt“, sagt ein Mann. „Ich hab’s ihm geglaubt.“| Ein paar sehen dabei hoch. Sie haben die Beweise gesehen. Sie erzählen es weiter, leise.' };
  return null;
}
// Für Tests in der Konsole
export const WH = { ST, RING, whPlaces, caseStart, find: i => find(i), talk: i => talk(i), tie };
