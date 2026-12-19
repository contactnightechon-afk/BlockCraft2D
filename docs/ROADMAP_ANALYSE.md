# BlockCraft: A Pocket Adventure – Bestandsaufnahme & Entwicklungs-Roadmap

Stand 11.12.2026. Grundlage: der gesamte Code (`js/*.js`, `css`, `index.html`, Daten), dazu ein Durchspiel im Test-Fenster
(Titelbild, Startdorf, Dialoge, alle Menüs und Reiter, Kampf, Höhle, Nacht, Handy quer und hoch).
Während dieser Analyse wurde am Spiel nichts verändert. Ausnahmen sind die vier Dinge, die du ausdrücklich verlangt hast (Liste ganz unten).

**So ist jeder Punkt aufgebaut**
- **Art:** 🔹 kleine Optimierung · 🔶 umfangreiche Überarbeitung · 🆕 neues System
- **Befund:** ✔ nachgewiesen (im Spiel oder im Code geprüft) · ◐ funktioniert, ist aber schwach · ○ Idee für neue Inhalte
- Danach folgen Zustand → Schwachstelle → Vorschlag → Ergebnis.

---

## 0. Die wichtigsten Baustellen (Kurzfassung)

1. **Rätsel sind keine Rätsel** (2.1–2.4): Lösung steht daneben, Belohnung oft frei erreichbar.
2. **Die Geschichte schweigt nach dem Prolog** (1.1–1.5): keine Szenen in Kapitel III–V, kein Ende, Kult ohne Gesicht.
3. **Erster Eindruck** (6.1, 7.1): Startdorf als alter Kastenbau, keine Einführung, 8 Knöpfe am Handy.
4. **Spielwelt ohne Leben** (6.x, 8.x): kein Wetter, Tiere ohne Zweck, Bewohner ohne Tagesablauf, keine Umgebungsgeräusche.
5. **Langzeitmotivation** (4.x, 10.x): kaum Gründe für Münzen, Ausrüstung ohne Tiefe, wiederholte Bosse, kaum Sammel- oder Bausysteme mit Ziel.
6. **Oberfläche** (11.x): Menüs pausieren nicht, Herstellen mit 1793 Rezepten, Karte ohne Fog-of-War, viele kleine Text- und Layoutfehler.

---

## 1. Geschichte, Quests & Dialoge

### 1.1 Story-Szenen fehlen ab Kapitel II
- **Art:** 🔶 · **Befund:** ✔ (`story.js`: STORYTALK nur für p1, p8, c2b)
- **Zustand:** Erzählt wird über Questzeilen. Echte Gesprächsszenen gibt es nur bei Ansel (Prolog) und beim Vorarbeiter.
- **Schwachstelle:** Ab Kapitel III erlebt man die Geschichte als Liste von Aufgaben. Es gibt keine Wendepunkte, keine Gefühle, keine Figuren.
- **Vorschlag:** Je Kapitel 2–4 Szenen (Ankunft, Wendepunkt, Abschluss) mit Porträts, Kamerafahrt zum Ort und kurzen Bewegungen der Figuren. Dazu ein kleines Szenen-Werkzeug (Liste aus „sagt / läuft / Kamera / Effekt“).
- **Ergebnis:** Jedes Kapitel hat einen spürbaren Anfang und ein Ende, und man will wissen, wie es weitergeht.

### 1.2 Kein Ende der Hauptgeschichte
- **Art:** 🔶 · **Befund:** ✔ (nach c5b „Das Fragment“ folgt nichts)
- **Zustand:** Nach der letzten Quest ist einfach Schluss: kein Abspann, keine Rückkehr zu Ansel, kein Epilog.
- **Schwachstelle:** Der größte Moment des Spiels verpufft. Es fehlt auch der Übergang ins freie Weiterspielen.
- **Vorschlag:** Finale (Riss schließen) mit Bosskampf, Abschlussszene im Lichtungshain und Abspann. Danach ein „Nachspiel“-Kapitel mit offenen Zielen (Herzen, Wunder, Dimensionen).
- **Ergebnis:** Ein klarer Abschluss, danach bleibt die Welt bewusst offen.

### 1.3 Der Kult hat kein Gesicht
- **Art:** 🔶 · **Befund:** ✔ (Kultisten nur als Gegnertyp und Lager)
- **Zustand:** Der Hauptgegner besteht aus namenlosen Kultisten und Kultlagern ohne Geschichte.
- **Schwachstelle:** Ohne Anführer, Motiv und Notizen gibt es keine Spannung und keinen Grund, die Lager zu erkunden.
- **Vorschlag:** Eine benannte Anführerfigur mit Motiv (Bezug zur Weltlegende: der Riss im Bild), Unterführer je Kapitel, Notizen und Befehle in Lagern, Gefangene zum Befreien.
- **Ergebnis:** Der Kult wird zu einem Gegner, über den man etwas wissen will.

### 1.4 Gefährten treten ohne eigene Geschichte bei
- **Art:** 🔶 · **Befund:** ✔ (Mira, Volt und Fern kommen je mit einer Sprechblase)
- **Zustand:** Beitritt per Banner und einem Satz. Danach sagen sie nie wieder etwas.
- **Schwachstelle:** Die vier Helden sind Kampfwerkzeuge, keine Figuren. Bindung entsteht nicht.
- **Vorschlag:** Je Gefährte eine eigene Beitrittsquest, Lagerfeuer-Gespräche (beim Rasten), kurze Kommentare an Orten und eine persönliche Quest in der Spätphase.
- **Ergebnis:** Die Gruppe fühlt sich wie eine Gruppe an.

### 1.5 „Der Sturmläufer“ zählt irgendeinen Boss
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Der Questtext verspricht einen Gefangenen in einem Dungeon. Gezählt wird aber jeder Boss, und Volt erscheint dann per Banner, egal wo.
- **Schwachstelle:** Text und Spiel widersprechen sich. Die Befreiung ist kein Erlebnis.
- **Vorschlag:** Ein fester Dungeon mit Zelle. Volt steht dort, man befreit ihn nach dem Boss.
- **Ergebnis:** Die Quest erfüllt, was sie verspricht.

### 1.6 „Drei Siegel“ verlangt vier Bosse
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Titel „Drei Siegel“, Ziel „Besiege insgesamt 4 Bosse“.
- **Schwachstelle:** Wirkt wie ein Fehler.
- **Vorschlag:** Titel oder Zahl angleichen und das Ziel auf bestimmte Siegelorte beziehen.
- **Ergebnis:** Stimmige Quest.

### 1.7 Quest-Pfeil fehlt bei vielen Zielen
- **Art:** 🔶 · **Befund:** ✔ (`questTarget` kennt keine Herzen, Kills, Tiefe oder Dimensionen)
- **Zustand:** Kein Pfeil bei „Heile n Herzen“ (c2g, c3g, c4f, e4), bei Kill-Quests, beim Vorarbeiter außerhalb einer Kupferstadt, unter der Erde und in Dimensionen.
- **Schwachstelle:** Gerade bei langen Zielen weiß man nicht, wohin.
- **Vorschlag:** Für jede Zielart eine Zielregel: nächstes bekanntes Herz, nächstes Kultlager, nächste Leiter oder nächster Abstieg, Siegelstätten in Dimensionen. Wenn nichts bekannt ist, ein Hinweis „Frag in Siedlungen nach …“.
- **Ergebnis:** Man ist nie ratlos, ohne dass das Spiel alles vorgibt.

### 1.8 Fortschritt x/n fehlt bei Herzen, Bossen und Tiefe
- **Art:** 🔹 · **Befund:** ✔ (`ui.js` Questbox)
- **Zustand:** Der Zähler steht nur bei Holz, Stein, Kills, Rätseln, Wegsteinen und Fragmenten.
- **Schwachstelle:** Bei Herzen, Bossen und Tiefe sieht man nicht, wie weit man ist.
- **Vorschlag:** Zähler für alle Zielarten.
- **Ergebnis:** Einheitliche Questanzeige.

### 1.9 „Rosa auf der Karte“ ohne Legende
- **Art:** 🔹 · **Befund:** ✔ (c1h-Text; Karte zeigt ein rosa Quadrat, die Legende kennt es nicht)
- **Zustand:** Herzen sind rosa markiert, die Legende nennt nur Siedlung, Dungeon, Ort und Du.
- **Schwachstelle:** Der Questtext verweist auf etwas, das die Karte nicht erklärt.
- **Vorschlag:** Die Legende um Herz, Leiter, Wegstein und Wunder ergänzen, mit eigenen Symbolen statt bunter Quadrate.
- **Ergebnis:** Die Karte ist selbsterklärend.

### 1.10 Biom-Herzen werden nie vorgestellt
- **Art:** 🔹 · **Befund:** ✔ (deine Rückmeldung „wusste nicht, dass das existiert“)
- **Zustand:** Das Wort fällt zum ersten Mal als Auftrag. Gaben stehen im Siegel-Reiter als „???“.
- **Schwachstelle:** Eines der besten Systeme bleibt unbemerkt und ohne Anreiz.
- **Vorschlag:** Ansel oder eine Seherin erzählt im Prolog davon. Die erste Gabe wird beim ersten Herzen groß gezeigt, und im Siegel-Reiter steht die Gabe von Anfang an sichtbar.
- **Ergebnis:** Spieler wollen die Herzen von sich aus finden.

### 1.11 Bewohner wiederholen sich nach wenigen Gesprächen
- **Art:** 🔶 · **Befund:** ✔ (3 Sätze je Volk und 1 Rollensatz in `story.js`)
- **Zustand:** Nach zwei, drei Gesprächen kennt man alle Sätze eines Volkes.
- **Schwachstelle:** Die Städte sind groß, aber die Menschen darin wirken leer.
- **Vorschlag:** Satzbausteine nach Volk × Rolle × Tageszeit × Kapitel × Ort (z. B. nahes Herz geheilt) mit 15–30 Sätzen je Volk. Dazu Gerüchte, die auf echte Orte in der Nähe zeigen („Im Osten soll eine Sonnenuhr stehen …“).
- **Ergebnis:** Gespräche geben Hinweise und Stimmung, statt sich zu wiederholen.

### 1.12 Bewohner reagieren nicht auf Fortschritt
- **Art:** 🔶 · **Befund:** ✔
- **Zustand:** Geheilte Herzen, besiegte Bosse und Kapitel ändern nichts an Dialogen oder Orten.
- **Schwachstelle:** Die Welt merkt nicht, was der Spieler tut.
- **Vorschlag:** Merker je Region (Herz geheilt, Kultlager zerstört), die Dialoge, Händlerware und Deko (Feste, Banner) verändern.
- **Ergebnis:** Der Spieler sieht die Wirkung seiner Taten.

### 1.13 „Über dein Volk“: falscher Artikel
- **Art:** 🔹 · **Befund:** ✔ (`game.js` talkTo: „Wir sind das ' + civ.n“)
- **Zustand:** Ergibt „Wir sind das Kupferbund“, „das Marmorbund“, „das Staubgrund“, „das Lichtstadt“.
- **Schwachstelle:** Grammatikfehler in jedem Gespräch mit diesen Völkern.
- **Vorschlag:** Den Artikel je Volk in `CIVS` speichern (der/die/das).
- **Ergebnis:** Korrekte Sätze.

### 1.14 „Lehre mich“ verrät Farbfragmente
- **Art:** 🔹 · **Befund:** ✔ (Gelehrte zitieren `LORE[(seed + Tag) % n]`)
- **Zustand:** Gelehrte, Priesterinnen und Seherinnen sagen dieselben Texte auf, die man als seltene Farbfragmente an Steinen sammeln soll.
- **Schwachstelle:** Der Sammelwert der Fragmente geht verloren.
- **Vorschlag:** Eigene Lehrsätze je Rolle (Volksgeschichte, Hinweise auf Rätsel, Tipps zur Mechanik). Fragmente bleiben exklusiv.
- **Ergebnis:** Beide Textquellen haben ihren eigenen Wert.

### 1.15 „Die Geschichte führt dich zu ihm oder ihr“
- **Art:** 🔹 · **Befund:** ✔ (Gruppe-Reiter, bei Mira, Volt und Fern)
- **Zustand:** Ein Platzhaltersatz für alle drei Gefährten.
- **Schwachstelle:** Wirkt wie ein Platzhalter und verrät nichts.
- **Vorschlag:** Je Gefährte ein eigener Satz mit Andeutung („Man sagt, eine Quellhüterin wacht an einem Wasserfall im Norden.“).
- **Ergebnis:** Neugier statt Platzhalter.

### 1.16 Aufträge sind eintönig
- **Art:** 🔶 · **Befund:** ✔ (`makeJob`: töte n, bring n, löse ein Rätsel)
- **Zustand:** Drei Auftragsarten, die Belohnung ist immer Münzen und EP.
- **Schwachstelle:** Nach wenigen Aufträgen gibt es keinen Grund mehr, sie anzunehmen.
- **Vorschlag:** Mehr Auftragsarten (Begleitung, Lieferung in eine andere Stadt, Ort erkunden, Bauauftrag, Tier einfangen, Gefangene befreien), Belohnung in Gegenständen und Ruf je Volk.
- **Ergebnis:** Aufträge werden zu einer echten Spielschleife.

### 1.17 Der Tag-Ablauf erzählt nichts
- **Art:** ○ · **Befund:** ○
- **Zustand:** Die Ereignisse sind Sternschnuppennacht, Geisternacht und der wandernde Händler.
- **Schwachstelle:** Es gibt wenig Überraschung im Alltag.
- **Vorschlag:** Weltereignisse wie Markttag, Erntefest, Kultüberfall auf ein Dorf, Karawane in Not, Sonnenfinsternis, Wanderzirkus.
- **Ergebnis:** Jeder Spieltag kann etwas Besonderes bringen.

---

## 2. Rätsel

### 2.1 Fast alle Rätsel verraten ihre Lösung
- **Art:** 🔶 · **Befund:** ✔ (`updateLabels`, Schilder, Monolith-Texte)
- **Zustand:**
  - Runenkreis: Der Monolith nennt die Reihenfolge, Symbole schweben über den Steinen.
  - Hebelsiegel: Das Schild zeigt die Zielstellung.
  - Glockenspiel: Die Noten stehen auf dem Schild, Nummern schweben über den Glocken.
  - Sonnenuhr: Die Stunde ist eingeritzt.
  - Elementschrein: Das Element steht als Schrift darüber.
  - Sternenaltar und Geistersetzling: Antippen reicht.
- **Schwachstelle:** Das sind Laufwege, keine Rätsel. Das verstößt gegen die Regel „Rätsel nicht selbstverratend“.
- **Vorschlag:** Hinweise in die Welt verlegen (Wandbild, Sternbild am Nachthimmel, Schatten, Glockenklang hören statt Nummern lesen), Hinweise an einen zweiten Ort binden, und mehrere Lösungswege je Typ.
- **Ergebnis:** Rätsel brauchen Beobachtung und Nachdenken.

### 2.2 Belohnung ohne Rätsel erreichbar
- **Art:** 🔹 · **Befund:** ✔ (deine Bildrückmeldung)
- **Zustand:** Hebelsiegel und Plattenhalle setzen die Tür in eine 3 Blöcke breite Wand, man läuft um sie herum. Die Sonnenuhr-Truhe steht schon vor dem Lösen da.
- **Schwachstelle:** Lösen ist sinnlos.
- **Vorschlag:** Belohnung in einen geschlossenen Raum oder erst beim Lösen erscheinen lassen (Truhe steigt aus dem Boden). Gilt für alle Rätselbauten.
- **Ergebnis:** Lösen lohnt sich immer.

### 2.3 Plattenhalle kann unlösbar werden
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Kein Zurücksetzen. Ein Block in der Ecke macht das Rätsel unlösbar.
- **Schwachstelle:** Spieler bleiben dauerhaft hängen.
- **Vorschlag:** Hebel oder Schalter „Zurücksetzen“ am Eingang, automatisch beim Verlassen.
- **Ergebnis:** Faire Schieberätsel.

### 2.4 Immer dieselben 8 Rätseltypen
- **Art:** 🔶 · **Befund:** ✔ (Oberwelt, Dimensionen, Kristallhöhle und alte Dungeons nutzen Runen, Glocken, Hebel, Platten)
- **Zustand:** Dieselben Typen kommen überall vor, auch in den Dimensionen.
- **Schwachstelle:** Nach 10 Rätseln hat man alles gesehen.
- **Vorschlag:** Den Phase-D-Generator `dungeons.js` anschließen (Zifferblätter, Spiegel, Wasserrad und mehr, 1000/1000 lösbar). Dazu je Dimension eigene Mechaniken (Sternbilder drehen, Gezeiten steuern, Lava umleiten, Farben mischen).
- **Ergebnis:** Rätsel bleiben bis ins Spätspiel frisch.

### 2.5 Rätselbuch: „0 / 120“ und falsche Namen
- **Art:** 🔹 · **Befund:** ✔ (Tagebuch → Rätselbuch)
- **Zustand:** Es zeigt eine feste Summe von 120, obwohl der Text „unzählige“ sagt. Die Liste nennt „Geistersetzling“, der Text „Leuchthaine“.
- **Schwachstelle:** Widersprüchlich.
- **Vorschlag:** Statt Gesamtzahl je Typ „gelöst“ und „gesehen“ zeigen und die Namen vereinheitlichen.
- **Ergebnis:** Ein glaubwürdiges Sammelbuch.

### 2.6 Rätsel geben immer dieselbe Belohnung
- **Art:** 🔶 · **Befund:** ✔ (EP, Münzen, Truhe)
- **Zustand:** Jedes Rätsel belohnt gleich.
- **Schwachstelle:** Kein Anreiz für schwere Rätsel.
- **Vorschlag:** Besondere Funde wie Bauteile, Kartenstücke zu Schätzen, Schlüssel für versiegelte Räume, kosmetische Dinge oder Gabe-Verstärker.
- **Ergebnis:** Rätsel sind Teil des Fortschritts.

### 2.7 Hartkantige Böden an Rätselplätzen
- **Art:** 🔹 · **Befund:** ✔ (dein Bild 2; gilt für Rätselplätze, Wegsteine, Ruinen, Abstiege)
- **Zustand:** Pflaster, Ziegel und Kies liegen als scharfes Rechteck oder Kreis auf dem Gras.
- **Schwachstelle:** Sieht wie aufgeklebt aus.
- **Vorschlag:** Ausfransende Ränder, Gras in den Fugen, lose Steine nach außen, Moos in den Ecken (wie bei Wegen und Wasser).
- **Ergebnis:** Bauwerke wachsen aus der Landschaft.

---

## 3. Kampf & Helden

### 3.1 Menüs pausieren das Spiel nicht
- **Art:** 🔹 · **Befund:** ✔ (`update` läuft weiter, nur die Uhr stoppt)
- **Zustand:** Im Rucksack oder Herstellen-Fenster greifen Gegner weiter an.
- **Schwachstelle:** Am Handy unfair, weil Menüs dort viel Platz brauchen.
- **Vorschlag:** Pause bei allen Fenstern (außer Handel im Mehrspieler-Fall).
- **Ergebnis:** Ruhiges Verwalten ohne Strafe.

### 3.2 Heimheilung hängt an der Bildrate
- **Art:** 🔹 · **Befund:** ✔ (`lightEnts` wird je Bild gerufen)
- **Zustand:** Bei 120 Hz heilt das Heim doppelt so schnell wie bei 60 Hz.
- **Schwachstelle:** Unterschiedliches Spiel je Gerät.
- **Vorschlag:** Heilung in `update(dt)` verschieben.
- **Ergebnis:** Gleiches Verhalten auf allen Geräten.

### 3.3 Brix' Fertigkeit zerstört Häuser
- **Art:** 🔹 · **Befund:** ✔ (sprengt alle Blöcke mit Härte ≤ 1 im 3×3-Feld)
- **Zustand:** Auch Glas, Laub und Deko in Städten gehen kaputt.
- **Schwachstelle:** Unbeabsichtigter Schaden an Siedlungen.
- **Vorschlag:** In Siedlungen und an gebauten Blöcken keine Sprengwirkung, nur Schaden.
- **Ergebnis:** Fertigkeit ohne Nebenwirkung.

### 3.4 Fertigkeiten laufen nach Reise oder Ohnmacht weiter
- **Art:** 🔹 · **Befund:** ✔ (Fern-Ulti per setInterval, Volt per setTimeout)
- **Zustand:** Effekte treffen nach einer Reise Gegner am neuen Ort.
- **Schwachstelle:** Seltsame Treffer, mögliche Fehler.
- **Vorschlag:** Alle zeitgesteuerten Effekte über die Spielzeit (`G.fx`) laufen lassen und bei `travel` und `faint` löschen.
- **Ergebnis:** Saubere Fertigkeiten.

### 3.5 Waffe wirkt nur, wenn sie ausgewählt ist
- **Art:** 🔶 · **Befund:** ✔
- **Zustand:** Wer einen Block in der Hand hält, schlägt mit der Faust (Schaden 3). Erklärt wird das nicht.
- **Schwachstelle:** Man verliert Kämpfe, ohne den Grund zu kennen.
- **Vorschlag:** Ein eigener Waffenplatz je Held. Der Angriffsknopf nutzt immer die Waffe, Blöcke und Werkzeug bleiben in der Schnellleiste.
- **Ergebnis:** Kampf und Bauen kommen sich nicht in die Quere.

### 3.6 Waffenwerte unstimmig
- **Art:** 🔹 · **Befund:** ✔ (Schmiede-Liste)
- **Zustand:**
  - Steinaxt Schaden 6 und Steinhammer 7 sind stärker als das Steinschwert (5).
  - Der Steinschild zeigt „Schaden 1“.
  - Alle Stein-Waffen kosten beim Schmied gleich viel (72).
- **Schwachstelle:** Schwerter lohnen sich nicht, und der Schild wirkt wie eine schlechte Waffe.
- **Vorschlag:** Jede Waffenart bekommt eine Rolle (Schwert schnell, Hammer langsam und stark, Speer mit Reichweite, Dolch mit Krit, Schild blockt). Werte und Preise danach staffeln.
- **Ergebnis:** Waffenwahl ist eine echte Entscheidung.

### 3.7 Helden entwickeln sich nicht weiter
- **Art:** 🆕 · **Befund:** ✔ (eine Fertigkeit und eine Ulti, keine Talente)
- **Zustand:** Nur die Gruppenstufe steigt.
- **Schwachstelle:** Ab Stufe 10 spielt sich alles gleich.
- **Vorschlag:** Talentbaum je Held (3 Äste), Fertigkeiten mit Varianten, persönliche Waffe je Held, die mitwächst.
- **Ergebnis:** Langfristige Ziele pro Held.

### 3.8 Element-Reaktionen kaum sichtbar
- **Art:** 🔹 · **Befund:** ✔ (nur eine Textzeile im Gruppe-Reiter und ein Wort im Kampf)
- **Zustand:** Dampf, Überladen und die anderen stehen in kleiner Schrift.
- **Schwachstelle:** Das spannendste Kampfsystem bleibt verborgen.
- **Vorschlag:** Eigene Effekte je Reaktion (blockig), eine Reaktionstafel im Tagebuch, Gegner mit Element-Schwächen.
- **Ergebnis:** Heldenwechsel wird taktisch.

### 3.9 Ohnmacht kostet Münzen ohne Vorwarnung
- **Art:** 🔹 · **Befund:** ✔ (`faint`: 10 %)
- **Zustand:** Der Verlust wird erst danach erwähnt.
- **Schwachstelle:** Fühlt sich willkürlich an.
- **Vorschlag:** In der Hilfe und beim ersten Tod erklären. Alternative: verlorene Münzen liegen am Ohnmachtsort und lassen sich zurückholen.
- **Ergebnis:** Nachvollziehbare Strafe mit Spannung.

### 3.10 Gegner-KI läuft geradeaus
- **Art:** 🔶 · **Befund:** ✔ (`Mob.update`: direkte Linie zum Spieler, Sichtweite 8)
- **Zustand:** Gegner bleiben an Wänden und Bäumen hängen. Es gibt keine Gruppen, keine Flucht, kein Flankieren.
- **Schwachstelle:** Kämpfe sind vorhersehbar, Gegner wirken dumm.
- **Vorschlag:** Einfache Wegsuche (Flussfeld um den Spieler), Rudelverhalten (Wölfe umkreisen), Fliehen bei wenig Leben, Rufen von Verstärkung bei Kultisten.
- **Ergebnis:** Lebendige, abwechslungsreiche Kämpfe.

### 3.11 Kampf hinter Baumkronen schwer lesbar
- **Art:** 🔹 · **Befund:** ✔ (Screenshot im Birkenhain)
- **Zustand:** Kronen werden halbdurchsichtig, Spieler und Gegner verschwimmen in Grünschichten.
- **Schwachstelle:** Im Wald sieht man Treffer und Gegner schlecht.
- **Vorschlag:** Umrisslinie (Silhouette) für Spieler und Gegner hinter Objekten, Kronen im Umkreis des Kampfes stärker ausblenden.
- **Ergebnis:** Klare Sicht auch im dichten Wald.

### 3.12 Bosse wiederholen sich
- **Art:** 🔶 · **Befund:** ✔ (12 Bosse; Dungeons, Herzwächter und Dimensionen ziehen aus denselben Pools)
- **Zustand:** Man trifft dieselben 4–5 Bosse mehrmals. Dungeon-Bosse sind zufällig, ohne Bezug zum Ort.
- **Schwachstelle:** Bosse verlieren ihren Ereignischarakter.
- **Vorschlag:** Phase E: Jeder Boss gehört zu genau einem Ort (Herz, Dimension, Kapitel). Dungeons bekommen Mini-Bosse (Elite plus Mechanik).
- **Ergebnis:** Jeder Boss ist ein Erlebnis.

### 3.13 Boss-Grafiken sind alt
- **Art:** 🔶 · **Befund:** ✔ (alte Sheet-Zellen; nur der Mund-Boss ist als Entwurf neu)
- **Zustand:** Generisch und klein.
- **Schwachstelle:** Passt nicht zur Qualitätslatte („Boss-Rezept“: Abstandsfeld → Rampen, Kontur, Dither).
- **Vorschlag:** Alle Bosse nach dem Rezept des Mund-Bosses neu bauen, mit Musterbogen zuerst.
- **Ergebnis:** Bosse, die man im Trailer zeigen will.

---

## 4. Abbauen, Bauen, Herstellen, Fortschritt

### 4.1 Falsches Werkzeug zerstört ohne Warnung
- **Art:** 🔹 · **Befund:** ✔ („Falsches Werkzeug – nichts erhalten“)
- **Zustand:** Erst nach dem Abbau erfährt man, dass nichts kommt.
- **Schwachstelle:** Material geht verloren.
- **Vorschlag:** Im Zielrahmen das nötige Werkzeug zeigen (kleines Symbol). Ohne passendes Werkzeug bleibt der Block stehen, oder es kommt eine Warnung vor dem letzten Schlag.
- **Ergebnis:** Kein Frust beim Abbauen.

### 4.2 1793 Rezepte im Herstellen-Fenster
- **Art:** 🔶 · **Befund:** ✔
- **Zustand:** Das ganze BlockCraft-Sortiment (Treppen, Platten, Farbblöcke) liegt als Symbolraster ohne Namen vor.
- **Schwachstelle:** Unübersichtlich, besonders am Handy.
- **Vorschlag:** Reiter „Abenteuer“ (Werkzeug, Waffen, Rüstung, Tränke, Stationen) getrennt von „Bauen“. Rezepte erst sichtbar, wenn man eine Zutat gesehen hat. Namen unter den Symbolen, Favoriten.
- **Ergebnis:** Herstellen ist ein schneller, klarer Vorgang.

### 4.3 Gegenstände haben keine Beschreibungen
- **Art:** 🔶 · **Befund:** ✔ (1 von 3977 Gegenständen und 850 von 3552 Blöcken haben einen Text)
- **Zustand:** Man sieht nur Namen und Werte.
- **Schwachstelle:** Kein Weltgefühl, keine Erklärung, wofür etwas gut ist.
- **Vorschlag:** Kurztexte für alle Abenteuer-Gegenstände (Erze, Waffen, Tränke, Beute): Fundort, Nutzen, ein Satz Lore. Blöcke reicht eine Zeile „Wofür“.
- **Ergebnis:** Jedes Item erzählt etwas und erklärt sich.

### 4.4 Doppelte Blocknamen
- **Art:** 🔹 · **Befund:** ✔ (z. B. 26 × „Bildtafel“, 24 × „Wandmalerei: Der große Krieg“, 16 × „Runenstein“)
- **Zustand:** Varianten heißen gleich.
- **Schwachstelle:** In Listen und beim Herstellen nicht unterscheidbar.
- **Vorschlag:** Varianten benennen („Bildtafel · links oben“) oder als ein Gegenstand mit Drehung führen.
- **Ergebnis:** Eindeutige Listen.

### 4.5 Erzstufen werden nicht erklärt
- **Art:** 🔹 · **Befund:** ✔ (Holz → Stein → Kupfer → Moosit → Sonnit → Nebulit → Äther)
- **Zustand:** Wo man Moosit, Sonnit und Nebulit findet, sagt niemand. Der Meteor spricht von „Sonnitstufe“.
- **Schwachstelle:** Der Fortschritt hängt am Zufall.
- **Vorschlag:** Schmied und Vorarbeiter erklären die nächste Stufe. Das Tagebuch bekommt eine Seite „Erze“ mit Fundtiefe, sobald man das Erz einmal gesehen hat.
- **Ergebnis:** Klarer Fortschrittspfad.

### 4.6 Preise passen nicht zusammen
- **Art:** 🔹 · **Befund:** ✔ (Händler: Steinschwert 20, Steinspitzhacke 18; Schmied: beide 72)
- **Zustand:** Dieselben Waren kosten je nach NPC das Dreifache.
- **Schwachstelle:** Der Schmied ist sinnlos.
- **Vorschlag:** Eine zentrale Preisliste. Der Schmied verkauft bessere Qualität (Wertbonus, Haltbarkeit) statt derselben Ware teurer.
- **Ergebnis:** Glaubwürdiger Handel.

### 4.7 Kaum Ausgaben für Münzen
- **Art:** 🔶 · **Befund:** ✔ (Laden, Schmied, Reparatur, Heim)
- **Zustand:** Später sammeln sich Tausende Münzen an.
- **Schwachstelle:** Geld verliert seinen Wert.
- **Vorschlag:** Haus in einer Stadt kaufen, Gefährten-Ausrüstung, Karten von Händlern (zeigen Wunder), Reiseverbindungen (Kutsche, Fähre), Spenden für den Wiederaufbau von Dörfern, kosmetische Dinge.
- **Ergebnis:** Münzen bleiben bis zum Ende wichtig.

### 4.8 Verkaufen nur Stück für Stück
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Kein „alle verkaufen“, kein „Ramsch verkaufen“.
- **Schwachstelle:** Mühsam.
- **Vorschlag:** Stapel verkaufen, Ramsch markieren, Rückkauf der letzten Verkäufe.
- **Ergebnis:** Schneller Handel.

### 4.9 Händler-Option „Tränke“ öffnet das Herstellen-Fenster
- **Art:** 🔹 · **Befund:** ✔ (Panel „brew“ zeigt Rucksack-Herstellen mit der Station „Rucksack“)
- **Zustand:** Bei Alchemistin und Seherin führt „Tränke“ zum normalen Herstellen ohne Braukessel.
- **Schwachstelle:** Verwirrend, weil man dort nichts brauen kann.
- **Vorschlag:** Eigenes Trankfenster (Kaufen, Brauen lassen, Rezept lernen).
- **Ergebnis:** NPC-Optionen halten, was sie sagen.

### 4.10 Nur 4 Tränke
- **Art:** 🆕 · **Befund:** ✔ (Heilen, Energie, Steinhaut, Licht)
- **Zustand:** Das Konzept mit 27 Tränken in 7 Schulen (`tools/traenke_konzept.html`) wartet auf Entscheidungen.
- **Schwachstelle:** Alchemie ist kein eigenes Spielsystem.
- **Vorschlag:** Konzept freigeben und einbauen: Zutaten aus Biomen, Braustände, Varianten.
- **Ergebnis:** Sammeln von Pflanzen bekommt Sinn.

### 4.11 Essen heilt nur den aktiven Helden
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Es gibt kein Gruppen-Essen. Gekochte Mahlzeiten unterscheiden sich kaum.
- **Schwachstelle:** Kochen hat keinen Reiz.
- **Vorschlag:** Mahlzeiten mit kleinen Gruppenwirkungen über Zeit (keine Ausrüstungseffekte, die Regel bleibt), Rezepte am Herd.
- **Ergebnis:** Kochen als kleine Vorbereitungsschleife.

### 4.12 Heim kommt zu spät und ist nur eine Zahl
- **Art:** 🔶 · **Befund:** ✔ (Heimstein braucht Azurit, Komfort ist ein Zahlenwert)
- **Zustand:** Das Heim ist erst spät erreichbar und wirkt kaum.
- **Schwachstelle:** Bauen hat kein Ziel.
- **Vorschlag:** Heimstein ab Kapitel I (Holz, Stein). Komfort schaltet sichtbare Dinge frei (Gefährten wohnen dort, Garten, Lager, Trophäen). Bewohner ziehen in eine Siedlung um das Heim.
- **Ergebnis:** Ein Ort, zu dem man gern zurückkehrt.

### 4.13 Graben führt ohne Vorschau eine Ebene tiefer
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Graben = sofort Tiefe + 1.
- **Schwachstelle:** Man landet zufällig, ohne Plan.
- **Vorschlag:** Vor dem Durchbruch anzeigen, was darunter liegt (Höhle, Fels, Bauwerk), z. B. als Riss mit Glimmen.
- **Ergebnis:** Graben wird eine Entscheidung.

### 4.14 Bodenmodus nur per Toast erklärt
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Mächtige Mechanik (Feld, ganzer Raum, Boden heben), aber nur ein Satz Erklärung.
- **Schwachstelle:** Kaum jemand entdeckt sie.
- **Vorschlag:** Kurzes Bildtutorial beim ersten Antippen und ein Abschnitt in der Hilfe.
- **Ergebnis:** Bauen am Handy wird verstanden.

### 4.15 Portal: Meldung wird überschrieben
- **Art:** 🔹 · **Befund:** ✔ („Das Portal schläft“ kommt auch mit Splitter und wird sofort ersetzt)
- **Zustand:** Doppelte Meldung, und das Ziel ist ein Zufallsort 300–800 Felder entfernt.
- **Schwachstelle:** Unklar, wohin es geht und wozu.
- **Vorschlag:** Meldung nur ohne Splitter. Das Portal bringt zu einem noch unentdeckten Wunder oder Herzen.
- **Ergebnis:** Das Portal wird ein Entdecker-Werkzeug.

### 4.16 Kreativmodus jederzeit umschaltbar
- **Art:** 🔹 · **Befund:** ✔ (Optionen)
- **Zustand:** Man kann mitten im Abenteuer alles freischalten.
- **Schwachstelle:** Hebelt Fortschritt und Erfolge aus.
- **Vorschlag:** Bei „Neues Abenteuer“ wählen. Kreativ-Welten werden markiert.
- **Ergebnis:** Klare Trennung.

---

## 5. Spielwelt & Orte

### 5.1 Wunder der Welt ohne Folgen
- **Art:** 🔶 · **Befund:** ✔ (8 Sondergebiete, nur Zähler und eine Truhe)
- **Zustand:** Man findet sie, liest den Namen, öffnet eine Truhe.
- **Schwachstelle:** Die schönsten Orte haben keine Bedeutung.
- **Vorschlag:** Je Wunder eine kleine Geschichte (Tafel, Geist, Rätsel), ein Tagebuch-Kapitel „Wunder“ mit Bild und eine dauerhafte Belohnung (z. B. Kartenstück, Gabe-Stufe).
- **Ergebnis:** Erkunden zahlt sich aus.

### 5.2 Alte Bauwerke passen nicht zu den neuen Städten
- **Art:** 🔶 · **Befund:** ✔ (Ruine, Rastlager, Feld, Totem, Kultlager, Tore, Rätselplätze als 7×7-Muster)
- **Zustand:** Runde Bodenflecken mit wenigen Objekten.
- **Schwachstelle:** Wirken neben den Stadtplaner-Städten wie aus einem anderen Spiel.
- **Vorschlag:** Mit der Gebäude-Grammatik aus `cities.js` neu bauen: Ruinen mit verfallenen Grundrissen, Lager mit Zelten, Wegen, Spuren.
- **Ergebnis:** Einheitliche Qualität in der ganzen Welt.

### 5.3 Alte Dungeons noch aktiv
- **Art:** 🔶 · **Befund:** ✔ (Räume und Gänge; „dlevers“: alle Hebel hoch)
- **Zustand:** Der neue Generator ist fertig, aber nicht angeschlossen.
- **Schwachstelle:** Die Dungeons sind der schwächste Teil der Tiefe.
- **Vorschlag:** Phase D abschließen: `buildDungeon` in `depthStruct`, handgepixelte Requisiten, Mechaniken.
- **Ergebnis:** Dungeons mit Architektur und Rätselketten.

### 5.4 Dimensionen haben eine feste Karte
- **Art:** 🔶 · **Befund:** ✔ (Kernstätten (40,12), (−40,14), (22,−44), Arena (−24,−46) in jeder Welt)
- **Zustand:** Jede Dimension sieht in jeder Welt gleich aus.
- **Schwachstelle:** Kein Wiederentdecken in neuen Welten.
- **Vorschlag:** Positionen aus dem Seed, Landschaft je Dimension mit eigenen Formen (Sternenmeer: Inselketten; Glutreich: Lavaflüsse).
- **Ergebnis:** Dimensionen werden zu eigenen kleinen Welten.

### 5.5 Höhlen sehen überall gleich aus
- **Art:** 🔶 · **Befund:** ✔ (Screenshot: einheitlicher Boden, großer runder Lichtkreis, immer dasselbe Tropfstein-Bild)
- **Zustand:** Höhlenarten unterscheiden sich vor allem in der Bodenfarbe.
- **Schwachstelle:** Unter der Erde fehlt das Staunen.
- **Vorschlag:** Je Höhlenart eigene Formen und Licht (Pilzleuchten, Kristallglanz, Eisnebel). Mehrere Tropfstein-Varianten, Wurzeln von oben, Wasserfälle, Brücken über Schluchten, verlassene Minen mit Loren und Gleisen, Lichtschächte.
- **Ergebnis:** Höhlen, die man erkunden will.

### 5.6 Gleiche Bäume nebeneinander
- **Art:** 🔹 · **Befund:** ✔ (Birkenhain-Screenshot: identische Birken in Reihe)
- **Zustand:** Ein Bild je Baumart.
- **Schwachstelle:** Wälder wirken gestempelt.
- **Vorschlag:** 3–4 Varianten je Art (Größe, Kronenform, Spiegelung, Farbabweichung), Jungbäume, Totholz.
- **Ergebnis:** Natürliche Wälder.

### 5.7 Ortsanzeige zeigt falsches Biom
- **Art:** 🔹 · **Befund:** ◐ (einmal am Strand „Eichenwald“ gesehen, noch nachzuprüfen)
- **Zustand:** Die Anzeige nimmt das Biom des Mittelfelds und nicht den tatsächlichen Boden.
- **Schwachstelle:** Verwirrend.
- **Vorschlag:** Für die Ortsanzeige auf den sichtbaren Boden (Strand, Fluss) prüfen.
- **Ergebnis:** Stimmige Anzeige.

### 5.8 Landschaft wie das Titelbild fehlt noch
- **Art:** 🆕 · **Befund:** ✔ (Plan D2)
- **Zustand:** Brücken sind flache Dielen. Es gibt keine Wasserfälle über Klippen, keine schwebenden Inseln, keine Windmühlen.
- **Schwachstelle:** Das Spiel sieht nicht aus wie sein eigenes Titelbild.
- **Vorschlag:** D2 umsetzen (Musterbogen zuerst).
- **Ergebnis:** Wiedererkennbare Landschaft.

### 5.9 Keine Landmarken für Orientierung
- **Art:** 🆕 · **Befund:** ○
- **Zustand:** Man sieht nur den Bildschirmausschnitt, Orte findet man über die Karte.
- **Schwachstelle:** Kein Open-World-Gefühl von „dort hinten ist etwas“.
- **Vorschlag:** Hohe Landmarken, die am Bildrand angedeutet werden (Lichtsäule über Herzen, Rauch über Kultlagern, Vogelschwärme über Wundern), dazu Hinweisschilder an Wegkreuzungen.
- **Ergebnis:** Erkunden aus Neugier statt nach Karte.

---

## 6. Siedlungen & Bewohner

### 6.1 Startdorf ist der alte Kastenbau
- **Art:** 🔶 · **Befund:** ✔ (Lichtungshain: 4 flache Häuser 8×6 ohne Dächer, Laternen im Raster)
- **Zustand:** Der erste Ort des Spiels ist der schwächste.
- **Schwachstelle:** Der erste Eindruck entscheidet am Handy.
- **Vorschlag:** Lichtungshain mit dem Stadtplaner als Wiesenvolk-Dorf neu bauen, mit Dächern, Gärten, Werkstätten, Ansels Haus und einem Hinweisweg in den Wald.
- **Ergebnis:** Ein Startdorf, das sofort Lust aufs Spiel macht.

### 6.2 Bewohner ohne Tagesablauf
- **Art:** 🆕 · **Befund:** ✔ (`Npc.update`: Zufallsschritte im Umkreis von 3 Feldern)
- **Zustand:** Bewohner stehen tags und nachts an derselben Stelle.
- **Schwachstelle:** Städte wirken wie Kulissen.
- **Vorschlag:** Tagesplan je Rolle: morgens Arbeit (Schmied an der Esse, Bäckerin am Ofen), mittags Markt, abends Taverne, nachts schlafen (Haus zu, Licht aus). Händler sind nachts nicht da.
- **Ergebnis:** Lebendige Orte mit Rhythmus.

### 6.3 Namen über allen Bewohnern
- **Art:** 🔹 · **Befund:** ✔ (jeder Bewohner trägt dauerhaft ein Namensschild)
- **Zustand:** Auf dem Marktplatz überlappen die Schilder (Screenshot Lichtungshain).
- **Schwachstelle:** Unruhiges Bild.
- **Vorschlag:** Namen nur in der Nähe oder beim Antippen, Questgeber mit Symbol.
- **Ergebnis:** Ruhiges Stadtbild.

### 6.4 Ruf bei den Völkern fehlt
- **Art:** 🆕 · **Befund:** ✔ (kein Ruf-System)
- **Zustand:** Alle Völker behandeln den Spieler gleich.
- **Schwachstelle:** Die 9 Kulturen haben keine spielerische Bedeutung.
- **Vorschlag:** Ruf je Volk durch Aufträge und Hilfe. Er schaltet Waren, Rezepte, Häuser und Volksgeschichten frei.
- **Ergebnis:** Kulturen werden zu Spielzielen.

### 6.5 Uhrwerk-, Pilz- und Wolkenkultur nutzen alte Möbel
- **Art:** 🔶 · **Befund:** ✔ (laut Plan B offen)
- **Zustand:** Diese Kulturen haben keine eigenen Requisiten.
- **Schwachstelle:** Sie unterscheiden sich kaum.
- **Vorschlag:** Je Kultur ein Requisitenbogen (Musterbogen zuerst).
- **Ergebnis:** Jede Kultur ist sofort erkennbar.

---

## 7. Einstieg & Lernkurve

### 7.1 Keine Einführung
- **Art:** 🆕 · **Befund:** ✔ (Hilfe nur unten in den Optionen)
- **Zustand:** Der Spieler sieht 8 Knöpfe und eine Questzeile.
- **Schwachstelle:** Viele Mechaniken (Graben, Bodenmodus, Heldenwechsel, Reaktionen) bleiben unentdeckt.
- **Vorschlag:** Geführter Prolog: Knöpfe erscheinen nacheinander, wenn sie gebraucht werden. Ein Hinweis pro neuer Mechanik und eine Seite „Wie geht das?“ im Tagebuch.
- **Ergebnis:** Schneller Einstieg, alles wird verstanden.

### 7.2 Ansel gibt nichts mit
- **Art:** 🔹 · **Befund:** ✔ (drei Sätze, dann „Holz sammeln“)
- **Zustand:** Kein Startpaket, keine Richtung, kein Grund zu bleiben.
- **Schwachstelle:** Der Einstieg ist dünn.
- **Vorschlag:** Kleines Startpaket (Holzaxt, Brot), Ansel zeigt auf den Waldrand, Wegstein des Dorfes wird automatisch aktiv.
- **Ergebnis:** Der Prolog läuft sofort los.

---

## 8. Atmosphäre: Licht, Wetter, Klang, Leben

### 8.1 Kein Wetter
- **Art:** 🆕 · **Befund:** ✔ (kein Wettersystem im Code)
- **Zustand:** Immer klarer Himmel.
- **Schwachstelle:** Die Welt hat keine Stimmungswechsel.
- **Vorschlag:** Regen, Gewitter, Nebel, Schnee und Sandsturm je Klima. Alles in der Welt: blockige Tropfen, Pfützen, nasser Boden. Wettereinfluss auf Tiere, Bewohner und Elemente.
- **Ergebnis:** Jede Reise fühlt sich anders an.

### 8.2 Tiere ohne Zweck
- **Art:** 🆕 · **Befund:** ✔ (72 Wesen, 23 friedliche; kein Füttern, Zähmen, Züchten, Melken, Scheren)
- **Zustand:** Tiere laufen herum und fliehen.
- **Schwachstelle:** Der große Tier-Neubau hat spielerisch keine Wirkung.
- **Vorschlag:** Füttern → Vertrauen → Begleiter oder Hoftier. Hoftiere geben Erzeugnisse, und der Hof gehört zum Heim. Seltene Tiere lassen sich fotografieren oder ins Wesenbuch zeichnen.
- **Ergebnis:** Tiere sind ein eigener Sammel- und Hofbereich.

### 8.3 Keine Landwirtschaft
- **Art:** 🆕 · **Befund:** ✔ (Felder sind nur Deko)
- **Zustand:** Weizen, Möhren und Kürbisse stehen in Dörfern, man kann sie nicht anbauen.
- **Schwachstelle:** Ein naheliegender Spielbereich fehlt.
- **Vorschlag:** Hacke, Saat, Wachstum über Spieltage, Gießen, Ernte, Rezepte. Verknüpft mit Heim und Kochen.
- **Ergebnis:** Ruhige Spielschleife zwischen Abenteuern.

### 8.4 Kein Angeln, keine Boote
- **Art:** 🆕 · **Befund:** ✔
- **Zustand:** Wasser ist nur Hindernis (Tiefwasser-Sperre bis zur Herz-Gabe).
- **Schwachstelle:** Meere und Seen bleiben leer.
- **Vorschlag:** Angeln (Fische je Biom und Tageszeit, Schätze), Floß bzw. Boot als Fortschritt, Inseln mit eigenen Orten.
- **Ergebnis:** Wasser wird ein Spielraum.

### 8.5 Keine Umgebungsgeräusche
- **Art:** 🆕 · **Befund:** ✔ (`audio.js`: nur Effekte und Musik)
- **Zustand:** Kein Wind, keine Vögel, kein Wasserrauschen, kein Stadtlärm.
- **Schwachstelle:** Die Welt klingt leer, sobald die Musik leise ist.
- **Vorschlag:** Klangteppich je Biom, Tageszeit und Wetter (prozedural wie der Rest), dazu Punktquellen (Fluss, Feuer, Schmiede).
- **Ergebnis:** Eintauchen auch mit geschlossenen Augen.

### 8.6 Musik klingt überall ähnlich
- **Art:** 🔶 · **Befund:** ✔ (jede Stimmung nutzt dieselbe Akkordfolge [0, 3, 4, 2], die Melodie ist Zufall)
- **Zustand:** 24 Stimmungen unterscheiden sich in Tonart und Tempo, aber nicht in der Form. Wechsel sind hart, ohne Überblendung.
- **Schwachstelle:** Nach einer Stunde ermüdet die Musik.
- **Vorschlag:** Eigene Akkordfolgen und Motive je Stimmung, Leitmotive (Ansel, Kult, Herzen), Überblenden. Später echte Aufnahmen (`assets/music`, im Code schon vorgesehen).
- **Ergebnis:** Wiedererkennbare Musik.

### 8.7 Licht- und Schattenstil (Cel-Shading)
- **Art:** 🔶 · **Befund:** ◐ (Test 3 liegt vor: `tools/test_cellshading3.png`)
- **Zustand:** Objekte sind flach beleuchtet, Schatten sind Ovale.
- **Schwachstelle:** Wenig Tiefe.
- **Vorschlag:** Wenn dir Test 3 gefällt: Licht- und Schattenseite, Randlicht und Schlagschatten beim Bild-Laden einmal je Sprite berechnen (kostet im Spiel fast nichts). Schattenrichtung nach Tageszeit.
- **Ergebnis:** Plastischere Welt bei gleichem Blickwinkel.

### 8.8 Tag zu kurz für die Weltgröße
- **Art:** 🔹 · **Befund:** ✔ (ein Tag = 12 Minuten, Nacht ≈ 4 Minuten)
- **Zustand:** Ab 18 Uhr kann man schlafen.
- **Schwachstelle:** Nachtorte (Sternenaltar, Geisternacht) sind schnell vorbei, Tage vergehen beim Reisen.
- **Vorschlag:** Tag auf 20–24 Minuten verlängern, oder per Option einstellbar.
- **Ergebnis:** Ruhigerer Rhythmus.

---

## 9. Karte & Orientierung

### 9.1 Unerforschtes Land sieht aus wie Meer
- **Art:** 🔹 · **Befund:** ✔ (Kartenhintergrund `#2c5a9a`)
- **Zustand:** Alles Unbekannte ist blau, die Welt wirkt wie eine kleine Insel.
- **Schwachstelle:** Irreführend.
- **Vorschlag:** Pergament oder Nebel für Unerforschtes, Meer nur, wo es gesehen wurde.
- **Ergebnis:** Klare Erkundungskarte.

### 9.2 Karte klein und starr
- **Art:** 🔶 · **Befund:** ✔ (192 px, 3 Zoomstufen, nicht verschiebbar, keine Markierungen)
- **Zustand:** Man sieht nur die Umgebung.
- **Schwachstelle:** Für eine offene Welt zu wenig.
- **Vorschlag:** Vollbildkarte mit Ziehen, Zoomen, eigenen Markierungen, Symbolen je Ortsart und Gebietsnamen.
- **Ergebnis:** Karte als Planungswerkzeug.

### 9.3 Menüknöpfe hinter offenem Fenster gesperrt
- **Art:** 🔹 · **Befund:** ✔ (bei offenem Rucksack lässt sich die Karte nicht öffnen)
- **Zustand:** Man muss erst schließen.
- **Schwachstelle:** Unnötige Schritte.
- **Vorschlag:** Menüknöpfe wechseln direkt das Fenster.
- **Ergebnis:** Flüssigere Bedienung.

---

## 10. Langzeitmotivation

### 10.1 Keine Erfolge oder Meilensteine
- **Art:** 🆕 · **Befund:** ✔
- **Zustand:** Es gibt Statistiken, aber keine Ziele.
- **Schwachstelle:** Nach der Geschichte fehlen Langzeitziele.
- **Vorschlag:** Erfolge mit Titeln und kosmetischen Belohnungen (Erkunden, Rätsel, Wesenbuch, Bosse, Bauen).
- **Ergebnis:** Hunderte Stunden mit Ziel.

### 10.2 Wesenbuch als Wand aus „???“
- **Art:** 🔹 · **Befund:** ✔ (etwa 90 Zeilen „???“)
- **Zustand:** Keine Umrisse, keine Zahl, keine Ordnung.
- **Schwachstelle:** Motiviert nicht.
- **Vorschlag:** Raster mit Schattenumrissen, Zähler je Biom, Einträge mit Bild, Fundort, Beute und Verhalten.
- **Ergebnis:** Ein Sammelbuch, das man füllen will.

### 10.3 Farbfragmente als gleiche Platzhalter
- **Art:** 🔹 · **Befund:** ✔ (24 Zeilen „an einem bemalten Stein verborgen“)
- **Zustand:** Kein Hinweis auf Ort oder Thema.
- **Schwachstelle:** Eintönig.
- **Vorschlag:** Jedes Fragment mit Titel und Bildausschnitt, der sich beim Sammeln zu einem großen Wandbild fügt (Weltlegende).
- **Ergebnis:** Sammeln ergibt ein Gesamtbild.

### 10.4 Siegel-Reiter: Namen uneinheitlich
- **Art:** 🔹 · **Befund:** ✔ (Überschrift „Farbsiegel 0 / 8“, sonst „Biom-Herzen“; Farbsiegel heißen auch die Skizzenreich-Siegel)
- **Zustand:** Drei Begriffe für verwandte Dinge.
- **Schwachstelle:** Verwirrend.
- **Vorschlag:** Ein Begriff je Sache: Herzen (Biome), Siegel (Dimensionen), Farbsiegel nur im Skizzenreich.
- **Ergebnis:** Klare Begriffe.

### 10.5 Neues Abenteuer ohne Einstellungen
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Kein Weltname, kein Seed, kein Schwierigkeitsgrad.
- **Schwachstelle:** Kein Wiederspielwert durch bewusst andere Welten.
- **Vorschlag:** Weltname, Seed (mit „Zufall“), Schwierigkeit, Kreativ ja/nein.
- **Ergebnis:** Gezielte neue Welten.

---

## 11. Oberfläche & Menüs

### 11.1 Acht Aktionsknöpfe am Handy
- **Art:** 🔶 · **Befund:** ✔ (812 × 375: Knöpfe und Schnellleiste decken etwa ein Drittel des Bildes)
- **Zustand:** Angriff, Fertigkeit, Ulti, Ausweichen, Aktion, Abbauen, Graben, Boden, dazu 5 Menüknöpfe, Minikarte, Gruppe, Schnellleiste und Questbox.
- **Schwachstelle:** Wenig Spielfläche. „Aktion“ und „Abbauen“ überschneiden sich.
- **Vorschlag:** Ein Kontextknopf (redet, öffnet, baut ab, je nach Ziel). Graben und Boden im Werkzeug-Menü. Questbox einklappbar. Knopfgröße und Linkshänder einstellbar.
- **Ergebnis:** Mehr Welt, weniger Knöpfe.

### 11.2 Hochformat gesperrt
- **Art:** 🔹 · **Befund:** ✔ („Bitte das Handy quer halten“)
- **Zustand:** Im Hochformat ist das Spiel nicht nutzbar.
- **Schwachstelle:** Viele spielen kurz nebenbei im Hochformat.
- **Vorschlag:** Hochformat-Anordnung (Knöpfe unten, Questbox oben), mindestens für Menüs und Handel.
- **Ergebnis:** Spielbar in jeder Haltung.

### 11.3 Fenstertitel bleibt „Rucksack“
- **Art:** 🔹 · **Befund:** ✔ (bei Herstellen, Ausrüstung, Gruppe)
- **Zustand:** Die Überschrift wechselt nicht mit dem Reiter.
- **Schwachstelle:** Wirkt unfertig.
- **Vorschlag:** Die Überschrift dem Reiter folgen lassen oder ganz streichen (die Reiter reichen).
- **Ergebnis:** Saubere Menüs.

### 11.4 Rucksack-Raster mit Rest-Reihe
- **Art:** 🔹 · **Befund:** ✔ (11 Spalten, die letzte Reihe hat 3 Felder)
- **Zustand:** Unten hängt eine angebrochene Reihe.
- **Schwachstelle:** Sieht falsch aus.
- **Vorschlag:** Spaltenzahl als Teiler der Platzzahl (9 × 4 oder 12 × 3).
- **Ergebnis:** Ordentliches Raster.

### 11.5 Ausrüstung: Beschriftungen überlappen
- **Art:** 🔹 · **Befund:** ✔ („Kopf/Brust/Beine/Füße“ und „Im Rucksack“ liegen auf den Feldern)
- **Zustand:** Text kollidiert mit den Feldern.
- **Schwachstelle:** Unsauber.
- **Vorschlag:** Abstand bzw. Symbole statt Schrift in leeren Feldern.
- **Ergebnis:** Klare Ausrüstungsseite.

### 11.6 Tastaturbuchstaben am Handy
- **Art:** 🔹 · **Befund:** ✔ („E · Glutschlag“, „Q · Vulkanherz“ im Gruppe-Reiter)
- **Zustand:** Am Handy gibt es keine Tasten E und Q.
- **Schwachstelle:** Verwirrend.
- **Vorschlag:** Je nach Gerät das Knopfsymbol oder die Taste zeigen.
- **Ergebnis:** Passende Hinweise.

### 11.7 Optionen zu dünn
- **Art:** 🔶 · **Befund:** ✔ (Musik, Effekte, Kreativ, Speichern, Vollbild, „Festgesteckt?“, Hilfe)
- **Zustand:** Keine Grafikstufe, kein Kamera-Zoom, keine Knopfgröße, kein Texttempo, keine Barrierefreiheit.
- **Schwachstelle:** Schwache Handys und verschiedene Hände werden nicht bedient.
- **Vorschlag:** Grafik (Licht, Partikel, Schatten), Zoom, Knopfgröße und -position, Texttempo, Schriftgröße, Farbsehschwäche-Modus für Elemente, Vibration.
- **Ergebnis:** Für jeden gut spielbar.

### 11.8 Text „Festgesteckt?“
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Das Wort gibt es so nicht.
- **Vorschlag:** „Steckst du fest? Zum letzten Wegstein“.
- **Ergebnis:** Korrekte Sprache.

### 11.9 Hilfe unvollständig
- **Art:** 🔹 · **Befund:** ✔
- **Zustand:** Bodenmodus, Reaktionen, Herzen und Leitern fehlen. Die Ulti heißt dort „Spezialangriff“.
- **Vorschlag:** Hilfe als bebilderte Tagebuchseite, Begriffe einheitlich.
- **Ergebnis:** Nachschlagewerk statt Textblock.

### 11.10 Titelbild zeigt „Version 0.1“
- **Art:** 🔹 · **Befund:** ✔ (`index.html`)
- **Zustand:** Veraltete Versionsangabe.
- **Vorschlag:** Version aus einer Stelle im Code, z. B. „Pocket 2.0 · Vorschau“.
- **Ergebnis:** Stimmige Angabe.

### 11.11 Beute verschwindet unbemerkt
- **Art:** 🔹 · **Befund:** ✔ (Drops nach 300 s weg, auch bei vollem Rucksack)
- **Zustand:** Ohne Hinweis.
- **Vorschlag:** Blinken in den letzten 30 s, bei vollem Rucksack eine Ablage-Truhe anbieten.
- **Ergebnis:** Nichts geht unbemerkt verloren.

---

## 12. Technik

### 12.1 Bodenbild-Spitzen beim schnellen Laufen
- **Art:** 🔶 · **Befund:** ✔ (laut Plan: 45–100 ms je Bodenbild)
- **Zustand:** Beim Rennen ruckelt es kurz, wenn neue Felder gebacken werden.
- **Schwachstelle:** Am Handy deutlich spürbar.
- **Vorschlag:** Backen in Teilen über mehrere Bilder verteilen oder in einen Worker (OffscreenCanvas) verlegen, dazu vorausschauend in Laufrichtung.
- **Ergebnis:** Flüssiges Laufen auch auf schwachen Geräten.

### 12.2 Kein Offline- und App-Gerüst
- **Art:** 🆕 · **Befund:** ✔ (kein Manifest, kein Service Worker)
- **Zustand:** Nur Browser.
- **Schwachstelle:** Für die APK und Offline-Spielen nötig.
- **Vorschlag:** Manifest, Service Worker, App-Hülle (Capacitor) mit Speicher-Sicherung. Gehört zur APK-Phase am Ende.
- **Ergebnis:** Installierbare App, die offline läuft.

### 12.3 Speicherstände nur lokal
- **Art:** 🔹 · **Befund:** ✔ (IndexedDB)
- **Zustand:** Kein Export und Import.
- **Schwachstelle:** Browser-Daten löschen heißt Welt weg.
- **Vorschlag:** Export und Import als Datei, automatische Sicherung der letzten 3 Stände.
- **Ergebnis:** Kein Datenverlust.

### 12.4 Bewohner ohne Prüfung auf freies Feld
- **Art:** 🔹 · **Befund:** ◐ (der Händler ist behoben, siehe unten; Gegner prüfen schon über `spawnMob`; andere `new Npc(…)`-Stellen sind noch nicht einzeln geprüft)
- **Zustand:** Bewohner werden an feste Koordinaten gesetzt, ohne das Feld zu prüfen.
- **Vorschlag:** Alle Bewohner-Spawns über dieselbe Hilfsfunktion „freies Feld nahe x,y“ laufen lassen.
- **Ergebnis:** Niemand steckt mehr im Fels.

---

## Während der Analyse bereits behoben (auf deinen Wunsch)

- Hartkantige dunkelgrüne Moos- und Laubflecken: jetzt weiche Übergänge; Kronenschatten werden live gezeichnet.
- Höhlen: alte Bergmannsleitern im ganzen Höhlennetz führen je eine Ebene hinauf (im Schnitt 14 Felder bis zur nächsten). Selbst gebaute Leitern gehen auch. Gesehene Leitern stehen als grüner Pfeil auf Minikarte und Karte, und die Minikarte zeigt die Richtung zur nächsten.
- Wandernder Händler erscheint nur noch an der Oberfläche auf einem freien Feld.
- Betten: alle Bettarten lassen ab 18 Uhr bis 6:30 schlafen. Vorher wurde nach Mitternacht ein ganzer Tag übersprungen, und Himmelbett, Eisenbett, Fellager und Schlafkapsel gingen gar nicht.

## Etappe 1 erledigt (11.12.2026, im Spiel geprüft)

- **Texte (1.6, 1.13–1.15, 2.5, 10.4, 11.8, 11.10):**
  - „Vier Wächter“ statt „Drei Siegel“; „Über dein Volk“ mit passendem Artikel (`civWe`).
  - „Lehre mich“ mit eigenen Tipps je Rolle (`TEACH` in story.js).
  - Gefährten-Hinweise im Gruppe-Reiter (`HEROHINT`), am Handy „Fertigkeit/Ulti“ statt E/Q.
  - Siegel-Reiter: „Biom-Herzen geheilt n/8“, Gaben-Text sichtbar. Rätselbuch: „Großmeister ab 120“ statt „0/120“.
  - „Steckst du fest? Zum letzten Wegstein“; Hilfe ergänzt (Bodenmodus, Betten, Leitern, Herzen, Ohnmacht, Pause); Versionszeile im Titel.
- **Menü & Karte (1.9, 9.1, 9.3, 11.3–11.5, 11.11):**
  - Fenstertitel folgt dem Reiter; Rucksack 9 × 4; Ausrüstungsfelder ohne überlappende Schrift.
  - Schnellwechsel-Leiste in jedem Hauptfenster; M/N/C wechseln statt zu schließen.
  - Karte: Unerforschtes als Nebelraster statt Meer, eigene Pixel-Symbole (Siedlung, Dungeon, Herz, Wegstein, Ort, Leiter), Legende mit Symbolen, Wegsteine eingezeichnet.
  - Beute blinkt die letzten 30 s; die Meldung bei vollem Rucksack nennt die Frist.
- **Quests (1.5, 1.8):**
  - „Der Sturmläufer“: Wo ein Boss fällt, erscheint der gefangene Volt (`captiveTick`, bleibt gespeichert über `G.flags.captiveAt`); erst Befreien bringt ihn in die Gruppe. Der Quest-Pfeil zeigt zu ihm.
  - Questbox zeigt jetzt auch Herzen, Bosse, Tiefe, Dimensionen und Reiche als x/n.
- **Rätsel (2.2, 2.3):**
  - Hebelsiegel und Plattenhalle haben die Truhe in einer geschlossenen Nische hinter der Tür.
  - Die Sonnenuhr-Truhe erscheint erst beim Lösen.
  - Plattenhallen setzen sich beim Weggehen von selbst zurück; zweimal Antippen einer Platte setzt sie sofort zurück (`resetPlates`).
- **Kampf (3.1–3.4, 3.6, 3.9):**
  - Offene Fenster pausieren die Welt.
  - Heimheilung je Sekunde statt je Bild.
  - Brix' Fertigkeit brennt nur noch durchlässige Pflanzen in freier Natur weg.
  - Volt- und Fern-Effekte laufen über die Spielzeit (`skLater`) und verfallen bei Reise und Ohnmacht.
  - Waffenzeile zeigt Tempo und Schaden pro Sekunde; der Schild fängt in der Hand 24–45 % ab.
  - Ohnmacht: Die verlorenen 10 % liegen als Beutel am Ort (Karte) und lassen sich zurückholen.
- **Handel & Abbau (4.1, 4.4, 4.6, 4.8, 4.9, 4.15, 12.4):**
  - Falsches Werkzeug stoppt vor dem letzten Schlag mit Hinweis; erneutes Halten zerschlägt den Block.
  - Gleichnamige Blockvarianten heißen „… · Teil n“.
  - Eine Preisliste (kaufen Stufe² × 10, verkaufen Stufe² × 4, abgenutzt weniger). Der Schmied verkauft Meisterstücke mit +50 % Haltbarkeit.
  - „Alle verkaufen“ je Stapel; eigenes Trankfenster bei Alchemistin und Seherin.
  - Portal-Meldung nur ohne Splitter; das Portal führt zu einem unentdeckten Ort.
  - Bewohner aus Bauwerken erscheinen nur auf freien Feldern.
- **Dazu:** Cel-Shading aus Test 3 fest eingebaut (Einzelheiten unten)

## Etappe 2 erledigt (11.12.2026, im Spiel geprüft, Querformat bleibt)

- **Startdorf (6.1):** Der Lichtungshain kommt jetzt aus dem Stadtplaner (`startCity` in cities.js): Wiesenvolk-Dorf mit Dächern, Brunnenplatz, Gärten und Werkstätten. Ansel steht am Wegstein, man erwacht auf dem Platz. Die Wiesenvolk-Namen wurden auf 20 erweitert, in Sichtweite gibt es keine doppelten Namen mehr.
- **Ansel (7.2, 1.10):** Er erzählt von den Biom-Herzen und ihren Gaben und gibt Holzaxt und 3 Brot mit. Der Dorf-Wegstein ist sofort aktiv und gilt als Erwachpunkt. Das erste geheilte Herz erklärt das Siegel-System.
- **Einführung (7.1):** Jede Mechanik bekommt beim ersten Bedarf ein Banner und einen Hinweis, z. B. beim ersten Gegner. Im Tagebuch gibt es den Reiter „Wie geht das?“.
- **Korrektur (11.12., Wunsch der Person):** Das Verstecken von Knöpfen ist zurückgenommen. Am Handy fehlten sonst Funktionen. Alle 8 Knöpfe sind immer da: Angriff, Fertigkeit, Ulti, Ausweichen, Aktion, Abbauen, Graben, Boden. Es gibt kein Werkzeug-Menü mehr.
- **Quest-Pfeil (1.7):** Der Pfeil kennt jetzt Herzen, passende Gegner in Sicht, Leitern hinauf in Höhlen, Siegelstätten in Dimensionen und den nächsten Baum für Holz. Sonst kommt ein Texthinweis, etwa „Rucksack → Herstellen → Werkbank“ oder „frag in Siedlungen nach dem Weg“.
- **Knöpfe (11.1):** Die Questbox lässt sich per Antippen einklappen. In den Optionen gibt es Knopfgröße (klein/normal/groß) und einen Linkshänder-Modus (gespiegelt).
- **11.2 Hochformat:** auf deinen Wunsch nicht umgesetzt, das Spiel bleibt quer.

## Start auf dem Festland (11.12.2026)

- Das Startgebiet war eine künstliche Land-Scheibe (Radius ≈ 110). Lag das Weltrauschen dort im Meer, begann man auf einer runden Insel; das betraf 39 von 100 Seeds.
- Jetzt sucht `origin()` in world.js je Seed ein Stück Tiefland (Prüfringe in 120, 260 und 500 Feldern Abstand). Es muss sicher Land sein, aber nicht hoch genug für Hochland oder Gebirge. Das Weltrauschen wird dorthin verschoben.
- Die flache Startwiese wurde von etwa 110 auf rund 30 Felder ums Dorf verkleinert und hat ausgefranste Ränder. Gleich dahinter beginnt die offene Welt.
- Ergebnis über 40 Seeds: kein Meer um den Start, höchstens 6 % Gebirge im Umkreis von 200 Feldern, meist 7 bis 12 Biome in der Nähe, das Dorfgelände trocken.
- Generator-Version 7: Ältere Spielstände bekommen eine neu erzeugte Landschaft. Fortschritt, Inventar und Quests bleiben, gebaute Blöcke nicht.

## Leistung am Handy (11.12.2026)

- Die Pixeldichte ist auf 2 gedeckelt: gleiche Ansicht, aber 44 % weniger Pixel als bei 3.
- Neue Option „Grafik“: Automatisch, Schön oder Schnell. Schnell nutzt Pixeldichte 1, der Browser vergrößert pixelgenau.
- Die Automatik misst die Bildrate je 5 s. Unter 45 Bildern pro Sekunde schaltet sie auf Schnell, danach unter 38 zusätzlich das Cel-Shading ab. Beides wird per Meldung angesagt.
- Die Oberfläche schreibt nur noch geänderte Werte ins DOM; vorher wurden Heldenkarte, Uhr und Knöpfe jedes Bild neu gesetzt.
- Der Quest-Pfeil wird nur alle 0,3 s neu berechnet.
- Das Cel-Shading-Budget für neue Sprites liegt am Handy bei 2,5 ms pro Bild statt 5 ms.
- Ungeprüft: Messung auf einem echten Handy steht aus (nur Desktop-Emulation). (`js/celshade.js`, abschaltbar unter Optionen → Licht & Schatten).

## Schärfere Figuren (12.12.2026, Variante D)

Figuren wirkten im Spiel viel gröber als auf ihren Sprite-Bögen. Vergleich und Wahl: `tools/sprite_schaerfe.html`.

- **Ursache 1, Cel-Shading:** Die harte, kühle Schattenhälfte und das grelle Glanzlicht haben die gemalten Details zugedeckt (halbe Gesichter blau, Bärte überstrahlt).
  Jetzt gibt es nur noch einen leichten kühlen Schatten, ein Randlicht und eine dunklere Bodennähe. Der Schlagschatten bleibt.
- **Ursache 2, krummer Maßstab:** Figuren werden mit 0,62 × Bildschirmmaßstab gezeichnet. Mit „nächstem Pixel“ fielen dabei Reihen weg oder wurden ungleich breit.
  Jetzt wird jedes Welt-Sprite einmal ganzzahlig hochgerechnet (gemerkt) und dann geglättet auf die Zielgröße gebracht. Ganzzahlige Maßstäbe bleiben unverändert.
  Das gilt auch, wenn Licht & Schatten ausgeschaltet sind.
- Beides steckt in `js/celshade.js` und gilt für alles, was als Welt-Sprite gezeichnet wird: Helden, NPCs, Tiere, Monster, Bäume, Deko.
- Gemessen am Desktop bei 1280×720: 60 Bilder pro Sekunde, keine Fehler.

---

## Vorgeschlagene Reihenfolge (Roadmap)

| Etappe | Inhalt | Punkte |
|---|---|---|
| 1 · Fehler & Feinschliff | alle 🔹-Fehler mit ✔: Texte, Layout, Preise, Rätselbelohnungen, Pause, Timer, Waffenwerte | 1.5, 1.6, 1.8, 1.9, 1.13–1.15, 2.2, 2.3, 2.5, 3.1–3.4, 3.6, 3.9, 4.1, 4.4, 4.6, 4.8, 4.9, 4.15, 9.1, 9.3, 10.4, 11.3–11.6, 11.8, 11.10, 11.11, 12.4 |
| 2 · Erster Eindruck | Startdorf, Einführung, Knöpfe, Quest-Pfeil, Herzen vorstellen | 1.7, 1.10, 6.1, 7.1, 7.2, 11.1, 11.2 |
| 3 · Rätsel & Dungeons (Phase D) | Rätsel ohne Selbstverrat, Generator anschließen, neue Typen | 2.1, 2.4, 2.6, 2.7, 5.3 |
| 4 · Landschaft (D2) & Orte | Titelbild-Landschaft, alte Bauwerke, Höhlen, Bäume, Landmarken | 5.2, 5.5, 5.6, 5.8, 5.9 |
| 5 · Lebendige Welt | Wetter, Klang, Tagesabläufe, Tiere, Landwirtschaft, Angeln | 6.2–6.5, 8.1–8.6, 8.8 |
| 6 · Bosse (Phase E) | eigene Bosse je Ort, neue Grafik, KI | 3.10–3.13 |
| 7 · Geschichte & Texte (Phase G) | Szenen, Kult, Gefährten, Ende, Dialoge, Beschreibungen | 1.1–1.4, 1.11, 1.12, 4.3 |
| 8 · Tiefe & Langzeit | Talente, Waffenrollen, Tränke, Heim, Ruf, Erfolge, Sammelbücher, Münzen | 3.5, 3.7, 3.8, 4.2, 4.5, 4.7, 4.10–4.14, 4.16, 5.1, 5.4, 6.4, 10.1–10.3, 10.5 |
| 9 · Technik & Auslieferung | Leistung, Optionen, Sicherung, App-Gerüst, dann Trailer und APK | 8.7, 9.2, 11.7, 11.9, 12.1–12.3 |

## Alpha 1.0 (11.12.2026)

- **Prüfrunde vor der Auslieferung:** tools/pruefstand.js ohne Fehler (3977 Items, 72 Mobs, 12 Bosse, Ebenen 1–5, Dimensionen 100–103, Zwiel, Speichern/Laden, 13 Fenster). tools/pruefstand_raetsel.js löst alle Rätselarten der Oberwelt und der Dimensionen mit echter Bedienung; alle 8 Biomherzen sind bis zum Geschenk durchgespielt.
- **Tiere drehen nicht mehr durch:** Blickrichtung mit Trägheit (0,2 s), Pause statt Neuwürfeln, wenn sie festhängen, Hysterese beim Herden-, Zahm-, Krähen- und Küken-Folgen. Höchstens 10 Richtungswechsel in 20 s je Tierart (vorher bis 211).
- **Leistung:** Bodenkacheln werden in Scheiben gebacken (höchstens 4 ms pro Bild, die nächsten in Blickrichtung zuerst), Bildrate auf 60 begrenzt, Ton pausiert im Hintergrund. Beim Laufen am Desktop im Schnitt 4–6 ms pro Bild.
- **APK:** py tools/build_apk.py erzeugt android/build/BlockCraftPocket-Alpha-1.0.apk (WebView, Querformat, Vollbild, Zurück-Taste = Escape). Der Schlüssel liegt in android/keystore/pocket.jks: für jedes spätere Update derselbe Schlüssel nötig, unbedingt sichern. Noch nicht auf einem echten Gerät getestet (der Emulator braucht einen Hypervisor-Treiber).
- **App-Symbol:** tools/make_icon.js, `saveE()`: Brix aus dem gemalten Blatt art/gen/hero_brix.png (Seitenansicht), dahinter ein echtes Zwiel-Bild aus dem Spiel (Wald mit Formenschwarm) – Wunsch der Person; adaptiv und klassisch, Vorschau tools/icon_E.png.
- **Trailer:** trailer/BlockCraftPocket_Alpha1_Trailer.mp4 (63 s, 1080p30) und _klein.mp4; Musik aus tools/trailer_musik.py (MuseScore, Takte 23–26 im Schnitt entfernt), Aufnahme mit tools/trailer_rec.js + tools/trailer_shots.js.
- **Zwiel-Trailer:** trailer/BlockCraftPocket_Zwiel_Trailer.mp4 (76 s) und _klein.mp4 – Tag, Nacht, „Doch dann …“, Zwiel als dritte Tageszeit. Musik tools/zwiel_trailer_musik.py (nicht verwechseln mit tools/zwiel_musik.py = Spielmusik), Einstellungen tools/zwiel_trailer_shots.js (näherer Zoom und grüne Farbstimmung nur im Trailer).
- **Noch offen:** Erfolge gibt es noch nicht (Stufe 8); Entscheidungen zum Dimensionen-Konzept (docs/DIMENSIONEN_KONZEPT.md).
