// Wesen: Helden (Gruppe), Tiere, Monster, Bosse, NPCs, Drops, Geschosse, Effekte; Element-Reaktionen
import { TS, drawCell, flashCell, sheetCell, iconImg, mk, footOf } from './art.js';
import { DB, K, name } from './data.js';
import { hash, clamp, dist } from './util.js';

export const EL = [
  { k: 'fire', n: 'Glut', col: '#ff8a3a', fx: ['fx1', 4] }, { k: 'water', n: 'Flut', col: '#4cb8ff', fx: ['fx1', 8] },
  { k: 'bolt', n: 'Blitz', col: '#c07cff', fx: ['fx1', 12] }, { k: 'nature', n: 'Moos', col: '#6cd66a', fx: ['fx2', 0] },
];
// style = fester Kampfstil des Helden (Grundangriff), unabhängig vom Gegenstand in der Hand:
// melee = Hieb mit der Waffenform (Brix), shot = Geschoss (shot: Art), blades = schnelle Blitzklingen mit Kettenblitz (Volt)
export const HEROES = [
  { id: 'brix', n: 'Brix', el: 0, sheet: 'hero_brix', role: 'Bergmann · Glut', hp: 120, atk: 9, def: 6, lamp: 1, style: 'melee', skill: { n: 'Glutschlag', cd: 6, d: 'Feuerstoß vor dir, sprengt nahe Blöcke los.' }, ult: { n: 'Vulkanherz', cost: 60, d: 'Feuerring und brennender Boden.' } },
  { id: 'mira', n: 'Mira', el: 1, sheet: 'hero_mira', role: 'Quellhüterin · Flut', hp: 100, atk: 7, def: 5, style: 'shot', shot: 'water', skill: { n: 'Flutwirbel', cd: 8, d: 'Wasserring zieht Gegner an und heilt die Gruppe.' }, ult: { n: 'Gezeitenwelle', cost: 60, d: 'Riesige Welle in Blickrichtung.' } },
  { id: 'volt', n: 'Volt', el: 2, sheet: 'hero_volt', role: 'Sturmläufer · Blitz', hp: 95, atk: 10, def: 4, style: 'blades', skill: { n: 'Blitzschritt', cd: 5, d: 'Blitzschneller Sprung durch Gegner.' }, ult: { n: 'Sturmkrone', cost: 70, d: 'Acht Blitze auf Gegner ringsum.' } },
  { id: 'fern', n: 'Fern', el: 3, sheet: 'hero_fern', role: 'Waldläuferin · Moos', hp: 105, atk: 8, def: 5, ranged: 1, style: 'shot', shot: 'leaf', skill: { n: 'Rankenfeld', cd: 9, d: 'Ranken halten Gegner fest, Gruppe heilt.' }, ult: { n: 'Waldseele', cost: 60, d: 'Blättersturm und Heilhain.' } },
];
export const REACT = { '0+1': ['Dampf', 2.0], '0+2': ['Überladen', 1.6], '0+3': ['Brand', 1.3], '1+2': ['Elektrisiert', 1.4], '1+3': ['Blüte', 1.5], '2+3': ['Aufladung', 1.5] };

// ---------------------------------------------------------------- Wesen-Katalog (Bogen, Zelle, Werte, Verhalten)
// beh: passive | neutral | melee | ranged | fly | charge | caster ; drops: [[k, min, max, p]]
const A = (sheet, r, side) => ({ sheet, idle: r * 4 + (side ? 2 : 0), walk: r * 4 + (side ? 3 : 1) });
export const MOBS = {
  sheep: { n: 'Wollschaf', ...A('animals', 0, 0), beh: 'passive', hp: 16, sc: 0.62, drops: [[104, 1, 2], ['mutton', 1, 2]], snd: 'baa' },
  pig: { n: 'Würfelschwein', ...A('animals', 0, 1), beh: 'passive', hp: 16, sc: 0.62, drops: [['pig', 1, 3]], snd: 'oink' },
  cow: { n: 'Fleckenkuh', ...A('animals', 1, 0), beh: 'passive', hp: 20, sc: 0.66, drops: [['cow', 1, 3]], snd: 'moo' },
  chicken: { n: 'Kastenhuhn', ...A('animals', 1, 1), beh: 'passive', hp: 8, sc: 0.5, drops: [['wheat', 1, 2]], snd: 'cluck' },
  fox: { n: 'Glutfuchs', ...A('animals', 2, 0), beh: 'passive', hp: 14, sc: 0.56, drops: [['berries', 1, 3]], snd: 'yip', fast: 1 },
  bunny: { n: 'Hoppel', ...A('animals', 2, 1), beh: 'passive', hp: 8, sc: 0.5, drops: [['carrot', 1, 2]], snd: 'squeak', fast: 1 },
  deer: { n: 'Lichthirsch', ...A('animals', 3, 0), beh: 'passive', hp: 22, sc: 0.68, drops: [['cow', 1, 2]], snd: 'bleat', fast: 1 },
  turtle: { n: 'Würfelkröte', ...A('animals', 3, 1), beh: 'passive', hp: 24, sc: 0.56, drops: [[666, 1, 2]], snd: 'chirp' },
  wolf: { n: 'Graufell', ...A('animals2', 0, 0), beh: 'neutral', hp: 30, atk: 6, sc: 0.62, drops: [['mutton', 1, 1]], snd: 'growl' },
  bear: { n: 'Blockbär', ...A('animals2', 0, 1), beh: 'neutral', hp: 60, atk: 11, sc: 0.74, drops: [['cow', 2, 3]], snd: 'roar' },
  owl: { n: 'Schneeeule', ...A('animals2', 1, 0), beh: 'passive', hp: 10, sc: 0.5, drops: [], snd: 'hoot', fly: 1 },
  penguin: { n: 'Frackwatschel', ...A('animals2', 1, 1), beh: 'passive', hp: 12, sc: 0.52, drops: [], snd: 'squawk' },
  camel: { n: 'Dünenkamel', ...A('animals2', 2, 0), beh: 'passive', hp: 30, sc: 0.72, drops: [], snd: 'grunt' },
  parrot: { n: 'Farbschnabel', ...A('animals2', 2, 1), beh: 'passive', hp: 8, sc: 0.5, drops: [], snd: 'squawk', fly: 1 },
  hedgehog: { n: 'Stachelkugel', ...A('animals2', 3, 0), beh: 'passive', hp: 10, sc: 0.46, drops: [['berries', 1, 2]], snd: 'squeak' },
  raccoon: { n: 'Ringelschweif', ...A('animals2', 3, 1), beh: 'passive', hp: 12, sc: 0.52, drops: [['apple', 0, 1]], snd: 'chitter' },
  // Kleintiere (biomtypisch)
  butterfly: { n: 'Glutfalter', ...A('animals3', 0, 0), beh: 'passive', fly: 1, hp: 4, sc: 0.36, drops: [], snd: 'chirp', fast: 1 },
  bee: { n: 'Pollensummer', ...A('animals3', 0, 1), beh: 'neutral', fly: 1, hp: 6, atk: 2, sc: 0.36, drops: [], snd: 'chirp' },
  duck: { n: 'Teichente', ...A('animals3', 1, 0), beh: 'passive', hp: 10, sc: 0.46, drops: [], snd: 'squawk' },
  squirrel: { n: 'Nussflitzer', ...A('animals3', 1, 1), beh: 'passive', hp: 6, sc: 0.4, drops: [['berries', 0, 1]], snd: 'chitter', fast: 1 },
  goat: { n: 'Felsziege', ...A('animals3', 2, 0), beh: 'neutral', hp: 22, atk: 5, sc: 0.56, drops: [['mutton', 1, 2]], snd: 'bleat' },
  horse: { n: 'Wiesenross', ...A('animals3', 2, 1), beh: 'passive', hp: 30, sc: 0.7, drops: [], snd: 'grunt', fast: 1 },
  snail: { n: 'Moosschnecke', ...A('animals3', 3, 0), beh: 'passive', hp: 8, sc: 0.4, drops: [], snd: 'squeak' },
  crow: { n: 'Rabenkrähe', ...A('animals3', 3, 1), beh: 'passive', hp: 6, sc: 0.42, drops: [['stick', 0, 1]], snd: 'squawk', fly: 1 },
  // Geister (Nacht, mystische Orte)
  lanternghost: { n: 'Laternengeist', ...A('monsters6', 0, 1), beh: 'caster', fly: 1, ghost: 1, hp: 30, atk: 8, sc: 0.56, xp: 12, drops: [['starshard', 0, 1, 0.3]], shot: 'lantern', light: '#ffc86a', atkA: ['atk_geister', 0] },
  banshee: { n: 'Klagefrau', ...A('monsters6', 1, 0), beh: 'caster', fly: 1, ghost: 1, hp: 44, atk: 10, sc: 0.6, xp: 16, drops: [['starshard', 0, 1, 0.4]], shot: 'void', light: '#9ef', atkA: ['atk_geister', 1] },
  poltergeist: { n: 'Poltergeist', ...A('monsters6', 1, 1), beh: 'caster', fly: 1, ghost: 1, hp: 38, atk: 9, sc: 0.58, xp: 14, drops: [['coal', 1, 2]], shot: 'void', light: '#b6f', atkA: ['atk_geister', 2] },
  candleghost: { n: 'Kerzenwicht', ...A('monsters6', 2, 0), beh: 'melee', fly: 1, ghost: 1, hp: 26, atk: 7, sc: 0.52, xp: 9, drops: [[171, 1, 2]], light: '#ffb84a', atkA: ['atk_feuer', 2] },
  ghostknight: { n: 'Geisterritter', ...A('monsters6', 2, 1), beh: 'melee', ghost: 1, hp: 80, atk: 13, def: 8, sc: 0.64, xp: 22, drops: [['copper_ingot', 0, 2, 0.5]], light: '#7ff', atkA: ['atk_feuer', 3] },
  scarecrowm: { n: 'Vogelscheuchling', ...A('monsters6', 3, 0), beh: 'melee', hp: 40, atk: 8, sc: 0.62, xp: 10, drops: [['wheat', 1, 3], ['stick', 1, 2]] },
  ghostcat: { n: 'Schemenkatze', ...A('monsters6', 3, 1), beh: 'passive', ghost: 1, hp: 14, sc: 0.46, xp: 3, drops: [['starshard', 0, 1, 0.2]], light: '#c9f', fast: 1 },
  slime: { n: 'Moosschleim', ...A('monsters1', 0, 0), beh: 'melee', hop: 1, hp: 22, atk: 5, sc: 0.56, xp: 6, drops: [[155, 0, 1, 0.5]], el: 3 },
  zombie: { n: 'Moderling', ...A('monsters1', 0, 1), beh: 'melee', hp: 34, atk: 7, sc: 0.62, xp: 8, drops: [['bread', 0, 1, 0.3], [6, 1, 2]] },
  skeleton: { n: 'Knochenschütze', ...A('monsters1', 1, 0), beh: 'ranged', hp: 26, atk: 6, sc: 0.62, xp: 9, drops: [[436, 1, 2], ['stick', 1, 2]], shot: 'arrow', atkA: ['atk_schuetzen', 0] },
  beetle: { n: 'Felskrabbler', ...A('monsters1', 1, 1), beh: 'charge', hp: 40, atk: 8, def: 4, sc: 0.6, xp: 10, drops: [['coal', 1, 2], [3, 1, 2]] },
  bat: { n: 'Höhlenflatterer', ...A('monsters1', 2, 0), beh: 'melee', fly: 1, hp: 14, atk: 4, sc: 0.52, xp: 5, drops: [] },
  spider: { n: 'Kastenspinne', ...A('monsters1', 2, 1), beh: 'melee', fast: 1, hp: 26, atk: 6, sc: 0.6, xp: 8, drops: [[104, 0, 1, 0.4]] },
  wisp: { n: 'Irrlicht', ...A('monsters1', 3, 0), beh: 'caster', fly: 1, hp: 22, atk: 7, sc: 0.52, xp: 9, drops: [['starshard', 0, 1, 0.3]], el: 1, shot: 'spirit', light: '#6ff', atkA: ['atk_zauber', 3] },
  bramble: { n: 'Dornenwicht', ...A('monsters1', 3, 1), beh: 'melee', hp: 36, atk: 7, sc: 0.6, xp: 9, drops: [['stick', 1, 3], [111, 0, 1, 0.5]], el: 3 },
  magma: { n: 'Magmagolem', ...A('monsters2', 0, 0), beh: 'charge', hp: 90, atk: 14, def: 8, sc: 0.72, xp: 24, drops: [[17, 1, 2], ['coal', 1, 3]], el: 0, light: '#f84' },
  icesent: { n: 'Eiswächter', ...A('monsters2', 0, 1), beh: 'melee', hp: 70, atk: 11, def: 6, sc: 0.68, xp: 18, drops: [[254, 1, 2]], el: 1 },
  knight: { n: 'Kerkerritter', ...A('monsters2', 1, 0), beh: 'melee', hp: 80, atk: 12, def: 8, sc: 0.66, xp: 20, drops: [['copper_ingot', 0, 2, 0.6]] },
  cultist: { n: 'Leerenkultist', ...A('monsters2', 1, 1), beh: 'caster', hp: 50, atk: 11, sc: 0.64, xp: 18, drops: [['starshard', 0, 1, 0.4]], el: 2, shot: 'void', light: '#b6f', atkA: ['atk_zauber', 0] },
  mimic: { n: 'Truhenschnapper', ...A('monsters2', 2, 0), beh: 'charge', hp: 70, atk: 13, sc: 0.62, xp: 26, drops: [['copper_ingot', 1, 3], ['ruby', 0, 1, 0.5]] },
  cscorp: { n: 'Kristallskorpion', ...A('monsters2', 2, 1), beh: 'melee', fast: 1, hp: 55, atk: 11, def: 5, sc: 0.64, xp: 16, drops: [['azurite', 0, 2, 0.6]] },
  phantom: { n: 'Würfelgespenst', ...A('monsters2', 3, 0), beh: 'caster', fly: 1, ghost: 1, hp: 40, atk: 9, sc: 0.62, xp: 14, drops: [['starshard', 0, 1, 0.3]], shot: 'spirit', light: '#9ef', atkA: ['atk_geister', 3] },
  shroom: { n: 'Kappling', ...A('monsters2', 3, 1), beh: 'melee', hp: 32, atk: 6, sc: 0.56, xp: 8, drops: [[135, 1, 2]], el: 3 },
  sandgolem: { n: 'Sandkoloss', ...A('monsters3', 0, 0), beh: 'charge', hp: 70, atk: 11, def: 5, sc: 0.7, xp: 16, drops: [[400, 2, 4], ['cactus_fruit', 0, 1, 0.5]] },
  sunlizard: { n: 'Sonnenechse', ...A('monsters3', 0, 1), beh: 'melee', fast: 1, hp: 34, atk: 8, sc: 0.6, xp: 10, drops: [['cow', 0, 1, 0.5]], el: 0 },
  yeti: { n: 'Frostzottel', ...A('monsters3', 1, 0), beh: 'melee', hp: 80, atk: 12, sc: 0.72, xp: 18, drops: [[104, 1, 2], [159, 1, 3]], el: 1 },
  frostwolf: { n: 'Eiswolf', ...A('monsters3', 1, 1), beh: 'melee', fast: 1, hp: 40, atk: 9, sc: 0.62, xp: 12, drops: [['mutton', 1, 2]], el: 1 },
  panther: { n: 'Rankenpanther', ...A('monsters3', 2, 0), beh: 'charge', fast: 1, hp: 50, atk: 11, sc: 0.64, xp: 14, drops: [['jg_banana', 0, 2, 0.5]], el: 3 },
  frog: { n: 'Giftquaker', ...A('monsters3', 2, 1), beh: 'ranged', hop: 1, hp: 24, atk: 7, sc: 0.52, xp: 9, drops: [[133, 0, 1, 0.4]], shot: 'poison', el: 3, atkA: ['atk_schuetzen', 1] },
  bog: { n: 'Moorschlurf', ...A('monsters3', 3, 0), beh: 'melee', hp: 60, atk: 10, sc: 0.68, xp: 14, drops: [[518, 1, 3]], el: 1 },
  firefly: { n: 'Laternenkäfer', ...A('monsters3', 3, 1), beh: 'passive', fly: 1, hp: 10, sc: 0.5, xp: 2, drops: [[155, 0, 1, 0.5]], light: '#ff8' },
  voidwraith: { n: 'Leerenschemen', ...A('monsters4', 0, 0), beh: 'caster', fly: 1, ghost: 1, hp: 70, atk: 14, sc: 0.66, xp: 26, drops: [['nebulit', 0, 1, 0.3]], el: 2, shot: 'void', light: '#b6f', atkA: ['atk_zauber', 2] },
  starsprite: { n: 'Sternenfunke', ...A('monsters4', 0, 1), beh: 'caster', fly: 1, hp: 30, atk: 9, sc: 0.52, xp: 12, drops: [['starshard', 1, 2]], el: 2, shot: 'star', light: '#ffd', atkA: ['atk_schuetzen', 3] },
  lavahound: { n: 'Glutrüde', ...A('monsters4', 1, 0), beh: 'charge', fast: 1, hp: 60, atk: 13, sc: 0.64, xp: 18, drops: [[17, 0, 1, 0.6]], el: 0, light: '#f84' },
  imp: { n: 'Funkenwicht', ...A('monsters4', 1, 1), beh: 'caster', fly: 1, hp: 34, atk: 10, sc: 0.52, xp: 12, drops: [['coal', 1, 2]], el: 0, shot: 'fire', light: '#fa4', atkA: ['atk_feuer', 0] },
  cturtle: { n: 'Drusenschildkröte', ...A('monsters4', 2, 0), beh: 'melee', hp: 90, atk: 10, def: 12, sc: 0.62, xp: 20, drops: [['ruby', 0, 1, 0.5], [18, 0, 1, 0.5]] },
  mirror: { n: 'Spiegelritter', ...A('monsters4', 2, 1), beh: 'melee', hp: 110, atk: 15, def: 10, sc: 0.66, xp: 30, drops: [['sonnit_ingot', 0, 1, 0.3]] },
  clockbug: { n: 'Uhrwerkkäfer', ...A('monsters4', 3, 0), beh: 'charge', hp: 50, atk: 10, def: 6, sc: 0.58, xp: 14, drops: [['copper_ingot', 0, 2]] },
  shadowcat: { n: 'Schattenkatze', ...A('monsters4', 3, 1), beh: 'melee', fast: 1, ghost: 1, hp: 44, atk: 11, sc: 0.56, xp: 14, drops: [['starshard', 0, 1, 0.3]] },
  crab: { n: 'Seepockenkrabbe', ...A('monsters5', 0, 0), beh: 'melee', hp: 30, atk: 7, def: 4, sc: 0.56, xp: 8, drops: [[666, 0, 2]] },
  jelly: { n: 'Gallertglocke', ...A('monsters5', 0, 1), beh: 'caster', fly: 1, hp: 26, atk: 8, sc: 0.52, xp: 10, drops: [], el: 2, shot: 'spirit', light: '#f9f', atkA: ['atk_feuer', 1] },
  harpy: { n: 'Sturmharpyie', ...A('monsters5', 1, 0), beh: 'ranged', fly: 1, hp: 44, atk: 10, sc: 0.62, xp: 14, drops: [], el: 2, shot: 'feather', atkA: ['atk_schuetzen', 2] },
  ram: { n: 'Donnerwidder', ...A('monsters5', 1, 1), beh: 'charge', hp: 60, atk: 12, sc: 0.66, xp: 14, drops: [[104, 1, 3]], el: 2 },
  necro: { n: 'Knochenbeschwörer', ...A('monsters5', 2, 0), beh: 'caster', hp: 70, atk: 12, sc: 0.64, xp: 24, drops: [[436, 1, 3], ['starshard', 0, 1, 0.5]], shot: 'void', summon: 'skeleton', atkA: ['atk_zauber', 1] },
  brute: { n: 'Steinbrecher', ...A('monsters5', 2, 1), beh: 'melee', hp: 120, atk: 16, def: 6, sc: 0.72, xp: 28, drops: [['copper_ingot', 1, 2]] },
  runegolem: { n: 'Runenwächter', ...A('monsters5', 3, 0), beh: 'charge', hp: 160, atk: 16, def: 12, sc: 0.72, xp: 40, drops: [['azurite', 1, 3], ['moosit_ingot', 0, 1, 0.5]], light: '#6cf' },
  ratking: { n: 'Rattenkönig', ...A('monsters5', 3, 1), beh: 'melee', fast: 1, hp: 90, atk: 10, sc: 0.62, xp: 22, drops: [['copper_ingot', 1, 3]], summon: 'bat' },
};
export const BOSSES = {
  titan: { n: 'Steintitan', sheet: 'bosses', cell: 0, hp: 900, atk: 22, def: 14, el: 3, sc: 0.62, drops: [['moosit_ingot', 2, 4], ['azurite', 3, 6]], pat: ['slam', 'rocks', 'charge'] },
  wyrm: { n: 'Glutwyrm', sheet: 'bosses', cell: 1, hp: 1400, atk: 28, def: 12, el: 0, sc: 0.66, drops: [['sonnit_ingot', 2, 4], ['ruby', 2, 5]], pat: ['breath', 'fireball', 'charge'] },
  frostqueen: { n: 'Frostkönigin', sheet: 'bosses', cell: 2, anim: 'boss_frost', hp: 1200, atk: 24, def: 10, el: 1, sc: 0.6, drops: [['nebulit', 1, 3], [254, 4, 8]], pat: ['shards', 'nova', 'summon'] },
  voidmouth: { n: 'Der Leerenschlund', sheet: 'bosses', cell: 3, hp: 2600, atk: 34, def: 16, el: 2, sc: 0.62, drops: [['raw_aether', 2, 4], ['nebulit', 2, 4]], pat: ['void', 'pull', 'nova', 'summon'] },
  treant: { n: 'Uralter Hainherr', sheet: 'bosses2', cell: 0, anim: 'boss_treant', hp: 800, atk: 20, def: 10, el: 3, sc: 0.62, drops: [['moosit_ingot', 1, 3], [7, 8, 16]], pat: ['roots', 'slam', 'summon'] },
  pharaoh: { n: 'Sandpharao', sheet: 'bosses2', cell: 1, anim: 'boss_waechter', hp: 1100, atk: 24, def: 10, el: 0, sc: 0.6, drops: [['sonnit_ingot', 1, 3], ['ruby', 1, 3]], pat: ['scarabs', 'nova', 'charge'] },
  roc: { n: 'Sturmroc', sheet: 'bosses2', cell: 2, anim: 'boss_roc', hp: 1000, atk: 24, def: 8, el: 2, sc: 0.6, drops: [['nebulit', 1, 2], ['starshard', 3, 6]], pat: ['feathers', 'bolts', 'charge'] },
  kraken: { n: 'Abgrundkrake', sheet: 'bosses2', cell: 3, anim: 'boss_kraken', hp: 1600, atk: 28, def: 12, el: 1, sc: 0.62, drops: [['aq_sapphire', 1, 3], ['nebulit', 1, 3]], pat: ['ink', 'pull', 'slam'] },
  hydra: { n: 'Kristallhydra', sheet: 'bosses3', cell: 0, anim: 'boss_hydra', hp: 1500, atk: 26, def: 14, el: 2, sc: 0.62, drops: [['starshard', 2, 4], ['ruby', 2, 4]], pat: ['shards', 'breath', 'bolts'] },
  colossus: { n: 'Uhrwerkkoloss', sheet: 'bosses3', cell: 1, hp: 1800, atk: 30, def: 18, el: 0, sc: 0.62, drops: [['copper_ingot', 8, 16], ['sonnit_ingot', 2, 3]], pat: ['slam', 'rocks', 'charge', 'nova'] },
  monarch: { n: 'Schattenmonarch', sheet: 'bosses3', cell: 2, anim: 'boss_monarch', hp: 2400, atk: 34, def: 16, el: 2, sc: 0.62, drops: [['raw_aether', 1, 3], ['nebulit', 2, 4]], pat: ['void', 'charge', 'summon', 'nova'] },
  deity: { n: 'Fragment des Malenden', sheet: 'bosses3', cell: 3, hp: 3600, atk: 38, def: 18, el: 3, sc: 0.62, drops: [['raw_aether', 3, 6]], pat: ['paint', 'nova', 'pull', 'summon', 'bolts'] },
};
// NPC-Bilder: [Bogen, Zelle idle, Zelle reden]
const NP = (sheet, r, side) => [sheet, r * 4 + (side ? 2 : 0), r * 4 + (side ? 3 : 1)];
export const NPCLOOK = {
  elder: NP('npcs1', 0, 0), smith: NP('npcs1', 0, 1), baker: NP('npcs1', 1, 0), trader: NP('npcs1', 1, 1), farmer: NP('npcs1', 2, 0), scholar: NP('npcs1', 2, 1), guard: NP('npcs1', 3, 0), seer: NP('npcs1', 3, 1),
  fisher: NP('npcs2', 0, 0), alchemist: NP('npcs2', 0, 1), foreman: NP('npcs2', 1, 0), kid: NP('npcs2', 1, 1), knight: NP('npcs2', 2, 0), nomad: NP('npcs2', 2, 1), hunter: NP('npcs2', 3, 0), priestess: NP('npcs2', 3, 1),
};
// ---------------------------------------------------------------- Bewohner-Vielfalt (19.12.2026, ChatGPT-Bögen npcs3 … npcs9, je 8 Figuren)
// Früher hatte jede Rolle genau ein Aussehen (alle Bauern gleich). Jetzt: Pool je Rolle, dazu Figuren passend zum Volk;
// innerhalb eines Orts wird der Pool reihum durchlaufen (mit eigenem Startpunkt je Ort), erst danach wiederholt sich jemand.
const NN = (sheet, i) => NP(sheet, (i - 1) >> 1, (i - 1) & 1); // i = Figur 1..8 im Bogen
const P3 = i => NN('npcs3', i), P4 = i => NN('npcs4', i), P5 = i => NN('npcs5', i), P6 = i => NN('npcs6', i), P7 = i => NN('npcs7', i), P8 = i => NN('npcs8', i), P9 = i => NN('npcs9', i);
const L0 = NPCLOOK;
const ROLEPOOL = {
  farmer: [L0.farmer, P3(1), P3(3), P3(4), P3(5), P3(8), P9(7), P9(6), P5(3), P5(7), P3(2)],
  baker: [L0.baker, P4(2), P3(3), P3(6), P5(4), P4(7)],
  trader: [L0.trader, P4(4), P6(1), P6(3), P8(7), P4(6), P9(1)],
  smith: [L0.smith, P5(8), P4(5), P7(8), P6(7), P4(7)],
  guard: [L0.guard, P9(3)],
  kid: [L0.kid, P5(1), P5(2), P5(5), P5(6), P3(7), P6(6), P7(4), P8(6)],
  elder: [L0.elder, P3(2), P4(8), P7(5), P6(4), P5(4), P3(6)],
  scholar: [L0.scholar, P4(8), P9(1), P9(4), P4(3)],
  seer: [L0.seer, P9(2), P8(4), P7(5), P9(4)],
  alchemist: [L0.alchemist, P9(5), P8(4)],
  fisher: [L0.fisher, P8(1), P8(2), P8(3), P8(5), P8(8), P7(2), P3(7)],
  hunter: [L0.hunter, P7(1), P7(6), P7(7), P9(3)],
  nomad: [L0.nomad, P6(1), P6(2), P6(3), P6(4), P6(5), P6(6), P6(7), P6(8)],
  foreman: [L0.foreman, P4(5), P8(7)],
  knight: [L0.knight], priestess: [L0.priestess, P9(2)],
  villager: [P3(1), P3(2), P3(3), P3(4), P3(5), P3(6), P3(7), P3(8), P4(1), P4(2), P4(3), P4(6), P4(7), P5(1), P5(2), P5(3), P5(4), P5(7), P9(6), P9(7), P9(8), L0.farmer, L0.baker, L0.kid],
};
// Figuren, die zum Volk gehören, kommen dazu (gleiche Rolle bleibt erkennbar: der Schmied trägt eine Schürze, der Fischer eine Angel …)
const CIVPOOL = {
  nomads: { farmer: [P6(2), P6(5), P6(8)], kid: [P6(6)], elder: [P6(4)], trader: [P6(1), P6(3)], smith: [P6(7)], villager: [P6(1), P6(2), P6(3), P6(5), P6(8)] },
  frost: { farmer: [P7(7), P7(6)], kid: [P7(4)], elder: [P7(5)], fisher: [P7(2)], smith: [P7(8)], hunter: [P7(1), P7(3)], villager: [P7(1), P7(2), P7(3), P7(4), P7(6), P7(7)] },
  woodfolk: { farmer: [P8(4), P9(6), P9(7)], seer: [P8(4)], fisher: [P8(2), P8(5)], kid: [P8(6)], villager: [P8(4), P8(6), P9(6), P9(7)] },
  painters: { scholar: [P9(8)], seer: [P9(8), P9(4)], kid: [P9(8)], trader: [P9(8), P4(1)], villager: [P9(8), P4(1), P4(4), P4(3)] },
  clockwork: { scholar: [P9(4), P4(3)], foreman: [P5(8)], trader: [P4(4), P4(6)], villager: [P4(1), P4(2), P4(3), P4(4), P4(5), P4(6), P4(7)] },
  stars: { scholar: [P9(4)], priestess: [P9(2)], knight: [P9(3)] },
};
// Geschlecht und Alter je Figur (für Namen und Berufsbezeichnung): f/m, k = Kind
const GEN = {
  npcs1: 'mmfmmmmf', npcs2: 'mmmkmmmf',
  npcs3: 'fmmfmfmf', npcs4: 'mfmfmmff', npcs5: 'kkmmkkff', npcs6: 'mfmmfkmf', npcs7: 'mfmkfmmm', npcs8: 'mfmfmkmm', npcs9: 'mmfffmmf',
};
const KIDGIRL = new Set(['npcs5:0', 'npcs5:8', 'npcs8:10']); // Mädchen unter den Kindern (Sheet:Stand-Feld)
/** 'f' | 'm' und ob Kind – aus dem Bild der Figur */
export function lookGender(look) {
  if (!look) return { g: 'm', kid: false }; const s = GEN[look[0]]; if (!s) return { g: 'm', kid: false };
  const i = (look[1] >> 2) * 2 + ((look[1] & 3) >> 1), c = s[i] || 'm';
  return c === 'k' ? { g: KIDGIRL.has(look[0] + ':' + look[1]) ? 'f' : 'm', kid: true } : { g: c, kid: false };
}
const LOOKUSE = new Map(); // Ort → Rolle → schon vergeben
export function villagerLook(role, civ, place, salt = 0) {
  const ok = l => l && sheetCell(l[0], l[1]);
  const pool = [...new Set([...(ROLEPOOL[role] || ROLEPOOL.villager), ...(CIVPOOL[civ]?.[role] || [])])].filter(ok);
  if (!pool.length) return NPCLOOK[role] || NPCLOOK.farmer;
  let m = LOOKUSE.get(place); if (!m) { if (LOOKUSE.size > 400) LOOKUSE.clear(); m = new Map(); LOOKUSE.set(place, m); }
  const n = m.get(role) || 0; m.set(role, n + 1);
  // Startpunkt je Ort aus dem Ortsnamen, danach reihum – benachbarte Orte beginnen woanders
  let h = salt; for (const ch of String(place)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[(h + n) % pool.length];
}

// ---------------------------------------------------------------- Effekte
export class Anim { // Bogen-Animation (4 Bilder in einer Reihe)
  constructor(sheet, cell0, x, y, o = {}) { Object.assign(this, { sheet, cell0, x, y, t: 0, dur: o.dur || 0.32, sc: o.sc || 0.7, flip: o.flip, rot: o.rot || 0, n: o.n || 4 }); }
  update(dt) { this.t += dt; return this.t < this.dur; }
  draw(g, ox, oy) {
    const f = Math.min(this.n - 1, (this.t / this.dur * this.n) | 0), c = sheetCell(this.sheet, this.cell0 + f); if (!c) return;
    g.save(); g.translate(Math.round(this.x * TS - ox), Math.round(this.y * TS - oy)); if (this.rot) g.rotate(this.rot); if (this.flip) g.scale(-1, 1);
    const s = this.sc; g.drawImage(c.im, c.sx, c.sy, c.w, c.h, -c.w * s / 2, -c.h * s / 2, c.w * s, c.h * s); g.restore();
  }
}
export class Bits { // Pixel-Partikel (Blocksplitter, Funken)
  constructor(x, y, col, n = 8, o = {}) { this.p = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (o.v || 1.6) * (0.4 + Math.random()); this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 1.6), z: 0, c: Array.isArray(col) ? col[i % col.length] : col, s: o.s || (Math.random() < 0.5 ? 2 : 3) }); } this.t = 0; this.dur = o.dur || 0.6; this.g = o.g ?? 6; }
  update(dt) { this.t += dt; for (const q of this.p) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += this.g * dt; } return this.t < this.dur; }
  draw(g, ox, oy) { const a = 1 - this.t / this.dur; g.globalAlpha = Math.min(1, a * 2); for (const q of this.p) { g.fillStyle = q.c; g.fillRect(Math.round(q.x * TS - ox), Math.round(q.y * TS - oy), q.s, q.s); } g.globalAlpha = 1; }
}
export class Txt { // Schadenszahlen / Hinweise
  constructor(x, y, s, col = '#fff', big = false) { Object.assign(this, { x, y, s: String(s), col, big, t: 0, dur: big ? 1.1 : 0.8, vx: (Math.random() - 0.5) * 0.6 }); }
  update(dt) { this.t += dt; this.y -= dt * 0.9 * (1 - this.t / this.dur); this.x += this.vx * dt; return this.t < this.dur; }
  draw(g, ox, oy) {
    const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy), a = Math.min(1, (1 - this.t / this.dur) * 3);
    g.globalAlpha = a; g.font = (this.big ? 'bold 13px ' : 'bold 10px ') + 'PixelFont, monospace'; g.textAlign = 'center';
    g.fillStyle = '#1a1230'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(this.s, X + dx, Y + dy);
    g.fillStyle = this.col; g.fillText(this.s, X, Y); g.globalAlpha = 1;
  }
}
export class Ring { // Bodenring (Telegraph / Skill-Fläche)
  constructor(x, y, r, col, dur = 0.5, fill = false) { Object.assign(this, { x, y, r, col, t: 0, dur, fill }); }
  update(dt) { this.t += dt; return this.t < this.dur; }
  draw(g, ox, oy) { const k = this.t / this.dur; g.save(); g.translate(this.x * TS - ox, this.y * TS - oy); g.scale(1, 0.55); g.globalAlpha = this.fill ? 0.28 * (1 - k * 0.5) : 1 - k; g.strokeStyle = this.col; g.fillStyle = this.col; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, this.r * TS * (this.fill ? 1 : 0.4 + k * 0.6), 0, 7); this.fill ? g.fill() : g.stroke(); g.restore(); }
}

// ---------------------------------------------------------------- Bewegung mit Kollision
export function moveBody(G, e, vx, vy, dt, r = 0.28) {
  // Ecken des Körpers (Füße breiter als der Kopf). Geprüft wird vom Feld aus, in dem die Mitte danach steht;
  // Felder, die der Körper schon berührt, sperren nie – so kann man sich von jeder Kante wieder lösen (kein Hängenbleiben)
  const corners = (x, y) => [[x - r, y - r * 0.5], [x + r, y - r * 0.5], [x - r, y + r * 0.4], [x + r, y + r * 0.4]];
  const tryMove = (nx, ny) => {
    if (e.fly && !G.solidAt(Math.floor(nx), Math.floor(ny))) return true;
    const ax = Math.floor(e.x), ay = Math.floor(e.y), cx = Math.floor(nx), cy = Math.floor(ny);
    if ((cx !== ax || cy !== ay) && !G.canStep(ax, ay, cx, cy, e)) return false;
    const cur = corners(e.x, e.y).map(([qx, qy]) => Math.floor(qx) * 65536 + Math.floor(qy));
    for (const [qx, qy] of corners(nx, ny)) {
      const bx = Math.floor(qx), by = Math.floor(qy);
      if ((bx === cx && by === cy) || cur.includes(bx * 65536 + by)) continue;
      if (!G.canStep(cx, cy, bx, by, e)) return false;
    }
    return true;
  };
  let moved = false;
  if (vx) { const nx = e.x + vx * dt; if (tryMove(nx, e.y)) { e.x = nx; moved = true; } }
  if (vy) { const ny = e.y + vy * dt; if (tryMove(e.x, ny)) { e.y = ny; moved = true; } else if (vy > 0 && e.isPlayer) G.tryLedge(e); }
  return moved;
}

// ---------------------------------------------------------------- Monster/Tier
let NID = 1;
export class Mob {
  constructor(kind, x, y, lv = 1, o = {}) {
    const D = MOBS[kind] || BOSSES[kind]; this.D = D; this.kind = kind; this.id = NID++; this.boss = !!BOSSES[kind]; this.hurtT = 0; this.atkShow = 0; this.aim = 0;
    this.x = x; this.y = y; this.hx = x; this.hy = y; this.lv = lv; this.dir = 1; this.t = Math.random() * 3; this.st = 'idle'; this.cd = 1 + Math.random(); this.vx = 0; this.vy = 0;
    const m = 1 + (lv - 1) * 0.22; this.max = Math.round((D.hp || 20) * m * (o.elite ? 2.2 : 1)); this.hp = this.max; this.atk = Math.round((D.atk || 0) * (1 + (lv - 1) * 0.16)); this.def = D.def || 0;
    this.fly = D.fly; this.elite = o.elite; this.aura = null; this.flash = 0; this.kb = [0, 0]; this.slow = 0; this.burn = 0; this.anger = D.beh !== 'passive' && D.beh !== 'neutral';
    this.home = o.home; this.r = this.boss ? 0.7 : 0.3; this.phase = 0;
  }
  get hostile() { return this.anger; }
  update(G, dt) {
    if (this.D.upd) return this.D.upd(this, G, dt); // eigene Wesen (Kürbisgeist, pumpkin.js)
    const D = this.D, p = G.player; this.t += dt; this.flash = Math.max(0, this.flash - dt); this.slow = Math.max(0, this.slow - dt);
    this.hurtT = Math.max(0, this.hurtT - dt); this.atkShow = Math.max(0, this.atkShow - dt); this.relT = Math.max(0, (this.relT || 0) - dt); this.aim = 0;
    if (this.aura) { this.aura.t -= dt; if (this.aura.t <= 0) this.aura = null; }
    if (this.burn > 0) { this.burn -= dt; if ((this.t * 2 | 0) !== ((this.t - dt) * 2 | 0)) G.damageMob(this, Math.max(1, this.max * 0.03), { el: 0, dot: 1 }); }
    // Rückstoß
    if (this.kb[0] || this.kb[1]) { moveBody(G, this, this.kb[0], this.kb[1], dt, this.r); this.kb[0] *= 0.82; this.kb[1] *= 0.82; if (Math.abs(this.kb[0]) + Math.abs(this.kb[1]) < 0.1) this.kb = [0, 0]; }
    const dp = dist(this.x, this.y, p.x, p.y);
    const spd = (D.fast ? 3.2 : this.boss ? 2.1 : 2.2) * (this.slow ? 0.4 : 1);
    if (this.boss) return this.bossAI(G, dt, dp);
    if (D.beh === 'passive') {
      if (this.flee > 0) { this.flee -= dt; const a = Math.atan2(this.y - p.y, this.x - p.x); this.walk(G, Math.cos(a) * spd * 1.3, Math.sin(a) * spd * 1.3, dt); return; }
      return this.wander(G, dt, spd * 0.5);
    }
    if (D.beh === 'neutral' && !this.anger) return this.wander(G, dt, spd * 0.5);
    const sees = dp < (G.L > 0 ? 9 : 8) && !p.dead;
    if (!sees) return this.wander(G, dt, spd * 0.45);
    this.cd -= dt;
    const a = Math.atan2(p.y - this.y, p.x - this.x);
    if (D.beh === 'ranged' || D.beh === 'caster') {
      const want = D.beh === 'caster' ? 4.5 : 5.5, k = dp > want + 0.6 ? 1 : dp < want - 1.2 ? -1 : 0;
      const side = Math.sin(this.t * 0.8 + this.id) * 0.6;
      this.walk(G, (Math.cos(a) * k - Math.sin(a) * side) * spd * 0.7, (Math.sin(a) * k + Math.cos(a) * side) * spd * 0.7, dt);
      if (this.cd < 0.45 || this.st === 'atk') { this.face = Math.cos(a) >= 0 ? 1 : -1; if (this.cd > 0) this.aim = this.cd; } // ausholen: zum Ziel drehen
      if (this.cd <= 0) { this.cd = D.beh === 'caster' ? 2.2 : 1.7; this.st = 'atk'; this.atkT = 0.35; G.shoot(this, a, D.shot || 'arrow'); if (D.summon && Math.random() < 0.3) G.spawnMob(D.summon, this.x + 1, this.y, this.lv); }
    } else if (D.beh === 'charge') {
      if (this.st === 'charge') { this.chT -= dt; this.walk(G, this.cx * spd * 2.6, this.cy * spd * 2.6, dt); if (this.chT <= 0) { this.st = 'idle'; this.cd = 2; } if (dp < 0.8 && !this.hitDone) { this.hitDone = 1; G.hurtPlayer(this.atk * 1.3, this); } }
      else if (this.st === 'wind') { this.wT -= dt; if (this.wT <= 0) { this.st = 'charge'; this.chT = 0.55; this.cx = Math.cos(a); this.cy = Math.sin(a); this.hitDone = 0; } }
      else if (dp < 5 && this.cd <= 0) { this.st = 'wind'; this.wT = 0.5; G.fx.push(new Ring(this.x, this.y, 0.8, '#ff5050', 0.5)); }
      else this.walk(G, Math.cos(a) * spd * 0.8, Math.sin(a) * spd * 0.8, dt);
    } else {
      if (dp > 0.9) { const hop = D.hop ? (Math.sin(this.t * 6) > 0 ? 1.6 : 0.2) : 1; this.walk(G, Math.cos(a) * spd * hop, Math.sin(a) * spd * hop, dt); }
      if (dp < 1.1 && this.cd <= 0) { this.cd = 1.1; this.st = 'atk'; this.atkT = 0.3; this.pending = 0.18; }
      if (this.pending > 0) { this.pending -= dt; if (this.pending <= 0 && dist(this.x, this.y, p.x, p.y) < 1.4) G.hurtPlayer(this.atk, this); }
    }
    if (this.atkT > 0) { this.atkT -= dt; if (this.atkT <= 0) this.st = 'idle'; }
  }
  wander(G, dt, spd) {
    if (!this.wt || this.wt < 0) { this.wt = 1.5 + Math.random() * 3; const r = Math.random(); this.wd = r < 0.4 ? null : [Math.random() * 2 - 1, Math.random() * 2 - 1]; if (this.home && dist(this.x, this.y, this.home[0], this.home[1]) > 5) this.wd = [this.home[0] - this.x, this.home[1] - this.y]; }
    this.wt -= dt; if (this.wd) { const l = Math.hypot(...this.wd) || 1;
      if (G.indoorAt && G.indoorAt(this.x + this.wd[0] / l * 0.8, this.y + this.wd[1] / l * 0.8) && !G.indoorAt(this.x, this.y)) { this.wd = [-this.wd[0], -this.wd[1]]; this.wt = 1; return; }
      if (!this.walk(G, this.wd[0] / l * spd, this.wd[1] / l * spd, dt)) { this.wd = null; this.wt = 0.4 + Math.random() * 0.8; } } // festgefahren: kurz stehen statt jedes Bild neu würfeln
  }
  // Blickrichtung mit Trägheit: nur bei deutlichem Seitenanteil und höchstens alle 0,2 s umdrehen (sonst zittern Tiere, die hängen oder fast senkrecht laufen)
  turn(s) { if (s === this.dir) return; if (this.t - (this.dirT ?? -9) < 0.2) return; this.dir = s; this.dirT = this.t; }
  walk(G, vx, vy, dt) { if (Math.abs(vx) > 0.2 * Math.abs(vy) + 0.02) this.turn(vx > 0 ? 1 : -1); this.moving = true; const m = moveBody(G, this, vx, vy, dt, this.r); return m; }
  bossAI(G, dt, dp) {
    if (G.bossBrain) return G.bossBrain(this, dt, dp); // Phasen-Bosse (bosses.js)
    const p = G.player, D = this.D; this.cd -= dt;
    if (!this.awake) { if (dp < 7) { this.awake = 1; G.bossStart(this); } else return; }
    this.phase = this.hp < this.max * 0.5 ? 1 : 0;
    const a = Math.atan2(p.y - this.y, p.x - this.x);
    if (this.cast) { this.cast.t -= dt; if (this.cast.t <= 0) { G.bossAttack(this, this.cast.k, a); this.cast = null; this.cd = this.phase ? 1.4 : 2.1; } return; }
    if (dp > 2.2) this.walk(G, Math.cos(a) * 1.6, Math.sin(a) * 1.6, dt); else if (this.cd < 0.5 && dp < 1.8) { /* Nahkampf-Stoß */ }
    if (this.cd <= 0) { const k = D.pat[(Math.random() * D.pat.length) | 0]; this.cast = { k, t: 0.75 }; G.bossTelegraph(this, k); }
  }
  draw(g, ox, oy) {
    if (this.D.draw) return this.D.draw(this, g, ox, oy);
    const D = this.D, X = this.x * TS - ox, Y = this.y * TS - oy;
    const fl =this.fly ? Math.sin(this.t * 4) * 3 - 8 : 0, bob = this.moving ? Math.abs(Math.sin(this.t * 10)) * 1.5 : Math.sin(this.t * 2) * 0.6;
    // Bodenschatten
    const sc = D.sc || 0.6, cell = this.boss ? D.cell : (this.moving && ((this.t * 6) | 0) % 2 ? D.walk : D.idle);
    // Bodenschatten so breit wie der Körper, damit das Wesen sichtbar auf dem Boden steht (Flieger: kleiner, blasser)
    const cb = sheetCell(D.sheet, cell)?.bb, bw = cb ? (cb[2] - cb[0] + 1) * sc : 20, sw = this.boss ? 26 : Math.max(7, bw * 0.46);
    g.fillStyle = this.fly ? 'rgba(20,14,40,.16)' : 'rgba(20,14,40,.34)'; g.beginPath(); g.ellipse(X, Y, this.fly ? sw * 0.6 : sw, this.boss ? 9 : this.fly ? 2.5 : Math.max(3, sw * 0.28), 0, 0, 7); g.fill();
    let sx = this.st === 'wind' ? 1.08 : this.st === 'atk' ? 1.1 : 1, sy = this.st === 'wind' ? 0.9 : 1, sh = D.sheet, ci = cell, mid, flip = this.dir < 0;
    // Kampf-Animationen (12.12.2026, tools/kampf_anim_konzept.html): eigene Bilder für Ausholen, Schuss, Treffer; Bosse und Kiro ganz
    const af = this.animFrame();
    if (af && sheetCell(af[0], af[1])) { [sh, ci] = af; const rc = sheetCell(sh, af[2]); mid = (rc.bb[0] + rc.bb[2] + 1) / 2; sx = sy = 1; if (af[3]) flip = af[3] < 0; }
    if (this.flash > 0) { const fc = flashCell(sh, ci), c = sheetCell(sh, ci); if (fc && c) { const foot = footOf(sh, ci, c), m2 = mid ?? (c.bb[0] + c.bb[2] + 1) / 2; g.save(); g.translate(Math.round(X), Math.round(Y + fl - bob)); if (flip) g.scale(-1, 1); g.drawImage(fc, -m2 * sc, -foot * sc, c.w * sc, c.h * sc); g.restore(); } }
    else drawCell(g, sh, ci, X, Y + fl - bob, { scale: sc, flip, sx, sy, mid, alpha: D.ghost ? 0.78 : null });
    this.moving = false;
    // Lebensbalken & Aura
    if (this.hp < this.max && !this.boss) { const w = 22; g.fillStyle = 'rgba(10,8,20,.75)'; g.fillRect(X - w / 2 - 1, Y - 44 * sc - 6 + fl, w + 2, 4); g.fillStyle = this.hostile ? '#ff5a5a' : '#8fe07a'; g.fillRect(X - w / 2, Y - 44 * sc - 5 + fl, w * this.hp / this.max, 2); }
    if (this.aura) { g.fillStyle = EL[this.aura.el].col; g.fillRect(X - 3, Y - 44 * sc - 12 + fl, 6, 6); g.fillStyle = '#fff'; g.fillRect(X - 1, Y - 44 * sc - 10 + fl, 2, 2); }
    if (this.elite) { g.fillStyle = '#ffd34a'; g.fillRect(X - 2, Y - 44 * sc - 18 + fl, 4, 4); }
  }
  // Welches Bild aus einem Kampf-Animationsblatt? [Blatt, Bild, Bezugsbild für die Mitte, Blickrichtung oder 0]
  animFrame() {
    const D = this.D, mv = this.moving;
    if (this.st === 'wind' && this.pst !== 'wind') this.wT0 = this.t; this.pst = this.st;
    if (D.anim && this.boss) { let f;
      if (this.pose != null) f = this.pose; else if (this.immune > 0) f = 11; else if (this.dizzy > 0) f = 10;
      else if (this.cast) f = BOSS_MELEE.has(this.cast.k) ? 4 : 7;
      else if (this.atkShow > 0) f = this.atkMel ? (this.atkShow > 0.22 ? 5 : 6) : 7;
      else if (this.hurtT > 0) f = this.hurtT > 0.15 ? 8 : 9;
      else f = mv ? 2 + (((this.t * 5) | 0) % 2) : ((this.t * 2) | 0) % 2;
      return [D.anim, f, 0, 0]; }
    if (D.anim) { let f; // Kiro: Kampfhaltung, Zauber in drei Schritten, Treffer
      if (this.relT > 0) f = 7; else if (this.aim > 0) f = this.aim > 0.3 ? 4 : this.aim > 0.15 ? 5 : 6;
      else if (this.hurtT > 0) f = this.hurtT > 0.15 ? 10 : 11; else f = 2 + (((this.t * (mv ? 4 : 2)) | 0) % 2);
      return [D.anim, f, 2, (this.aim > 0 || this.relT > 0) ? this.face : 0]; }
    if (!D.atkA) return null;
    const [sh, r] = D.atkA, b = r * 4; let f = -1;
    if (this.relT > 0) f = 2;
    else if (this.st === 'wind') f = this.t - (this.wT0 ?? this.t) < 0.22 ? 0 : 1;
    else if (this.aim > 0) f = this.aim > 0.22 ? 0 : 1;
    else if (this.st === 'atk' && D.beh === 'melee') f = this.atkT > 0.15 ? 1 : 2;
    else if (this.hurtT > 0) f = 3;
    return f < 0 ? null : [sh, b + f, b, (this.aim > 0 || this.relT > 0) && this.face ? this.face : 0];
  }
}
// Boss-Angriffe, die im Animationsblatt als Nahkampf (Ausholen → Schlag → Erholen) gezeigt werden; alle anderen als Fernangriff
export const BOSS_MELEE = new Set(['slam', 'nova', 'charge', 'quake', 'cross', 'xcross', 'roots', 'pull', 'summon']);
// Bosstod mit den letzten vier Bildern des Blatts (Verneigung, Zerfall, Davonfliegen …), dann ausblenden
export class Fall {
  constructor(m) { Object.assign(this, { D: m.D, x: m.x, y: m.y, t: 0, dur: 3.4, dir: m.dir }); }
  update(dt) { this.t += dt; return this.t < this.dur; }
  draw(g, ox, oy) {
    const D = this.D, rc = sheetCell(D.anim, 0); if (!rc) return; const f = 12 + Math.min(3, (this.t / 0.55) | 0);
    drawCell(g, D.anim, f, this.x * TS - ox, this.y * TS - oy, { scale: D.sc || 0.6, flip: this.dir < 0, mid: (rc.bb[0] + rc.bb[2] + 1) / 2, alpha: Math.min(1, (this.dur - this.t) / 0.9) });
  }
}

// ---------------------------------------------------------------- NPC
export class Npc {
  constructor(o) { Object.assign(this, o); this.id = NID++; this.t = Math.random() * 5; this.dir = 1; this.hx = o.x; this.hy = o.y; this.r = 0.28; this.talk = 0; }
  update(G, dt) {
    this.t += dt; if (this.sc) { if (this.talk > 0) this.talk -= dt; return; } // in einer Szene: scene.js bewegt die Figur
    if (this.talk > 0) { this.talk -= dt; const p = G.player; this.dir = p.x > this.x ? 1 : -1; return; }
    if (!this.wt || this.wt < 0) { this.wt = 2 + Math.random() * 4; this.wd = Math.random() < 0.5 ? null : [Math.random() * 2 - 1, Math.random() * 2 - 1]; if (dist(this.x, this.y, this.hx, this.hy) > 3) this.wd = [this.hx - this.x, this.hy - this.y]; }
    this.wt -= dt; if (this.wd) { const l = Math.hypot(...this.wd) || 1; if (this.wd[0]) this.dir = this.wd[0] > 0 ? 1 : -1; this.moving = moveBody(G, this, this.wd[0] / l * 1.1, this.wd[1] / l * 1.1, dt); }
  }
  draw(g, ox, oy) {
    const [sh, i0, i1] = this.look, X = this.x * TS - ox, Y = this.y * TS - oy;
    g.fillStyle = 'rgba(20,14,40,.28)'; g.beginPath(); g.ellipse(X, Y + 1, 10, 4, 0, 0, 7); g.fill();
    const bob = this.moving ? Math.abs(Math.sin(this.t * 9)) * 1.5 : 0;
    const pose = this.pose != null ? (this.pose ? i1 : i0) : this.talk > 0 && ((this.t * 3) | 0) % 2 ? i1 : i0; // pose: von Szenen gesetztes Bild (0/1)
    drawCell(g, sh, pose, X, Y - bob, { scale: 0.62, flip: this.dir < 0, alpha: this.alpha });
    this.moving = false;
    if (this.mark) { const by = Y - 46 + Math.sin(this.t * 3) * 2; g.fillStyle = '#1a1230'; g.fillRect(X - 5, by - 1, 10, 12); g.fillStyle = this.mark === '!' ? '#ffd34a' : this.mark === '?' ? '#7fe0ff' : '#fff'; g.fillRect(X - 4, by, 8, 10); g.fillStyle = '#1a1230'; g.font = 'bold 9px PixelFont, monospace'; g.textAlign = 'center'; g.fillText(this.mark, X, by + 8); }
    if (this.label) { g.font = '8px PixelFont, monospace'; g.textAlign = 'center'; g.fillStyle = 'rgba(16,12,30,.6)'; const w = g.measureText(this.label).width + 6; g.fillRect(X - w / 2, Y + 3, w, 10); g.fillStyle = '#fff6dc'; g.fillText(this.label, X, Y + 11); }
  }
}

// ---------------------------------------------------------------- Drop
export class Drop {
  constructor(k, n, x, y, o = {}) { Object.assign(this, { k: K(k), n, x, y, z: 0, vz: 2.4, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 1.6, t: 0, id: NID++, du: o.du }); }
  update(G, dt) {
    this.t += dt; if (this.z > 0 || this.vz > 0) { this.z += this.vz * dt; this.vz -= 9 * dt; if (this.z < 0) { this.z = 0; this.vz = this.vz < -1.5 ? -this.vz * 0.35 : 0; } this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= 0.94; this.vy *= 0.94; }
    const p = G.player, d = dist(this.x, this.y, p.x, p.y);
    if (this.full > 0) { this.full -= dt; return this.t < 300; } // Rucksack war voll: eine Weile liegen lassen statt am Spieler zu kleben
    if (this.t > 0.45 && d < 2.4) { const s = (2.6 - d) * 6 * dt; this.x += (p.x - this.x) * s; this.y += (p.y - this.y) * s; }
    if (this.t > 0.45 && d < 0.45) { if (G.give(this.k, this.n, { du: this.du })) return false; this.n = G.give.left ?? this.n; this.full = 6; const a = Math.random() * 6.28; this.x = p.x + Math.cos(a) * 1.3; this.y = p.y + Math.sin(a) * 0.9 + 0.3; G.fullMsg?.(); }
    return this.keep || this.t < 300;
  }
  draw(g, ox, oy) {
    const X = this.x * TS - ox, Y = this.y * TS - oy, bob = Math.sin(this.t * 4) * 1.5;
    if (!this.keep && this.t > 270 && ((this.t * (this.t > 290 ? 8 : 4)) | 0) % 2) return; // die letzten 30 s: blinken, bevor die Beute verschwindet
    g.fillStyle = 'rgba(20,14,40,.25)'; g.fillRect(Math.round(X - 5), Math.round(Y), 10, 2);
    g.drawImage(iconImg(this.k), Math.round(X - 8), Math.round(Y - 16 - this.z * 14 + bob), 16, 16);
    if (this.n > 1) { g.font = '7px PixelFont, monospace'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(this.n, Math.round(X + 4), Math.round(Y - 2 - this.z * 14)); }
  }
}

// ---------------------------------------------------------------- Geschoss
const SHOT = { arrow: ['#d9c39a', 7, 0], orb: ['#7ff', 5, 1], void: ['#b6f', 5.5, 2], poison: ['#9f4', 6, 3], fire: ['#fa4', 6.5, 0], star: ['#ffd', 6, 2], feather: ['#cdf', 8, 2], leaf: ['#7e6', 9, 3], bolt: ['#c8f', 10, 2], water: ['#6cf', 8, 1], rock: ['#998', 6, 3],
  lantern: ['#fc6', 5, 0], spirit: ['#7ff', 5, 1], scarab: ['#6af', 5.5, 3], ice: ['#bef', 6, 1], ink: ['#536', 5.5, 2], thorn: ['#a85', 6, 3] };
// Geschoss-Bilder (assets/sprites/shots.png, 4 Bilder Flug je Zeile) und Einschläge (hits.png, 4 Bilder je Zeile), seit 12.12.2026
const SROW = { void: 0, lantern: 1, poison: 2, fire: 3, arrow: 4, feather: 5, bolt: 6, star: 7, water: 8, leaf: 9, rock: 10, scarab: 11, ice: 12, ink: 13, thorn: 14, spirit: 15, orb: 15 };
const HROW = { void: 0, ink: 0, fire: 1, lantern: 1, water: 2, ice: 2, poison: 3, scarab: 3, bolt: 4, star: 5, arrow: 6, feather: 6, rock: 6, leaf: 6, thorn: 6, spirit: 7, orb: 7 };
const SPIN = new Set(['arrow', 'feather', 'bolt', 'leaf', 'scarab', 'ice', 'ink', 'thorn', 'fire', 'water']); // diese zeigen in Flugrichtung
export class Shot {
  constructor(o) { Object.assign(this, { t: 0, life: 1.6, r: 0.3, pierce: 0 }, o); const S = SHOT[o.kind] || SHOT.arrow; this.col = S[0]; this.spd = o.spd || S[1]; this.el = o.el ?? (o.friendly ? null : S[2]); this.vx = Math.cos(o.a) * this.spd; this.vy = Math.sin(o.a) * this.spd; this.hit = new Set(); }
  update(G, dt) {
    this.t += dt; this.x += this.vx * dt; this.y += this.vy * dt;
    if (G.solidAt(Math.floor(this.x), Math.floor(this.y))) { G.fx.push(new Bits(this.x, this.y, this.col, 5, { v: 1 })); this.boom(G); return false; }
    if (this.friendly) { for (const m of G.mobs) if (!this.hit.has(m.id) && m.hostile !== undefined && dist(m.x, m.y - 0.3, this.x, this.y) < m.r + this.r) { this.hit.add(m.id); G.damageMob(m, this.dmg, { el: this.el, kb: [this.vx * 0.3, this.vy * 0.3], src: 'shot', hero: this.hs ? this.hero : null }); if (!this.pierce--) { this.boom(G); return false; } } }
    else if (dist(G.player.x, G.player.y - 0.3, this.x, this.y) < 0.45) { G.hurtPlayer(this.dmg, this.src, this.el); this.boom(G); return false; }
    if (this.t >= this.life) { this.boom(G, 0.45); return false; }
    return true;
  }
  boom(G, s = 0.62) { if (this.hs) { G.fx.push(new Anim(this.hs, 4, this.x, this.y - 12 / TS, { sc: s * 1.1, dur: 0.26 })); return; } const r = HROW[this.kind]; if (r != null && !this.own() && sheetCell('hits', 0)) G.fx.push(new Anim('hits', r * 4, this.x, this.y - 12 / TS, { sc: s, dur: 0.26 })); }
  own() { return this.col !== (SHOT[this.kind] || SHOT.arrow)[0]; } // eigene Farbe (Schneeball, Spiegelschuss): schlicht zeichnen
  draw(g, ox, oy) {
    const X = Math.round(this.x * TS - ox), Y = Math.round(this.y * TS - oy - 12);
    if (this.hs) { const c = sheetCell(this.hs, ((this.t * 14) | 0) % 4); if (c) { const s = 0.62; g.save(); g.translate(X, Y); g.rotate(Math.atan2(this.vy, this.vx)); g.drawImage(c.im, c.sx, c.sy, c.w, c.h, -c.w * s / 2, -c.h * s / 2, c.w * s, c.h * s); g.restore(); return; } } // Helden-Geschoss (heldenfx.js), zeigt nach rechts
    const r = SROW[this.kind], c = r != null && !this.own() ? sheetCell('shots', r * 4 + (((this.t * 12) | 0) % 4)) : null;
    if (c) { const s = 0.72; g.save(); g.translate(X, Y); if (this.vx < 0) g.scale(-1, 1); if (SPIN.has(this.kind)) g.rotate(Math.atan2(this.vy, Math.abs(this.vx)));
      g.drawImage(c.im, c.sx, c.sy, c.w, c.h, -c.w * s / 2, -c.h * s / 2, c.w * s, c.h * s); g.restore(); return; }
    if (this.kind === 'arrow' || this.kind === 'feather') { g.save(); g.translate(X, Y); g.rotate(Math.atan2(this.vy, this.vx)); g.fillStyle = this.col; g.fillRect(-6, -1, 10, 2); g.fillStyle = '#fff'; g.fillRect(3, -1, 2, 2); g.restore(); return; }
    g.fillStyle = this.col; g.globalAlpha = 0.35; g.fillRect(X - 5, Y - 5, 10, 10); g.globalAlpha = 1; g.fillRect(X - 3, Y - 3, 6, 6); g.fillStyle = '#fff'; g.fillRect(X - 1, Y - 2, 2, 2);
  }
}
