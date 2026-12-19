# Szenen-Werkzeug (`js/scene.js`)

Stand: 12.12.2026. Damit werden alle Story-Szenen gebaut. Der Prolog in `js/prolog.js` ist das Vorbild.

## Abspielen
```js
import { playScene, SPK } from './scene.js';
playScene(steps, { ansel: npc, lio: npc2 }, { cap: 'PROLOG · DER RISS IM BILD' }).then(picks => …);
```
- `brix` ist immer der Spieler.
- Weitere Darsteller kommen als Objekt herein oder werden über `n.sid` in `G.npcs` gefunden.
- Während der Szene steht die Welt still: keine Wesen, keine Zeit, keine Eingaben.
  - Figuren und Effekte laufen weiter.
  - HUD, Steuerkreuz, Feed und Tag-Schild sind ausgeblendet (`body.scene`).
- Das Ergebnis enthält die Wahlen: `{ key: index }`. Sie stehen auch in `G.flags['sc_' + key]`.
- Läuft schon eine Szene, kehrt `playScene` sofort mit `false` zurück. `prolog.js` prüft deshalb vorher `sceneOn()`.

## Sprecher (`SPK`)
- `SPK.name = { n: 'Anzeigename', c: '#farbe', look: [bogen, zelle] }`. Das Brustbild ist ein Ausschnitt der 64er-Zelle.
- `mem: 1` heißt Erinnerungstext: mittig auf Schwarz, ohne Box.
- Wer nicht in `SPK` steht, bekommt Name und Bild der Figur und die Farbe der Rolle.

## Schritte
| Schritt | Wirkung |
|---|---|
| `{ say: 'ansel', t: 'Text' }` | Pergament-Box. `big: 1, other: 'kiro'` = Bühne mit zwei großen Brustbildern |
| `{ ch: ['A', 'B'], key: 'k' }` | Wahl; der letzte Satz bleibt stehen |
| `{ if: ['k', 1], say: … }` | Schritt nur bei dieser Wahl (geht mit jedem Schritt) |
| `{ emote: 'lio', e: '!' }` | `!` `?` `…` `♪` `drop` über dem Kopf |
| `{ bark: 'lio', t: '…' }` | Sprechblase über der Figur (3,2 s, weicht der nächsten Box) |
| `freeBark(k, t)` (kein Schritt) | Sprechblase **außerhalb** einer Szene über der gespielten Figur; das Spiel läuft weiter (Unterwegs-Sätze, `js/unterwegs.js`) |
| `{ walk: 'ansel', to: 'brix' \| [x, y], near: 1.2, nowait: 1 }` | Läuft auf begehbarem Weg (Breitensuche bis 48 Felder, mit denselben Regeln wie beim Laufen, also kein Wasser für NPCs). Gibt es keinen Weg oder hängt die Figur 0,6 s fest, springt sie mit einer Staubwolke auf ein freies Feld neben dem Ziel |
| `{ face: 'a', to: 'b' }` | Hindrehen |
| `{ cam: 'kiro' \| [x, y] \| null, t: 0.9, snap: 1 }` | Kamera fahren; `snap` springt sofort (hinter Schwarz) |
| `{ wait: s }` `{ shake: s }` `{ flash: 1 }` | Pause, Wackeln, blockiger Blitz |
| `{ fade: 1 \| 0 }` | Blockig abblenden; Text bleibt darüber lesbar |
| `{ stage: 1 \| 0 }` | Kinobalken |
| `{ spawn: 'kiro', look: [bogen, i0, i1], at: [x, y], name, dir, keep }` / `{ remove: 'kiro' }` | Figur nur für die Szene |
| `{ pose: 'kiro', i: 0 \| 1 }` | Festes Bild der Figur |
| `{ sfx: 'bolt' }` `{ mood: 'nacht' }` | Ton, Musikstimmung (`wiese`, `nacht`, `boss` …) |
| `{ do: S => … }` | Beliebiger Code mitten in der Szene |
| `{ paint: 4 }` / `{ paint: null }` | Erinnerungs-Gemälde aus `a3_bild` (0 Hand, die malt · 1 Das erste Grün · 2 Krieg · 3 Am Feuer · 4 Trauer · 5 Wegwischen · 6 Sich klein malen · 7 Versuchung) oben mittig im Holzrahmen, blockweise eingeblendet. Erinnerungstext (`say: 'erinnerung'`) steht dann darunter. Gehört hinter `{ fade: 1 }`. Mit `sh: 'sp_bild'` kommt das Bild aus einem anderen Blatt (`sp_bild`: 0 Sturmnacht · 1 Der Orgelbauer · 2 Das Dorf geht · 3 Das andere Spiegelbild) |

Textauszeichnung: `[g]Gold[/g]`, `[s]zittern[/s]`, `[w]Welle[/w]`, `|` = kurze Pause beim Tippen.

## Story an die Welt hängen (`js/prolog.js`)
- `storyTick(dt)` aus `game.update`:
  - setzt die Besetzung;
  - setzt Ausrufezeichen über der Figur, mit der es weitergeht;
  - löst Orts-Szenen aus.
- `storyTalk(n)` aus `talkTo`: Gespräch mit Story-Figur (`n.sid`). Passt der Questschritt `s.talk === sid`, spielt die Szene.
- `idleLine(n)`: eigene Plauderzeilen. Der normale Dialog mit Handeln/Schmiede bleibt.
- `storyTarget(q)`: Questpfeil zu Figuren und Orten.
- Quests: `s: { talk: 'marte' }` (Szene beim Ansprechen) oder `s: { scene: 1 }` (Ort). Jede Szene schließt mit `questEvent('scene', questId)`.

## Weitere Akte (`js/akt1.js` als Muster)
- Gleiche vier Anschlüsse: `akt1Tick`, `akt1Talk`, `akt1Target` (für `q.ch === 1`), `akt1Idle`. Dazu `akt1Empty(st)`: Siedlungen ohne Bewohner (Ferns Dorf).
- Bausteine aus `prolog.js`:
  - `runScene(steps, actors, then, o)`: spielt nie zwei Szenen auf einmal.
  - `spotNear`, `placeAt`, `bringNear`, `castOf`.
  - `HeartProp(x, y, { sid, name, col, key })`: Nebenherz mit Zustand in `G.flags[key]` (0 farbig, 1 halb, 2 grau).
  - `fleeHit(flee)`, `startDuel(x, y, kind, lv)`, `endDuel(m)`: Kiro-Duelle, in denen er nie stirbt.
- Orte sucht der Akt einmal und merkt sie in `G.flags` (z. B. `a1P`). Ortsnamen in Questtexten: `{stadt}`, `{richtung}`.
- Gefährten, die schon in der Gruppe sind, stehen in Szenen über `mates('mira', …)` kurz neben Brix.
- Ein Schritt `t` ist Text. Nur bei `cam` ist `t` die Dauer.

## Spielbare Rückblenden (`js/rueckblende.js`)
- `startMemory('gruen' | 'krieg' | 'trauer', danach)` aus einer Szene heraus (im `then` von `runScene`). Liefert `false`, wenn schon eine läuft; dann gleich `danach()` aufrufen.
- Der Spieler wechselt auf die Erinnerungsebene 104 (Papierinsel), spielt das Rätsel, und am Ende kehrt er an den Ausgangsort zurück. Erst dann läuft `danach`.
- Auf Ebene 104 ruhen `storyTick`, die Akte, Gefährten und Unterwegs-Sätze. Der Questpfeil kommt aus `rbTarget`.
- Muster: `herzScene`/`herzRest` in `akt1.js`, `w2l`/`krieg2` in `akt2.js`, `trauer`/`trauer2` in `akt3.js`.

## Testen
- Testtab `?nosave=1`. Ist das Fenster verdeckt, läuft die Seite gedrosselt.
- Dann die Szene per Konsole vorspulen: `sceneTick(0.05)` aufrufen und mit `Enter`-Ereignissen weiterklicken.
  - Muster: die Funktion `__drive` aus dem Test vom 12.12.
- Story-Stufe springen: `G.qi = QUESTS.findIndex(q => q.id === 'pr10')`.
- Ist der Spieltakt gedrosselt, `update(0.1)` aus `game.js` selbst aufrufen. So erscheint z. B. der Gefangene nach `G.flags.captiveAt = {…}`.
- Ortssuche neu: `delete G.flags.a1P`.
