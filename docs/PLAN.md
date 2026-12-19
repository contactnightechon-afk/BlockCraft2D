# BlockCraft: A Pocket Adventure – Fahrplan

Eigenständiges Spin-off von BlockCraft. 2D, schräge 3/4-Draufsicht im Pixelstil der DS-Ära (2010–2012), fürs Handy gebaut.
Spielgefühl: Abbauen & Bauen (BlockCraft) + Action-RPG mit Element-Helden (Genshin, Wuthering Waves, Honkai Star Rail) +
Dungeon-Läufe & Beute (Minecraft Dungeons) + Mystik.

## Festlegungen der Person
- Eigenes Spiel: fühlt sich weder wie BlockCraft noch wie der Top-Down-Modus des Gacha-Spiels an. Keine Karten.
- Menschen sind kantig (Würfelkopf, Quaderkörper), alles 16/32-Pixel-Stil, DS-Pokémon-Look (eigene Inhalte, keine fremden Figuren).
- Alle Blöcke, Items, Waffen, Werkzeuge, Rüstungen, Rezepte, Mechaniken aus BlockCraft übernehmen – und mehr.
- Abbauen in alle Richtungen, auch nach unten (Graben → Ebene tiefer).
- Handy zuerst: Touch-Stick, große Buttons, Hoch- und Querformat.
- Bilder: KI-generiert (gpt-image-2.6-flare, „low“ ≈ 0,026 $/Bild), sparsam; Key nie in Projektdateien.

## Technik
- Kein Build-Schritt, ES-Module. Start: `tools/serve.py 8871` im Elternordner (Konfiguration „blockcraft2d“), Spiel unter `/blockcraft2d/`.
- Daten aus BlockCraft 0.83: `data/bc_data.json` (3 549 Blöcke, 1 064 Rezepte, 687 Säge-, 126 Webstuhl-, 95 Ofen-Rezepte, 46 Beutetabellen,
  58 Werkzeuge/Waffen, 80 Rüstungsteile, 37 Speisen), `data/tiles.png` (Atlas 16 px, 512 je Reihe), `data/icons.png` (32 px, 64 je Reihe), `data/bc_extra.json`.
  Neu exportieren: BlockCraft im Browser starten, Export-Skript (siehe Sitzung) ausführen.
- KI-Bögen `art/gen/*.png` → `tools/bake.html` → `assets/sprites/*.png` (64 px je Zelle) + `meta.json`.
- Welt: 32-px-Raster, Ebenen (0 = Oberfläche, 1… = Tiefen), Chunks 32×32, Schichten Boden/Block/Zusatz.

## Phasen
1. **Kern** (läuft): Weltgenerierung mit Biomen, DS-Darstellung (Klötze mit Vorderseite, Baumkronen, Licht), Abbauen/Bauen/Graben,
   Ebenen & Höhlen, Dungeons mit Beute, Inventar/Hotbar, alle Rezepte (Werkbank, Ofen, Sägewerk, Webstuhl), Truhen, Werkzeug-Stufen,
   Haltbarkeit, Essen, Rüstung, 4 Element-Helden mit Skill/Ultimate/Ausweichen, Reaktionen, Tiere, Monster, Bosse, Tag/Nacht, Speichern, Touch-UI.
2. **Leben**: NPCs & Dörfer, Händler, Aufträge, Dialoge, Begleiter-Geschichten.
3. **Rätsel** (≥ 100): Lichtstrahlen, Druckplatten, Schiebesteine, Runenfolgen, Elementschalter, Zeit-Rätsel – generiert + handgebaut.
4. **Hausbau & Aufwertung**: Grundstück, Räume, Möbel, Wertung, Stufen; Helden-/Waffen-Aufwertung, Verzauberungen, Artefakte.
5. **Dimensionen**: Sternen-Dimension, Wasserreich, Basalt-Feuerland, Skizzenland – je eigene Generierung, Gegner, Bosse.
6. **Events**: Wetter, Blutmond, Sternschnuppen, Wanderhändler, Weltbosse, Feste, tägliche Aufgaben.
7. **Feinschliff**: Musik & Sounds, Tutorial, Kodex, Erfolge, Einstellungen, Leistung auf schwachen Handys.
