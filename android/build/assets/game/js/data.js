// Spieldaten aus BlockCraft 0.83 (data/bc_data.json + bc_extra.json) → Nachschlage-Tabellen
// Schlüssel: Blöcke sind Zahlen, Items Zeichenketten. K() vereinheitlicht ("104" → 104).
export const K = k => (typeof k === 'number' ? k : k !== '' && !isNaN(+k) ? +k : k);
export const DB = { B: new Map(), I: new Map(), recipes: [], smelt: {}, fuel: {}, tool: {}, food: {}, eqw: {}, loot: {}, cats: [], icon: {}, iconCols: 64 };

// Eigene Objekte dieses Spiels (IDs ab 60000, nie in BlockCraft belegt)
export const OBJ = {
  HOLE: 60001, LADDER: 60002, STAIRS: 60003, WAYPOINT: 60004, CHEST_W: 60005, CHEST_G: 60006, PORTAL: 60007,
  CAMPFIRE: 60008, BRAZIER: 60009, STATUE: 60010, CRYSTAL: 60011, SIGN: 60012, GATE: 60013, PILLAR: 60014, TENT: 60015,
  // Rätselteile (props2)
  PLATE: 60020, LEVER: 60021, RUNE: 60022, PUSH: 60023, MIRROR: 60024, RECV: 60025, ORB: 60026, KEYSTAND: 60027, DOOR: 60028, BELL: 60029, SUNDIAL: 60030,
  // Möbel & Dorfleben (props3)
  BED: 60031, DESK: 60032, CHAIR: 60033, SHELF: 60034, STALL: 60035, WELL: 60036, LAMP: 60037, FENCE: 60038, POT: 60039, ANVIL: 60040, CAULDRON: 60041,
  BARREL: 60042, CRATE: 60043, BANNER: 60044, HEARTH: 60045, PTREE: 60046,
  // Mystik (props4)
  SHRINE: 60047, BIGSHROOM: 60048, MONOLITH: 60049, STARALTAR: 60050, METEOR: 60051, TOTEM: 60052, SAPLING: 60053, PAINTSTONE: 60054,
  GATE_STAR: 60055, GATE_WATER: 60056, GATE_BASALT: 60057, GATE_SKETCH: 60058, SH_FIRE: 60059, SH_WATER: 60060, SH_BOLT: 60061, SH_NATURE: 60062,
  HOMESTONE: 60063,
  // Dimensionen mit Ziel (realms.js): Skizzenbrücke, Farbbrunnen, Siegelaltar
  SKBRIDGE: 60070, PAINTWELL: 60071, SEALALTAR: 60072, HEARTSTONE: 60073,
  // Häuser mit Obergeschossen (cities.js): Zusatz = Richtung zum Zugangsfeld (0–3) | Stil << 2 (0 Holz, 1 Licht, 2 Stein)
  STAIR_UP: 60074, STAIR_DN: 60075,
};
// Objekt → [Bogen, Zelle]; Objekte mit zwei Zuständen nutzen Zelle + 1, wenn Zusatz-Bit 1 gesetzt ist
export const PROPCELL = {
  [OBJ.CHEST_W]: 0, chest_w_open: 1, [OBJ.CHEST_G]: 2, chest_g_open: 3, [OBJ.WAYPOINT]: 4, [OBJ.STAIRS]: 5, [OBJ.LADDER]: 6, [OBJ.PORTAL]: 7,
  [OBJ.CAMPFIRE]: 8, [OBJ.BRAZIER]: 9, [OBJ.STATUE]: 10, [OBJ.CRYSTAL]: 11, [OBJ.SIGN]: 12, [OBJ.GATE]: 13, [OBJ.PILLAR]: 14, [OBJ.TENT]: 15,
};
const P2 = ['PLATE', 0, 'LEVER', 2, 'RUNE', 4, 'PUSH', 6, 'MIRROR', 7, 'RECV', 8, 'ORB', 10, 'KEYSTAND', 11, 'DOOR', 12, 'BELL', 14, 'SUNDIAL', 15];
for (let i = 0; i < P2.length; i += 2) PROPCELL[OBJ[P2[i]]] = ['props2', P2[i + 1]];
['BED', 'DESK', 'CHAIR', 'SHELF', 'STALL', 'WELL', 'LAMP', 'FENCE', 'POT', 'ANVIL', 'CAULDRON', 'BARREL', 'CRATE', 'BANNER', 'HEARTH', 'PTREE'].forEach((k, i) => (PROPCELL[OBJ[k]] = ['props3', i]));
['SHRINE', 'BIGSHROOM', 'MONOLITH', 'STARALTAR', 'METEOR', 'TOTEM', 'SAPLING', 'PAINTSTONE', 'GATE_STAR', 'GATE_WATER', 'GATE_BASALT', 'GATE_SKETCH', 'SH_FIRE', 'SH_WATER', 'SH_BOLT', 'SH_NATURE'].forEach((k, i) => (PROPCELL[OBJ[k]] = ['props4', i]));
PROPCELL[OBJ.HOMESTONE] = ['props4', 0];
PROPCELL[OBJ.PAINTWELL] = ['props3', 5]; PROPCELL[OBJ.SEALALTAR] = ['props4', 3];
export const TOGGLE = new Set([OBJ.PLATE, OBJ.LEVER, OBJ.RUNE, OBJ.RECV, OBJ.DOOR]);
const OBJINFO = {
  [OBJ.HOLE]: { n: 'Loch', walk: 1 }, [OBJ.LADDER]: { n: 'Leiter nach oben', walk: 1, light: 0 }, [OBJ.STAIRS]: { n: 'Abstieg', walk: 1 },
  [OBJ.WAYPOINT]: { n: 'Wegstein', light: 9, col: '#6ff' }, [OBJ.CHEST_W]: { n: 'Holztruhe' }, [OBJ.CHEST_G]: { n: 'Prunktruhe', light: 5, col: '#fc6' },
  [OBJ.PORTAL]: { n: 'Portal', light: 11, col: '#b6f', walk: 1 }, [OBJ.CAMPFIRE]: { n: 'Lagerfeuer', light: 12, col: '#fa4', h: 1 },
  [OBJ.BRAZIER]: { n: 'Blaue Glutschale', light: 11, col: '#6cf', h: 2 }, [OBJ.STATUE]: { n: 'Wächterstatue', h: 3 }, [OBJ.CRYSTAL]: { n: 'Kristallgruppe', light: 8, col: '#f8f', h: 2, drop: 'starshard' },
  [OBJ.SIGN]: { n: 'Wegweiser', h: 1 }, [OBJ.GATE]: { n: 'Eisentor' }, [OBJ.PILLAR]: { n: 'Säulenrest', h: 2 }, [OBJ.TENT]: { n: 'Zelt' },
  [OBJ.PLATE]: { n: 'Druckplatte', walk: 1 }, [OBJ.LEVER]: { n: 'Hebel' }, [OBJ.RUNE]: { n: 'Runenstein', light: 4, col: '#6cf' }, [OBJ.PUSH]: { n: 'Schiebeblock' },
  [OBJ.MIRROR]: { n: 'Lichtspiegel' }, [OBJ.RECV]: { n: 'Lichtempfänger', light: 3, col: '#fe8' }, [OBJ.ORB]: { n: 'Kugelsockel', light: 6, col: '#8cf' }, [OBJ.KEYSTAND]: { n: 'Schlüsselsockel' },
  [OBJ.DOOR]: { n: 'Siegeltür' }, [OBJ.BELL]: { n: 'Klangglocke' }, [OBJ.SUNDIAL]: { n: 'Sonnenuhr' },
  [OBJ.BED]: { n: 'Bett', h: 1, drop: 108 }, [OBJ.DESK]: { n: 'Tisch', h: 1 }, [OBJ.CHAIR]: { n: 'Stuhl', h: 1, walk: 1 }, [OBJ.SHELF]: { n: 'Bücherregal', h: 1 },
  [OBJ.STALL]: { n: 'Marktstand' }, [OBJ.WELL]: { n: 'Brunnen' }, [OBJ.LAMP]: { n: 'Straßenlaterne', light: 11, col: '#fd8' }, [OBJ.FENCE]: { n: 'Zaun', h: 1 },
  [OBJ.POT]: { n: 'Blumentopf', h: 0.5 }, [OBJ.ANVIL]: { n: 'Amboss' }, [OBJ.CAULDRON]: { n: 'Braukessel', light: 3, col: '#8f8' }, [OBJ.BARREL]: { n: 'Fass', h: 1, loot: 1 },
  [OBJ.CRATE]: { n: 'Kiste', h: 0.8, loot: 1 }, [OBJ.BANNER]: { n: 'Banner', h: 0.5 }, [OBJ.HEARTH]: { n: 'Kamin', light: 10, col: '#fa4' }, [OBJ.PTREE]: { n: 'Topfbaum', h: 0.5 },
  [OBJ.SHRINE]: { n: 'Wegschrein', light: 5, col: '#9fd' }, [OBJ.BIGSHROOM]: { n: 'Leuchtriesenpilz', light: 10, col: '#6cf' }, [OBJ.MONOLITH]: { n: 'Runenmonolith', light: 7, col: '#6ff' },
  [OBJ.STARALTAR]: { n: 'Sternenaltar', light: 8, col: '#ffd' }, [OBJ.METEOR]: { n: 'Meteorit', light: 6, col: '#c8f', h: 6, drop: 'nebulit' }, [OBJ.TOTEM]: { n: 'Totem' },
  [OBJ.SAPLING]: { n: 'Geistersetzling', light: 6, col: '#aff' }, [OBJ.PAINTSTONE]: { n: 'Bemalter Stein' },
  [OBJ.GATE_STAR]: { n: 'Sternentor', light: 10, col: '#b8f' }, [OBJ.GATE_WATER]: { n: 'Flutentor', light: 10, col: '#6cf' }, [OBJ.GATE_BASALT]: { n: 'Glutentor', light: 10, col: '#f84' }, [OBJ.GATE_SKETCH]: { n: 'Skizzentor', light: 8, col: '#eee' },
  [OBJ.HOMESTONE]: { n: 'Heimstein', light: 7, col: '#ffd98a', h: 3, drop: 60063 },
  [OBJ.SKBRIDGE]: { n: 'Skizzenbrücke' }, [OBJ.PAINTWELL]: { n: 'Farbbrunnen', light: 7, col: '#ff9ad8' }, [OBJ.SEALALTAR]: { n: 'Siegelaltar', light: 8, col: '#ffe8a0' }, [OBJ.HEARTSTONE]: { n: 'Biom-Herz', light: 6, col: '#fff3d0' },
  [OBJ.STAIR_UP]: { n: 'Treppe nach oben' }, [OBJ.STAIR_DN]: { n: 'Treppe nach unten' },
  [OBJ.SH_FIRE]: { n: 'Glutschrein', light: 8, col: '#f84' }, [OBJ.SH_WATER]: { n: 'Flutschrein', light: 8, col: '#6cf' }, [OBJ.SH_BOLT]: { n: 'Blitzschrein', light: 8, col: '#c8f' }, [OBJ.SH_NATURE]: { n: 'Moosschrein', light: 8, col: '#8f8' },
};
// ---------------------------------------------------------------- Landschafts-Deko (Bögen trees1/2, flora1/2, decor1/2), IDs ab 60100
// [Schlüssel, Name, Bogen, Zelle, Art (t Baum, f Pflanze, d Deko, D große Deko), Zusatz]
// Zusatz: dr Drops [[k,min,max]], l Licht, c Lichtfarbe, w begehbar
const L_ = (l, c) => ({ l, c });
const DL = [
  ['oak', 'Eiche', 'trees1', 0, 't', { dr: [[7, 3, 5], ['stick', 0, 2]] }], ['appleoak', 'Apfelbaum', 'trees1', 1, 't', { dr: [[7, 2, 4], ['apple', 1, 3]] }],
  ['birchT', 'Birke', 'trees1', 2, 't', { dr: [[6001, 3, 5]] }], ['cherryT', 'Kirschbaum', 'trees1', 3, 't', { dr: [[6002, 3, 5]] }],
  ['mapleR', 'Roter Ahorn', 'trees1', 4, 't', { dr: [[6000, 3, 5]] }], ['mapleO', 'Feuerahorn', 'trees1', 5, 't', { dr: [[6000, 3, 5]] }],
  ['mapleY', 'Goldahorn', 'trees1', 6, 't', { dr: [[6000, 3, 5]] }], ['wisteriaT', 'Glyzinie', 'trees1', 7, 't', { dr: [[6003, 3, 5]] }],
  ['willow', 'Trauerweide', 'trees1', 8, 't', { dr: [[7, 3, 5]] }], ['mysticT', 'Mondbaum', 'trees1', 9, 't', { dr: [[141, 3, 5]], ...L_(5, '#6ff') }],
  ['deadT', 'Toter Baum', 'trees1', 10, 't', { dr: [['stick', 2, 5]] }], ['firT', 'Tanne', 'trees1', 11, 't', { dr: [[250, 3, 5]] }],
  ['firSnow', 'Schneetanne', 'trees1', 12, 't', { dr: [[250, 3, 5]] }], ['larchT', 'Lärche', 'trees1', 13, 't', { dr: [[6017, 3, 5]] }],
  ['palmT', 'Kokospalme', 'trees1', 14, 't', { dr: [[414, 3, 5]] }], ['jungleT', 'Urwaldriese', 'trees1', 15, 't', { dr: [[682, 4, 6]] }],
  ['acaciaT', 'Schirmakazie', 'trees2', 0, 't', { dr: [[6004, 3, 5]] }], ['baobabT', 'Affenbrotbaum', 'trees2', 1, 't', { dr: [[6005, 4, 7]] }],
  ['shroomTR', 'Riesenfliegenpilz', 'trees2', 2, 't', { dr: [[135, 2, 4]] }], ['shroomTB', 'Leuchtriesenpilz', 'trees2', 3, 't', { dr: [[143, 2, 4]], ...L_(8, '#6cf') }],
  ['cactusT', 'Säulenkaktus', 'trees2', 4, 't', { dr: [[417, 1, 3], ['cactus_fruit', 0, 1]] }], ['berryBush', 'Beerenstrauch', 'trees2', 5, 'd', { dr: [['berries', 2, 4]], h: 0.6 }],
  ['flowerBush', 'Blütenstrauch', 'trees2', 6, 'd', { dr: [[114, 1, 2]], h: 0.6 }], ['youngTree', 'Jungbaum', 'trees2', 7, 'd', { dr: [['stick', 1, 3]], h: 0.6 }],
  ['stump', 'Baumstumpf', 'trees2', 8, 'd', { dr: [[7, 1, 2]] }], ['hollowLog', 'Hohler Stamm', 'trees2', 9, 'd', { dr: [[7, 2, 3]], loot: 1 }],
  ['bambooT', 'Bambus', 'trees2', 10, 'd', { dr: [[694, 2, 4]] }], ['amethystT', 'Amethystbaum', 'trees2', 11, 't', { dr: [[164, 1, 3]], ...L_(7, '#c8f') }],
  ['charredT', 'Glutbaum', 'trees2', 12, 't', { dr: [['coal', 1, 3]], ...L_(4, '#f84') }], ['coralT', 'Korallenbaum', 'trees2', 13, 't', { dr: [[666, 1, 3]] }],
  ['sketchT', 'Skizzenbaum', 'trees2', 14, 't', { dr: [[104, 1, 2]] }], ['lanternT', 'Laternenbaum', 'trees2', 15, 't', { dr: [[7, 2, 3], ['apple', 1, 2]], ...L_(9, '#fd8') }],
  ['poppy', 'Mohnblumen', 'flora1', 0, 'f', { dr: [[111, 1, 1]] }], ['dandelion', 'Löwenzahn', 'flora1', 1, 'f', { dr: [[110, 1, 1]] }],
  ['cornflower', 'Kornblumen', 'flora1', 2, 'f', { dr: [[112, 1, 1]] }], ['tulipP', 'Rosa Tulpen', 'flora1', 3, 'f', { dr: [[114, 1, 1]] }],
  ['tulipO', 'Orange Tulpen', 'flora1', 4, 'f', { dr: [[113, 1, 1]] }], ['daisy', 'Gänseblümchen', 'flora1', 5, 'f', { dr: [[110, 1, 1]] }],
  ['lavender', 'Lavendel', 'flora1', 6, 'f', { dr: [[489, 1, 1]] }], ['sunflower', 'Sonnenblumen', 'flora1', 7, 'f', { dr: [[118, 1, 1]] }],
  ['tallGrassF', 'Hohes Gras', 'flora1', 8, 'f', { dr: [['wheat', 0, 1]] }], ['fernF', 'Farn', 'flora1', 9, 'f', { dr: [[121, 1, 1]] }],
  ['clover', 'Klee', 'flora1', 10, 'f', { dr: [] }], ['brownShroom', 'Braune Pilze', 'flora1', 11, 'f', { dr: [[135, 1, 2]] }],
  ['redShroom', 'Fliegenpilze', 'flora1', 12, 'f', { dr: [[135, 1, 1]] }], ['glowShroomF', 'Leuchtpilze', 'flora1', 13, 'f', { dr: [[143, 1, 2]], ...L_(5, '#6cf') }],
  ['cattail', 'Rohrkolben', 'flora1', 14, 'f', { dr: [[132, 1, 1]] }], ['lotus', 'Seerose', 'flora1', 15, 'f', { dr: [[133, 1, 1]], water: 1 }],
  ['wheatF', 'Weizenfeld', 'flora2', 0, 'f', { dr: [['wheat', 1, 3]] }], ['carrotF', 'Möhrenbeet', 'flora2', 1, 'f', { dr: [['carrot', 1, 3]] }],
  ['pumpkinF', 'Kürbis', 'flora2', 2, 'f', { dr: [['pumpkin', 1, 1]], solid: 1 }], ['cabbage', 'Kohlkopf', 'flora2', 3, 'f', { dr: [['potato', 1, 2]] }],
  ['blueberry', 'Blaubeerstrauch', 'flora2', 4, 'f', { dr: [['berries', 1, 3]] }], ['roseBush', 'Rosenstrauch', 'flora2', 5, 'f', { dr: [[111, 1, 2]] }],
  ['hydrangea', 'Hortensien', 'flora2', 6, 'f', { dr: [[112, 1, 2]] }], ['snowdropF', 'Schneeglöckchen', 'flora2', 7, 'f', { dr: [[245, 1, 1]] }],
  ['iceGrassF', 'Frostgras', 'flora2', 8, 'f', { dr: [[242, 1, 1]] }], ['deadShrub', 'Dürrbusch', 'flora2', 9, 'f', { dr: [['stick', 1, 2]] }],
  ['tumbleweed', 'Steppenroller', 'flora2', 10, 'f', { dr: [['stick', 1, 1]] }], ['aloe', 'Aloe', 'flora2', 11, 'f', { dr: [[701, 1, 1]] }],
  ['shellsF', 'Muscheln', 'flora2', 12, 'f', { dr: [[666, 1, 2]] }], ['coralF', 'Koralle', 'flora2', 13, 'f', { dr: [[666, 1, 1]] }],
  ['glowMossF', 'Leuchtmoos', 'flora2', 14, 'f', { dr: [[155, 1, 1]], ...L_(4, '#8f8') }], ['caveCrystal', 'Höhlenkristall', 'flora2', 15, 'f', { dr: [[164, 1, 1]], ...L_(6, '#6ff'), solid: 1 }],
  ['boulder', 'Findling', 'decor1', 0, 'd', { dr: [[3, 2, 3]], h: 3 }], ['mossBoulder', 'Moosfels', 'decor1', 1, 'd', { dr: [[30, 2, 3]], h: 3 }],
  ['pebbles', 'Kiesel', 'decor1', 2, 'f', { dr: [[29, 1, 1]] }], ['steps', 'Trittsteine', 'decor1', 3, 'f', { dr: [[3, 1, 1]] }],
  ['stumpAxe', 'Hackklotz', 'decor1', 4, 'd', { dr: [[7, 1, 2], ['stick', 1, 2]] }], ['logF', 'Liegender Stamm', 'decor1', 5, 'd', { dr: [[7, 2, 3]] }],
  ['hay', 'Heuballen', 'decor1', 6, 'd', { dr: [['wheat', 3, 6]] }], ['scarecrow', 'Vogelscheuche', 'decor1', 7, 'd', { dr: [['pumpkin', 1, 1], ['stick', 1, 2]] }],
  ['cart', 'Handkarren', 'decor1', 8, 'D', { dr: [[9, 2, 4]], loot: 1 }], ['beehive', 'Bienenstock', 'decor1', 9, 'd', { dr: [['ow_bl_honey', 1, 2]] }],
  ['bones', 'Alte Knochen', 'decor1', 10, 'f', { dr: [[436, 1, 2]] }], ['stoneLantern', 'Steinlaterne', 'decor1', 11, 'd', { dr: [[3, 1, 2]], ...L_(9, '#fd8') }],
  ['bench', 'Holzbank', 'decor1', 12, 'd', { dr: [[9, 1, 2]] }], ['trough', 'Wassertrog', 'decor1', 13, 'd', { dr: [[9, 1, 2]] }],
  ['firewood', 'Holzstapel', 'decor1', 14, 'd', { dr: [[7, 2, 4]] }], ['plank', 'Steg', 'decor1', 15, 'f', { dr: [[9, 1, 2]] }],
  ['snowman', 'Schneemann', 'decor2', 0, 'd', { dr: [[159, 2, 3], ['carrot', 0, 1]] }], ['iceSpike', 'Eisdorn', 'decor2', 1, 'd', { dr: [[254, 1, 2]], ...L_(3, '#9df') }],
  ['iceBlock', 'Frosteis', 'decor2', 2, 'd', { dr: [[254, 1, 2]], ...L_(4, '#9df') }], ['snowRock', 'Schneefels', 'decor2', 3, 'd', { dr: [[3, 1, 2]], h: 3 }],
  ['sandArch', 'Sandsteinbogen', 'decor2', 4, 'D', { dr: [[406, 3, 5]], h: 4 }], ['skull', 'Tierschädel', 'decor2', 5, 'f', { dr: [[436, 1, 2]] }],
  ['rowboat', 'Ruderboot', 'decor2', 6, 'D', { dr: [[9, 3, 5]], loot: 1 }], ['anchor', 'Anker', 'decor2', 7, 'd', { dr: [['copper_ingot', 0, 1]] }],
  ['basaltPillar', 'Basaltsäule', 'decor2', 8, 'd', { dr: [[14, 2, 3]], h: 3 }], ['lavaVent', 'Glutschlot', 'decor2', 9, 'd', { dr: [[17, 1, 1]], ...L_(8, '#f84'), h: 3 }],
  ['obsidianShard', 'Obsidiansplitter', 'decor2', 10, 'd', { dr: [[23, 1, 1]], h: 4 }], ['runeCube', 'Schwebende Rune', 'decor2', 11, 'd', { dr: [['starshard', 0, 1]], ...L_(7, '#b6f') }],
  ['pinkCrystal', 'Rosenkristall', 'decor2', 12, 'd', { dr: [[164, 1, 2]], ...L_(6, '#f8f') }], ['paintSplash', 'Farbklecks', 'decor2', 13, 'f', { dr: [['dye_rainbow', 0, 1]] }],
  ['easel', 'Staffelei', 'decor2', 14, 'd', { dr: [[9, 1, 2]] }], ['shroomRing', 'Pilzring', 'decor2', 15, 'f', { dr: [[135, 1, 3]], ...L_(3, '#dff') }],
  // Weltgenerator 2.0: Riesen (128er-Zellen, 4 Felder hoch) – nur ans Ende anhängen, sonst verschieben sich gespeicherte IDs
  ['giantOak', 'Uralteiche', 'trees3', 0, 't', { dr: [[7, 7, 12], ['stick', 2, 4]], h: 4, giant: 1 }], ['mossGiant', 'Moosriese', 'trees3', 1, 't', { dr: [[7, 6, 10], [30, 1, 3]], h: 4, giant: 1 }],
  ['redwood', 'Mammutbaum', 'trees3', 2, 't', { dr: [[6017, 8, 14]], h: 4, giant: 1 }], ['kapok', 'Kapok-Riese', 'trees3', 3, 't', { dr: [[682, 7, 12]], h: 4, giant: 1 }],
  ['giantWillow', 'Riesenweide', 'trees3', 4, 't', { dr: [[7, 6, 10]], h: 4, giant: 1 }], ['giantShroom', 'Riesen-Purpurpilz', 'trees3', 5, 't', { dr: [[135, 3, 6]], h: 4, giant: 1, ...L_(4, '#c8f') }],
  ['deadGiant', 'Toter Riese', 'trees3', 6, 't', { dr: [['stick', 4, 8], [7, 2, 5]], h: 4, giant: 1 }], ['giantFir', 'Riesentanne', 'trees3', 7, 't', { dr: [[250, 7, 12]], h: 4, giant: 1 }],
  ['giantCherry', 'Großer Kirschbaum', 'trees3', 8, 't', { dr: [[6002, 6, 10]], h: 4, giant: 1 }], ['giantMaple', 'Großer Ahorn', 'trees3', 9, 't', { dr: [[6000, 6, 10]], h: 4, giant: 1 }],
  ['giantBirch', 'Hohe Birke', 'trees3', 10, 't', { dr: [[6001, 6, 10]], h: 4, giant: 1 }], ['giantBaobab', 'Riesen-Affenbrotbaum', 'trees3', 11, 't', { dr: [[6005, 8, 12]], h: 4, giant: 1 }],
  ['giantGlowShroom', 'Riesen-Leuchtpilz', 'trees3', 12, 't', { dr: [[143, 3, 6]], h: 4, giant: 1, ...L_(9, '#6cf') }], ['mysticGiant', 'Mondbaum-Riese', 'trees3', 13, 't', { dr: [[141, 6, 10]], h: 4, giant: 1, ...L_(7, '#6ff') }],
  ['giantAcacia', 'Große Schirmakazie', 'trees3', 14, 't', { dr: [[6004, 6, 10]], h: 4, giant: 1 }], ['giantLog', 'Hohler Riesenstamm', 'trees3', 15, 'D', { dr: [[7, 4, 8]], h: 2, loot: 1 }],
  // Wahrzeichen der Sondergebiete (wonders.js; 128er-Zellen, ~4 Felder breit) – Zelle 13 (halb gemalter Baum) bewusst ungenutzt
  ['giantRibs', 'Riesenrippen', 'wonders1', 0, 'D', { dr: [[31, 3, 6]], h: 3, giant: 1, sz: 1 }], ['giantSkull', 'Riesenschädel', 'wonders1', 1, 'D', { dr: [[31, 2, 4], [436, 2, 4]], h: 3, giant: 1, sz: 1 }],
  ['petriTrunk', 'Versteinerter Stamm', 'wonders1', 2, 'D', { dr: [[2, 4, 8]], h: 4, giant: 1, sz: 1 }], ['petriLog', 'Versteinerter Baumstamm', 'wonders1', 3, 'D', { dr: [[2, 3, 6]], h: 2, giant: 1, sz: 1 }],
  ['meteor', 'Glühender Meteorit', 'wonders1', 4, 'D', { dr: [['starshard', 1, 2], [23, 1, 3]], h: 3, giant: 1, sz: 0.9, ...L_(8, '#f84') }], ['amethystSpire', 'Amethystturm', 'wonders1', 5, 'D', { dr: [[18, 2, 4]], h: 4, giant: 1, sz: 1, ...L_(6, '#b6f') }],
  ['iceSpire', 'Eiskristallturm', 'wonders1', 6, 'D', { dr: [[254, 2, 4]], h: 4, giant: 1, sz: 1, ...L_(6, '#9df') }], ['starFragment', 'Sternsplitter', 'wonders1', 7, 'D', { dr: [['starshard', 1, 3]], h: 3, giant: 1, sz: 0.8, ...L_(9, '#fd8') }],
  ['ruinArch', 'Überwucherter Torbogen', 'wonders1', 8, 'D', { dr: [[147, 3, 5]], h: 4, giant: 1, sz: 1 }], ['stoneHead', 'Gestürztes Steinhaupt', 'wonders1', 9, 'D', { dr: [[2, 3, 6], [30, 1, 3]], h: 3, giant: 1, sz: 1 }],
  ['runeObelisk', 'Runen-Obelisk', 'wonders1', 10, 'D', { dr: [[2, 3, 5], ['starshard', 0, 1]], h: 4, giant: 1, sz: 1, ...L_(5, '#6ff') }], ['moonShrine', 'Mondschrein', 'wonders1', 11, 'D', { dr: [[2, 2, 4]], h: 3, giant: 1, sz: 1, ...L_(7, '#9cf') }],
  ['glowDome', 'Leuchtpilz-Hügel', 'wonders1', 12, 'D', { dr: [[143, 3, 6]], h: 3, giant: 1, sz: 1, ...L_(9, '#6cf') }], ['giantBrush', 'Riesenpinsel', 'wonders1', 14, 'D', { dr: [['dye_rainbow', 1, 2], [9, 2, 4]], h: 4, giant: 1, sz: 0.9 }],
  ['giantTail', 'Riesenschwanzwirbel', 'wonders1', 15, 'D', { dr: [[31, 2, 4]], h: 2, giant: 1, sz: 1 }],
  // Kulturen (Phase B, KI-Bögen civ1–3, 128er-Zellen): Möbel ~1 Feld (sz ≈ 0,35), Wahrzeichen 3–4 Felder (giant). walk = begehbar (Torbogen, Teleportfeld)
  ['paintStone', 'Malstein', 'civ1', 0, 'D', { dr: [[3, 1, 3], ['dye_rainbow', 0, 1]], h: 1.4, sz: 0.42 }], ['firePit', 'Feuerplatz mit Spieß', 'civ1', 1, 'D', { dr: [[3, 1, 2], ['stick', 1, 3]], h: 0.8, sz: 0.4, ...L_(9, '#ffa24a') }],
  ['tuskHut', 'Stoßzahn-Hütte', 'civ1', 2, 'D', { dr: [[7908, 2, 4], [31, 1, 3]], h: 3, giant: 1, sz: 0.8 }], ['furBed', 'Fellager', 'civ1', 3, 'D', { dr: [[7908, 1, 3]], h: 0.6, sz: 0.36 }],
  ['stoneTable', 'Steintisch', 'civ1', 4, 'D', { dr: [[3, 2, 3]], h: 0.9, sz: 0.34 }], ['hideRack', 'Häutegestell', 'civ1', 5, 'D', { dr: [[7908, 1, 2], ['stick', 1, 2]], h: 1.4, sz: 0.4 }],
  ['bearStone', 'Bärenstein', 'civ1', 6, 'D', { dr: [[3, 2, 4]], h: 2, sz: 0.58 }], ['flintBench', 'Werkstein', 'civ1', 7, 'D', { dr: [[3, 1, 2]], h: 0.9, sz: 0.34 }],
  ['shellFountain', 'Muschelbrunnen', 'civ1', 8, 'D', { dr: [[149, 3, 5]], h: 2, giant: 1, sz: 0.78 }], ['bronzeBowl', 'Bronze-Feuerschale', 'civ1', 9, 'D', { dr: [['copper_ingot', 1, 2]], h: 1.4, sz: 0.45, ...L_(10, '#ffb35a') }],
  ['laurelStatue', 'Lorbeerstatue', 'civ1', 10, 'D', { dr: [[149, 2, 4]], h: 2.4, sz: 0.64 }], ['amphoraRack', 'Amphorenregal', 'civ1', 11, 'D', { dr: [[6281, 1, 3], [9, 1, 2]], h: 1.4, sz: 0.42 }],
  ['marbleBench', 'Marmorbank', 'civ1', 12, 'D', { dr: [[149, 1, 2]], h: 0.8, sz: 0.36 }], ['scrollShelf', 'Schriftrollenregal', 'civ1', 13, 'D', { dr: [[9, 1, 2]], h: 1.4, sz: 0.42 }],
  ['olivePlanter', 'Olivenkübel', 'civ1', 14, 'D', { dr: [[6281, 1, 2], ['stick', 1, 2]], h: 1.6, sz: 0.47 }], ['roundTemple', 'Rundtempel', 'civ1', 15, 'D', { dr: [[149, 4, 8], [408, 2, 4]], h: 4, giant: 1, sz: 1 }],
  ['waterTower', 'Wasserturm', 'civ2', 0, 'D', { dr: [[9, 4, 8]], h: 4, giant: 1, sz: 1 }], ['windPump', 'Windpumpe', 'civ2', 1, 'D', { dr: [[9, 2, 4], ['copper_ingot', 0, 1]], h: 4, giant: 1, sz: 0.95 }],
  ['hitchTrough', 'Pferdetränke', 'civ2', 2, 'D', { dr: [[9, 1, 3]], h: 0.9, sz: 0.42 }], ['saloonCounter', 'Theke', 'civ2', 3, 'D', { dr: [[9, 2, 3]], h: 1.2, sz: 0.42 }],
  ['ironBed', 'Eisenbett', 'civ2', 4, 'D', { dr: [[104, 1, 2], ['copper_ingot', 0, 1]], h: 0.9, sz: 0.38 }], ['ironStove', 'Gussofen', 'civ2', 5, 'D', { dr: [['copper_ingot', 1, 2]], h: 1.6, sz: 0.45, ...L_(8, '#ff9a4a') }],
  ['wheelCrates', 'Wagenrad und Kisten', 'civ2', 6, 'D', { dr: [[9, 2, 4]], h: 1.2, sz: 0.4, loot: 1 }], ['postLantern', 'Pfostenlaterne', 'civ2', 7, 'D', { dr: [[9, 1, 2], [28, 0, 1]], h: 2, sz: 0.57, ...L_(10, '#ffd27a') }],
  ['lightPylon', 'Lichtsäule', 'civ2', 8, 'D', { dr: [[10702, 1, 2]], h: 2.2, sz: 0.64, ...L_(11, '#9fe8ff') }], ['holoTerminal', 'Holo-Terminal', 'civ2', 9, 'D', { dr: [[102, 1, 2], [858, 0, 1]], h: 1.4, sz: 0.43, ...L_(5, '#7fe0ff') }],
  ['sleepCapsule', 'Schlafkapsel', 'civ2', 10, 'D', { dr: [[10701, 1, 2], [102, 1, 1]], h: 1, sz: 0.41, ...L_(3, '#9fe8ff') }], ['glowTable', 'Leuchttisch', 'civ2', 11, 'D', { dr: [[10701, 1, 2]], h: 0.9, sz: 0.36, ...L_(4, '#9fe8ff') }],
  ['hydroTower', 'Pflanzenturm', 'civ2', 12, 'D', { dr: [[102, 1, 2], ['apple', 0, 2]], h: 2.2, sz: 0.64, ...L_(3, '#b8ffcf') }], ['helperBot', 'Helferroboter', 'civ2', 13, 'D', { dr: [['copper_ingot', 1, 2], [858, 0, 1]], h: 1.2, sz: 0.48, ...L_(3, '#9fe8ff') }],
  ['solarTree', 'Solarbaum', 'civ2', 14, 'D', { dr: [[10701, 2, 4], [102, 1, 3]], h: 3, giant: 1, sz: 0.8 }], ['teleportPad', 'Teleportfeld', 'civ2', 15, 'D', { dr: [[858, 1, 2]], h: 0.3, sz: 0.47, walk: 1, ...L_(8, '#8fe6ff') }],
  ['feltYurt', 'Filzzelt', 'civ3', 0, 'D', { dr: [[104, 3, 6], [9, 1, 3]], h: 3, giant: 1, sz: 0.85 }], ['feltLoom', 'Webstuhl', 'civ3', 1, 'D', { dr: [[9, 1, 3], [104, 1, 2]], h: 1.5, sz: 0.42 }],
  ['ribbonPole', 'Bänderpfahl', 'civ3', 2, 'D', { dr: [[9, 1, 2], [212, 0, 1]], h: 2.4, sz: 0.6 }], ['teaTable', 'Teetisch mit Kissen', 'civ3', 3, 'D', { dr: [[9, 1, 2], [212, 0, 1]], h: 0.6, sz: 0.38 }],
  ['cauldronTripod', 'Kessel am Dreibein', 'civ3', 4, 'D', { dr: [['copper_ingot', 0, 1], ['stick', 1, 2]], h: 1.2, sz: 0.37, ...L_(6, '#ffa24a') }], ['saddleStand', 'Sattelbock', 'civ3', 5, 'D', { dr: [[9, 1, 2], [7908, 0, 1]], h: 1.2, sz: 0.35 }],
  ['feltChest', 'Filztruhe', 'civ3', 6, 'D', { dr: [[9, 1, 2], [104, 1, 1]], h: 0.9, sz: 0.33, loot: 1 }],
  ['gateTower', 'Torburg', 'civ3', 8, 'D', { dr: [[3, 4, 8], [9, 2, 4]], h: 4, giant: 1, sz: 1.05, walk: 1 }], ['marketStall', 'Marktstand', 'civ3', 9, 'D', { dr: [[9, 2, 3], [104, 1, 2]], h: 1.8, sz: 0.6 }],
  ['anvilM', 'Amboss', 'civ3', 10, 'D', { dr: [['copper_ingot', 1, 3]], h: 1, sz: 0.39 }], ['canopyBed', 'Himmelbett', 'civ3', 11, 'D', { dr: [[9, 1, 3], [104, 1, 2]], h: 1.6, sz: 0.42 }],
  ['tavernTable', 'Tavernentisch', 'civ3', 12, 'D', { dr: [[9, 2, 3]], h: 0.9, sz: 0.41 }], ['bookshelfM', 'Bücherregal mit Kerze', 'civ3', 13, 'D', { dr: [[9, 1, 3]], h: 1.6, sz: 0.4, ...L_(4, '#ffd27a') }],
  ['roofedWell', 'Brunnen mit Dach', 'civ3', 14, 'D', { dr: [[3, 2, 4], [9, 1, 3]], h: 2.4, giant: 1, sz: 0.85 }], ['streetLantern', 'Straßenlaterne', 'civ3', 15, 'D', { dr: [['copper_ingot', 0, 1], [28, 0, 1]], h: 2, sz: 0.58, ...L_(11, '#ffd27a') }],
];
export const DECO = {}, DECOKIND = {};
DL.forEach(([k, n, sh, cell, kind, o], i) => {
  const id = 60100 + i; DECO[k] = id; DECOKIND[id] = kind; PROPCELL[id] = [sh, cell];
  OBJINFO[id] = { n, deco: kind, tree: kind === 't', walk: o.walk || (kind === 'f' && !o.solid) ? 1 : 0, h: o.h ?? (kind === 't' ? 2.5 : kind === 'f' ? 0.15 : 1.2), dr: o.dr, loot: o.loot,
    light: o.l, col: o.c, water: o.water, sz: o.sz ?? (kind === 't' ? 1 : kind === 'f' ? 0.44 : kind === 'D' ? 0.82 : 0.62), mc: kind === 't' ? '#2f6b3a' : kind === 'f' ? null : '#9a96a4', giant: o.giant };
});
// Leuchtende Landschaft: [Stärke, Farbe] – farbiges Licht in Höhlen, Mystik und bei Nacht
for (const [k, l, c] of [['glowShroomF', 4, '#6fe6ff'], ['glowMossF', 2, '#8dffb0'], ['caveCrystal', 4, '#c49cff'], ['pinkCrystal', 5, '#ff8fd0'], ['shroomTB', 6, '#5fd8ff'],
  ['shroomTR', 3, '#ff9a6a'], ['amethystT', 6, '#b58cff'], ['lanternT', 7, '#ffd27a'], ['lavaVent', 6, '#ff7a2a'], ['stoneLantern', 6, '#ffcf7a'], ['runeCube', 4, '#7ff0ff'], ['mysticT', 3, '#7ffff0'], ['obsidianShard', 2, '#c07aff']])
  if (DECO[k]) { OBJINFO[DECO[k]].light = l; OBJINFO[DECO[k]].col = c; }
export const OBJLIST = Object.values(OBJ);

export const block = id => DB.B.get(id);
export const isObj = id => id >= 60000;
export const objInfo = id => OBJINFO[id];
export function name(k) {
  k = K(k);
  if (isObj(k)) return OBJINFO[k]?.n || 'Objekt';
  const i = DB.I.get(String(k)), b = DB.B.get(k); if (!b) return i ? i.n : String(k);
  if (!DUPN) dupNames(); const s = DUPN.get(k), n = i ? i.n : b.n; return s && n === b.n ? n + ' · ' + s : n;
}
// Gleichnamige Block-Varianten (z. B. 26 × „Bildtafel“) bekommen eine Nummer, damit Listen eindeutig sind
let DUPN = null;
function dupNames() { DUPN = new Map(); const by = new Map(); for (const [id, b] of DB.B) { if (!b?.n) continue; (by.get(b.n) || by.set(b.n, []).get(b.n)).push(id); } for (const ids of by.values()) if (ids.length > 1) ids.sort((a, b) => a - b).forEach((id, i) => { if (i) DUPN.set(id, 'Teil ' + (i + 1)); }); } // der erste behält den schlichten Namen
export const stackOf = k => { const i = DB.I.get(String(K(k))); if (DB.tool[k] || DB.eqw[k]) return 1; return i?.sx || 64; };
export const itemInfo = k => DB.I.get(String(K(k)));
export const RARITY = [['Gewöhnlich', '#d8d2c4'], ['Ungewöhnlich', '#7fd46a'], ['Selten', '#5fb0ff'], ['Episch', '#c38cff'], ['Legendär', '#ffb53a'], ['Relikt', '#ff7a6a']];

// Block-Eigenschaften für die 2D-Welt
export function bprop(id) {
  if (!id) return null;
  if (isObj(id)) return { obj: 1, ...OBJINFO[id] };
  return DB.B.get(id);
}
export const isSolid = id => { if (!id) return false; if (isObj(id)) return !OBJINFO[id]?.walk; const b = DB.B.get(id); return !!b && !b.ns && !b.fl && !b.door; };
export const isFluid = id => !!DB.B.get(id)?.fl;
export const lightOf = id => { if (!id) return 0; if (isObj(id)) return OBJINFO[id]?.light || 0; const e = DB.B.get(id)?.em; return e ? Math.max(e[0] || 0, e[1] || 0) : 0; };
export const lightCol = id => { if (isObj(id)) return OBJINFO[id]?.col || '#ffd98a'; const e = DB.B.get(id)?.em; return e && (e[1] || 0) > (e[0] || 0) ? '#9fd8ff' : '#ffcf7a'; };

export async function loadData(onp) {
  const [d, x] = await Promise.all([
    fetch('data/bc_data.json').then(r => r.json()),
    fetch('data/bc_extra.json').then(r => r.json()),
  ]);
  onp?.(0.3);
  for (const b of d.blocks) DB.B.set(b.id, b);
  for (const i of d.items) DB.I.set(String(i.k), i);
  Object.assign(DB.tool, d.TOOL); Object.assign(DB.food, d.FOOD); Object.assign(DB.eqw, d.EQW);
  Object.assign(DB.smelt, d.SMELT); Object.assign(DB.fuel, d.FUEL); Object.assign(DB.loot, d.LOOT);
  DB.cookT = d.COOKT || 5; DB.prg = d.PRG; DB.cats = d.CATS; DB.icon = x.ICON; DB.iconCols = x.ICONCOLS;
  DB.ids = { table: d.TABLE, chest: d.CHEST, furnace: d.FURN, saw: d.SAWL, loom: x.LOOMBLOCK, torch: d.TORCH, water: d.WATER, lava: d.LAVA };
  // Rezepte vereinheitlichen: {o, n, ing:[{alts:[k…], n}], st: 'hand'|'table'|'saw'|'loom'}
  const R = [];
  const norm = a => a.map(K);
  for (const r of d.RECIPES) {
    const ing = [];
    if (r.p) {
      const cnt = {};
      for (const row of r.p) for (const ch of row) if (ch !== '.' && ch !== ' ') cnt[ch] = (cnt[ch] || 0) + 1;
      for (const ch in cnt) ing.push({ alts: norm(r.m[ch] || []), n: cnt[ch] });
    } else if (r.s) {
      const m = new Map();
      for (const alts of r.s) { const key = alts.join(','); const e = m.get(key); if (e) e.n++; else m.set(key, { alts: norm(alts), n: 1 }); }
      ing.push(...m.values());
    }
    const o = K(r.o);
    if (ing.some(g => g.alts.includes(o) && (DB.tool[o] || DB.eqw[o]))) continue; // Reparatur-Rezepte → eigenes System
    if (!ing.length) continue;
    R.push({ o, n: r.n || 1, ing, st: (r.fit || 3) <= 2 ? 'hand' : 'table' });
  }
  for (const q of d.SAW || []) if (q.i) R.push({ o: K(q.o), n: q.n || 1, ing: q.i.map(([k, n]) => ({ alts: [K(k)], n })), st: 'saw' });
  for (const q of x.LOOMREC || []) if (q.i) R.push({ o: K(q.o), n: q.n || 1, ing: q.i.map(([k, n]) => ({ alts: [K(k)], n })), st: 'loom' });
  R.forEach((r, i) => (r.id = i));
  DB.recipes = R;
  onp?.(0.5);
  return DB;
}
export const STATION = { hand: 'Rucksack', table: 'Werkbank', saw: 'Sägewerk', loom: 'Webstuhl', furnace: 'Ofen' };

// Abbau wie BlockCraft: Zeit = Härte × (1,5 | 5) / Tempo; Drop nur mit passender Werkzeug-Stufe
export function digInfo(id, k) {
  if (isObj(id)) { const o = OBJINFO[id]; return { time: o?.h ? o.h * 0.6 : 99, ok: !!o?.h, right: true }; }
  const d = DB.B.get(id); if (!d) return { time: 99, ok: false };
  const T = DB.tool[k], right = !!(T && d.t && T.tp === d.t), ok = !d.r || (d.r !== true && right && T.tier >= d.r);
  let sp = right ? T.sp : 1; if (T && T.tp === 'sword' && d.s === 'l') sp = 1.5;
  if (d.h >= 50 || d.r === 9) return { time: 1e9, ok: false, right };
  return { time: Math.max(0.12, (d.h * (ok ? 1.5 : 5)) / sp), ok, right };
}
// Was fällt beim Abbauen heraus
export function dropsOf(id) {
  if (isObj(id)) { const o = OBJINFO[id]; return o?.drop ? [[o.drop, 1]] : []; }
  const d = DB.B.get(id); if (!d) return [];
  if (d.d === -1) return [];
  return [[d.d !== undefined ? K(d.d) : id, 1]];
}
export function iconPos(k) { const i = DB.icon[String(K(k))]; if (i === undefined) return null; return [(i % DB.iconCols) * 32, Math.floor(i / DB.iconCols) * 32]; }
