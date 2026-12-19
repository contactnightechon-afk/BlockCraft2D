// Unterwegs (13.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 5, Variante B): die langen Wege zwischen den Story-Orten werden lebendig.
//   Sprechblasen beim Laufen: Die Gruppe sagt etwas zu dem, was sie sieht (Gegend, Nacht, Höhle, Gefahr, Stadt), im Ton des Akts. Jeder Satz kommt nur einmal.
//   Reise-Begegnungen: kleine geschriebene Szenen fern der Städte, je Akt andere (15 Stück).
//   Lagerfeuer-Abende: Am Lagerfeuer redet man nach etwa jedem Urherz mit einer Figur seiner Wahl (je Gefährte vier Gespräche, dazu Brix allein in Akt III).
// Zustand in G.flags: uwU (benutzte Sätze), uwE (gesehene Begegnungen), uwF (Gespräche je Figur), uwFq (Quest-Stand beim letzten Abend).
// Figuren der Begegnungen nehmen die neuen Bilder aus sp_fig, sobald das Blatt im Spiel ist, sonst vorhandene Dorfleute.
import { G, UI, gainXp, give, isNight, heroStats } from './game.js';
import { QUESTS } from './story.js';
import { surf } from './world.js';
import { citiesNear } from './cities.js';
import { NPCLOOK } from './entities.js';
import { sheetCell } from './art.js';
import { SPK, sceneOn, freeBark } from './scene.js';
import { spotNear, runScene } from './prolog.js';
import { dist } from './util.js';

SPK.haendler = { n: 'Händler', c: '#d9b34a', look: ['npcs1', 6] };
SPK.wanderer = { n: 'Ein Grauer', c: '#a8a4b0', look: ['story_a', 10] };
SPK.kindR = { n: 'Kind', c: '#f08aa8', look: ['npcs2', 6] };
SPK.bauer = { n: 'Bauer', c: '#9ac24a', look: ['npcs1', 8] };
SPK.baeuerin = { n: 'Bäuerin', c: '#c8b04a', look: ['npcs1', 10] };
SPK.pilgerin = { n: 'Pilgerin', c: '#f0e08a', look: ['npcs2', 14] };
SPK.saenger = { n: 'Sänger', c: '#d97a4a', look: ['npcs2', 10] };
SPK.kraeuter = { n: 'Kräuterfrau', c: '#6ad0b0', look: ['npcs2', 2] };
SPK.kutscher = { n: 'Brotkutscher', c: '#e8b04a', look: ['npcs1', 4] };
SPK.deserteurin = { n: 'Ehemalige Kultistin', c: '#8a8496', look: ['a3_fig', 10] };
SPK.pips = { n: 'Pips', c: '#ffcf6a', look: null };

const F = () => G.flags;
const ALL = ['mira', 'volt', 'fern'];
const has = id => id === 'brix' || G.party.some(p => p.id === id);
const actId = () => G.party[G.act]?.id || 'brix';
const chap = () => G.qi >= QUESTS.length ? 10 : QUESTS[G.qi]?.ch ?? 0;
const past = id => { const i = QUESTS.findIndex(q => q.id === id); return i >= 0 && G.qi > i; };
const rnd = a => a[(Math.random() * a.length) | 0];
const lk = (i, role) => sheetCell('sp_fig', i) ? ['sp_fig', i, i + 1] : NPCLOOK[role];
const lkSpk = (k, i) => { if (sheetCell('sp_fig', i)) SPK[k].look = ['sp_fig', i]; };

// ------------------------------------------------------------------ Gegend und Lage
const GROUP = { forest: 'wald', birch: 'wald', ancient: 'wald', autumn: 'wald', taiga: 'kalt', snow: 'kalt', desert: 'heiss', savanna: 'heiss', swamp: 'sumpf', beach: 'meer', ocean: 'meer',
  mountain: 'berg', highland: 'berg', cherry: 'bunt', flowers: 'bunt', wisteria: 'bunt', meadow: 'bunt', mystic: 'mystik', shroom: 'mystik', jungle: 'dschungel', basalt: 'basalt' };
function town(p) { try { return citiesNear(p.x, p.y).some(c => { const x = c.wp ? c.wp[0] : c.x0 + c.w / 2, y = c.wp ? c.wp[1] : c.y0 + c.h / 2; return dist(x, y, p.x, p.y) < 36; }); } catch { return false; } }
function ctx() {
  const p = G.player, s = G.L === 0 ? surf(Math.floor(p.x), Math.floor(p.y)) : null, P = G.party[G.act];
  return { bio: s ? GROUP[s.bi] || '' : '', wasser: !!(s && (s.water || s.bi === 'beach')), nacht: isNight(), hoehle: G.L !== 0, stadt: G.L === 0 && town(p),
    verletzt: !!P && P.hp > 0 && P.hp < heroStats(P).max * 0.35,
    gefahr: G.mobs.some(m => m.anger && !m.dead && m.hp > 0 && dist(m.x, m.y, p.x, p.y) < 9), nachKiro: past('u8') };
}

// ------------------------------------------------------------------ Sprechblasen beim Laufen
// [ab Kapitel, bis Kapitel, Lage, wer, Text, (wer, Antwort), (wer, noch eine Antwort)]. Kapitel: 1 Akt I, 2–4 Akt II, 5 Allein, 6–8 Akt III, 9 Epilog, 10 Nachspiel.
// Lage: '' immer, sonst wald kalt heiss sumpf meer berg bunt mystik dschungel basalt wasser nacht hoehle stadt verletzt gefahr nachKiro. Brix denkt in Klammern.
const BARKS = [
  [1, 1, '', 'mira', 'Wenn wir an einem Bach vorbeikommen, fang ich uns Abendessen. Wenn nicht, isst du Moos.'],
  [1, 1, '', 'mira', 'Du guckst alles an, als hättest du es noch nie gesehen. Ist das so ein Waldding?'],
  [1, 1, '', 'mira', 'Pips fliegt immer drei Bäume voraus und wartet dann. Wie ein kleiner, gelber Lehrer.'],
  [1, 1, 'wasser', 'mira', 'Riechst du das? Wasser. Ich riech Wasser auf drei Hügel weit.'],
  [1, 1, 'nacht', 'mira', 'Nachts sind die Fische ehrlicher. Die Menschen nicht.'],
  [1, 1, 'bunt', 'mira', 'So viele Farben. Bei uns am See war alles grau, bis du kamst.'],
  [1, 1, 'verletzt', 'mira', 'Du blutest. Setz dich, bevor du umfällst. Nein, nicht da, da ist ein Ameisenhaufen.'],
  [1, 1, '', 'volt', 'Ich schreibe ein Lied über diese Reise. Arbeitstitel: „Drei Idioten und ein Vogel“.', 'mira', 'Wer ist der dritte Idiot?', 'volt', 'Der Vogel.'],
  [1, 1, '', 'volt', 'Fürs Protokoll: Ich war schon immer mutig. Die Gruft war ein Missverständnis.'],
  [1, 1, 'stadt', 'volt', 'Eine Stadt! Wo Menschen sind, sind Münzen. Wo Münzen sind, bin ich.'],
  [1, 1, 'hoehle', 'volt', 'Höhlen. Toll. Ich liebe es, nicht zu wissen, wo oben ist.'],
  [1, 1, 'wald', 'fern', 'Leise. Hier wohnt was.'],
  [1, 1, 'wald', 'volt', 'Warum sind Wälder immer so … waldig?', 'fern', 'Geh einfach.'],
  [1, 1, 'gefahr', 'fern', 'Links, zwei Stück. Ich nehm den Großen.'],
  [1, 1, '', 'brix', '(Der Riss am Himmel sieht aus wie ein Kratzer auf einem Bild.)'],
  [1, 1, '', 'brix', '(Ich weiß nicht, wer ich bin. Aber ich weiß, wie man einen Baum hält, damit er nicht umfällt. Seltsam.)'],
  [1, 4, 'gefahr', 'mira', 'Hinter mich! Wobei … nein, vor mich, ich bin kleiner.'],
  [1, 4, 'verletzt', 'fern', 'Du humpelst. Ich hab Kräuter. Sie schmecken grauenhaft. Das heißt, sie wirken.'],

  [2, 4, '', 'volt', 'Die Leute reden über uns. Ich hab gehört, ich bin „der Gutaussehende“.', 'fern', 'Das hast du dir selbst erzählt.'],
  [2, 4, '', 'mira', 'Hast du gesehen, wie die Leute Cydan anschauen? Wie Kinder ihre Mutter.'],
  [2, 4, '', 'fern', 'Jedes Dorf, in dem er war, hat frisch gestrichene Zäune. Und keiner weiß, wer den Kalk bezahlt hat.'],
  [2, 4, '', 'volt', 'Neue Strophe: „Der nette Herr bringt Brot ins Haus, und nachts trägt er die Farbe raus.“', 'mira', 'Sing das bloß nicht in der nächsten Stadt.'],
  [2, 4, '', 'volt', 'Ich zähle Schritte. Bei zehntausend kriegt jeder ein Lied.', 'fern', 'Bitte lauf langsamer.'],
  [2, 4, '', 'mira', 'Wenn das alles vorbei ist, fahren wir raus aufs Meer. Alle. Auch Fern.', 'fern', 'Ich kann nicht schwimmen.', 'mira', 'Darum ja das Boot.'],
  [2, 4, '', 'fern', 'Du gehst wie jemand, dem der Boden gehört. Nicht frech. Eher … vertraut.'],
  [2, 4, '', 'volt', 'Wenn ich berühmt bin, nenn ich mein erstes Lied nach dir. „Der Junge, der nie weiß, wo Norden ist.“'],
  [2, 4, '', 'brix', '(Die Herzen erkennen mich. Wie ein Hund seinen Menschen.)'],
  [2, 4, 'kalt', 'volt', 'Mir ist so kalt, meine Witze frieren ein. Merkt man das?', 'fern', 'Seit Wochen.'],
  [2, 4, 'kalt', 'mira', 'Schnee ist nur Wasser, das sich verkleidet hat. Ich mag ihn trotzdem nicht.'],
  [2, 4, 'heiss', 'fern', 'Kein Baum. Kein Schatten. Kein Wasser. Ich hasse es hier.'],
  [2, 4, 'heiss', 'volt', 'Ich schwitze an Stellen, von denen ich nicht wusste, dass ich sie habe.'],
  [2, 4, 'sumpf', 'mira', 'Das Wasser hier steht still. Stilles Wasser ist traurig.'],
  [2, 4, 'sumpf', 'volt', 'Wenn mich ein Irrlicht holt: Sagt allen, ich war groß und stark.'],
  [2, 4, 'meer', 'mira', 'Taro hat immer Muscheln gesammelt. Nur die kaputten. „Die hat sonst keiner lieb“, hat er gesagt.'],
  [2, 4, 'meer', 'volt', 'Das Meer klingt wie eine Orgel, die einschläft.'],
  [2, 4, 'berg', 'fern', 'Von da oben sieht man drei Täler. In einem brennt etwas.'],
  [2, 4, 'mystik', 'fern', 'Dieser Wald ist alt. Älter als die Dörfer. Vielleicht älter als die Götter.', 'brix', '(… Nein. Nicht älter.)'],
  [2, 4, 'basalt', 'mira', 'Hier ist der Boden schwarz. Als hätte jemand etwas verbrannt, das nicht brennen sollte.'],
  [2, 4, 'basalt', 'brix', '(Ich kenne diesen Boden. Ich weiß nicht, woher.)'],
  [2, 4, 'dschungel', 'volt', 'Hier ist alles grün, laut und will mich essen.'],
  [2, 4, 'bunt', 'volt', 'Blumen! Für meine Bewunderinnen. Ich halte sie, bis es welche gibt.'],
  [2, 4, 'wald', 'fern', 'Die Rinde hier ist grau. Nicht alt-grau. Krank-grau.'],
  [2, 4, 'nacht', 'volt', 'Nachts denke ich zu viel. Erzählt mir was Dummes.', 'mira', 'Fern hat Angst vor Hühnern.', 'fern', 'Hab ich nicht.'],
  [2, 4, 'nacht', 'fern', 'Ich übernehme die erste Wache. Und die zweite. Schlaft.'],
  [2, 4, 'hoehle', 'mira', 'In Höhlen hört man das eigene Herz. Meins ist zu laut.'],
  [2, 4, 'gefahr', 'volt', 'Plan: Ich lenke sie ab, ihr macht den Rest. Plan zwei: Ich renne.'],
  [2, 4, 'stadt', 'fern', 'Zu viele Fenster. Zu viele Augen.'],
  [2, 4, 'stadt', 'volt', 'Wenn hier ein Brunnen gerade „geheilt“ wurde, trinke ich nichts.'],
  [3, 4, '', 'mira', 'Du redest im Schlaf. Immer zwei Wörter. Ich versteh sie nicht.', 'brix', '… Was für Wörter?', 'mira', 'Als würdest du zwei Leute rufen.'],
  [3, 4, '', 'volt', 'Ich hab einen Zettel mit deinem Gesicht gesehen. Schlecht gemalt. Du bist hübscher.'],
  [3, 4, '', 'fern', 'Seit den Zetteln schauen die Leute anders. Merkst du das?'],
  [3, 4, '', 'brix', '(Wenn ich ein Herz heile, ist es, als würde jemand meinen Namen sagen. Nicht Brix. Einen anderen.)'],
  [4, 4, '', 'mira', 'Egal was die Leute sagen: Du hast meinen See zurückgebracht. Das zählt.'],
  [4, 4, '', 'volt', 'Mir fällt kein Witz ein. Das ist neu. Das gefällt mir nicht.'],
  [4, 4, '', 'fern', 'Er ist immer schon da, wenn wir ankommen. Als wüsste er, wohin wir gehen.'],

  [5, 5, '', 'brix', '(Es ist so still ohne sie.)'],
  [5, 5, '', 'brix', '(Mira hätte jetzt einen Witz gemacht. Über meine Haare.)'],
  [5, 5, '', 'brix', '(Volt hätte gesungen. Schief. Laut.)'],
  [5, 5, '', 'brix', '(Fern hätte nichts gesagt. Das war auch gut.)'],
  [5, 5, '', 'brix', '(Pips sitzt auf meiner Schulter und pickt an meinem Ohr. Er ist nicht gegangen.)'],
  [5, 5, 'nacht', 'brix', '(Wenn ich die Augen schließe, sehe ich Feuer. Und Wasser. Und dann nichts mehr.)'],
  [5, 5, 'stadt', 'brix', '(Kapuze tief. Nicht stehen bleiben. Nicht nach oben schauen.)'],
  [5, 5, 'wald', 'brix', '(Ich habe diesen Baum gemalt. Ich glaube … ich habe ihn gemalt.)'],
  [5, 5, 'gefahr', 'brix', '(Sie jagen mich. Gut. Dann jagen sie wenigstens keinen anderen.)'],
  [5, 5, 'verletzt', 'brix', '(Niemand da, der mich verbindet. Also: Zähne zusammen.)'],
  [5, 5, 'basalt', 'brix', '(Hier sind sie gefallen. Ich spüre es in den Füßen.)'],
  [5, 5, 'meer', 'brix', '(Mira würde jetzt den Wind lesen.)'],
  [5, 5, 'hoehle', 'brix', '(Im Dunkeln bin ich niemand. Das war mal alles, was ich wollte.)'],

  [6, 8, '', 'mira', 'Danke, dass du gekommen bist. Ich hätte es nicht geschafft. Zurückzukommen, meine ich.'],
  [6, 8, '', 'volt', 'Ich bin wieder da. Mit neuen Witzen. Die alten waren schlecht.', 'fern', 'Die neuen auch.'],
  [6, 8, '', 'fern', 'Ich bleibe. Nicht wegen dir. Wegen der Bäume.', 'brix', '…', 'fern', 'Und wegen dir.'],
  [6, 8, '', 'mira', 'Kiro trägt unseren Knoten. Falsch herum gebunden. Wie Taro.'],
  [6, 8, 'basalt', 'volt', 'Hier sind Götter gestorben. Und ich hab Hunger. Ist das respektlos?'],
  [6, 8, 'gefahr', 'fern', 'Rücken an Rücken. Wie früher.'],
  [6, 8, 'verletzt', 'mira', 'Halt still. Wasser heilt. Meistens.'],
  [6, 8, 'stadt', 'volt', 'Die Zettel hängen noch. Ich hab einem einen Schnurrbart gemalt. Du siehst jetzt klüger aus.'],
  [6, 8, 'nacht', 'mira', 'Wenn ich schlafe, sehe ich ihn als kleinen Jungen. Mit nassen Haaren.'],
  [7, 8, '', 'volt', 'Weißt du, was komisch ist? Die dir glauben, sind die, denen Cydan nicht geholfen hat.'],
  [7, 8, '', 'fern', 'Wir sind vier. Er hat tausend. Klingt fair.'],
  [7, 8, '', 'brix', '(Sie wissen, wer ich bin. Und sie gehen trotzdem neben mir.)'],
  [8, 8, 'nachKiro', 'mira', '(Mira hält den Knoten fest und sagt nichts.)'],
  [8, 8, 'nachKiro', 'volt', 'Ich hab ihn nicht gemocht. Und jetzt fehlt er mir. Wie geht das?'],

  [9, 10, '', 'volt', 'Ich hab ein neues Lied. Es ist traurig. Aber es hat einen guten Schluss.'],
  [9, 10, '', 'mira', 'Taro hätte das hier gemocht. Die Farben. Wie früher am See.'],
  [9, 10, '', 'fern', 'Die Bäume sind wieder grün. Grüner als vorher. Hast du nachgeholfen?', 'brix', 'Nur ein bisschen.'],
  [9, 10, 'bunt', 'mira', 'Guck mal, das Blau! So blau war es noch nie!'],
  [9, 10, 'stadt', 'volt', 'Sie nehmen die Zettel ab. Einer hat sich entschuldigt. Ich hab ihm verziehen. Gegen Bezahlung.'],
  [9, 10, 'basalt', 'brix', '(Der Boden hier bleibt schwarz. Manche Narben bleiben. Das ist in Ordnung.)'],
  [9, 10, 'nacht', 'fern', 'Ruhige Nacht. Die erste seit Langem.'],
  [9, 10, 'wald', 'fern', 'Hörst du? Die Vögel sind zurück. Alle.'],
  [10, 10, '', 'brix', '(Irgendwo am Rand der Welt ist ein Strich, der nicht von mir ist.)'],
  [10, 10, 'meer', 'mira', 'Manchmal kräuselt sich das Wasser, obwohl kein Wind geht. Seltsam.'],
  [10, 10, '', 'volt', 'Jetzt, wo alles gut ist: Wer bezahlt eigentlich die ganzen Zimmer?'],
];
const bkey = b => b[3] + ':' + b[4].slice(0, 18);
function okBark(b, c, X) {
  if (c < b[0] || c > b[1]) return false; if ((F().uwU ||= {})[bkey(b)]) return false;
  for (let i = 3; i < b.length; i += 2) if (!has(b[i])) return false;
  if (!b[2]) return true; return X.bio === b[2] || !!X[b[2]];
}
const say = (k, t) => freeBark(k, '[g]' + (SPK[k]?.n || k) + '[/g]  ' + t, Math.min(7.5, 3 + t.length / 22));
function bark() {
  const c = chap(), X = ctx(), ok = BARKS.filter(b => okBark(b, c, X)); if (!ok.length) return false;
  const lage = ok.filter(b => b[2]), b = lage.length && Math.random() < 0.7 ? rnd(lage) : rnd(ok);
  F().uwU[bkey(b)] = 1; let t = 0;
  for (let i = 3; i < b.length; i += 2) { const k = b[i], s = b[i + 1]; setTimeout(() => { if (!sceneOn() && !G.dlg) say(k, s); }, t * 1000); t += Math.min(7.5, 3 + s.length / 22) + 0.3; }
  return true;
}

// ------------------------------------------------------------------ Reise-Begegnungen
// Jede Begegnung: id, Kapitel von–bis, wer dabei sein muss, Aufbau (gibt Schritte zurück). Fremde kommen von vorn, Gefährten stellen sich dazu.
const ahead = (d = 6) => { const p = G.player, fx = p.fx || 1, s = spotNear(Math.round(p.x + fx * d), Math.round(p.y), 0, 4); return s ? [s[0] + 0.5, s[1] + 0.55] : null; };
const off = at => [at[0] + (at[0] > G.player.x ? 9 : -9), at[1] + 2];
function crew() { const p = G.player, out = []; let k = 0; for (const id of ALL) { if (!has(id) || id === actId()) continue; const s = spotNear(Math.round(p.x) + (k % 2 ? 1 : -1) * (1 + (k >> 1)), Math.round(p.y) + 1, 0, 3); k++; if (s) out.push({ spawn: id, look: ['hero_' + id, 0, 1], at: [s[0] + 0.5, s[1] + 0.55], name: SPK[id].n, dir: s[0] < p.x ? 1 : -1 }); } return out; }
const IF = (id, ...st) => has(id) ? st : [];
const ENC = [
  { id: 'wette', c: [1, 1], make: at => [
    { spawn: 'bauer', look: NPCLOOK.farmer, at, name: 'Bauer' }, { spawn: 'baeuerin', look: NPCLOOK.baker, at: [at[0] + 1.2, at[1]], name: 'Bäuerin' },
    { cam: 'bauer', t: 0.7 }, { say: 'bauer', t: 'Ich sag dir, das ist eine Wolke. Eine lange, dünne, dunkle Wolke.' },
    { say: 'baeuerin', t: 'Wolken ziehen weiter, du Kartoffel. Das Ding hängt seit drei Wochen an derselben Stelle.' },
    { walk: 'bauer', to: 'brix', near: 1.6 }, { say: 'bauer', t: 'Du da! Junge! Was ist das am Himmel? Wolke oder nicht? Es geht um ein Schwein.' },
    { ch: ['Eine Wolke.', 'Ein Riss.', 'Das Schwein soll entscheiden.'], key: 'uwW' },
    { if: ['uwW', 0], say: 'bauer', t: 'HA! Hörst du? Eine Wolke! Das Schwein gehört mir!' },
    { if: ['uwW', 0], say: 'baeuerin', t: 'Der Junge guckt, als würde er selbst nicht dran glauben.' },
    { if: ['uwW', 1], say: 'baeuerin', t: 'Ein Riss. Sag ich doch. Als hätte einer mit dem Messer ins Bild gekratzt.' },
    { if: ['uwW', 1], say: 'bauer', t: '… Und wer flickt den?', }, { if: ['uwW', 1], emote: 'brix', e: '…' },
    { if: ['uwW', 2], say: 'bauer', t: 'Das Schwein … das ist ein guter Gedanke. Das Schwein ist klug.' },
    { if: ['uwW', 2], say: 'baeuerin', t: 'Das Schwein hat gestern meinen Hut gefressen.' },
    ...IF('volt', { say: 'volt', t: 'Ich wette auf das Schwein. Gegen beide.' }),
    { say: 'baeuerin', t: 'Hier, nimm ein paar Äpfel. Fürs Schiedsrichtern.' }, { do: () => give('apple', 3) },
    { cam: null, t: 0.5 }] },
  { id: 'pipskonkurrenz', c: [1, 2], make: at => [
    { spawn: 'kindR', look: NPCLOOK.kid, at, name: 'Kind' }, { emote: 'kindR', e: '!' },
    { walk: 'kindR', to: 'brix', near: 1.4 }, { say: 'kindR', t: 'Ist das dein Vogel? Der gelbe? Meine Taube ist schneller. Viel schneller.' },
    { say: 'pips', t: '(Pips plustert sich auf, bis er doppelt so groß aussieht.)' },
    { say: 'kindR', t: 'Wettflug! Bis zur großen Eiche und zurück! Wer verliert, muss … muss … einen Wurm essen!' },
    { ch: ['Los, Pips!', 'Pips isst keine Würmer. Doch, eigentlich schon.'], key: 'uwP' }, { wait: 0.4 }, { shake: 0.2 }, { wait: 1.2 },
    { say: 'kindR', t: 'Wo … wo ist meine Taube? Sie ist auf dem Kirchturm gelandet. Schon wieder.' },
    { say: 'pips', t: '(Pips sitzt längst wieder auf deiner Schulter. Er tut, als wäre nichts gewesen.)' },
    { say: 'kindR', t: 'Na gut. Euer Vogel ist schneller. Aber meiner ist dicker.' },
    ...IF('mira', { say: 'mira', t: 'Das ist bei Vögeln kein Lob, Kleiner.' }), { do: () => gainXp(40) }] },

  { id: 'haendler', c: [2, 4], make: at => [
    { spawn: 'haendler', look: lk(12, 'trader'), at, name: 'Händler' }, { emote: 'haendler', e: 'drop' }, { cam: 'haendler', t: 0.6 },
    { walk: 'haendler', to: 'brix', near: 1.6 }, { say: 'haendler', t: 'Nicht stehen bleiben! Geht nicht in die Richtung, aus der ich komme. Da stehen graue Kutten an jeder Brücke.' },
    { pose: 'haendler', i: 1 }, { say: 'haendler', t: 'Ich hab Farbstoffe verkauft. Ocker, Indigo, Krapprot. Dann kam ein freundlicher Herr und hat ALLES gekauft. „Für die Armen“, hat er gesagt.' },
    { say: 'haendler', t: 'Wozu brauchen Arme Krapprot? Und warum standen am nächsten Tag Kutten vor meinem Laden und wollten wissen, wo ich die Farbe herhabe?' },
    ...IF('fern', { say: 'fern', t: 'Weil er nicht will, dass es noch Farbe gibt, die ihm nicht gehört.' }),
    { say: 'haendler', t: 'Hier. Das ist alles, was ich retten konnte. Nehmt es. Ich hab keinen Platz mehr auf dem Rücken.' }, { do: () => { give('pot_heal', 2); give('coin', 40); } },
    { walk: 'haendler', to: off(at), near: 2, nowait: 1 }, { wait: 1 }] },
  { id: 'kultspiel', c: [2, 4], make: at => [
    { spawn: 'kindR', look: NPCLOOK.kid, at, name: 'Kind' }, { spawn: 'kind2', look: NPCLOOK.kid, at: [at[0] + 1.3, at[1] + 0.4], name: 'Kind' },
    { cam: 'kindR', t: 0.7 }, { say: 'kindR', t: 'Ich bin der nette Herr! Und du bist der böse Maler! Du musst umfallen, wenn ich dich mit Brot bewerfe!' },
    { say: 'kind2', t: 'Ich will nicht immer der Maler sein. Der Maler verliert immer.' }, { say: 'kindR', t: 'Der Maler MUSS verlieren. Sonst malt er alles grau.' },
    { walk: 'kindR', to: 'brix', near: 1.4 }, { say: 'kindR', t: 'Spielst du mit? Du kannst der Maler sein. Du siehst aus wie einer.' },
    { ch: ['Na gut. Ich bin der Maler.', 'Wer hat euch das Spiel beigebracht?'], key: 'uwK' },
    { if: ['uwK', 0], say: 'kindR', t: 'Brot-Angriff!' }, { if: ['uwK', 0], shake: 0.2 }, { if: ['uwK', 0], say: 'kind2', t: 'Er ist nicht umgefallen. Warum fällt er nicht um?' },
    { if: ['uwK', 0], say: 'kindR', t: 'Du spielst falsch! Der Maler fällt immer um. Das hat der Herr gesagt.' },
    { if: ['uwK', 1], say: 'kindR', t: 'Der nette Herr! Er war letzten Sommer da. Er hat uns Kuchen gebracht und das Spiel erklärt. Er hat gesagt, das Spiel ist bald wahr.' },
    ...IF('mira', { say: 'mira', t: '(leise) Er bringt es schon den Kindern bei. Was er über dich erzählt.' }),
    ...IF('volt', { say: 'volt', t: 'Neues Spiel, Kinder: „Der Sänger, der den netten Herrn auslacht“. Ich zeig euch, wie das geht.' }), { do: () => gainXp(60) }] },
  { id: 'brotwagen', c: [2, 3], make: at => [
    { spawn: 'kutscher', look: NPCLOOK.baker, at, name: 'Brotkutscher' }, { cam: 'kutscher', t: 0.6 },
    { walk: 'kutscher', to: 'brix', near: 1.6 }, { say: 'kutscher', t: 'Brot, umsonst! Mit herzlichen Grüßen vom Herrn Cydan. Für jeden Wanderer, der hungrig ist.' },
    { say: 'kutscher', t: 'Nehmt, nehmt! Ich fahre jeden Tag die Straßen ab. Er sagt, niemand soll hungern, während er da ist.' },
    ...IF('fern', { say: 'fern', t: 'Nein danke.' }, { say: 'kutscher', t: 'Es ist nur Brot, junge Frau.' }, { say: 'fern', t: 'Dann brauchst du es ja nicht zurück.' }),
    { ch: ['Brot nehmen.', 'Danke, wir haben genug.'], key: 'uwB' },
    { if: ['uwB', 0], say: 'brix', t: '(Es ist warm. Und es riecht nach … gar nichts. Kein Brot riecht nach gar nichts.)' }, { if: ['uwB', 0], do: () => give('bread', 2) },
    { if: ['uwB', 1], say: 'kutscher', t: 'Wie ihr wollt. Ich schreib euch auf, dann bekommt ihr nächstes Mal doppelt.' },
    { if: ['uwB', 1], say: 'brix', t: '(Aufschreiben? Wozu?)' }] },
  { id: 'saenger', c: [2, 4], need: ['volt'], make: at => [
    { spawn: 'saenger', look: NPCLOOK.nomad, at, name: 'Sänger' }, { cam: 'saenger', t: 0.6 }, { emote: 'saenger', e: '♪' },
    { say: 'saenger', t: '♪ [w]Der nette Herr bringt Brot ins Haus, er flickt das Dach und treibt die Kälte aus …[/w]' },
    { emote: 'volt', e: '!' }, { say: 'volt', t: 'Moment. Das ist meine Melodie. Das ist MEIN Lied. Nur … falsch herum.' },
    { walk: 'saenger', to: 'brix', near: 1.6 }, { say: 'saenger', t: 'Ach, das? Hab ich in der Stadt gelernt. Früher war es ein Spottlied, heißt es. Jetzt singt man es so. Klingt doch schöner.' },
    { say: 'volt', t: 'Es klingt schöner. Das ist ja das Schlimme.' },
    { ch: ['Sing ihm das Original vor, Volt.', 'Lass es, Volt.'], key: 'uwS' },
    { if: ['uwS', 0], say: 'volt', t: '♪ [w]Der nette Herr bringt Brot ins Haus, und nachts trägt er die Farbe raus …[/w]' },
    { if: ['uwS', 0], say: 'saenger', t: '… Das ist besser. Ich weiß nicht, warum. Es ist besser. Darf ich es mir merken?' }, { if: ['uwS', 0], say: 'volt', t: 'Nur, wenn du es laut singst.' },
    { if: ['uwS', 1], say: 'volt', t: 'Ja. Lass es. Ich hab heute keine Lust zu streiten.' }, { if: ['uwS', 1], say: 'brix', t: '(Volt sagt den ganzen Weg lang keinen Witz mehr.)' },
    { do: () => gainXp(60) }] },
  { id: 'netze', c: [2, 4], need: ['mira'], make: at => [
    { spawn: 'baeuerin', look: NPCLOOK.fisher, at, name: 'Fischerin' }, { cam: 'baeuerin', t: 0.6 },
    { say: 'mira', t: 'Warte. Da hängt ein Fischernetz im Baum. Hier, mitten im Land.' },
    { walk: 'baeuerin', to: 'brix', near: 1.6 }, { say: 'baeuerin', t: 'Das war der Sturm vor neun Jahren. Hat Netze von der Küste bis hierher getragen. Und Boote. Und Kinder.' },
    { emote: 'mira', e: '…' }, { say: 'mira', t: 'Neun Jahre. Die Sturmnacht. Wisst Ihr noch was davon?' },
    { say: 'baeuerin', t: 'Nur, dass der Leuchtturm aus war. Und dass am Morgen ein Wagen voller Waisen durchs Dorf fuhr. Ein netter Mann hat sie gefahren.' },
    { say: 'mira', t: '… Ein Wagen voller Waisen. Wohin?' }, { say: 'baeuerin', t: 'Weiß ich nicht, Mädchen. Die Kinder haben nicht geweint. Das weiß ich noch. Keins.' },
    { say: 'mira', t: '(Mira knotet das Netz vom Ast und rollt es sorgfältig auf. Den Rest des Weges trägt sie es.)' }, { do: () => gainXp(60) }] },
  { id: 'kraeuter', c: [2, 4], need: ['fern'], make: at => [
    { spawn: 'kraeuter', look: NPCLOOK.alchemist, at, name: 'Kräuterfrau' }, { cam: 'kraeuter', t: 0.6 },
    { say: 'kraeuter', t: 'Fern? Fern aus dem Hain? Kind, du bist groß geworden. Und du guckst immer noch, als würdest du gleich jemanden beißen.' },
    { say: 'fern', t: 'Tante Rena hat dir Kräuter abgekauft. Früher.' },
    { say: 'kraeuter', t: 'Jeden Herbst. Dann kam sie nicht mehr. Man sagt, das ganze Dorf ist gegangen. Mit dem netten Herrn.' },
    { say: 'fern', t: 'Nicht das ganze.' }, { say: 'kraeuter', t: '… Nein. Nicht das ganze. Hier. Für dich und deine Freunde. Gegen Fieber, gegen Kummer hilft es nicht.' },
    { do: () => give('pot_heal', 2) }, { say: 'fern', t: '(Fern bedankt sich. Leiser, als man es von ihr kennt.)' }] },
  { id: 'pilgerin', c: [3, 4], make: at => [
    { spawn: 'pilgerin', look: NPCLOOK.priestess, at, name: 'Pilgerin' }, { cam: 'pilgerin', t: 0.6 },
    { walk: 'pilgerin', to: 'brix', near: 1.6 }, { say: 'pilgerin', t: 'Geht ihr auch zum Propheten? Man sagt, er spricht bald in der großen Stadt. Man sagt, er weiß, warum die Welt unfertig ist.' },
    { ch: ['Warum ist sie unfertig?', 'Wir gehen in die andere Richtung.'], key: 'uwG' },
    { if: ['uwG', 0], say: 'pilgerin', t: 'Weil der, der sie gemalt hat, gegangen ist. Weil er nicht mehr wollte. So sagt man.' },
    { if: ['uwG', 0], say: 'brix', t: '(Mir wird kalt. Ich weiß nicht, warum.)' },
    { if: ['uwG', 1], say: 'pilgerin', t: 'Schade. Ich hätte gern jemanden zum Reden gehabt. Mein Mann ist schon vorgegangen. Vor einem Jahr. Er schreibt nicht.' },
    ...IF('mira', { say: 'mira', t: '(leise) Vor einem Jahr. Und er schreibt nicht.' }), { do: () => gainXp(60) }] },

  { id: 'steckbriefkind', c: [5, 5], make: at => [
    { spawn: 'kindR', look: NPCLOOK.kid, at, name: 'Kind' }, { emote: 'kindR', e: '!' }, { cam: 'kindR', t: 0.6 },
    { say: 'kindR', t: 'Du bist der vom Zettel. Der Farbdieb.' }, { emote: 'brix', e: 'drop' },
    { walk: 'kindR', to: 'brix', near: 1.4 }, { say: 'kindR', t: 'Du siehst gar nicht böse aus. Du siehst aus, als hättest du Hunger.' },
    { ch: ['Ich hab nichts gestohlen.', 'Ja. Ich hab Hunger.'], key: 'uwZ' },
    { if: ['uwZ', 0], say: 'kindR', t: 'Weiß ich. Diebe rennen weg. Du bist stehen geblieben.' },
    { if: ['uwZ', 1], say: 'kindR', t: 'Dachte ich mir.' },
    { say: 'kindR', t: 'Hier, ein Apfel. Aber sag’s nicht meiner Mama. Die hängt die Zettel auf.' }, { do: () => give('apple', 2) },
    { walk: 'kindR', to: off(at), near: 2, nowait: 1 }, { wait: 0.8 }, { say: 'brix', t: '(Der erste freundliche Satz seit Tagen. Von jemandem, der mir bis zur Brust reicht.)' }] },
  { id: 'grauer', c: [5, 8], make: at => [
    { do: () => lkSpk('wanderer', 14) },
    { spawn: 'wanderer', look: lk(14, 'farmer'), at, name: 'Ein Grauer' }, { cam: 'wanderer', t: 0.8 },
    { say: 'wanderer', t: '…' }, { walk: 'wanderer', to: 'brix', near: 1.6 },
    { say: 'brix', t: '(Er ist ganz grau. Haut, Haare, Augen. Er geht, als hätte er vergessen, wohin.)' },
    { ch: ['Wie heißt du?', 'Ich bleib einfach kurz bei dir.'], key: 'uwN' },
    { if: ['uwN', 0], say: 'wanderer', t: 'Hei … ßen? Ich hatte … einen. Er war kurz. Er hat … geklungen wie ein Hammer.' },
    { if: ['uwN', 1], say: 'wanderer', t: '(Er bleibt stehen. Ihr steht nebeneinander und schaut auf die Straße. Lange.)' },
    { wait: 0.6 }, { pose: 'wanderer', i: 1 }, { emote: 'wanderer', e: '!' }, { wait: 0.6 },
    { say: 'wanderer', t: 'Edrik. Ich heiße Edrik. Ich war Schmied. Ich hatte eine Frau, die hieß …' },
    { say: 'wanderer', t: '…' }, { pose: 'wanderer', i: 0 }, { say: 'wanderer', t: '…' },
    { say: 'brix', t: '(Und dann ist es wieder weg. Aber für einen Augenblick hatte er seine Farbe.)' },
    { do: () => { F().uwEdrik = 1; gainXp(80); } }, { walk: 'wanderer', to: off(at), near: 2, nowait: 1 }, { wait: 1 }] },
  { id: 'deserteurin', c: [6, 8], make: at => [
    { spawn: 'deserteurin', look: ['a3_fig', 10, 11], at, name: 'Ehemalige Kultistin' }, { emote: 'deserteurin', e: '!' }, { cam: 'deserteurin', t: 0.6 },
    { say: 'deserteurin', t: 'Nicht! Nicht angreifen! Ich bin keine mehr. Ich hab die Kutte in den Fluss geworfen.' },
    ...IF('fern', { say: 'fern', t: 'Warum?' }),
    { say: 'deserteurin', t: 'Wir mussten im Lager Farbe aus Kindern ziehen. Nur ein bisschen, hieß es. Es tut nicht weh, hieß es. Es tut weh.' },
    { say: 'deserteurin', t: 'Der Junge, Kiro. Er übt jede Nacht. Allein, auf dem schwarzen Feld. Er schläft nicht mehr. Er redet mit niemandem außer mit dem Meister.' },
    ...IF('mira', { emote: 'mira', e: '…' }, { say: 'mira', t: 'Isst er wenigstens?' }, { say: 'deserteurin', t: '… Das hat mich noch keiner gefragt. Ich weiß es nicht.' }),
    { say: 'deserteurin', t: 'Nehmt das. Ich hab es aus dem Vorrat. Ich brauch es nicht, ich geh nach Hause. Falls ich noch eins hab.' },
    { do: () => { give('pot_heal', 3); gainXp(80); } }, { walk: 'deserteurin', to: off(at), near: 2, nowait: 1 }, { wait: 1 }] },
  { id: 'pipsregen', c: [5, 5], make: () => [
    { say: 'pips', t: '(Pips landet auf deiner Schulter. Ohne Brief. Er ist nass und zittert.)' },
    { ch: ['Ihn unter die Jacke stecken.', 'Ihn wegschicken. Hier ist es gefährlich.'], key: 'uwR' },
    { if: ['uwR', 0], say: 'pips', t: '(Er macht ein kleines Geräusch und schläft sofort ein. Er ist warm.)' },
    { if: ['uwR', 1], say: 'pips', t: '(Er fliegt auf einen Ast, schaut dich an und kommt zurück. Er bleibt.)' },
    { say: 'brix', t: '(Wenigstens einer, der nicht weggeht.)' }] },
  { id: 'edrikfarbe', c: [9, 10], when: () => F().uwEdrik, make: at => [
    { spawn: 'wanderer', look: NPCLOOK.smith, at, name: 'Edrik' }, { cam: 'wanderer', t: 0.6 }, { emote: 'wanderer', e: '!' },
    { walk: 'wanderer', to: 'brix', near: 1.6 }, { say: 'wanderer', t: 'Du! Du bist der, der neben mir stand. Auf der Straße. Als ich grau war.' },
    { say: 'wanderer', t: 'Ich weiß meinen Namen wieder. Edrik. Und den von meiner Frau: Hanne. Sie hat mich gefunden. Sie hat geweint und mich gehauen, beides gleichzeitig.' },
    { say: 'wanderer', t: 'Ich hab dir was geschmiedet. Ich wusste nicht, wann ich dich treffe. Ich wusste nur, dass.' },
    { do: () => { give('coin', 150); gainXp(120); } }, { say: 'brix', t: '(Er hat Farbe im Gesicht. Viel zu viel. Er strahlt.)' }] },
  { id: 'neuesspiel', c: [9, 10], make: at => [
    { spawn: 'kindR', look: NPCLOOK.kid, at, name: 'Kind' }, { spawn: 'kind2', look: NPCLOOK.kid, at: [at[0] + 1.3, at[1] + 0.4], name: 'Kind' },
    { cam: 'kindR', t: 0.6 }, { say: 'kindR', t: 'Ich bin der Maler! Und du bist die Fischerin, und du kannst ein Lied singen, und keiner fällt um!' },
    { say: 'kind2', t: 'Und wer ist der Böse?' }, { say: 'kindR', t: 'Gibt keinen. Der ist weggewischt.' },
    { say: 'kind2', t: 'Langweilig.' }, { say: 'kindR', t: 'Dann bist du halt der Vogel.' },
    ...IF('volt', { say: 'volt', t: 'Ich hab noch nie ein Spiel gesehen, das so gut ausgeht. Ich bin stolz und weiß nicht, auf wen.' }),
    { do: () => gainXp(60) }] },
];
function encounter() {
  const c = chap(), seen = (F().uwE ||= {});
  const ok = ENC.filter(e => !seen[e.id] && c >= e.c[0] && c <= e.c[1] && (!e.need || e.need.every(has)) && (!e.when || e.when())); if (!ok.length) return false;
  const e = rnd(ok), at = ahead(); if (!at) return false;
  const r = runScene([...crew(), ...e.make(at)], {}, () => { F().uwE[e.id] = 1; }, { cap: 'UNTERWEGS' });
  if (r) seen[e.id] = 1; return !!r;
}

// ------------------------------------------------------------------ Lagerfeuer-Abende
// Je Gefährte vier Gespräche (nacheinander, jedes ab einem Kapitel), Brix allein zwei. Wahl-Schlüssel sind je Gespräch eindeutig, damit sie sich nicht kreuzen.
const TALK = {
  mira: [
    [1, [{ say: 'mira', t: 'Willst du sehen, wie man unseren Knoten bindet? Den von den Fischern am See?' }, { say: 'mira', t: 'Einmal rum, durch, zurück, und dann zieht man. Er hält ein ganzes Boot.' },
      { say: 'mira', t: 'Taro hat ihn immer falsch herum gebunden. Linkshänder. Hielt trotzdem. Er war so stolz darauf.' },
      { ch: ['Zeig ihn mir noch mal.', 'Glaubst du wirklich, dass er lebt?'], key: 'tm1' },
      { if: ['tm1', 0], say: 'mira', t: 'Rum, durch, zurück … nein, die andere Hand. Ha! Jetzt hast du ihn falsch herum. Wie Taro.' },
      { if: ['tm1', 1], say: 'mira', t: 'Wenn ich aufhöre, das zu glauben, wer glaubt es dann noch? Nein. Das darf ich nicht.' }]],
    [2, [{ say: 'mira', t: 'Meine Mama hat immer gesagt: Wer lacht, ertrinkt nicht. Weil man beim Lachen Luft holt.' },
      { say: 'mira', t: 'Darum lache ich so viel. Damit ich nicht untergehe. Klingt dumm, oder?' },
      { ch: ['Nein. Das klingt klug.', 'Und wenn man nicht mehr lachen kann?'], key: 'tm2' },
      { if: ['tm2', 0], say: 'mira', t: 'Klug? Ich? Sag das bloß nicht Volt, der hört nie wieder auf.' },
      { if: ['tm2', 1], say: 'mira', t: 'Dann muss jemand anders für einen lachen. Dafür hat man ja Leute.' }, { say: 'mira', t: '… Danke, dass du zuhörst, Brix.' }]],
    [3, [{ say: 'mira', t: 'Hast du eigentlich Geschwister? … Oh. Du weißt es nicht, oder?' },
      { ch: ['Ich glaube, ich hatte zwei.', 'Ich hab euch.', 'Ich weiß es nicht.'], key: 'tm3' },
      { if: ['tm3', 0], say: 'mira', t: 'Zwei. Wie heißen sie?' }, { if: ['tm3', 0], say: 'brix', t: '(Mir liegen die Namen auf der Zunge. Einer ist warm. Einer ist kühl. Dann sind sie weg.)' },
      { if: ['tm3', 1], say: 'mira', t: 'Uns? Das ist das Kitschigste, was ich je gehört hab. Ich behalte es.' },
      { if: ['tm3', 2], say: 'mira', t: 'Dann such ich deine mit. Ich bin gut im Suchen. Ich übe seit neun Jahren.' }]],
    [6, [{ say: 'mira', t: 'Wenn wir Kiro finden … und er will nicht mitkommen. Was dann?' },
      { say: 'mira', t: 'Er hat neun Jahre bei denen gelebt. Er nennt diesen Mann „Meister“. Vielleicht ist Taro gar nicht mehr da drin.' },
      { ch: ['Er bindet den Knoten noch falsch herum.', 'Dann bleiben wir trotzdem.'], key: 'tm4' },
      { if: ['tm4', 0], say: 'mira', t: '… Ja. Ja, das tut er. Das hat ihm keiner abgewöhnt.' }, { if: ['tm4', 1], say: 'mira', t: 'Trotzdem bleiben. Das kann ich. Das konnte ich immer.' }]],
  ],
  volt: [
    [1, [{ say: 'volt', t: 'Mein erster Auftritt war in einer Kneipe, so klein, dass der Wirt beim Klatschen mitgezählt hat. Zwei.' },
      { say: 'volt', t: 'Bezahlt haben sie mich mit sauren Eiern. Einem Glas voll. Ich hab es eine Woche gegessen. Ich hab heute noch Angst vor Gläsern.' },
      { ch: ['Sing was.', 'Warum hast du weitergemacht?'], key: 'tv1' },
      { if: ['tv1', 0], say: 'volt', t: '♪ [w]Ein kleiner Vogel namens Pips, der hat am Schnabel einen Knicks …[/w] Nein, das ist zu gut. Das heb ich mir auf.' },
      { if: ['tv1', 1], say: 'volt', t: 'Weil einer der zwei geweint hat. Vor Lachen. Das reicht für ein ganzes Leben, wenn man es richtig einteilt.' }]],
    [2, [{ say: 'volt', t: 'Du fragst dich, warum ich über die Reichen singe. Alle fragen das, irgendwann.' },
      { say: 'volt', t: 'Mein Vater hat Orgeln gebaut. Für reiche Leute. Einer hat nie bezahlt. Hat gesagt, die Ehre, für ihn zu bauen, sei Lohn genug.' },
      { say: 'volt', t: 'Mein Vater hat gelächelt und sich bedankt. Ich war sieben. Ich hab mir gemerkt, wie der Mann gelacht hat. Den Lacher singe ich heute noch nach.' },
      { ch: ['Dein Vater war ein guter Mann.', 'Du bist wütend.'], key: 'tv2' },
      { if: ['tv2', 0], say: 'volt', t: 'Zu gut. Gute Leute bezahlen immer doppelt.' }, { if: ['tv2', 1], say: 'volt', t: 'Wütend? Ich? Ich bin der lustige. Steht so im Vertrag.' }]],
    [4, [{ say: 'volt', t: '(Volt dreht seine Messer in den Händen. Lange. Dann sagt er etwas, ohne aufzuschauen.)' },
      { say: 'volt', t: 'Mein Vater hat nie gesagt, dass er krank ist. Er hat einfach lauter gespielt. Bis die Orgel lauter war als sein Husten.' },
      { say: 'volt', t: 'Fünf Leute hatten eine Geschichte über ihn. Bäcker, Glöckner, die mit der Vase … Keiner hat vom Husten erzählt. Er hat ihn vor allen versteckt. Vor mir am besten.' },
      { ch: ['Du versteckst auch was.', '(Schweigen und dableiben.)'], key: 'tv3' },
      { if: ['tv3', 0], say: 'volt', t: 'Ich? Ich verstecke gar nichts. Ich hab nur sehr viele Witze davorgestellt. Das ist was anderes. Das ist Dekoration.' }, { if: ['tv3', 1], say: 'volt', t: '… Ja. Genau so. Danke.' }]],
    [6, [{ say: 'volt', t: 'Ich hab nicht geglaubt, dass du ein Gott bist. Ich glaub es immer noch nicht ganz.' },
      { say: 'volt', t: 'Götter sind nicht so schlecht im Kartenspiel. Götter schnarchen nicht wie ein Esel mit Schnupfen.' },
      { ch: ['Ich schnarche nicht.', 'Und wenn ich einer bin?'], key: 'tv4' },
      { if: ['tv4', 0], say: 'volt', t: 'Fern hat es aufgeschrieben. Mit Uhrzeit.' },
      { if: ['tv4', 1], say: 'volt', t: 'Dann bist du der erste Gott, der mir Suppe aufhebt. Damit kann ich leben.' }]],
  ],
  fern: [
    [1, [{ say: 'fern', t: 'Jeder Baum hat einen Namen. Ich geb ihnen welche. Der hinter dir heißt Brix.' },
      { say: 'fern', t: 'Steht im Weg und weiß nicht, warum.' }, { ch: ['Sehr witzig.', 'Und wie heißt der da?'], key: 'tf1' },
      { if: ['tf1', 0], say: 'fern', t: 'War nicht witzig gemeint.' }, { if: ['tf1', 1], say: 'fern', t: 'Das ist Rena. Wie meine Tante. Krumm, aber steht.' }]],
    [2, [{ say: 'fern', t: 'Die Leute in meinem Dorf sind gegangen, weil er ihnen zugehört hat. Stundenlang. Jedem.' },
      { say: 'fern', t: 'Ich hab nie zugehört. Ich war im Wald. Vielleicht bin ich deshalb noch da.' },
      { ch: ['Du hörst gerade mir zu.', 'Du hättest sie nicht aufhalten können.'], key: 'tf2' },
      { if: ['tf2', 0], say: 'fern', t: '… Du redest ja auch kaum. Das macht es leicht.' }, { if: ['tf2', 1], say: 'fern', t: 'Weiß ich. Hilft nicht.' }]],
    [3, [{ say: 'fern', t: 'Du sagst, du träumst vom Malen. Wenn du malen könntest: was zuerst?' },
      { ch: ['Einen Baum.', 'Ein Dorf, in das alle zurückkommen.', 'Nichts. Ich hab Angst davor.'], key: 'tf3' },
      { if: ['tf3', 0], say: 'fern', t: 'Gut. Bäume zuerst. Die sind ehrlich.' }, { if: ['tf3', 1], say: 'fern', t: '… Das ist unfair. So was darf man nicht einfach sagen.' },
      { if: ['tf3', 2], say: 'fern', t: 'Vor dem Malen? Komisch. Ich hätte vor allem anderen Angst, aber nicht davor.' }]],
    [6, [{ say: 'fern', t: 'Meine Tante war Waldläuferin. Rena. Die beste. Sie ist auch gegangen, mit den anderen.' },
      { say: 'fern', t: 'Ich hoffe, sie hat ihre Schleuder mitgenommen. Dann ist sie nicht wehrlos. Dann wartet sie nur.' },
      { ch: ['Wir finden sie.', 'Hast du ihre Schleuder?'], key: 'tf4' },
      { if: ['tf4', 0], say: 'fern', t: 'Versprich nichts. … Doch. Versprich es.' }, { if: ['tf4', 1], say: 'fern', t: 'Nein. Das hier ist meine. Ihre war größer. Ich war zu klein dafür.' }]],
  ],
  brix: [
    [5, [{ say: 'brix', t: '(Ein Feuer für einen. Es ist zu groß.)' }, { say: 'pips', t: '(Pips hüpft auf deinen Stiefel und sieht ins Feuer.)' },
      { ch: ['„Hast du sie gesehen, Pips?“', '„Glaubst du, sie kommen zurück?“'], key: 'tb1' },
      { if: ['tb1', 0], say: 'pips', t: '(Er legt den Kopf schief. Dreimal. Als würde er zählen.)' }, { if: ['tb1', 1], say: 'pips', t: '(Er plustert sich auf und schließt die Augen. Das ist ein Ja. Oder er schläft.)' }]],
    [5, [{ say: 'brix', t: '(Im Feuer sind zwei Formen. Eine hell, eine dunkelblau. Wenn ich blinzle, sind sie weg.)' },
      { say: 'brix', t: '(Ich hab sie geliebt. Ich weiß nicht, wen. Aber ich weiß, dass.)' }]],
  ],
};
const OPEN = ['Wärme. Endlich.', 'Wer hat die Würstchen?', 'Gut, dass wir rasten.', 'Das Feuer knackt wie ein alter Mann.'];
function nextTalk(id, c) { const n = (F().uwF ||= {})[id] || 0, t = TALK[id][n]; return t && c >= t[0] ? t[1] : null; }
/** Am Lagerfeuer: spielt einen Abend, wenn einer fällig ist. Gibt true zurück, wenn die Szene läuft. */
export function fireTalk() {
  if (sceneOn() || G.boss || G.L !== 0) return false;
  const c = chap(); if (c < 1) return false; if (G.qi - (F().uwFq ?? -99) < 4) return false;
  const opts = []; for (const id of [...ALL, 'brix']) { if (!has(id)) continue; const t = nextTalk(id, c); if (t) opts.push([id, t]); }
  if (!opts.length) return false;
  const others = ALL.filter(has), alone = !others.length, steps = [...crew(), { mood: 'nacht' }];
  if (!alone) steps.push({ say: rnd(others), t: rnd(OPEN) });
  const brixT = opts.find(o => o[0] === 'brix'), pal = opts.filter(o => o[0] !== 'brix');
  if (!pal.length) steps.push(...brixT[1]);
  else {
    steps.push({ ch: [...pal.map(([id]) => 'Mit ' + SPK[id].n + ' reden'), 'Einfach ins Feuer schauen'], key: 'uwFire', t: 'Mit wem redest du heute Abend?' });
    pal.forEach(([, st], i) => { for (const s of st) steps.push(s.if ? s : { ...s, if: ['uwFire', i] }); });
    steps.push({ if: ['uwFire', pal.length], say: 'brix', t: '(Niemand sagt etwas. Das Feuer redet für alle.)' });
  }
  const r = runScene(steps, {}, pick => {
    const k = pal.length ? pick?.uwFire : -1, who = k >= 0 && k < pal.length ? pal[k][0] : !pal.length ? 'brix' : null;
    if (who) { F().uwF[who] = (F().uwF[who] || 0) + 1; gainXp(50); }
    F().uwFq = G.qi; UI.toast?.('Ein ruhiger Abend am Feuer.');
  }, { cap: 'AM LAGERFEUER' });
  return !!r;
}

// ------------------------------------------------------------------ Takt (aus game.update)
let tB = 0, nB = 40, tE = 0, nE = 360;
export function travelTick(dt) {
  if (!G.player || sceneOn() || G.dlg || G.panel || G.boss || G.dead) return;
  if (!G.player.moving) return;
  tB += dt; tE += dt;
  if (tB >= nB) { tB = 0; nB = 55 + Math.random() * 50; bark(); }
  if (tE >= nE && G.L === 0 && chap() >= 1) { const X = ctx(); if (X.stadt || X.gefahr) { tE = nE - 20; return; } if (encounter()) { tE = 0; nE = 420 + Math.random() * 240; } else tE = nE - 30; }
}
// Für Tests in der Konsole: U.bark(), U.encounter(), U.fireTalk(), U.BARKS
export const U = { bark, encounter, fireTalk, BARKS, ENC, TALK, ctx,
  play: id => { const e = ENC.find(x => x.id === id), at = ahead() || [G.player.x + 3, G.player.y]; return runScene([...crew(), ...e.make(at)], {}, null, { cap: 'TEST', force: 1 }); } };
