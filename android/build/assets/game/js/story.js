// Geschichte & Leitfaden: Kapitel mit Hauptquests, Aufträge der Dörfer, Dialoge der Völker, Farbfragmente (Lore), Rätselbuch
// Schritt-Arten: talk(role) · get(k|grp,n) · craft(k) · tier(tp,n) · kill(m|'any',n) · visit(type|civ) · depth(n) · solve(kind|'any',n) · boss(n) · wp(n) · level(n) · home(n) · lore(n) · gate
export const GROUPS = {
  logs: [7, 6000, 6001, 6002, 6003, 6004, 6005, 6017, 250, 414, 682, 141],
  stone: [3, 2, 148, 149, 150],
};
export const CHAPTERS = [
  { n: 'Prolog', t: 'Der Riss im Bild', d: 'Du erwachst am Rand des Lichtungshains. Über dem Wald hängt ein Riss im Himmel – als hätte jemand ins Bild gekratzt.',
    q: [
      { id: 'p1', t: 'Erwachen', d: 'Sprich mit Ältestem Ansel am Wegstein des Lichtungshains.', s: { talk: 'elder' }, r: { xp: 20 } },
      { id: 'p2', t: 'Holz und Hände', d: 'Fälle Bäume und sammle 6 Holz.', s: { get: 'logs', n: 6 }, r: { xp: 30, items: [['apple', 3]] } },
      { id: 'p3', t: 'Die erste Werkbank', d: 'Öffne den Rucksack (Herstellen) und baue eine Werkbank.', s: { craft: 96 }, r: { xp: 30 } },
      { id: 'p4', t: 'Ein Werkzeug', d: 'Stelle an der Werkbank eine Holzspitzhacke her.', s: { craft: 'wood_pick' }, r: { xp: 40 } },
      { id: 'p5', t: 'Stein auf Stein', d: 'Baue 8 Steine ab. Steinwerkzeug hält länger!', s: { get: 'stone', n: 8 }, r: { xp: 40, items: [['bread', 2]] } },
      { id: 'p6', t: 'Unruhe am Waldrand', d: 'Besiege 3 feindliche Wesen. Tipp: Ausweichen (Sprint) rettet Leben.', s: { kill: 'any', n: 3 }, r: { xp: 60, coins: 20 } },
      { id: 'p7', t: 'Fleck aus Farbe', d: 'Ansel spricht von „Farbfeldern“ und Ruinen in der Nähe. Finde eine Ruine oder ein Farbfeld.', s: { visit: ['ruin', 'paint', 'runes'] }, r: { xp: 60 } },
      { id: 'p8', t: 'Bericht', d: 'Erzähle Ansel, was du gefunden hast.', s: { talk: 'elder' }, r: { xp: 80, coins: 40 } },
    ] },
  { n: 'Kapitel I', t: 'Die Stimme der Quelle', d: 'Ein Flüstern aus dem Wasser. Jemand ruft – und die Farben der Welt beginnen zu verlaufen.',
    q: [
      { id: 'c1a', t: 'Das Flüstern', d: 'Folge dem Flüstern zu einem Elementschrein.', s: { visit: ['eshrine'] }, r: { xp: 80, hero: 'mira' } },
      { id: 'c1b', t: 'In die Tiefe', d: 'Grabe dich nach unten (Graben ↓) bis in die Erdtiefe – oder nimm einen Dungeon-Abstieg.', s: { depth: 1 }, r: { xp: 100 } },
      { id: 'c1c', t: 'Kupferglanz', d: 'Sammle 5 Rohkupfer. Kupfer braucht eine Steinspitzhacke.', s: { get: 'raw_copper', n: 5 }, r: { xp: 100 } },
      { id: 'c1d', t: 'Schmelzfeuer', d: 'Baue einen Ofen und schmelze 3 Kupferbarren.', s: { get: 'copper_ingot', n: 3 }, r: { xp: 120 } },
      { id: 'c1e', t: 'Kupferklinge', d: 'Stelle ein Werkzeug oder eine Waffe der Kupferstufe her.', s: { tier: 'any', n: 3 }, r: { xp: 150, coins: 60 } },
      { id: 'c1f', t: 'Der Kreis der Runen', d: 'Löse einen Runenkreis. Der Monolith in der Mitte verrät die Reihenfolge.', s: { solve: 'runes', n: 1 }, r: { xp: 160 } },
      { id: 'c1g', t: 'Wegsteine', d: 'Aktiviere 3 Wegsteine – zwischen ihnen kannst du reisen.', s: { wp: 3 }, r: { xp: 160, coins: 80 } },
      { id: 'c1h', t: 'Das graue Herz', d: 'Jedes Land hat ein Herz, sagt die Quelle – und alle sind farblos geworden. Finde ein Biom-Herz (rosa Herz auf der Karte, Hinweise im Tagebuch unter „Siegel“).', s: { visit: ['heart'] }, r: { xp: 200 } },
    ] },
  { n: 'Kapitel II', t: 'Kupfer und Kult', d: 'Händler erzählen von grauen Bannern im Basaltland und von einer Stadt aus Kupfer, die alles weiß – oder alles verkauft.',
    q: [
      { id: 'c2a', t: 'Die Kupferstadt', d: 'Finde eine Stadt des Kupferbunds.', s: { visit: ['civ:clockwork'] }, r: { xp: 200 } },
      { id: 'c2b', t: 'Der Vorarbeiter', d: 'Sprich mit einem Vorarbeiter des Kupferbunds.', s: { talk: 'foreman' }, r: { xp: 150 } },
      { id: 'c2c', t: 'Graue Banner', d: 'Finde ein Lager des Kults der Leere.', s: { visit: ['cult', 'civ:void'] }, r: { xp: 220 } },
      { id: 'c2d', t: 'Leerenkultisten', d: 'Besiege 5 Leerenkultisten.', s: { kill: 'cultist', n: 5 }, r: { xp: 260, coins: 120 } },
      { id: 'c2e', t: 'Der Sturmläufer', d: 'Der Kult hält einen Gefangenen bei einem Dungeon-Wächter fest. Besiege einen Dungeonboss und befreie, wen er bewacht.', s: { free: 'volt' }, r: { xp: 400 } },
      { id: 'c2f', t: 'Schieferhallen', d: 'Steige bis in Tiefe 2 hinab.', s: { depth: 2 }, r: { xp: 300 } },
      { id: 'c2g', t: 'Das erste Siegel', d: 'Löse das Rätsel im Vorhof eines Biom-Herzens, besiege seinen Wächter und heile das Herz. Es schenkt dir eine Gabe.', s: { hearts: 1 }, r: { xp: 600, coins: 200 } },
    ] },
  { n: 'Kapitel III', t: 'Moos und Mythen', d: 'Die Malerkolonie sagt: Die Welt wurde gemalt. Wer die Farben hütet, hört die Bäume sprechen.',
    q: [
      { id: 'c3a', t: 'Leuchthain', d: 'Finde einen Leuchthain im Wald oder im mystischen Land.', s: { visit: ['grove'] }, r: { xp: 300 } },
      { id: 'c3b', t: 'Der Geistersetzling', d: 'Berühre den Geistersetzling im Leuchthain.', s: { solve: 'spirit', n: 1 }, r: { xp: 400, hero: 'fern' } },
      { id: 'c3c', t: 'Vier Elemente', d: 'Löse 3 Elementschreine – jeder will sein eigenes Element.', s: { solve: 'element', n: 3 }, r: { xp: 500, coins: 200 } },
      { id: 'c3d', t: 'Farbfragmente', d: 'Lies 5 Farbfragmente an bemalten Steinen.', s: { lore: 5 }, r: { xp: 400 } },
      { id: 'c3e', t: 'Der Sternenorden', d: 'Besuche einen Tempel des Sternenordens.', s: { visit: ['civ:stars', 'staraltar'] }, r: { xp: 400 } },
      { id: 'c3f', t: 'Nachtgebet', d: 'Weihe einen Sternenaltar – nur nachts.', s: { solve: 'night', n: 1 }, r: { xp: 500 } },
      { id: 'c3g', t: 'Drei Farben', d: 'Heile drei verschiedene Biom-Herzen. Ihre Gaben öffnen Wege über tiefes Wasser und Lava.', s: { hearts: 3 }, r: { xp: 900, coins: 300 } },
    ] },
  { n: 'Kapitel IV', t: 'Die Übermalung', d: 'Der Kult will nicht zerstören. Er will neu malen. Und die Welt hält ihm schon die Leinwand hin.',
    q: [
      { id: 'c4a', t: 'Nachtsteingrund', d: 'Erreiche Tiefe 3.', s: { depth: 3 }, r: { xp: 600 } },
      { id: 'c4b', t: 'Schemen der Leere', d: 'Besiege 5 Leerenschemen.', s: { kill: 'voidwraith', n: 5 }, r: { xp: 700 } },
      { id: 'c4c', t: 'Vier Wächter', d: 'Besiege insgesamt 4 Bosse.', s: { boss: 4 }, r: { xp: 900, coins: 400 } },
      { id: 'c4d', t: 'Rätselmeister', d: 'Löse 25 Rätsel aller Art.', s: { solve: 'any', n: 25 }, r: { xp: 900 } },
      { id: 'c4e', t: 'Glutkern', d: 'Erreiche Tiefe 4.', s: { depth: 4 }, r: { xp: 900 } },
      { id: 'c4f', t: 'Die Welt in Farbe', d: 'Heile fünf verschiedene Biom-Herzen.', s: { hearts: 5 }, r: { xp: 1400, coins: 500 } },
    ] },
  { n: 'Kapitel V', t: 'Das Fragment des Malenden', d: 'Tief unten liegt ein Stück dessen, der alles begann. Der Kult ist schon dort.',
    q: [
      { id: 'c5a', t: 'Ätherschlund', d: 'Erreiche Tiefe 5.', s: { depth: 5 }, r: { xp: 1200 } },
      { id: 'c5b', t: 'Das Fragment', d: 'Besiege das Fragment des Malenden oder den Leerenschlund.', s: { kill: ['deity', 'voidmouth'], n: 1 }, r: { xp: 3000, coins: 1000 } },
      { id: 'c5c', t: 'Tore der Welt', d: 'Durchschreite ein Dimensionstor.', s: { gate: 1 }, r: { xp: 2000 } },
    ] },
  { n: 'Nachspiel', t: 'Jenseits des Rahmens', d: 'Die Dimensionen stehen offen: Sterne, Fluten, Glut und Skizze. Jede birgt eigene Bosse, Rätsel und Schätze.',
    q: [
      { id: 'e1', t: 'Vier Welten', d: 'Besuche alle vier Dimensionen.', s: { dims: 4 }, r: { xp: 5000 } },
      { id: 'e2', t: 'Großmeister der Rätsel', d: 'Löse 120 Rätsel.', s: { solve: 'any', n: 120 }, r: { xp: 8000 } },
      { id: 'e3', t: 'Bezwinger', d: 'Besiege 12 verschiedene Bosse.', s: { bosses: 12 }, r: { xp: 10000 } },
      { id: 'e4', t: 'Alle acht Siegel', d: 'Heile das Herz jeder Biom-Gruppe.', s: { hearts: 8 }, r: { xp: 12000, coins: 3000 } },
      { id: 'e5', t: 'Vier Welten vollendet', d: 'Bezwinge die Arena jeder Dimension.', s: { realms: 4 }, r: { xp: 15000 } },
    ] },
];
export const QUESTS = CHAPTERS.flatMap((c, ci) => c.q.map(q => ({ ...q, ch: ci })));

// ---------------------------------------------------------------- Farbfragmente (Lore – nur angedeutet)
export const LORE = [
  'Zuerst war die Leinwand. Dann kam die Hand. Wessen Hand – das steht nicht hier.',
  'Die Hand malte Grün, und es wuchs. Sie malte Blau, und es floss.',
  'Zwei Farben stritten: die eine kühl und tief, die andere heiß und hell. Aus ihrem Streit wurde das Land.',
  'Man sagt, der Kühle schlafe in den Quellen. Man sagt, der Heiße atme unter dem Basalt.',
  'Jemand wollte die Hand führen. Er bekam sie nicht. Er nahm sich Schwarz.',
  'Wo er hintrat, wurde der Boden zu Basalt. Wo er lachte, riss das Bild.',
  'Manche Orte sind nie fertig geworden. Dort sieht man noch die Linien der Skizze.',
  'Die Hand ist müde geworden. Oder sie wartet. Die Maler sind sich nicht einig.',
  'Ein Bild, das man übermalt, vergisst nicht. Es liegt nur tiefer.',
  'Die Sterne sind Nagellöcher, mit denen die Leinwand gespannt wurde. Sagt der Orden.',
  'Unten, ganz unten, liegt ein Splitter der Hand. Er leuchtet noch.',
  'Der Kult glaubt: Wer den Splitter hält, darf neu malen.',
  'Wer neu malt, muss erst löschen. Daran denkt der Kult nicht gern.',
  'Die Würfelwesen sind die ersten Pinselstriche. Darum sind sie so eckig.',
  'Ein Kind der Malerkolonie hat gefragt, wer uns malt. Niemand hat geantwortet.',
  'Vier Tore stehen offen, seit der Riss kam: Sterne, Fluten, Glut und Skizze.',
  'In der Skizze gibt es keine Farbe – nur Möglichkeiten.',
  'Kürbisgeister erscheinen, wo jemand ein Fest vergessen hat.',
  'Der Kupferbund baut Uhren, damit die Zeit nicht verläuft wie Farbe im Regen.',
  'Die Nomaden folgen einem Stern, den nur sie sehen. Vielleicht ist es ein Pinselfleck.',
  'Das Frostvolk sagt: Kälte bewahrt. Darum ist ihr Land so klar gezeichnet.',
  'Das Hainvolk spricht mit Pilzen. Die Pilze sprechen mit den Wurzeln. Die Wurzeln erinnern sich an alles.',
  'Wer einen Riss im Himmel sieht, soll nicht hineinschauen. Es schaut zurück.',
  'Die letzte Zeile ist verwischt. Jemand hat sie mit dem Daumen weggerieben.',
];

// ---------------------------------------------------------------- Namen & Dialoge je Volk
const NAMES = {
  meadowfolk: ['Ansel', 'Hilde', 'Bram', 'Lotte', 'Jorin', 'Mette', 'Kasimir', 'Ida', 'Fenna', 'Tobi', 'Greta', 'Wendel', 'Liesel', 'Hannes', 'Rieke', 'Mats', 'Elske', 'Konrad', 'Frieda', 'Till'],
  nomads: ['Sahar', 'Kemal', 'Yara', 'Idris', 'Nour', 'Zafir', 'Leyla', 'Tarek'],
  frost: ['Eirik', 'Sigrun', 'Halvar', 'Runa', 'Ylva', 'Torvald', 'Inga'],
  woodfolk: ['Moosbart', 'Liane', 'Farnwin', 'Pilzi', 'Ranka', 'Tauber'],
  clockwork: ['Meister Zahnrad', 'Ottilie', 'Gustav', 'Klara Kolben', 'Ferdinand', 'Emmi', 'Bolzer'],
  painters: ['Ocker', 'Lasura', 'Indi', 'Zinna', 'Pinselbert', 'Aquarella', 'Kobalt'],
  stars: ['Schwester Lumen', 'Bruder Nox', 'Astra', 'Selene', 'Orion'],
  stoneclan: ['Urko', 'Taka', 'Brumm', 'Ocka', 'Fenn', 'Rasku', 'Mira-vom-Grat'],
  marble: ['Lysandra', 'Theon', 'Kallia', 'Doros', 'Irene', 'Phaidon', 'Melia'],
  frontier: ['Hank', 'Dolly', 'Jeb', 'Rosalie', 'Cliff', 'Nellie', 'Buck'],
  lightcity: ['Ilo', 'Vega', 'Pixa', 'Quell', 'Sola', 'Nex', 'Lumi'],
  wander: ['Wanderer'],
};
export const ROLE = {
  elder: 'Ältester', smith: 'Schmied', baker: 'Bäckerin', trader: 'Händler', farmer: 'Bäuerin', scholar: 'Gelehrter', guard: 'Wache', seer: 'Seherin',
  fisher: 'Fischer', alchemist: 'Alchemistin', foreman: 'Vorarbeiter', kid: 'Kind', knight: 'Ritter', nomad: 'Nomade', hunter: 'Jäger', priestess: 'Priesterin', villager: 'Bewohner',
};
const CIVTALK = {
  meadowfolk: ['Schönes Wetter für die Felder, nicht wahr?', 'Der Brunnen gibt das klarste Wasser weit und breit.', 'Nachts kommen die Moderlinge aus dem Wald. Halte eine Fackel bereit.'],
  nomads: ['Der Sand vergisst keine Spur – nur die Menschen tun es.', 'Folge den Totems, dann findest du Wasser.', 'Ein Skorpion aus Kristall? Weich ihm aus, Reisender.'],
  frost: ['Komm ans Feuer. Draußen beißt der Wind.', 'Frostzottel jagen in Rudeln. Wir jagen klüger.', 'Eis ist ehrlich. Es zeigt dir, was darunter liegt.'],
  woodfolk: ['Die Pilze sagen, du riechst nach Stein.', 'Vorsicht im Sumpf, Giftquaker spucken weit.', 'Unsere Hütten stehen hoch, damit das Wasser uns nicht holt.'],
  clockwork: ['Alles ist eine Frage der richtigen Übersetzung – Zahnräder, Hebel, Geduld.', 'Unsere Glocken schlagen pünktlich. Nur der Riss am Himmel nicht.', 'Kupfer leitet Blitze. Merk dir das.'],
  painters: ['Siehst du die Linien unter dem Gras? Nein? Schau genauer.', 'Jede Farbe hat eine Stimme. Grün summt.', 'Wir malen die Steine an, damit die Welt sich erinnert.'],
  stoneclan: ['Der Stein erzählt, wer ihn bemalt hat.', 'Das Feuer geht nie aus. Wenn doch, fangen wir von vorn an.', 'Die großen Tiere sind fort. Ihre Zähne halten unsere Dächer.'],
  marble: ['Setz dich an den Brunnen, Fremder. Hier wird zugehört.', 'Jede Säule trägt einen Namen. Manche haben wir vergessen.', 'Oliven, Wein und Geduld – mehr braucht eine Stadt nicht.'],
  frontier: ['Wasser ist hier mehr wert als Kupfer.', 'Die Windpumpe quietscht? Dann lebt sie noch.', 'Staub kommt immer zurück. Wir auch.'],
  lightcity: ['Der Helfer dort drüben hat heute schon zweimal gegossen.', 'Licht ist nur Farbe, die sich beeilt.', 'Stell dich auf das Feld, wenn du nicht laufen magst.'],
  stars: ['Die Sterne stehen heute schief.', 'Komm bei Nacht zu einem Altar, dann hört er dich.', 'Der Orden schweigt über den Riss. Aber er hat Angst.'],
  wander: ['Ich habe viel gesehen. Mehr als mir lieb ist.', 'Die Wege ändern sich, wenn man nicht hinsieht.'],
};
const ROLETALK = {
  smith: 'Bring mir Erz, und ich mache dir eine Klinge, von der Barden singen.', trader: 'Kaufen, verkaufen, tauschen – Münzen öffnen jede Tür.',
  seer: 'Ich sehe… einen Riss. Und dich davor. Mehr sagt mir der Rauch nicht.', alchemist: 'Ein Trank für jedes Leiden. Fast jedes.',
  guard: 'Wenn du Ärger suchst: Ich habe Aufträge.', elder: 'Willkommen. Bleib, solange du magst.', kid: 'Bist du ein Held? Zeig mal dein Schwert!',
  scholar: 'Die Rätselorte folgen Regeln. Wer die Regeln findet, findet die Schätze.', priestess: 'Möge dein Weg beleuchtet sein.', foreman: 'Die Minen unter uns reichen tiefer, als die Karten zeigen.',
  hunter: 'Spuren im Schnee – drei Wölfe, ein Zottel. Halt die Augen offen.', fisher: 'Am Ufer, wo der Schaum weiß ist, beißen sie am besten.',
  farmer: 'Saat, Wasser, Geduld. Und eine Vogelscheuche gegen die Hoppel.', baker: 'Frisches Brot! Eine Münze das Stück.', knight: 'Der Kult wird stärker. Wir brauchen jede Klinge.', nomad: 'Der Wind trägt Geschichten. Willst du eine hören?',
};
// „Lehre mich“: eigenes Wissen je Rolle (Tipps zu Mechaniken und Welt) – die Farbfragmente bleiben den bemalten Steinen vorbehalten
export const TEACH = {
  scholar: [
    'Werkzeug hat Stufen: Holz, Stein, Kupfer, Moosit, Sonnit, Nebulit, Äther. Jedes Erz verlangt eine Spitzhacke mindestens seiner Vorstufe.',
    'Kupfer findest du schon in der Erdtiefe. Moosit wächst in den Schieferhallen, Sonnit glüht im Nachtsteingrund – je tiefer, desto edler.',
    'Halte vor dem Abbauen das passende Werkzeug in der Hand. Mit dem falschen zerbricht der Block, und du bekommst nichts.',
    'Glut und Flut ergeben Dampf, Glut und Blitz Überladen, Flut und Moos Blüte. Wechsle die Helden mitten im Angriff, dann reagieren die Elemente.',
    'Rätselorte folgen Regeln. Wer die Regeln versteht, braucht keine Schilder.',
    'Wegsteine verbinden die Welt. Einmal berührt, kannst du jederzeit zu ihnen reisen.',
  ],
  priestess: [
    'Jedes Land hat ein Herz. Ist es grau, ist auch das Land müde. Heile es, und es schenkt dir eine Gabe.',
    'Die Gaben der Herzen öffnen Wege: über tiefes Wasser, durch Lava, an Orte, die sonst verborgen bleiben.',
    'Ein Bett schützt deinen Schlaf ab der Abenddämmerung. Wer schläft, erwacht morgens dort.',
    'Am Lagerfeuer erholt sich die ganze Gruppe. Suche eines, bevor du in die Tiefe gehst.',
    'Sternenaltäre hören nur in der Nacht. Am Tag sind sie Stein wie jeder andere.',
  ],
  seer: [
    'Ich sehe Leitern in der Tiefe. Alte Bergleute haben sie hinterlassen – jede führt eine Ebene hinauf.',
    'Der Rauch zeigt mir Schreine am Wasser. Sie flüstern, wenn man genau hinhört.',
    'Unter dir schläft mehr, als du glaubst. Grabe, und die Erde öffnet sich – aber nur eine Ebene auf einmal.',
    'Ich sehe Tore aus Sternen, Fluten, Glut und Skizze. Sie öffnen sich erst, wenn die Welt bereit ist.',
    'Die grauen Kutten fürchten das Licht. Fackeln halten nicht nur Moderlinge fern.',
  ],
};
// Andeutung, wo die Gefährten zu finden sind (Gruppen-Reiter, solange sie fehlen)
export const HEROHINT = {
  mira: 'Man sagt, eine Quellhüterin flüstert aus einem Elementschrein am Wasser.',
  volt: 'Der Kult hält einen Sturmläufer gefangen – tief unten, bei einem Dungeon-Wächter.',
  fern: 'Im Leuchthain wartet ein Geistersetzling. Wer ihn berührt, hört den Wald.',
  brix: '',
};
// „Wir sind …“ mit passendem Artikel je Volk
export function civWe(n) { if (/volk$/i.test(n)) return 'das ' + n; if (/(bund|clan|orden)$/i.test(n) || /^Kult/.test(n)) return 'der ' + n; if (/stadt$/i.test(n)) return 'die Leute der ' + n; return 'die Leute von ' + n; }
export function npcName(civ, seed) { const a = NAMES[civ] || NAMES.meadowfolk; return a[seed % a.length]; }
export function npcLine(npc, k) { const c = CIVTALK[npc.civ] || CIVTALK.meadowfolk; return k % 3 === 0 && ROLETALK[npc.role] ? ROLETALK[npc.role] : c[k % c.length]; }

// Story-Dialoge an bestimmten Quests
export const STORYTALK = {
  p1: ['Ansel', 'Ah, du bist wach! Wir fanden dich am Waldrand, mitten in einem Fleck aus… Farbe. Frischer Farbe.', 'Seit gestern hängt ein Riss am Himmel. Die Tiere sind unruhig, Wesen kommen aus dem Wald.', 'Meine Großmutter erzählte von den Biom-Herzen: Jedes Land hat eins, ein leuchtendes Herz, das ihm Farbe gibt. Wer ein graues Herz heilt, bekommt eine Gabe des Landes.', 'Wenn du helfen willst: Fang klein an. Hier, nimm Axt und Brot – und den Wegstein dort habe ich für dich geweckt. Holz findest du am Waldrand.'],
  p8: ['Ansel', 'Eine Ruine, sagst du? Mit Farbspuren?', 'Die Alten sagten, die Welt sei gemalt worden. Ich hielt das für Märchen.', 'Am Wasser soll es Schreine geben, die flüstern. Vielleicht weiß die Quelle mehr als ich.'],
  c2b: ['Vorarbeiter', 'Ein Abenteurer, hm? Dann hör zu: Unsere Minen stoßen auf schwarze Adern. Kein Erz – Farbe. Schwarze Farbe.', 'Und Leute in grauen Kutten kaufen jedes Fass Lampenöl, das wir haben.', 'Folge ihnen ins Basaltland. Und nimm einen guten Hammer mit.'],
};
export const HEROJOIN = {
  mira: 'Mira: „Endlich hört mich jemand! Ich bin Mira, Hüterin der Quellen. Das Wasser ist trüb geworden – jemand mischt Schwarz hinein. Ich komme mit dir.“',
  volt: 'Volt: „Danke, Kumpel. Die Kultisten wollten meinen Blitz für irgendein Ritual. Ich bin Volt. Lass uns ihnen den Abend verderben.“',
  fern: 'Fern: „Der Setzling hat dich gerufen. Ich bin Fern – ich höre, was der Wald sagt. Und er sagt, dass er Angst hat.“',
};

// ---------------------------------------------------------------- Aufträge (Dorf-Nebenquests, endlos)
const JOBKILL = { 0: ['slime', 'zombie', 'skeleton', 'spider'], 1: ['beetle', 'bat', 'shroom', 'bramble', 'wisp'], 2: ['knight', 'cultist', 'cscorp', 'phantom'], 3: ['voidwraith', 'mirror', 'brute', 'runegolem'] };
const JOBGET = [['logs', 16, 'Holz'], ['stone', 24, 'Stein'], ['coal', 8, 'Kohle'], ['raw_copper', 6, 'Rohkupfer'], ['bread', 4, 'Brot'], ['berries', 8, 'Beeren'], ['wheat', 8, 'Weizen'], ['azurite', 3, 'Azurit']];
export function makeJob(seed, tier) {
  const r = n => (Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1);
  const kind = r(1) < 0.5 ? 'kill' : r(1) < 0.8 ? 'get' : 'solve';
  if (kind === 'kill') { const pool = JOBKILL[Math.min(3, tier)], m = pool[(r(2) * pool.length) | 0], n = 3 + ((r(3) * 5) | 0); return { kind, m, n, have: 0, coins: 20 + tier * 25 + n * 4, xp: 40 + tier * 50 }; }
  if (kind === 'get') { const g = JOBGET[(r(4) * JOBGET.length) | 0]; return { kind, k: g[0], n: g[1], label: g[2], coins: 25 + tier * 20, xp: 40 + tier * 40 }; }
  return { kind, n: 1, have: 0, coins: 60 + tier * 30, xp: 80 + tier * 60 };
}

// ---------------------------------------------------------------- Rätselbuch: 120 benannte Einträge über alle Arten
export const PUZZLEKINDS = { runes: 'Runenkreis', levers: 'Hebelsiegel', plates: 'Plattenhalle', bells: 'Glockenspiel', element: 'Elementschrein', sundial: 'Sonnenuhr', night: 'Sternenaltar', spirit: 'Geistersetzling', dlevers: 'Dungeon-Siegel', lore: 'Farbfeld' };
export const PUZZLEGOAL = 120;
