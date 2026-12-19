// Geschichte & Leitfaden: Kapitel mit Hauptquests, Aufträge der Dörfer, Dialoge der Völker, Farbfragmente (Lore), Rätselbuch
// Schritt-Arten: talk(role) · get(k|grp,n) · craft(k) · tier(tp,n) · kill(m|'any',n) · visit(type|civ) · depth(n) · solve(kind|'any',n) · boss(n) · wp(n) · level(n) · home(n) · lore(n) · gate
export const GROUPS = {
  logs: [7, 6000, 6001, 6002, 6003, 6004, 6005, 6017, 250, 414, 682, 141],
  stone: [3, 2, 148, 149, 150],
};
// Gefährten-Geschichten (js/gefaehrten.js, Paket 2, 13.12.2026): fester Teil je Akt-II-Kapitel, nach dem zweiten Herz. Ortsangaben füllt gefaehrten.js.
const GEF = {
  1: [
    { id: 'gv1', t: 'Vaters Pfeifen', d: 'Volt ist heute so still.', s: { scene: 1 }, r: { xp: 300 } },
    { id: 'gv2', t: 'Fünf Pfeifen', d: 'Bertolts Zettel nennt fünf Käufer. Findet die Pfeifen.', s: { scene: 1 }, r: { xp: 700, coins: 150 } },
    { id: 'gv3', t: 'Ein einziger Ton', d: 'Rastet. Volt will etwas versuchen.', s: { scene: 1 }, r: { xp: 300 } },
  ],
  2: [
    { id: 'gm1', t: 'Die Sturmnacht', d: 'Mira geht schneller als sonst.', s: { scene: 1 }, r: { xp: 400 } },
    { id: 'gm2', t: 'Haus Sonnenschein', d: 'Dorthin fuhr der Wagen mit den Waisen.', s: { scene: 1 }, r: { xp: 400 } },
    { id: 'gm3', t: 'Die Akten', d: 'Kutten wollen die Akten des Waisenhauses verbrennen. Haltet sie auf (4).', s: { kill: 'cultist', n: 4 }, r: { xp: 600, coins: 150 } },
    { id: 'gm4', t: 'Ein anderer Name', d: 'Berta sucht, was von den Akten übrig ist.', s: { scene: 1 }, r: { xp: 500 } },
  ],
  3: [
    { id: 'gf1', t: 'Die Gegangenen', d: 'Fern geht heute hinten.', s: { scene: 1 }, r: { xp: 500 } },
    { id: 'gf2', t: 'Das Arbeitslager', d: 'Folgt Jaros Brief. Vertreibt die Wachen (3).', s: { kill: 'cultist', n: 3 }, r: { xp: 800, coins: 200 } },
    { id: 'gf3', t: 'Ivo', d: 'Einer aus Ferns Dorf ist nicht grau.', s: { scene: 1 }, r: { xp: 500 } },
    { id: 'gf4', t: 'Eine neue Kerbe', d: 'Zurück zum Kerbenbaum.', s: { scene: 1 }, r: { xp: 600 } },
  ],
};
export const CHAPTERS = [
  { n: 'Prolog', t: 'Der Riss im Bild', d: 'Du erwachst in einem fremden Dorf und weißt nicht einmal deinen Namen. Über dem Wald hängt ein Riss im Himmel – als hätte jemand ins Bild gekratzt.',
    q: [
      // Szenen-Prolog (prolog.js): talk = Story-Figur (sid), scene = Szene am Ort; jede Szene meldet questEvent('scene', id)
      { id: 'pr1', t: 'Erwachen', d: 'Jemand ruft nach dir. Sieh dich um.', s: { talk: 'ansel' }, r: { xp: 20 } },
      { id: 'pr2', t: 'Eine kalte Esse', d: 'Ansel schickt dich zu Marte, der Schmiedin des Dorfs.', s: { talk: 'marte' }, r: { xp: 10 } },
      { id: 'pr3', t: 'Holz für Marte', d: 'Fälle Bäume am Waldrand und sammle 6 Holz.', s: { get: 'logs', n: 6 }, r: { xp: 30 } },
      { id: 'pr4', t: 'Zurück zur Schmiede', d: 'Bring Marte das Holz.', s: { talk: 'marte' }, r: { xp: 20 } },
      { id: 'pr5', t: 'Die erste Werkbank', d: 'Öffne den Rucksack (Herstellen) und baue eine Werkbank.', s: { craft: 96 }, r: { xp: 30 } },
      { id: 'pr6', t: 'Ein Werkzeug', d: 'Stelle an der Werkbank eine Holzspitzhacke her.', s: { craft: 'wood_pick' }, r: { xp: 40 } },
      { id: 'pr7', t: 'Gundels Ofen', d: 'Gundel, die Bäckerin, braucht Hilfe. Sie redet gern.', s: { talk: 'gundel' }, r: { xp: 10 } },
      { id: 'pr8', t: 'Stein auf Stein', d: 'Baue 8 Steine ab. Felsen liegen am Waldrand.', s: { get: 'stone', n: 8 }, r: { xp: 40 } },
      { id: 'pr9', t: 'Warmes Brot', d: 'Bring Gundel die Steine.', s: { talk: 'gundel' }, r: { xp: 20, items: [['bread', 2]] } },
      { id: 'pr10', t: 'Die Wache am Waldrand', d: 'Sprich mit Wim, der einzigen Wache des Dorfs.', s: { talk: 'wim' }, r: { xp: 10 } },
      { id: 'pr11', t: 'Unruhe am Waldrand', d: 'Besiege 3 Wesen am Waldrand. Tipp: Ausweichen (Sprint) rettet Leben.', s: { kill: 'any', n: 3 }, r: { xp: 60, coins: 20 } },
      { id: 'pr12', t: 'Wims Dank', d: 'Sag Wim, dass der Waldrand wieder sicher ist.', s: { talk: 'wim' }, r: { xp: 20 } },
      { id: 'pr13', t: 'Lio will dir was zeigen', d: 'Lio, Ansels Enkel, sucht dich schon den ganzen Tag.', s: { talk: 'lio' }, r: { xp: 10 } },
      { id: 'pr14', t: 'Der Farbfleck', d: 'Folge Lio an den Ort, an dem man dich gefunden hat.', s: { scene: 1 }, r: { xp: 60 } },
      { id: 'pr15', t: 'Das Lied am Herzstein', d: 'Am Abend singt das Dorf am Herzstein auf dem Dorfplatz.', s: { scene: 1 }, r: { xp: 20 } },
      { id: 'pr16', t: 'Kiro', d: 'Ein Junge saugt die Farbe aus dem Herzstein. Halte ihn auf!', s: { kill: 'kiro1', n: 1 }, r: { xp: 120, coins: 30 } },
      { id: 'pr17', t: 'Die Nacht bei Ansel', d: 'Ansel will mit dir reden.', s: { talk: 'ansel' }, r: { xp: 80, coins: 40 } },
    ] },
  // Akt I (akt1.js): Orte werden in der Welt gesucht (Uferweiler, Stadt, Gruft, Hainherz); {stadt} und {richtung} ersetzt akt1.js im Text
  { n: 'Akt I', t: 'Erste Farben', d: 'Pips fliegt voraus, dem Wasser entgegen. Irgendwo dort liegt der Uferweiler – und ein See, der seine Farbe verliert.',
    q: [
      { id: 'a1', t: 'Der Weg zum Uferweiler', d: 'Pips weiß den Weg: Folge ihm zum Uferweiler.', s: { scene: 1 }, r: { xp: 80 } },
      { id: 'a2', t: 'Der Seestein', d: 'Mira will dir etwas am Ufer zeigen.', s: { talk: 'mira' }, r: { xp: 30 } },
      { id: 'a3', t: 'Der alte Jost', d: 'Frag die Leute im Uferweiler, was sie nachts gesehen haben. Der alte Jost sitzt am Wasser.', s: { talk: 'jost' }, r: { xp: 30 } },
      { id: 'a4', t: 'Nele und das graue Band', d: 'Die kleine Nele soll etwas gesehen haben.', s: { talk: 'nele' }, r: { xp: 30 } },
      { id: 'a5', t: 'Die Nachtwache', d: 'Erzähl Mira, was du gehört hast. Dann legt ihr euch auf die Lauer.', s: { talk: 'mira' }, r: { xp: 40 } },
      { id: 'a6', t: 'Graue Kutten', d: 'Vertreibe die Kultisten vom Seestein (3).', s: { kill: 'cultist', n: 3 }, r: { xp: 120, coins: 30 } },
      { id: 'a7', t: 'Farbe im See', d: 'Geh zurück zum Seestein.', s: { scene: 1 }, r: { xp: 150 } },
      { id: 'a8', t: 'Die Stadt der Brote', d: 'Die Kutten flohen nach {stadt}. Mira will hinterher.', s: { scene: 1 }, r: { xp: 100 } },
      { id: 'a9', t: 'Der Spötter', d: 'Sprich mit dem Sänger auf dem Markt.', s: { talk: 'volt' }, r: { xp: 40 } },
      { id: 'a10', t: 'Eine Nacht in {stadt}', d: 'Mira will über Nacht bleiben und sehen, wer dem Sänger zuhört.', s: { scene: 1 }, r: { xp: 40 } },
      { id: 'a11', t: 'Die alte Gruft', d: 'Volt wurde zur alten Gruft gebracht ({richtung} der Stadt). Steig hinab.', s: { scene: 1 }, r: { xp: 120 } },
      { id: 'a12', t: 'Der Gefangene', d: 'Tief in der Gruft: Besiege ihren Wächter und befreie Volt.', s: { free: 'volt' }, r: { xp: 400, coins: 80 } },
      { id: 'a13', t: 'Kupfer für die Reise', d: 'Volt sagt: Gegen einen Baumriesen hilft kein Holz. Sammle 5 Rohkupfer (Steinspitzhacke, Höhlenwände).', s: { get: 'raw_copper', n: 5 }, r: { xp: 100 } },
      { id: 'a14', t: 'Schmelzfeuer', d: 'Baue einen Ofen und schmelze 3 Kupferbarren.', s: { get: 'copper_ingot', n: 3 }, r: { xp: 120 } },
      { id: 'a15', t: 'Kupferklinge', d: 'Stelle ein Werkzeug oder eine Waffe der Kupferstufe her.', s: { tier: 'any', n: 3 }, r: { xp: 150, coins: 60 } },
      { id: 'a16', t: 'Der leere Hain', d: 'Im Wald soll ein Dorf leer stehen. Nur ein Mädchen mit einer Schleuder ist geblieben.', s: { scene: 1 }, r: { xp: 150 } },
      { id: 'a17', t: 'Die Runen der Wurzel', d: 'Löse das Rätsel im Vorhof der Hainherr-Wurzel. Der Monolith in der Mitte verrät die Reihenfolge.', s: { scene: 1 }, r: { xp: 160 } },
      { id: 'a18', t: 'Der Waldhüter', d: 'Betritt den Innenhof. Zerschlag das Schwarz im Waldhüter – nicht den Waldhüter.', s: { scene: 1 }, r: { xp: 300 } },
      { id: 'a19', t: 'Das Hainherz', d: 'Berühre das Herz und heile es.', s: { scene: 1 }, r: { xp: 300 } },
      { id: 'a20', t: 'Post aus dem Lichtungshain', d: 'Pips ist wieder da.', s: { scene: 1 }, r: { xp: 100, coins: 100 } },
    ] },
  // Akt II (js/akt2.js): Titel und Texte der Herz-Schritte füllt akt2.js je nach Wahl; hier stehen nur Platzhalter und Belohnungen.
  ...[1, 2, 3].map(c => ({ n: 'Akt II · Kapitel ' + c, t: ['Die Wege des Bildes', 'Kälte und Gezeiten', 'Die Stimmen unter der Rinde'][c - 1],
    d: ['Sechs Urherzen, drei Wege, und der Kult ist überall zuerst, wo ihr nicht seid. Wohin zuerst?', 'Was ihr liegen lassen musstet, hat der Kult geholt. Im Norden friert ein Fest, an der Küste flackert ein Leuchtturm.', 'Die Toten flüstern unter einem Baum, und ein Prophet spricht in der größten Stadt. Beides will gehört werden.'][c - 1],
    q: [
      { id: 'w' + c + 'a', t: 'Der nächste Weg', d: 'Wählt, wohin es geht.', s: { scene: 1 }, r: { xp: 60 } },
      ...['b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'].map(k => ({ id: 'w' + c + k, t: 'Ein Herz', d: '…', s: { scene: 1 }, r: { xp: { b: 120, c: 200, d: 380, e: 300, f: 60, g: 140, h: 220, i: 360, j: 420, k: 340 }[k] * (1 + c * 0.35) | 0, coins: { e: 120, k: 160 }[k] } })),
      ...GEF[c],
      ...(c === 1 ? [{ id: 'w1l', t: 'Post aus dem Lichtungshain', d: 'Pips bringt einen Brief.', s: { scene: 1 }, r: { xp: 100 } }, { id: 'w1m', t: 'Der nette Nachbar', d: 'Geh in die nächste Stadt und sieh nach, was die Leute über dich erzählen.', s: { scene: 1 }, r: { xp: 200 } }]
        : c === 2 ? [{ id: 'w2l', t: 'Eine Nacht im Lager', d: 'Rastet. Brix schläft unruhig.', s: { scene: 1 }, r: { xp: 150 } }, { id: 'w2m', t: 'Das Zeichen des Fremden', d: 'In der nächsten Stadt predigt jemand. Geh hin.', s: { scene: 1 }, r: { xp: 250 } }]
        : [{ id: 'w3l', t: 'Pips ohne Brief', d: 'Pips kommt zurück.', s: { scene: 1 }, r: { xp: 100 } }, { id: 'w3m', t: 'Die Wahrheit als Waffe', d: 'Der Prophet spricht in der größten Stadt der Gegend. Geh hin und hör zu.', s: { scene: 1 }, r: { xp: 600, coins: 300 } }]),
    ] })),
  // Akt III (js/akt3.js, 12.12.2026): ersetzt die alten Kapitel IV und V. Ortsangaben in den Texten füllt akt3.js.
  { n: 'Akt III · Kapitel 1', t: 'Allein', d: 'Die Gefährten sind fort. Auf den Marktplätzen hängt dein Gesicht mit einem roten Kreuz darüber. Und der Riss im Himmel wird breiter.',
    q: [
      { id: 'b1', t: 'Allein', d: 'Brix wacht auf. Allein.', s: { scene: 1 }, r: { xp: 200 } },
      { id: 'b2', t: 'Farbdieb', d: 'Geh in die nächste Siedlung. Du brauchst Brot.', s: { scene: 1 }, r: { xp: 300 } },
      { id: 'b3', t: 'Die Grauen Jäger', d: 'Die Jäger des Propheten wollen dich ins Netz holen. Wehr dich (3).', s: { kill: 'greyhunter', n: 3 }, r: { xp: 600, coins: 150 } },
      { id: 'b4', t: 'Nach Hause', d: 'Zurück in den Lichtungshain.', s: { scene: 1 }, r: { xp: 300 } },
      { id: 'b5', t: 'Ein versiegelter Brief', d: 'Pips ist wieder da.', s: { scene: 1 }, r: { xp: 300 } },
    ] },
  { n: 'Akt III · Kapitel 2', t: 'Die Gefährten', d: 'Zu viel trägt man besser zu viert. Mira, Volt und Fern sind nicht verschwunden – nur allein.',
    q: [
      { id: 'b6', t: 'Die Gefährten', d: 'Finde Mira, Volt und Fern. Die Reihenfolge ist deine.', s: { scene: 1 }, r: { xp: 1600, coins: 400 } },
      { id: 'b7', t: 'Ein Feuer für vier', d: 'Rastet. Zum ersten Mal wieder zusammen.', s: { scene: 1 }, r: { xp: 300 } },
    ] },
  { n: 'Akt III · Kapitel 3', t: 'Die sich erinnern', d: 'Nicht alle glauben dem Propheten. Wer euch gesehen hat, nicht nur gehört, weiß vielleicht, wo der Kult sein Fest feiert.',
    q: [
      { id: 'b8', t: 'Die sich erinnern', d: 'Besucht die Menschen eurer Reisen.', s: { scene: 1 }, r: { xp: 1500, coins: 500 } },
      { id: 'b9', t: 'Wo die beiden fielen', d: 'Rastet und legt die Stücke zusammen.', s: { scene: 1 }, r: { xp: 400 } },
    ] },
  { n: 'Akt III · Kapitel 4', t: 'Die Übermalung', d: 'Der Kult will nicht zerstören. Er will neu malen. Auf dem Schlachtfeld der Götter wartet das Fest der Übermalung.',
    q: [
      { id: 'u1', t: 'Das Schlachtfeld', d: 'Dort, wo die beiden fielen.', s: { scene: 1 }, r: { xp: 500 } },
      { id: 'u2', t: 'Feuer und Wasser', d: 'Löse das Rätsel im Vorhof der Glutschmiede. Feuer und Wasser müssen zusammen arbeiten.', s: { scene: 1 }, r: { xp: 700 } },
      { id: 'u3', t: 'Der Glutwurm', d: 'Betritt den Innenhof. Etwas frisst die Reste des Krieges.', s: { scene: 1 }, r: { xp: 1200 } },
      { id: 'u4', t: 'Das Glutherz', d: 'Berühre das Herz und heile es.', s: { scene: 1 }, r: { xp: 900, coins: 400 } },
      { id: 'u5', t: 'Die Kultfestung', d: 'Hinter dem Schlachtfeld steht die Festung des Kults.', s: { scene: 1 }, r: { xp: 500 } },
      { id: 'u6', t: 'Die Wachen des Propheten', d: 'Durch die Bresche in den Vorhof. Vertreibt die Wachen (4).', s: { kill: 'cultist', n: 4 }, r: { xp: 900 } },
      // Kultfestung als Dungeon (js/festung.js, Paket 6, 13.12.2026): Zellenhof, Götterskelett, drei Pumpen, Thronsaal im Schädel
      { id: 'kf1', t: 'Die Zellen', d: 'Im Zellenhof sitzen Gefangene. Der Kerkermeister hat die Schlüssel.', s: { scene: 1 }, r: { xp: 1000, coins: 300 } },
      { id: 'kf2', t: 'Hinab in die Knochen', d: 'Im Schädelhof führt eine Wirbeltreppe hinab.', s: { scene: 1 }, r: { xp: 500 } },
      { id: 'kf3', t: 'Die drei Pumpen', d: 'Lenkt die gestohlene Farbe um. Nicht zum Schädel.', s: { scene: 1 }, r: { xp: 1500, coins: 400 } },
      { id: 'kf4', t: 'Der Thron im Schädel', d: 'Am Ende der Wirbelsäule liegt der Schädel des Feuergotts.', s: { scene: 1 }, r: { xp: 800 } },
      { id: 'u7', t: 'Kiro', d: 'Kiro stellt sich ein letztes Mal.', s: { scene: 1 }, r: { xp: 1800, coins: 500 } },
      { id: 'u8', t: 'Das Fest der Übermalung', d: 'Das Ritual beginnt.', s: { scene: 1 }, r: { xp: 600 } },
      { id: 'u9', t: 'Die Trauer', d: 'Brix erinnert sich.', s: { scene: 1 }, r: { xp: 600 } },
      { id: 'u10', t: 'Der Pinsel', d: 'Neben Kiro liegt ein Pinsel.', s: { scene: 1 }, r: { xp: 600 } },
      { id: 'u11', t: 'Der Übermaler', d: 'Cydan. Ein letztes Mal.', s: { scene: 1 }, r: { xp: 5000, coins: 2000 } },
    ] },
  { n: 'Epilog', t: 'Farbe', d: 'Die Farbe kommt zurück, Region für Region. Ein paar Versprechen sind noch offen.',
    q: [
      { id: 'x1', t: 'Farbe', d: 'Die Welt atmet auf.', s: { scene: 1 }, r: { xp: 500 } },
      { id: 'x2', t: 'Am See', d: 'Bringt Taro nach Hause, an den See im Uferweiler.', s: { scene: 1 }, r: { xp: 500 } },
      { id: 'x3', t: 'Das Blütenfest', d: 'Volt hat etwas versprochen. Zur Blütenorgel.', s: { scene: 1 }, r: { xp: 500 } },
      { id: 'x4', t: 'Willkommen zu Hause', d: 'Einer wartet noch am Waldrand des Lichtungshains, dort, wo alles begann.', s: { scene: 1 }, r: { xp: 2000, coins: 1000 } },
    ] },
  { n: 'Nachspiel', t: 'Jenseits des Rahmens', d: 'Die Welt ist frei. Fast. Eine Pfütze kräuselt sich ohne Wind, und die Dimensionen stehen offen: Sterne, Fluten, Glut und Skizze.',
    q: [
      // Paket 8 „Spuren des Fremden“ (js/nachspiel.js, 17.12.2026): ≈ 45 Minuten, endet offen
      { id: 'n1', t: 'Ein Morgen danach', d: 'Der erste Morgen ohne Auftrag. Fern ist schon wach.', s: { scene: 1 }, r: { xp: 300 } },
      { id: 'n2', t: 'Die Salzpfütze', d: 'Zurück aufs Schlachtfeld im Basaltland. Zur Pfütze, die sich ohne Wind bewegt.', s: { scene: 1 }, r: { xp: 800 } },
      { id: 'n3', t: 'Der Strich am Rand', d: 'Folgt der schwarzen Linie, dahin, wo die Welt nur vorgezeichnet ist.', s: { scene: 1 }, r: { xp: 1200, coins: 300 } },
      { id: 'n4', t: 'Zeichen jenseits des Rahmens', d: 'Geht durch ein Dimensionstor. Der Fremde hat Zeichen hinterlassen.', s: { scene: 1 }, r: { xp: 1500, coins: 400 } },
      { id: 'n5', t: 'Ein letzter Brief', d: 'Pips ist unterwegs.', s: { scene: 1 }, r: { xp: 1000 } },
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
// Namen passend zur Figur (19.12.2026): je Volk Frauen-, Männer- und Kindernamen
const NAMESG = {
  meadowfolk: { f: ['Hilde', 'Lotte', 'Mette', 'Ida', 'Fenna', 'Greta', 'Liesel', 'Rieke', 'Elske', 'Frieda', 'Marte', 'Anni', 'Wilma', 'Hedda', 'Gesa', 'Thea', 'Imke', 'Berta'],
    m: ['Bram', 'Jorin', 'Kasimir', 'Wendel', 'Hannes', 'Konrad', 'Till', 'Mats', 'Ole', 'Jasper', 'Ludwig', 'Henner', 'Arvid', 'Fritz', 'Gerold', 'Bertram', 'Hinnerk', 'Eike'],
    kf: ['Lina', 'Pia', 'Ella', 'Mia', 'Fine', 'Ronja'], km: ['Lio', 'Tobi', 'Paul', 'Jonte', 'Bennet', 'Fiete'] },
  nomads: { f: ['Sahar', 'Yara', 'Nour', 'Leyla', 'Amira', 'Dalia', 'Samira', 'Zaynab'], m: ['Kemal', 'Idris', 'Zafir', 'Tarek', 'Rami', 'Nadir', 'Selim', 'Malik'], kf: ['Lulu', 'Rana'], km: ['Ali', 'Omid'] },
  frost: { f: ['Sigrun', 'Runa', 'Ylva', 'Inga', 'Solveig', 'Astrid', 'Hedda'], m: ['Eirik', 'Halvar', 'Torvald', 'Bjarne', 'Leif', 'Gunnar', 'Ragnar'], kf: ['Liv', 'Elin'], km: ['Sven', 'Oskar'] },
  woodfolk: { f: ['Liane', 'Ranka', 'Moosa', 'Birka', 'Farna', 'Wika'], m: ['Moosbart', 'Farnwin', 'Tauber', 'Knorz', 'Wurzel', 'Asto'], kf: ['Pilzi', 'Beeri'], km: ['Zweigl', 'Knopf'] },
  clockwork: { f: ['Ottilie', 'Klara Kolben', 'Emmi', 'Adele', 'Henriette', 'Luise'], m: ['Meister Zahnrad', 'Gustav', 'Ferdinand', 'Bolzer', 'Anton', 'Viktor'], kf: ['Fanny', 'Lotti'], km: ['Fritzchen', 'Mux'] },
  painters: { f: ['Lasura', 'Zinna', 'Aquarella', 'Indi', 'Sepia', 'Rosa'], m: ['Ocker', 'Pinselbert', 'Kobalt', 'Umbra', 'Krapp', 'Vermilio'], kf: ['Tupfi', 'Pastella'], km: ['Klecks', 'Krümel'] },
  stars: { f: ['Schwester Lumen', 'Astra', 'Selene', 'Vega', 'Lyra'], m: ['Bruder Nox', 'Orion', 'Castor', 'Altair', 'Rigel'], kf: ['Stella'], km: ['Pollux'] },
};
export function npcNameG(civ, seed, g, kid) { const N = NAMESG[civ] || NAMESG.meadowfolk, a = (kid ? N['k' + g] : N[g]) || N[g] || NAMESG.meadowfolk[g]; return a[seed % a.length]; }
const ROLEF = { elder: 'Älteste', smith: 'Schmiedin', baker: 'Bäckerin', trader: 'Händlerin', farmer: 'Bäuerin', scholar: 'Gelehrte', guard: 'Wache', seer: 'Seherin', fisher: 'Fischerin', alchemist: 'Alchemistin', foreman: 'Vorarbeiterin', kid: 'Kind', knight: 'Ritterin', nomad: 'Nomadin', hunter: 'Jägerin', priestess: 'Priesterin', villager: 'Bewohnerin' };
const ROLEM = { elder: 'Ältester', smith: 'Schmied', baker: 'Bäcker', trader: 'Händler', farmer: 'Bauer', scholar: 'Gelehrter', guard: 'Wache', seer: 'Seher', fisher: 'Fischer', alchemist: 'Alchemist', foreman: 'Vorarbeiter', kid: 'Kind', knight: 'Ritter', nomad: 'Nomade', hunter: 'Jäger', priestess: 'Priester', villager: 'Bewohner' };
export const roleName = npc => (npc.kid ? 'Kind' : (npc.g === 'f' ? ROLEF : npc.g === 'm' ? ROLEM : ROLE)[npc.role]) || ROLE[npc.role] || '';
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
