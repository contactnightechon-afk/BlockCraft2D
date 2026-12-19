# Wesen-Mechaniken (Tiere & Monster)

Stand 11.12.2026. Konzept: `tools/wesen_mechaniken_konzept.html` – alle Punkte abgenommen („ich mag alle deine ideen“).
Ziel: Jedes Tier und jedes Monster spielt sich anders. Alles ist sichtbar angekündigt, in Pixel-Blöcken gezeichnet, ohne Bildschirm-Overlays.

## Dateien

| Datei | Inhalt |
|---|---|
| `js/mobkit.js` | Werkzeugkasten: Einstellungen `MTC`, Zustand je Wesen (`m.T`), Bodenspuren (`DEC`), Wirkungen auf die Figur (`PE`: bremsen, festhalten, stoßen, ziehen, Eis), Vorwarnung (`tele`), Sprung (`leap`), Rudel-KI (`packTick`), Körper-Zeichner mit Haltung (`drawBody`) |
| `js/mob_tiere.js` | `ANI`: die 24 Landtiere |
| `js/mob_monster.js` | `MON`: die 47 Monster |
| `js/mobtraits.js` | Kern: hängt alles ein, gemeinsame Bausteine, Testbefehl `mobt()` |

Eingehängt über `Mob.prototype.update/draw` (Wesen mit eigenem `D.upd`/`D.draw` wie Zwiel-Wesen, Kürbisgeist und Bosse bleiben unberührt) und diese Zeilen:

- `game.js` `Hero.update`: `spd … * (G.spdMul ? G.spdMul(this) : 1)`
- `game.js` `damageMob`: `if (G.dmgMod) { dmg = G.dmgMod(m, dmg, o); if (!(dmg > 0)) return; }`
- `game.js` `killMob`: `for (const h of G.killHooks || []) h(m);`
- `main.js`: `import './mobtraits.js';`
- vorhanden: `G.swingHooks` in `attack()`; Hüllen um `G.spawnMob`, `G.visibleEnts`, `G.lightEnts`; Takt über `addPhase({ id: 'mobtraits', k: 0 })` (zählt nie als Weltphase)

## Gemeinsame Bausteine

1. **Tagesrhythmus** – `act: 'day'` schläft nachts, `'night'` tagsüber (nur Oberfläche). Liegt geduckt mit „z“, wacht bei Nähe, Rennen oder Schlägen auf.
2. **Herden/Rudel/Schwärme** – erscheinen in Gruppen; Leittier = kleinste id; `chain` = Reihe (Kamel-Karawane, Entenküken). Herde flieht gemeinsam, Rudel/Schwarm wird gemeinsam wütend.
3. **Eigene Flucht** – Hase Haken + Bau, Eichhörnchen in die Krone, Pinguin rutscht, Ente fliegt, Huhn flattert, Hirsch springt.
4. **Spuren in der Welt** – abgegraste Stellen, Schleimspur, Eier, Löcher, Nüsse, Netze, Glut, Eis, Sporen, Heilkreise, Schlamm.
5. **Tier gegen Tier** – Fuchs jagt Hase/Huhn, Wolf Schafe, Igel Schnecken, Eule taucht ins Gras. Beute flieht vor dem Jäger.
6. **Füttern & Vertrauen** – Lieblingsfutter in der Hand lockt; stillstehen → frisst (verbraucht 1); nach 3× zutraulich (Herz), folgt, flieht nicht mehr. Ein Schlag zerstört das Vertrauen. Zahmer Fuchs bringt Funde.
7. **Angekündigte Angriffe** – geduckt + blinkendes „!“, Bodenringe, Schatten; danach Ausweich-Fenster und oft eine Schwäche.
8. **Mut & Rückzug** – bei 25 % Leben: zurückziehen oder verzweifelt schneller.
9. **Gelände** – Ziege klettert, Kuh liegt im Baumschatten, Schwein suhlt sich, Skelett sucht Deckung, Krabbe gräbt sich ein.

Lieblingsfutter: Schaf/Kuh/Huhn/Ziege Weizen · Schwein/Hase Möhre · Hirsch/Pferd/Waschbär Apfel · Fuchs/Kröte/Igel/Eichhörnchen Beeren · Wolf Hammel · Bär Honig · Kamel Kaktusfrucht.

## Abweichungen vom Konzept

- Bienen lassen **Blumen sich ausbreiten** statt Felder schneller wachsen zu lassen (es gibt kein Pflanzenwachstum). Höchstens eine neue Blume je 45 s, 24 je Spielstart.
- Hühner legen **Eier, aus denen Küken schlüpfen** (es gibt kein Ei-Item); Küken wachsen nach 4 min heran, höchstens 6 Hühner in der Nähe.
- Vergrabene Nüsse werden manchmal zu einem **Jungbaum** (Deko `youngTree`).
- Schwein findet beim Wühlen Möhren/Kartoffeln (höchstens eine je 3 min).

## Einstellen & Testen

Alle Zahlen in `MTC` (`mobkit.js`). Konsole: `mobt('hilfe')`, `mobt('spawn', 'fox', 2)`, `mobt('zeit', 23)`, `mobt('futter', 'sheep')`, `mobt('stand')`, `mobt('spuren')`, `mobt('aus')` / `mobt('an')`.

Geprüft (Testfenster, `?nosave=1`): alle 71 Arten je 10 s mit Treffern, Wasser-Treffern, Bewegung und Zeichnen ohne Fehler; Schlaf/Wecken, Füttern → zutraulich → folgt, Jagd (Hase flüchtet in den Bau), Schleim teilt sich und vereint sich, Ritter vorn 2 statt 14 Schaden, Truhen-Schnapper, Netz bremst auf 35 %. Kosten: ~0,04 ms je Bild bei 40 Wesen.
Nicht einzeln im echten Spiel durchgespielt: jede der 71 Fähigkeiten gegen eine echte Figur in ihrem eigenen Biom.

## Nebenbei (11.12.)

- `audio.js`: Musik wechselt die Stimmung erst, wenn sie eine Weile gewünscht bleibt (Kampf 0,6 s, zurück aus dem Kampf 5 s, sonst 3,5 s), nur am Taktanfang, und der erste Takt lässt die Flächenklänge weg. Vorher sprang sie an Biomgrenzen und bei pendelnden Monstern alle 1,5 s hin und her – das klang wie zwei Tracks übereinander.
