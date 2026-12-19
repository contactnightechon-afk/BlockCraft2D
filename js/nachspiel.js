// Nachspiel „Spuren des Fremden“ (17.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 8, Variante A: jetzt bauen) für „BlockCraft: A Pocket Adventure“.
// Etwa 45 Minuten nach dem Abspann, endet offen und führt zum DLC. Der Fremde wird nie gezeigt, nur seine Spuren.
//   n1 Ein Morgen danach: Fern träumt von der Salzpfütze.
//   n2 Die Salzpfütze (Schlachtfeld im Basaltland, akt3.js field()): ein Spiegelbild, das nicht Brix ist (Gemälde sp_bild 3), eine schwarze Linie zeigt hinaus.
//   n3 Der Strich am Rand: wo die Welt nur vorgezeichnet ist (Papierboden, Skizzenbäume), ein schwarzer Strich, der zum Lichtungshain zeigt.
//      Eine Nacht dort: am Morgen ist er genau ein Feld länger. Er wächst ab dann jeden Spieltag um ein Feld (bis 60).
//   n4 Zeichen jenseits des Rahmens: in jeder Dimension (100–103) ein Zeichen nahe der Ankunft. Zwei genügen, die anderen bleiben zu finden.
//   n5 Ein letzter Brief: Ansel schreibt Brix’ alten Namen auf und streicht ihn wieder durch. P.S.: Lio sieht einen schwarzen Strich. Fortsetzung folgt.
// Alte Spielstände in e1–e5 nach dem Epilog springen einmal auf n1 und danach zurück (nsRet).
// Zustand in G.flags.ns*: nsPud (Pfütze), nsEdge/nsDir/nsDay0 (Strich), nsStr (gesetzte Strichfelder), nsSign (Dimension → Feld), nsSeen (gelesene Zeichen), nsRet, nsDone.
// Nur vorhandene Bilder: DECO a3Puddle, a3Stroke, a3Ink, sketchT, Boden wool, Gemälde sp_bild 3.
import { G, UI, questEvent, dirWord } from './game.js';
import { QUESTS } from './story.js';
import { setB, getB, setF, getF, getA, getH, surf, walkable, canStep, isCliff, isTree, ID, structAt } from './world.js';
import { SK } from './realms.js';
import { hasGift } from './hearts.js';
import { DECO, OBJ } from './data.js';
import { citiesNear } from './cities.js';
import { sceneOn, SPK } from './scene.js';
import { sfx } from './audio.js';
import { dist } from './util.js';
import { spotNear, runScene } from './prolog.js';
import { mates } from './akt1.js';
import { field } from './akt3.js';

const F = () => G.flags;
const ALL = ['mira', 'volt', 'fern'];
const CAP = 'NACHSPIEL · SPUREN DES FREMDEN';
const CH = ['n1', 'n2', 'n3', 'n4', 'n5'];
const near = (at, r) => !!at && dist(at[0], at[1], G.player.x, G.player.y) < r;
const where = at => dirWord(at[0] - G.player.x, at[1] - G.player.y) + ', ' + Math.round(dist(at[0], at[1], G.player.x, G.player.y)) + ' Felder';
const setHour = (h, nextDay) => { G.time = Math.floor(G.time) + (nextDay ? 1 : 0) + h / 24; if (nextDay) G.day++; };
const run = (steps, then) => runScene(steps, {}, then, { cap: CAP });
const done = id => () => questEvent('scene', id);
const qIdx = id => QUESTS.findIndex(q => q.id === id);
const REALMS = { 100: 'Sternenmeer', 101: 'Wasserreich', 102: 'Glutreich', 103: 'Skizzenreich' };

// ------------------------------------------------------------------ Orte
function home() { const sc = citiesNear(0, 0).find(c => c.start); return sc?.wp ? [sc.wp[0] + 0.5, sc.wp[1] + 0.5] : [0.5, 0.5]; }
// Die Salzpfütze auf dem Schlachtfeld (buildField in akt3.js); fehlt sie, kommt eine dazu
function puddle() {
  const f = F(); if (f.nsPud) return f.nsPud; const L = field(); if (!L) return null; const H = L.H, fx = H.hx + 0.5, fy = H.hy + 10.5;
  if (!near([fx, fy], 50)) return [fx + 3, fy + 8];
  for (let r = 0; r <= 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = Math.round(fx) + dx, y = Math.round(fy) + dy; if (getB(0, x, y) === DECO.a3Puddle) return (f.nsPud = [x + 0.5, y + 0.5]); }
  const s = spotNear(Math.round(fx) + 3, Math.round(fy) + 8, 0, 4); if (!s) return null; setB(0, s[0], s[1], DECO.a3Puddle); return (f.nsPud = [s[0] + 0.5, s[1] + 0.5]);
}
// Der Rand: hinter der Pfütze, vom Lichtungshain aus gesehen, bis zu 180 Felder weiter – aber nur dort, wo man von der Pfütze aus zu Fuß
// hinkommt (Klippen, Lava; Wasser geht, die Gezeitengabe hat man nach Akt II). Früher war es ein fester Punkt auf der Linie, und in
// Welt 3030 lag er hinter Klippen (Prüfstand 17.12.). Gesucht wird in Häppchen (Breitensuche je Aufruf begrenzt), damit nichts ruckelt.
// Rückgabe: Feld, null (keine Pfütze), false (Suche läuft noch).
let ES = null;
// Wasser (Gezeitengabe) und Lava (Eishauch lässt sie erstarren) gehen; beide Gaben hat man nach Akt II. Die Pfütze liegt oft im Lavafeld.
const pass = (ax, ay, bx, by) => { const fl = getF(0, bx, by); if (fl === ID.water || (fl === ID.lava && hasGift('frost'))) return !isCliff(0, bx, by) && getH(0, ax, ay) === getH(0, bx, by); return canStep(0, ax, ay, bx, by); };
function edge(budget = 2500) {
  const f = F(); if (f.nsEdge) return f.nsEdge; const P = puddle(); if (!P || !f.nsPud) return P ? false : null; const h = home();
  const d = Math.max(1, dist(P[0], P[1], h[0], h[1])), ux = (P[0] - h[0]) / d, uy = (P[1] - h[1]) / d;
  if (!ES || ES.seed !== G.seed) { const x0 = Math.floor(P[0]), y0 = Math.floor(P[1]); ES = { seed: G.seed, q: [[x0, y0]], qi: 0, seen: new Set([x0 * 100003 + y0]), best: null, bs: -1e9, n: 0 }; }
  const K = (x, y) => x * 100003 + y;
  for (let k = 0; k < budget && ES.qi < ES.q.length && ES.n < 160000; k++, ES.n++) {
    const [x, y] = ES.q[ES.qi++], px = x + 0.5 - P[0], py = y + 0.5 - P[1], pr = px * ux + py * uy, lat = Math.abs(px * uy - py * ux);
    if (getF(0, x, y) !== ID.water && getF(0, x, y) !== ID.lava) { const sc = Math.min(pr, 180) - lat * 0.5; if (sc > ES.bs) { ES.bs = sc; ES.best = [x + 0.5, y + 0.5, pr]; } }
    if (Math.hypot(px, py) > 230) continue;
    const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    if (isCliff(0, x, y + 1) && getH(0, x, y) - getH(0, x, y + 2) === 1 && walkable(0, x, y + 2)) nb.push([x, y + 2]); // Sprung über die Kante nach Süden
    for (const [nx, ny] of nb) { const kk = K(nx, ny); if (ES.seen.has(kk) || !pass(x, y, nx, ny)) continue; ES.seen.add(kk); ES.q.push([nx, ny]); }
  }
  if (ES.qi < ES.q.length && ES.n < 160000) return false; // weiter im nächsten Takt
  if (ES.best && ES.best[2] >= 20) f.nsEdge = [ES.best[0], ES.best[1]]; // lieber näher und erreichbar als weit und unerreichbar
  else { // kaum Land hinter der Pfütze: wie früher ein Punkt auf der Linie
    const a0 = Math.atan2(uy, ux), R = d + 180;
    for (const da of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5, 0.8, -0.8]) { const x = Math.round(h[0] + Math.cos(a0 + da) * R), y = Math.round(h[1] + Math.sin(a0 + da) * R), s = surf(x, y); if (s && !s.water) { f.nsEdge = [x + 0.5, y + 0.5]; break; } }
    if (!f.nsEdge) f.nsEdge = [Math.round(h[0] + ux * R) + 0.5, Math.round(h[1] + uy * R) + 0.5];
  }
  ES = null;
  const e = f.nsEdge, dd = Math.max(1, dist(e[0], e[1], h[0], h[1])); f.nsDir = [(h[0] - e[0]) / dd, (h[1] - e[1]) / dd];
  return e;
}
const strokeLen = () => { const f = F(); return f.nsDay0 == null ? 6 : Math.min(60, 6 + Math.max(0, G.day - f.nsDay0)); };
// Papierboden und Skizzenbäume um den Rand (einmal), dann den Strich bis zur heutigen Länge (ein Requisit alle zwei Felder)
function buildEdge() {
  const f = F(), e = edge(); if (!e || !near(e, 40)) return;
  if (!f.nsPaper) { f.nsPaper = 1; const [cx, cy] = [Math.floor(e[0]), Math.floor(e[1])];
    // Gewachsenes wird zur Vorzeichnung: Bäume werden Skizzenbäume, alles andere verschwindet; Klippen, Wasser und Lava bleiben
    for (let y = -9; y <= 9; y++) for (let x = -12; x <= 12; x++) { const d = Math.hypot(x / 1.3, y) + Math.sin((x + y) * 1.7) * 0.8; if (d > 8.5) continue; const X = cx + x, Y = cy + y, b = getB(0, X, Y), tr = !!b && isTree(0, X, Y);
      if (b) { setB(0, X, Y, 0); if (!walkable(0, X, Y)) { setB(0, X, Y, b); continue; } }
      else if (!walkable(0, X, Y)) continue;
      setF(0, X, Y, ID.wool); if (tr && d > 2 && DECO.sketchT) setB(0, X, Y, DECO.sketchT); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.4, r = 5 + (i % 3), s = spotNear(Math.round(cx + Math.cos(a) * r * 1.3), Math.round(cy + Math.sin(a) * r), 0, 2); if (s && DECO.sketchT) setB(0, s[0], s[1], DECO.sketchT); } }
  if (f.nsDay0 == null) return; const S = (f.nsStr ||= []), n = Math.ceil(strokeLen() / 2), [dx, dy] = f.nsDir;
  for (let k = S.length; k < n; k++) { const x = Math.floor(e[0] + dx * k * 2), y = Math.floor(e[1] + dy * k * 2); if (!getB(0, x, y) || getB(0, x, y) === DECO.sketchT) setB(0, x, y, DECO.a3Stroke); S.push([x, y]); }
}

// ------------------------------------------------------------------ Szenen
function morgen() {
  run([
    ...mates(...ALL), { do: () => setHour(8, true) },
    { say: 'brix', t: '(Der erste Morgen ohne Auftrag. Lio hat Brix geweckt, um zu fragen, ob er schon wach ist.)' },
    { say: 'mira', t: 'Und jetzt? Ich hab nichts mehr zu suchen. Komisches Gefühl. Wie ein Netz ohne Fisch. Nein, wie ein Fisch ohne Netz! Das ist ja gut! Ha!' },
    { say: 'volt', t: 'Ich hab einen Plan: nichts. Den ganzen Tag. Ich übe schon.' },
    { say: 'fern', t: 'Die Pfütze.' },
    { say: 'volt', t: 'Welche Pfütze? Ich kenne keine Pfütze. Ich habe einen Plan.' },
    { say: 'fern', t: 'Im Basaltland. Auf dem Schlachtfeld. Als das Glutherz geheilt war, hat sie sich bewegt. Ohne Wind.' },
    { say: 'fern', t: 'Ich träume seit drei Nächten davon. Ich träume sonst nie.' },
    { say: 'mira', t: 'Du träumst nie? Gar nie? Ich träum jede Nacht. Meistens von Suppe.' },
    { say: 'brix', t: '(Brix sagt nichts. Er hat auch davon geträumt. Von Wasser, das sich kräuselt, obwohl niemand atmet.)' },
    { ch: ['Wir sehen nach.', 'Nur kurz. Dann Pause.'], key: 'ns_1' },
    { if: ['ns_1', 0], say: 'mira', t: 'Na klar sehen wir nach. Wir sehen immer nach. Das ist so unser Ding.' },
    { if: ['ns_1', 1], say: 'volt', t: 'Kurz. Habt ihr das gehört? Kurz. Ich halt dich daran fest, Brix. Mit beiden Händen.' },
  ], done('n1'));
}
function pfuetze(P) {
  const f = F(), e = edge(250000), dir = e ? dirWord(e[0] - P[0], e[1] - P[1]) : 'Westen'; // Rest der Wegsuche jetzt fertig machen
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Das Schlachtfeld. Die Rippen der Götter, die Salzkrusten, die erstarrte Lavawelle. Alles ist still. Nur die Pfütze nicht.)' },
    { say: 'brix', t: '(Das Wasser kräuselt sich. Einmal. Dann noch einmal. Als würde jemand von unten mit dem Finger dagegen tippen.)' },
    { say: 'volt', t: 'Das ist ein Fisch. Ein Salzfisch. Gibt’s die? Sagt mir, dass es die gibt.' },
    { say: 'mira', t: 'In einer Pfütze? Ich bin Fischerin, Volt. Da ist kein Fisch.' },
    { say: 'brix', t: '(Brix beugt sich über das Wasser.)' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.4 }, { paint: 3, sh: 'sp_bild' },
    { say: 'erinnerung', t: 'Im Wasser ist Brix. Und hinter Brix steht jemand.' },
    { say: 'erinnerung', t: 'Groß. Schmal. Wo ein Gesicht sein sollte, ist eine Stelle, an der das Bild aufhört. Nicht schwarz. Nicht leer.| Einfach nicht gemalt.' },
    { say: 'erinnerung', t: 'Brix dreht sich um. Hinter ihm ist niemand.| Im Wasser steht er noch.' },
    { say: 'erinnerung', t: 'Er hebt eine Hand und tippt von innen an die Oberfläche. Dreimal. Höflich. Wie man an eine Tür klopft, hinter der man jemanden kennt.' },
    { paint: null }, { fade: 0 }, { mood: 'wiese' }, { shake: 0.4 },
    { say: 'mira', t: 'Brix! Du bist ganz weiß. Weißer als Volt nach dem Erdbeerwein.' },
    { say: 'volt', t: 'Das war ein einziges Mal. Und es war Kirsch.' },
    { say: 'fern', t: 'Was hast du gesehen?' },
    { ch: ['Jemanden hinter mir.', 'Nur mich.', '(schweigen)'], key: 'ns_2' },
    { if: ['ns_2', 0], say: 'fern', t: 'Da steht keiner. Da stand die ganze Zeit keiner. Ich hab aufgepasst.| …Ich glaub dir trotzdem.' },
    { if: ['ns_2', 1], say: 'fern', t: 'Du lügst schlechter als früher. Das ist gut.' },
    { if: ['ns_2', 2], say: 'fern', t: 'Gut. Dann schweigen wir zusammen. Aber nicht zu lange. Das hatten wir schon.' },
    { say: 'brix', t: '(Das Salz am Rand der Pfütze ist aufgesprungen. Eine dünne schwarze Linie läuft hinaus, über das Schlachtfeld, nach ' + dir + '. Nach ein paar Schritten sieht man sie nicht mehr.)' },
    { say: 'fern', t: 'Die zeigt irgendwohin. Und ich mag nicht, wohin sie zeigt.' },
    { say: 'mira', t: 'Wohin denn?' },
    { say: 'fern', t: 'Weg. Ganz weit weg. Dahin, wo auf keiner Karte mehr was steht.' },
  ], () => { const e2 = edge(); if (e2) { G.known.set('ns:edge', { x: Math.floor(e2[0]), y: Math.floor(e2[1]), L: 0, type: 'place', name: 'Der Rand' }); UI.mapDirty?.(); } done('n2')(); });
}
function rand(e) {
  const f = F(), h = home(), toHome = dirWord(h[0] - e[0], h[1] - e[1]), days = Math.round(dist(e[0], e[1], h[0], h[1]));
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Hier hört die Welt auf, fertig zu sein. Das Gras wird zu Papier. Die Bäume sind nur noch Linien, mit Bleistift vorgezeichnet. Weiter hinten ist gar nichts mehr. Nur Weiß.)' },
    { say: 'volt', t: 'Ah. Hier hat der Maler Feierabend gemacht. Kenn ich. So sehen meine Lieder ab der dritten Strophe auch aus.' },
    { say: 'brix', t: '(Mitten durch das Papier zieht sich ein Strich. Schwarz, glänzend, wie frisch gezogen. Er ist ' + strokeLen() + ' Felder lang. Er zeigt nach ' + toHome + '.)' },
    { say: 'fern', t: 'Er zeigt zu uns. Nach Hause.' },
    { say: 'mira', t: 'Vielleicht ist das nur ein Strich. Leute malen Striche. Lio malt den ganzen Tag Striche.' },
    { say: 'fern', t: 'Lio malt nicht mit dem Schwarz.' },
    { say: 'brix', t: '(Brix berührt ihn. Er ist kalt, kälter als Eis. Er fühlt sich an wie eine Handschrift, die man kennt, ohne sie lesen zu können.)' },
    { say: 'mira', t: 'Wir bleiben über Nacht. Ich will sehen, ob er wächst. Wenn er wächst, hau ich ihn. Wenn er nicht wächst, hau ich ihn auch.' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.4 },
    { say: 'erinnerung', t: 'Die Nacht am Rand der Welt ist still. Keine Grillen. Papier zirpt nicht.' },
    { say: 'erinnerung', t: 'Volt spielt leise. Fern hält Wache. Mira schläft mit dem Ruder im Arm.' },
    { say: 'erinnerung', t: 'Brix schläft nicht. Er sieht auf den Strich.| Man sieht ihn nie wachsen. Man sieht nur am Morgen, dass er gewachsen ist.' },
    { do: () => { setHour(7, true); buildEdge(); sfx('magic'); } }, { fade: 0 }, { mood: 'wiese' },
    { say: 'fern', t: 'Ein Feld. Genau ein Feld länger. Ich hab gestern Abend einen Stein hingelegt.' },
    { say: 'volt', t: 'Ein Feld am Tag. Das ist… langsam. Bis der bei uns ist, sind wir alt. Oder? Rechnet das mal einer. Ich rechne nicht. Ich bin Musiker.' },
    { say: 'fern', t: days + ' Felder bis zum Lichtungshain.| ' + days + ' Tage.' },
    { say: 'mira', t: 'Das sind… viele Tage. Gut. Viele Tage sind gut. Da kann man viel Suppe essen.' },
    { say: 'brix', t: '(Niemand lacht. Dann lacht Mira trotzdem, laut, und dann die anderen auch, weil man bei Mira nicht nicht lachen kann.)' },
    { say: 'fern', t: 'Wenn er hier etwas hinterlässt, dann woanders auch. Hinter den Toren. Da, wo die Welt noch weniger fertig ist.' },
  ], done('n3'));
  // Der Strich wächst ab heute; die Szene setzt den Morgen schon einen Tag weiter
  f.nsDay0 = G.day; buildEdge();
}
// Zeichen in den Dimensionen (ohne Gefährten-Figuren: dort gilt der Boden der Oberwelt nicht)
const SIGN = {
  100: ['a3Stroke', [
    { say: 'brix', t: '(Zwischen den Sternen am Boden zieht sich ein schwarzer Strich. Jemand hat die Sternbilder neu verbunden. Sie zeigen keine Tiere mehr.| Sie zeigen eine Hand, die nach etwas greift.)' },
    { say: 'volt', t: 'Ich hab früher Sternbilder erfunden, um Leute zu beeindrucken. „Der große Löffel.“ „Der Hund mit Hut.“| Das hier hätte keinen beeindruckt. Das hätte alle verjagt.' }]],
  101: ['a3Puddle', [
    { say: 'brix', t: '(Eine Pfütze, mitten im Wasserreich, wo alles Wasser ist. Nur sie ist still. Darin: Brix.)' },
    { say: 'brix', t: '(Diesmal steht keiner hinter ihm. Diesmal steht jemand vor ihm, auf der anderen Seite des Wassers. Mit dem Rücken zu ihm. Als würde er warten, dass Brix zuerst etwas sagt.)' },
    { say: 'mira', t: 'Ich hasse diese Pfützen. Ich! Eine Fischerin! Merkt euch den Tag.' }]],
  102: ['a3Ink', [
    { say: 'brix', t: '(Auf einem Basaltblock: ein Handabdruck in Schwarz. Die Glut ringsum ist erloschen, in einem Kreis, genau so groß wie die Hand.)' },
    { say: 'fern', t: 'Kalt. Mitten im Feuer. Kalt.' },
    { say: 'volt', t: 'Wer legt seine Hand in ein Feuer und macht es kalt? Das ist doch keine Art. Feuer hat auch Gefühle.' }]],
  103: ['a3Stroke', [
    { say: 'brix', t: '(Auf dem Papier, zwischen den Vorzeichnungen: eine Unterschrift. Brix kennt sie nicht. Seine Hand kennt sie. Sie fährt sie nach, bevor er es merkt.)' },
    { say: 'brix', t: '(Quer über der Unterschrift: ein schwarzer Strich. Durchgestrichen. Ordentlich, mit Lineal.)' },
    { say: 'fern', t: 'Das war deine Hand, Brix. Die da nachgefahren ist. Ich hab’s gesehen.' },
    { say: 'mira', t: 'Und der Strich drüber? Wer streicht denn eine Unterschrift durch? Das macht man doch nur, wenn…| …wenn man will, dass einer nicht mehr gilt.' }]],
};
const seen = () => Object.keys(F().nsSeen || {}).length;
function signScene(L) {
  const f = F(), first = !seen(), [, steps] = SIGN[L];
  run([
    ...(first ? [{ say: 'brix', t: '(Gleich hinter dem Tor. Als hätte jemand gewusst, dass Brix kommt. Als hätte er es ihm hingelegt.)' }] : []),
    ...steps,
  ], () => {
    (f.nsSeen ||= {})[L] = 1; sfx('ding'); UI.toast?.('Zeichen des Fremden: ' + REALMS[L] + ' (' + seen() + '/4)');
    if (seen() === 2 && QUESTS[G.qi]?.id === 'n4') setTimeout(() => run([
      { say: 'mira', t: 'Zwei Zeichen. Mehr will ich heute nicht sehen. Ich will nach Hause. Ich will Suppe.' },
      { say: 'fern', t: 'Die anderen finden wir auch noch. Er hat sie für uns hingelegt. Er will, dass wir sie finden.' },
      { say: 'volt', t: 'Dann finden wir sie langsam. Ganz langsam. Aus Trotz.' },
    ], done('n4')), 600);
  });
}
function brief() {
  run([
    ...mates(...ALL),
    { say: 'brix', t: '(Pips. Er kommt von weit her, das sieht man an den Federn. Er landet auf Brix’ Kopf und bleibt dort sitzen, als wäre das sein Nest.)' },
    { say: 'brief', t: 'Lieber Brix,| der Herzstein ist so bunt, dass die Kinder sich Sonnenbrillen aus Glasscherben gebaut haben. Marte schmiedet Glocken. Gundel erzählt jedem, sie hätte es ja immer gewusst. Sie hat es nie gewusst.' },
    { say: 'brief', t: 'Ich habe heute Nacht geträumt, ich wüsste deinen Namen. Den alten. Ich bin aufgestanden und habe ihn aufgeschrieben, damit er nicht wegläuft. So macht Lio es mit seinen Träumen.' },
    { say: 'brief', t: 'Hier ist er:' },
    { say: 'brix', t: '(Da steht ein Wort. Es ist durchgestrichen, so fest, dass die Feder das Papier eingerissen hat. Den ersten Buchstaben kann man fast erkennen.| Fast.)' },
    { say: 'brief', t: 'Ich habe ihn wieder durchgestrichen. Nicht, weil er falsch war. Ich glaube, er war richtig.| Aber er gehört dir. Hol ihn dir selbst, wenn du ihn willst. Nicht aus einem Brief von einem alten Mann.' },
    { say: 'brief', t: 'Und Brix ist ein guter Name. Ich habe ihn ausgesucht. Ich bin stolz darauf.| Ansel' },
    { say: 'brief', t: 'P.S. Lio sagt, weit draußen hinter dem Waldrand hätte jemand einen schwarzen Strich auf den Weg gemalt. Jeden Tag ein Stück länger. Ich habe ihm gesagt, er soll nicht so viel erfinden.| Er hat gesagt, er erfindet nie etwas. Das stimmt leider.' },
    { emote: 'mira', e: '…' }, { emote: 'volt', e: '…' }, { emote: 'fern', e: '…' },
    { say: 'mira', t: 'Lio. Der Strich. Ich… nein. Nein, ich sag nichts. Ich sag gar nichts. Seht ihr, wie gut ich nichts sage?' },
    { say: 'volt', t: 'Der ist noch weit weg. Ein Feld am Tag, hat Fern gesagt. Wir haben Zeit. Viel Zeit. Ich hab sogar Zeit für einen Plan. Einen echten diesmal.' },
    { say: 'fern', t: 'Dann machen wir einen. Zusammen.' },
    { ch: ['Ich will meinen Namen wissen.', 'Ich bin Brix.'], key: 'ns_5' },
    { if: ['ns_5', 0], say: 'fern', t: 'Dann suchen wir ihn. Bevor der Strich ankommt.' },
    { if: ['ns_5', 1], say: 'mira', t: 'Ja. Bist du. Und wenn irgendwer was anderes sagt, hau ich ihn. Mit dem Ruder. Zweimal.' },
    { say: 'brix', t: '(Brix faltet den Brief. Das durchgestrichene Wort liegt jetzt innen. Er steckt ihn ein, zu dem Auge des Wächters, das in seiner Tasche warm ist.)' },
    { fade: 1 }, { mood: 'nacht' }, { wait: 0.8 },
    { say: 'erinnerung', t: 'Weit draußen, wo die Welt nur vorgezeichnet ist, wird ein schwarzer Strich ein Feld länger.' },
    { say: 'erinnerung', t: 'Und in einer Salzpfütze im Basaltland tippt jemand von innen an das Wasser.| Dreimal. Höflich. Geduldig.' },
    { say: 'erinnerung', t: '[g]Fortsetzung folgt.[/g]' },
    { fade: 0 }, { mood: 'wiese' },
  ], () => { F().nsDone = 1; UI.banner?.('Spuren des Fremden', 'Fortsetzung folgt', null); done('n5')(); });
}

// ------------------------------------------------------------------ Questtexte
function qtext(q) {
  const f = F();
  if (q.id === 'n2') { const P = puddle(); if (P) q.d = 'Die Salzpfütze auf dem Schlachtfeld im Basaltland (' + (G.L ? 'Oberwelt' : where(P)) + ').'; }
  if (q.id === 'n3') { const e = edge(); if (e) q.d = 'Die schwarze Linie zeigt nach draußen, dahin, wo die Welt nur vorgezeichnet ist (' + (G.L ? 'Oberwelt' : where(e)) + ').'; }
  if (q.id === 'n4') q.d = 'Geht durch ein Dimensionstor. Der Fremde hat Zeichen hinterlassen (' + seen() + '/4, zwei genügen).';
}

// ------------------------------------------------------------------ Takt
let tickT = 0, waitT = 4;
export function nsTick(dt) {
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.3;
  const f = F(), q = QUESTS[G.qi]; if (!q || !f.a3Done) return;
  // Alte Stände: einmal in die Kette, danach zurück zur Quest, bei der sie waren
  if (/^e\d$/.test(q.id) && !f.nsDone && !f.nsRet && qIdx('n1') >= 0) { f.nsRet = q.id; G.qi = qIdx('n1'); G.qp = 0; UI.refresh?.(); return; }
  if (f.nsDone && f.nsRet) { const i = qIdx(f.nsRet); delete f.nsRet; if (i > G.qi) { G.qi = i; G.qp = 0; UI.refresh?.(); } return; }
  // Der Strich wächst weiter, auch nach dem Nachspiel
  if (G.L === 0 && f.nsEdge && near(f.nsEdge, 40)) buildEdge();
  // Lio hatte recht: draußen vor dem Waldrand des Lichtungshains liegt seit dem Brief auch ein Strich (Haken fürs DLC)
  if (G.L === 0 && f.nsDone && !f.nsHome) homeStroke();
  // Zeichen in den Dimensionen: nahe der Ankunft, ab dem Rand (n3)
  if (G.L >= 100 && G.L <= 103 && f.nsDay0 != null) placeSign(G.L);
  if (!CH.includes(q.id)) return; qtext(q);
  const wait = () => (waitT -= 0.3) > 0 ? true : (waitT = 4, false);
  if (q.id === 'n4') { if (seen() >= 2 || (f.nsOne && seen() >= 1 && G.L === 0)) return questEvent('scene', 'n4'); if (G.L === 0 && seen() >= 1 && !f.nsOne) nsTarget(q); return; }
  if (G.L !== 0) return;
  if (q.id === 'n1') return wait() || morgen();
  if (q.id === 'n2') { const P = puddle(); if (!P) return questEvent('scene', 'n2'); if (near(P, 70)) edge(); /* Weg zum Rand schon beim Herlaufen suchen */ if (near(P, 4)) return pfuetze(P); return; }
  if (q.id === 'n3') { const e = edge(); if (e === null) return questEvent('scene', 'n3'); if (!e) return; if (near(e, 40)) buildEdge(); if (near(e, 7)) return rand(e); return; }
  if (q.id === 'n5') return wait() || brief();
}
function homeStroke() {
  const f = F(), h = home(), e = f.prEdge ? [f.prEdge[0] + 0.5, f.prEdge[1] + 0.5] : [h[0] + 14, h[1]], d = Math.max(1, dist(e[0], e[1], h[0], h[1])), ux = (e[0] - h[0]) / d, uy = (e[1] - h[1]) / d;
  const s0 = [e[0] + ux * 20, e[1] + uy * 20]; if (!near(s0, 60)) return; const out = [];
  for (let k = 0; k < 3; k++) { const s = spotNear(Math.round(s0[0] - ux * k * 2), Math.round(s0[1] - uy * k * 2), 0, 1); if (!s) continue; setB(0, s[0], s[1], DECO.a3Stroke); out.push(s); }
  f.nsHome = out;
}
// freies Feld in einer Dimension; im Skizzenreich ohne Vorzeichnung daneben (sonst greift „Ausmalen“ zuerst)
const sketchNear = (L, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (getB(L, x + dx, y + dy) && (getA(L, x + dx, y + dy) & SK)) return true; return false; };
function spotL(L, x0, y0, r1 = 8) {
  for (let r = 0; r <= r1; r++) for (let k = 0; k < Math.max(1, r * 8); k++) { const a = k / Math.max(1, r * 8) * 6.283, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r);
    if (walkable(L, x, y) && !getB(L, x, y) && getF(L, x, y) && !(L === 103 && sketchNear(L, x, y))) return [x, y]; }
  return null;
}
function placeSign(L) {
  const f = F(), S = (f.nsSign ||= {}); if (S[L]) return; const s = spotL(L, -5, 4); if (!s) return;
  const id = DECO[SIGN[L][0]]; if (!id) return; setB(L, s[0], s[1], id); S[L] = s;
  if (!(f.nsSeen || {})[L]) setTimeout(() => UI.toast?.('Gleich beim Tor liegt etwas, das vorher nicht da war.'), 2400);
}
const signAt = (L, x, y) => { const s = F().nsSign?.[L]; return !!s && s[0] === x && s[1] === y; };

// ------------------------------------------------------------------ Bedienen, Abbauschutz, Pfeil
export function nsLabel(b, x, y) { const L = G.L; if (L >= 100 && L <= 103 && signAt(L, x, y)) return (F().nsSeen || {})[L] ? 'Zeichen' : 'Zeichen ansehen'; return null; }
export function nsUse(b, x, y) {
  const L = G.L; if (!(L >= 100 && L <= 103 && signAt(L, x, y))) return false;
  if ((F().nsSeen || {})[L]) { runScene([{ say: 'brix', t: '(Das Zeichen ist noch da. Es wird nicht blasser.)' }], {}, null); return true; }
  signScene(L); return true;
}
export function nsNoMine(x, y) {
  const f = F(), L = G.L;
  if (L >= 100) return signAt(L, x, y);
  if (f.nsPud && Math.floor(f.nsPud[0]) === x && Math.floor(f.nsPud[1]) === y) return true;
  return [...(f.nsStr || []), ...(f.nsHome || [])].some(s => s[0] === x && s[1] === y);
}
export function nsTarget(q) {
  if (!CH.includes(q.id)) return null; const f = F();
  if (G.L >= 100 && G.L <= 103 && q.id !== 'n4') return { hint: 'Zurück durchs Tor in die Oberwelt.' }; // sonst zeigte der Pfeil auf eine Stätte der Dimension
  if (q.id === 'n2' && G.L === 0) { const P = puddle(); return P && { x: P[0], y: P[1], label: 'Die Salzpfütze' }; }
  if (q.id === 'n3' && G.L === 0) { const e = edge(); return e ? { x: e[0], y: e[1], label: 'Der Rand' } : e === false ? { hint: 'Die schwarze Linie zeigt nach draußen. Folge ihr.' } : null; }
  if (q.id === 'n4') {
    if (G.L >= 100 && G.L <= 103) { if (f.nsDay0 != null) placeSign(G.L); const s = f.nsSign?.[G.L]; // gleich legen: sonst stand kurz „gefunden“ da, obwohl noch nichts lag
      if (!s) return { hint: 'Sieh dich bei der Ankunft um. Der Fremde war hier.' };
      return !(f.nsSeen || {})[G.L] ? { x: s[0] + 0.5, y: s[1] + 0.5, label: 'Ein Zeichen' } : { hint: 'Hier ist das Zeichen gefunden. Zurück durchs Tor, dann in eine andere Dimension.' }; }
    if (G.L !== 0) return null;
    // das nächste Dimensionstor in der Oberwelt
    // nur Tore zu Dimensionen, deren Zeichen noch fehlt (17.12.: vorher zeigte der Pfeil nach dem ersten Zeichen wieder auf dasselbe Tor)
    const p = G.player, sn = f.nsSeen || {}, key = 'ns:' + Math.floor(p.x / 60) + ':' + Math.floor(p.y / 60) + ':' + Object.keys(sn).join(); if (G._nsKey === key) return G._nsT; G._nsKey = key; G._nsT = null;
    const GL = { [OBJ.GATE_STAR]: 100, [OBJ.GATE_WATER]: 101, [OBJ.GATE_BASALT]: 102, [OBJ.GATE_SKETCH]: 103 };
    let best = null, bd = 1e9;
    for (let r = 0; r <= 32 && !best; r++) for (let gy = -r; gy <= r; gy++) for (let gx = -r; gx <= r; gx++) { if (Math.max(Math.abs(gx), Math.abs(gy)) !== r) continue; // bis ~1800 Felder: Tore einer anderen Art liegen oft weit weg
      const st = structAt(0, Math.floor(p.x / 56) + gx, Math.floor(p.y / 56) + gy); if (!st || st.type !== 'gate') continue;
      const gb = st.put?.find(q => GL[q[3]]), L = gb && GL[gb[3]]; if (L && sn[L]) continue;
      const c = gb ? [gb[0] + 0.5, gb[1] + 0.5] : [st.x0 + st.w / 2, st.y0 + st.h / 2], d = dist(c[0], c[1], p.x, p.y); if (d < bd) { bd = d; best = { x: c[0], y: c[1], label: st.name || 'Dimensionstor' }; } }
    // Kein Tor zu einer anderen Dimension in Reichweite: dann reicht ein Zeichen (sonst bliebe die Geschichte hier stehen)
    if (!best && Object.keys(sn).length >= 1) { f.nsOne = 1; return (G._nsT = { hint: 'Weit und breit kein Tor zu einer anderen Dimension. Ein Zeichen muss reichen.' }); }
    return (G._nsT = best || { hint: 'Dimensionstore stehen weit draußen, im Basalt, an Stränden, in Bergen und im Mystischen Wald' });
  }
  return null;
}
// Für Tests in der Konsole
export const NS = { puddle, edge, home, strokeLen, buildEdge, placeSign, signScene, go: id => { const i = qIdx(id); if (i >= 0) { G.qi = i; G.qp = 0; } return i; } };
