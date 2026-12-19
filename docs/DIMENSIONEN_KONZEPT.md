# Dimensionen für Pocket – was BlockCraft hat und wie es in 2D geht

Stand 11.12.2026. Grundlage: der Code des großen BlockCraft (Ordner `blockcraft_0.8\blockcraft_0.8`) und von Pocket (`js/realms.js`, `genDim` in `js/world.js`).

---

## 1. Was das große BlockCraft hat

### Sternen-Dimension (0.52, `dimension.js`)
- **Eingang:** Man steht 10 Sekunden auf dem Dimensions-Block. Ein Tunnel aus Blockpixeln lädt sich auf, Würfel kreisen um den Spieler, dann wird die Welt getauscht.
- **Welt:** eine große schwebende Wieseninsel mit kleinen Nachbarinseln im Nichts.
- **Aussehen:** Der Himmel ist ein schwarzes Pixel-Universum. Alle Blöcke sind „Sternen-Schwarz“, also tiefes Schwarz mit wandernden Sternen.
- **Rückweg:** Ein Block in der Mitte bringt einen genau an die Eintrittsstelle zurück.
- **Stand:** eher Atmosphäre als Spielinhalt, ohne Ziel, Rätsel oder Gegner.

### Wasserreich 1.0 (0.56–0.58, Neubau in 8 Phasen)
Das ist die große, fertige Dimension. Die Person hat sie Phase für Phase abgenommen.

| Bereich | Inhalt |
|---|---|
| **Eingang** | „Tor der Gezeiten“: 10 s draufstehen, Übergang „Spiegelsturz“. Dasselbe Tor führt zurück. |
| **Aufbau** | 4 Großräume mit eigener Farbfamilie: **Perlküste** (warm, Perlmutt), **Jadeland** (grün, Kelpeichen), **Dämmerhochland** (lavendel, Prismen, Nebelmoor), **Frostgischt** (silber, Reifglas, Klippen). Dazu Meer, Lagune und ein Himmelsarchipel. |
| **Biome** | 24, z. B. Gezeitenwatt, Salzdünen, Quallenwald, Pinselbecken, Prismenschlucht, Basaltküste |
| **Wahrzeichen** | 23 Arten, z. B. Riesenmuschel, Riffbogen, Spiegelsee mit Steinkreis, Die Welle, Atoll |
| **Mechaniken** | **Gezeiten** (Pegel 0–3, das Watt fällt trocken und wird wieder geflutet). **Himmelsströme** tragen den Spieler. **Blaslöcher** schleudern ihn hoch. **Perlmuscheln** öffnen sich bei Flut und lassen sich ernten. |
| **Ziel** | Je Großraum ein **Quellschrein** mit eigenem Rätsel. Jeder gibt einen Gezeitentropfen. Mit allen vier Tropfen in den Fassungen öffnet sich der **Quellthron**, darunter der Quellschacht. |
| **Rätsel der Schreine** | Perlrotunde: die Glocke beim richtigen Gezeitenstand läuten. Kaskadenaltar: Schleusen in der richtigen Reihenfolge öffnen. Kristallharfe: eine Melodie aus Tropfen nachspielen. Brandungsbogen: Rinnensteine drehen, bis das Wasser durchläuft. |
| **Tiefe** | 9 Grottenarten, je eine pro Großraum. Ganz unten liegt das **Herz der Tiefe**; sein Quellherz kehrt die Gezeiten um. |
| **Wesen** | 5 friedliche Wesen als 64×64-Sprites: Aqualith, Veluna, Nymbi, Orlumi, Asterion. Sie schweben, schlafen bei Ebbe und kommen neugierig näher. |
| **Regeln der Person** | Dicht und abstrakt. Offener Himmel, keine „Decke“. Keine Häuser. Kein Block, der wie ein Oberwelt-Block aussieht. Mobs detailliert statt Emoji. Effekte in der Welt statt als Bildschirm-Filter. |

### Basalt-Feuerland und Skizzenland
Im großen Spiel sind das **Biome der Oberwelt**, keine Dimensionen. Feuerland hat 11 Zonen, Lavaströme, Geysire, Schreine und Aschefalter. Skizzenland ist ein grauer Bleistift-Zwilling der Wiese. Sie liefern trotzdem die Vorlage für Glutreich und Skizzenreich in Pocket.

---

## 2. Was Pocket heute hat

- **Vier Reiche:** Sternenmeer (100), Flutenreich (101), Glutreich (102) und Skizzenreich (103).
- **Eingang:** Ein Tor in der Oberwelt führt hinein. Welches Tor steht, hängt vom Biom ab. Die Tore öffnen sich erst ab Kapitel V.
- **Gelände:** Rauschen-Inseln über Leere, Wasser, Lava oder Papier. Darauf liegt ein Netz aus Knoten von etwa ±360 Feldern: Ankunft mit Siegelaltar, 3 Kernstätten mit je einem Rätsel, eine Boss-Arena und Inseln mit Zweck (Wrack, Lagune, Esse …).
- **Schwächen:**
  - Die Karte ist in jeder Welt gleich (Punkt 5.4 der Roadmap).
  - Die Rätsel sind dieselben wie in der Oberwelt: Runen, Glocken, Hebel, Platten.
  - Innerhalb eines Reichs gibt es keine Biome, keine eigenen Mechaniken und keine Tiefe.
  - Die Gegner sind Oberwelt-Tiere (Krabbe, Qualle, Schildkröte).
  - Die Bosse kommen aus dem allgemeinen Pool.
  - Nur das Skizzenreich hat eine eigene Spielidee: Ausmalen.
- **Zum Vergleich:** Das Flutenreich ist das Pocket-Gegenstück zum Wasserreich. Heute ist es eine Wiese mit Sand und Seerosen.

---

## 3. Was sich in 2D übertragen lässt

Pocket ist ein Raster aus Feldern (Draufsicht 3/4) mit Ebenen L. Höhe gibt es nur als Ebene, nicht als Block-Stapel. Das ändert einiges, aber fast alles hat eine gute 2D-Form:

| BlockCraft (3D) | Pocket (2D) | Aufwand |
|---|---|---|
| 4 Großräume + Meer | 4 Sektoren rund um die Ankunft (Winkel plus Verwirbelung), Meer und Lagunen dazwischen. Jeder Sektor hat eigene Bodenkacheln, Pflanzen und Lichtfarbe. | mittel |
| 24 Biome | 4–5 Biome je Sektor als verwirbelte Zellen, also etwa 18. Unterwasser-Biome fallen weg, ihre Pflanzen wandern ins flache Wasser. | mittel |
| Gezeiten (Pegel 0–3) | Der Generator gibt jedem Watt-Feld eine Gezeitenhöhe 0–3. Ein Zeitgeber setzt den Pegel. Beim Zeichnen ist das Feld Wasser oder nasser Sand, beim Laufen gilt dasselbe. Es wird nichts in die Karte geschrieben, also wächst der Spielstand nicht. | klein |
| Himmelsströme | Strömungsbahnen als Wasserpfeile auf dem Boden. Sie schieben den Spieler wie ein Förderband zur nächsten Insel. | klein |
| Blaslöcher | Sprungfelder: ein Bogen-Sprung mit Schatten zu einer festen Zielinsel. Mit Gischt als Pixel-Teilchen. | klein |
| Perlmuscheln | Objekt, das bei Flut offen und bei Ebbe zu ist. Ernte gibt Perlen, die Muschel wächst nach Tagen nach. | klein |
| Quellschreine (4 Rätsel) | Passen sehr gut ins Raster: Glocke zum Pegel, Schleusen-Reihenfolge, Tropfen-Melodie (Nachspielen), Rinnensteine drehen (Rohr-Rätsel). Erzeugt wie die Rätsel in `dungeons.js` mit Lösbarkeits-Prüfung. | mittel |
| Quellthron | Ersetzt den Siegelaltar: 4 Fassungen und ein Quellschacht, der aufgeht. | klein |
| Grotten und Herz der Tiefe | Eigene Ebene unter dem Reich (wie die Höhlen-Ebenen), mit 4 Grottenarten nach Sektor. Das Herz der Tiefe ist ihr Ziel. | mittel |
| Himmelsarchipel | Inseln über Leere am Rand eines Sektors, nur über Ströme oder Blaslöcher erreichbar. | klein |
| 5 friedliche Wesen | Als Pocket-Sprites neu zeichnen (BlockCraft-Blätter sind 64×64, 6 Animationen). Erst ein Musterbogen. | mittel (Kunst) |
| Wahrzeichen | Als große Objekte (wie die Riesen-Deko) auswählen: Riesenmuschel, Riffbogen, Spiegelsee, Atoll, Die Welle … | mittel (Kunst) |
| Fernsicht, Licht-Shader, Monolithkern-Ereignis | Nicht nötig, das ist 3D-Technik. Licht kommt in Pocket aus der Lichtkarte. | – |
| Übergang „Spiegelsturz“ | Pixel-Übergang im Spiel: Wasser steigt Feld für Feld über den Bildschirm. Kein Filter. | klein |

**Kacheln:** Pocket nimmt für Böden schon BlockCraft-Kacheln. Das Wasserreich hat in `assets/textures/aqua3` 316 fertige Kacheln, die die Person schon abgenommen hat: Perlküste, Jadeland, Dämmerhochland, Frostgischt und Unterwasser. Die meisten Böden lassen sich also direkt übernehmen. Neu zu zeichnen sind nur Objekte in Pocket-Größe: Pflanzen, Schrein-Teile, Muscheln und Wesen.

---

## 4. Technik in Pocket

1. **Ein Profil je Reich statt eines gemeinsamen `genDim`:**
   - `DIMGEN[L] = { region(x,y), land(x,y), top(x,y), veg(x,y), feat(gx,gy) }`.
   - `genDim` ruft das passende Profil auf. Das heutige Inselnetz bleibt als Rückfall.
2. **Lage aus dem Seed:**
   - Kernstätten, Thron und Arena werden je Welt gewürfelt, aber pro Sektor und mit festem Mindestabstand.
   - Damit ist Punkt 5.4 erledigt.
   - Quest-Pfeil und Karte lesen die Lage aus `G.known` wie heute.
3. **Größe:**
   - Das Flutenreich wird etwa ±600 Felder groß statt ±360.
   - Erzeugt wird weiter nur der Chunk in Spielernähe, das Handy hat also nicht mehr Arbeit pro Bild.
4. **Gezeiten:**
   - `G.tide` (0–3) kommt aus der Spieluhr, zwei Zyklen pro Tag.
   - Die Gezeitenhöhe steht im Zusatz-Feld des Bodens.
   - Zeichnen, Laufen und Muscheln fragen nur `tide >= h`. Neu gezeichnet werden nur Chunks mit Watt.
5. **Tiefe:**
   - Neue Ebene `L = 111` („Grotten des Flutenreichs“) mit `DIMS[111]`.
   - Weil überall `G.L >= 100` gilt, zählt sie automatisch als Dimension: keine Erze, eigener Hintergrund.
   - Der Zugang ist der Quellschacht unter dem Thron.
6. **Spielstand:**
   - Neue Merker `seal:101:0..3`, `realm:101` und `tide`.
   - Alte Spielstände bekommen das neue Reich wie bisher über GENV. Was im alten Flutenreich gebaut wurde, geht verloren.
7. **Leistung:**
   - Keine Vollbild-Effekte.
   - Teilchen nur im Bild.
   - Die Wesen sind auf etwa 10 gleichzeitig begrenzt, wie im großen Spiel.

---

## 5. Vorschlag: Reihenfolge

**Flutenreich 2.0 zuerst**, weil das Wasserreich die fertigste Vorlage ist und die meisten Kacheln schon existieren:

1. **Musterbogen**
   - Böden der 4 Sektoren aus aqua3 in Pocket-Ansicht.
   - Je Sektor 6–8 Pflanzen und Objekte, 4 Schrein-Grundrisse, 5 Wesen.
   - Erst zeigen, dann einbauen (Regel: keine stillen Kunst-Änderungen).
2. **Generator:** Sektoren, Biome, Meer, Lagunen, Archipel, Lage aus dem Seed, Wahrzeichen.
3. **Mechaniken:** Gezeiten, Ströme, Blaslöcher, Perlmuscheln.
4. **Quellschreine und Quellthron:** 4 Rätselarten mit Lösbarkeits-Prüfung, Belohnung Gezeitentropfen.
5. **Grotten-Ebene und Herz der Tiefe:** mit eigenem Boss oder friedlichem Abschluss, siehe Frage 2.
6. **Wesen und Klang:** friedliche Wesen, eigene Gegner, Musik.
7. **Prüfrunde:** Rundreise mit Bildschirmfotos, Messung am Handy, mehrere Seeds.

Danach dieselbe Vorgehensweise für die anderen drei:

- **Glutreich** nach dem Basalt-Feuerland: Zonen, Lavaströme, Geysir-Aufzüge, Schreine.
- **Skizzenreich** nach dem Skizzenland: das Ausmalen bleibt, dazu Biome als graue Zwillinge.
- **Sternenmeer** nach der Sternen-Dimension: Inselketten im Sternen-Schwarz, Sternbilder als Rätsel.

In der Roadmap steht 5.4 (Dimensionen) bisher in Etappe 8. Mein Vorschlag: eine eigene Etappe „Dimensionen 2.0“ nach Etappe 3 (Rätsel und Dungeons). Die Rätsel-Technik aus Etappe 3 wird hier wieder gebraucht.

---

## 6. Offene Fragen an die Person

1. **Vier Siegel im Flutenreich?** Das Wasserreich hat 4 Quellschreine. Pocket hat heute 3 Siegel pro Reich. Vorschlag: 4 im Flutenreich, wie im Original.
2. **Boss oder friedliches Ende?** Das Wasserreich hat keinen Boss, das Ziel ist der Quellthron. Pocket ist ein Action-RPG. Vorschlag: ein eigener Boss im Herz der Tiefe statt des Kraken aus dem allgemeinen Pool, dazu friedliche Wesen an der Oberfläche.
3. **Name:** „Flutenreich“ behalten oder wie im großen Spiel „Wasserreich“ nennen?
4. **Reihenfolge:** Flutenreich zuerst, oder erst ein anderes Reich?

---

## 7. Entscheidungen (Konzeptblatt `tools/dimensionen_konzept.html`, 17.12.2026)

| Punkt | Wahl | Bedeutung |
|---|---|---|
| Sternenmeer | **C Mischung** | Grundlook Treu (Sternen-Schwarz, glimmende Kanten, Drahtwürfel im All), dazu Sternbild-Rätsel, Lichtfälle und Sternteich aus B |
| Flutenreich | **A Perlküste bei Ebbe** | Gezeiten (Watt ↔ Wasser), Korallenbäume, Perlmuscheln, Krabben, Quallen, Blaslöcher, Korallenterrassen mit Wasserfällen, Lichtnetz |
| Glutreich | **A Glutgarten** | Basaltsäulen, Lavaflüsse mit Schollen, türkise Sinterbecken, Glutblüten, Aschefalter, Lavakäfer, Geysir-Aufzüge |
| Skizzenreich | **A Bleistift & Wasserfarbe** | Papier, Schraffur, Ausmalen wird zur bunten Pixelwelt; Riesenbleistift, Farbtöpfe, Radiergummi; Papier-Schmetterlinge, Tintenwesen |
| Wesen | **A Ja, so** | die Entwürfe aus `dim_leben` als Grundlage, im Musterbogen sauber als Pocket-Sprites mit Animation |
| Licht | **A Eigenes Licht je Reich** | ohne Parallax-Ebenen und ohne Wetter |
| Siegel im Flutenreich | keine Wahl getroffen („gut“) | vorläufig **4** (Empfehlung) – beim Musterbogen nochmal bestätigen lassen |
| Boss | **A Eigener Boss** | im Herz der Tiefe statt des Kraken, oben nur friedliche Wesen |
| Name | **B Wasserreich** | „Flutenreich“ wird in Spiel und Texten zu „Wasserreich“ |
| Reihenfolge | **Wasserreich zuerst** | |

Nächster Schritt: Musterbogen Wasserreich (Böden, Pflanzen/Objekte, Schreine, Wesen – alles mit ChatGPT erzeugt, auf Pixelraster gebacken, im Spiel gezeigt).
