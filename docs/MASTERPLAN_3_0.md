# BlockCraft: A Pocket Adventure – Masterplan 3.0 „Eine Welt, die lebt“

Stand 12.12.2026. Grundlage sind der Auftrag der Person (`docs/AUFTRAG_GRUNDUEBERARBEITUNG.md`), der Pocket-Code und das große BlockCraft als Referenz.
Abgestimmt wird auf der Konzeptseite `tools/pocket_ueberarbeitung_konzept.html`: je Punkt ✓ Gut / ~ Ändern / ✗ Nicht gut, wo es Varianten gibt A/B/C, dazu eine Anmerkung.
**Bis zur Abstimmung wird am Spiel nichts geändert.** Danach steht hier, was gewählt wurde, und der Plan gilt.

---

## 1. Ehrlicher Befund (was der Code zeigt)

| Bereich | Heute in Pocket | Warum es sich leer oder gleich anfühlt |
|---|---|---|
| Biome | 21 Biome in `landscape.js` `BIO`, alle mit **derselben Schablone**: Bäume, Rand, Unterwuchs, Blumen, Steine, Dichte | Jedes Biom ist dieselbe Mischung mit anderen Namen. Es gibt keine eigene Geländeform, keine eigene Mechanik und keinen eigenen Klang. Genau das ist „andere Grasfarbe, andere Bäume“. |
| Übergänge | weiche Bodenränder (gut), Bodensaum | Die Pflanzenwelt wechselt trotzdem auf einer Linie. Arten für Übergänge (Waldsaum, Bruchwald, Dornbusch) gibt es nicht. |
| Gelände | Höhenstufen mit Klippen, Flüsse, Seen, Gebirge | Alles entsteht aus einem Rauschfeld. Kein Ort hat eine Ursache, darum hat keiner Wiedererkennungswert. Es gibt keine Regionen mit Namen. |
| Höhlen | 5 Tiefenstufen (`DEPTH`), 5 Höhlenarten (Felshöhle, Moosgrotte, Kristallgrotte, Frostkluft, Pilzkammern), Graben = eine Ebene tiefer | Die Höhlenart hängt nicht vom Land darüber ab. Alle Räume sind etwa gleich groß, es gibt keine Riesenhallen und keine Blicke in die Tiefe. Im großen Spiel gibt es dagegen **88 Höhlenarten in 12 Familien**. |
| Dimensionen | ein gemeinsamer Generator `genDim` mit einer Tabelle (`DIMS`): Land, Rand, Deko, Gegner, Boss | Das ist eine Oberwelt mit anderer Farbe. Außer dem Ausmalen im Skizzenreich gibt es keine Weltregel und keine eigenen Ressourcen. Ihre Rätsel sind die der Oberwelt. |
| Rätsel | 8 Arten; Lösung steht oft daneben; Bauwerke aus normalen Blöcken | Man kann sich zum Schatz graben, weil die Mauern abbaubar sind. Viele Arten lassen sich mit Laufen statt Denken lösen. |
| Dungeons | `dungeons.js`: guter Schlüssel-Schloss-Graph, aber Raumplätze im **5×5-Raster à 13 Felder** | Die Raumplätze sind ein Raster, also werden die Räume viereckig. Das ist die Ursache für die Kritik „nur viereckige Räume“. |
| NPCs | `story.js`: **3 Sätze je Volk und 1 Satz je Rolle**, danach ein Menü (Handeln / Aufträge / Über dein Volk) | Eine Figur ist nur Name + Rolle. Es gibt keine Eigenschaften, keine Erinnerung an den Spieler, keinen Tagesablauf und keine Gespräche ohne Zweck. Aufträge sind „töte n / bring n / löse 1“. |
| Bosse | 12 Bosse in `bosses.js`, alle ziehen aus **etwa 20 gemeinsamen Angriffen** (slam, rocks, quake, cross, rain, spiral, nova, summon …) | Bosse unterscheiden sich nur in Optik und Reihenfolge. Ihre Arenen tun nichts, und es gibt keinen Auftritt. |

Was gut ist und bleibt: die Städte (Stadtplaner, Dächer, Etagen), weiche Böden, Cel-Shading, der Dungeon-Graph als Idee, die Heldensprites, die Biom-Herzen, Zwiel und die Tier-Mechaniken.

## 2. Was das große BlockCraft besonders macht (und was davon nach Pocket gehört)

1. **Jedes System hat Familien und Ursachen.** Höhlen gehören zu Familien und hängen von Biom und Tiefe ab. Berge gehören zu Bergtypen mit Kontext. Küsten haben Typen, Flüsse laufen bergab, und das Klima ordnet die Biome (`ctFit`).
2. **Ein Biom ist ein ganzes Paket:** eigene Blöcke, Gelände, Bewuchs, Fundorte, Bauwerke, Teilchen, Klang, Wetter, Licht und eine kleine Mechanik (Dschungel: Fallen und Klettern; Basalt: Geysir-Aufzüge; Wiese: Beete und Pusteblumen).
3. **Stumme Geschichten** (D4): kleine Szenen ohne Text, die man einfach findet.
4. **Rätsel mit Generator und Prüfstand.** Die Sonnenwarte erzeugt Lichträtsel und verwirft zu leichte, beim Frostiglu muss genau eine Anordnung passen. Bauwerksteile sind unzerstörbar (`scLock`).
5. **Dimensionen mit Weltregel.** Im Wasserreich ändern die Gezeiten die Karte. Dazu kommen 4 Großräume mit eigener Farbfamilie, Quellschreine, Grotten und das Herz der Tiefe.
6. **Bosse als eigene Wesen.** „Das Erste Wort“ hat eigene Zustände (Salve, Wort, Hall, Sog, Biss, Regen, Zorn) und eigene Grafik nach dem Boss-Rezept.
7. **Arbeitsweise:** Konzeptblatt → Abstimmung → Musterbogen → Einbau → Prüfstand → Vorher/Nachher.

Nicht übernommen wird, was nur in 3D Sinn ergibt: Fernsicht, Licht-Shader, Blockstapel.

## 3. Leitbild

**„Jeder Ort hat einen Grund.“** Nichts steht da, weil ein Würfel es wollte. Jeder Ort steht da, weil Gelände, Wasser, Klima, Tiere, Menschen oder die Geschichte der Welt ihn dorthin gebracht haben. Daraus folgen drei Säulen:

1. **Zusammenhang:** Die Welt wird als Kette erzeugt: Gestein → Relief → Wasser → Klima → Boden → Pflanzen → Tiere → Menschen → Geschichte. Jede Stufe liest die vorige.
2. **Eigenheit:** Jedes Biom, jede Höhlenfamilie, jede Dimension und jeder Boss hat einen **Steckbrief** mit einer Signatur, die es nur dort gibt.
3. **Entdecken ohne Belohnungszwang:** Kleine Szenen, Ausblicke, Gespräche und Seltsames, die man einfach findet. Nicht alles gibt Münzen.

Prüfbare Messgrößen, damit „lebendig“ nicht nur ein Gefühl bleibt:
- **Leere-Wert:** Anteil der Bildschirme (ein Bildschirm entspricht 24×14 Feldern), auf denen nichts Bemerkenswertes steht. Bemerkenswert heißt: eine Landform, eine Signaturpflanze, eine Szene, ein Tier mit Verhalten oder ein Bauwerk. Ziel: unter 15 %.
- **Vielfalt je Bildschirm:** Zahl verschiedener Pflanzen- und Objektarten.
- **Übergangsbreite:** Zahl der Felder, über die ein Biom ins nächste übergeht.
- **Wiedererkennung:** Jede benannte Region hat mindestens eine Form, die es im Umkreis von 2 km nur einmal gibt.

## 4. Die Bereiche – Konzepte mit Varianten

Jeder Punkt hat eine ID wie auf der Konzeptseite. Bei jedem steht eine Empfehlung **und** eine Selbstkritik.

### W · Weltgenerierung & Landschaft
- **W1 Generierungsprinzip.**
  - A: Die Rauschfelder verfeinern.
  - **B: Kausalkette mit Großregionen.** Je 512er-Zelle eine benannte Landschaft (z. B. „Die Sieben Seen“, „Schartenkamm“, „Rotes Tafelland“), die Relief, Wasser und Klima vorgibt.
  - C: Handgebaute Regionsvorlagen einstempeln.
  - Empfehlung B. *Selbstkritik:* Das ist der größte Umbau. Die Regionsdaten müssen einmal je Zelle berechnet und gecacht werden, sonst wird der Chunk langsam. C wäre schöner im Einzelfall, wiederholt sich aber nach wenigen Stunden.
- **W2 Landformen-Katalog (2D-tauglich):**
  - Schluchten, Tafelberge mit Felsstufen, Karst mit Dolinen, Seenplatten.
  - Mäander mit Altarmen, Deltas, Buchten, Wasserfallstufen.
  - Hochmoor, Felsbögen, Findlingsfelder, Geröllfächer unter Klippen, Terrassenhänge.
  - Kraterseen, Dünenfelder mit Windrichtung, Inseln im See, Halbinseln.
  - Jede Form hat eine Ursache in W1 (Geröll nur unter Klippen, Deltas nur an Mündungen).
- **W3 Übergänge.**
  - A: breite Mischzonen.
  - B: eigene Übergangsbiome (wie Buschland, Mischwald, Geröllland im großen Spiel).
  - **C: beides.** Eine Mischzone mit Saumarten, und wo das Klima echt dazwischen liegt, ein eigenes Übergangsbiom.
  - Empfehlung C.
- **W4 Regionen erkennen:**
  - Regionsnamen beim Betreten und auf der Karte.
  - Ein Natur-Wahrzeichen je Region (einsamer Riesenbaum, roter Felsturm, Zwillingssee).
  - **Aussichtspunkte:** Dort setzt sich der Held hin, die Kamera zoomt weit heraus, und die Umgebung wird auf der Karte sichtbar. So wird „stehen bleiben, weil es schön ist“ zu einer Mechanik.
- **W5 Wetter & Tageslauf in der Welt** (ohne Bildschirm-Filter):
  - Regen mit Pfützen und nassem Boden, Morgennebel in Tälern, Gewitter, Schnee bleibt liegen, Sandsturm.
  - Tiere und Bewohner reagieren darauf.

### B · Biom-Identität
- **B1 Steckbrief je Biom**, verbindlich, alle Felder ausgefüllt:
  - Boden-Mosaik nach Nässe und Steilheit (3–5 Böden).
  - 5 Vegetationsschichten: Kronen, Strauch, Kraut, Boden, Moos/Totholz.
  - Signaturpflanze und Signaturgelände.
  - Tiere und ihr Verhalten, Klang, Licht.
  - **eine kleine Mechanik** und **eine Eigenheit** (Detail, das nur dort vorkommt).
- **B2 Zahl der Biome.**
  - **A: zusammenlegen auf ~14 starke Biome mit je 2–4 Gesichtern.** Beispiele: Eiche + Birke → „Laubwald“ mit Gesichtern; Blütenfeld + Kirsch- + Glyzinienhain → „Blütenland“.
  - B: alle 21 vertiefen.
  - C: 21 behalten und Gesichter ergänzen.
  - Empfehlung A. *Selbstkritik:* Weniger Namen wirkt erst wie ein Verlust. Aber 21 Biome in voller Tiefe sind auch ein Kunstaufwand, den ich nicht in guter Qualität schaffe. Die Gesichter halten die Vielfalt.
- **B3 Mechanik je Biom (Beispiele):**
  - Sumpf: Schlamm bremst, Stege und Irrlichter, die zu Funden führen.
  - Schnee: Fußspuren (auch die von Tieren, zum Verfolgen), Eis rutscht.
  - Wüste: Spuren verwehen, Dünen verdecken und enthüllen Ruinen über Tage.
  - Dschungel: hohes Gras versteckt Tiere und Gegner, Lianen über Schluchten.
  - Herbstwald: Laubhaufen, in denen etwas raschelt.
  - Taiga: Ameisenhügel, Flechtenbärte, Elchwechsel.
  - Basalt: warme Quellen heilen, Asche fällt.
  - Pilzwald: Sporenwolken leuchten nachts und zeigen Wege.
- **B4 Kunst:** Böden bleiben BlockCraft-16er. Neue Pflanzen werden von Hand gepixelt, **erst als Musterbogen je Biom**, mit Varianten nebeneinander.

### H · Höhlen & Unterwelt
- **H1 Höhlenfamilien folgen dem Land darüber.**
  - Unter der Wüste: Sandstein, Oase, Fossilien.
  - Unter dem Schnee: Eis, Gletscher, Frostpilze.
  - Unter dem Sumpf: Wurzeln, Wasser, Schilf.
  - Unter dem Mystischen Wald: Regenbogen-Familie (Zeitwasser, Farbnebel, Schwebesteine), nach dem großen Spiel.
  - Vorbild sind die 12 Familien des großen Spiels, ausgewählt für 2D (etwa 24 Höhlenarten).
- **H2 Tiefe verändert die Welt.** 5 Bänder mit eigenem Gestein, Licht, Klang, Wasser oder Lava, Leben und Erzen. Der Übergang zwischen den Bändern wird spürbar (Ton, Hall, Dunst).
- **H3 Größenklassen:** Spalt, Gang, Kammer, Halle und **Kaverne** (150+ Felder, mit eigener Innenlandschaft: See mit Inseln, Pilzwald, Kristallschlucht).
- **H4 Blick in die Tiefe.** Schächte und Abgründe zeigen die Ebene darunter abgedunkelt, wie es die Obergeschosse schon tun. Dazu Lichtschächte von oben und Wasserfälle in die nächste Ebene. So nimmt man die Größe wahr.
- **H5 Abstieg.**
  - A: Graben wie heute.
  - **B: natürliche Abstiege** (Schächte, Wendelrampen, Einsturztrichter, Wurzelrutschen, Flussläufe). Graben bleibt möglich, wird aber nach unten teurer.
  - Empfehlung B.
- **H6 Leben unten:**
  - Höhlenökologie: Pilze ernähren Tiere, Fledermauskolonien, Sinter an Wasser.
  - Verlassene Minen mit Loren und Gleisen.
  - Ein unterirdischer Ort je Großregion, z. B. ein Lager der alten Bergleute oder ein versunkener Schrein.

### D · Dimensionen
Jede Dimension bekommt **eine Weltregel**, die das Bewegen und Denken ändert, dazu eigene Ressourcen, Strukturen, Wesen, Klang und **Geheimnisse in drei Schichten** (erste Stunde, fünfte Stunde, zwanzigste Stunde).
- **D1 Flutenreich** (nach dem Wasserreich): Gezeiten verändern die Karte, dazu 4 Großräume, Quellschreine, Grotten und das Herz der Tiefe. Das Konzept steht in `docs/DIMENSIONEN_KONZEPT.md`, dort warten 4 Entscheidungen.
- **D2 Glutreich:** „Die Erde fließt.“
  - Lavaströme erstarren im Takt zu Krusten-Brücken und schmelzen wieder.
  - Geysir-Aufzüge; Asche deckt Wege zu und legt sie frei.
  - Glutschmieden; Ressource Glutglas.
- **D3 Skizzenreich:** „Was gemalt wird, ist wirklich.“
  - Die Werkstatt des ersten Gottes (Lore nur andeuten).
  - Farben aus den Biom-Herzen werden zu Werkzeugen: Brücken malen, Wasser malen.
  - Radier-Wesen löschen Wege.
  - Skizzen früherer Welten als Geheimnis.
- **D4 Sternenmeer:** „Licht ist Weg.“
  - Inseln im Sternen-Schwarz; verbundene Sternbilder werden zu begehbaren Lichtbrücken.
  - Sternbilder drehen sich mit der Zeit; Meteore schlagen ein und hinterlassen Fundkrater.
- **D5 Reihenfolge.**
  - **A: eine nach der anderen, Flutenreich zuerst.**
  - B: alle vier gleichzeitig grob, dann verfeinern.
  - Empfehlung A. Die Rätsel-Technik aus R wird hier wieder gebraucht.

### R · Rätsel
- **R1 Regeln für alle Rätsel:**
  1. Bauwerke sind unzerstörbar, kein Graben und kein Herumlaufen.
  2. Die Belohnung ist erst nach dem Lösen sichtbar oder erreichbar.
  3. Jede Lösung wird von einem Löser geprüft: lösbar, nicht zu leicht, möglichst eindeutig.
  4. Kein Schild verrät die Lösung.
- **R2 Lernen → Anwenden → Kombinieren:**
  - Jede Mechanik wird in einem sicheren ersten Raum gezeigt, ohne Text.
  - Danach folgen Abwandlungen, dann Kombinationen mit anderen Mechaniken.
  - So machen es gute Rätselspiele.
- **R3 Hinweise in der Welt:**
  - Wandbilder, Inschriften in einer lernbaren Zeichenschrift, Schatten zur Tageszeit, Glockenklang.
  - Sternbilder am Nachthimmel, Spuren und Verfall.
  - Der Hinweis liegt in einem anderen Raum als das Rätsel.
- **R4 Familien, die in 3/4-Sicht gut funktionieren:**
  - Licht und Spiegel (wie die Sonnenwarte), Schieben, Wasserfluss und Schleusen, Zahnräder.
  - Klang und Melodie (hören statt lesen), Sternbild, Schatten, **Farbmischung** (passt zur Weltlegende).
  - Gewicht, Eis-Rutschen, Spiegelwesen, Wandbilder in die richtige Reihenfolge bringen.
- **R5 Herstellung.**
  - A: handgebaute Rätsel-Bibliothek.
  - B: alles erzeugt.
  - **C: Mischung.** Erzeugte Rätsel aus Bausteinen mit Löser, dazu handgebaute Schlüsselrätsel für Dungeons und Dimensionen.
  - Empfehlung C.

### S · Strukturen & Dungeons (gegen „viereckig“)
- **S1 Architektur-Grammatik statt Raster.**
  - Raumformen: rund, oval, achteckig, L, Kreuz, Apsis, Halbkreis, Terrassen, natürliche Höhlenform.
  - Räume werden als Formen frei gelegt, nicht in Rasterplätze.
  - Gänge dürfen sich krümmen, verzweigen, steigen und fallen.
  - Höhenstufen in Räumen: Galerie, versenkter Hof, Balkon über der Halle (mit den Etagen-Ebenen), Brücken über Abgründe, Wasser durch Räume.
- **S2 Bauweise.**
  - **A: Graph + freie Raumformen.**
  - B: handgebaute Raummodule kombinieren.
  - **C: natürlicher Fels als Grundlage, gebaute Teile darin.**
  - Empfehlung: A für gebaute Anlagen (Grabkammer, Tempel, Uhrwerk), C für gewachsene (Wurzelgruft, Kristallmine).
- **S3 Geschichte je Dungeon.** Erzeugt werden Erbauer, Zweck und Untergang (z. B. „Sternwarte des Ordens, vom Fluss geflutet“). Das sieht man an der Architektur, an Wandbildern, Notizen und Gegnern.
- **S4 Drei Größen:** kleiner Ort (5 Minuten), Dungeon (20–40 Minuten, mit Mini-Boss) und große Anlage (1–2 Stunden, mehrere Stockwerke, Abkürzungen zurück).
- **S5 Alte Oberwelt-Bauwerke** (Ruinen, Lager, Rätselplätze als 7×7-Muster) werden mit derselben Grammatik neu gebaut, jedes mit Atmosphäre (Pflanzen, Verfall, Aura).

### N · NPCs, Gespräche, Begegnungen
- **N1 Figur statt Rolle.**
  - Jede Figur bekommt einen Steckbrief: 2 Wesenszüge, 1 Interesse, 1 Sorge oder Wunsch.
  - Dazu Beziehungen in derselben Stadt (Familie, Freund, Rivale), ein Tagesablauf und eine Sprechweise.
- **N2 Woher die Texte kommen.**
  - A: Baukasten (Vorlage × Wesenszug × Thema).
  - **B: handgeschriebene Figuren mit kleinen Geschichten** (anfangs ~40, die sich auf die Städte verteilen), dazu ein Baukasten für die übrigen Bewohner.
  - C: KI-Text. Nein: Das Spiel muss offline und in der APK laufen.
  - Empfehlung B. *Selbstkritik:* Das ist viel Text, und Text ist die Qualität. Ein reiner Baukasten klingt nach wenigen Stunden wieder nach Automat.
- **N3 Gesprächsform.**
  - Die Figur spricht zuerst, passend zur Lage: Wetter, Tageszeit, was du trägst, was du zuletzt getan hast, ein Ort in der Nähe.
  - Kein Menü als Erstes.
  - **Themen:** Was du erfährst (Orte, Personen, Gerüchte), kannst du andere fragen („Frag nach: Der rote Felsen“).
  - **Bekanntschaft:** Figuren merken sich dich und sagen beim zweiten und dritten Treffen anderes.
- **N4 Anliegen statt Aufträge.**
  - Ein Anliegen entsteht aus der Sorge einer Figur und dem Zustand der Welt.
  - Nicht jede Figur hat eines. Manche löst man mit einem Gespräch oder indem man etwas zeigt.
  - Lohn ist nicht immer Geld: Freundschaft, ein Rezept, eine Geschichte, ein Hinweis auf einen Ort.
  - Die Auftragstafel bleibt für alle, die schnelle Arbeit wollen.
- **N5 Begegnungen unterwegs:**
  - Wanderer, Pilger, Musiker am Lagerfeuer, ein Bauer sucht seine Ziege, Streit auf dem Markt, Kinder beim Spielen, ein Händlerkarren mit Achsbruch.
  - Selten, nie zweimal gleich.
- **N6 Die Welt reagiert:** Ein geheiltes Herz, ein zerstörtes Kultlager oder ein besiegter Boss ändern Gespräche, Händlerware und Feste.

### BO · Bosse
- **BO1 Boss-Steckbrief:**
  - Ort und Herkunft (Lore), Thema.
  - **Die Frage, die der Kampf stellt** (z. B. „Kannst du das Echte vom Spiegelbild unterscheiden?“).
  - Arena-Element, drei Akte, in denen sich die Arena verwandelt.
  - **Nur eigene Angriffe**, keine aus einem gemeinsamen Pool.
  - Schwachstelle, Vorzeichen in der Welt, Auftritt, Ende, das die Welt verändert.
- **BO2 Zahl.**
  - A: alle 12 umbauen.
  - **B: 8 einzigartige Bosse, jeder an genau einem Ort, dazu Mini-Bosse in Dungeons.**
  - C: ganz neue Bosse.
  - Empfehlung B.
- **BO3 Ideen (Entwürfe zum Bewerten):**
  - **Waldhüter:** Die schwarze Farbe hat ihn befallen. Man reinigt befallene Wurzeln, während er nachwächst; am Ende heilt man ihn, statt ihn zu töten.
  - **Frostkönigin:** Eis wächst über die Arena, Feuerbecken schmelzen Wege. Sie spiegelt sich in Eisspiegeln, und man muss die echte finden.
  - **Krake:** Die Arena hat Gezeiten. Tentakel kommen aus Wasserlöchern, und man senkt den Pegel über Schleusen.
  - **Sandwächter:** Sand flutet die Arena in Wellen. Sonnenspiegel blenden ihn.
  - **Felsriese:** Er reißt die Klippen ein. Über die entstehenden Geröllrampen erreicht man seine Schwachstellen.
  - **Das Erste Wort** (nach dem großen Spiel): Wörter als Geschosse, Sog, Hall.
  - **Skizzengott:** Er radiert den Boden aus, und man malt ihn zurück.
  - **Sturmvogel:** Kampf an der Steilwand mit Windböen, die die Richtung zeigen.
- **BO4 Inszenierung:**
  - Vorzeichen: Spuren, umgestürzte Bäume, Gerüchte bei Bewohnern.
  - Ein Auftritt mit Kamerafahrt.
  - Eigene Musik je Akt, ein Ende mit Weltwechsel (Farbe kehrt zurück).
  - Grafik nach dem Boss-Rezept (Abstandsfeld → Rampen, Kontur, Dither), erst als Musterbogen.

### X · Eigene Vorschläge (über die Kritik hinaus)
- **X1 Weltchronik:** Der Seed erzeugt eine Geschichte in drei Zeitaltern (Malerzeit, Ordenszeit, Risszeit). Ruinen, Gespräche, Rätsel und Dungeons beziehen sich darauf.
- **X2 Stumme Geschichten:** kleine Szenen ohne Text, je Großregion mehrere (verlassenes Lager, ein Grab mit frischen Blumen, ein umgestürzter Karren, ein Schneemann vor einer leeren Hütte).
- **X3 Skizzenbuch:** Entdeckungen werden automatisch ins Tagebuch gezeichnet: Orte, Tiere, Aussichten. Ein Sammelbuch ohne Pflicht.
- **X4 Tiere als Ökosystem:** Räuber und Beute, ziehende Herden, Spuren, Tiere suchen bei Regen Schutz, Vögel fliegen vor Gefahr auf.
- **X5 Wege und Handel:** Straßen entstehen zwischen Siedlungen, die etwas tauschen. Karawanen sind unterwegs, Rastplätze an den Wegen.
- **X6 Leitmotive in der Musik** für Regionen, Figuren, Kult und Herzen.

## 5. Arbeitsweise je Etappe
1. Konzept im Detail mit 2–3 Varianten.
2. Abstimmung.
3. Musterbogen für alle Kunst.
4. Abnahme.
5. Einbau hinter einer neuen Generator-Version (`GENV`), damit alte Spielstände sich nicht unbemerkt ändern.
6. Prüfstand: Messgrößen aus Abschnitt 3, Lösbarkeit, Bildzeit am Handy.
7. Vorher/Nachher-Bilder.

Große Etappen werden in Teilabnahmen zerlegt. Was ich nicht prüfen konnte, steht im Bericht.

## 6. Etappen (Vorschlag, Reihenfolge wird abgestimmt)

| Etappe | Inhalt | Grob |
|---|---|---|
| 0 · Fundament | Steckbrief-Register (Biom, Höhle, Dimension, Boss, Figur), Messgrößen-Prüfstand (Leere, Vielfalt, Übergang), Bauwerks-Sperre gegen Graben, GENV-Schalter | 1–2 Sitzungen |
| 1 · Welt & Landschaft | W1–W5: Kausalkette, Regionen, Landformen, Übergänge, Aussichtspunkte, Wetter | 4–6 |
| 2 · Biome | B1–B4 in Gruppen (Wälder, Offenland, Kalt, Trocken, Nass, Besonders), je Gruppe Musterbogen → Bau | 6–8 |
| 3 · Unterwelt | H1–H6 | 4–6 |
| 4 · Rätsel & Architektur | R1–R5, S1, S5 | 3–5 |
| 5 · Dungeons | S2–S4 | 3–5 |
| 6 · Figuren & Begegnungen | N1–N6, X1 | 4–6 |
| 7 · Bosse | BO1–BO4 | 4–8 |
| 8 · Dimensionen | D1–D5, je Reich | je 3–5 |
| 9 · Prüfrunde | alles über 20 Seeds, Handy-Messung, Vorher/Nachher, danach Trailer und APK | 1–2 |

Varianten für die Reihenfolge:
- **A: Welt zuerst (wie oben).** Spätere Etappen beziehen sich auf echte Orte.
- B: Spielgefühl zuerst (Figuren, Rätsel, Bosse), Welt danach.
- C: abwechselnd ein Welt- und ein Spiel-Block.
- Empfehlung A, mit einer Ausnahme: Die Figuren-Texte (N2) schreibe ich schon parallel, weil sie kaum vom Code abhängen.

## 7. Risiken
- **Umfang:** Das ist ein Projekt über viele Sitzungen. Jede Etappe muss für sich fertig und spielbar sein, damit nichts halb liegen bleibt.
- **Kunst:** Pixel-Art war oft zu schwach. Darum gibt es zu jeder neuen Grafik zuerst einen Musterbogen mit Varianten nebeneinander, nichts wird still ersetzt.
- **Handy-Leistung:** Jede Erzeugungsstufe wird gemessen. Großräumige Daten werden einmal je Zelle gecacht. Keine Vollbild-Effekte.
- **Spielstände:** Weltgen-Änderungen gelten nur für neue Welten oder über GENV mit Hinweis. Fortschritt und Inventar bleiben.
- **2D-Grenzen:** Es gibt keine echte Höhe. Tiefe und Größe zeigen Ebenen, Abdunkeln, Ausblicke und Parallaxe.

## 8. Abstimmung (12.12.2026, verbindlich)

**Alle 49 Punkte sind „Gut“.** Gewählte Varianten:

| Punkt | Wahl |
|---|---|
| W1 | B, Kausalkette mit Großregionen |
| W3 | C, Mischzonen und Übergangsbiome |
| B2 | A, ~14 Biome mit Gesichtern |
| D5 | A, ein Reich nach dem anderen, Flutenreich zuerst |
| R5 | C, Bausteine mit Löser plus handgebaute Schlüsselrätsel |
| N2 | B, handgeschriebene Figuren plus Baukasten |
| BO2 | B, 8 einzigartige Bosse plus Mini-Bosse |
| P1 | A, Welt zuerst; Figuren- und Story-Texte parallel |

Bei S2 gilt meine Empfehlung: A für gebaute Anlagen, C für gewachsene.

**Anmerkungen der Person (verbindlich):**
- **L1 / X2 – eine echte Geschichte.** „Anders als im normalen BlockCraft möchte ich wirklich, dass Pocket Adventure eine Geschichte erzählt: viele Dialoge mit Story, wichtige Story-Punkte, wichtige Story-Orte, so wie in den 2D-Pokémon-Spielen.“
  - Mehr Story als im großen Spiel. Dort wird die Lore nur angedeutet, **hier wird sie erzählt**.
  - Die Story entsteht gemeinsam: Ich stelle Ja/Nein-Fragen, wir sprechen darüber. Neuer Bereich **G** (unten).
- **D4 Sternenmeer:** „Schau dir an, wie die Dimension im großen BlockCraft aussieht, und lass es genau darauf basieren.“
  - Vorlage ist die Sternen-Dimension (`dimension.js`): schwebende Wieseninsel mit Nachbarinseln im Nichts, schwarzes Pixel-Universum als Himmel, „Sternen-Schwarz“-Blöcke mit wandernden Sternen, Ladetunnel aus Blockpixeln, Rückweg-Block in der Mitte.
  - Die Weltregel „Licht ist Weg“ kommt nur dazu, wo sie zu diesem Bild passt.
- **N3:** „Es ist okay, wenn du sehr lange brauchst, weil mehrere tausend verschiedene Sätze für verschiedene NPCs geschrieben werden können.“ Umfang also bewusst groß, in Runden.

## 9. G · Geschichte (neu, aus L1/X2)

Ziel: eine erzählte Hauptgeschichte wie in den 2D-Pokémon-Spielen. Sie hat einen Heimatort, Wegpunkte der Handlung, wichtige Orte, Figuren mit eigener Entwicklung, einen Gegenspieler mit Gesicht, Wendepunkte und ein Finale mit Abspann.

- **G1 Story-Orte in einer erzeugten Welt.** Jede Welt bekommt dieselben Anker-Orte. Der Generator setzt sie je Seed in eine passende Großregion (W1): Startdorf, Kultfestung, Ort des Fragments, Tempel der Götter usw. So bleibt die Welt erzeugt, und die Geschichte hat trotzdem feste Schauplätze.
- **G2 Szenen.** Gesprächsszenen mit Porträts, Kamerafahrt und kurzen Bewegungen. Je Kapitel Ankunft, Wendepunkt, Abschluss. Dazu ein Szenen-Werkzeug (sagt / läuft / Kamera / Effekt).
- **G3 Erarbeitung im Gespräch.**
  1. Ja/Nein-Fragen in Runden.
  2. Daraus ein Story-Gerüst in `docs/GESCHICHTE.md`.
  3. Dann die Kapitel im Detail.
  4. Dann die Dialoge.
  - Jede Runde nimmt die Person ab.
- **Ausgangslage im Spiel:** Prolog „Der Riss im Bild“, 5 Kapitel plus Nachspiel als Questketten (`story.js`). Echte Szenen gibt es nur bei Ansel und beim Vorarbeiter. Gefährten: Mira (Quellhüterin), Volt (Sturmläufer), Fern (Waldstimme). Gegner: der Kult der Leere, der die Welt neu malen will. Ziel: das Fragment des Malenden. 24 Farbfragmente als Lore-Sätze.
