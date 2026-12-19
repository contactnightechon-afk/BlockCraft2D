# Prüfliste – was am Spiel noch anders werden sollte

> Abgelöst durch `docs/ROADMAP_ANALYSE.md` (vollständige Bestandsaufnahme mit Zustand, Schwachstelle, Vorschlag, Ergebnis und Reihenfolge). Diese Datei bleibt als Arbeitsnotiz.

Komplette Durchsicht von BlockCraft: A Pocket Adventure (Stand 11.12.): Code, Texte, Mechaniken, Menüs und ein Durchspiel im Browser.
Markierungen: **[F]** Fehler (kaputt/falsch) · **[S]** stört beim Spielen · **[T]** Text/Erklärung · **[K]** Kunst/Optik · **[I]** Idee/Ausbau

## 1. Geschichte, Quests, Dialoge (story.js)

- [T] Kapitel IV, Quest „Drei Siegel“ verlangt „Besiege insgesamt 4 Bosse“: Titel und Ziel passen nicht zusammen.
- [T] Kapitel II, „Der Sturmläufer“: Der Text verspricht einen Gefangenen im Dungeon, gezählt wird aber *irgendein* Boss. Volt erscheint dann einfach per Banner, egal wo der Boss stand.
- [S] Erzählt wird fast nur am Anfang: Story-Dialoge gibt es nur für p1, p8 (Ansel) und c2b (Vorarbeiter). Kapitel III–V und das Nachspiel haben keine einzige Szene. Die Geschichte läuft nur über Questtexte.
- [S] Kein Ende: Nach „Das Fragment“ (c5b) folgt keine Abschlussszene, kein Abspann und keine Rückkehr zu Ansel. Der Kult hat keine Figur mit Gesicht (Anführer, Name).
- [T] Dorfbewohner haben nur 3 Sätze je Volk plus 1 Rollensatz und wiederholen sich nach wenigen Gesprächen. Sie reagieren nie auf den Fortschritt (geheilte Herzen, Kapitel, Tageszeit).
- [T] Die Biom-Herzen und ihre Gaben werden nirgends vorgestellt, bevor man auf sie stößt (Rückmeldung der Person: „wusste nicht, dass das existiert“). In c1h fällt das Wort zum ersten Mal, als Auftrag ohne Erklärung, was es bringt.
- [T] Die Beitritte von Mira, Volt und Fern sind je nur eine Sprechblase. Sie haben keine eigene Quest und keinen späteren Kommentar.
- [S] Der Quest-Pfeil fehlt bei vielen Zielen:
  - bei allen „Heile n Herzen“-Quests (c2g, c3g, c4f, e4)
  - bei Kill-Quests (Kultisten, Leerenschemen)
  - beim Vorarbeiter (c2b), solange man nicht schon in einer Kupferstadt steht
  - unter der Erde und in Dimensionen generell
  - Der Spieler weiß dann nicht, wohin.
- [T] Der Quest-Fortschritt (x/n) steht nur bei Holz, Stein, Kills, Rätseln, Wegsteinen und Fragmenten. Bei Herzen, Bossen und Tiefe fehlt er.
- [T] c1h verspricht „rosa auf der Karte“, aber die Kartenlegende kennt kein Rosa/Herz (nur Siedlung, Dungeon, Ort, Du).
- [I] Aufträge (Jobs) gibt es nur als „töte n“, „bring n“ und „löse irgendein Rätsel“. Belohnung immer nur Münzen und EP, nie ein Gegenstand, kein Ruf beim Volk.

## 2. Rätsel

- [S] Fast alle Rätsel verraten sich selbst (gegen die Regel „Rätsel nicht selbstverratend“):
  - Runenkreis: Der Monolith nennt die Reihenfolge wörtlich, die Symbole stehen über den Steinen.
  - Hebelsiegel: Das Schild zeigt die Zielstellung.
  - Glockenspiel: Die Notenzeile steht auf dem Schild, Nummern schweben über den Glocken.
  - Sonnenuhr: Die Uhrzeit ist eingeritzt.
  - Sternenaltar: Nachts antippen reicht.
  - Geistersetzling: Antippen reicht.
  - Elementschrein: Das Element steht als Schrift darüber.
  - Die Rätsel sind Laufwege, keine Rätsel.
  - Geplanter Ersatz: Dungeon-Generator Phase D (Zifferblätter, Spiegel, Wasserrad …), noch nicht angeschlossen.
- [F] **Belohnung ohne Rätsel (Rückmeldung mit Bild):**
  - Hebelsiegel und Plattenhalle bauen die „versiegelte“ Tür nur in eine 3 Blöcke breite Wand. Die Truhe dahinter ist von links, rechts und unten frei, man läuft einfach hin.
  - Bei der Sonnenuhr steht die Belohnungstruhe schon vor dem Lösen offen da.
  - Abhilfe: Die Belohnung braucht einen geschlossenen Raum (Mauer ringsum) oder entsteht erst beim Lösen. Gilt für alle Rätselbauten.
- [K] **Harte Kanten (Rückmeldung mit Bild):** Rätselplätze, Wegsteine, Ruinen und Dungeon-Abstiege legen ihren Boden (Pflaster, Ziegel, Kies) als scharfes Rechteck oder Kreis auf das Gras, ohne jeden Übergang. Nötig:
  - ausfransende Ränder, Gras wächst über die Fugen
  - einzelne lose Steine nach außen
  - Moos in den Ecken
  - Rand-Kacheln wie bei Weg und Wasser
- [S] Die Plattenhalle meldet beim Antippen nur „Schiebe die Blöcke auf die Druckplatten“. Verschiebt man sich, gibt es kein Zurücksetzen. Ein Block in der Ecke macht das Rätsel unlösbar.
- [I] Lösen belohnt immer gleich: EP, Münzen, eine Truhe. Es gibt keine besonderen Funde (Bauteile, Karten, Schlüssel).

## 3. Kampf & Helden

- [S] Fenster (Rucksack, Herstellen, Karte …) pausieren das Spiel nicht. Gegner greifen weiter an, während man im Menü steht. Am Handy ist das besonders hart, nur die Uhr bleibt stehen.
- [F] Die Heilung am Heim hängt an der Bildrate: Sie steckt in `lightEnts`, das jedes Bild gerufen wird. Bei 120 Hz heilt das Heim doppelt so schnell wie bei 60 Hz.
- [S] Brix' Fertigkeit sprengt alle weichen Blöcke (Härte ≤ 1) im 3×3-Feld, auch in Dörfern und Städten. Gefahr: Glas, Laub und Dekoblöcke in Häusern gehen kaputt.
- [S] Fern-Ulti (setInterval) läuft nach Ohnmacht oder Reise weiter. Volt-Ulti und -Fertigkeit (setTimeout) treffen nach einer Reise Gegner am neuen Ort.
- [T] Es gibt 4 Helden und 1 Waffenhand. Waffen wirken nur, wenn sie in der Schnellleiste *ausgewählt* sind. Hält man einen Block, schlägt man mit der Faust (Schaden 3). Das erklärt das Spiel nirgends.
- [I] Helden haben je 1 Fertigkeit und 1 Ulti, aber keine Weiterentwicklung (Talente, Ausrüstung je Held, Stufen je Held). Ab Stufe 10 spielt sich alles gleich.
- [I] Element-Reaktionen (Dampf, Überladen …) stehen nur als lange Zeile im Gruppen-Reiter. Im Kampf erscheint nur ein Wort.
- [T] Ohnmacht kostet 10 % Münzen. Das wird erst danach gesagt, nicht vorher.

## 4. Abbauen, Bauen, Graben

- [S] Ein falsches Werkzeug zerstört den Block ohne Ertrag („Falsches Werkzeug – nichts erhalten“). Eine Warnung *vor* dem Abbauen wäre fairer, ebenso ein Halt vor dem letzten Schlag.
- [T] Die Bodenmodus-Mechanik (Feld antippen, Doppeltipp = ganzer Raum, ohne Block = Boden heben) ist mächtig, aber nur in einem Toast erklärt.
- [T] Graben ↓ führt sofort eine Tiefe tiefer. Man kann nicht Probe graben, und Bauwerke in der Tiefe zeigt nichts vorher an.
- [I] Das Portal braucht einen Sternensplitter und wirft einen 300–800 Felder weit an einen zufälligen Ort. Es meldet „Das Portal schläft“ auch, wenn man einen Splitter hat (die Meldung erscheint und wird sofort überschrieben).

## 4b. Gegenstände, Herstellen, Fortschritt

- [S] Es gibt 1793 Rezepte (das ganze BlockCraft-Sortiment: Treppen, Platten, Farbblöcke …), dazu 58 Werkzeuge und Waffen, 80 Rüstungsteile und 37 Speisen. Für ein Handy-Abenteuer ist das viel zu viel.
  - Vorschlag: Im Herstell-Fenster zuerst nur „Abenteuer-Rezepte“ zeigen (Werkzeug, Waffen, Rüstung, Möbel, Tränke, Stationen). Das Baumaterial kommt in einen eigenen „Bauen“-Reiter.
- [I] Es gibt nur 4 Tränke (Heilen, Energie, Steinhaut, Licht). Das Tränke-Konzept (`tools/traenke_konzept.html`, 27 Tränke in 7 Schulen) wartet noch auf Entscheidungen.
- [T] Die Werkzeugstufen gehen Holz → Stein → Kupfer → Moosit → Sonnit → Nebulit → Äther. Moosit, Sonnit und Nebulit erklärt das Spiel nirgends (wo, womit abbauen). Der Meteor-Text nennt „Sonnitstufe“, ohne Hinweis, was das ist.
- [S] Essen heilt nur den aktiven Helden. Gruppen-Essen gibt es nicht, nur den Heiltrank.
- [I] Für Münzen gibt es nur wenige Ausgaben: Laden, Schmied, Reparatur, Heim-Ausbau. Später sammeln sich Tausende an.
- [I] Der Heimstein braucht Azurit, das erst tiefer zu finden ist. Das Heim kommt so spät, dass es sich kaum lohnt. Komfort ist nur eine Zahl.

## 4c. Bosse & Dimensionen

- [I] 12 Bosse mit 3 Phasen und festen Folgen. Das ist gut lernbar, aber:
  - Dungeon-Bosse werden je Tiefe zufällig gewählt, ohne Bezug zum Ort.
  - Die Herzwächter sind dieselben Bosse wie in Dungeons und Dimensionen. Ein Spieler trifft dieselben 4–5 Bosse mehrmals.
  - Phase E (Bosse 2.0) steht noch aus.
- [K] Die Boss-Grafiken sind noch die alten Sheet-Zellen (Ausnahme: Mund-Boss-Entwurf). Boss II ist nur als Konzept da.
- [I] Alle Dimensionen haben dieselbe feste Karte: Kernstätten bei (40,12), (−40,14), (22,−44), Arena bei (−24,−46), in jeder Welt gleich.
- [T] In Dimensionen zeigt der Quest-Pfeil nichts. Die Ziele stehen nur auf der Karte und am Altar.

## 4d. Welt & Orte

- [I] Die Wunder der Welt (8 Sondergebiete) zählen nur „n Wunder gefunden“. Es gibt keine Aufgabe, kein Tagebuch-Kapitel und keine Belohnung außer einer Truhe.
- [S] Alte Bauwerke (Ruine, Rastlager, Feld, Totem, Kultlager, Tore, Rätselplätze) sind 7×7-Muster auf rundem Boden. Neben den neuen Städten wirken sie wie aus einem anderen Spiel. Das Startdorf Lichtungshain ist noch der alte Kastenbau (4 Häuser 8×6, flach); es ist der erste Eindruck des Spiels.
- [S] Die alten Dungeons (Räume plus Gänge, Hebel „alle hoch“) sind noch aktiv. Der neue Generator `js/dungeons.js` ist nicht angeschlossen.
- [I] Kultlager und Kultdörfer haben keine Geschichte (kein Anführer, keine Notizen, keine Gefangenen), obwohl der Kult der Hauptgegner ist.

## 5. Oberfläche & Menüs

- [S] Am Handy gibt es 8 Aktionsknöpfe (Angriff, Fertigkeit, Ulti, Ausweichen, Aktion, Abbauen, Graben, Boden), dazu 5 Menüknöpfe, Schnellleiste, Minikarte und Gruppe. Das ist zu viel für einen kleinen Bildschirm; „Aktion“ und „Abbauen“ überschneiden sich.
- [T] Es gibt keine Einführung in die Steuerung. Die Hilfe steht nur unten in den Optionen.
- [S] Das Herstell-Fenster zeigt Rezepte nur als Symbolraster ohne Namen. Man muss jedes antippen. Bei Hunderten BlockCraft-Rezepten (Treppen, Platten, Farbblöcke) ist das unübersichtlich; „Möglich“ ist voreingestellt, zeigt aber auch alle Farbvarianten.
- [S] Verkaufen geht nur Stück für Stück, ohne „alle verkaufen“.
- [T] Der Siegel-Reiter im Tagebuch zeigt die Gabe erst nach dem Heilen („???“). Gerade die Gabe wäre der Anreiz, hinzugehen.
- [S] Die Karte ist 192 px groß, hat nur 3 Zoomstufen, kann nicht verschoben werden und kennt keine Markierungen.
- [I] Der Kreativmodus lässt sich mitten im Spiel in den Optionen an- und ausschalten und hebelt so die Progression aus. Besser: bei „Neues Abenteuer“ wählen, Welt bleibt dann kreativ.
- [I] Die Optionen enthalten nur Musik, Effekte und Vollbild. Es fehlen Grafikstufe (Licht), Knopfgröße bzw. Linkshänder, Kamera-Zoom und Text-Tempo.
- [I] Beim neuen Abenteuer kann man weder einen Weltnamen noch einen Seed wählen.
