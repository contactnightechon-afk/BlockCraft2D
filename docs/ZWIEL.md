# Zwiel – die dritte Weltphase

Neben Tag und Nacht gibt es eine äußerst seltene dritte Phase: **Zwiel**. Die Welt wird für ein paar Minuten weder Tag noch Nacht: ein leicht grünliches Dämmerlicht, feiner Nebel, schwebende geometrische Formen und Wesen, die es sonst nie gibt.

Zwiel ist kein Event, kein Buff und kein Bosskampf. Es gibt keine Belohnung und keine Aufgabe, man erlebt es einfach. Die Weltgenerierung bleibt unberührt.

## Ablauf und Häufigkeit

| Abschnitt | Dauer (Echtzeit) |
|---|---|
| Übergang hinein | etwa 55 s: erst das Licht, dann Nebel, Pflanzen, kleine, mittlere und große Formen |
| volles Zwiel | 170–260 s, zufällig |
| Übergang hinaus | etwa 50 s |

- Zwiel kommt unabhängig von Tag und Nacht. Die Uhr läuft darunter weiter. Danach ist die Tageszeit, die die Uhr gerade zeigt (ein Spieltag dauert 720 s).
- Zwiel kommt frühestens nach 0,6 Spieltagen in einer Welt. Nach jedem Zwiel gilt eine Sperre von 1,3 Tagen. Danach ist die Wartezeit gedächtnisloser Zufall, im Mittel etwa 3,6 Tage, also rund 43 Minuten Spielzeit. Man kann Zwiel deshalb nicht vorhersagen.
- Wer es nach 6 Spieltagen noch nie erlebt hat, bekommt es doppelt so schnell.
- **Alle Werte** stehen an einer Stelle: `ZWC` oben in `js/zwiel.js`. Die Wesen sind in `ZMC` in `js/zwiel_mobs.js` eingestellt, der Klang in `ZAC` in `js/zwiel_audio.js`.

## Was sich verändert

- **Licht:**
  - Dämmerung `zDark` 0,34, gleich bei Tag und Nacht, mit leicht grünlicher Farbe `zAmb`. In Höhlen gilt die eigene Farbe `zCave`.
  - Das Abendrot blendet aus (`PH.kMax` in `render.js`).
  - Die Lichtkarte bekommt grüne, wandernde Flecken. Schatten werden manchmal für einige Sekunden länger oder kürzer.
- **Boden und Wasser:** Bodenglanz in Lindgrün, Wasser spiegelt grün. Dazu feiner Nebel in drei Schichten und Lichtverzerrungen.
- **Natur:**
  - Bäume (klassische Kronen und Deko-Bäume) bekommen Lichtadern bzw. pulsierende Lichtknoten.
  - Gras pulsiert, Blätter schweben aus den Kronen.
  - Seltene Zwiel-Pflanzen senden Lichtwellen aus.
- **Anomalien** (`js/zwiel_geo.js`):
  - Durchscheinende geometrische Körper mit Drahtgitter und leuchtenden Kanten, in Pseudo-3D.
  - Klein, mittel und groß, manchmal eine riesige hoch oben. Auch in Höhlen.
  - Ihr Leuchten erhellt die Umgebung über die normale Lichtkarte.
- **Phänomene**, nie alle auf einmal, höchstens zwei gleichzeitig:

  | Stufe | Phänomene |
  |---|---|
  | häufig | Lichtkreise, Lichtwelle, Lichterreihen, Glyphen auf Felsen, Funkenzüge |
  | selten | Verzerrung, Geisterbäume, Formenschwarm, Wasserform |
  | äußerst selten | Riese im Hintergrund, alle Formen drehen sich gleich, riesige Form |

- **Monster:** An der Oberfläche bleibt die Hälfte der Monster-Spawns aus (`calmHostile`).

## Wesen (`js/zwiel_mobs.js`, Bilder `js/zwiel_wesen_art.js`)

Alle Wesen sind aus „Glaslicht“ gezeichnet (Stil des Schweblings): durchscheinend, mit heller Kante, Glanzbogen, leuchtendem Kern und Perlfäden. Sie erscheinen nur in ihrer Umgebung. Sie greifen nie an und sterben nicht.

| Wesen | Seltenheit | Wo | Verhalten | Bei einem Treffer |
|---|---|---|---|---|
| Schwebling | häufig | zwischen Bäumen, Höhlen | treibt in Pulszügen und hält bei Anomalien inne | stiebt davon und steigt weg |
| Funkenzug | häufig | Wasser, Ufer, Höhlen | Lichtfalter-Schwarm, wendet gemeinsam und bildet Figuren | zerstiebt in alle Richtungen |
| Scheuling | selten | Wald | Glashirsch: äst, lauscht, zerspringt bei Annäherung und erscheint weiter weg wieder | zerspringt sofort |
| Moosgänger | selten | bei Büschen | Blätterhügel, öffnet die Augen, wenn man still steht, und tappt auf Glasbeinen weiter | rennt weg und versteckt sich |
| Der Stille | äußerst selten | offenes Land, 12–17 Blöcke weg | steht still und hat kein Gesicht, löst sich bei Annäherung auf | löst sich auf |
| Formhüter | äußerst selten | bei Anomalien | holt kleine Formen über sich, verwandelt sie und lässt sie weiterziehen | lässt die Form los und geht |

Treffer kommen nur vom Nahkampf: Hook `G.swingHooks` in `attack()` in `game.js`. Schüsse gehen durch die Wesen hindurch.

## Musik und Klang (`js/zwiel_audio.js`)

- **Eigenes Stück:** 5/4-Takt, Viertel = 56, 12 Takte (etwa 64 s) in Terzverwandtschaft, mit Vibraphon, Celesta, Harfe, Streicherfläche und Kontrabass. Es klingt schwebend, schön und leicht unheimlich.
- **Quelle der Partitur:** `tools/zwiel_musik.py`. Daraus entstehen:
  - `js/zwiel_score.js`, die Notendaten für die prozedurale Wiedergabe,
  - `assets/zwiel/zwiel_loop.musicxml`,
  - mit `--export` über MuseScore 4 die Aufnahme `assets/zwiel/zwiel_loop.ogg`.
- **Wiedergabe:** Das Spiel spielt bevorzugt die Aufnahme als überlappende Schleife. Fehlt sie, spielt es dieselben Noten selbst.
- **Überblendung:**
  - Die normale Musik läuft über einen eigenen Unterbus `AU.musN` (in `audio.js`) und wird mit der Stärke der Phase leiser.
  - Die Zwiel-Musik wird im gleichen Maß lauter.
  - Im Kampf tritt Zwiel zurück und die Kampfmusik bleibt.
- **Geräusche:** wenige und leise, für Beginn, Ende, Pflanzenwellen, große Formen, Verzerrung, Riese, Gleichklang, Schwarm, Schwebling, Figur, Zerspringen, Stillen, Formhüter und Moosgänger. Jede Art hat einen Mindestabstand von 5 s.

## Anzeige

`js/phasehud.js` zeigt rechts neben der Heldenkarte ein kleines Pixel-Symbol mit **Tag**, **Nacht** oder **Zwiel**.

## Technik

- **Modular für weitere Phasen:** `js/phase.js` (`PH`) ist ein Register für Phasen mit Hooks für Wasser, Boden, Überdeckung, Leuchten, Dunkelheit, Umgebungslicht, Lichtkarte und Cel-Shading. Eine neue Phase meldet sich dort an. `PH.kMax` ist die Stärke der stärksten aktiven Phase.
- **Nichts sammelt sich an:** feste Obergrenzen für Formen, Pflanzen, Blätter, Partikel (160), Wesen je Art und Lichter (12). Was zu weit weg ist, verschwindet still.
- **Sauberes Ende:** Nach dem Ende sind Formen, Wesen, Partikel, Licht, Cel-Shading (`CELX`), Dunkelheit und Musikbus wieder im Ausgangszustand.
- **Leistung:** gemessen am Desktop, nicht auf einem Handy:

  | Situation | Zeichnen je Bild |
  |---|---|
  | Zwiel aus | ≈ 0,8 ms |
  | Zwiel an, typisch | ≈ 2,7 ms |
  | alle Phänomene auf einmal | ≈ 5,9 ms |

  Die Logik braucht unter 0,1 ms. Wesen-Bilder werden einmal gebacken und zwischengespeichert.

## Testen

- **URL-Parameter:** `?zwiel` (normal hinein) oder `?zwiel=fast` (sofort voll).
- **Konsole:**
  - `zwiel('start')`, `zwiel('fast')`, `zwiel('stop')` (langsam hinaus), `zwiel('off')` (sofort aus und alles zurücksetzen), `zwiel('state')`
  - `zwiel('phen', 'giant')`: ein bestimmtes Phänomen
  - `zwiel('wesen', 'scheu')`: ein Wesen neben der Figur
- **Musterbogen der Wesen:** `tools/zwiel_wesen.html`
- **Klangzustand:** `ZW.ZA.state()`

## Dateien

- **Neu:**
  - `js/phase.js`, `js/phasehud.js`
  - `js/zwiel.js`, `js/zwiel_geo.js`, `js/zwiel_mobs.js`, `js/zwiel_wesen_art.js`, `js/zwiel_audio.js`, `js/zwiel_score.js`
  - `tools/zwiel_musik.py`, `tools/zwiel_wesen.html`
  - `assets/zwiel/`
- **Kleine Hooks in bestehenden Dateien:**
  - `game.js`: `PH.tick`, `G.swingHooks`
  - `render.js`: Phasen-Hooks und Abendrot × `(1 - PH.kMax)`
  - `celshade.js`: `CELX`
  - `audio.js`: Bus `musN` und Exporte
  - `main.js`: Import
