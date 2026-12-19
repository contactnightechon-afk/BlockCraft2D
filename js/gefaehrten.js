// Gefährten-Geschichten (13.12.2026, docs/GESCHICHTE.md Abschnitt 11, Paket 2, Variante B): fester Teil von Akt II, je Kapitel eine Geschichte.
//   Kapitel 1 (nach w1k) Volt „Vaters Pfeifen“: Hedda, die Apothekerin, hat Bertolts Kiste mit dem Zettel der fünf Käufer. Fünf Pfeifen in fünf Städten,
//     jede mit einem Menschen und einer Erinnerung, je „mitnehmen“ oder „hierlassen“. Bei der Schmiedin wollen Kutten die Pfeife. Am Ende ein einziger Ton.
//   Kapitel 2 (nach w2k) Mira „Die Sturmnacht“: Jacke am Pfahl und Wrack im Uferweiler, Jost erzählt vom Waisenwagen. Haus Sonnenschein in einer anderen Stadt,
//     Kutten wollen die Akten verbrennen. Taros neuer Name ist mit Tinte zugemalt. Kiro wird nicht verraten.
//   Kapitel 3 (nach w3k) Fern „Die Gegangenen“: das leere Dorf, Jaros Brief, das Arbeitslager, Ivo bleibt beim Kult, Kerben am Kerbenbaum. Tante Rena ist nicht da (Paket 6).
// Quests gv1–gv3, gm1–gm4, gf1–gf4 (story.js). Zustand in G.flags.gf*. Bilder: sp_gef (Requisiten als DECO), sp_fig (Figuren), sp_bild (Gemälde), sp_items (Andenken).
import { G, UI, questEvent, dirWord, give, gainXp } from './game.js';
import { Mob, Npc, NPCLOOK, Bits } from './entities.js';
import { QUESTS } from './story.js';
import { setB, getB, surf, regionLv } from './world.js';
import { DECO, DB } from './data.js';
import { sheetCell, setIcon, mk } from './art.js';
import { sceneOn, SPK } from './scene.js';
import { sfx, tone } from './audio.js';
import { dist } from './util.js';
import { spotNear, castOf, runScene } from './prolog.js';
import { mates, cityList } from './akt1.js';
import { A2 } from './akt2.js';

SPK.hedda = { n: 'Apothekerin Hedda', c: '#6ad0b0', look: NPCLOOK.alchemist.slice(0, 2) };
SPK.quittung = { n: 'Bertolts Zettel', c: '#d8c8a0', look: null };
SPK.korbin = { n: 'Bäcker Korbin', c: '#e8b04a', look: NPCLOOK.baker.slice(0, 2) };
SPK.wido = { n: 'Glöckner Wido', c: '#c9a06a', look: ['sp_fig', 4] };
SPK.mathilde = { n: 'Mathilde', c: '#f08aa8', look: NPCLOOK.farmer.slice(0, 2) };
SPK.grete = { n: 'Schmiedin Grete', c: '#d97a4a', look: NPCLOOK.smith.slice(0, 2) };
SPK.tilda = { n: 'Tilda', c: '#f0a0c0', look: ['sp_fig', 6] };
SPK.g_jost = { n: 'Der alte Jost', c: '#6f9fc0', look: NPCLOOK.fisher.slice(0, 2) };
SPK.berta = { n: 'Hüterin Berta', c: '#e0c08a', look: ['sp_fig', 0] };
SPK.pim = { n: 'Grauer Junge', c: '#a8a4b0', look: ['sp_fig', 2] };
SPK.akte = { n: 'Die Akte', c: '#d8c8a0', look: null };
SPK.gbrief = { n: 'Brief an der Tür', c: '#d8c8a0', look: null };
SPK.g_jaro = { n: 'Jaro', c: '#a8a4b0', look: ['story_d', 10] };
SPK.g_ivo = { n: 'Ivo', c: '#e0b070', look: ['sp_fig', 10] };

const F = () => G.flags;
const CAP = { v: 'VOLT · VATERS PFEIFEN', m: 'MIRA · DIE STURMNACHT', f: 'FERN · DIE GEGANGENEN' };
const ALL = ['mira', 'volt', 'fern'];
const npc = sid => G.npcs.find(n => n.sid === sid);
const ctr = c => c.wp ? [c.wp[0] + 0.5, c.wp[1] + 0.5] : [c.x0 + c.w / 2, c.y0 + c.h / 2];
const near = (at, r) => !!at && dist(at[0], at[1], G.player.x, G.player.y) < r;
const where = at => dirWord(at[0] - G.player.x, at[1] - G.player.y) + ', ' + Math.round(dist(at[0], at[1], G.player.x, G.player.y)) + ' Felder';
const setHour = (h, nextDay) => { G.time = Math.floor(G.time) + (nextDay ? 1 : 0) + h / 24; if (nextDay) G.day++; };
const run = (k, steps, actors, then) => runScene(steps, actors || {}, then, { cap: CAP[k] });
const done = id => () => questEvent('scene', id);
const half = a => [a[0] + 0.5, a[1] + 0.5];
const storyLv = c => 6 + c * 2;
const lvAt = (x, y, c) => Math.min(storyLv(c), Math.max(3 + c * 2, regionLv(Math.round(x), Math.round(y)) + 1));

// ------------------------------------------------------------------ Andenken (sp_items 11–13)
const KEEP = [['gef_pipe', 'Bertolts Stimmpfeife', 11, 'Eine kleine Pfeife aus Bertolts Kiste. Volt sagt, sie stimmt nicht mehr. Er sagt es sehr liebevoll.'],
  ['gef_knot', 'Miras Fischerknoten', 12, 'Blaues Garn: einmal rum, durch, zurück. Falsch herum gebunden. Damit du nicht verloren gehst.'],
  ['gef_bird', 'Ferns Holzvogel', 13, 'Der Schnabel ist zu lang, ein Flügel zu kurz. Eindeutig Pips.']];
let keepOk = 0;
function keepsakes() {
  if (keepOk) return; for (const [k, n, , d] of KEEP) if (!DB.I.has(k)) DB.I.set(k, { k, typ: 'item', n, kat: 'Materialien', st: 3, sx: 1, d });
  if (!sheetCell('sp_items', 0)) return;
  for (const [k, , i] of KEEP) { const s = sheetCell('sp_items', i), c = mk(32, 32); c.getContext('2d').drawImage(s.im, s.sx, s.sy, 32, 32, 0, 0, 32, 32); setIcon(k, c); }
  keepOk = 1;
}

// ------------------------------------------------------------------ Figuren, Requisiten, Gegner
// Graue Figuren stehen still (sie graben, sie warten), alle anderen schlendern wie Dorfleute um ihren Platz
class StillNpc extends Npc { update(G, dt) { this.t += dt; if (this.talk > 0) this.talk -= dt; } }
function stand(sid, look, at, o = {}) {
  const old = npc(sid); if (old || !at || !near(at, 50)) return old || null;
  const s = spotNear(Math.round(at[0]), Math.round(at[1]), 0, o.r ?? 4); if (!s) return null; const C = o.still ? StillNpc : Npc, nm = o.name || SPK[sid]?.n || sid;
  const n = new C({ x: s[0] + 0.5, y: s[1] + 0.5, civ: null, role: 'story', look, seed: 11, id2: 'story:' + sid, name: nm, label: nm, sid }); if (o.dir) n.dir = o.dir; G.npcs.push(n); return n;
}
// Requisit fest in die Welt setzen (nur auf ein freies Feld), gibt das Feld zurück
function prop(k, x, y, r = 2) { const id = DECO[k]; if (!id) return null; const s = spotNear(Math.round(x), Math.round(y), 0, r); if (!s) return null; setB(0, s[0], s[1], id); return s; }
const unprop = (s, k) => { if (s && getB(0, s[0], s[1]) === DECO[k]) setB(0, s[0], s[1], 0); };
function foe(kind, x, y, lv, tag) { const s = spotNear(Math.round(x), Math.round(y), 0, 4); if (!s) return null; const m = new Mob(kind, s[0] + 0.5, s[1] + 0.5, lv); m.anger = true; m.gf = tag; G.mobs.push(m); return m; }
const alive = tag => G.mobs.filter(o => o.gf === tag && !o.dead && o.hp > 0).length;
function wave(tag, n, at, c) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.5; foe('cultist', at[0] + Math.cos(a) * 5, at[1] + Math.sin(a) * 4, lvAt(at[0], at[1], c), tag); } }
const roomy = (x, y, r) => { let n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (spotNear(x + dx, y + dy, 0, 0)) n++; return n; };
// tiefer Orgelton (Pfeife C, E, G, A, H)
const NOTE = { C: 131, E: 165, G: 196, A: 220, H: 247 };
const organ = (n, d = 2.4) => { const f = NOTE[n] || 131; tone({ f, w: 'triangle', d, v: 0.13, rv: 1 }); tone({ f: f * 2, w: 'sine', d: d * 0.8, v: 0.05, rv: 1 }); tone({ f: f * 3, w: 'sine', d: d * 0.5, v: 0.02, rv: 1 }); };
const sparkle = (x, y, cols) => G.fx.push(new Bits(x, y - 1, cols, 26, { v: 1.4, up: 1.6, dur: 1.6 }));

// ================================================================== Volt – Vaters Pfeifen
const PIPES = [
  { k: 'spPipeChimney', sid: 'korbin', look: NPCLOOK.baker, note: 'C', who: 'Korbin, Bäcker', off: [6, -4] },
  { k: 'spPipeDrain', sid: 'wido', look: ['sp_fig', 4, 5], note: 'E', who: 'Wido, Glöckner', off: [-7, -3] },
  { k: 'spPipeVase', sid: 'mathilde', look: NPCLOOK.farmer, note: 'G', who: 'Mathilde (ausgerechnet)', off: [5, 6] },
  { k: 'spPipeBellows', sid: 'grete', look: NPCLOOK.smith, note: 'A', who: 'Grete, Schmiedin', off: [-6, 5], fight: 1 },
  { k: 'spPipeScare', sid: 'tilda', look: ['sp_fig', 6, 7], note: 'H', who: 'Tilda, auf dem Feld', off: [12, 3] },
];
// Heddas Stadt: die nächste Siedlung vom Ort, an dem die Geschichte beginnt
function vTown() {
  const f = F(); if (f.gfVT) return f.gfVT; const p = G.player, cs = cityList(Math.floor(p.x / 240), Math.floor(p.y / 240), 2); if (!cs.length) return null;
  const best = cs.reduce((a, b) => dist(...ctr(b), p.x, p.y) < dist(...ctr(a), p.x, p.y) ? b : a); return (f.gfVT = { c: ctr(best), name: best.name });
}
// Die fünf Orte: die nächsten Städte um Heddas Stadt (sind es weniger, teilen sich Pfeifen eine Stadt)
function vPlaces() {
  const f = F(); if (f.gfVP) return f.gfVP; const T = vTown(); if (!T) return null;
  const cs = cityList(Math.floor(T.c[0] / 240), Math.floor(T.c[1] / 240), 2).filter(c => c.name !== T.name).sort((a, b) => dist(...ctr(a), ...T.c) - dist(...ctr(b), ...T.c));
  const pool = cs.length ? cs.slice(0, 5).map(c => ({ c: ctr(c), name: c.name })) : [T];
  return (f.gfVP = PIPES.map((P, i) => { const c = pool[i % pool.length]; return { at: [c.c[0] + P.off[0], c.c[1] + P.off[1]], name: c.name }; }));
}
const vDone = () => Object.keys(F().gfVd || {}).length;
const vSpot = i => { const s = (F().gfVS || [])[i]; return s ? half(s) : null; };
function vBuild(i) {
  const f = F(), P = PIPES[i], L = vPlaces()[i]; if ((f.gfVS ||= [])[i] || !near(L.at, 45)) return;
  const s = prop(P.k, L.at[0], L.at[1], 3) || spotNear(Math.round(L.at[0]), Math.round(L.at[1]), 0, 8); if (s) f.gfVS[i] = s;
}
const organSeen = () => A2.ord().slice(0, 2).includes('meadow');

function voltIntro() {
  const T = vTown(); if (!T) return questEvent('scene', 'gv1');
  if (run('v', [
    ...mates(...ALL),
    { say: 'brix', t: '(Rast am Wegrand. Volt stimmt seine Laute nicht. Er dreht nur an den Wirbeln. Hin, zurück, hin.)' },
    organSeen() ? { say: 'volt', t: 'Ihr habt sie ja gesehen, die Orgel. Zweite Reihe von links. Fünf Löcher. Wie Zahnlücken.' }
      : { say: 'volt', t: 'Papas Orgel hat fünf Löcher. Zweite Reihe von links. Wie Zahnlücken. Seit ich elf bin.' },
    { say: 'volt', t: 'Ich hab immer gedacht, er hat die Pfeifen eingeschmolzen. Für Kupfer. Für Brot. Für irgendwas Vernünftiges.' },
    { say: 'volt', t: 'Heute Nacht hab ich geträumt, wie er hustet. Und danach hat er immer Tropfen genommen. Braune Flasche, grünes Siegel. Von einer Apothekerin in ' + T.name + '.' },
    { say: 'mira', t: 'Und jetzt willst du hin.' },
    { say: 'volt', t: 'Ich will gar nichts. Ich will nur wissen, ob sie noch lebt. Und ob sie noch weiß, wer er war.| Das ist kein Wollen, das ist Neugier. Total anderes Gefühl.' },
    { say: 'fern', t: 'Wir gehen hin.' },
    { say: 'volt', t: 'Hab ich gefragt?| …Danke.' },
  ], {}, null)) F().gfV0 = 1;
}
function hedda(T) {
  if (!F().gfVbox) { const box = prop('spMedChest', T.c[0] + 1.5, T.c[1] + 2.5, 3); if (box) F().gfVbox = box; }
  run('v', [
    ...mates(...ALL),
    { say: 'brix', t: '(' + T.name + '. Eine kleine Apotheke an einer Ecke, Kräuter im Fenster und eine Katze, die aussieht, als würde sie die Preise machen.)' },
    { walk: 'brix', to: 'hedda', near: 1.6 },
    { say: 'hedda', t: 'Wir haben gleich zu. Wer hustet, kommt morgen. Wer stirbt, darf heute noch …' },
    { emote: 'hedda', e: '!' },
    { say: 'hedda', t: 'Du. Du hast Bertolts Ohren. Die stehen genauso ab.| Du bist der Kleine. Der immer mit dem Löffel auf meinen Kessel gehauen hat.' },
    { say: 'volt', t: 'Ich hab auf gar nichts …| Ja. Das war ich. Hallo.' },
    { say: 'hedda', t: 'Hedda. Ich hab deinem Vater zwei Jahre lang Tropfen gemischt. Gegen den Husten. Geholfen haben sie nicht. Aber er kam trotzdem. Jeden Donnerstag.' },
    { say: 'hedda', t: 'Bezahlen konnte er nicht. Er hat es versucht. Und eines Tages kam er mit einem Beutel Geld, hat gelacht und gesagt: „Die Orgel hat für mich bezahlt.“' },
    { say: 'volt', t: 'Die fünf Pfeifen.' },
    { say: 'hedda', t: 'Verkauft hat er sie. Aber nicht irgendwem. Er hat jeden Käufer aufgeschrieben, Namen und Ort. Er wollte sie zurückkaufen, wenn er wieder gesund ist.' },
    { say: 'brix', t: '(Hedda zieht eine Kiste unter dem Ladentisch hervor. Holz, Messingbeschläge, ein Henkel aus Leder. Auf dem Deckel ein eingebranntes „B“.)' },
    { say: 'hedda', t: 'Die hat er hier stehen lassen. Beim letzten Mal. Danach kam er nicht mehr.' },
    { say: 'hedda', t: 'Ein Nachbar hat ihm dann andere Tropfen gebracht, hieß es. Umsonst. Ein netter Mann. Der hat sich sogar Bertolts Lieder aufschreiben lassen, damit sie nicht verloren gehen.' },
    { emote: 'volt', e: '…' },
    { say: 'volt', t: 'Ein netter Mann.' },
    { say: 'fern', t: '(leise) Natürlich.' },
    { say: 'brix', t: '(In der Kiste: leere braune Flaschen. Ein Bonbon, angelutscht und wieder eingewickelt. Eine Kinderzeichnung von einem Mann mit sehr großen Ohren. Eine winzige Pfeife. Und ein Zettel.)' },
    { say: 'quittung', t: '„Fünf Pfeifen, verkauft für Medizin. Ich hol euch zurück.| C an Korbin, den Bäcker. E an Wido, den Glöckner. G an Mathilde (ausgerechnet). A an Grete, die Schmiedin. H an den alten Bauern Ude.“' },
    { say: 'volt', t: '„Ausgerechnet.“ Er hat „ausgerechnet“ hingeschrieben. Wer ist Mathilde?' },
    { say: 'hedda', t: 'Frag sie. Ich bin Apothekerin, keine Klatschbase.| …Na gut, ich bin beides. Frag sie trotzdem.' },
    { ch: ['Wir holen die Pfeifen zurück.', 'Willst du das wirklich, Volt?'], key: 'gv1' },
    { if: ['gv1', 0], say: 'volt', t: 'Zurückholen. Mal sehen. Ich will sie erst mal sehen. Wissen, wo sie gelandet sind. Ob es ihnen gut geht.| Ich rede von Orgelpfeifen, als wären es Katzen. Egal.' },
    { if: ['gv1', 1], say: 'volt', t: 'Nein. Ja. Ich weiß nicht. Ich will sie sehen. Wissen, wo sie gelandet sind. Was man halt so will, wenn man nichts Vernünftiges will.' },
    { say: 'hedda', t: 'Nimm die Kiste mit. Und das hier. Die wirken. Bei dir wirken sie, du bist jung.' },
  ], castOf('hedda'), () => { give('pot_heal', 2); vPlaces(); done('gv1')(); });
}
// Zum Schluss jeder Pfeife ein kleiner Satz, je nachdem, wie viele schon erzählt sind
function coda(n) {
  if (n === 2) return [{ say: 'fern', t: 'Jeder hat eine Geschichte über ihn. Keine einzige handelt von seinem Husten.' }];
  if (n === 3) return [{ say: 'mira', t: 'Dein Papa war überall. Wie Pips. Nur mit größeren Ohren.' }, { say: 'volt', t: 'Die Ohren hab ich geerbt. Den Rest hoffentlich auch.' }];
  if (n === 4) return [{ say: 'volt', t: 'Noch eine. Ich hab ein bisschen Angst vor der letzten. Wenn die letzte erzählt ist, ist er fertig erzählt.' }];
  return [];
}
const takeOrLeave = (i, t) => ({ ch: ['Pfeife mitnehmen', 'Pfeife hierlassen'], key: 'gvp' + i, t });
function pipeScene(i, part) {
  const P = PIPES[i], s = vSpot(i), f = F(), n = vDone() + 1, key = 'gvp' + i, T = (a, b) => [...(a ? [{ if: [key, 0], ...a }] : []), ...(b ? [{ if: [key, 1], ...b }] : [])];
  const S = {
    korbin: () => [
      { say: 'brix', t: '(Eine Backstube. Auf dem Ofen steckt statt eines Schornsteins eine Orgelpfeife. Oben kommt Rauch raus. Und ein tiefer, warmer Ton, jedes Mal, wenn der Ofen zieht.)' },
      { do: () => organ('C') }, { say: 'volt', t: 'Das ist das C. Das ist Papas C. Es raucht.' },
      { walk: 'korbin', to: 'brix', near: 1.6 },
      { say: 'korbin', t: 'Brötchen? Zwei für eine Münze. Oder seid ihr wegen dem Ofen da? Alle kommen wegen dem Ofen. Er brummt, wenn er gut zieht.' },
      { say: 'volt', t: 'Die Pfeife. Die hat Ihnen ein Orgelbauer verkauft. Bertolt.' },
      { say: 'korbin', t: 'Bertolt! Der mit den Ohren! Der kam jeden Morgen und hat zwei Brötchen gekauft. Eins für sich, eins für seinen Jungen. Seins hat er auf dem Weg gegessen und dabei gepfiffen. Genau in dem Ton.' },
      { say: 'korbin', t: 'Als er die Pfeife verkauft hat, hab ich gefragt: Was soll ich mit einem Orgelteil? Sagt er: Steck sie auf den Ofen. Dann pfeift wenigstens einer, wenn ich nicht mehr komme.' },
      { emote: 'volt', e: '…' },
      { say: 'volt', t: 'Das zweite Brötchen. Das war meins. Ich hab gedacht, er hat es selbst gebacken.| Ich hab allen erzählt, mein Papa kann backen.' },
      { say: 'korbin', t: 'Du bist der Junge? Na so was. Hier, zwei. Gehen aufs Haus. Das hätte er so gewollt, glaub ich.' },
      takeOrLeave(i, 'Die Pfeife vom Ofen nehmen?'),
      ...T({ say: 'korbin', t: 'Nehmen? Na … er wollte sie ja zurück. Ich hab’s ihm versprochen. Dann muss ich wohl.| Ohne Brummen schmeckt das Brot nur halb.' },
        { say: 'volt', t: 'Lass sie da. Sie hat hier zu tun. Papa hat gesagt: damit einer pfeift. Das tut sie ja.' }),
      ...T({ say: 'volt', t: 'Ich bring dir einen echten Schornstein. Einen hässlichen. Er wird nie brummen, versprochen.' },
        { say: 'korbin', t: 'Dann brummt sie weiter für ihn. Jeden Morgen. Ich sag ihr, dass du da warst.' }),
      { do: () => give('bread', 2) },
    ],
    wido: () => [
      { say: 'brix', t: '(Ein Glockenturm. Am Dach entlang läuft eine Regenrinne, und das Rohr nach unten ist eine Orgelpfeife. Ein bisschen schief.)' },
      { walk: 'wido', to: 'brix', near: 1.6 },
      { say: 'wido', t: 'Ah, Besuch! Wenn ihr Glocken hören wollt: Mittag. Wenn ihr den Turm singen hören wollt: Regen.' },
      { say: 'wido', t: 'Bei Regen läuft das Wasser durch das Rohr da, und der ganze Turm summt ein E. Die Leute bleiben stehen. Die Leute kommen extra bei Regen raus.| Stellt euch vor: Leute, die sich auf Regen freuen.' },
      { do: () => organ('E') }, { say: 'volt', t: 'Mein Vater hat Ihnen die verkauft. Bertolt.' },
      { say: 'wido', t: 'Bertolt hat meine Glocken gestimmt. Umsonst. Er hat gesagt, eine schiefe Glocke ist wie ein Mann mit Zahnschmerzen: Sie lächelt, aber man hört es.' },
      { say: 'wido', t: 'Jeden Sonntag ist er mit einem kleinen Jungen auf den Turm gestiegen. Der Kleine hatte Angst vor der Höhe und hat die ganze Zeit gesungen, damit er nicht runterguckt. Falsch, aber laut.' },
      { say: 'volt', t: 'Ich singe nicht falsch. Ich singe frei.' },
      { pose: 'wido', i: 1 }, { say: 'wido', t: 'Du? DU bist das? Ha! Du singst immer noch, damit du nicht runterguckst, was?' }, { pose: 'wido', i: null },
      { say: 'brix', t: '(Volt macht den Mund auf, für einen Witz. Es kommt keiner.)' },
      takeOrLeave(i, 'Das Fallrohr vom Turm abnehmen?'),
      ...T({ say: 'wido', t: 'Nimm sie. Ich hatte ein paar Jahre lang einen singenden Turm. Das ist mehr, als die meisten haben.| Aber wenn es das nächste Mal regnet und keiner bleibt stehen, schreib ich dir einen bösen Brief.' },
        { say: 'volt', t: 'Behalten Sie sie. Ich will nicht schuld sein, dass sich hier keiner mehr auf Regen freut.' }),
      ...T(null, { say: 'wido', t: 'Dann komm im Herbst. Da regnet es am schönsten.' }),
    ],
    mathilde: () => [
      { say: 'brix', t: '(Ein kleines Haus mit blauen Fensterläden. Vor der Tür ein Hocker, auf dem Hocker eine Orgelpfeife. Darin Blumen. Frische.)' },
      { walk: 'mathilde', to: 'brix', near: 1.6 },
      { say: 'mathilde', t: 'Ihr starrt auf meine Vase. Alle starren auf meine Vase. Sie ist aus Messing. Sie ist schön. Fertig.' },
      { say: 'volt', t: '„G an Mathilde. Ausgerechnet.“ Das hat er geschrieben. Bertolt. Mein Vater.' },
      { emote: 'mathilde', e: '!' },
      { say: 'mathilde', t: '„Ausgerechnet.“ Natürlich hat er das geschrieben. Der alte Esel.' },
      { say: 'mathilde', t: 'Wir sind einen Sommer lang zusammen zum Tanz gegangen. Er hat mir jede Woche Blumen gebracht. Dann kam deine Mutter in die Stadt. Und er hat die Blumen ihr gebracht.' },
      { say: 'volt', t: 'Papa hatte eine … vor Mama? PAPA?' },
      { say: 'mira', t: 'Ha! Volt, guck dein Gesicht an!' },
      { say: 'mathilde', t: 'Als er die Pfeife verkaufen musste, hab ich sie gekauft. Er hat gelacht und gesagt: „Jetzt haben die Blumen endlich ein Haus.“| Der einzige gute Satz, den er je zu mir gesagt hat.| Na gut. Einer von vielen.' },
      { do: () => organ('G') }, { say: 'mathilde', t: 'Ich stell jeden Montag frische rein. Seit sieben Jahren. Sag nichts. Sag einfach nichts.' },
      takeOrLeave(i, 'Mathilde nach der Vase fragen?'),
      ...T({ say: 'mathilde', t: 'Nimm sie. Die Blumen stell ich in ein Glas. Glas ist auch schön. Glas hat nur keinen Ton.' },
        { say: 'volt', t: 'Nein. Die Blumen wohnen hier. Ich bin doch kein Unmensch. Ich bin nur ein Mensch mit sehr verwirrten Gefühlen gerade.' }),
      ...T({ say: 'brix', t: '(Sie schüttet das Wasser aus, wischt die Pfeife innen mit der Schürze trocken und gibt sie Volt. Die Blumen behält sie in der Hand.)' },
        { say: 'mathilde', t: 'Du hast seine Ohren. Und seinen Mund. Der redet auch zu viel.' }),
    ],
    grete: () => part === 2 ? [
      { say: 'grete', t: 'Danke. Die kamen jetzt jeden Tag. Ich hab gesagt, die Pfeife gehört dem Feuer. Das haben sie nicht verstanden. Kutten verstehen nichts von Feuer.' },
      { say: 'grete', t: 'Dein Vater hat mir erklärt, wie Luft singt. Ich hab ihm erklärt, wie Feuer frisst. Wir haben einen Winter lang an einer Glocke aus Kupfer gebaut. Sie ist gesprungen. Wir haben so gelacht.' },
      { say: 'grete', t: 'Und er hat immer gesagt: Mein Junge wird mal besser als ich. Der hat das Gehör. Er weiß es nur noch nicht.' },
      { say: 'volt', t: '…Er hat das gesagt? Mir hat er gesagt, ich soll weniger trommeln.' },
      { say: 'grete', t: 'Väter sagen den falschen Leuten das Richtige. Hab ich bei meinem auch gemerkt. Zu spät, wie alle.' },
      takeOrLeave(i, 'Die Pfeife vom Blasebalg nehmen?'),
      ...T({ say: 'grete', t: 'Nimm sie. Bei dir suchen die Kutten wenigstens nicht. Ich bau mir eine Düse aus Eisen. Die singt nicht, aber sie hält den Mund.' },
        { say: 'volt', t: 'Lass sie hier. Und wenn die Kutten wiederkommen, spiel ihnen ein A. Ein sehr lautes.' }),
      ...T(null, { say: 'grete', t: 'Mit dem Hammer. Ich spiel es mit dem Hammer.' }),
    ] : [
      { say: 'brix', t: '(Eine Schmiede. Am Blasebalg steckt eine Orgelpfeife als Düse. Jeder Stoß ins Feuer klingt wie ein A. Die Schmiedin arbeitet im Takt.)' },
      { do: () => organ('A', 1.2) }, { walk: 'grete', to: 'brix', near: 1.6 },
      { say: 'grete', t: 'Hört ihr das? A. Immer A. Ich schmiede nur noch in A. Meine Hufeisen sind gestimmt.' },
      { say: 'volt', t: 'Die Pfeife ist von meinem Vater. Bertolt.' },
      { say: 'grete', t: 'Bertolt? Dann seid ihr nicht die Ersten heute, die nach ihr fragen.' },
      { shake: 0.3 }, { spawn: 'k1', look: ['story_b', 4, 5], at: s ? [s[0] - 3, s[1] + 2] : [G.player.x - 3, G.player.y + 2], name: 'Graue Kutte', dir: 1 },
      { say: 'akolyth', t: 'Grete. Wir sagen es nicht noch mal. Herr Cydan hat Bertolt gepflegt, als er krank war. Bis zum Ende. Was Bertolt gehört hat, gehört ihm.' },
      { say: 'akolyth', t: 'Herr Cydan sammelt Töne. Für das große Fest. Gib uns die Pfeife.' },
      { emote: 'volt', e: '!' },
      { say: 'volt', t: 'Gepflegt. Bis zum Ende.| Der hat ihn gepflegt, bis er nichts mehr gesagt hat. Ich war nicht da. Aber ich weiß jetzt, wie die Tropfen gewirkt haben.' },
      { say: 'volt', t: 'Holt sie euch. Kommt. Ich hab heute schon den ganzen Tag nett über meinen Vater geredet. Ich brauch eine Pause.' },
      { remove: 'k1' },
    ],
    tilda: () => [
      { say: 'brix', t: '(Ein Feld am Rand der Siedlung. Eine Vogelscheuche mit Strohhut, an ihrem Arm hängt eine Orgelpfeife. Ein Mädchen bläst hinein. Es klingt wie ein sehr trauriger Elefant. Die Krähen fliegen davon.)' },
      { say: 'tilda', t: 'HA! Weg mit euch! Das ist MEIN Feld!' },
      { walk: 'tilda', to: 'brix', near: 1.6 },
      { say: 'tilda', t: 'Ihr seid keine Krähen. Was wollt ihr?' },
      { say: 'volt', t: 'Die Pfeife da. Die hat mein Papa gebaut.' },
      { say: 'tilda', t: 'Die hat MEIN Opa gekauft. Opa Ude. Der ist tot. Jetzt gehört sie mir. Und den Krähen gehört gar nichts.' },
      { say: 'tilda', t: 'Opa hat erzählt, der Mann mit den Ohren hat gesagt: Sie soll was zu tun haben. Eine Pfeife, die nichts zu tun hat, wird traurig.' },
      { say: 'tilda', t: 'Sie hat jeden Tag was zu tun. Die Krähen haben Angst vor ihr. Ich auch ein bisschen.' },
      { say: 'volt', t: '(Volt hockt sich vor Tilda hin, auf Augenhöhe.) Willst du wissen, wie man richtig reinbläst? Nicht so, dass es nach Elefant klingt?' },
      { say: 'tilda', t: '…Ja.' },
      { pose: 'tilda', i: 1 }, { do: () => organ('H', 3) },
      { say: 'brix', t: '(Volt zeigt es ihr. Lippen locker, Luft langsam. Die Pfeife singt ein klares H über das ganze Feld. Die Krähen kommen zurück und hören zu.)' },
      { pose: 'tilda', i: null }, { say: 'tilda', t: 'Jetzt kommen sie ja wieder!' },
      { say: 'volt', t: 'Ja. Das ist der Haken an schöner Musik.' },
      takeOrLeave(i, 'Tilda um die Pfeife bitten?'),
      ...T({ say: 'tilda', t: 'Tausch. Ich will was dafür. Was Lautes.' }, { say: 'volt', t: 'Behalt sie. Die hat einen Job. Und eine Chefin. Mehr kann eine Pfeife nicht wollen.' }),
      ...T({ say: 'volt', t: 'Ein Lied. Ich schreib dir ein Lied gegen Krähen. Es heißt „Haut ab“. Es hat drei Strophen, alle heißen „Haut ab“.' },
        { say: 'tilda', t: 'Ich pass auf sie auf. Und wenn du wiederkommst, kann ich es besser als du.' }),
      ...T({ say: 'tilda', t: '…Abgemacht.' }),
    ],
  };
  const steps = [...mates(...ALL), ...S[P.sid]().filter(Boolean)];
  if (P.fight && part !== 2) return run('v', steps, castOf(P.sid), () => { f.gfVfight = 1; wave('gv', 3, s || [G.player.x, G.player.y], 1); UI.toast?.('Die Kutten wollen die Pfeife!'); });
  steps.push(...coda(n));
  run('v', steps, castOf(P.sid), r => {
    const take = r?.[key] === 0; (f.gfVd ||= {})[i] = 1; (f.gfVt ||= {})[i] = take ? 1 : 0;
    if (take) { f.gfVtake = (f.gfVtake || 0) + 1; unprop(f.gfVS?.[i], P.k); UI.toast?.('Volt nimmt die ' + P.note + '-Pfeife mit.'); } else UI.toast?.('Die ' + P.note + '-Pfeife bleibt, wo sie ist.');
    gainXp(80); if (vDone() >= 5) done('gv2')();
  });
}
function einTon() {
  const f = F(), n = f.gfVtake || 0;
  run('v', [
    { fade: 1 }, { do: () => setHour(20) }, { mood: 'nacht' }, { fade: 0 },
    ...mates(...ALL),
    { say: 'brix', t: '(Abend. Ein Hügel über dem Weg. Volt hat die Kiste von Hedda neben sich stehen und tut so, als würde er sie nicht ansehen.)' },
    n ? { say: 'brix', t: '(In der Kiste liegen jetzt ' + ['', 'eine Pfeife', 'zwei Pfeifen', 'drei Pfeifen', 'vier Pfeifen', 'alle fünf Pfeifen'][n] + '. Daneben der Zettel, die braunen Flaschen, das Bonbon.)' }
      : { say: 'brix', t: '(In der Kiste liegt nur der Zettel. Volt hat keine einzige Pfeife mitgenommen.)' },
    { say: 'volt', t: 'Wisst ihr, was komisch ist? Ich hab gedacht, ich find fünf Löcher. Fünf Sachen, die fehlen.' },
    { say: 'volt', t: 'Und dann gibt es einen Bäcker, der jeden Morgen an ihn denkt. Einen Turm, der bei Regen singt. Eine Frau, die ihm seit sieben Jahren böse ist und trotzdem Blumen wechselt. Eine Schmiedin, die in A schmiedet. Und ein Kind, das Krähen erschreckt.' },
    { say: 'volt', t: 'Die Orgel hat fünf Löcher. Aber er hat keine.| Er ist überall da, wo er die Pfeifen hingetan hat.' },
    { fade: 1 }, { paint: 1, sh: 'sp_bild' }, { fade: 0 },
    { say: 'volt', t: 'Ich war vier. Er hat mich auf die Orgelbank gesetzt und gesagt: Drück. Irgendeine. Ich hab gedrückt. Es kam ein Ton, so tief, dass die Bank gezittert hat.' },
    { say: 'volt', t: 'Ich hab geheult. Er hat gelacht. Er hat gesagt: Das war ein C. Das erste C von Volt. Das schreiben wir uns auf.' },
    { fade: 1 }, { paint: null }, { fade: 0 },
    ...(n ? [
      { say: 'brix', t: '(Volt nimmt eine Pfeife aus der Kiste. Er hält sie lange in der Hand, wie einen Vogel, der sich nicht entscheiden kann.)' },
      { ch: ['„Spiel einen Ton, Volt.“', '(Nichts sagen.)'], key: 'gv3' },
      { if: ['gv3', 0], say: 'volt', t: 'Einen. Nur einen. Der Rest gehört der Orgel. Und die Orgel gehört dem Fest. Irgendwann.' },
      { if: ['gv3', 1], say: 'brix', t: '(Brix sagt nichts. Volt nickt, als hätte er doch etwas gesagt.)' },
      { do: () => organ('C', 3.4) }, { bark: 'volt', t: '♪ Mmmmmmmmm ♪' }, { wait: 2.6 },
      { say: 'brix', t: '(Ein einziger Ton. Er geht über den Hügel, über den Weg, über das Gras. Irgendwo bellt ein Hund zurück. Volt setzt die Pfeife ab.)' },
    ] : [
      { say: 'volt', t: 'Ich hab keine mitgenommen. Ich weiß. Blöd. Aber ich weiß, wie sie klingen. Alle fünf.' },
      { ch: ['„Dann sing einen, Volt.“', '(Nichts sagen.)'], key: 'gv3' },
      { if: ['gv3', 1], say: 'brix', t: '(Brix sagt nichts. Volt nickt, als hätte er doch etwas gesagt.)' },
      { do: () => tone({ f: 131, w: 'sine', d: 3, v: 0.1, rv: 1 }) }, { bark: 'volt', t: '♪ Mmmmmmmmm ♪' }, { wait: 2.6 },
      { say: 'brix', t: '(Volt summt ein einziges C. Leise und so tief, wie er kann. Es klingt nicht wie eine Orgel. Es klingt wie ein Junge auf einer Orgelbank.)' },
    ]),
    { say: 'volt', t: 'Das war’s. Den Rest spiel ich, wenn die Orgel wieder ganz ist. Beim Fest. Vor allen. Mit Löchern, wenn’s sein muss.' },
    { say: 'mira', t: 'Das war schön, Volt.' },
    { say: 'volt', t: 'Das war ein Ton. Ein Ton ist nicht schön. Ein Ton ist ein Anfang.| …Das schreib ich mir auf. Der war gut.' },
    { say: 'fern', t: 'Schreib dazu: „Volts erstes C, zweiter Versuch.“' },
    { say: 'brix', t: '(Volt lacht. Zum ersten Mal an diesem Abend richtig. Dann wirft er Brix etwas zu: die winzige Pfeife aus der Kiste.)' },
    { say: 'volt', t: 'Papas Stimmpfeife. Damit hat er die anderen gestimmt. Nimm du sie. Du summst nämlich falsch, Brix. Immer einen halben Ton drunter. Seit Wochen. Ich hab nichts gesagt, weil ich nett bin.' },
  ], {}, () => { f.gfV3 = 1; give('gef_pipe', 1); setHour(7, true); done('gv3')(); });
}
/** Für das Blütenfest im Epilog (akt3.js): was Volt mit den Pfeifen macht */
export function voltFest() {
  const f = F(); if (!f.gfV3) return [];
  const left = PIPES.filter((P, i) => !(f.gfVt || {})[i]).map(P => ({ korbin: 'ein Bäcker', wido: 'ein Turm', mathilde: 'eine Vase', grete: 'eine Schmiede', tilda: 'ein Kind auf einem Feld' })[P.sid]);
  const n = f.gfVtake || 0;
  if (n >= 5) return [{ say: 'brix', t: '(Vorher steckt Volt fünf Pfeifen in die zweite Reihe von links. Sie passen. Sie haben immer gepasst.)' }];
  const list = left.length > 1 ? left.slice(0, -1).join(', ') + ' und ' + left[left.length - 1] : left[0];
  return [
    { say: 'brix', t: n ? '(Vorher steckt Volt die Pfeifen in die Orgel, die er mitgebracht hat. ' + n + ' von fünf. Die anderen Löcher lässt er offen.)' : '(Die fünf Löcher in der zweiten Reihe sind noch da. Volt sieht sie an und lächelt.)' },
    { say: 'volt', t: 'Die anderen spielen woanders mit. ' + list[0].toUpperCase() + list.slice(1) + '. Die sind heute auch dabei. Nur nicht hier.' },
  ];
}

// ================================================================== Mira – Die Sturmnacht
const see = () => { const f = F(); return f.a1See ? half(f.a1See) : f.a1P?.ufer?.c || null; };
// Hennes Logbuch ganz gelesen: Gezeitenherz in Kapitel 2 gespielt (dort ist es nie „zu spät“)
const logFull = () => A2.ord().slice(2, 4).includes('beach');
function orphan() {
  const f = F(); if (f.gfMH) return f.gfMH; const u = f.a1P?.ufer?.c || see(); if (!u) return null;
  const all = cityList(Math.floor(u[0] / 240), Math.floor(u[1] / 240), 2).filter(c => dist(...ctr(c), ...u) > 40), pool = all.filter(c => c.name !== f.a1P?.stadt?.name);
  const L = pool.length ? pool : all; if (!L.length) return null;
  const sc = c => Math.abs(dist(...ctr(c), ...u) - 150), best = L.reduce((a, b) => sc(b) < sc(a) ? b : a), c = ctr(best);
  return (f.gfMH = { c, name: best.name, p: [c[0] + 7, c[1] + 5] });
}
function shoreBuild(at) {
  const f = F(); if (f.gfMS) return; f.gfMS = { jacket: prop('spJacket', at[0] + 2, at[1] - 1, 3), wreck: prop('spWreck', at[0] - 3, at[1] - 2, 4) };
}
function orphanBuild(H) {
  const f = F(); if (f.gfMB) return; const [x, y] = H.p; f.gfMB = 1;
  prop('spNameBoard', x, y - 2, 3); prop('spBunk', x - 3, y, 3); prop('spBunk', x + 3, y, 3); prop('spBunk', x - 3, y + 3, 3); prop('spLogBench', x + 1, y + 3, 3);
}
function orphanCast(H) { const [x, y] = H.p; stand('berta', ['sp_fig', 0, 1], [x + 1, y - 1]); stand('pim', ['sp_fig', 2, 3], [x + 1, y + 2], { still: 1, name: F().gfMname }); }

function miraIntro() {
  const L = logFull();
  if (run('m', [
    ...mates(...ALL),
    { say: 'brix', t: '(Nach dem zweiten Herz. Mira geht vorneweg, schneller als sonst. Sie hat seit einer Stunde keinen Witz gemacht.)' },
    ...(L ? [
      { say: 'mira', t: 'Henne hat es aufgeschrieben. „Er nahm die Waisen mit.“ Mit. Wohin mit? Da steht nicht, wohin.' },
      { say: 'mira', t: 'Ich will nach Hause. An den Uferweiler. Jost stand in der Nacht am Steg. Jost weiß alles, was am Ufer passiert. Er hat mir nur nie alles erzählt.' },
    ] : [
      { say: 'mira', t: 'Ich muss was machen. Ich war neun Jahre nicht an der Stelle. An der Landzunge, wo das Boot liegt.' },
      { say: 'mira', t: 'Ich will nach Hause. An den Uferweiler. Jost stand in der Nacht am Steg. Er hat mir nie alles erzählt. Das weiß ich. Das hab ich immer gewusst.' },
    ]),
    { say: 'volt', t: 'Heimaturlaub! Mit Fisch? Bitte sag, mit Fisch.' },
    { say: 'mira', t: 'Mit grauem Fisch, wenn du Pech hast.| Nein. Mit buntem. Ihr habt den See ja geheilt. Ha. Ich vergess das immer.' },
  ], {}, null)) F().gfM0 = 1;
}
function sturm(at) {
  const f = F(), H = orphan(), sp = f.gfMS || {}, jk = sp.jacket ? half(sp.jacket) : [at[0] + 2, at[1] - 1];
  run('m', [
    ...mates(...ALL),
    { say: 'brix', t: '(Der Uferweiler. Der See ist blau. Am Ende der Landzunge steht ein Pfahl, an dem eine kleine Jacke hängt. Blau gewesen, jetzt fast weiß. Daneben, halb im Sand, ein Bootsrumpf.)' },
    { walk: 'mira', to: jk, near: 1.3 },
    { say: 'mira', t: 'Die hab ich da hingehängt. Am Morgen danach. Damit er sie findet, wenn er zurückschwimmt. Ihm war immer kalt.' },
    { say: 'mira', t: 'Neun Jahre hängt sie da. Jeden Frühling hab ich den Knoten neu gebunden, damit der Wind sie nicht holt.' },
    { say: 'fern', t: 'Und das Boot?' },
    { say: 'mira', t: 'Das ist es. Es lag einen Winter auf der Sandbank, dann hat das Eis es ans Ufer geschoben. Keiner wollte es wegräumen. Keiner wollte es angucken.' },
    { say: 'brix', t: '(Am Rumpf, halb unter dem Sand: ein Ring aus blauem Garn um eine Klampe. Ein Fischerknoten. Falsch herum gebunden.)' },
    { emote: 'mira', e: '!' },
    { say: 'mira', t: 'Das ist seiner. Falsch herum. Er hat das Boot festgemacht.| Er hat das Boot FESTGEMACHT, Brix. Wer ertrinkt, macht kein Boot fest.' },
    { walk: 'g_jost', to: 'brix', near: 1.8 },
    { say: 'g_jost', t: 'Mira, Kind. Ich hab dich vom Steg aus gesehen. Du stehst wieder am Pfahl.' },
    { say: 'mira', t: 'Jost. Was hast du gesehen? Damals, in der Nacht. Alles. Nicht das, was du allen erzählst.' },
    { say: 'brix', t: '(Jost setzt sich auf den Rumpf. Er sieht sehr lange aufs Wasser.)' },
    { fade: 1 }, { paint: 0, sh: 'sp_bild' }, { fade: 0 },
    { say: 'g_jost', t: 'Es war die schlimmste Nacht, die ich kenne. Das Licht vom Leuchtturm ging aus, und dann sah man nichts mehr. Nur Blitze.' },
    { say: 'g_jost', t: 'Am Morgen kam ein Wagen die Küste herauf. Ein netter Mann mit einer Laterne. Er hat Decken verteilt. Und Brot. Und er hat die Kinder eingesammelt, die übrig waren. Die keiner mehr hatte.' },
    { say: 'g_jost', t: 'Er trug ein Kind auf dem Arm. Schlafend, eingewickelt. Ich hab nur die Hand gesehen.| Am Handgelenk war blaues Garn.' },
    { fade: 1 }, { paint: null }, { fade: 0 },
    logFull() ? { say: 'mira', t: 'Henne hat es aufgeschrieben. Er hat gelebt. Und du hast ihn gesehen. Du hast ihn [g]gesehen[/g], Jost.' }
      : { say: 'mira', t: 'Er hat … er war …| Jost. Er hat gelebt? Er hat [s]gelebt[/s]?' },
    { say: 'g_jost', t: 'Ich hab gedacht, ich hab mich getäuscht. Ich wollte, dass ich mich getäuscht hab. Du hattest schon einen Bruder verloren. Ich wollte dir nicht noch einen geben, den man wieder verliert.' },
    { say: 'g_jost', t: 'Auf dem Wagen stand etwas. Gelb auf Blau: [g]Haus Sonnenschein[/g]. Ein Waisenhaus, drüben in ' + (H ? H.name : 'der Stadt') + '.' },
    { ch: ['Mira, wir gehen hin.', '(Mira festhalten.)'], key: 'gm1' },
    { if: ['gm1', 0], say: 'mira', t: 'Ja. Ja, jetzt sofort. Nein, erst … Ja. Jetzt sofort.' },
    { if: ['gm1', 1], say: 'mira', t: 'Ich fall nicht um. Ich fall nicht …| Ich fall vielleicht ein bisschen um. Halt mal fest. Ja. So.' },
    { say: 'mira', t: 'Jost. Ich bin dir nicht böse. Morgen vielleicht. Heute nicht.' },
    { say: 'g_jost', t: 'Das hat deine Mutter auch immer gesagt. Morgen vielleicht.' },
  ], castOf('g_jost'), done('gm1'));
}
function sonnenschein(H) {
  run('m', [
    ...mates(...ALL),
    { say: 'brix', t: '(' + H.name + '. Am Rand der Stadt ein Haus mit verblichenem Schild: „Haus Sonnenschein“. Im Hof stehen Stockbetten zum Lüften. Viel mehr Betten als Kinder.)' },
    { say: 'brix', t: '(Auf einer Bank sitzt ein Junge. Grau. Er sieht durch euch hindurch.)' },
    { walk: 'berta', to: 'brix', near: 1.6 },
    { say: 'berta', t: 'Wir nehmen keine mehr auf. Wir haben kein Geld mehr, seit … Ach. Ihr seid zu groß für ein Waisenhaus. Was wollt ihr?' },
    { say: 'mira', t: 'Vor neun Jahren. Nach der Sturmnacht an der Leuchtturmküste. Ein Wagen voller Kinder. Ein Fischerjunge, neun Jahre alt. Blaues Garn am Handgelenk.' },
    { say: 'berta', t: '…Taro.' },
    { emote: 'mira', e: '!' },
    { say: 'berta', t: 'Er hat jeden Knoten im Haus neu gebunden. Schnürsenkel, Vorhänge, die Zöpfe der Mädchen. Alles falsch herum. Und jede Nacht hat er nach einer Mira gerufen. Jede Nacht, ein ganzes Jahr.' },
    { pose: 'berta', i: 1 }, { say: 'berta', t: 'Bist du … bist du die Mira?' }, { pose: 'berta', i: null },
    { say: 'brix', t: '(Mira antwortet nicht. Sie setzt sich auf eins der Betten, weil die Beine nicht mehr wollen.)' },
    { say: 'mira', t: 'Ein Jahr. Er war ein ganzes Jahr hier. Zwei Tage weg von mir. Und ich hab am Pfahl gestanden und aufs Wasser geguckt.' },
    { say: 'volt', t: '(ganz leise) Wo ist er jetzt?' },
    { say: 'berta', t: 'Herr Cydan hat das Haus bezahlt. All die Jahre. Er kam jeden Winter und hat die Begabten abgeholt. Für die besondere Schule, hat er gesagt. Für ein besseres Leben.' },
    { say: 'berta', t: 'Taro war so begabt. Und so wütend. Er wollte immer der Beste sein, damit ihn einer abholt.| Dann hat ihn einer abgeholt.' },
    { say: 'fern', t: 'Und die, die nicht begabt waren?' },
    { say: 'brix', t: '(Berta sieht zu dem grauen Jungen auf der Bank. Sie sagt nichts.)' },
    { say: 'berta', t: 'Es steht alles in den Akten. Wer kam, wer ging, wohin. Ich hab alles aufgeschrieben. Ich hol sie euch …' },
    { shake: 0.4 },
    { say: 'brix', t: '(Rauch. Hinter dem Haus. Graue Kutten mit Fackeln, und eine von ihnen trägt einen Arm voll Papier.)' },
    { say: 'berta', t: 'DIE AKTEN! Die holen die Akten!' },
    { say: 'mira', t: 'Nein. Nein, nein, nein. Nicht DAS. Nicht jetzt, wo es endlich irgendwo steht!' },
  ], castOf('berta', 'pim'), () => { done('gm2')(); wave('gm', 4, H.p, 2); UI.toast?.('Rettet die Akten!'); });
}
function andererName(H) {
  run('m', [
    ...mates(...ALL),
    { say: 'brix', t: '(Der Rauch verzieht sich. Die Hälfte der Akten ist Asche. Berta kniet im Hof und sammelt, was übrig ist, Blatt für Blatt, wie Laub.)' },
    { walk: 'berta', to: 'brix', near: 1.6 },
    { say: 'berta', t: 'Hier. Hier ist seins. Die Ecke ist verbrannt, aber … hier.' },
    { say: 'akte', t: '„Taro. Fischerjunge, etwa neun Jahre. Gefunden nach der Sturmnacht, Leuchtturmküste. Knotet alles falsch herum. Weint nachts. Sehr begabt. Sehr wütend.“' },
    { say: 'akte', t: '„Abgeholt von Hr. C., zweiter Winter. Für die besondere Schule. Neuer Name: …“' },
    { say: 'brix', t: '(Dort, wo der neue Name stehen müsste, ist ein Fleck. Kein Brandfleck. Tinte. Jemand hat den Namen zugemalt, dick und schwarz, damit man ihn nie wieder lesen kann.)' },
    { say: 'mira', t: 'Ein neuer Name. Sie haben ihm einen neuen Namen gegeben.' },
    { walk: 'pim', to: 'mira', near: 1.4 },
    { say: 'pim', t: 'In der Schule kriegen alle einen neuen. Dann vergessen sie den alten. Das ist besser, sagt Herr Cydan. Der alte Name tut weh.' },
    { say: 'mira', t: 'Und du? Wie heißt du?' },
    { say: 'pim', t: 'Ich war nicht begabt genug für einen neuen. Und den alten hab ich trotzdem vergessen.' },
    { say: 'brix', t: '(Er sagt es ohne Traurigkeit. Er sagt es, wie man sagt, dass es regnet.)' },
    { say: 'mira', t: 'Brix. Gib du ihm einen. Du kennst dich mit neuen Namen aus.' },
    { ch: ['„Fink.“', '„Tau.“', '„Knoten.“'], key: 'gm4' },
    { if: ['gm4', 0], say: 'mira', t: 'Fink. Wie Pips. Klein und laut. Du wirst noch laut, wart’s ab.' },
    { if: ['gm4', 1], say: 'mira', t: 'Tau. Das, was morgens auf dem Gras liegt, bevor einer drauftritt. Gut. Pass auf, dass keiner drauftritt.' },
    { if: ['gm4', 2], say: 'mira', t: 'Knoten! Ha! Das ist der dümmste Name, den ich je gehört hab. Er ist perfekt.' },
    { pose: 'pim', i: 1 }, { emote: 'pim', e: '!' }, { do: () => { const n = npc('pim'); if (n) sparkle(n.x, n.y, ['#ffb0c0', '#ffd8a0', '#a0d8ff']); sfx('ding'); } },
    { say: 'brix', t: '(Für einen Augenblick hat der Junge Farbe im Gesicht. Rosa Wangen, braune Augen. Dann wird er wieder grau. Aber er hält Miras Ärmel fest und lässt nicht los.)' },
    { pose: 'pim', i: null },
    { say: 'berta', t: 'Ich bleib hier. Ich pass auf ihn auf. Auf alle, die noch da sind. Und wenn ihr den Taro findet …' },
    { say: 'mira', t: 'Dann bring ich ihn her. Und er bindet dir alle Schnürsenkel falsch herum. Versprochen.' },
    { say: 'mira', t: 'Ein anderer Name. Egal welcher. Ich erkenn ihn trotzdem.| Am Knoten. Am falschen Knoten erkenn ich ihn.' },
    { say: 'brix', t: '(Mira nimmt ein Stück blaues Garn aus der Tasche und bindet Brix einen Knoten ums Handgelenk. Einmal rum, durch, zurück.| Falsch herum.)' },
    { say: 'mira', t: 'Damit du nicht auch verloren gehst. Einer reicht.' },
  ], castOf('berta', 'pim'), r => { const n = npc('pim'), nm = ['Fink', 'Tau', 'Knoten'][r?.gm4 ?? 0] || 'Fink'; if (n) n.name = n.label = nm; F().gfMname = nm; F().gfM4 = 1; give('gef_knot', 1); done('gm4')(); });
}

// ================================================================== Fern – Die Gegangenen
function village() { const P = F().a1P; return P?.fern?.c || (P?.hain ? [P.hain.hx + 0.5, P.hain.hy + 10.5] : null); }
const vName = () => F().a1P?.fern?.name || 'Ferns Dorf';
function villageBuild(v) {
  const f = F(); if (f.gfFB) return; f.gfFB = 1; const [x, y] = v;
  f.gfFT = prop('spNotchTree', x + 4, y - 3, 4); prop('spLogBench', x + 2, y + 1, 3);
  f.gfFP = [prop('spCradle', x - 3, y + 1, 3), prop('spShoes', x + 1, y + 3, 3), prop('spShoes', x - 5, y + 3, 3), (f.gfFL = prop('spLetters', x - 5, y - 2, 3))].filter(Boolean);
}
// Das Arbeitslager: 170–220 Felder vom Dorf, eher in zahmer Gegend; der genaue Platz wird erst vor Ort gesucht (dann ist das Gebiet geladen)
function campAt() {
  const f = F(); if (f.gfFC) return f.gfFC; const v = village(); if (!v) return null;
  if (!f.gfFC0) {
    let best = null;
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + 0.4, r = 170 + (k % 3) * 25, x = Math.round(v[0] + Math.cos(a) * r), y = Math.round(v[1] + Math.sin(a) * r), s = surf(x, y);
      if (s.water || ['ocean', 'beach', 'basalt'].includes(s.bi)) continue; const sc = regionLv(x, y) * 10 + Math.abs(r - 195) * 0.1; if (!best || sc < best[2]) best = [x + 0.5, y + 0.5, sc]; }
    f.gfFC0 = best ? [best[0], best[1]] : [v[0] + 180, v[1]];
  }
  if (!near(f.gfFC0, 40)) return f.gfFC0;
  const [x0, y0] = f.gfFC0;
  for (let r = 0; r <= 16; r += 2) for (let k = 0; k < Math.max(1, r * 2); k++) { const a = k / Math.max(1, r * 2) * 6.283, x = Math.round(x0 + Math.cos(a) * r), y = Math.round(y0 + Math.sin(a) * r); if (roomy(x, y, 3) >= 30) return (f.gfFC = [x + 0.5, y + 0.5]); }
  const s = spotNear(Math.round(x0), Math.round(y0), 0, 10); return (f.gfFC = s ? half(s) : f.gfFC0);
}
function campBuild(c) {
  const f = F(); if (f.gfFCB || !f.gfFC) return; f.gfFCB = 1; const [x, y] = c;
  prop('a3Tent', x - 4, y - 3, 3); prop('a3Tent', x + 4, y - 4, 3); prop('a3Brazier', x, y - 2, 2); prop('a3Banner', x + 2, y - 1, 2); prop('spPot', x - 2, y + 2, 2);
  for (const [dx, dy] of [[-7, 0], [7, 0], [-6, 4], [6, 4]]) prop('a3Palisade', x + dx, y + dy, 2);
  prop('a3Stroke', x + 3, y + 4, 2); prop('a3Ink', x - 4, y + 5, 2);
}
function campCast(c) {
  const [x, y] = c; stand('g_jaro', ['story_d', 10, 11], [x + 2, y + 3], { still: 1 });
  stand('g_grau1', ['story_d', 10, 11], [x - 3, y + 4], { still: 1, name: 'Der Bäcker' }); stand('g_grau2', ['story_a', 10, 11], [x + 5, y + 2], { still: 1, name: 'Die Weberin' });
}
function fernIntro() {
  if (run('f', [
    ...mates(...ALL),
    { say: 'brix', t: '(Seit dem Geisterbaum geht Fern hinten. Fern, die sonst immer vorneweg geht, drei Bäume voraus, wie Pips.)' },
    { say: 'fern', t: '„Nicht tot. Aber grau.“ Das haben die Echos gesagt. Über mein Dorf.' },
    { say: 'fern', t: 'Ich war seit Wochen nicht mehr da. Ich hab mich nicht getraut. Wenn man nicht hingeht, ist es nicht leer. Dann ist es nur … woanders.' },
    { say: 'fern', t: 'Ich will hin. Und dann will ich wissen, wohin sie gegangen sind. Nicht ungefähr. Genau.' },
    { say: 'mira', t: 'Wir kommen mit.' },
    { say: 'fern', t: 'Hab ich nicht gefragt.' },
    { say: 'volt', t: 'Das ist bei uns so üblich. Keiner fragt, alle kommen mit. Wir sind wie ein Schnupfen.' },
  ], {}, null)) F().gfF0 = 1;
}
function leeresDorf(v) {
  const f = F(), c = campAt(), dir = c ? 'im ' + dirWord(c[0] - v[0], c[1] - v[1]) : 'weit weg', P = s => s ? half(s) : null;
  const cradle = P((f.gfFP || [])[0]) || [v[0] - 3, v[1] + 1], tree = P(f.gfFT) || [v[0] + 4, v[1] - 3], lett = P(f.gfFL) || [v[0] - 5, v[1] - 2];
  run('f', [
    ...mates(...ALL),
    { say: 'brix', t: '(' + vName() + '. Die Türen stehen offen. Auf den Tischen Teller, auf den Tellern etwas, das mal Essen war. Vor den Türen Schuhe, ordentlich nebeneinander.)' },
    { say: 'fern', t: 'Sie haben die Schuhe ausgezogen. Herr Cydan hat gesagt, im besseren Leben läuft man barfuß. Weil der Boden dort weich ist.' },
    { say: 'volt', t: '…Ich hasse ihn. Ich hab das noch nie über jemanden gesagt. Doch, über einen Wirt. Aber nicht so.' },
    { walk: 'fern', to: cradle, near: 1.3 },
    { say: 'brix', t: '(Eine Wiege unter einem Vordach. Leer. Ein Kissen mit einer gestickten Blume.)' },
    { say: 'fern', t: 'Die kleine Pia. Drei Wochen alt. Sie konnte nicht mal „Ja“ sagen. Sie haben sie trotzdem mitgenommen.' },
    { fade: 1 }, { paint: 2, sh: 'sp_bild' }, { fade: 0 },
    { say: 'fern', t: 'Ich hab an dem Abend auf dem Baum gesessen. Ich hab gesehen, wie sie gehen. Mit Laternen. Alle in einer Reihe. Keiner hat sich umgedreht.' },
    { say: 'fern', t: 'Ich hab nicht gerufen. Ich hab gedacht: Wenn ich rufe und sie drehen sich nicht um, dann weiß ich es. Wenn ich nicht rufe, weiß ich es nicht.' },
    { fade: 1 }, { paint: null }, { fade: 0 },
    { walk: 'fern', to: tree, near: 1.5 },
    { say: 'brix', t: '(Ein alter Baum am Dorfplatz. Die Rinde ist voller Kerben, neben jeder ein Buchstabe. Ganz unten winzige, weiter oben größere.)' },
    { say: 'fern', t: 'Der Kerbenbaum. Jedes Kind kriegt jedes Jahr eine Kerbe. So hoch, wie es ist. Hier, F. Das bin ich. Mit vier. Mit fünf. Mit sechs.' },
    { say: 'fern', t: 'Dieses Jahr hat keiner geschnitzt.' },
    { walk: 'fern', to: lett, near: 1.5 },
    { say: 'brix', t: '(An einer Tür hängen Briefe, mit Nägeln festgemacht. Die meisten sind alt und vom Regen gewellt: „Wir sind mit Herrn Cydan gegangen.“ Einer ist neu. Das Papier ist noch weiß.)' },
    { say: 'gbrief', t: '„Fern. Falls du das liest. Wir sind nicht im besseren Leben. Wir sind in einem Lager, ' + dir + ', zwei Tage zu Fuß. Wir graben. Ich weiß nicht mehr, wonach.“' },
    { say: 'gbrief', t: '„Herr Cydan sagt, das ist das bessere Leben. Die anderen sagen es auch. Ich weiß nicht mehr, warum ich dir schreibe. Ich wollte nur, dass einer weiß, wo wir sind. – J.“' },
    { say: 'fern', t: 'Jaro. Der mir das Klettern beigebracht hat. Der hat nie Briefe geschrieben. Der konnte kaum schreiben.| Er hat es trotzdem gemacht. Für mich.' },
    { ch: ['Wir holen sie.', 'Wir gehen hin und sehen nach.'], key: 'gf1' },
    { if: ['gf1', 0], say: 'fern', t: 'Holen. Ja. Wenn sie wollen.| Sie wollen. Natürlich wollen sie.' },
    { if: ['gf1', 1], say: 'fern', t: 'Nachsehen. Gut. Nachsehen kann ich. Hoffen kann ich nicht so gut.' },
  ], {}, done('gf1'));
}
function lager(c) {
  if (run('f', [
    ...mates(...ALL),
    { say: 'brix', t: '(Ein Lager. Graue Zelte, eine Palisade, ein violettes Feuer. Dazwischen Gruben in der Erde. In den Gruben graben graue Menschen, langsam, gleichmäßig, ohne aufzusehen.)' },
    { cam: [c[0], c[1] + 2], t: 1 },
    { say: 'fern', t: 'Das ist der Bäcker. Und die Weberin. Und der da … das ist Jaro.' },
    { cam: null, t: 0.6 },
    { walk: 'fern', to: 'g_jaro', near: 1.4 },
    { say: 'fern', t: 'Jaro. Jaro, ich bin’s. Fern. Du hast mir geschrieben.' },
    { say: 'g_jaro', t: 'Hab ich? …Kann sein. Ich schreibe manchmal Sachen. Dann weiß ich nicht mehr, warum.' },
    { say: 'g_jaro', t: 'Du darfst hier nicht stehen. Da wird gegraben.' },
    { say: 'brix', t: '(Er gräbt weiter. Unter seiner Schaufel schimmert es bunt: Farbe in der Erde, wie Adern. Was er ausgräbt, kommt in einen Sack. Der Sack ist grau.)' },
    { spawn: 'k1', look: ['story_b', 4, 5], at: [c[0] + 3, c[1] - 3], name: 'Graue Kutte', dir: -1 },
    { say: 'akolyth', t: 'He! Ihr da! Weg von den Arbeitern! Das ist Herrn Cydans Lager!' },
    { say: 'fern', t: 'Das sind keine Arbeiter. Das ist mein [g]Dorf[/g].' },
    { remove: 'k1' },
  ], castOf('g_jaro', 'g_grau1', 'g_grau2'), () => { wave('gf', 3, c, 3); UI.toast?.('Vertreibt die Wachen!'); })) F().gfF2a = 1;
}
function ivo(c) {
  run('f', [
    ...mates(...ALL),
    { say: 'brix', t: '(Die Wachen sind weg. Die Grauen graben weiter. Keiner von ihnen hat aufgesehen, nicht ein einziges Mal.)' },
    { walk: 'g_ivo', to: 'fern', near: 1.4 },
    { say: 'g_ivo', t: 'Fern? FERN! Du bist gekommen! Ach, wie schön! Ich hab immer gesagt, irgendwann kommt Fern auch!' },
    { say: 'brix', t: '(Ein junger Mann in grauer Kutte. Aber er ist nicht grau. Er hat rote Backen und lacht, und er umarmt Fern, bevor sie die Schleuder heben kann.)' },
    { say: 'fern', t: 'Ivo. Du … du bist bei denen.' },
    { say: 'g_ivo', t: 'Ich bin Vorarbeiter! Stell dir vor. Ich! Im Dorf war ich der, der nie trifft. Der Dumme. Der, über den alle gelacht haben. Du auch.' },
    { say: 'g_ivo', t: 'Hier kennt Herr Cydan meinen Namen. Er hat gesagt: Ivo, du bist wichtig. Mir hat noch nie einer gesagt, dass ich wichtig bin.' },
    { say: 'fern', t: 'Ivo. Guck sie dir an. Guck Jaro an. Die sind grau. Die wissen nicht mehr, wer sie sind!' },
    { say: 'g_ivo', t: 'Sie sind ruhig. Sie haben keine Angst mehr. Das ist doch gut? Früher hatte Jaro immer Angst vorm Winter.' },
    { ch: ['„Komm mit uns nach Hause, Ivo.“', '„Er belügt dich.“', '(Fern machen lassen.)'], key: 'gf3' },
    { if: ['gf3', 0], say: 'g_ivo', t: 'Nach Hause? Wohin denn? Das Dorf ist leer. Hier sind alle. Hier ist zu Hause.' },
    { if: ['gf3', 1], say: 'g_ivo', t: 'Das sagen die, die neidisch sind. Herr Cydan hat gesagt, dass ihr das sagt. Er wusste es vorher. Er weiß immer alles vorher.' },
    { if: ['gf3', 2], say: 'fern', t: 'Ivo. Bitte.' },
    { if: ['gf3', 2], say: 'g_ivo', t: 'Du hast noch nie „bitte“ gesagt. Nicht ein Mal. Siehst du? Es ist alles anders geworden. Besser.' },
    { say: 'fern', t: 'Wo ist Rena? Meine Tante. Sie ist nicht hier.' },
    { say: 'g_ivo', t: 'Rena hat sich gewehrt. Mit der Schleuder, stell dir vor. Die haben sie woanders hingebracht. In die Festung. Für die Schwierigen.' },
    { say: 'fern', t: 'Gut.| Gut, dass sie sich gewehrt hat.' },
    { say: 'brix', t: '(Fern hebt die Schleuder. Sie zielt auf Ivo. Ihre Hand zittert. Fern trifft alles. Aber nur, wenn die Hand stillhält.)' },
    { say: 'fern', t: 'Ich könnte dich zwingen.' },
    { say: 'g_ivo', t: 'Ja. Könntest du. Du warst immer stärker.| Und dann? Dann bin ich wieder der Dumme. Nur woanders.' },
    { emote: 'fern', e: '…' },
    { say: 'brix', t: '(Fern lässt die Schleuder sinken.)' },
    { say: 'fern', t: 'Dann bleib. Aber pass auf sie auf. Auf Jaro. Auf alle. Wenn einer stirbt, Ivo, wenn auch nur einer …' },
    { say: 'g_ivo', t: 'Keiner stirbt. Herr Cydan hat es versprochen.' },
    { say: 'fern', t: 'Das hat er uns auch.' },
    { fade: 1 }, { fade: 0 },
    { say: 'brix', t: '(Ivo winkt euch nach. Er winkt noch, als ihr schon lange zwischen den Bäumen seid. Fern dreht sich nicht um.)' },
    { say: 'fern', t: 'Sagt nichts. Ich weiß, was ihr sagen wollt. Dass es nicht meine Schuld ist. Ich weiß das.| Es hilft nur nicht.' },
    { say: 'brix', t: '(Mira sagt nichts. Sie geht nur so nah neben Fern, dass ihre Schultern sich berühren. Fern lässt sie.)' },
  ], castOf('g_ivo', 'g_jaro'), () => { F().gfF3 = 1; done('gf3')(); });
}
function kerbe(t) {
  run('f', [
    { fade: 1 }, { do: () => setHour(18) }, { fade: 0 },
    ...mates(...ALL),
    { say: 'brix', t: '(' + vName() + '. Abendlicht. Fern geht ohne ein Wort zum Kerbenbaum und zieht ihr Messer.)' },
    { walk: 'fern', to: t, near: 1.4 },
    { say: 'fern', t: 'Dieses Jahr hat keiner geschnitzt. Dann schnitz ich.' },
    { say: 'brix', t: '(Sie schnitzt eine Kerbe für sich. Dann dreht sie sich um.)' },
    { say: 'fern', t: 'Mira. Stell dich hin. Gerade. Nicht auf die Zehen.' },
    { say: 'mira', t: 'Ich steh nicht auf den …| Na gut. Ein bisschen.' },
    { say: 'brix', t: '(Eine Kerbe, daneben ein M. Dann Volt, der sich größer macht, als er ist, bis Fern ihm auf den Kopf drückt. Eine Kerbe, ein V.)' },
    { say: 'volt', t: 'Wenn ihr nächstes Jahr hier seid und die Kerbe ist höher, sagt allen, ich bin gewachsen. Nicht, dass Fern schief geschnitzt hat.' },
    { say: 'fern', t: 'Brix.' },
    { say: 'brix', t: '(Brix stellt sich an den Baum. Die Rinde ist warm vom Tag. Fern schnitzt, ganz langsam.)' },
    { do: () => sfx('hit') },
    { say: 'fern', t: 'B. Für Brix. Jedes Kind kriegt eine Kerbe. Jedes Jahr. Das heißt: Ihr kommt wieder. Jedes Jahr. Das ist keine Frage.' },
    { ch: ['Jedes Jahr.', 'Und wenn ich gar kein Kind bin?'], key: 'gf4' },
    { if: ['gf4', 0], say: 'fern', t: 'Gut. Ich schreib’s mir auf. Volt sagt, das macht man so.' },
    { if: ['gf4', 1], say: 'fern', t: 'Du bist das größte Kind, das ich kenne. Du guckst jeden Baum an, als hättest du ihn selbst gemacht.' },
    { if: ['gf4', 1], say: 'brix', t: '(Brix sagt dazu nichts. Er sieht den Baum an. Er sieht ihn genau so an.)' },
    { say: 'fern', t: 'Die anderen kommen auch wieder. Jaro. Pia. Rena. Sogar Ivo. Dann schnitz ich so viele Kerben, dass der Baum aussieht wie ein Igel.' },
    { say: 'fern', t: 'Hier. Hab ich unterwegs geschnitzt. Ist nicht gut. Soll Pips sein.' },
    { say: 'brix', t: '(Ein kleiner Holzvogel. Der Schnabel ist zu lang, und ein Flügel ist kürzer. Es ist eindeutig Pips.)' },
  ], {}, () => { give('gef_bird', 1); done('gf4')(); });
}

// ------------------------------------------------------------------ Questtexte
function qtext(q) {
  const f = F(), id = q.id;
  if (id === 'gv1') { const T = f.gfV0 && vTown(); q.d = T ? 'Zur Apotheke in ' + T.name + ' (' + where(T.c) + '). Dort hat Volts Vater seine Tropfen geholt.' : 'Volt ist heute so still. Rastet kurz.'; }
  if (id === 'gv2') { const L = vPlaces(); if (L) { q.t = 'Fünf Pfeifen (' + vDone() + '/5)'; q.d = 'Bertolts Zettel nennt fünf Käufer. Findet die Pfeifen.\n' + PIPES.map((P, i) => ((f.gfVd || {})[i] ? '✔ ' : '· ') + P.note + ' · ' + P.who + ' in ' + L[i].name + ((f.gfVd || {})[i] ? ((f.gfVt || {})[i] ? ' (mitgenommen)' : ' (geblieben)') : ' (' + where(L[i].at) + ')')).join('\n'); } }
  if (id === 'gm1') { const at = see(); q.d = f.gfM0 && at ? 'Mira will nach Hause, an den Uferweiler (' + where(at) + '). Jost stand in der Sturmnacht am Steg.' : 'Mira geht schneller als sonst.'; }
  if (id === 'gm2' || id === 'gm4') { const H = orphan(); if (H) q.d = (id === 'gm2' ? 'Ein Waisenhaus in ' : 'Zurück zum Haus Sonnenschein in ') + H.name + ' (' + where(H.p) + ').' + (id === 'gm2' ? ' Dorthin fuhr der Wagen.' : ' Berta sucht, was von den Akten übrig ist.'); }
  if (id === 'gf1') { const v = village(); q.d = f.gfF0 && v ? 'Zu ' + vName() + ' (' + where(v) + '). Fern war seit Wochen nicht mehr dort.' : 'Fern geht heute hinten.'; }
  if (id === 'gf2') { const c = campAt(); if (c) q.d = 'Jaros Brief: ein Lager, ' + where(c) + '. Vertreibt die Wachen (3).'; }
  if (id === 'gf4') { const v = village(); if (v) q.d = 'Zurück zum Kerbenbaum in ' + vName() + ' (' + where(v) + ').'; }
}

// ------------------------------------------------------------------ Takt
let tickT = 0, waitT = 3;
const MINE = /^g[vmf]\d$/;
export function gefTick(dt) {
  keepsakes();
  if (sceneOn() || G.dlg || G.panel) return;
  if ((tickT -= dt) > 0) return; tickT = 0.25;
  const q = QUESTS[G.qi]; if (!q || !MINE.test(q.id)) return; qtext(q);
  if (G.L !== 0) return;
  const wait = () => (waitT -= 0.25) > 0 ? true : (waitT = 3, false);
  STEP[q.id]?.(wait, F());
}
const STEP = {
  gv1: (w, f) => {
    if (!f.gfV0) return w() || voltIntro();
    const T = vTown(); if (!T) return questEvent('scene', 'gv1');
    const h = stand('hedda', NPCLOOK.alchemist, [T.c[0] + 1, T.c[1] + 1]);
    if (near(T.c, 8) || (h && near([h.x, h.y], 4))) hedda(T);
  },
  gv2: (w, f) => {
    const L = vPlaces(); if (!L) return questEvent('scene', 'gv2');
    for (let i = 0; i < 5; i++) {
      if ((f.gfVd || {})[i]) continue; vBuild(i); const s = vSpot(i); if (!s) continue;
      stand(PIPES[i].sid, PIPES[i].look, [s[0] + 1.5, s[1] + 0.5]);
      if (PIPES[i].fight && f.gfVfight === 1) { if (!alive('gv') && near(s, 30)) { f.gfVfight = 2; return pipeScene(i, 2); } if (!alive('gv') && !near(s, 30)) f.gfVfight = 0; continue; }
      if (PIPES[i].fight && f.gfVfight === 2) { if (near(s, 5)) return pipeScene(i, 2); continue; }
      if (near(s, 4.5)) return pipeScene(i, 1);
    }
  },
  gv3: w => w() || einTon(),
  gm1: (w, f) => {
    if (!f.gfM0) return w() || miraIntro();
    const at = see(); if (!at) return questEvent('scene', 'gm1');
    if (near(at, 45)) { shoreBuild(at); stand('g_jost', NPCLOOK.fisher, [at[0] - 2, at[1] + 2]); }
    if (near(at, 7)) sturm(at);
  },
  gm2: () => { const H = orphan(); if (!H) return questEvent('scene', 'gm2'); if (near(H.p, 45)) { orphanBuild(H); orphanCast(H); } if (near(H.p, 9)) sonnenschein(H); },
  gm3: () => { const H = orphan(); if (!H) return; if (near(H.p, 45)) orphanCast(H); if (!alive('gm') && near(H.p, 30)) wave('gm', Math.max(1, 4 - G.qp), H.p, 2); },
  gm4: w => { const H = orphan(); if (!H) return questEvent('scene', 'gm4'); if (near(H.p, 45)) orphanCast(H); if (near(H.p, 14)) w() || andererName(H); },
  gf1: (w, f) => {
    if (!f.gfF0) return w() || fernIntro();
    const v = village(); if (!v) return questEvent('scene', 'gf1');
    if (near(v, 45)) villageBuild(v); if (near(v, 8)) leeresDorf(v);
  },
  gf2: (w, f) => {
    const c = campAt(); if (!c) return; if (f.gfFC && near(c, 45)) { campBuild(c); campCast(c); }
    if (!f.gfF2a && f.gfFC && near(c, 13)) return lager(c);
    if (f.gfF2a && !alive('gf') && near(c, 30)) wave('gf', Math.max(1, 3 - G.qp), c, 3);
  },
  gf3: w => { const c = campAt(); if (!c) return questEvent('scene', 'gf3'); if (near(c, 45)) { campCast(c); stand('g_ivo', ['sp_fig', 10, 11], [c[0] - 1, c[1] - 1]); } if (near(c, 22) && npc('g_ivo')) w() || ivo(c); },
  gf4: () => { const v = village(); if (!v) return questEvent('scene', 'gf4'); if (near(v, 45)) villageBuild(v); const t = F().gfFT ? half(F().gfFT) : v; if (near(t, 7)) kerbe(t); },
};

// ------------------------------------------------------------------ Questpfeil, Gespräche
export function gefTarget(q) {
  if (G.L !== 0 || !MINE.test(q.id)) return null; const f = F(), id = q.id;
  if (id === 'gv1') { const T = f.gfV0 && vTown(); return T ? { x: T.c[0], y: T.c[1], label: T.name } : null; }
  if (id === 'gv2') { const L = vPlaces(); if (!L) return null; let best = null, bd = 1e9; L.forEach((P, i) => { if ((f.gfVd || {})[i]) return; const at = vSpot(i) || P.at, d = dist(at[0], at[1], G.player.x, G.player.y); if (d < bd) { bd = d; best = { x: at[0], y: at[1], label: PIPES[i].note + '-Pfeife · ' + P.name }; } }); return best; }
  if (id === 'gm1') { const at = f.gfM0 && see(); return at ? { x: at[0], y: at[1], label: 'Uferweiler' } : null; }
  if (id === 'gm2' || id === 'gm4') { const H = orphan(); return H && { x: H.p[0], y: H.p[1], label: 'Haus Sonnenschein' }; }
  if (id === 'gm3') { const m = G.mobs.find(o => o.gf === 'gm' && !o.dead); if (m) return { x: m.x, y: m.y, label: 'Graue Kutte' }; const H = orphan(); return H && { x: H.p[0], y: H.p[1], label: 'Haus Sonnenschein' }; }
  if (id === 'gf1' || id === 'gf4') { const v = (id === 'gf1' ? f.gfF0 : 1) && village(); if (!v) return null; const t = id === 'gf4' && f.gfFT ? half(f.gfFT) : v; return { x: t[0], y: t[1], label: id === 'gf4' ? 'Kerbenbaum' : vName() }; }
  if (id === 'gf2' || id === 'gf3') { const m = id === 'gf2' && G.mobs.find(o => o.gf === 'gf' && !o.dead); if (m) return { x: m.x, y: m.y, label: 'Graue Kutte' }; const c = campAt(); return c && { x: c[0], y: c[1], label: 'Arbeitslager' }; }
  return null;
}
const IDLE = {
  hedda: ['Die Katze heißt Pille. Sie macht die Preise. Ich nur die Tropfen.', 'Bertolt hat beim Warten immer auf dem Ladentisch getrommelt. Ich hab’s gehasst. Jetzt fehlt es mir.'],
  korbin: ['Hörst du? Er brummt. Heute zieht er gut.', 'Zwei Brötchen, eine Münze. Für Bertolts Jungen eine halbe.'],
  wido: ['Mittags Glocken, bei Regen der Turm. Dazwischen ich. Ich bin das Langweiligste hier.', 'Ein E ist ein freundlicher Ton. Ein E tut keinem weh.'],
  mathilde: ['Montags frische Blumen. Heute ist nicht Montag. Geh weiter.', 'Er hat beim Tanzen immer gezählt. Laut. Eins, zwei, drei. Der alte Esel.'],
  grete: ['A. Immer A. Wenn du ein Hufeisen in C willst, geh woandershin.', 'Wenn die Kutten wiederkommen, sag ich ihnen, die Pfeife ist im Feuer. Das ist nicht mal gelogen.'],
  tilda: ['Lippen locker, Luft langsam. Ich übe jeden Tag. Die Krähen hassen mich.', 'Wenn der Mann mit den Ohren wiederkommt, kann ich es besser als er.'],
  g_jost: ['Ich halt das Boot bereit. Man weiß nie.', 'Deine Mutter hat immer gesagt: Morgen vielleicht. Sie hat es nie so gemeint.'],
  berta: ['Die Betten lüften wir jeden Tag. Damit sie nicht nach Warten riechen.', 'Ich hab alles aufgeschrieben. Alles. Weil ich dachte, irgendwann fragt einer.'],
  pim: ['…', 'Ich hab einen Namen. Glaub ich. Den hat mir einer gegeben, der komisch guckt.'],
  g_jaro: ['Da wird gegraben.', 'Ich hab mal was geschrieben. Glaub ich. An wen …'],
  g_grau1: ['…', 'Brot? Ich weiß nicht mehr, wie Brot geht.'], g_grau2: ['…', 'Die Farbe in der Erde ist schön. Ich weiß nicht, warum sie in den Sack muss.'],
  g_ivo: ['Fern war da! Fern war da! Sagt ihr, ich hab mich gefreut.', 'Ich bin Vorarbeiter. Ich sag den anderen, wann sie aufhören dürfen. Sie hören nie auf.'],
};
export function gefTalk(n) {
  const L = IDLE[n.sid]; if (!L) return false; n.ik = ((n.ik ?? -1) + 1) % L.length;
  runScene([{ face: n.sid, to: 'brix' }, { say: n.sid, t: L[n.ik] }], { [n.sid]: n }); return true;
}
// Für Tests in der Konsole: GF.go('gv2') setzt auf die Quest, GF.places() zeigt die Orte
export const GF = { PIPES, vTown, vPlaces, orphan, village, campAt, voltFest, pipeScene, go: id => { const i = QUESTS.findIndex(q => q.id === id); if (i >= 0) { G.qi = i; G.qp = 0; } return i; } };
