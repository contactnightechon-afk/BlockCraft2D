# Pocket Adventure 1.0 – Grundüberarbeitung

Ziel (Wunsch der Person, 10.12.2026): Das Spiel soll sich wie ein fertiges Produkt anfühlen, nicht wie eine Alpha.
Jedes Gebiet bekommt einen Zweck, Rätsel und mehrere Dinge zu entdecken. Nichts soll nur zufällig herumstehen.
Ich darf selbst entscheiden, was so ein Spiel braucht, und arbeite die Liste ohne Rückfragen ab. Neue Pixel-Art zeige ich vorher als Musterbogen.

## Befund aus meinem Rundgang

| Bereich | Stand | Problem |
|---|---|---|
| Quests | 38 Hauptquests in 6 Kapiteln | **Fehler (behoben):** Belohnung → give() → Quest-Prüfung vor dem Weiterzählen ⇒ „Holz und Hände“ schloss sich hunderte Male ab, alle Quests galten als fertig. Betroffene Stände werden beim Laden auf „Die erste Werkbank“ zurückgesetzt. |
| Spielfigur | KI-Bogen 64 px, auf 0,62 verkleinert | Matsch durch krumme Verkleinerung, runder Helm statt Würfelkopf (Festlegung: Menschen kantig), Bilder ungleich groß, Laufzyklus springt. |
| Bauwerke | 18 Arten, je 9×9 Felder | Ein Bauwerk = ein Objekt + Kiste. Keine Wege dorthin, keine Umgebung, keine Verbindung untereinander. Rätsel einstufig. |
| Biome | 17 Biome, neue Landschaftsschichten | Bewuchs jetzt gut, aber kein Biom hat ein **Ziel**: keine eigene Ressource mit Zweck, kein Wahrzeichen, keine eigene Rätselart. |
| Dimensionen | 4 (Sternenmeer, Flutenreich, Glutreich, Skizzenreich) | Nur Boden + verstreute Deko. Skizzenreich = Leinwände, sonst nichts. Kein Ziel, kein Boss, keine Rätsel. |
| Bosse | 12 | Gleiche KI: hinlaufen + zufälliges Muster nach 0,75 s Vorwarnung. Keine Phasen mit neuen Angriffen, keine Arena, keine Schwachstelle. |
| Progression | Stufe 1–90, 7 Werkzeugstufen, 4 Helden | Stufe kommt fast nur aus Quests; Gegnerstufe nur aus Entfernung zum Start. Werkzeugstufen haben kaum Gründe (keine Erze/Orte, die eine Stufe verlangen). |
| Höhlen | 5 Tiefen, 5 Höhlenarten | Gänge + Deko, Bergmannslager. Keine Räume mit Aufgabe, keine Seen, keine Abkürzungen nach oben. |

## Leitidee: „Die Welt neu malen“

Der Riss im Himmel hat jedem Gebiet seine **Farbe** (seinen Kern) genommen. Jedes Biom hat ein **Herz** (Wahrzeichen mit Rätselkette und Wächter).
Wer es heilt, bekommt ein **Farbsiegel** und eine **Gabe**, die neue Wege öffnet (wie Fähigkeiten in Zelda/Metroid):

| Biom-Gruppe | Herz | Gabe (öffnet …) |
|---|---|---|
| Wiese, Blütenfeld, Birke | Uralte Mühle / Blütenorgel | **Pollenflug** – über 1-Block-Abgründe gleiten |
| Wald, Herbst, Taiga | Hainherr-Wurzel | **Wurzelruf** – Ranken-Brücken über Wasser wachsen lassen |
| Sumpf, Dschungel | Versunkener Tempel | **Moorschritt** – über Schlamm/Seerosen laufen |
| Wüste, Savanne | Sonnenwarte | **Sonnenspiegel** – Lichtstrahlen lenken (Lichträtsel) |
| Schnee, Gebirge | Frostiglu / Gipfelglocke | **Eishauch** – Wasser zu Eis frieren |
| Mystikwald, Kirsch, Glyzinie | Geisterbaum | **Geistersicht** – verborgene Wege & Runen sehen |
| Basalt | Glutschmiede | **Glutfaust** – Obsidian/Risse sprengen |
| Strand | Leuchtturm-Ruine | **Gezeitenruf** – Ebbe legt Watt-Wege frei |

Alle 8 Siegel öffnen das Finale (das Fragment des Malenden).

## Phasen (Reihenfolge der Arbeit)

1. **Fehler & Figur** – Quest-Fehler ✓, alte Blockbäume ✓, Kürbisgeist ✓. Spielfigur + Helden neu gepixelt (eigene Pixel-Art, Würfelkopf,
   4 Richtungen × 4 Laufbilder + Schlag/Zauber/Sieg, in Originalgröße gezeichnet → scharf). Musterbogen `tools/helden_konzept.html`.
2. **Biom-Herzen & Gaben** – je Biom-Gruppe ein Wahrzeichen mit 3-stufiger Rätselkette (Vorhof → Rätselraum → Wächter), Gabe als Fähigkeit.
   Siegel-Übersicht im Menü, Leitfaden zeigt den nächsten Herzort.
3. **Bauwerke mit Umgebung** – jedes Bauwerk bekommt Wege, Zaun/Mauerreste, Bewuchs, Licht, eine kleine Geschichte (Notizen, Spuren);
   Rätsel mehrstufig; neue Arten je Biom (z. B. Bienenstöcke, Fischerstege, Jägerstände, Eishöhlen, Oasen, Pilzkreise, Wrackteile).
4. **Dimensionen mit Ziel** – jede Dimension: Ankunftsplatz, 3 Teilgebiete, Rätselkette, Endboss, eigene Beute.
   Skizzenreich: unfertige Zeichnungen „ausmalen“ (Farbtöpfe holen → Brücken/Treppen/Bäume entstehen), radierte Gegner, Atelier-Boss.
5. **Bosse** – jeder Boss eigene Arena, 3 Phasen, eigene Muster (nicht nur zufällig), Schwachstelle/Element-Bonus, Hilfen bei Wiederholung.
6. **Progression** – Gegnerstufe nach Region (Herzen), Erze an Orte gebunden (Kupfer in Hügeln, Moosit im Sumpf …), Werkzeugstufe öffnet Gebiete,
   Helden-Freischaltung an Herzen, Ausrüstungs-Sets je Biom, Wesenbuch (Sammeln & Belohnungen).
7. **Höhlen** – Räume mit Aufgabe (Seen, Kristallkammern, verschüttete Minen, Pilzgärten), Aufzüge/Abkürzungen, Tiefen-Rätsel.
8. **Feinschliff** – Titel/Menüs, Karte mit Siegeln, Erfolge, Ton, Tutorial-Fluss, Leistung.

**Erst wenn alles oben fertig ist** (Wunsch der Person, 10.12.2026): Trailer bauen, dann die APK fürs Handy. Nicht vorher.
Helden-Grafik bleibt wie sie ist (mein Würfelkopf-Entwurf wurde abgelehnt).

## Stand
- [x] Quest-Endlosschleife behoben + Reparatur alter Stände
- [x] Alte Blockbäume werden beim Laden in gemalte Bäume umgewandelt (GENV 5)
- [x] Kürbisgeist (pumpkin.js)
- [x] Phase 1 Figur: **abgelehnt** („zu blockig“) – Helden bleiben die hero_*.png. js/heroart.js + tools/helden_konzept.html ungenutzt liegen lassen.
- [x] Phase 2 Biom-Herzen (js/hearts.js): 8 Gruppen, je 4×4 Oberwelt-Zellen ein Herz auf flachem Platz (>110 Felder vom Start).
      Kette: Vorhof-Rätsel (eigene Art je Gruppe) → Siegeltor → Wächter-Boss im Innenhof → Herz heilen → Farbsiegel n/8 + Gabe.
      **Tiefes Wasser** (kein Land im 7×7-Umkreis) ist nicht mehr durchwatbar → Gaben: Pollenflug (hüpfen ≤4), Wurzelruf (Brücke ≤12),
      Eishauch (Eis/Lavakruste, taut nach ~8 s), Gezeitenruf (schwimmen). Dazu Moorkraft (Heilen außer Kampf), Sonnenspiegel (Sonnenuhr jederzeit,
      Ausweichen blendet), Geistersicht (✦ über ungeöffneten Truhen), Glutfaust (Gestein ×2 schneller). Startgebiet geprüft: alle nahen Herzen ohne Gabe erreichbar.
- [x] Phase 3 Bauwerke mit Umgebung: `dress()` in structures.js – Zugangsweg + Wegmarke, Rahmenteile je Art, Bewuchs aus dem Biom, Spuren, ausgefranster Platzrand.
- [x] Phase 4 Dimensionen (js/realms.js): Siegelaltar, 3 Kernstätten, Arena + Endboss, Inseln mit Zweck; Skizzenreich mit Farbtöpfen/Ausmalen/Radierern.
- [x] Phase 5 Bosse (js/bosses.js): 3 Phasen, feste Angriffsfolgen, Bodenwarnungen im Raster, Erschöpfung nach Signatur (×1,6), Element-Schwäche (×1,4), Phasenwechsel unverwundbar.
- [x] Treppen an Klippen handgepixelt (Stufen, Wangen, Moos) statt Texturstreifen.
- [x] Phase 6 Progression (Teil): Gegnerstufe der Oberwelt nach Biom (`regionLv` in world.js: Grundwert je Biom ×1,6 + Entfernung/220),
      Anzeige „Biom · Stufe N“ unter der Karte. Erze als Adern statt Einzelblöcken, Sorte je Höhlenart (Moosgrotte → Moosit, Kristallgrotte → Azur/Rubin/Stern …),
      Gebirgserze ebenfalls als Adern. Gesamtmenge ≈ wie vorher (Tiefe 1–3: 8,8 / 6,3 / 2,1 %).
- [x] Phase 7 Höhlen: in jeder DG-Zelle ohne Dungeon ein Höhlenraum mit Zweck (structures.js `caveRoom`), mit Gängen ans Höhlennetz:
      Verschüttete Mine (Erzwand, Geröll, Bergmann, Truhe), Grottensee (Insel mit Schatz), Kristallkammer (Runenrätsel), Eiskluft (Plattenrätsel, Schatz hinter Eistür),
      Pilzgarten (Kräuterkundige, Kessel). Jeder Raum hat eine Leiter nach oben; wer hochsteigt, hinterlässt oben einen **Schacht** zurück (Abkürzung).
- [x] Phase 6 Rest: Wesenbuch (Bestiarium umbenannt) mit ★-Stufen bei 10/30/100 Siegen und Belohnung (XP + Münzen).
      Helden kommen weiter über die Geschichte (Mira, Volt, Fern) – keine zusätzliche Freischaltung an Herzen.
      **Keine** Biom-Ausrüstungs-Sets mit Boni: Ausrüstung gibt nur Rüstungspunkte (Festlegung der Person).
- [x] Phase 8 Feinschliff: Tagebuch-Reiter „Siegel“ (8 Herzen mit Richtung/Entfernung bzw. Biomen, Gaben, Dimensions-Siegel), Herzen rosa auf der Karte,
      Ortsanzeige zweizeilig („Biom“ / „Gegner Stufe N“). Neue Quests führen zu den Herzen: c1h Das graue Herz, c2g Das erste Siegel, c3g Drei Farben,
      c4f Die Welt in Farbe, e4 Alle acht Siegel, e5 Vier Welten vollendet. Spielstand speichert jetzt `qid`; alte Stände werden über die alte Quest-Liste umgerechnet.
- [ ] Trailer · [ ] APK
