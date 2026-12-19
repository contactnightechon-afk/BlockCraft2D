# Prüfstand – Story-Durchlauf und Bilder-Rundgang (Masterplan Etappe 9)

Stand 17.12.2026. Anlass: Bei Volts Gruft kam man nicht weiter. Die Person wollte wissen, ob alle Missionen in jeder Welt gehen.
Die ehrliche Grenze: Jede Welt lässt sich nicht prüfen (es gibt unendlich viele). Geprüft wird eine Stichprobe von 20 Welten, und zwar automatisch und wiederholbar.

## Werkzeuge

| Werkzeug | Was es tut | Aufruf im Testfenster |
|---|---|---|
| `tools/pruefstand_story.js` | Spielt die Geschichte Quest für Quest durch, vom Prolog bis zum Ende des Nachspiels (ohne die offenen Sammelziele e1–e5). Je Quest: Ort/Pfeil, Weg zu Fuß (A* mit den echten Laufregeln: Waten, Klippen, Rampen, Kantensprung), Szene, Konsolenfehler, Ergebnis. Bleibt eine Quest hängen, wird sie erzwungen und notiert, damit der Rest der Geschichte trotzdem geprüft wird. | `localStorage.ps_queue = JSON.stringify([seed …]); location = '/blockcraft2d/?nosave=1&pruefstand=1'` |
| `tools/pruefstand_bericht.ps1` | Baut aus den Ergebnissen `docs/PRUEFSTAND_STORY.md` (Übersicht je Welt, Tabelle Quest × Welt, Einzelheiten). | `powershell -File blockcraft2d\tools\pruefstand_bericht.ps1` |
| `tools/pruefstand_bilder.js` | Bilder-Rundgang je Welt als Kontaktbögen: Siedlungen, alle Bauwerksarten, Herzen, Höhlen Ebene 1–5 und Dungeons, die vier Dimensionen, vier Tageszeiten. | `localStorage.pb_queue = JSON.stringify([seed …]); location = '/blockcraft2d/?nosave=1&bilder=1'` |

Beide Automatiken laufen nur mit `?nosave=1` (getrennter Speicher, `G.noSave`), starten die Welt über „Neues Abenteuer“ mit festem Seed und laden die Seite vor jeder Welt neu, damit nichts aus der vorigen Welt hängen bleibt.
Ergebnisse: `tools/pruefstand/story_<seed>.json`, `tools/pruefstand/bilder/<seed>_<teil>.png` (gespeichert über `POST /__save` von `tools/serve.py`).

**Abkürzungen des Story-Prüfstands** (stehen je Quest im Bericht): Gegner fallen sofort, die Gruppe wird geheilt, Sammel- und Herstellziele werden geschenkt, Rätsel werden nach einer Weile als gelöst markiert, die Rückblenden werden übersprungen (ihre Inseln sind in jeder Welt gleich und wurden mit Paket 1 einzeln gelöst), die Uhrzeit wird vorgedreht. Bei Wahlen nimmt er zufällige Antworten, so werden über die Welten verschiedene Zweige von Akt II gespielt.

**Was er nicht prüft:** ob Kämpfe fair sind, ob Rätsel lösbar sind (eigener Prüfstand nötig), wie sich etwas anfühlt, ob Texte wirken, Handy-Leistung, und was passiert, wenn man mitten in einer Quest speichert und neu lädt.

## Gefunden und behoben (17.12.)

| # | Wo | Fehler | Folge für Spieler | Behoben in |
|---|---|---|---|---|
| 1 | Akt I, „Der Gefangene“ (Volt) | Volt erschien nur, wenn *während* der Quest ein Boss fiel. Unter dem Gruft-Abstieg liegt aber eine zufällige Höhle: oft ohne Dungeon, oft ohne Boss, und ein früher besiegter Boss kommt nie wieder. Kein Pfeil unter der Erde. | **Festgefahren** (das war der Fall der Person) | `akt1.js`: Die Gruft hat jetzt immer eine eigene Kammer direkt beim Abstieg (freigeschlagen, mit Gang) und einen eigenen Wächter auf Akt-I-Stufe; Pfeil unter der Erde zu Wächter bzw. Volt. Alte Spielstände bekommen das beim nächsten Abstieg. |
| 2 | Akt I, „Die alte Gruft“ | Ort der Treppe als „Ecke + 5“ berechnet; der Rahmen um das Bauwerk verschiebt die Ecke. | Pfeil bis zu 7 Felder neben der Treppe | `akt1.js` `stairsOf`, alte Stände werden korrigiert (`fixGruft`) |
| 3 | Akt I, Uferweiler | Die Suche nach dem Seestein gab auf, wenn der Landschaftsplan Wasser meldete, die fertige Welt dort aber Land hatte (überbaut). | **Festgefahren** in Welt 8888: kein Seestein, keine Mira am See, a2–a7 starten nie | `akt1.js` `seeSpot`: weitersuchen |
| 4 | Akt I, „Nele“ | Pfeil zeigte zum Seestein, solange Nele nicht geladen war; sie steht aber im Dorf. | **Festgefahren**, wenn der See weit vom Dorf liegt (Welt 271828: 55 Felder) | `akt1.js`: Pfeil ins Dorf |
| 5 | Nachspiel, „Zeichen jenseits des Rahmens“ | Nach dem ersten Zeichen zeigte der Pfeil wieder auf dasselbe Tor. | Im Kreis laufen | `nachspiel.js`: nur Tore zu Dimensionen ohne gelesenes Zeichen |
| 6 | dito | Gibt es kein zweites Tor in Reichweite, blieb die Quest stehen; Suchradius nur ~800 Felder. | Festgefahren in Welten mit wenigen Toren | Suche bis ~1800 Felder; ohne zweites Tor reicht ein Zeichen (mit ehrlichem Hinweistext) |
| 7 | dito | In der Dimension stand kurz „Hier ist das Zeichen gefunden“, bevor es überhaupt lag. | Verwirrend | Zeichen wird sofort gelegt |
| 8 | Nachspiel, „Ein letzter Brief“ | In einer Dimension zeigte der Pfeil auf eine Stätte der Dimension. | Falsche Richtung | Hinweis „Zurück durchs Tor in die Oberwelt“ |
| 9 | Überall, „Reden“ | Es sprach die *erste* Figur in Reichweite, nicht die nächste. | Auf vollen Plätzen sprach man mit Fremden statt mit Volt | `game.js` `findInteract`: nächste Figur, wer „!“ trägt, gewinnt knapp |
| 10 | Städte | Nach Osten gedrehte Möbel bekamen eine rosa Kugelkrone (Blickrichtung 32 = Blätter-ID). | Hässlich, Möbel unsichtbar | `world.js` `isTree` (siehe `BLICKRICHTUNG.md`) |
| 11 | Paket 7 | Rätsel-Hinweis wurde je Herz zwischengespeichert, nicht je Welt. | Nach „Neues Abenteuer“ ohne Neuladen ein falscher Hinweis | `nebenherzen.js` |

| 12 | Nachspiel, „Der Rand“ | Fester Punkt 180 Felder hinter der Pfütze, ohne Prüfung, ob man hinkommt. | In Welt 3030 hinter Lava und Klippen nicht erreichbar | `nachspiel.js` `edge`: Breitensuche ab der Pfütze in Häppchen (kein Ruckeln), Wasser und Lava zählen mit Gezeitengabe und Eishauch als begehbar |

Kein einziger Konsolenfehler in allen Läufen.

## Ergebnis Story (Endlauf 17.12.)
- 14 Welten mit dem fertigen Code: alle **120/120**, 0 Fehler. Die übrigen 6 Welten liefen im Lauf davor (mit fast fertigem Code) ebenfalls durch. Welt 3030 danach noch einmal mit der Rand-Korrektur: 119/119 (ohne e1), alles zu Fuß erreichbar.
- „nur mit Abbauen“ heißt: Bäume oder Felsen stehen im Weg und müssen gefällt werden. Das kann jeder Spieler, es ist keine Sackgasse.
- Tabelle: `docs/PRUEFSTAND_STORY.md`.

## Ergebnis Bilder (17.12.)
6 Welten (1001, 2024, 8888, 3030, 271828, 424242), je 6 Bögen in `tools/pruefstand/bilder/`. Angesehen: Siedlungen, alle Bauwerksarten, Herzen, Höhlen Ebene 1–5 mit Dungeons, die vier Dimensionen, vier Tageszeiten.
**Keine Darstellungsfehler** (nichts wie die rosa Kugelkronen). Aufgefallen sind Kunst- und Gestaltungsfragen, die eine Entscheidung brauchen (Musterbogen vor neuer Kunst):
- **Kristall (Block 18) in Höhlen:** leuchtet und wirkt dann wie ein flaches, blass-lila Quadrat mit Glitzerpunkten. Passt nicht zum Stil.
- **Herzen:** alle acht haben denselben rechteckigen Innenhof (steht schon im Masterplan, BO/S).
- **Rätselplätze:** harte Stein-Rechtecke auf dem Gras (steht schon in `PRUEFLISTE.md`).
- **Nacht:** 23 Uhr ist kaum dunkler als 18:30 Uhr.
Werkzeug-Hinweis: Der lila Wirbel auf frühen Bögen war die Ankunfts-Animation nach dem Sprung, kein Spielfehler (behoben im Werkzeug).
