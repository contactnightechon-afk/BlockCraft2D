# Blickrichtung & Stadttore – BlockCraft: A Pocket Adventure

Stand 13.12.2026. Möbel, Marktstände, Laternen und Stadttore schauen in die richtige Richtung, und die Tore öffnen sich.

## Ablage (aux-Bits einer Zelle)
- Bits 5–6 = Blickrichtung: 0 Süd (Vorderseite, alte Bilder), 1 Ost, 2 Nord, 3 West. Lesen und Setzen mit `faceOf` / `faced` in `js/facing.js`.
- Stadttor (`DECO.gateTower`): Bits 3–4 = Stil (0 Wiesenvolk, 1 Marmorbund, 2 Kupferbund); Bit 7 = um ein halbes Feld verschieben (Torlücke ist 2 Felder breit).

## Dateien
- `js/facing.js`: reine Daten. `VIEWS` legt fest, welche Stücke sich drehen und welche Zusatzbilder sie haben (`e` = Seitenansicht, `n` = Rückseite, `art:'SW'|'E'` = das alte Bild ist schon schräg bzw. zeigt nach Osten). Dazu kommen `canFace`, `faceTo` und `placeAux` (selbst aufgestellte Stücke schauen zur Figur).
- `js/facing_draw.js`: wählt beim Zeichnen das passende Bild (`viewOf`, wird aus `drawProp` in `render.js` aufgerufen). Zeichnet die Tore (`drawGate`): außen, innen, Seite. Das Fallgitter wird im Spiel gemalt; es hebt sich, sobald die Figur näher als 4,5 Felder ist, mit Geräusch. Lädt eigene Bögen über `assets/sprites/dir_meta.json` und lässt `meta.json` und `SHEETS` unberührt.
- `js/cities.js`: `furnish()` dreht Wandmöbel von der Wand weg in den Raum. Stühle drehen sich zum Tisch, Kirchenbänke nach vorn. Stücke ohne passende Ansicht stehen nur an Wänden, an denen ihre Vorderseite in den Raum zeigt. Auf dem Marktplatz schauen Stände, Bänke und Laternen zur Mitte; Straßenlaternen halten den Arm über die Straße. Tore: Die Mitte jeder Torlücke bekommt den Turm, ausgerichtet nach außen (Süd- und Nordtor mit Außen- bzw. Innenansicht, Ost- und Westtor in Seitenansicht).
- `js/game.js` (`placeAt`): setzt beim Aufstellen `placeAux`.

## Bilder
Abgenommen am 13.12.2026.
- Musterbogen und Backwerkzeug: `tools/richtung_kunst.html` (im Browser öffnen, `bake()` in der Konsole).
- Quellen in `art/gen/`: `dir_side.png`, `dir_back.png`, `gate_wiese.png`, `gate_marmor.png`, `gate_kupfer.png` (GPT, Würfelstil).
- Gebacken nach `assets/sprites/`: `dir_side.png`, `dir_back.png`, `dir_gate.png`, `dir_meta.json`. Die Tor-Bogenspannen (`arch`) steuern das Gitter und die Ausrichtung der Seitenansicht.

## Behoben 17.12.2026
- „Osten“ (Bit 5 = 32) ist zufällig die ID von „Blätter (Rot 1)“. `isTree` in `world.js` hielt darum jedes nach Osten gedrehte Stück (Laternen, Bänke, Betten, Regale) für einen Block-Baum und malte eine rosa-rote Kugelkrone darüber. `isTree` prüft jetzt nur echte Blöcke (ID < 60000), wie `modernizeTrees` schon vorher.

## Grenzen
- Schon gespeicherte Stadt-Chunks behalten ihre alten aux-Werte; neu erzeugte Städte haben die Richtungen.
- Neue drehbare Möbel: Bild in `dir_side`/`dir_back` ergänzen, Eintrag in `VIEWS`, neu backen.
