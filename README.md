<div align="center">

# BlockCraft: A Pocket Adventure

**Ein 2D-Abenteuer in einer Blockwelt, die sich selbst malt. Ohne Engine, komplett im Browser und auf dem Handy.**

![Titelbild](art/gen/keyart.png)

`Alpha 1.0` · Vanilla JavaScript + Canvas · Browser & Android · MIT-Lizenz

</div>

---

## Worum geht's?

Du wachst in einer Welt auf, die jemand gemalt hat, und durch den Himmel geht ein Riss. Seitdem fehlt jedem Gebiet seine Farbe. Du heißt **Brix**, du weißt nicht, wer du bist, und die Farbe an deinen Händen ist dein eigener Pinselstrich.

BlockCraft: A Pocket Adventure ist ein Top-down-Abenteuer, irgendwo zwischen einem Blockbau-Spiel und einem klassischen 2D-Rollenspiel: Du baust ab, baust auf, stellst her und kämpfst, und dazu gibt es eine richtige Geschichte mit Dialogen, Gefährten, einem Rivalen und einem Kult, der etwas wiederbeleben will, das besser tot bleibt.

Das Wichtigste für mich ist dabei: **Jeder Ort hat einen Grund.** Ich will keine Welt, in der zufällig Zeug herumsteht. Flüsse laufen durch Täler, Städte stehen da, wo man wirklich bauen kann, Tiere haben einen Tagesablauf, und manche Dinge findet man einfach so, ohne Belohnung und ohne Quest-Pfeil.

## Ein paar Bilder aus dem Spiel

Das sind echte Aufnahmen aus dem laufenden Spiel, nichts nachgemalt.

| | |
|---|---|
| ![Bosskampf gegen den Glutwyrm](docs/bilder/bosskampf_glutwyrm.jpg) | ![Kristallgrotte in den Schieferhallen](docs/bilder/hoehle_kristallgrotte.jpg) |
| **Glutreich:** Bosskampf gegen den Glutwyrm | **Höhlen:** eine Kristallgrotte in den Schieferhallen |
| ![Insel im Flutenreich](docs/bilder/wasserreich.jpg) | ![Sternenmeer](docs/bilder/sternenmeer.jpg) |
| **Flutenreich:** Inseln, Korallen, Palmen | **Sternenmeer:** eine Dimension am Rand des Bildes |

## Was schon drin ist

**Eine Welt, die aus einem Seed entsteht**
- Kontinente, Gebirgsketten, Täler, Flüsse mit Sandbänken und Stromschnellen, Seen in Becken, alles chunkweise und deterministisch
- Über 20 Biome mit eigenem Bewuchs. Der Wald ist ein Ökosystem mit Waldrändern, Lichtungen, Kronenschatten und Unterholz, keine Bäume per Zufallsgenerator.
- Höhlen als Netz aus Kammern, Hallen und Gängen, mit unterirdischen Seen, Lavabecken und Kristalladern
- Weltwunder, die man nur findet, wenn man wirklich erkundet: versteinerter Hain, Mondsee, Riesengebein, eine überwucherte Stadt und noch mehr

**Städte mit Kultur**
- Ein Stadtplaner baut Lager, Dörfer, Städte und Metropolen mit Straßennetz, Marktplatz, Stadtmauer, Toren und Vierteln
- Jede Kultur hat ihren eigenen Baustil, vom Felsclan über den Marmorbund bis zur Lichtstadt
- Begehbare Häuser mit mehreren Stockwerken und Einrichtung, die zum Zweck passt (Schmiede, Taverne, Bibliothek, Tempel …)
- Möbel, Marktstände und Laternen schauen in die richtige Richtung, Stadttore öffnen sich, wenn man näher kommt

**Lebendige Wesen**
- 71 Arten: 24 Tiere und 47 Monster, und jede spielt sich anders
- Herden, Rudel, Jäger und Beute: Füchse jagen Hasen, Wölfe jagen Schafe, und der Hase flüchtet in seinen Bau
- Tiere kann man füttern, bis sie einem vertrauen und folgen. Ein Schlag, und das Vertrauen ist weg.
- Angriffe werden sichtbar angekündigt, keine Treffer aus dem Nichts

**Abenteuer**
- Eine Geschichte in drei Akten mit Prolog, Gefährten, Rückblenden in Skizzen-Optik und einem Ende, das wehtun soll
- Biom-Herzen mit Rätselketten und Wächtern. Wer eins heilt, bekommt eine Gabe, die neue Wege öffnet (gleiten, Wasser einfrieren, Lichtstrahlen lenken …)
- Vier Dimensionen: Sternenmeer, Flutenreich, Glutreich und Skizzenreich, wo man die Welt buchstäblich ausmalt
- 12 Bosse, Dungeons mit Schlüssel-Schloss-Aufbau, Wetter, Tag und Nacht
- **Zwiel:** eine extrem seltene dritte Tageszeit. Grünliches Dämmerlicht, schwebende geometrische Formen und Wesen, die es sonst nie gibt. Keine Belohnung, keine Aufgabe, man erlebt es einfach.

**Bauen & Herstellen**
- 3.552 Blöcke, 3.972 Gegenstände, über 1.000 Rezepte
- Abbauen, Bauen, Böden einzeln setzen, Werkzeugstufen, Schmelzen, Kochen

## Technik

Ich wollte, dass das Spiel überall läuft, also gibt es **keine Engine, kein Framework und keinen Build-Schritt.**

- **Reines JavaScript** (ES-Module) und **Canvas 2D**, über 60 Module
- Die Welt wird in Chunks aus dem Seed erzeugt und gecacht. Ziel ist, dass sie im Browser **und** auf dem Handy flüssig läuft.
- Licht, Schatten, Nebel, Cel-Shading und Effekte werden direkt in der Welt gezeichnet, als Blöcke und Pixel, nicht als Filter über dem Bildschirm
- Touch-Steuerung mit Joystick und Aktionsknöpfen, im Browser auch mit Tastatur und Maus
- Android-App als WebView, gebaut mit einem eigenen Skript ganz ohne Gradle (`tools/build_apk.py`)
- Eigene Prüfstände, die die Welt mit vielen Seeds automatisch durchtesten (`tools/pruefstand*.js`): Ist alles erreichbar? Sind die Rätsel lösbar? Gibt es Fehler in der Konsole?

## Selbst spielen

Weil das Spiel ES-Module benutzt, braucht es einen kleinen lokalen Webserver. Ein Doppelklick auf die `index.html` reicht leider nicht.

```bash
git clone https://github.com/contactnightechon-afk/BlockCraft2D.git
cd BlockCraft2D
python -m http.server 8000
```

Dann im Browser **http://localhost:8000** öffnen. Am besten in Chrome oder Edge. Auf dem Handy quer halten.

## Wie ich arbeite

BlockCraft ist mein eigenes Projekt, ich mache das allein. Ideen, Story, Welt, Design und jede Entscheidung kommen von mir. Beim Code und bei Bildentwürfen nutze ich KI als Werkzeug. Wie ich dabei vorgehe, ist im Repo dokumentiert:

1. **Konzept:** Erst wird geplant und abgestimmt (`docs/`, `tools/*_konzept.html`)
2. **Musterbogen:** Neue Grafik sehe ich mir zuerst als Musterbogen an, bevor sie ins Spiel kommt
3. **Einbau:** Dann kommt sie ins Spiel
4. **Prüfstand:** Danach wird automatisch getestet und vorher mit nachher verglichen

Die Pläne, Analysen und Entscheidungen liegen alle im Ordner [`docs/`](docs/). Für den Anfang lohnen sich der [Masterplan](docs/MASTERPLAN_3_0.md), die [Geschichte](docs/GESCHICHTE.md) und [Zwiel](docs/ZWIEL.md).

## Wie es weitergeht

- Die Hauptgeschichte zu Ende schreiben (geplant sind 12–20 Stunden) und später mit Story-Updates weitererzählen
- Bosse mit eigenen Arenen, Phasen und Schwachstellen statt gemeinsamer Angriffe
- Benannte Großregionen, damit jede Gegend ihr eigenes Gesicht bekommt
- Mehr Rätselarten, die man nicht durch Graben oder Laufen umgehen kann
- Auf echten Geräten testen und die Android-Version veröffentlichen

## Ordner

| Ordner | Inhalt |
|---|---|
| `js/` | Der ganze Spielcode |
| `css/` | Oberfläche |
| `data/` | Blöcke, Gegenstände, Rezepte, Texturatlas |
| `assets/` | Sprites, Klänge, Musik |
| `art/` | Quellbilder und Musterbögen |
| `docs/` | Pläne, Konzepte, Geschichte, Prüflisten |
| `tools/` | Prüfstände, Konzeptseiten, Build- und Hilfsskripte |
| `android/` | Android-Hülle (WebView) |

## Lizenz

[MIT](LICENSE). Du darfst den Code nutzen, ändern und weitergeben, solange der Lizenzhinweis dabei bleibt.

<div align="center">

*Die Welt ist der Inhalt.*

</div>
