// Nebenherzen mit Geschichte (17.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 7, Variante A: freiwillig mit Belohnung) für „BlockCraft: A Pocket Adventure“.
// Vor jedem Urherz von Akt II (Blüten, Moor, Sonne, Frost, Gezeiten, Geist) zwei kleine Episoden von je 10–15 Minuten:
//   A – das Dorfherz einer Siedlung nahe am Urherz. Endet mit einem Hinweis fürs Rätsel am Urherz (Reim, Pfahlzeichen, Stundenlied, Kinderspiel,
//       Nebelschlag, Kerzenfolge). Der Hinweis passt immer zum echten Rätsel dieser Welt (aus st.puzzle gelesen). Danach zeigt jemand den Weg zu B.
//   B – ein wilder Herzstein draußen, 42–50 Felder vor dem Urherz. Endet mit einem Hinweis auf den Wächter: Er hat dann ein Viertel weniger Leben.
//   Beide geheilt: Die Gabe des Urherzes wird stärker (Flag gift2:<gabe>, Wirkung in hearts.js).
// Wer nichts davon macht, findet das Urherz trotzdem. Ist das Urherz geheilt, verschwinden Episoden, die noch nicht begonnen haben.
// Aufgaben je Episode als Stufen: hide (versteckte Kinder finden), find (Dinge ansehen), meet (Leute treffen), foes (Gegner besiegen). Dann das Herz heilen.
// Zustand in G.flags.nh[<herz><A|B>]: st (0 unbekannt, 1 Gerücht, 2 läuft, 3 heilbar, 4 geheilt), c (grober Ort), hs (Herzstein), town, si (Stufe), got, sp (Felder), k (besiegt).
// Dazu nhHint/nhSaid/nhWeak je Herz, nhS_<e> (Farbe des Steins für HeartProp). Nur vorhandene Bilder (DECO, NPCLOOK, story_c), nichts Neues.
import { G, UI, gainXp, dirWord } from './game.js';
import { Mob, Npc, NPCLOOK, Bits } from './entities.js';
import { QUESTS } from './story.js';
import { setB, getB, surf, regionLv, structuresNear } from './world.js';
import { DECO } from './data.js';
import { HEARTS } from './hearts.js';
import { sceneOn, SPK, freeBark } from './scene.js';
import { sfx } from './audio.js';
import { dist } from './util.js';
import { spotNear, castOf, runScene, HeartProp } from './prolog.js';
import { mates, cityList } from './akt1.js';
import { A2 } from './akt2.js';

const kid = NPCLOOK.kid;
const spk = (k, n, c, look) => { SPK[k] = { n, c, look: look.slice(0, 2) }; };
spk('nh_hanne', 'Imkerin Hanne', '#e8c04a', NPCLOOK.farmer); spk('nh_mats', 'Mats', '#e0a060', kid); spk('nh_fini', 'Fini', '#f08aa8', kid); spk('nh_pelle', 'Pelle', '#9ad06a', kid);
spk('nh_konrad', 'Schäfer Konrad', '#c9b48a', NPCLOOK.farmer);
spk('nh_gesa', 'Fährfrau Gesa', '#6fb0a0', NPCLOOK.fisher); spk('nh_kaja', 'Kaja', '#b0a8c0', kid);
spk('nh_nura', 'Brunnenhüterin Nura', '#e0b060', NPCLOOK.nomad); spk('nh_kasim', 'Gelehrter Kasim', '#c8a878', NPCLOOK.scholar);
spk('nh_jorek', 'Holzfäller Jorek', '#a07a50', NPCLOOK.hunter); spk('nh_smilla', 'Smilla', '#8ad0ff', kid); spk('nh_ylva', 'Ylva', '#9ad8f0', NPCLOOK.hunter);
spk('nh_ragna', 'Netzflickerin Ragna', '#7aa0c8', NPCLOOK.fisher); spk('nh_hinnerk', 'Der alte Hinnerk', '#8aa8c0', NPCLOOK.fisher); spk('nh_bo', 'Der alte Bo', '#7a98b0', NPCLOOK.fisher);
spk('nh_tjark', 'Der alte Tjark', '#9ab0c8', NPCLOOK.elder); spk('nh_fiete', 'Fiete', '#6ac0e0', kid);
spk('nh_odila', 'Kerzenzieherin Odila', '#d8b0ff', NPCLOOK.priestess); spk('nh_ruprecht', 'Bäcker Ruprecht', '#e8b04a', NPCLOOK.baker); spk('nh_mia', 'Mia', '#f0a0c0', kid);
spk('nh_alwin', 'Großvater Alwin', '#c0b8d0', NPCLOOK.elder); spk('nh_liese', 'Liese', '#d8b0ff', ['story_c', 12]);
SPK.nh_stein = { n: 'Nebenherz', c: '#f3ecdc', look: null };

const F = () => G.flags;
const ALL = ['mira', 'volt', 'fern'];
const GS = ['meadow', 'swamp', 'desert', 'snow', 'beach', 'mystic'];
const SYM = ['◆', '▲', '●', '■', '✦', '✚'];
const NUMW = ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const npc = sid => G.npcs.find(n => n.sid === sid);
const ctr = c => c.wp ? [c.wp[0] + 0.5, c.wp[1] + 0.5] : [c.x0 + c.w / 2, c.y0 + c.h / 2];
const half = a => [a[0] + 0.5, a[1] + 0.5];
const near = (at, r) => !!at && dist(at[0], at[1], G.player.x, G.player.y) < r;
const where = at => dirWord(at[0] - G.player.x, at[1] - G.player.y) + ', ' + Math.round(dist(at[0], at[1], G.player.x, G.player.y)) + ' Felder';
const ST = e => (F().nh ||= {})[e];
const fore = H => [H.hx + 0.5, H.hy + 10.5];
const inParty = id => G.party.some(p => p.id === id);
const chapterOf = g => Math.floor(Math.max(0, A2.ord().indexOf(g)) / 2) + 1;
const lvFor = (g, at) => { const c = chapterOf(g); return Math.min(6 + c * 2, Math.max(3 + c * 2, regionLv(Math.round(at[0]), Math.round(at[1])) + 1)); };

// ------------------------------------------------------------------ Das echte Rätsel am Urherz (für Hinweise, die stimmen)
const PZ = {};
function puzzleOf(g) {
  const H = A2.heart(g); if (!H) return null; const k = G.seed + ':' + H.id; if (PZ[k]) return PZ[k]; // je Welt, sonst bliebe nach „Neues Abenteuer“ der Hinweis der alten Welt
  const st = structuresNear(0, H.hx, H.hy, 1).find(s => s.id === H.id); return st?.puzzle ? (PZ[k] = st.puzzle) : null;
}
const bellOrder = P => P?.kind === 'bells' ? P.order : [1, 3, 0, 2, 1];
const leverWant = P => P?.kind === 'levers' ? P.want : [1, 0, 0, 1];
const sunHour = P => P?.kind === 'sundial' ? P.hour : 12;
const runeOrder = P => P?.kind === 'runes' ? P.order : [2, 0, 4, 1, 3];
const THINGS = ['den Kuckuck', 'das Reh', 'die Lerche', 'den Klee', 'den Mann mit der Trommelhand', 'die Wiese'];
const reim = P => '„' + bellOrder(P).map((b, k) => (k ? NUMW[b] : cap1(NUMW[b])) + ' für ' + THINGS[k]).join(', ') + '.“';
const nums = a => a.map(b => b + 1).join(' – ');
const levers = P => leverWant(P).map(v => v ? 'oben' : 'unten').join(', ');
const glyphs = P => runeOrder(P).map(i => SYM[i]).join('  ');
// Nebelschlag in drei Stücken für die drei Alten
const thirds = a => { const k = Math.ceil(a.length / 3); return [a.slice(0, k), a.slice(k, 2 * k), a.slice(2 * k)]; };

// ------------------------------------------------------------------ Die zwölf Episoden
// Stufen: { kind, n, props, who: [[sid, name, look]], r: [r0, r1], label, take, obj, on: (x, i) => Schritte, end: x => Schritte }
// x (Kontext): { g, e, H, P, late, town, toB (Richtung von A nach B), c }
const EP = {
  // ================================================================ Blütenherz
  meadow: {
    ann: x => ['fern', 'Da vorn liegt ' + x.town + '. Die Blumen dort sind grau an den Rändern. Wie an der Orgel, hat Ansel geschrieben.'],
    hint: P => 'Der Glockenreim der Kinder: ' + reim(P) + ' Die Zahl ist die Glocke vor der Orgel, von links gezählt.',
    atPuzzle: (x, P) => [{ say: 'volt', t: 'Wartet. Die Kinder in ' + (ST(x.g + 'A')?.town || 'dem Dorf') + ' haben es doch gesungen.| ' + reim(P) },
      { say: 'volt', t: 'Die Zahl ist die Glocke, von links. Mein Vater hat Reime gemacht, damit man sich Glocken merkt. Sich selbst hat er nie was gemerkt. Nicht mal, wo sein Hut ist.' }],
    weak: ['volt', 'Zweimal schreien, dann zur Seite! Konrad hatte recht!'],
    A: { title: 'Die Kinder im Heu', sid: 'nh_hanne', look: NPCLOOK.farmer,
      intro: x => [
        { say: 'brix', t: '(Ein Dorf voller Bienenstöcke. Die Bienen fliegen nicht. Sie krabbeln über die Bretter, als hätten sie vergessen, wozu Flügel gut sind.)' },
        ...(x.late ? [{ say: 'brix', t: '(Am Brunnen hängt ein graues Band. Hier war der Kult schon länger als einen Tag.)' }] : []),
        { walk: 'nh_hanne', to: 'brix', near: 1.6 },
        { say: 'nh_hanne', t: 'Ihr seid nicht von hier. Gut. Dann habt ihr keine Angst vor mir.' },
        { say: 'nh_hanne', t: 'Vor drei Tagen kamen Kutten. Mit einem Schlauch. Sie haben ihn an unseren Herzstein gehalten, und dann war er grau. Und dann die Blumen. Und dann die Bienen.' },
        { say: 'nh_hanne', t: 'Und die Kinder haben sich versteckt. Seitdem spielen sie Verstecken und kommen nicht raus. Sie sagen: Wer gefunden wird, wird grau.' },
        { say: 'mira', t: 'Dann finden wir sie. Ganz laut. Damit sie hören, dass wir nicht grau sind.' },
        { say: 'volt', t: 'Verstecken ist mein Fach. Ich versteck mich seit Jahren vor allem Möglichen. Vor Rechnungen. Vor Gefühlen. Vor Ziegen.' },
        { say: 'nh_hanne', t: 'Drei sind es. Mats, Fini und Pelle. Irgendwo im Dorf. Ich hab sie nur nachts gehört, wie sie sich Reime zuflüstern.' },
      ],
      stages: [{ kind: 'hide', n: 3, props: ['hay', 'cart', 'beehive'], r: [7, 12], obj: 'Findet die drei versteckten Kinder',
        who: [['nh_mats', 'Mats', kid], ['nh_fini', 'Fini', kid], ['nh_pelle', 'Pelle', kid]],
        on: (x, i) => [
          [{ say: 'nh_mats', t: 'Nicht! Ich bin nicht da! …Bist du grau?| Du bist ja gar nicht grau. Du hast Farbe an der Backe.' },
            { say: 'brix', t: '(Mats krabbelt aus dem Heu. Heu in den Haaren, ein zerknicktes Gänseblümchen in der Faust.)' },
            { say: 'nh_mats', t: 'Das ist für Oma Hanne. Das letzte gelbe. Ich hab’s gerettet.' }],
          [{ say: 'nh_fini', t: 'Psst. Unterm Karren hört man die Bienen. Die brummen nicht mehr. Die weinen.' },
            { say: 'fern', t: 'Bienen weinen nicht.' }, { say: 'nh_fini', t: 'Doch. Leise. Man muss nur liegen bleiben und zuhören.' },
            { say: 'fern', t: '…' }, { say: 'brix', t: '(Fern legt sich kurz neben sie unter den Karren. Dann steht sie auf und sagt nichts mehr dazu.)' }],
          [{ say: 'nh_pelle', t: 'Ich hab den Reim vergessen. Den Glockenreim. Wenn man den vergisst, wird man grau, sagt Mats.' },
            { say: 'volt', t: 'Welcher Glockenreim?' },
            { say: 'nh_pelle', t: 'Den vom Orgelmann. Der mit den Fingern, die immer trommeln. Auf jedem Tisch. Oma Hanne hat geschimpft.' },
            { emote: 'volt', e: '…' }],
        ][i],
        end: x => [
          { say: 'nh_fini', t: 'Wir wissen den Reim nur noch halb. Jeder ein Stück. Und die Stücke passen nicht mehr zusammen.' },
          { say: 'nh_hanne', t: 'Der Herzstein weiß ihn. Der hat jeden Herbst mitgehört, wenn sie gesungen haben. Aber der Stein ist grau.' },
          { say: 'mira', t: 'Dann machen wir ihn wieder bunt. Brix, du bist dran. Du mit den Farbfingern.' },
        ] }],
      heal: x => [
        { say: 'nh_pelle', t: 'Ich weiß ihn wieder! Ich weiß ihn wieder! Hört zu!' },
        { bark: 'nh_mats', t: '♪' }, { wait: 0.6 },
        { say: 'nh_pelle', t: reim(x.P) },
        { emote: 'volt', e: '!' },
        { say: 'volt', t: 'Den hat mein Vater geschrieben. Für die Glocken vor der Orgel. Damit die Kinder sie stimmen können, wenn er mal nicht…' },
        { say: 'volt', t: 'Er hat immer an alles gedacht. Außer an sich.| …Merkt euch die Zahlen. Ich merk mir nur die Melodie, die Zahlen sind mir zu traurig.' },
        { say: 'nh_hanne', t: 'Bertolt. Natürlich. Er hat hier jeden Herbst Honig gekauft und mit den Kindern gesungen, bis sie heiser waren. Er hat nie bezahlt. Er hat gesungen.' },
        { say: 'nh_hanne', t: 'Draußen auf der Wiese, im ' + x.toB + ', steht noch ein Herzstein. Ein wilder. Schäfer Konrad hütet dort. Seit gestern brennt da nachts ein graues Licht.' },
      ],
      idle: ['Die Bienen fliegen wieder. Zuerst haben sie sich verflogen. Jetzt fliegen sie nur noch Umwege, aus Freude.', 'Honig? Nimm. Bertolts Junge bezahlt nicht. Bertolts Junge singt. Wenn er sich traut.'] },
    B: { title: 'Der Schäfer und die Pumpe', sid: 'nh_konrad', look: NPCLOOK.farmer,
      intro: x => [
        { say: 'brix', t: '(Eine Wiese, auf der die Schafe still stehen. Sie fressen nicht. In der Mitte ein Herzstein, und daran eine Maschine aus Rohren, die zischt und saugt.)' },
        { walk: 'nh_konrad', to: 'brix', near: 1.6 },
        { say: 'nh_konrad', t: 'Duckt euch. Die Grauen da hinten sind seit gestern Nacht hier. Mit dem Ding. Es saugt am Stein.' },
        { say: 'nh_konrad', t: 'Meine Schafe stehen nur noch rum. Ein Schaf, das nicht frisst, ist kein Schaf. Das ist ein Kissen mit Beinen.' },
        { say: 'volt', t: 'Ich hätte gern ein Kissen mit Beinen. Das kommt zu einem, wenn man müde ist.' },
        { say: 'fern', t: 'Drei Kutten. Erst die, dann das Ding.' },
      ],
      stages: [{ kind: 'foes', n: 3, mob: 'cultist', obj: 'Vertreibt die Kutten am Herzstein' },
        { kind: 'find', n: 1, props: ['a3Siphon'], r: [2, 3], label: 'Pumpe zerschlagen', take: 1, obj: 'Zerschlagt die Farbpumpe',
          on: () => [{ do: () => sfx('break') }, { shake: 0.4 },
            { say: 'brix', t: '(Brix schlägt das Ventil ab. Graue Farbe läuft ins Gras und versickert, ohne Fleck. Dann tropft noch etwas nach: Gelb. Ein einziger gelber Tropfen.)' },
            { say: 'mira', t: 'Das war die Wiese. In dem Ding war die Wiese drin.' }] }],
      heal: x => [
        { say: 'brix', t: '(Ein Schaf blökt. Dann noch eins. Dann reißen alle gleichzeitig das Gras aus, als hätten sie drei Tage gefastet. Haben sie ja.)' },
        { say: 'nh_konrad', t: 'Ihr wollt zur Orgel? Dann hört zu. Über der Orgel kreist ein Riesenvogel. Ich hüte hier seit vierzig Jahren, ich kenn ihn.' },
        { say: 'nh_konrad', t: 'Er kreist immer links herum. Und bevor er stößt, schreit er zweimal. Beim zweiten Schrei: zur Seite. Dann ist er unten. Und unten ist er nur noch ein Haufen Federn mit Meinung.' },
        { say: 'volt', t: 'Zweimal schreien und dann zuschlagen. Kenn ich. So hat mein Vater mich geweckt.' },
      ],
      idle: ['Vierzig Jahre Schafe. Die Schafe wissen mehr als ich. Sie sagen es nur nicht.', 'Links herum, zweimal schreien. Vergesst das nicht. Der Vogel vergisst es auch nicht.'] },
  },
  // ================================================================ Moorherz
  swamp: {
    ann: x => ['mira', 'In ' + x.town + ' stehen Pfähle im Wasser, mit Zeichen dran. Fischerzeichen. Und das Dorfherz dort ist grau, sagt man.'],
    hint: P => 'Gesas Pfahlzeichen für die Hebel im Tempel, von links: ' + levers(P) + '.',
    atPuzzle: (x, P) => [{ say: 'mira', t: 'Gesas Pfähle. Hebel für Hebel, von links: ' + levers(P) + '. Fische lügen nicht. Lichter schon.' }],
    weak: ['mira', 'Nah bei den Lichtern bleiben! Dann weiß sie nicht, wohin!'],
    A: { title: 'Die Pfahlzeichen', sid: 'nh_gesa', look: NPCLOOK.fisher,
      intro: x => [
        { say: 'brix', t: '(Hütten auf Pfählen, Stege über schwarzem Wasser. Zwischen den Hütten steht ein Herzstein auf einem Floß. Er ist grau.)' },
        ...(x.late ? [{ say: 'brix', t: '(Auf einem Steg sitzt ein Mann und sieht ins Wasser. Er blinzelt nicht. Er ist grau wie der Stein.)' }] : []),
        { walk: 'nh_gesa', to: 'brix', near: 1.6 },
        { say: 'nh_gesa', t: 'Übersetzen? Heute nicht. Ich seh die Pfähle nicht mehr. Die Zeichen sind grau geworden, seit das Herz grau ist. Wie alles.' },
        { say: 'mira', t: 'Fischerzeichen? Zeig her. Bei uns am See schnitzt man die auch.' },
        { say: 'nh_gesa', t: 'Vier Pfähle, vom Steg aus gezählt. Meine Mutter hat sie geschnitzt. Sie zeigen den Weg zum alten Tempel. Das Wasser dort hebt und senkt sich mit Hebeln, und die Zeichen sagen, wie.' },
        { say: 'volt', t: 'Und warum gehen wir nicht einfach den Lichtern nach? Die leuchten so nett.' },
        { say: 'nh_gesa', t: 'Genau darum nicht.' }, { say: 'fern', t: 'Genau darum nicht.' },
      ],
      stages: [{ kind: 'find', n: 4, props: ['postLantern'], r: [6, 11], label: 'Zeichen lesen', obj: 'Lest die vier Pfahlzeichen', num: 1,
        on: (x, i) => { const up = leverWant(x.P)[i] ?? 1;
          return [{ say: 'brix', t: '(Mira kratzt mit dem Daumennagel den grauen Belag vom ' + ['ersten', 'zweiten', 'dritten', 'vierten'][i] + ' Pfahl. Darunter: ein Fisch, ' + (up ? 'der nach oben schwimmt' : 'der nach unten taucht') + '.)' },
            { say: 'mira', t: up ? 'Fisch nach oben. Heißt: Das Wasser soll steigen. Der ' + (i + 1) + '. Hebel nach oben.' : 'Fisch nach unten. Wasser runter. Der ' + (i + 1) + '. Hebel nach unten.' },
            ...(i === 0 ? [{ say: 'volt', t: 'Woher weißt du, dass der Fisch nicht einfach nur schwimmt? Fische schwimmen halt.' }, { say: 'mira', t: 'Weil er Augen hat. Fische ohne Augen sind Deko. Fische mit Augen sind Nachrichten.' }] : [])]; } }],
      heal: x => [
        { say: 'brix', t: '(Auf den Pfählen leuchten die Fische auf, einer nach dem anderen, wie Laternen, die jemand vom Steg aus anzündet.)' },
        { say: 'nh_gesa', t: 'Jetzt seh ich sie wieder. Alle vier. Meine Mutter hat sie mit dem Fischmesser geschnitzt. Und mir die Finger dabei abgeklopft, wenn ich zu nah kam.' },
        { say: 'mira', t: 'Von links: ' + levers(x.P) + '. Hab ich mir gemerkt. Ich merk mir alles mit Fischen.' },
        { say: 'nh_gesa', t: 'Hinter dem Schilf, im ' + x.toB + ', liegt ein zweiter Stein. Ein wilder. Da hab ich gestern Gläser klirren hören.| Gläser. Im Moor. Wer bringt Gläser ins Moor?' },
      ],
      idle: ['Die Lichter? Ich seh nicht hin. Hab ich nie. Deshalb bin ich alt geworden.', 'Wenn du übersetzen willst: eine Münze. Wenn du redest: zwei.'] },
    B: { title: 'Die Gläser im Schilf', sid: 'nh_kaja', look: kid,
      intro: x => [
        { say: 'brix', t: '(Schilf, so hoch wie ein Haus. Mittendrin ein grauer Herzstein, und davor sitzt ein Mädchen und sieht in ein leeres Glas.)' },
        { say: 'nh_kaja', t: 'Die Männer fangen die Lichter. In Gläser. Eins war meins.' },
        { say: 'mira', t: 'Deins?' },
        { say: 'nh_kaja', t: 'Mein Lachen. Ich hab gesehen, wie es rausgeflogen ist. Als der nette Mann mit mir Tee getrunken hat, weil Papa nicht mehr da ist.| Es war gelb. Ich wusste nicht, dass es gelb ist.' },
        { say: 'brix', t: '(Mira sagt nichts. Mira sagt sonst immer etwas.)' },
        { say: 'fern', t: 'Wie viele Männer?' },
        { say: 'nh_kaja', t: 'Drei. Sie singen beim Fangen. Falsch.' },
        { say: 'volt', t: 'Falsch singen ist schlimm. Leute ausrauben ist schlimmer. Beides auf einmal geht gar nicht.' },
      ],
      stages: [{ kind: 'foes', n: 3, mob: 'cultist', obj: 'Vertreibt die Lichtfänger' },
        { kind: 'find', n: 1, props: ['a3Jars'], r: [2, 3], label: 'Gläser öffnen', take: 1, obj: 'Öffnet die Gläser',
          on: () => [{ do: () => { const S = ST('swampB'); if (S?.hs) G.fx.push(new Bits(S.hs[0] + 0.5, S.hs[1] - 0.5, ['#ffd94a', '#7ae0ff', '#ff8ad8', '#9aff8a', '#ffffff'], 40, { v: 1.6, up: 2.2, dur: 1.6 })); sfx('magic'); } },
            { say: 'brix', t: '(Brix dreht die Deckel ab. Lichter steigen auf, gelb, blau, rosa, grün. Sie schwirren durcheinander wie Glühwürmchen, die ihren Weg vergessen haben.)' },
            { say: 'brix', t: '(Eins, ein kleines gelbes, kreist dreimal um Kaja. Dann ist es weg.)' },
            { say: 'nh_kaja', t: '…Ha.| Ha! Das… war meins. Glaub ich.' },
            { say: 'mira', t: 'Das war deins. Ganz sicher. So lacht nur jemand, der’s lange nicht gemacht hat.' }] }],
      heal: x => [
        { say: 'nh_kaja', t: 'Die Schlange im Tempel frisst die Lichter. Aber nur die, die allein fliegen. Das hat Papa gesagt, bevor… egal.' },
        { say: 'nh_kaja', t: 'Wenn ihr nah bei den Lichtern bleibt, weiß sie nicht, wohin sie beißen soll. Dann beißt sie daneben. Und dann ist sie müde.' },
        { say: 'nh_kaja', t: 'Und grüßt den Mann mit dem Bart am Tempel. Der kocht jeden Tag Rüben. Die riecht man bis hier.' },
        { say: 'mira', t: 'Komm mal an den Uferweiler, wenn das hier vorbei ist. Da lacht man laut. Ich bring’s dir bei. Ich bin die Beste.' },
      ],
      idle: ['Ich lach nur einmal am Tag. Ich spar es. Falls wieder wer kommt mit Gläsern.', 'Die Lichter sind weg. Die meisten. Ein paar sind dageblieben. Die haben vielleicht keinen mehr, zu dem sie können.'] },
  },
  // ================================================================ Sonnenherz
  desert: {
    ann: x => ['volt', 'Eine Oase. ' + x.town + '. Wasser! Ich hoffe, das Wasser dort schmeckt nach Wasser. Man hört ja Sachen.'],
    hint: P => 'Nuras Stundenlied: „Wenn der Schatten auf ' + sunHour(P) + ' fällt, macht die Warte ihr Auge auf.“ Die Sonnenuhr vor der Warte will ' + sunHour(P) + ' Uhr.',
    atPuzzle: (x, P) => [{ say: 'fern', t: 'Nuras Lied. „Wenn der Schatten auf ' + sunHour(P) + ' fällt.“ Wir warten auf ' + sunHour(P) + ' Uhr.' },
      { say: 'volt', t: 'Warten. In der Wüste. In der Sonne. Ich warte im Schatten. Irgendwer muss den Schatten ja bewachen.' }],
    weak: ['fern', 'Ins Auge sehen. Nicht wegsehen, Brix.'],
    A: { title: 'Die stillen Rohre', sid: 'nh_nura', look: NPCLOOK.nomad,
      intro: x => [
        { say: 'brix', t: '(Palmen, Lehmhäuser, ein Teich in der Mitte. Das Wasser ist klar. Zu klar. Daneben ein Herzstein, grau wie Asche.)' },
        ...(x.late ? [{ say: 'brix', t: '(Am Teich stehen leere Fässer. Viele. Mit einem grauen Rad darauf gemalt.)' }] : []),
        { walk: 'nh_nura', to: 'brix', near: 1.6 },
        { say: 'nh_nura', t: 'Trinkt. Na los. Und dann sagt mir, wonach es schmeckt.' },
        { say: 'volt', t: 'Nach… nichts? Nach gar nichts. Nicht mal nach nass.' },
        { say: 'nh_nura', t: 'Seit Herrn Cydans Leute da waren. „Für Proben“, haben sie gesagt, und Rohre in die Oase gesteckt. Drei Rohre für eine Probe. Seitdem wird es weniger. Und der Stein ist grau.' },
        { say: 'fern', t: 'Wo sind die Rohre?' },
        { say: 'nh_nura', t: 'Rund um den Teich, im Sand vergraben. Man sieht nur die Kappen. Zieht sie raus. Ich hätte es selbst gemacht, aber man sagt hier nicht Nein zu Herrn Cydan.| Man sagt es nur leise, wenn er weg ist.' },
      ],
      stages: [{ kind: 'find', n: 3, props: ['fsPipe'], r: [6, 10], label: 'Rohr herausziehen', take: 1, obj: 'Zieht die drei Rohre aus der Oase',
        on: (x, i) => [
          [{ say: 'brix', t: '(Brix zieht. Das Rohr kommt mit einem Schmatzen aus dem Sand. Am Ende klebt grauer Schleim, der nach nichts riecht.)' }, { say: 'fern', t: 'Dasselbe wie am Stein.' }],
          [{ say: 'brix', t: '(Auf dem zweiten Rohr ist ein Stempel eingeschlagen: ein Wagenrad. Grau ausgemalt.)' }, { say: 'mira', t: 'Ein graues Rad. Irgendwo hab ich so eins schon gesehen.| Oder geträumt. Bei dem Mann weiß man nie, ob man was gesehen oder geträumt hat.' }],
          [{ say: 'brix', t: '(Das dritte Rohr ist noch warm. Hier war heute jemand.)' }, { say: 'volt', t: 'Sie kommen also wieder. Schön. Ich mag Leute, mit denen man rechnen kann.| Das war gelogen.' }],
        ][i] }],
      heal: x => [
        { say: 'brix', t: '(Ein Glucksen im Teich. Dann noch eins. Das Wasser steigt, langsam, und es riecht plötzlich nach Wasser, nach Lehm und nach Grün.)' },
        { say: 'nh_nura', t: 'Meine Großmutter hat ein Lied gesungen, wenn sie Wasser zur Sonnenwarte trug. Ich hab es vergessen, seit der Stein grau ist. Jetzt…' },
        { say: 'nh_nura', t: '„Wenn der Schatten auf ' + sunHour(x.P) + ' fällt, macht die Warte ihr Auge auf.“| So ging das. Und dann kam eine Strophe über Kamele, die erspare ich euch.' },
        { say: 'volt', t: 'Bitte nicht. Ich will die Kamelstrophe.' },
        { say: 'nh_nura', t: 'Im ' + x.toB + ', unter dem großen Sandsteinbogen, sitzt seit Wochen ein Gelehrter. Bei einem wilden Herzstein. Er redet mit Steinen. Bringt ihm Wasser. Jetzt, wo es wieder nach Wasser schmeckt.' },
      ],
      idle: ['Trinkt! Es schmeckt! Ich trink seit heute Morgen nur noch. Ich muss dauernd. Es ist herrlich.', 'Das graue Rad. Wenn der Wagen wiederkommt, schick ich die Kamele raus. Die spucken.'] },
    B: { title: 'Die Tafel unter dem Bogen', sid: 'nh_kasim', look: NPCLOOK.scholar,
      intro: x => [
        { say: 'brix', t: '(Ein Bogen aus rotem Sandstein, vom Wind ausgehöhlt. Darunter ein grauer Herzstein, und davor ein Mann mit Tinte an allen zehn Fingern.)' },
        { walk: 'nh_kasim', to: 'brix', near: 1.6 },
        { say: 'nh_kasim', t: 'Ah! Lebende! Setzt euch, aber nicht auf die Scherben. Kasim. Gelehrter. Ehemals mit Bibliothek, jetzt mit Bogen.' },
        { say: 'nh_kasim', t: 'Hier stand eine Tafel. Sie erzählt vom Wächter der Warte. Der Kult hat sie zerschlagen und die Stücke verstreut. Weil… ach. Weil Kult.' },
        { say: 'nh_kasim', t: 'Und seit der Stein grau ist, hört er mir nicht mehr zu. Steine hören zu, wisst ihr. Man muss nur langsam reden.' },
        { say: 'volt', t: 'Ich red nie langsam. Vielleicht hört mir deshalb nie ein Stein zu.' },
        { say: 'nh_kasim', t: 'Drei Stücke fehlen. Eins unter dem Findling, eins im alten Steinkopf, eins bei den Knochen. Ich hab es nicht geschafft. Ich hab zu viel Angst vor Skorpionen. Und vor Knochen. Und vor Köpfen.' },
      ],
      stages: [{ kind: 'find', n: 3, props: ['boulder', 'stoneHead', 'bones'], r: [7, 11], label: ['Unter dem Findling suchen', 'Im Steinkopf suchen', 'Zwischen den Knochen suchen'], obj: 'Findet die drei Stücke der Tafel',
        on: (x, i) => [
          [{ say: 'brix', t: '(Unter dem Findling ein Stück Tafel. Ein Riese aus warmem Sand ist darauf geritzt. Er hat noch kein Gesicht.)' }],
          [{ say: 'brix', t: '(Im hohlen Steinkopf liegt das zweite Stück. Eine Hand, die dem Riesen ein Auge gibt. Rund wie die Sonne.)' }, { say: 'fern', t: 'Eine Hand mit einem Pinsel.' }],
          [{ say: 'brix', t: '(Zwischen den Knochen das letzte Stück. Darauf eine Schrift, die aussieht wie Pinselstriche, die es eilig hatten.)' },
            { say: 'brix', t: '(Brix kann sie lesen. Er weiß nicht, warum. Da steht: [g]Warte[/g].)' }],
        ][i],
        end: () => [{ say: 'nh_kasim', t: 'Alle drei! Legt sie an den Stein. Vielleicht hört er dann wieder zu. Geschichten hören Steine am liebsten.' }] }],
      heal: x => [
        { say: 'nh_kasim', t: 'Und hier, am Rand, in der alten Schrift. Die kann keiner lesen. Ich auch nicht.' },
        { say: 'brix', t: '(Brix liest es vor, ohne nachzudenken.)' },
        { say: 'brix', t: '(„Sein Auge ist warm. Dort ist er weich. Wer ihm ins Auge sieht, ohne wegzusehen, den schlägt er langsamer.“)' },
        { say: 'nh_kasim', t: 'Du… kannst das lesen?' },
        { ch: ['Geraten.', '(schweigen)'], key: 'nh_kasim' },
        { if: ['nh_kasim', 0], say: 'nh_kasim', t: 'Geraten. Ja. Ich rate seit dreißig Jahren und habe noch nie so gut geraten.' },
        { if: ['nh_kasim', 1], say: 'nh_kasim', t: 'Ah. Ein Schweiger. Die wissen meistens mehr als die Redner.' },
        { say: 'brix', t: '(Fern sieht Brix an. Sie fragt nichts. Sie merkt es sich.)' },
        { say: 'volt', t: 'Ins Auge sehen. Ich seh doch keinem Riesen ins Auge. Ich seh nicht mal meinem Spiegel ins Auge.' },
      ],
      idle: ['Steine hören zu. Sandsteine besonders. Die sind so weich, die nehmen alles auf.', 'Die alte Schrift. Ich schreib sie ab, Strich für Strich. Es sieht aus wie jemand, der beim Malen geweint hat.'] },
  },
  // ================================================================ Frostherz
  snow: {
    ann: x => ['mira', 'Im Dorf da unten, ' + x.town + ', stehen ganz viele Schneemänner. Und keiner draußen, der sie baut. Komisch, oder?'],
    hint: () => 'Joreks Kinderspiel „Glockenschieben“: Jeder Block vor der Glocke einen Schritt nach außen, dann zwei Schritte zur Glocke hin. Zweimal auf eine Platte tippen setzt die Blöcke zurück.',
    atPuzzle: () => [{ say: 'mira', t: 'Joreks Kinderspiel! Jeder Block einen Schritt nach außen, dann zwei zur Glocke hin. Und wenn’s schiefgeht, zweimal auf die Platte tippen.' },
      { say: 'volt', t: 'Ein Kinderspiel. Wir lösen ein uraltes Rätsel mit einem Kinderspiel. Ich liebe diese Welt. Manchmal.' }],
    weak: ['fern', '„Ilse.“ Ruf ihren Namen, Brix. Nicht „Königin“.'],
    A: { title: 'Die Schneemänner', sid: 'nh_jorek', look: NPCLOOK.hunter,
      intro: x => [
        { say: 'brix', t: '(Ein Bergdorf, tief verschneit. Überall Schneemänner, an jeder Ecke einer. Auf dem Platz ein grauer Herzstein mit Kratzspuren, als hätte jemand mit Löffeln daran geschabt.)' },
        { walk: 'nh_jorek', to: 'brix', near: 1.6 },
        { say: 'nh_jorek', t: 'Wenn ihr wegen der Schneemänner kommt: Ich war’s nicht. Meine Tochter. Und ihre Bande. Mit MEINEN Löffeln.' },
        { spawn: 'nh_smilla', look: [...kid], at: [G.player.x + 2, G.player.y + 1], name: 'Smilla' },
        { say: 'nh_smilla', t: 'Wir haben die Farbe gerettet! Bevor die Grauen sie kriegen! Wir haben sie abgekratzt. Mit Löffeln.' },
        { say: 'nh_jorek', t: 'Mit meinen Löffeln.' },
        { say: 'nh_smilla', t: 'Und dann in die Schneemänner. Da sucht keiner. Weil es so viele sind.| Nur… wir wissen nicht mehr, in welchen.' },
        { say: 'fern', t: 'Clever. Und dumm. Beides gleichzeitig. Das mag ich.' },
        { remove: 'nh_smilla' },
      ],
      stages: [{ kind: 'find', n: 3, props: ['snowman'], r: [7, 12], label: 'Schneemann untersuchen', obj: 'Findet die Farbe in den Schneemännern',
        on: (x, i) => [
          [{ say: 'brix', t: '(Im Bauch des ersten Schneemanns: ein Marmeladenglas voller Blau. Es leuchtet ein bisschen, wie Wasser in der Sonne.)' }, { say: 'mira', t: 'Blau! Ha! Seeblau. Das kenn ich.' }],
          [{ say: 'brix', t: '(Der zweite Schneemann hat eine Möhre als Nase und einen Topf voller Gold im Kopf.)' }, { say: 'fern', t: 'Das Gold ist warm. Fühl mal.' }, { say: 'volt', t: 'Ein Schneemann mit warmem Kopf. Das ist der Erste mit Gefühlen.' }],
          [{ say: 'brix', t: '(Der dritte Schneemann trägt eine Männermütze. In seinem Kopf: ein Klecks Rot. Und drei Löffel.)' }, { say: 'nh_jorek', t: '(von weitem) MEINE LÖFFEL!' }],
        ][i],
        end: () => [{ say: 'nh_jorek', t: 'Dann rein damit. In den Stein. Wenn das klappt, kriegt die Bande ihre Löffel zurück. Und ich auch.' }] }],
      heal: x => [
        { say: 'brix', t: '(Brix streicht Blau, Gold und Rot zurück in den Stein. Sie mischen sich nicht. Sie finden ihren alten Platz, wie Kinder, die nach Hause laufen.)' },
        { say: 'nh_jorek', t: 'Na also. Wisst ihr, wo ihr hinwollt? Die Gipfelglocke. Ilses Glocke. Vor der Glocke stehen Blöcke auf Eis. Die Kinder hier spielen das nach, seit es die Glocke gibt.' },
        { say: 'nh_jorek', t: '„Glockenschieben“. Jeder Block: einen Schritt nach außen, dann zwei zur Glocke hin. Wer es falsch macht, muss Schnee essen.' },
        { say: 'volt', t: 'Was passiert an der echten Glocke, wenn man es falsch macht?' },
        { say: 'nh_jorek', t: 'Dann muss man auch Schnee essen. Viel mehr Schnee.| Ilses Schwester wohnt oben am Gletscher, im ' + x.toB + '. Ylva. Bei einem wilden Stein. Die Wölfe dort sind seit Tagen grau. Wenn ihr zu Ilse wollt, redet vorher mit der.' },
      ],
      idle: ['Die Löffel sind wieder da. Die Bande auch. Ich weiß nicht, was mir mehr gefehlt hat.', 'Glockenschieben. Ich hab als Kind immer verloren. Ich hab viel Schnee gegessen.'] },
    B: { title: 'Ylva am Gletscher', sid: 'nh_ylva', look: NPCLOOK.hunter,
      intro: x => [
        { say: 'brix', t: '(Ein Gletscher, blau und still. Ein grauer Herzstein im Eis. Davor eine Frau mit Speer, und um sie herum: Wölfe, grau wie Asche, die knurren, ohne sich zu bewegen.)' },
        { say: 'nh_ylva', t: 'Bleibt hinter mir. Die Wölfe sind nicht böse. Sie sind grau. Das ist schlimmer.' },
        { say: 'nh_ylva', t: 'Ylva. Ihr kommt von Jorek, oder? Der schickt alle zu mir, die zu Ilse wollen. Als könnte ich was ändern.' },
        { say: 'nh_ylva', t: 'Meine kleine Schwester hat das Tal eingefroren. Ich weiß. Ich hab es von hier oben gesehen. Ein ganzes Fest, auf einmal still.| Ich bin nicht runtergegangen.' },
        { say: 'fern', t: 'Warum nicht?' },
        { say: 'nh_ylva', t: 'Wir reden seit zwanzig Jahren nicht. Ich hab gesagt, sie hält zu viel fest. Sie hat gesagt, ich lass zu leicht los.| Wir hatten beide recht. Das ist das Schlimmste an Streit.' },
        { say: 'nh_ylva', t: 'Erst die Wölfe. Tut ihnen nicht zu weh. Sie wissen nicht, was sie tun.' },
      ],
      stages: [{ kind: 'foes', n: 3, mob: 'frostwolf', obj: 'Wehrt die grauen Eiswölfe ab',
        end: () => [{ say: 'brix', t: '(Der letzte Wolf läuft winselnd davon. Im Schnee bleiben graue Spuren zurück.)' }, { say: 'nh_ylva', t: 'Sie kommen wieder, wenn der Stein heil ist. Dann mit Farbe. Heil ihn.' }] }],
      heal: x => [
        { say: 'brix', t: '(Weit unten heult ein Wolf. Diesmal klingt es nach Wolf.)' },
        { say: 'nh_ylva', t: 'Wenn ihr gegen Ilse kämpft: Wenn sie die Zeit anhält, hält sie auch den Atem an. Ruft ihren Namen. Nicht „Königin“. [g]Ilse[/g].' },
        { say: 'nh_ylva', t: 'Dann zögert sie. Das hat sie schon als Kind gemacht, wenn Mutter sie gerufen hat. Ein Herzschlag lang. Der reicht.' },
        { say: 'mira', t: 'Und sollen wir ihr was von dir ausrichten?' },
        { say: 'nh_ylva', t: '…Nein.| Sagt ihr, die Wölfe haben wieder Farbe. Sie wird wissen, von wem das kommt.' },
      ],
      idle: ['Zwanzig Jahre. Man denkt, man hat Zeit. Man hat immer weniger, als man denkt.', 'Die Wölfe sind wieder grau-weiß. Das ist die richtige Sorte Grau.'] },
  },
  // ================================================================ Gezeitenherz
  beach: {
    ann: x => ['mira', x.town + '. Ein Fischerdorf. Riechst du das? Nein? Eben. Ein Fischerdorf, das nicht nach Fisch riecht. Da stimmt was nicht.'],
    hint: P => 'Der Nebelschlag des Leuchtturms, wie ihn die drei Alten noch wissen: ' + nums(bellOrder(P)) + '. Die Glocken im Vorhof von links gezählt.',
    atPuzzle: (x, P) => [{ say: 'mira', t: 'Der Nebelschlag. Die drei Alten haben ihn uns geschenkt: ' + nums(bellOrder(P)) + '. Von links, so wie man vom Meer aus auf den Turm sieht.' }],
    weak: ['mira', 'Wenn das Meer Luft holt: an Land! Fietes Papa hatte recht!'],
    A: { title: 'Die drei Alten am Steg', sid: 'nh_ragna', look: NPCLOOK.fisher,
      intro: x => [
        { say: 'brix', t: '(Netze hängen zum Trocknen. Sie sind trocken. Seit Tagen schon. Am Steg ein grauer Herzstein, und daneben eine Frau, die ein Netz flickt, das nicht kaputt ist.)' },
        ...(x.late ? [{ say: 'brix', t: '(Ein Boot liegt kieloben im Sand. Drauf hat jemand mit grauer Farbe geschrieben: DANKE, HERR CYDAN.)' }] : []),
        { walk: 'nh_ragna', to: 'brix', near: 1.6 },
        { say: 'nh_ragna', t: 'Netze flicken, für Fische, die nicht kommen. Ich mach’s trotzdem. Hände brauchen was.' },
        { say: 'mira', t: 'Ich bin Fischerin. Vom Uferweiler.' },
        { say: 'nh_ragna', t: 'Dann weißt du, wie still es ist, wenn das Meer still ist.' },
        { say: 'nh_ragna', t: 'Die drei Alten am Ufer wissen noch, wie der Leuchtturm geläutet hat. Bei Nebel. Bevor das Licht ausging, damals in der Sturmnacht.' },
        { emote: 'mira', e: '!' },
        { say: 'nh_ragna', t: 'Fragt sie. Wenn sie euch antworten. Seit der Stein grau ist, reden sie nur noch übers Wetter.' },
      ],
      stages: [{ kind: 'meet', n: 3, r: [6, 11], obj: 'Redet mit den drei Alten am Ufer',
        who: [['nh_hinnerk', 'Der alte Hinnerk', NPCLOOK.fisher], ['nh_bo', 'Der alte Bo', NPCLOOK.fisher], ['nh_tjark', 'Der alte Tjark', NPCLOOK.elder]],
        on: (x, i) => { const T = thirds(bellOrder(x.P)).map(a => nums(a));
          return [
            [{ say: 'nh_hinnerk', t: 'Wetter? Grau. Wie gestern. Wie morgen.' }, { say: 'mira', t: 'Der Leuchtturm. Bei Nebel. Wie hat er geläutet?' },
              { say: 'nh_hinnerk', t: '…Der Turm. Ja. Der hat geläutet. ' + T[0] + '. So fing es an. Dann weiß ich’s nicht mehr. Wetter ist einfacher.' }],
            [{ say: 'nh_bo', t: 'Die Sturmnacht? Ich war draußen. Das Licht ging aus, und dann…' }, { say: 'brix', t: '(Mira hält den Atem an.)' },
              { say: 'nh_bo', t: '…und dann hörten wir die Glocken nicht mehr. Davor: ' + (T[1] || T[0]) + '. Dann nichts. Dann Felsen.' },
              { say: 'mira', t: 'Danke, Bo.| Danke.' }],
            [{ say: 'nh_tjark', t: 'Den letzten Schlag? Den kenn ich. Den hat die Wärterin immer zu fest gehauen. ' + (T[2] || T[1] || T[0]) + '. Henne heißt sie.' },
              { say: 'nh_tjark', t: 'Sie trinkt jetzt. Seit damals. Ich hab nie gefragt, warum. Man fragt hier nicht. Man fischt.' }],
          ][i]; },
        end: x => [{ say: 'mira', t: 'Drei Alte, drei Stücke. Zusammen ist es ein Ganzes. Wie bei uns am See: Jeder weiß ein bisschen, keiner alles.' }] }],
      heal: x => [
        { say: 'brix', t: '(Eine Welle schlägt an den Steg. Eine kleine, freche. Dann noch eine. Die drei Alten sehen auf, alle gleichzeitig.)' },
        { say: 'nh_ragna', t: 'Da. Riechst du es? Fisch. Endlich stinkt es wieder.' },
        { say: 'mira', t: 'Der Nebelschlag: ' + nums(bellOrder(x.P)) + '. Ich hab ihn. Ich hab was von damals, das nicht weh tut.' },
        { say: 'nh_ragna', t: 'Draußen in der Felsbucht, im ' + x.toB + ', ist ein wilder Stein. Da sitzen Krabben drauf, seit die Kutten da waren.| Krabben sitzen nicht auf Steinen. Krabben haben was zu tun.' },
      ],
      idle: ['Die Netze sind voll. Ich flick sie trotzdem. Hände brauchen was. Jetzt brauchen sie Fisch.', 'Die Alten reden wieder. Nicht übers Wetter. Über früher. Das ist schlimmer, aber lebendiger.'] },
    B: { title: 'Die Felsbucht', sid: 'nh_fiete', look: kid,
      intro: x => [
        { say: 'brix', t: '(Eine Bucht zwischen schwarzen Felsen. Auf einem grauen Herzstein sitzen Krabben, dicht an dicht, und klappern. Davor ein Junge mit einer Angel, an der kein Haken ist.)' },
        { say: 'nh_fiete', t: 'Die Krabben sind komisch. Die beißen. Krabben zwicken. Aber die beißen.' },
        { say: 'mira', t: 'Was machst du hier ganz allein?' },
        { say: 'nh_fiete', t: 'Angeln. Ohne Haken. Papa hat gesagt, wer ohne Haken angelt, angelt nach Ruhe.| Papa ist in der Sturmnacht ertrunken. Alle sagen das. Ich sag das auch. Ist einfacher.' },
        { say: 'brix', t: '(Mira setzt sich neben ihn auf den Felsen. Lange.)' },
        { say: 'mira', t: 'Ich hab das neun Jahre lang über meinen Bruder gesagt. „Ertrunken.“ Es ist nie einfacher geworden. Nur leiser.' },
        { say: 'nh_fiete', t: '…Die Krabben. Machst du die weg?' },
      ],
      stages: [{ kind: 'foes', n: 4, mob: 'crab', obj: 'Vertreibt die grauen Krabben vom Stein' }],
      heal: x => [
        { say: 'brix', t: '(Das Wasser in der Bucht wird blau, von innen nach außen, wie Tinte, die sich rückwärts auflöst.)' },
        { say: 'nh_fiete', t: 'Ihr wollt zum Leuchtturm, oder? Da wohnt ein Krake. Papa hat immer gesagt: Wenn das Meer Luft holt, geh an Land.' },
        { say: 'nh_fiete', t: 'Der Krake hebt das Wasser, bevor er zuschlägt. Wenn es steigt: weg vom Rand. Dann haut er ins Leere und ist sauer. Sauer ist gut. Sauer ist müde.' },
        { say: 'mira', t: 'Wenn du mal nicht mehr „einfacher“ willst: Komm an den Uferweiler. Ich bin laut. Mich findet man.' },
        { say: 'nh_fiete', t: 'Ich weiß. Man hört dich bis hier.' },
      ],
      idle: ['Jetzt hab ich einen Haken. Ich fang trotzdem nichts. Aber jetzt mit Absicht.', 'Wenn das Meer Luft holt, geh an Land. Ich sag’s den Krabben auch.'] },
  },
  // ================================================================ Geisterherz
  mystic: {
    ann: x => ['fern', 'In ' + x.town + ' reden die Leute komisch, hab ich gehört. Mit fremden Stimmen. Und ihr Herzstein ist grau.'],
    hint: P => 'Odilas Kerzenfolge vom Totenfest, so wie die ersten Echos gesprochen haben: ' + glyphs(P) + '. Die Runensteine vor dem Geisterbaum in dieser Reihenfolge.',
    atPuzzle: (x, P) => [{ say: 'fern', t: 'Odilas Kerzen. Am Totenfest zünden sie sie so an: ' + glyphs(P) + '. Genau so, wie die ersten Echos gesprochen haben.' },
      { say: 'volt', t: 'Woher weiß eine Kerzenzieherin, wie die ersten Toten geredet haben?' }, { say: 'fern', t: 'Sie hat zugehört. Das machen hier welche.' }],
    weak: ['volt', 'Wir tragen Licht. Er sieht uns, wir sehen ihn. Gerecht, hat die Kleine gesagt!'],
    A: { title: 'Die vertauschten Sätze', sid: 'nh_odila', look: NPCLOOK.priestess,
      intro: x => [
        { say: 'brix', t: '(Ein Dorf unter Mondbäumen. Überall Kerzen, keine brennt. Ein grauer Herzstein mitten auf dem Platz, mit Wachs übergossen.)' },
        ...(x.late ? [{ say: 'brix', t: '(Ein paar Häuser sind dunkel. Vor den Türen stehen Kerzen, die niemand mehr anzündet.)' }] : []),
        { walk: 'nh_odila', to: 'brix', near: 1.6 },
        { say: 'nh_odila', t: 'Ihr hört sie auch, oder? Die Leute hier. Sie reden mit fremden Stimmen.' },
        { say: 'nh_odila', t: 'Unser Stein hat die Echos unserer Toten gehütet, so wie der große Baum es für alle tut. Seit der Kult ihn angezapft hat, laufen die Echos frei herum. In die Lebenden hinein.' },
        { say: 'nh_odila', t: 'Jeder sagt jetzt den letzten Satz von jemandem, den er verloren hat. Den ganzen Tag. Immer wieder.' },
        { say: 'volt', t: 'Den letzten Satz.| Ich weiß nicht, ob ich meinen hören will.' },
        { say: 'nh_odila', t: 'Hört ihnen zu. Nur zuhören. Mehr will ein Echo nicht. Dann lassen sie los, und ich kann den Stein wieder anzünden.' },
      ],
      stages: [{ kind: 'meet', n: 3, r: [6, 11], obj: 'Hört den drei Dorfleuten zu',
        who: [['nh_ruprecht', 'Bäcker Ruprecht', NPCLOOK.baker], ['nh_mia', 'Mia', kid], ['nh_alwin', 'Großvater Alwin', NPCLOOK.elder]],
        on: (x, i) => [
          [{ say: 'nh_ruprecht', t: '(mit einer hellen, fremden Stimme) Mach dir keine Sorgen um mich. Back du nur. Ich riech das bis hier oben.' },
            { say: 'brix', t: '(Dann, mit seiner eigenen Stimme, sehr leise:)' }, { say: 'nh_ruprecht', t: 'Meine Frau. Das hat sie gesagt. Im Bett, im Winter. Ich hab gebacken. Ich hab gedacht, das ist ein Satz für morgen.' }],
          [{ say: 'nh_mia', t: '(mit einer tiefen, alten Stimme) Kind, wenn du den Mond siehst, sag ihm, ich hab nicht vergessen, wie man pfeift.' },
            { say: 'nh_mia', t: 'Das war Opa. Ich kann nicht pfeifen. Er hat’s mir nie beigebracht. Er wollte morgen.' },
            { say: 'volt', t: 'Ich kann pfeifen. Ich bring’s dir bei. Heute. Nicht morgen.' }],
          [{ say: 'nh_alwin', t: '(mit der Stimme eines jungen Mannes) Papa, ich bin bald wieder da. Halt mir das Boot warm.' },
            { say: 'nh_alwin', t: 'Mein Sohn. Vor dreißig Jahren. Ich hab das Boot warm gehalten. Ich halt es immer noch warm.' },
            { say: 'mira', t: '…' }, { say: 'brix', t: '(Mira nimmt seine Hand. Sie sagt nichts von Taro. Sie hält nur die Hand.)' }],
        ][i],
        end: () => [{ say: 'nh_odila', t: 'Sie sind still. Die Echos haben losgelassen. Ihr habt zugehört, das war alles, was sie wollten. Jetzt der Stein.' }] }],
      heal: x => [
        { say: 'brix', t: '(Die Kerzen im ganzen Dorf gehen an. Nicht auf einmal. Eine nach der anderen, in einer Reihenfolge, die jemand kennt.)' },
        { say: 'nh_odila', t: 'Siehst du die Reihenfolge? So zünden wir sie am Totenfest an. Seit es das Dorf gibt. So haben die ersten Echos gesprochen, steht auf dem großen Baum.' },
        { say: 'nh_odila', t: glyphs(x.P) + '.| Merkt es euch. Der Baum ist alt und vergesslich. Wie ich.' },
        { say: 'nh_odila', t: 'Hinter dem Dorf, im ' + x.toB + ', ist ein Pilzring mit einem wilden Stein. Da sitzt ein Kind. Seit hundert Jahren ist es sieben. Seit der Stein grau ist, findet es den Weg zum Baum nicht mehr.' },
      ],
      idle: ['Ich zieh Kerzen für die Toten. Sie brauchen keine. Wir schon.', 'Ruprecht backt wieder. Es riecht bis hier oben. Er weiß jetzt, was das heißt.'] },
    B: { title: 'Das Kind im Pilzring', sid: 'nh_liese', look: ['story_c', 12, 13],
      intro: x => [
        { say: 'brix', t: '(Ein Ring aus Pilzen, die nicht leuchten. In der Mitte ein grauer Herzstein. Daneben sitzt ein Mädchen aus blassem Licht und zählt an den Fingern.)' },
        { say: 'nh_liese', t: 'Sieben. Ich bin sieben. Ich bin schon lange sieben.| Ich will zum großen Baum. Zu Mama. Aber die Pilze sind aus, und im Dunkeln weiß ich den Weg nicht.' },
        { say: 'volt', t: 'Ein Geisterkind, das Angst im Dunkeln hat. Das ist… eigentlich sehr verständlich.' },
        { say: 'nh_liese', t: 'Wenn man die Leuchtpilze anstupst, wachen sie auf. Drei Stück. Dann seh ich den Weg wieder. Ich kann sie nicht anstupsen. Meine Finger gehen durch.' },
      ],
      stages: [{ kind: 'find', n: 3, props: ['glowShroomF'], r: [6, 10], label: 'Leuchtpilz anstupsen', obj: 'Weckt die drei Leuchtpilze',
        on: (x, i) => [{ do: () => sfx('magic') }, ...[
          [{ say: 'brix', t: '(Der Pilz glüht auf, violett. Liese klatscht in die Hände, ohne Geräusch.)' }, { say: 'nh_liese', t: 'Mama hat gesungen, wenn ich nicht schlafen konnte. Ich weiß das Lied nicht mehr. Nur, dass es lang war.' }],
          [{ say: 'brix', t: '(Der zweite Pilz leuchtet blau.)' }, { say: 'nh_liese', t: 'Ich hab Füße! Guck! …Fast. Unten sind sie ein bisschen unfertig. Das waren sie schon immer. Alle hier haben unfertige Füße.' }],
          [{ say: 'brix', t: '(Der dritte Pilz glüht weiß. Zwischen den drei Lichtern ist jetzt ein Weg zu sehen, schmal wie ein Faden.)' }, { say: 'nh_liese', t: 'Da! Da lang! Da ist der Baum!' }],
        ][i]] }],
      heal: x => [
        { say: 'brix', t: '(Der ganze Pilzring leuchtet auf, Pilz für Pilz, bis zum Waldrand. Ein Faden aus Licht, der zum Geisterbaum zeigt.)' },
        { say: 'nh_liese', t: 'Der Ritter im Baum trinkt Licht. Wenn ihr Licht bei euch tragt, sieht er euch. Aber dann seht ihr ihn auch.| Das ist gerecht, sagt Mama.' },
        { say: 'nh_liese', t: 'Du riechst nach frischer Farbe. Wie der, der uns gemalt hat.' },
        { say: 'nh_liese', t: 'Wenn du ihn triffst: Sag ihm, er soll mir Füße malen. Richtige. Bitte.' },
        { say: 'brix', t: '(Dann läuft sie den Lichtfaden entlang, auf ihren unfertigen Füßen, und ist weg.)' },
        { say: 'volt', t: 'Warum sagen hier alle „Füße“? Ich frag nur. Ich frag ja nur.' },
      ],
      idle: ['…', '(Ein Pilz leuchtet kurz auf. Sonst nichts.)'] },
  },
};
// Tagebuch: Titel der Urherz-Episoden
const UR = { meadow: 'Fest ohne Musik', swamp: 'Irrlichter', desert: 'Der Wartende', snow: 'Das gefrorene Fest', beach: 'Das Licht in der Sturmnacht', mystic: 'Die Stimmen unter der Rinde' };

// ------------------------------------------------------------------ Orte suchen (einmal je Herz)
function placeA(g, H) {
  const f = F(), p = G.player, used = new Set(Object.values(f.nh || {}).map(S => S?.town).filter(Boolean));
  for (const v of Object.values(f.a1P || {})) if (v?.name) used.add(v.name);
  // eine Siedlung je Nebenherz: schon vergebene (auch die der Akte) fallen ganz raus
  const cs = cityList(Math.floor(H.hx / 240), Math.floor(H.hy / 240), 2).filter(c => c.name !== 'Uferweiler' && !used.has(c.name));
  let best = null, bs = 1e9;
  for (const c of cs) { const at = ctr(c), d = dist(at[0], at[1], H.hx, H.hy); if (d < 40 || d > 320) continue;
    const s = d + Math.max(0, regionLv(Math.round(at[0]), Math.round(at[1])) - 6 - chapterOf(g) * 2) * 40; if (s < bs) { bs = s; best = { c: at, town: c.name }; } }
  if (best) return { st: 1, c: [best.c[0] + 5, best.c[1] + 4], town: best.town };
  // Keine Siedlung in Reichweite: ein kleiner Weiler zwischen Spieler und Urherz (Requisiten setzt castAll), nicht auf einem anderen Nebenherz
  const others = Object.values(f.nh || {}).map(S => S?.c).filter(Boolean), d = Math.max(1, dist(p.x, p.y, H.hx, H.hy)), k = Math.min(70, Math.max(45, d * 0.6)), a0 = Math.atan2(p.y - H.hy, p.x - H.hx);
  for (const da of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3]) { const c = [H.hx + Math.cos(a0 + da) * k, H.hy + Math.sin(a0 + da) * k], s = surf(Math.round(c[0]), Math.round(c[1]));
    if (s?.water || others.some(o => dist(o[0], o[1], c[0], c[1]) < 35)) continue; return { st: 1, c, town: HAMLET[g][0], hamlet: 1 }; }
  return { st: 1, c: [H.hx + Math.cos(a0) * k, H.hy + Math.sin(a0) * k], town: HAMLET[g][0], hamlet: 1 };
}
// Weiler ohne Stadt: Name und ein paar Requisiten, damit das Dorf der Szene auch dasteht
const HAMLET = { meadow: ['Imkerweiler', ['beehive', 'beehive', 'hay', 'flowerBush', 'bench', 'beehive']], swamp: ['Pfahlweiler', ['rowboat', 'cattail', 'firewood', 'plank', 'cattail', 'bench']],
  desert: ['Oasenweiler', ['feltYurt', 'trough', 'cart', 'amphoraRack', 'firewood', 'feltYurt']], snow: ['Frostweiler', ['firewood', 'stumpAxe', 'iceBlock', 'bench', 'firewood', 'snowRock']],
  beach: ['Netzweiler', ['rowboat', 'anchor', 'shellsF', 'firewood', 'trough', 'rowboat']], mystic: ['Kerzenweiler', ['stoneLantern', 'bench', 'stoneLantern', 'firewood', 'stoneLantern', 'mossBoulder']] };
function placeB(g, H, A) {
  const a0 = Math.atan2(A.c[1] - H.hy, A.c[0] - H.hx), others = [A.c, ...Object.values(F().nh || {}).map(S => S?.c).filter(Boolean)];
  for (const da of [0.5, -0.5, 0.9, -0.9, 0, 1.4, -1.4, 2, -2, 3]) for (const r of [46, 52, 42]) {
    const x = Math.round(H.hx + Math.cos(a0 + da) * r), y = Math.round(H.hy + 10 + Math.sin(a0 + da) * r), s = surf(x, y);
    if (!s || s.water || others.some(o => dist(x, y, o[0], o[1]) < 30)) continue; return { st: 0, c: [x, y] };
  }
  return { st: 0, c: [H.hx + Math.cos(a0) * 46, H.hy + 10 + Math.sin(a0) * 46] };
}

// ------------------------------------------------------------------ Figuren, Requisiten, Gegner
class StillNpc extends Npc { update(G, dt) { this.t += dt; if (this.talk > 0) this.talk -= dt; } }
function stand(sid, look, at, name) {
  if (npc(sid) || !near(at, 44)) return npc(sid) || null; const s = spotNear(Math.round(at[0]), Math.round(at[1]), 0, 4); if (!s) return null;
  const nm = name || SPK[sid]?.n || sid, n = new StillNpc({ x: s[0] + 0.5, y: s[1] + 0.5, civ: null, role: 'story', look, seed: 17, id2: 'story:' + sid, name: nm, label: nm, sid }); G.npcs.push(n); return n;
}
const keyOf = e => 'nhS_' + e;
function heartHere(e, S) {
  if (!S.hs) { const s = spotNear(Math.round(S.c[0]), Math.round(S.c[1]), 0, 7); if (!s) return; S.hs = s; }
  if (F()[keyOf(e)] === undefined) F()[keyOf(e)] = 2;
  if (!npc('nh_' + e)) { const h = new HeartProp(S.hs[0], S.hs[1], { sid: 'nh_' + e, name: 'Nebenherz', col: HEARTS[e.slice(0, -1)].col, key: keyOf(e) }); G.npcs.push(h); }
}
// Felder einer Stufe rund um den Stein (Requisiten werden fest gesetzt)
function spots(e, S, si, Sg) {
  S.sp ||= {}; if (S.sp[si]) return S.sp[si]; if (!S.hs || !near(S.hs, 44)) return null;
  const n = Sg.n, [r0, r1] = Sg.r || [6, 11], a0 = (e.charCodeAt(0) * 0.7 + si * 1.3) % 6.283, out = [];
  for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) / n * 6.283, r = r0 + (r1 - r0) * (((i * 7 + si * 3) % 5) / 4);
    const s = spotNear(Math.round(S.hs[0] + Math.cos(a) * r), Math.round(S.hs[1] + Math.sin(a) * r * 0.8), 0, 4); if (!s || out.some(o => o[0] === s[0] && o[1] === s[1])) return null; out.push(s); }
  if (Sg.props) out.forEach((s, i) => { const id = DECO[Sg.props[i % Sg.props.length]]; if (id) setB(0, s[0], s[1], id); });
  return (S.sp[si] = out);
}
const FOES = {};
function foesTick(e, S, Sg, g) {
  const L = (FOES[e] ||= []);
  for (let i = L.length - 1; i >= 0; i--) { const m = L[i]; if (m.hp <= 0 || m.dead) { if (!m._nhC) { m._nhC = 1; S.k = (S.k || 0) + 1; } L.splice(i, 1); } else if (!G.mobs.includes(m)) L.splice(i, 1); }
  if ((S.k || 0) >= Sg.n) return true;
  if (!L.length && near(S.hs, 22)) { const lv = lvFor(g, S.hs);
    for (let i = 0; i < Sg.n - (S.k || 0); i++) { const a = i / Sg.n * 6.283 + 0.4, s = spotNear(Math.round(S.hs[0] + Math.cos(a) * 4), Math.round(S.hs[1] + Math.sin(a) * 3), 0, 4); if (!s) continue;
      const m = new Mob(Sg.mob, s[0] + 0.5, s[1] + 0.5, lv); m.anger = true; m.nh = e; G.mobs.push(m); L.push(m); } }
  return false;
}
function castAll(e, S, D) {
  heartHere(e, S); if (!S.hs) return;
  if (S.hamlet === 1 && near(S.hs, 40)) { S.hamlet = 2; HAMLET[e.slice(0, -1)][1].forEach((k, i) => { const a = i / 6 * 6.283 + 0.3, s = spotNear(Math.round(S.hs[0] + Math.cos(a) * 5), Math.round(S.hs[1] + Math.sin(a) * 4), 0, 3); if (s && DECO[k]) setB(0, s[0], s[1], DECO[k]); }); }
  stand(D.sid, D.look, [S.hs[0] + 2, S.hs[1] + 1]);
  if (S.st < 1) return;
  D.stages.forEach((Sg, si) => {
    if (Sg.props) spots(e, S, si, Sg);
    if (!Sg.who || S.st < 2 || si > S.si) return; const sp = spots(e, S, si, Sg); if (!sp) return; const cur = si === S.si && S.st === 2;
    Sg.who.forEach(([sid, nm, look], i) => {
      const got = !cur || (S.got || {})[i], at = Sg.kind === 'hide' ? (got ? [S.hs[0] - 3 + i * 1.5, S.hs[1] + 2] : [sp[i][0] + 1, sp[i][1]]) : sp[i];
      const n = stand(sid, look, at, nm); if (n) n.mark = cur && Sg.kind === 'meet' && !got ? '!' : null;
    });
  });
}

// ------------------------------------------------------------------ Kontext, Szenen
function ctx(e) {
  const g = e.slice(0, -1), H = A2.heart(g), S = ST(e) || {}, A = ST(g + 'A'), B = ST(g + 'B');
  const toB = A?.c && B?.c ? dirWord(B.c[0] - A.c[0], B.c[1] - A.c[1]) : 'Umland';
  return { g, e, H, P: puzzleOf(g), late: A2.late(g), town: S.town || A?.town || '', toB, c: chapterOf(g) };
}
const capOf = e => 'NEBENHERZ · ' + EP[e.slice(0, -1)][e.slice(-1)].title.toUpperCase();
const actors = (e, D) => castOf(D.sid, 'nh_' + e, ...D.stages.flatMap(Sg => (Sg.who || []).map(w => w[0])));
function run(e, steps, then) { const D = EP[e.slice(0, -1)][e.slice(-1)]; return runScene([...mates(...ALL), ...steps], actors(e, D), then, { cap: capOf(e) }); }
function mark(e, S, done) {
  const at = S.hs || S.c, D = EP[e.slice(0, -1)][e.slice(-1)];
  G.known.set('nh:' + e, { x: Math.floor(at[0]), y: Math.floor(at[1]), L: 0, type: 'heart', name: (done ? 'Nebenherz ✦ ' : 'Nebenherz · ') + (S.town || D.title) }); UI.mapDirty?.();
}
function discover(e, S, say) {
  S.st = 1; mark(e, S); const D = EP[e.slice(0, -1)][e.slice(-1)];
  UI.toast?.('Nebenherz: ' + D.title + ' (' + (S.town || where(S.c)) + ') · Tagebuch „Nebenherzen“'); sfx('quest');
  if (say) { const [k, t] = say; freeBark(inParty(k) ? k : 'brix', inParty(k) ? t : '(' + t + ')', 5); }
}
function intro(e, S) {
  const D = EP[e.slice(0, -1)][e.slice(-1)], x = ctx(e);
  run(e, [{ face: D.sid, to: 'brix' }, ...D.intro(x)], () => { S.st = 2; S.si = 0; S.got = {}; S.k = 0; stageStart(e, S); });
}
function stageStart(e, S) {
  const D = EP[e.slice(0, -1)][e.slice(-1)], Sg = D.stages[S.si];
  if (!Sg) { S.st = 3; UI.toast?.('Das Nebenherz kann geheilt werden. Berühre den Stein.'); return; }
  UI.toast?.(Sg.obj + (Sg.n > 1 && Sg.kind !== 'foes' ? ' (0/' + Sg.n + ')' : ''));
}
function stageDone(e, S) {
  const D = EP[e.slice(0, -1)][e.slice(-1)], Sg = D.stages[S.si], x = ctx(e);
  const next = () => { S.si++; S.got = {}; S.k = 0; stageStart(e, S); };
  if (Sg.end) { if (!run(e, Sg.end(x), next)) S._endP = 1; } else next();
}
function gotOne(e, S, i) {
  const D = EP[e.slice(0, -1)][e.slice(-1)], Sg = D.stages[S.si], x = ctx(e), steps = Sg.on ? Sg.on(x, i) : [];
  const after = () => {
    (S.got ||= {})[i] = 1; gainXp(60); sfx('ding');
    // gefundene Kinder laufen zur Erwachsenen am Stein
    const kn = Sg.kind === 'hide' && npc(Sg.who[i][0]), ks = kn && S.hs && spotNear(Math.round(S.hs[0] - 3 + i * 1.5), Math.round(S.hs[1] + 2), 0, 3); if (ks) { kn.x = ks[0] + 0.5; kn.y = ks[1] + 0.5; }
    if (Sg.take && S.sp?.[S.si]?.[i]) { const [px, py] = S.sp[S.si][i]; if (getB(0, px, py)) setB(0, px, py, 0); }
    const n = Object.keys(S.got).length; if (n >= Sg.n) stageDone(e, S); else UI.toast?.(Sg.obj + ' (' + n + '/' + Sg.n + ')');
  };
  const who = Sg.who?.[i]?.[0];
  if (!run(e, [...(who ? [{ face: who, to: 'brix' }] : []), ...steps], after)) return false; return true;
}
function heal(e, S) {
  const g = e.slice(0, -1), side = e.slice(-1), D = EP[g][side], x = ctx(e), H = HEARTS[g];
  run(e, [
    { say: 'brix', t: '(Brix legt die Hand auf den grauen Stein. Unter seinen Fingern wird es warm.)' },
    { do: () => { F()[keyOf(e)] = 0; if (S.hs) G.fx.push(new Bits(S.hs[0] + 0.5, S.hs[1] - 0.6, [H.col, '#ffffff', H.col, '#fff3c4'], 30, { v: 2.2, up: 2, dur: 1.2 })); sfx('solve'); } }, { wait: 0.8 },
    ...D.heal(x),
  ], () => {
    const f = F(); S.st = 4; mark(e, S, true); gainXp(350); G.coins += 50;
    UI.banner?.('Nebenherz geheilt', D.title, null);
    if (side === 'A') { (f.nhHint ||= {})[g] = 1; (f.nhHT ||= {})[g] = EP[g].hint(x.P); const B = ST(g + 'B'); if (B && B.st < 1) discover(g + 'B', B); }
    else (f.nhWeak ||= {})[g] = 1;
    setTimeout(() => {
      UI.toast?.(side === 'A' ? 'Hinweis fürs Rätsel am ' + H.n + ' (Tagebuch „Nebenherzen“)' : 'Hinweis auf den Wächter: Er hat ein Viertel weniger Leben.');
      if (ST(g + 'A')?.st === 4 && ST(g + 'B')?.st === 4 && !f['gift2:' + H.gift]) { f['gift2:' + H.gift] = 1; gainXp(300);
        setTimeout(() => UI.say?.('Beide Nebenherzen schlagen wieder. Sie führen ihre Farbe zum ' + H.n + '.\n\nGabe „' + H.gn + '“ wird stärker' + (f['gift:' + H.gift] ? '' : ', sobald das Urherz geheilt ist') + ':\n' + H.g2), 1800); }
    }, 1600);
  });
}
// Am Urherz: der Hinweis aus dem Dorf, kurz bevor man das Rätsel angeht
function hintScene(g) {
  const f = F(), x = ctx(g + 'A'); (f.nhSaid ||= {})[g] = 1;
  if (!runScene([...mates(...ALL), ...EP[g].atPuzzle(x, x.P)], {}, null, { cap: 'NEBENHERZ · DER HINWEIS' })) f.nhSaid[g] = 0;
}

// ------------------------------------------------------------------ Takt
// Ein Herz ist dran, solange es gewählt und nicht geheilt ist; begonnene Episoden bleiben auch danach spielbar
const healedH = H => !!F()['hheal:' + H.id];
let tickT = 0, annT = 0;
export function nhTick(dt) {
  const f = F(), p = G.player; if (!p || G.L !== 0) return;
  // Schilder über dem Stein und über offenen Fundstellen (jedes Bild)
  for (const [e, S] of Object.entries(f.nh || {})) {
    if (!S?.hs || S.st < 1 || !near(S.hs, 18)) continue; const D = EP[e.slice(0, -1)][e.slice(-1)];
    G.labels.push({ x: S.hs[0] + 0.5, y: S.hs[1] - 2.2, t: S.st === 4 ? 'Nebenherz ✦' : S.st === 3 ? 'Heilen!' : 'Nebenherz', c: S.st === 4 ? HEARTS[e.slice(0, -1)].col : '#fff3c4' });
    const Sg = S.st === 2 && D.stages[S.si];
    if (Sg?.kind === 'find' && S.sp?.[S.si]) S.sp[S.si].forEach((s, i) => { if (!(S.got || {})[i] && near(s, 12)) G.labels.push({ x: s[0] + 0.5, y: s[1] - 1, t: Sg.num ? 'Pfahl ' + (i + 1) : '?', c: '#ffe27a' }); });
  }
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.3;
  const q = QUESTS[G.qi], akt2 = q && q.ch >= 2 && q.ch <= 4;
  const ord = A2.ord();
  for (const g of GS) {
    const H = ord.includes(g) && A2.heart(g); if (!H) continue;
    let A = ST(g + 'A'), B = ST(g + 'B');
    // Neu: Orte suchen, das Dorf als Gerücht ankündigen
    if (!A) { if (!akt2 || healedH(H)) continue; A = f.nh[g + 'A'] = placeA(g, H); A.st = 0; B = f.nh[g + 'B'] = placeB(g, H, A); (f.nhAnn ||= {})[g] = 1; annT = 4; }
    if (f.nhAnn?.[g] && (annT -= 0.3) <= 0) { f.nhAnn[g] = 0; discover(g + 'A', A, EP[g].ann({ town: A.town })); return; }
    // Wächter-Hinweis: Wächter mit einem Viertel weniger Leben
    if (f.nhWeak?.[g]) { const gm = G.mobs.find(m => m.home === 'heart:' + H.id);
      if (gm && !gm._nh) { gm._nhT = (gm._nhT || 0) + 0.3; if (gm._a2 || gm._nhT > 0.9) { gm._nh = 1; gm.max = Math.round(gm.max * 0.75); gm.hp = Math.min(gm.hp, gm.max); UI.bossBar?.(gm); const [k, t] = EP[g].weak; freeBark(inParty(k) ? k : 'brix', inParty(k) ? t : '(Der Hinweis vom Nebenherz hilft: Der Wächter ist schwächer.)', 4.5); } } }
    // Rätsel-Hinweis am Urherz
    if (f.nhHint?.[g] && !f.nhSaid?.[g] && !G.puz[H.id]?.solved && near(fore(H), 9)) return hintScene(g);
    for (const [side, S] of [['A', A], ['B', B]]) {
      if (!S) continue; const e = g + side, D = EP[g][side];
      if (S.st >= 4) { if (S.hs && near(S.hs, 44)) castAll(e, S, D); continue; }
      const live = S.st >= 2 || !healedH(H); if (!live) continue;
      if (S.st === 0) { if (side === 'B' && near(S.c, 40)) discover(e, S); continue; }
      if (!near(S.hs || S.c, 46)) continue;
      castAll(e, S, D); if (!S.hs) continue;
      if (S._endP) { S._endP = 0; return stageDone(e, S); }
      if (S.st === 1) { if (near(S.hs, 7)) return intro(e, S); continue; }
      if (S.st !== 2) continue; const Sg = D.stages[S.si]; if (!Sg) { S.st = 3; continue; }
      if (Sg.kind === 'foes') { if (foesTick(e, S, Sg, g)) return stageDone(e, S); continue; }
      if (Sg.kind === 'hide' || Sg.kind === 'meet') { for (let i = 0; i < Sg.n; i++) { if ((S.got || {})[i]) continue; const n = npc(Sg.who[i][0]); if (n && near([n.x, n.y], Sg.kind === 'hide' ? 1.9 : 2.2)) return gotOne(e, S, i); } }
    }
  }
}

// ------------------------------------------------------------------ Bedienen, Abbauschutz, Gespräche
function findAt(x, y) {
  for (const [e, S] of Object.entries(F().nh || {})) { if (S?.st !== 2 || !S.sp) continue; const Sg = EP[e.slice(0, -1)][e.slice(-1)].stages[S.si]; if (Sg?.kind !== 'find') continue;
    const i = (S.sp[S.si] || []).findIndex(s => s[0] === x && s[1] === y); if (i >= 0 && !(S.got || {})[i]) return { e, S, Sg, i }; }
  return null;
}
export function nhLabel(b, x, y) { if (G.L !== 0) return null; const h = findAt(x, y); if (!h) return null; return Array.isArray(h.Sg.label) ? h.Sg.label[h.i] : h.Sg.label || 'Ansehen'; }
export function nhUse(b, x, y) { if (G.L !== 0) return false; const h = findAt(x, y); if (!h) return false; gotOne(h.e, h.S, h.i); return true; }
export function nhNoMine(x, y) {
  if (G.L !== 0) return false;
  for (const S of Object.values(F().nh || {})) for (const sp of Object.values(S?.sp || {})) for (const s of sp) if (s[0] === x && s[1] === y) return true;
  return false;
}
export function nhTalk(n) {
  if (!n?.sid || !n.sid.startsWith('nh_')) return false; const f = F();
  // der Stein selbst
  const e0 = n.sid.slice(3); if (EP[e0.slice(0, -1)]?.[e0.slice(-1)] && f.nh?.[e0]) { const S = f.nh[e0], D = EP[e0.slice(0, -1)][e0.slice(-1)];
    if (S.st === 3) { heal(e0, S); return true; }
    if (S.st === 4) { runScene([{ say: 'brix', t: '(Das Nebenherz schlägt in Farbe. Ganz leise, aber es schlägt.)' }], {}, null); return true; }
    if (S.st <= 1) { intro(e0, S); return true; }
    const Sg = D.stages[S.si]; runScene([{ say: 'brix', t: '(Der Stein ist grau und kalt. ' + (Sg ? Sg.obj + '.' : '') + ')' }], {}, null); return true; }
  // Figuren
  for (const [e, S] of Object.entries(f.nh || {})) {
    if (!S) continue; const D = EP[e.slice(0, -1)][e.slice(-1)];
    if (n.sid === D.sid) { if (S.st <= 1) { intro(e, S); return true; }
      const Sg = S.st === 2 && D.stages[S.si], L = D.idle;
      const t = Sg ? (Sg.kind === 'find' || Sg.kind === 'hide' || Sg.kind === 'meet' ? Sg.obj + '. ' + Object.keys(S.got || {}).length + ' von ' + Sg.n + '.' : Sg.obj + '.') : S.st === 3 ? 'Der Stein. Jetzt. Bitte.' : L[(n.ik = ((n.ik ?? -1) + 1) % L.length)];
      runScene([{ face: n.sid, to: 'brix' }, { say: n.sid, t }], { [n.sid]: n }); return true; }
    for (const [si, Sg] of D.stages.entries()) { const i = (Sg.who || []).findIndex(w => w[0] === n.sid); if (i < 0) continue;
      if (S.st === 2 && si === S.si && !(S.got || {})[i]) { gotOne(e, S, i); return true; }
      const t = Sg.kind === 'hide' ? ['Gefunden! Jetzt bin ich nicht mehr grau. Guck!', 'Nochmal? Nein. Einmal gefunden reicht.'][(n.ik = ((n.ik ?? -1) + 1) % 2)] : S.st >= 4 ? 'Danke, dass ihr zugehört habt.' : '…';
      runScene([{ face: n.sid, to: 'brix' }, { say: n.sid, t }], { [n.sid]: n }); return true; }
  }
  return false;
}

// ------------------------------------------------------------------ Tagebuch-Reiter „Nebenherzen“
export const nhAny = () => Object.values(F().nh || {}).some(S => S && S.st >= 1);
const E = (tag, css, html) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; };
const fmt = s => s.replace(/\[g\](.+?)\[\/g\]/g, '<b>$1</b>').replace(/\|/g, ' ');
export function nhTab(body) {
  const f = F();
  body.append(E('div', 'margin:2px 0 8px;color:#cfc8b8;font-size:12px', 'Freiwillig. Jedes Nebenherz gibt einen Hinweis für sein Urherz. Sind beide geheilt, wird die Gabe des Urherzes stärker.'));
  for (const g of [...A2.ord(), ...GS].filter((v, i, a) => v && a.indexOf(v) === i)) {
    const A = ST(g + 'A'), B = ST(g + 'B'); if (!(A?.st >= 1 || B?.st >= 1)) continue; const H = HEARTS[g], box = E('div', 'chap');
    box.append(E('div', 'ch-h', '<span style="color:' + H.col + '">' + H.n + '</span> · ' + UR[g]));
    for (const [side, S] of [['A', A], ['B', B]]) {
      if (!S || S.st < 1) { box.append(E('div', 'qrow later', '◇ <b>???</b> – Ein zweiter Stein. Vielleicht weiß jemand im Dorf mehr.')); continue; }
      const D = EP[g][side], Sg = S.st === 2 && D.stages[S.si], at = S.hs || S.c;
      const s = S.st === 4 ? 'geheilt' : S.st === 3 ? 'Den Stein berühren und heilen' : Sg ? Sg.obj + (Sg.n > 1 ? ' (' + (Sg.kind === 'foes' ? S.k || 0 : Object.keys(S.got || {}).length) + '/' + Sg.n + ')' : '') : 'Gerücht';
      box.append(E('div', 'qrow ' + (S.st === 4 ? 'done' : 'now'), (S.st === 4 ? '✔ ' : '➤ ') + '<b>' + D.title + '</b> – ' + (S.town || 'in der Wildnis') + ' · ' + s + (S.st < 4 ? ' · ' + (G.L ? 'Oberwelt' : where(at)) : '')));
    }
    if (f.nhHint?.[g]) box.append(E('div', 'qrow', '<span style="color:#ffd34a">✦ Hinweis:</span> ' + fmt(f.nhHT?.[g] || EP[g].hint(puzzleOf(g)))));
    if (f.nhWeak?.[g]) box.append(E('div', 'qrow', '<span style="color:#ffd34a">✦ Wächter:</span> Ihr kennt seine Schwäche. Er hat ein Viertel weniger Leben.'));
    box.append(E('div', 'qrow ' + (f['gift2:' + H.gift] ? 'done' : 'later'), (f['gift2:' + H.gift] ? '✦ Gabe verstärkt: ' : '◇ Beide Steine heilen: ') + '„' + H.gn + '“ – ' + H.g2));
    body.append(box);
  }
}
// Für Tests in der Konsole
export const NH = { EP, ST, ctx, puzzleOf, heal: e => heal(e, ST(e)), intro: e => intro(e, ST(e)), got: (e, i) => gotOne(e, ST(e), i), discover: e => discover(e, ST(e)) };
