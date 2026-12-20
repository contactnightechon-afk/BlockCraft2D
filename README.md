<div align="center">

# BlockCraft: A Pocket Adventure

**Ein 2D-Abenteuer in einer Blockwelt, die sich selbst malt.**
**Und ein offenes Experiment: Was entsteht, wenn ein Mensch mit eigenen Ideen und eine KI wirklich zusammen bauen?**

![Titelbild](art/gen/keyart.png)

`Alpha 1.0` · Vanilla JavaScript + Canvas · Browser & Android · ohne Engine · MIT-Lizenz

</div>

---

## 🇬🇧 In English

**BlockCraft is a 2D top-down adventure in a block world, and a long-running experiment in building a real game together with AI.**

I'm building it solo. The world, the lore, the characters and every design decision are mine. AI is my co-developer: it writes code with me, drafts variants, writes tests and explains the tech. This repo shows both sides openly, the game and the process, including plans, mistakes and fixes in [`docs/`](docs/).

**What's in it:** a world generated deterministically from a seed (continents, rivers, 20+ biomes, cave networks), cities with their own architecture and walkable floors, four switchable heroes with elemental skills, bosses with three learnable phases, four dimensions, 71 creature types, a three-act story, and *Zwiel*, an extremely rare third time of day. It's about 20,000 lines of plain JavaScript and Canvas 2D across 63 modules, with no engine, no framework and no build step. It runs in the browser and as an Android app.

**Why it matters to me:** I want to see for myself what AI can really do on a large, real project.
- **Where AI fails:** bugs that look correct, code that works in one generated world but soft-locks in another, and too much content that all feels the same.
- **How we catch it:** an automated story test bench plays the whole story through 20 worlds. It found 12 bugs, and every tested world now completes 120 of 120 quests.
- **What only a human can do:** taste, direction, story, and knowing when something feels right.
- **How the collaboration gets better:** every rule we write down in `docs/` carries over to the next session, so mistakes don't happen twice.

Every screenshot below is a real in-game capture, not an AI mock-up. The full write-up continues in German.

---

## Was für ein Projekt ist das?

BlockCraft ist zwei Dinge auf einmal.

**Erstens ein Spiel, das ich wirklich fertig machen will.** Es ist ein Top-down-Abenteuer in einer Blockwelt mit Bauen, Erkunden, Kämpfen und einer Geschichte, die einem nahegehen soll. Es ist keine Tech-Demo und kein Prototyp, den man nach einer Woche vergisst.

**Zweitens mein Versuch, KI von innen zu verstehen.** Ich will nicht nur lesen, was KI angeblich kann, sondern es selbst sehen, jeden Tag und an einem echten, großen Projekt:

- Wo ist sie stark, und wo macht sie Fehler, die richtig aussehen?
- Wie gut lernt sie aus Fehlern, und wie viel davon hängt an mir?
- An welcher Stelle braucht es einen Menschen, der Geschmack hat, Nein sagt und die Richtung vorgibt?
- Und was lerne ich selbst dabei?

Ich baue das allein. **Die Ideen, die Welt, die Geschichte und das Design kommen von mir, und jede Entscheidung treffe ich selbst.** Die KI schreibt mit mir Code, entwirft Bilder, schlägt Varianten vor, prüft und erklärt. Das Repo zeigt beides ehrlich: das Spiel und den Weg dahin, mit allen Plänen, Fehlern und Korrekturen im Ordner [`docs/`](docs/).

## Worum geht's im Spiel?

Du wachst in einer Welt auf, die jemand gemalt hat, und durch den Himmel geht ein Riss. Seitdem fehlt jedem Gebiet seine Farbe. Du heißt **Brix**, du weißt nicht, wer du bist, und die Farbe an deinen Händen ist dein eigener Pinselstrich.

Du baust ab, baust auf, stellst her und kämpfst, mit vier Helden, zwischen denen du jederzeit wechseln kannst. Dazu kommt eine richtige Geschichte mit Dialogen, Gefährten, einem Rivalen und einem Kult, der etwas wiederbeleben will, das besser tot bleibt. Sie beginnt warm und witzig und wird zum Ende hin dunkel und traurig.

Mein wichtigster Grundsatz für die Welt ist: **Jeder Ort hat einen Grund.** Flüsse laufen durch Täler, Städte stehen da, wo man wirklich bauen kann, und Tiere haben einen Tagesablauf. Manches findet man einfach so, ohne Belohnung und ohne Quest-Pfeil.

---

## Bilder aus dem Spiel

Alles hier sind echte Aufnahmen aus dem laufenden Spiel. Nichts ist nachgemalt und nichts ist eine KI-Vorschau.

### Vier Helden, vier Elemente

| | |
|---|---|
| ![Brix setzt Vulkanherz ein](docs/bilder/held_brix.jpg) | ![Mira setzt Gezeitenwelle ein](docs/bilder/held_mira.jpg) |
| **Brix** · Bergmann, Glut: *Vulkanherz* lässt den Boden um ihn explodieren | **Mira** · Quellhüterin, Flut: *Gezeitenwelle* rollt durch alles in einer Linie |
| ![Volt setzt Sturmkrone ein](docs/bilder/held_volt.jpg) | ![Fern setzt Waldseele ein](docs/bilder/held_fern.jpg) |
| **Volt** · Sturmläufer, Blitz: *Sturmkrone* springt als Kettenblitz von Gegner zu Gegner | **Fern** · Waldläuferin, Moos: *Waldseele* heilt die Gruppe und schadet allem im Kreis |

### Bosse

| | |
|---|---|
| ![Bosskampf gegen den Glutwyrm](docs/bilder/boss_glutwyrm.jpg) | ![Bosskampf gegen den Abgrundkraken](docs/bilder/boss_krake.jpg) |
| **Glutwyrm:** Rote Felder kündigen den Feuerregen an, bevor er fällt | **Abgrundkrake:** taucht mitten in seinen eigenen Warnfeldern aus dem Sand auf |

Jeder Boss kämpft in drei Phasen mit einer festen Angriffsfolge, die man lernen kann, statt sich auf Würfelglück zu verlassen. Nach seinem Signaturangriff ist er kurz erschöpft, und jeder hat eine Elementschwäche. Man soll ihn mit Können schlagen, nicht nur mit Ausrüstung.

### Vier Dimensionen

| | |
|---|---|
| ![Sternenmeer](docs/bilder/dim_sternenmeer.jpg) | ![Flutenreich](docs/bilder/dim_flutenreich.jpg) |
| **Sternenmeer:** Kristallbäume am Rand des Bildes | **Flutenreich:** Korallenwälder auf rosa Sand |
| ![Glutreich](docs/bilder/dim_glutreich.jpg) | ![Skizzenreich](docs/bilder/dim_skizzenreich.jpg) |
| **Glutreich:** Basaltinseln in einem Lavameer | **Skizzenreich:** Hier ist die Welt nur vorgezeichnet. Du malst sie selbst aus. |

### Oberwelt, Städte, Höhlen und Zwiel

| | |
|---|---|
| ![Wald am Tag](docs/bilder/wald_tag.jpg) | ![Marktplatz von Thalaion](docs/bilder/stadt_marmorbund.jpg) |
| **Wald:** Riesenbäume, Birken, Raben und eine Kamelherde am Steppenrand | **Thalaion:** eine Marmorstadt mit Markt, Händlern und Gesprächen |
| ![Kristallgrotte](docs/bilder/hoehle_kristallgrotte.jpg) | ![Zwiel](docs/bilder/zwiel.jpg) |
| **Kristallgrotte:** Kristalle leuchten in der Tiefe | **Zwiel:** derselbe Wald wie links oben, aber in der seltenen dritten Tageszeit |

## Was schon drin ist

- **Eine Welt aus einem Seed:** Kontinente, Gebirgsketten, Täler, Flüsse mit Sandbänken und Stromschnellen, Seen. Dazu kommen über 20 Biome und Wälder, die wie ein Ökosystem aufgebaut sind, mit Rändern, Lichtungen und Unterholz. Höhlen bilden ein Netz aus Kammern und Hallen, und Weltwunder findet nur, wer wirklich erkundet.
- **Städte mit Kultur:** Ein Stadtplaner baut Lager, Dörfer, Städte und Metropolen mit Straßen, Markt, Mauern und Toren. Jede Kultur hat ihren eigenen Baustil, und die Häuser haben begehbare Stockwerke mit passender Einrichtung.
- **Vier Helden:** Jeder hat sein eigenes Element, eine Fertigkeit und einen Spezialangriff. Man wechselt mitten im Kampf zwischen ihnen.
- **71 Wesenarten**, davon 24 Tiere und 47 Monster, und jede spielt sich anders: Herden, Rudel, Jäger und Beute. Tiere kann man füttern, bis sie einem vertrauen. Angriffe werden sichtbar angekündigt.
- **Abenteuer:** eine Geschichte in drei Akten mit Prolog, Epilog und Nachspiel. Biom-Herzen mit Rätselketten und Gaben, die neue Wege öffnen. Vier Dimensionen, Bosse mit Phasen, Dungeons, Wetter, Tag und Nacht.
- **Zwiel:** eine extrem seltene dritte Tageszeit mit grünlichem Dämmerlicht, schwebenden geometrischen Formen und gläsernen Wesen, die es sonst nie gibt. Es gibt dafür keine Belohnung. Man erlebt es einfach, oder eben nicht.
- **Bauen und Herstellen:** 3.552 Blöcke, 3.972 Gegenstände, über 1.000 Rezepte.

---

## Wie Mensch und KI hier zusammenarbeiten

Am Anfang dachte ich, KI wäre ein Knopf, auf den man drückt, und dann kommt ein Spiel raus. So ist es nicht. Es ist eher eine Zusammenarbeit, in der jeder etwas anderes gut kann. Die KI hat Tempo, Ausdauer und kennt unglaublich viel Technik. Ich habe die Vision, den Geschmack und das Gefühl dafür, ob etwas stimmt. Keine Seite allein hätte dieses Spiel gebaut.

| Das kommt von mir | Dabei hilft die KI |
|---|---|
| Die Welt, die Lore, die Figuren und der Ton der Geschichte | Ausformulieren, Dialoge entwerfen und mir Ja/Nein-Fragen stellen, mit denen ich die Story Stück für Stück entscheide |
| Wie sich das Spiel anfühlen soll, und was schön ist und was nicht | Varianten nebeneinander bauen, damit ich vergleichen und wählen kann |
| Die Grundsätze, zum Beispiel „Jeder Ort hat einen Grund“ oder „zusammenhängende Gestaltung statt Menge“ | Diese Grundsätze in Code umsetzen, über mehr als 20.000 Zeilen hinweg |
| Spielen, spüren und merken, wenn etwas falsch ist | Ursachen suchen, Fehler beheben und automatische Tests schreiben |
| Nein sagen, zurückdrehen und neu entscheiden | Alles aufschreiben, damit nichts verloren geht |

Jede größere Änderung läuft gleich ab, und das ist alles im Repo nachvollziehbar:

1. **Konzept mit Abstimmung:** Die KI schreibt einen Plan mit Varianten und einer ehrlichen Selbstkritik. Ich stimme auf einer Konzeptseite zu jedem Punkt ab: ✓ gut, ~ ändern, ✗ nicht gut. Bis dahin wird am Spiel nichts geändert. Beispiele sind [`docs/MASTERPLAN_3_0.md`](docs/MASTERPLAN_3_0.md) und [`tools/*_konzept.html`](tools/).
2. **Musterbogen:** Neue Grafik sehe ich zuerst als Bogen mit echten Spielbildern und wähle dort aus. Pixel-Art, die ich schon abgesegnet habe, wird nie stillschweigend ersetzt.
3. **Einbau:** Erst danach kommt sie ins Spiel.
4. **Prüfstand:** Automatische Tests laufen über viele Welten, danach folgt ein Vergleich von vorher und nachher.

Die Geschichte ist das beste Beispiel für diese Symbiose. Ich hatte die grobe Lore im Kopf und wollte trotzdem selbst überrascht werden. Die KI hat mir Runde für Runde Fragen gestellt, ich habe entschieden, und so ist ein Gerüst für 12 bis 20 Stunden Story entstanden ([`docs/GESCHICHTE.md`](docs/GESCHICHTE.md)). Die Ideen sind meine, die Fleißarbeit haben wir zusammen gemacht.

## Wo KI an ihre Grenzen kommt

Das ist der Teil, der mich am meisten interessiert. Die folgenden Beispiele sind alle echt und stammen aus diesem Projekt.

**1. Fehler, die richtig aussehen.**
Möbel speichern ihre Blickrichtung in ein paar Bits. „Osten“ ergab zufällig dieselbe Zahl wie die ID von roten Blättern. Der Code sah sauber aus, aber jede Laterne, Bank oder Kommode, die nach Osten gedreht war, bekam plötzlich eine rosa Baumkrone. Aufgefallen ist das erst, als ich mir Bilder aus dem Spiel angesehen habe. ([`docs/BLICKRICHTUNG.md`](docs/BLICKRICHTUNG.md))

**2. Was in einer Welt geht, geht nicht in jeder.**
Die Welt entsteht jedes Mal neu aus einem Seed. Eine Quest funktionierte in der Testwelt, hing aber in anderen Welten fest. Eine Figur erschien zum Beispiel nur, wenn genau während der Quest ein Boss besiegt wurde. In Welt 8888 fand das Spiel den Seestein nicht, weil an der Stelle inzwischen Land war. Die KI hat das beim Schreiben nicht vorhergesehen. Gelöst haben wir das mit einem **Story-Prüfstand**: Er spielt die ganze Geschichte automatisch in 20 Welten durch und hat dabei 12 Fehler gefunden. Danach lief jede geprüfte Welt mit **120 von 120 Quests** durch. ([`docs/PRUEFSTAND.md`](docs/PRUEFSTAND.md))

**3. KI kann nicht fühlen, ob etwas Spaß macht.**
Der Prüfstand weiß, ob eine Quest erreichbar ist. Er weiß nicht, ob ein Kampf fair ist, ob ein Text berührt oder ob sich das Spiel auf dem Handy gut anfühlt. Das steht dort auch genau so drin. Diesen Teil kann nur ein Mensch übernehmen.

**4. Mehr ist nicht besser.**
KI fügt gern noch mehr hinzu. Bei einer ehrlichen Bestandsaufnahme kam heraus, dass alle 21 Biome mit derselben Schablone gebaut waren und dass sich 12 Bosse etwa 20 gemeinsame Angriffe teilten. Es gab also viele Inhalte, aber sie fühlten sich alle gleich an. Seitdem gilt **„zusammenhängende Gestaltung statt Menge“**, denn mehr Bäume ergeben noch keinen besseren Wald. Die Bosse haben daraufhin feste Phasen, eigene Angriffsfolgen und Schwächen bekommen. ([`docs/MASTERPLAN_3_0.md`](docs/MASTERPLAN_3_0.md))

**5. Bildgenerierung verspricht mehr, als sie hält.**
KI-Bilder sehen schnell beeindruckend aus, passen aber oft nicht zusammen oder sind einfach misslungen. KI-Vorschauen zeigen außerdem gern ein Spiel, das es so gar nicht gibt. Deshalb gelten feste Regeln: Musterbögen werden aus echten Spielbildern gebaut, Deko steht in sinnvollen Szenen statt zufällig nebeneinander, und Grundtexturen kommen aus einem festen 16×16-Atlas. Auch die Bilder in dieser README hat das Spiel selbst aufgenommen.

**6. KI vergisst.**
Zwischen zwei Sitzungen weiß die KI nicht mehr, was wir besprochen haben. Deshalb steht jede Entscheidung, jede Regel und jeder Befund in [`docs/`](docs/). Diese Dokumentation ist das Gedächtnis des Projekts, für die KI und für mich.

## Was ich dabei lerne

Mit diesem Projekt lerne ich nicht nur, wie man ein Spiel baut, sondern auch, wie man mit KI denkt.

- **Technik, die ich vorher nicht kannte:** Seeds und deterministische Generierung, Chunks, Rauschfunktionen, Wegfindung mit A*, Speichern mit IndexedDB, Bildbudgets in Millisekunden, und wie man eine APK ohne Gradle baut. Zu jedem System gibt es eine Doku, die nicht nur erklärt, *was* es tut, sondern auch *warum*.
- **Prüfen statt glauben:** Wenn die KI sagt „funktioniert“, heißt das erst mal nichts. Ich habe gelernt, nach Belegen zu fragen, also nach Messwerten, Testläufen in vielen Welten und Bildern aus dem echten Spiel.
- **Gute Aufträge geben:** Je klarer ich sage, was ich will und was nicht, desto besser wird das Ergebnis. Ein Satz wie „Jeder Ort hat einen Grund“ bewirkt mehr als hundert Einzelwünsche.
- **Wie die KI mit mir besser wird:** Jede Regel, die ich einmal aufschreibe, gilt ab dann für jede weitere Sitzung. So wächst mit dem Spiel auch die Zusammenarbeit, und Fehler passieren nicht zweimal.
- **Wo ich unersetzbar bin:** Geschmack, Richtung, Geschichte und das Gefühl dafür, wann etwas stimmt. Das kann mir keine KI abnehmen, und genau das macht das Spiel zu meinem.

---

## Wie es unter der Haube funktioniert

Ich wollte, dass das Spiel überall läuft. Deshalb gibt es **keine Engine, kein Framework und keinen Build-Schritt**, nur reines JavaScript (ES-Module) und Canvas 2D, verteilt auf über 60 Module.

**Spielschleife** ([`js/main.js`](js/main.js))
- Zuerst werden Daten und Bilder geladen. Danach läuft in jedem Bild der Ablauf `update → draw → UI`.
- Bildschirme mit 120 oder 144 Hz werden auf etwa 60 Bilder pro Sekunde gedrosselt. Das halbiert die Arbeit, und das Handy bleibt kühler.
- Eine **Grafik-Automatik** misst die echte Bildrate und senkt bei Bedarf erst die Pixeldichte, dann schaltet sie Licht und Schatten ab.
- Gespeichert wird automatisch alle 20 Sekunden und beim Verlassen, in IndexedDB.

**Welt** ([`js/world.js`](js/world.js), [`js/landscape.js`](js/landscape.js), [`js/cities.js`](js/cities.js))
- Die Welt besteht aus Chunks mit 32×32 Feldern. Jedes Feld hat Boden, Block, Zusatzdaten und Höhe.
- Ebenen: 0 ist die Oberwelt, darunter liegen die Tiefen, ab Ebene 50 kommen die Obergeschosse der Häuser mit denselben Koordinaten wie die Oberwelt, und ab 100 liegen die Dimensionen.
- Alles entsteht **deterministisch aus dem Seed** über Hash- und Rauschfunktionen: erst das Gelände, dann Wasser, Klima, Boden, Pflanzen, Tiere und Städte. Dieselbe Welt sieht deshalb immer gleich aus, und gespeichert werden nur die Änderungen des Spielers.
- Ein Oberflächen-Chunk braucht etwa 9 bis 13 ms und wird danach gecacht.

**Darstellung** ([`js/render.js`](js/render.js), [`js/celshade.js`](js/celshade.js))
- Der Boden wird als Bild gebacken, höchstens einmal pro Bild.
- Das Cel-Shading legt sich um die Zeichenfunktion: Jedes Sprite wird einmal schattiert und dann gemerkt. Neue Sprites bekommen ein Zeitbudget pro Bild (am Handy 2,5 ms, am PC 5 ms). Was nicht mehr reinpasst, kommt im nächsten Bild dran.
- Licht, Nebel und Effekte entstehen in der Welt aus Blöcken und Pixeln, nicht als Filter über dem Bildschirm.

**Kämpfe** ([`js/game.js`](js/game.js), [`js/bosses.js`](js/bosses.js))
- Vier Helden mit Element (Glut, Flut, Blitz, Moos), Fertigkeit und Spezialangriff. Der Spezialangriff lädt sich durch Treffer und Fertigkeiten auf.
- Bosse haben eine eigene Steuerung: drei Phasen, feste Angriffsfolgen, Bodenwarnungen als rote Felder im Raster, Erschöpfung nach dem Signaturangriff und Unverwundbarkeit beim Phasenwechsel.

**Erweiterbar über Hooks**
- Neue Systeme hängen sich ein, ohne dass der Kern umgeschrieben werden muss: Weltphasen über `addPhase` (so kam Zwiel dazu), Mechaniken für Wesen über `killHooks` und `swingHooks`.
- Die 71 Wesen teilen sich einen Werkzeugkasten (`js/mobkit.js`). 40 Wesen gleichzeitig kosten zusammen etwa 0,04 ms pro Bild.

**Daten** ([`data/`](data/))
- Blöcke, Gegenstände und Rezepte stehen in JSON, die Texturen in einem Atlas. Im Code werden Namen in IDs aufgelöst, damit keine fest eingetragene Zahl stillschweigend falsch ist.

**Testen** ([`tools/`](tools/))
- `pruefstand_story.js` spielt die Geschichte Quest für Quest in vielen Welten durch, mit A*-Wegsuche nach den echten Laufregeln.
- `pruefstand_bilder.js` macht Bilder-Rundgänge durch Städte, Höhlen, Dimensionen und Tageszeiten.
- `mobt()` in der Konsole testet die Wesen, und `?nosave=1` öffnet ein Testfenster mit eigenem Speicher.

**Android** ([`android/`](android/), [`tools/build_apk.py`](tools/build_apk.py))
- Eine WebView-Hülle, gebaut mit einem eigenen Skript ohne Gradle: aapt2, javac, d8, zipalign und apksigner.

## Selbst spielen

Das Spiel benutzt ES-Module und braucht deshalb einen kleinen lokalen Webserver. Ein Doppelklick auf `index.html` reicht leider nicht.

```bash
git clone https://github.com/contactnightechon-afk/BlockCraft2D.git
cd BlockCraft2D
python -m http.server 8000
```

Dann im Browser **http://localhost:8000** öffnen, am besten in Chrome oder Edge. Auf dem Handy das Gerät quer halten.

## Wie es weitergeht

- Eigene Arenen für die Bosse, damit jeder Kampf auch einen eigenen Ort hat
- Benannte Großregionen, damit jede Gegend ein eigenes Gesicht bekommt
- Rätsel, die man nicht einfach durch Graben oder Weglaufen umgehen kann, und ein Prüfstand, der beweist, dass jedes davon lösbar ist
- Auf echten Geräten testen und die Android-Version veröffentlichen
- Die Geschichte mit Story-Updates weitererzählen, denn der wahre Name des Malers ist noch offen

## Ordner

| Ordner | Inhalt |
|---|---|
| `js/` | Der ganze Spielcode |
| `css/` | Oberfläche |
| `data/` | Blöcke, Gegenstände, Rezepte, Texturatlas |
| `assets/` | Sprites, Klänge, Musik |
| `art/` | Quellbilder und Musterbögen |
| `docs/` | Pläne, Konzepte, Geschichte und Prüfberichte, also das Gedächtnis des Projekts |
| `tools/` | Prüfstände, Konzeptseiten, Build- und Hilfsskripte |
| `android/` | Android-Hülle (WebView) |

## Lizenz

[MIT](LICENSE). Du darfst den Code nutzen, ändern und weitergeben, solange der Lizenzhinweis dabei bleibt.

<div align="center">

*Die Welt ist der Inhalt. Die Ideen sind meine. Die KI hilft mir, sie zu bauen.*

</div>
