# BlockCraft: A Pocket Adventure – 2.0 („Die Welt ist der Inhalt“)

Auftrag der Person (10.12.2026): keine Einzel-Erweiterungen, sondern Umwelt, Weltgenerierung, Zivilisationen, Erkundung,
Rätsel, Bosse und Texte grundlegend neu – als Fundament, auf dem später nur noch aufgebaut wird.
Leitsatz: **zusammenhängende Gestaltung statt Menge.** Mehr Bäume ≠ besserer Wald, mehr Häuser ≠ bessere Zivilisation.

## Feste Regeln (gelten für alle Phasen)
- Neue Kunst erst als Musterbogen zeigen, dann einbauen; gezeigte Pixel-Art nie still ersetzen (Varianten daneben).
- Grundtexturen (Gras, Erde, Stein, Holz, Holzböden …) aus BlockCraft 16×16 (`data/tiles.png`); neue Materialien 16er- oder 32er-Stil passend dazu.
- Blöcke sind, was sie zeigen; keine umgedeuteten Blöcke. Bauwerke nie nackt (Aura, Pflanzen, Verfall je Variante).
- Effekte in der Welt (Blöcke, Voxel, Pixel-Partikel), keine Bildschirm-Overlays.
- Alles deterministisch aus dem Seed, chunkweise, gecacht; Browser **und** Handy flüssig.
- Bildgenerierung (GPT) nur sparsam; Key liegt nur im Scratchpad, nie im Projekt.

## Phasen

### A · Umwelt 3.0 / Weltgenerator 2.0 (fertig, 10.12.2026)
Erledigt:
- Klima-Felder Temperatur/Feuchte/Höhe, Kontinente, verbundene Gebirgsketten, Täler, Flüsse in Tälern, Seen in Becken.
- Neue Biome Urwald, Felshochland, Pilzwald; gemäßigter Startkern.
- Wald als Ökosystem: Kronenpotenzial, Poisson-Scheiben, Gemeinschaften je Biom, Bestände je Art, Waldränder, Lichtungen,
  Schatten → Waldboden, Farne/Pilze/Totholz/Sträucher/Blumen nach Regeln.
- 15 Riesenbäume aus KI-Bogen `trees3`.
- Weiche Übergänge **automatisch für alle natürlichen Böden** (nur Gebautes bleibt kantig), Bodensaum zwischen Biomen,
  Lavaufer mit Kruste/Glut. Bewuchs richtet sich nach dem tatsächlichen Boden.
- Bodenmodus: 1×1 Boden abbauen/legen, ganzer Raum, Knopf immer sichtbar, weißer Auswahlrahmen.

- Höhlen 2.0 (world.js `caveOpenAt`): Knotennetz je 44er-Zelle – Kammern, seltene Hallen mit Felssäulen, Kreuzungen; gewundene Gänge
  wechselnder Breite (rechts/unten/diagonal), seltene Großkavernen; ~95 % des Hohlraums hängt zusammen. Höhlengebiete als Voronoi-Zellen,
  Gesteinsschichten als wellige Bänder, Kristalladern an Wandflächen, unterirdische Seen (Frostkluft: Eis) und Lavabecken nur in weiten
  Kammern mit begehbarem Rand, Tropfsteine in Gruppen, Höhlenboden in Flecken. Speicher-Caches, ~4 ms je Höhlen-Chunk.
- Flüsse: Breite schwankt entlang des Laufs, Sandbänke/Inseln in weiten Abschnitten (`o.bank`), Stromschnellen mit Felsen in Engstellen (`o.rap`).
- `dryDeco`: am Ende jeder Chunk-Erzeugung schwebt nichts mehr auf Wasser/Lava (Pflanzen weg, Gegenstände bekommen Grund).
- Prüfwerte: Oberfläche 9–13 ms je Chunk, vom Start aus 26–35 Tsd. Felder zu Fuß erreichbar (5 Seeds), keine Konsolenfehler.
- Prüfansicht: `G.noDark = true` in der Konsole schaltet die Dunkelheit ab (nur zum Ansehen von Höhlen).
- Sondergebiete (js/wonders.js): höchstens eins je 560er-Feld, ≥ 320 Felder vom Start, nur auf passendem Biom, flachem Land und fern von Dörfern
  (Seed 4242: 39 Stück auf ~9×9 km). Je Gebiet eigener Boden (`wonderGround`), eigene Gestaltung statt Bewuchs (`wonderDress`), Wahrzeichen
  aus dem GPT-Bogen `wonders1` (4 Felder breit, Fußabdruck bleibt frei), eine Truhe mit passender Beute, beim ersten Betreten Meldung +
  Zähler `G.stats.wonders`, Ortsanzeige zeigt den Namen. Kein Wegpunkt, keine Kartenmarke – man findet sie selbst.
  Versteinerter Hain · Kristallhang · Überwucherte Stadt (Platz, Straßen, Hausruinen, Torbogen, Steinhaupt, Obelisk) · Mondsee (Runenring,
  Mondschrein, Mondbaum-Riesen) · Sternenkrater (Meteorit, Sternsplitter) · Riesengebein (Schwanz–Rippen–Schädel auf Fossil-Sandstein) ·
  Ungemalte Lichtung (Skizzenboden, Skizzenbäume, Riesenpinsel) · Leuchtpilz-Dom (Leuchtpilz-Hügel, Ring aus Riesenpilzen).
  Nie im Biom 'mountain' (dort ist alles massiver Fels). Zelle 13 des Bogens (halb gemalter Baum) ist misslungen und ungenutzt.
- Licht & Atmosphäre (render.js, alles im Bodenbäcker bzw. in der Welt, blockig):
  Kronenschatten (2-px-Raster, Kern voll, Rand gerastert, Riesen größer) · Laub (3×2-Blätter) und Moos (zweifarbige Flecken) aus den
  GF-Marken des Bewuchses · Bodennebel in Sumpf/Urwald/Pilzwald (`drawFog`: treibende Bänke aus 4-px-Blöcken, unter Figuren und Bäumen).
- Unterwasser (Bodenbäcker `underwater`): Seegras-Büschel, Kies mit Schattenseite, im warmen Meer Ast-/Hirnkorallen in 4 Farben,
  tiefe Seemitte dunkler gerastert; Stromschnellen mit aufblitzenden Schaumstrichen (`drawFoam`).
- Kosten: neue Schichten +1–5 ms je Bodenbild (Kronenschatten 0,1–0,3 ms); das Bodenbild selbst kostet 45–100 ms und wird höchstens
  einmal je Bild gebacken (bestehende Regel).

Bewusst offen gelassen (später, wenn gewünscht):
- Wasserfälle in Höhlen (2D: nur über Höhenstufen der Oberwelt vorhanden).
- Weitere Sondergebiete: schwebende Inseln, Spiegelsee, Vulkankrater (Ideen; jedes braucht eigene Wahrzeichen-Kunst).
- Später möglich: Mündungsdelta; Bodenbäcker beschleunigen (45–100 ms je Bild führt beim schnellen Laufen zu Spitzen).

### B · Zivilisationen 3.0 & Städte
- Kulturen mit eigenem Materialsatz (Blöcke, Böden, Dächer, Möbel, Licht, Deko) – zuerst Musterbögen je Kultur:
  Steinzeit, Antike, Mittelalter, Westernstadt, Zelt-/Totemvolk (eigene, respektvolle Gestaltung, keine Klischees),
  Mystik, Zukunft, dazu eigene Fantasiekulturen (z. B. Pilzvolk, Wolkenbauer, Uhrwerkstadt).
- Stadtplaner statt Einzelhäuser: Straßennetz, Zentrum/Markt, Wohn-, Handels-, Handwerks-, Tempelviertel, Gärten, Felder,
  Mauern/Tore, Brücken/Treppen, Außenposten; Größenklassen Lager → Dorf → Stadt → Metropole.
- Gebäude-Grammatik: unregelmäßige Grundrisse (L, T, Kreis, Anbauten), Türme, Dächer, Vorsprünge, Höfe.
- Inneneinrichtung nach Funktion (Wohnhaus, Schmiede, Taverne, Tempel, Bibliothek, Labor …).
- Stand 10.12.2026: Musterbögen `art/gen/civ1–3.png` (GPT, je 2 Kulturen × 8 Objekte) und Konzeptseite `tools/kulturen_konzept.html`:
  Felsclan (Steinzeit), Marmorbund (Antike), Staubgrund (Western), Lichtstadt (Zukunft), Steppenvolk (ersetzt Dünennomaden),
  Wiesenvolk-Burgstadt (Mittelalter). Wände/Böden/Dächer aus dem 16er-Atlas. Abgenommen („Passt, bauen“).
- **Eingebaut (10.12.2026)** – `js/cities.js` (Stadtplaner), Anbindung in world.js (`structuresNear` → `citiesNear`, `clearSurf` → `clearCities`),
  structures.js (`cityCovers` hält alte Bauwerke fern; alte Zufallsdörfer entfallen, Startdorf bleibt), game.js (Banner „Kultur · Ort“, Unterbereiche).
  - Raster 240 Felder, ≥ 190 vom Start; Kultur nach Biom (Tabelle `CULT`), Klasse nach Kultur (`CLS`); Metropole erst ab 700 Feldern.
    Bauplatzprüfung (kein Meer/Gebirge, wenig Wasser, ≥ 72 % gleiche Höhe), Fläche wird eingeebnet. Größen: Lager 26×22, Dorf 42×34, Stadt 64×54, Metropole 96×80.
  - Planzellen FREE/ROAD/PLAZA/BLD/WALL/GARD/FIELD/WATER/YARD/GATE/TOWER: Mauerring mit Fasen + Türme + Tore (Wiesenvolk, Marmor, Uhrwerk ab Stadt),
    Metropole mit Innenring, Hauptstraßen mit Schwung, Ringstraße, Nebengassen-Raster, Brücken, Ausgangswege mit Treppen; Felder/Weiden außerhalb.
  - Gebäude-Grammatik `makeBld`: Rechteck, L, T, rund, achteckig, Hof; Trennwände, Fenster, Ecksteine, Moos; Einrichtung je Funktion (`FN`:
    Wohnhaus, Ältester, Schmiede, Taverne, Tempel, Bibliothek, Bäckerei, Werkstatt, Wache, Halle) mit Erreichbarkeitsprüfung ab Tür.
  - Sonderplätze: Marmor-Tempelplatz (Rundtempel), Staubgrund-Wasserturm + Bretterstege, Lichtstadt-Park mit Solarbaum; Hüttenkulturen
    (Felsclan, Steppenvolk, Leere) als Ringlager um ein Feuer, 3–4 Hütten je Ring.
  - Neue Requisiten: 47 DL-Einträge aus den Bögen `civ1–3` (DECO ab 60227), neue Blöcke 10701 Weiße Paneele, 10702 Leuchtleiste, 10703 Glasboden.
  - Prüfwerte: 3–14 ms je Ort, Metropole ~39 ms (einmalig); 441 Bewohner in 46 Orten (Seeds 4242/777) alle vom Platz aus erreichbar;
    Bildzeit in der Metropole wie außerhalb; keine Konsolenfehler. Prüfhilfe: `C.cityAt(gx,gy)`, Planbild `plan(c,S)` → `art/konzept/plan_*.png`.
- Offen für später: Außenposten, Uhrwerk-/Pilz-/Wolkenkultur-Requisiten (noch alte Möbel).

### C · Begehbare Etagen
- Gebäude mit mehreren Stockwerken: eigene Ebene je Etage, Treppen/Aufzüge verbinden.
- Darstellung: aktuelle Etage voll, darüber ausgeblendet, darunter abgedunkelt; Fassade von außen bleibt.
- **Eingebaut (11.12.2026):**
  - Ebenen: `FL0 = 50` in world.js, Obergeschoss j = Ebene `50 + j` (`isFloorL`), gleiche Koordinaten wie die Oberwelt, außerhalb der Häuser leer (f = 0).
    `structuresNear` liefert dort `floorsNear` (cities.js: `city.floors[j]`, Puts + Bewohner je 16er-Feld).
  - Stockwerke je Gebäude (`storeys`): Stadt/Metropole-Häuser 50 % 1, Metropole 30 % 2; Taverne/Halle/Bibliothek 1; Ältester in Städten 1;
    Lichtstadt 65 % (bis 2); Tempel, Felsclan und Häuser unter 30 Feldern nie. Obergeschoss: gleicher Grundriss, Außenring Wand mit Fenstern,
    Treppe hinab genau über der Treppe von unten, Einrichtung nach `UPTPL`, teils ein Bewohner.
  - Treppen `OBJ.STAIR_UP 60074` / `STAIR_DN 60075` (Zusatz = Richtung zum Zugangsfeld | Stil << 2: Holz, Licht, Stein), handgepixelt in render.js;
    „Hinauf“/„Hinab“ mit Überblendung. Im Obergeschoss: kein Spawn, Musik „dorf“, kein Graben, Licht wie Oberwelt, Ortsanzeige „<Stadt> · n. Obergeschoss“.
  - Dächer (`city.roofs`, render.js `roofImg`): Höhenfeld aus dem Abstand zur Traufe (Walmdach für jede Form, Kegel bei runden Bauten),
    BlockCraft-Dachkachel je Kultur entlang der Höhenlinien, 4 Flächentöne (Licht von links), Grate, Traufe, Schnee (Frost/Schneeland), Schornstein;
    Obergeschoss-Fassaden mit Fenstern unter der Traufe; Lichtstadt flach mit Brüstung, Lichtband, Solarfeldern, Lüftern, Antennen.
    Dach verschwindet, sobald man im Haus ist, wird halbdurchsichtig, wenn man dahinter steht.
  - Obergeschoss-Ansicht: darunter die Stadt (um n × 16 px versetzt, abgedunkelt, mit Dächern), darüber das Geschoss.
  - Einrichtung nach Raumregeln (`furnish` + `TPL`/`UPTPL`, Quellen: TU Wien Ilčík 2013, HSLU Lampert 2021, Raumplanungs-Ratgeber):
    Hauptstück an der Rückwand gegenüber der Tür, Weg Tür → Durchgang → Hauptstück frei, Gruppen (Tisch + Stühle, Lager in einer Ecke,
    Regale als Reihe an derselben Wand), Fenster- und Türfelder frei, höchstens 42 % Belegung, jedes Feld bleibt erreichbar.
  - Böden zeigen überall die BlockCraft-16er-Kachel (art.js `floorImg`, render.js weiche Übergänge mit Kacheltextur); Moos/Laub nur auf lebendem Boden (`LIVEG`).
  - Prüfwerte: 225 Obergeschosse (2 Seeds) ohne unerreichbares Feld, alle Treppen erreichbar, Bewohner oben und unten erreichbar; Zeichnen < 1 ms CPU.

### D · Dungeons & Rätsel 2.0
- Dungeon-Typen mit eigener Architektur, Atmosphäre, Mechanik (Grabkammer, versunkener Tempel, Uhrwerkanlage, Kristallmine, Wurzelgruft …).
- Rätselketten über mehrere Räume: Hinweise finden und kombinieren, Symbole, Mechanismen, geheime Räume, alternative Wege,
  Architektur als Rätselteil, Schwierigkeitsstufen.

Stand 11.12.2026: Generator `js/dungeons.js` steht (1000/1000 lösbar), noch nicht eingebunden. Requisiten: GPT-Konto ohne Guthaben,
SDF-Entwürfe (tools/dunprops.js) abgelehnt → werden von Hand gepixelt (Musterbogen zuerst).

Konzept „Dimensionen 2.0“ (Wasserreich aus BlockCraft → Flutenreich in Pocket, danach die anderen drei Reiche): `docs/DIMENSIONEN_KONZEPT.md`. Es wartet auf die Entscheidungen der Person.
Etappe 2 „Erster Eindruck“ (neues Startdorf, Ansel, Einführung, Quest-Pfeil, Knöpfe) und eine Leistungsrunde fürs Handy sind erledigt (11.12.), siehe ROADMAP_ANALYSE.md. Trailer und APK warten, bis die Zwiel-Sitzung fertig ist.
Etappe 1 der Roadmap (alle kleinen Fehler) ist erledigt. Einzelheiten stehen in `docs/ROADMAP_ANALYSE.md` unter „Etappe 1 erledigt“. Cel-Shading ist fest eingebaut.
Parallel laufen zwei Sitzungen: Helden- und Bewohner-Sprites mit PixelLab sowie „Zwiel“ (dritte Weltphase und neue Wesen-Mechaniken).

Zwischendurch behoben (11.12.):
- Team-Leiste: Das aktive Porträt hatte die Klasse `act` der Aktionsknöpfe und lag außerhalb des Bildes. Jetzt `pm-on`, und Porträts sind antippbar.
- Spielstände: mehrere Welten im Titelbild (antippen = weiterspielen, × = löschen), „Neues Abenteuer“ legt einen neuen Platz an.
  Speichern 4 s nach dem Start, dann alle 20 s und beim Verlassen. Test-Fenster (`?nosave`) speichern in eine eigene Datenbank (`bc_pocket_test`); `G.noSave` schaltet für automatische Tests ab.
- Boss: `bossReset()` bei Ohnmacht oder wenn man sich mehr als 24 Felder entfernt. Leiste, Bodenwarnungen und Geschosse verschwinden, der Boss wird geheilt und schläft an seinem Platz.
- Häuser: Atlas-Blumen und -Gräser auf gebautem Boden werden entfernt. Tiere spawnen nicht in Häusern und laufen nicht hinein (`indoorAt` in cities.js).
  Alte Dörfer (structures.js) streuten 18 Blumen und Büsche auch in Häuser und auf Wege; jetzt nur noch auf freien Boden (geprüft: 37 Dörfer, 30 Welten).
- Quest-Pfeil: Sprite `assets/ui/quest_arrow.png` (aus dem Gacha-Projekt, `ui_arrow.png`).
- Hängenbleiben an Höhenkanten: `moveBody` prüft jetzt vom neuen Mittelfeld aus, schon berührte Felder sperren nie (Zufallslauf: vorher 69 Hänger, jetzt 0 bei 100 000 Versuchen).
- Tiefwasser-Meldung verständlicher formuliert.
- Moos- und Laubflecken am Boden waren pro Feld hartkantig (dunkelgrüne Rechtecke): jetzt weiches Feld über die Feldgrenzen; Kronenschatten werden live gezeichnet statt ins Bodenbild gebacken.
- Höhlen: alte Bergmannsleitern (je 16er-Feld bis zu eine, an Wänden, `caveLadders` in world.js) führen je eine Ebene hinauf; selbst gebaute Leitern
  vom Sägewerk gehen in der Tiefe auch. Gesehene Leitern stehen als grüner Pfeil auf Minikarte und Karte, die Minikarte zeigt am Rand die Richtung zur nächsten.
  Hinweis beim ersten Abstieg. Gemessen: im Schnitt 14 Felder bis zur nächsten Leiter.
- Wandernder Händler erscheint nur noch an der Oberfläche auf einem freien Feld (stand vorher mitunter im Fels).
- Betten: alle Arten (Bett, Himmelbett, Eisenbett, Fellager, Schlafkapsel) lassen ab 18 Uhr bis 6:30 schlafen; nach Mitternacht wurde vorher ein ganzer Tag übersprungen.
  `modernizeTrees` machte Objekte, deren Zusatzwert zufällig eine Laub-ID war (z. B. Treppe mit Zusatzwert 8), zu Bäumen. Behoben.

### D2 · Landschaft wie das Titelbild (Wunsch 11.12.)
- Steinbogenbrücken, wo Wege und Straßen Flüsse queren (statt flacher Dielen).
- Hohe Berge mit Felsstufen und Schneegipfeln; Wasserfälle über Klippen.
- Schwebende Inseln mit Bäumen und schwebende Runen-Monolithen am Himmel über besonderen Orten.
- Windmühlen und Fachwerkhäuser in Dörfern; Zäune und Laternen an Wegen.
- Zuerst einen Musterbogen der neuen Teile zeigen, dann einbauen.

### E · Bosse 2.0
- Je Boss eigene Phasen, Muster, Arenaveränderung, Umgebungsinteraktion, Schwachstellen, Animationen/FX.

### F · Offene Welt
- Entdecken ohne Wegpunkt: Landmarken, die man von weitem sieht; Ortsfunde im Journal; Quests als Angebote statt Kette.

### G · Texte
- Alle Texte prüfen: Menüs, Items, Fähigkeiten, Quests, Dialoge, Orte, Bosse, Meldungen, Einstellungen, Tooltips.
