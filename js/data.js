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
  // Akt III (12.12.2026, tools/akt3_konzept.html, 128er-Zellen): Kultfestung (a3_kult) und Welt & Schlachtfeld (a3_welt). Bodenbilder = begehbar (walk)
  ['a3Banner', 'Kultbanner', 'a3_kult', 0, 'D', { dr: [[104, 1, 2]], h: 2.4, sz: 0.5 }], ['a3Cauldron', 'Tintenkessel', 'a3_kult', 1, 'D', { dr: [['copper_ingot', 0, 2]], h: 1, sz: 0.44 }],
  ['a3Circle', 'Ritualkreis', 'a3_kult', 2, 'D', { dr: [], h: 0.1, sz: 0.9, walk: 1, ...L_(5, '#b06cff') }], ['a3Masks', 'Maskengestell', 'a3_kult', 3, 'D', { dr: [[9, 1, 2]], h: 1.6, sz: 0.44 }],
  ['a3Cage', 'Käfig', 'a3_kult', 4, 'D', { dr: [['copper_ingot', 1, 2]], h: 1.6, sz: 0.46 }], ['a3Throne', 'Thron des Propheten', 'a3_kult', 5, 'D', { dr: [[3, 2, 4]], h: 2.2, sz: 0.62 }],
  ['a3Jars', 'Gestohlene Farben', 'a3_kult', 6, 'D', { dr: [['dye_rainbow', 1, 2]], h: 1.2, sz: 0.42, ...L_(5, '#ffe07a') }], ['a3Obelisk', 'Schwarzer Obelisk', 'a3_kult', 7, 'D', { dr: [[23, 1, 3]], h: 3, sz: 0.6, ...L_(4, '#b06cff') }],
  ['a3Tent', 'Kultzelt', 'a3_kult', 8, 'D', { dr: [[104, 2, 4]], h: 2.4, giant: 1, sz: 0.72 }], ['a3Palisade', 'Palisade', 'a3_kult', 9, 'D', { dr: [[9, 1, 3]], h: 1.6, sz: 0.48 }],
  ['a3Brazier', 'Violettes Feuerbecken', 'a3_kult', 10, 'D', { dr: [['copper_ingot', 0, 1]], h: 1.4, sz: 0.42, ...L_(9, '#b06cff') }], ['a3Siphon', 'Farbpumpe', 'a3_kult', 11, 'D', { dr: [['copper_ingot', 1, 3], ['dye_rainbow', 0, 1]], h: 1.6, sz: 0.5, ...L_(4, '#ffd27a') }],
  ['a3Bench', 'Gebetsbank', 'a3_kult', 12, 'D', { dr: [[3, 1, 2]], h: 0.8, sz: 0.4 }], ['a3Lectern', 'Lesepult des Propheten', 'a3_kult', 13, 'D', { dr: [[3, 1, 2]], h: 1.4, sz: 0.4 }],
  ['a3Ink', 'Tintenpfütze', 'a3_kult', 14, 'D', { dr: [], h: 0.1, sz: 0.5, walk: 1 }], ['a3Crystal', 'Ausgesaugter Herzkristall', 'a3_kult', 15, 'D', { dr: [[3, 1, 2]], h: 1.8, sz: 0.48 }],
  ['a3Wanted', 'Steckbrief-Brett', 'a3_welt', 0, 'D', { dr: [[9, 1, 2]], h: 1.6, sz: 0.5 }], ['a3Gate', 'Vernageltes Tor', 'a3_welt', 1, 'D', { dr: [[9, 2, 3]], h: 2, sz: 0.58 }],
  ['a3Statue', 'Übermalte Statue', 'a3_welt', 2, 'D', { dr: [[3, 1, 3]], h: 2.2, sz: 0.56 }], ['a3Tree', 'Übermalter Baum', 'a3_welt', 3, 'D', { dr: [[7, 1, 2]], h: 2.4, sz: 0.6 }],
  ['a3Stroke', 'Schwarzer Pinselstrich', 'a3_welt', 4, 'D', { dr: [], h: 0.1, sz: 0.7, walk: 1 }], ['a3Flowers', 'Graues Blumenbeet', 'a3_welt', 5, 'D', { dr: [[3, 1, 1]], h: 0.6, sz: 0.44 }],
  ['a3Stall', 'Geschlossener Marktstand', 'a3_welt', 6, 'D', { dr: [[9, 1, 3]], h: 1.6, sz: 0.52 }], ['a3Easel', 'Staffelei des Malers', 'a3_welt', 7, 'D', { dr: [[9, 1, 2], ['dye_rainbow', 0, 1]], h: 1.6, sz: 0.46 }],
  ['a3Ribs', 'Götterrippen', 'a3_welt', 8, 'D', { dr: [[31, 2, 4]], h: 2.4, giant: 1, sz: 0.86 }], ['a3Skull', 'Götterschädel', 'a3_welt', 9, 'D', { dr: [[31, 2, 4]], h: 2, giant: 1, sz: 0.86 }],
  ['a3Salt', 'Salzkruste', 'a3_welt', 10, 'D', { dr: [], h: 0.1, sz: 0.7, walk: 1 }], ['a3LavaWave', 'Erstarrte Lavawelle', 'a3_welt', 11, 'D', { dr: [[14, 2, 3]], h: 2, sz: 0.66, ...L_(5, '#ff7a2a') }],
  ['a3Spear', 'Bruchstück des Feuerspeers', 'a3_welt', 12, 'D', { dr: [['ruby', 0, 1]], h: 2.2, sz: 0.6, ...L_(4, '#ff7a2a') }], ['a3Trident', 'Bruchstück des Dreizacks', 'a3_welt', 13, 'D', { dr: [['aq_sapphire', 0, 1]], h: 2.2, sz: 0.6, ...L_(4, '#6fb8ff') }],
  ['a3Puddle', 'Salzpfütze', 'a3_welt', 14, 'D', { dr: [], h: 0.1, sz: 0.56, walk: 1 }], ['a3Ember', 'Glutspalte', 'a3_welt', 15, 'D', { dr: [], h: 0.1, sz: 0.56, walk: 1, ...L_(6, '#ff7a2a') }],
  // Gefährten-Geschichten (13.12.2026, tools/spielzeit_kunst.html, sp_gef, 128er-Zellen): Waisenhaus, Uferweiler, Bertolts Pfeifen, Ferns Dorf
  ['spBunk', 'Waisenhaus-Bett', 'sp_gef', 0, 'D', { dr: [[9, 1, 3]], h: 1.4, sz: 0.48 }], ['spNameBoard', 'Namensbrett', 'sp_gef', 1, 'D', { dr: [[9, 1, 2]], h: 1.6, sz: 0.46 }],
  ['spWreck', 'Bootswrack', 'sp_gef', 2, 'D', { dr: [[9, 2, 4], [104, 0, 1]], h: 1.8, giant: 1, sz: 0.74 }], ['spJacket', 'Kinderjacke am Pfahl', 'sp_gef', 3, 'D', { dr: [[9, 1, 1], [104, 0, 1]], h: 2, sz: 0.5 }],
  ['spPipeChimney', 'Orgelpfeife als Schornstein', 'sp_gef', 4, 'D', { dr: [[3, 1, 3], ['copper_ingot', 0, 1]], h: 2.2, sz: 0.56 }], ['spPipeDrain', 'Orgelpfeife als Fallrohr', 'sp_gef', 5, 'D', { dr: [[9, 1, 2], ['copper_ingot', 0, 1]], h: 1.8, sz: 0.48 }],
  ['spPipeVase', 'Orgelpfeife als Vase', 'sp_gef', 6, 'D', { dr: [['copper_ingot', 0, 1]], h: 1.6, sz: 0.42 }], ['spPipeBellows', 'Orgelpfeife am Blasebalg', 'sp_gef', 7, 'D', { dr: [[9, 1, 2], ['copper_ingot', 0, 1]], h: 1.6, sz: 0.52 }],
  ['spPipeScare', 'Vogelscheuche mit Orgelpfeife', 'sp_gef', 8, 'D', { dr: [[9, 1, 2], ['copper_ingot', 0, 1]], h: 2, sz: 0.52 }], ['spMedChest', 'Medizinkiste', 'sp_gef', 9, 'D', { dr: [[9, 1, 2]], h: 1, sz: 0.42 }],
  ['spCradle', 'Leere Wiege', 'sp_gef', 10, 'D', { dr: [[9, 1, 2]], h: 1, sz: 0.42 }], ['spNotchTree', 'Kerbenbaum', 'sp_gef', 11, 'D', { dr: [[7, 2, 4]], h: 3, giant: 1, sz: 0.8 }],
  ['spShoes', 'Stehengelassene Schuhe', 'sp_gef', 12, 'D', { dr: [[104, 0, 1]], h: 0.5, sz: 0.38 }], ['spLetters', 'Briefe vor der Tür', 'sp_gef', 13, 'D', { dr: [[9, 1, 2]], h: 2, sz: 0.5 }],
  ['spLogBench', 'Baumstamm-Bank', 'sp_gef', 14, 'D', { dr: [[7, 1, 3]], h: 0.8, sz: 0.5 }], ['spPot', 'Kochtopf über dem Feuer', 'sp_gef', 15, 'D', { dr: [['copper_ingot', 0, 1]], h: 1.4, sz: 0.48, ...L_(6, '#ffa24a') }],
  // Kultfestung als Dungeon (13.12.2026, Paket 6, tools/spielzeit_kunst.html, sp_fest, 128er-Zellen): Mauerring oben, Götterskelett unten (js/festung.js)
  ['fsBoneWall', 'Knochenwand', 'sp_fest', 0, 'D', { dr: [[31, 1, 2]], h: 1.8, sz: 0.56 }], ['fsRibArch', 'Rippenbogen', 'sp_fest', 1, 'D', { dr: [[31, 2, 3]], h: 2.8, giant: 1, sz: 0.9, walk: 1 }],
  ['fsSkullGate', 'Schädeltor', 'sp_fest', 2, 'D', { dr: [[31, 2, 4]], h: 3, giant: 1, sz: 1, walk: 1, ...L_(4, '#ff8a3a') }], ['fsSpineStair', 'Wirbeltreppe', 'sp_fest', 3, 'D', { dr: [], h: 1.4, sz: 0.7 }],
  ['fsAsh', 'Aschenboden', 'sp_fest', 4, 'D', { dr: [], h: 0.1, sz: 0.7, walk: 1 }], ['fsPumpOn', 'Farbpumpe', 'sp_fest', 5, 'D', { dr: [], h: 2, sz: 0.66, ...L_(5, '#ffd27a') }],
  ['fsPumpOff', 'Sabotierte Farbpumpe', 'sp_fest', 6, 'D', { dr: [], h: 1.8, sz: 0.66 }], ['fsValve', 'Ventilrad', 'sp_fest', 7, 'D', { dr: [], h: 1.3, sz: 0.48 }],
  ['fsPipe', 'Rohrkreuzung', 'sp_fest', 8, 'D', { dr: [], h: 1, sz: 0.5 }], ['fsGutter', 'Farbrinne', 'sp_fest', 9, 'D', { dr: [], h: 0.1, sz: 0.62, walk: 1, ...L_(2, '#ffe07a') }],
  ['fsCell', 'Zelle', 'sp_fest', 10, 'D', { dr: [], h: 2, sz: 0.64 }], ['fsChains', 'Ketten an der Wand', 'sp_fest', 11, 'D', { dr: [], h: 2, sz: 0.58 }],
  ['fsInkPillar', 'Tintensäule', 'sp_fest', 12, 'D', { dr: [], h: 2.4, sz: 0.58, ...L_(6, '#b06cff') }], ['fsWatchTower', 'Wachturm', 'sp_fest', 13, 'D', { dr: [], h: 3.6, giant: 1, sz: 0.96 }],
  ['fsBannerWall', 'Mauer mit Banner', 'sp_fest', 14, 'D', { dr: [], h: 2.4, sz: 0.68 }], ['fsPortcullis', 'Fallgitter', 'sp_fest', 15, 'D', { dr: [], h: 2.4, sz: 0.66 }],
  // Spielbare Rückblenden (13.12.2026, Paket 1, sp_rueck, 128er-Zellen): nur auf der Erinnerungsebene 104 (js/rueckblende.js)
  ['rbFireGod', 'Der Heiße', 'sp_rueck', 0, 'D', { dr: [], h: 3.4, giant: 1, sz: 1.1, ...L_(7, '#ff8a3a') }], ['rbFireFall', 'Der Heiße, fallend', 'sp_rueck', 1, 'D', { dr: [], h: 3, giant: 1, sz: 1.1 }],
  ['rbWaterGod', 'Der Kühle', 'sp_rueck', 2, 'D', { dr: [], h: 3.4, giant: 1, sz: 1.1, ...L_(7, '#6cc8ff') }], ['rbWaterFall', 'Der Kühle, fallend', 'sp_rueck', 3, 'D', { dr: [], h: 3, giant: 1, sz: 1.1 }],
  ['rbBlack', 'Das Schwarz', 'sp_rueck', 4, 'D', { dr: [], h: 0.8, sz: 0.5 }], ['rbWave', 'Die schwarze Welle', 'sp_rueck', 5, 'D', { dr: [], h: 3.2, giant: 1, sz: 1.2 }],
  ['rbHand', 'Die Hand des Fremden', 'sp_rueck', 6, 'D', { dr: [], h: 2.6, giant: 1, sz: 0.9 }], ['rbWallW', 'Wand aus Wasser', 'sp_rueck', 7, 'D', { dr: [], h: 2, sz: 0.62, ...L_(3, '#6cc8ff') }],
  ['rbWallF', 'Wand aus Feuer', 'sp_rueck', 8, 'D', { dr: [], h: 2, sz: 0.62, ...L_(5, '#ff8a3a') }], ['rbSeed', 'Keim', 'sp_rueck', 9, 'D', { dr: [], h: 0.7, sz: 0.46 }],
  ['rbYoung', 'Junger Baum', 'sp_rueck', 10, 'D', { dr: [], h: 2.2, sz: 0.72 }], ['rbTree', 'Der erste Baum', 'sp_rueck', 11, 'D', { dr: [], h: 3.6, giant: 1, sz: 1.15 }],
  ['rbBucket', 'Farbeimer', 'sp_rueck', 12, 'D', { dr: [], h: 1, sz: 0.48 }], ['rbWiped', 'Weggewischt', 'sp_rueck', 13, 'D', { dr: [], h: 2.4, sz: 0.7 }],
  ['rbStrokeW', 'Wasserstrich', 'sp_rueck', 14, 'D', { dr: [], h: 0.1, sz: 0.56, walk: 1 }], ['rbStrokeF', 'Feuerstrich', 'sp_rueck', 15, 'D', { dr: [], h: 0.1, sz: 0.56, walk: 1, ...L_(2, '#ff8a3a') }],
  // Musterbogen Gestaltung (17.12.2026, ChatGPT-Bögen, 64er-Zellen): Umgebung der Herz-Höfe (mg_herz1/2) und zugewachsene Rätselplätze (mg_raetsel)
  ['hzFlowerBush', 'Blütenkugel', 'mg_herz1', 0, 'd', { dr: [[114, 1, 2]], h: 0.8 }], ['hzHedge', 'Hecke', 'mg_herz1', 1, 'd', { dr: [['stick', 1, 2]], h: 1 }],
  ['hzStep', 'Trittstein', 'mg_herz1', 2, 'd', { dr: [[3, 1, 1]], h: 0.1, walk: 1, sz: 0.5 }], ['hzSteps', 'Trittsteine', 'mg_herz1', 3, 'd', { dr: [[3, 1, 1]], h: 0.1, walk: 1, sz: 0.56 }],
  ['hzBoardwalk', 'Bohlensteg', 'mg_herz1', 4, 'd', { dr: [[9, 1, 2]], h: 0.3, walk: 1, sz: 0.66 }], ['hzLily', 'Seerosenblätter', 'mg_herz1', 5, 'f', { dr: [[133, 1, 1]], water: 1, sz: 0.56 }],
  ['hzReeds', 'Schilf', 'mg_herz1', 6, 'f', { dr: [[132, 1, 1]], sz: 0.56 }], ['hzStilt', 'Stegpfahl', 'mg_herz1', 7, 'd', { dr: [[7, 1, 1]], h: 1.2 }],
  ['hzSeat', 'Steinrang', 'mg_herz1', 8, 'd', { dr: [[149, 1, 2]], h: 0.8 }], ['hzPalm', 'Dattelpalme', 'mg_herz1', 9, 't', { dr: [[414, 2, 4]], sz: 0.9 }],
  ['hzCactus', 'Blühender Kaktus', 'mg_herz1', 10, 'd', { dr: [[417, 1, 2]], h: 1.4 }], ['hzPillarStump', 'Säulenstumpf', 'mg_herz1', 11, 'd', { dr: [[149, 1, 2]], h: 1.6 }],
  ['hzStairs', 'Sandsteinstufen', 'mg_herz1', 12, 'd', { dr: [[149, 1, 2]], h: 0.8 }], ['hzFireBowl', 'Feuerschale', 'mg_herz1', 13, 'd', { dr: [[149, 1, 1]], h: 1.4, ...L_(9, '#ffa24a') }],
  ['hzAmphora', 'Amphore im Sand', 'mg_herz1', 14, 'd', { dr: [[6281, 0, 1]], h: 1 }], ['hzDryGrass', 'Dürrgras', 'mg_herz1', 15, 'f', { dr: [['stick', 0, 1]] }],
  ['hzIce', 'Eisfläche', 'mg_herz2', 0, 'd', { dr: [], h: 0.1, walk: 1, sz: 0.66 }], ['hzIceArch', 'Eisbogen', 'mg_herz2', 1, 'D', { dr: [[254, 1, 2]], h: 1.6, walk: 1, sz: 0.72 }],
  ['hzDrift', 'Schneewehe', 'mg_herz2', 2, 'd', { dr: [[242, 1, 2]], h: 0.6 }], ['hzIcePillar', 'Eissäule', 'mg_herz2', 3, 'd', { dr: [[254, 1, 2]], h: 2, ...L_(4, '#9df') }],
  ['hzBerryShrub', 'Winterbeeren', 'mg_herz2', 4, 'd', { dr: [['berries', 1, 2]], h: 0.7 }], ['hzIceRock', 'Eiszapfenfels', 'mg_herz2', 5, 'd', { dr: [[3, 1, 2]], h: 1.2 }],
  ['hzShells', 'Muschelhaufen', 'mg_herz2', 6, 'f', { dr: [[666, 1, 2]] }], ['hzDriftwood', 'Treibholz', 'mg_herz2', 7, 'd', { dr: [[7, 1, 2]], h: 0.6 }],
  ['hzTidePool', 'Gezeitenbecken', 'mg_herz2', 8, 'd', { dr: [[666, 0, 1]], h: 0.2, sz: 0.66 }], ['hzShellPost', 'Muschelpfahl', 'mg_herz2', 9, 'd', { dr: [[7, 1, 1], [666, 0, 1]], h: 1.6 }],
  ['hzMenhir', 'Runenmenhir', 'mg_herz2', 10, 'd', { dr: [[3, 1, 3]], h: 2.2, ...L_(5, '#6ff') }], ['hzShroomR', 'Riesenpilz', 'mg_herz2', 11, 'd', { dr: [[135, 1, 3]], h: 1.8 }],
  ['hzShroomB', 'Großer Leuchtpilz', 'mg_herz2', 12, 'd', { dr: [[143, 1, 3]], h: 1.8, ...L_(7, '#9af') }], ['hzRuneStone', 'Runenstein', 'mg_herz2', 13, 'd', { dr: [[3, 1, 2]], h: 0.8, ...L_(5, '#6ff') }],
  ['hzMoss', 'Leuchtmooshügel', 'mg_herz2', 14, 'f', { dr: [[155, 1, 1]], ...L_(3, '#6ff') }], ['hzShroomsB', 'Leuchtpilzgruppe', 'mg_herz2', 15, 'f', { dr: [[143, 1, 1]], ...L_(4, '#9af') }],
  ['rzSlab1', 'Alte Steinplatte', 'mg_raetsel', 0, 'd', { dr: [[30, 1, 1]], h: 0.1, walk: 1, sz: 0.62 }], ['rzSlab2', 'Alte Steinplatte', 'mg_raetsel', 1, 'd', { dr: [[30, 1, 1]], h: 0.1, walk: 1, sz: 0.62 }],
  ['rzSlab3', 'Alte Steinplatte', 'mg_raetsel', 2, 'd', { dr: [[30, 1, 1]], h: 0.1, walk: 1, sz: 0.62 }], ['rzSlab4', 'Alte Steinplatte', 'mg_raetsel', 3, 'd', { dr: [[30, 1, 1]], h: 0.1, walk: 1, sz: 0.62 }],
  ['rzClover', 'Kleeteppich', 'mg_raetsel', 4, 'f', { dr: [] }], ['rzCloverF', 'Blühender Klee', 'mg_raetsel', 5, 'f', { dr: [] }],
  ['rzGrass', 'Dichtes Gras', 'mg_raetsel', 6, 'f', { dr: [['wheat', 0, 1]] }], ['rzGrass2', 'Gras mit Ähren', 'mg_raetsel', 7, 'f', { dr: [['wheat', 0, 1]] }],
  ['rzDaisy', 'Margeriten', 'mg_raetsel', 8, 'f', { dr: [[110, 1, 1]] }], ['rzButtercup', 'Hahnenfuß', 'mg_raetsel', 9, 'f', { dr: [[110, 1, 1]] }],
  ['rzMix', 'Kornblumen und Mohn', 'mg_raetsel', 10, 'f', { dr: [[112, 1, 1], [111, 0, 1]] }], ['rzShrooms', 'Braune Pilzgruppe', 'mg_raetsel', 11, 'f', { dr: [[135, 1, 2]] }],
  ['rzAmanita', 'Fliegenpilz', 'mg_raetsel', 12, 'f', { dr: [[135, 1, 1]] }], ['rzFern', 'Wurmfarn', 'mg_raetsel', 13, 'f', { dr: [[121, 1, 1]] }],
  ['rzBoulder', 'Moosstein', 'mg_raetsel', 14, 'd', { dr: [[30, 1, 2]], h: 1 }], ['rzIvySlab', 'Efeubewachsene Platte', 'mg_raetsel', 15, 'd', { dr: [[30, 1, 2]], h: 0.6 }],
  // Wasserreich 2.0 „Perlküste bei Ebbe“ (Konzeptblatt Dimensionen, Variante A; ChatGPT-Bögen wr_baeume/wr_flora/wr_objekte, 18.12.2026)
  ['wrTreeRed', 'Roter Korallenbaum', 'wr_baeume', 0, 't', { dr: [[4165, 2, 4], [4185, 1, 2], [628, 0, 2], ['oc_shell_shard', 0, 1]], ns: 1, sz: 0.82, h: 3 }], ['wrTreePink', 'Lachskorallenbaum', 'wr_baeume', 1, 't', { dr: [[4165, 2, 4], [4185, 1, 2], [627, 0, 2], ['oc_shell_shard', 0, 1]], ns: 1, sz: 0.8, h: 3 }],
  ['wrTreeGold', 'Fächerkorallenbaum', 'wr_baeume', 2, 't', { dr: [[4165, 2, 4], [4185, 1, 2], [629, 0, 2], ['wr_pearl_gold', 0, 1]], ns: 1, sz: 0.8, h: 3 }], ['wrTreeViolet', 'Fliederkorallenbaum', 'wr_baeume', 3, 't', { dr: [[4165, 2, 4], [4185, 1, 2], [633, 0, 2], ['wr_pearl_dusk', 0, 1]], ns: 1, sz: 0.8, h: 3, ...L_(3, '#e0a8ff') }],
  ['wrWillow', 'Perlweide', 'wr_baeume', 4, 't', { dr: [[4160, 2, 4], [4180, 1, 3], ['wr_pearl', 0, 1], ['wr_drop_pearl', 0, 1]], ns: 1, sz: 0.84, h: 3, ...L_(3, '#ffe6f4') }], ['wrTreeBleach', 'Bleichkoralle', 'wr_baeume', 5, 't', { dr: [[4165, 1, 3], [605, 1, 3], ['oc_shell_shard', 1, 2], ['oc_ammonite', 0, 1]], ns: 1, sz: 0.74, h: 3 }],
  ['wrCoralR', 'Rote Koralle', 'wr_flora', 0, 'd', { dr: [[628, 1, 2], [605, 0, 2]], sz: 0.56, h: 0.8 }], ['wrCoralP', 'Lachskoralle', 'wr_flora', 1, 'd', { dr: [[627, 1, 2], [605, 0, 2]], sz: 0.56, h: 0.8 }],
  ['wrCoralO', 'Orangekoralle', 'wr_flora', 2, 'd', { dr: [[629, 1, 2], [605, 0, 2]], sz: 0.56, h: 0.8 }], ['wrCoralV', 'Fliederkoralle', 'wr_flora', 3, 'd', { dr: [[633, 1, 2], [605, 0, 2]], sz: 0.56, h: 0.8 }],
  ['wrCoralW', 'Weiße Koralle', 'wr_flora', 4, 'd', { dr: [[605, 1, 3], ['oc_shell_shard', 0, 2]], sz: 0.56, h: 0.8 }], ['wrBrain', 'Hirnkoralle', 'wr_flora', 5, 'd', { dr: [[631, 1, 3]], sz: 0.52, h: 1 }],
  ['wrSponge', 'Röhrenschwämme', 'wr_flora', 6, 'd', { dr: [[716, 1, 2], [630, 0, 1]], sz: 0.54, h: 0.8 }], ['wrAnemone', 'Anemonen', 'wr_flora', 7, 'd', { dr: [[634, 1, 1], [640, 0, 2]], sz: 0.5, h: 0.6 }],
  ['wrKelp', 'Seetang', 'wr_flora', 8, 'f', { dr: [[644, 1, 3], ['oc_kelp_dried', 0, 1]], sz: 0.52 }], ['wrStarP', 'Rosa Seestern', 'wr_flora', 9, 'f', { dr: [[668, 1, 1]], sz: 0.34 }],
  ['wrStarO', 'Orange Seestern', 'wr_flora', 10, 'f', { dr: [[130, 1, 1]], sz: 0.34 }], ['wrShells', 'Muschelstreu', 'wr_flora', 11, 'f', { dr: [['oc_shell_shard', 1, 3], [662, 0, 1]], sz: 0.4 }],
  ['wrUrchin', 'Seeigel', 'wr_flora', 12, 'f', { dr: [[665, 1, 1]], sz: 0.38 }], ['wrFan', 'Seefächer', 'wr_flora', 13, 'd', { dr: [[634, 1, 2], [632, 0, 1]], sz: 0.56, h: 0.8 }],
  ['wrSprouts', 'Korallensprossen', 'wr_flora', 14, 'f', { dr: [[605, 1, 2], [640, 0, 1]], sz: 0.44 }], ['wrSandDollar', 'Sanddollar', 'wr_flora', 15, 'f', { dr: [['oc_shell_shard', 1, 2], [604, 0, 1]], sz: 0.36 }],
  ['wrClam', 'Riesenmuschel', 'wr_objekte', 0, 'D', { dr: [[662, 1, 1], ['oc_shell_shard', 2, 4], [613, 0, 1]], sz: 0.6, h: 2 }], ['wrClamPearl', 'Riesenmuschel mit Perle', 'wr_objekte', 1, 'D', { dr: [[663, 1, 1], ['wr_pearl', 1, 2], ['wr_pearl_rose', 0, 1], ['oc_shell_shard', 1, 3]], sz: 0.6, h: 2, ...L_(4, '#ffe0f0') }],
  ['wrClamOpen', 'Offene Riesenmuschel', 'wr_objekte', 2, 'D', { dr: [[664, 1, 1], ['oc_shell_shard', 2, 4], ['oc_pearl', 0, 1]], sz: 0.6, h: 2 }], ['wrBlowhole', 'Blasloch', 'wr_objekte', 3, 'd', { dr: [], sz: 0.58, h: 99, walk: 1 }],
  ['wrStep', 'Trittstein', 'wr_objekte', 4, 'f', { dr: [], sz: 0.52, h: 99, step: 1 }], ['wrStep2', 'Trittsteine', 'wr_objekte', 5, 'f', { dr: [], sz: 0.56, h: 99, step: 1 }],
  ['wrRockS', 'Korallenfels', 'wr_objekte', 6, 'd', { dr: [[627, 1, 2], [605, 1, 2]], sz: 0.54, h: 2 }], ['wrRockL', 'Riffblock', 'wr_objekte', 7, 'D', { dr: [[627, 2, 4], [631, 0, 2], ['oc_ammonite', 0, 1]], sz: 0.72, h: 3 }],
  ['wrTidePool', 'Gezeitentümpel', 'wr_objekte', 8, 'd', { dr: [], sz: 0.66, h: 99 }], ['wrDrift', 'Treibholz', 'wr_objekte', 9, 'd', { dr: [[138, 1, 2], ['stick', 1, 3]], sz: 0.52, h: 1 }],
  ['wrPearlLamp', 'Perllaterne', 'wr_objekte', 10, 'd', { dr: [['wr_pearl', 1, 2], ['wr_nacre_shard', 1, 2], ['wr_drop_pearl', 0, 1]], sz: 0.56, h: 2, ...L_(9, '#ffd6ec') }], ['wrShellPost', 'Muschelpfahl', 'wr_objekte', 11, 'd', { dr: [[138, 1, 2], [662, 0, 1], ['oc_shell_shard', 1, 2]], sz: 0.58, h: 1 }],
  ['wrNacre', 'Perlmuttsplitter', 'wr_objekte', 12, 'd', { dr: [['wr_nacre_shard', 2, 4], ['aq_nacre_flake', 0, 2], [614, 0, 1]], sz: 0.56, h: 2, ...L_(5, '#f2c4ff') }], ['wrShellHeap', 'Muschelhaufen', 'wr_objekte', 14, 'd', { dr: [[666, 1, 1], ['oc_shell_shard', 2, 5], ['oc_pearl', 0, 1]], sz: 0.54, h: 1 }],
  ['wrJar', 'Versunkener Krug', 'wr_objekte', 15, 'd', { dr: [['oc_relic_coin', 0, 1], ['wr_pearl', 0, 1]], sz: 0.54, h: 1, loot: 1 }],
  // Sternen-Dimension (Konzeptblatt Variante C; ChatGPT-Bögen st_baeume2 / st_flora4 / st_flora3 / st_objekte2 / st_wesen2, 18.12.2026). Eigene Drops: st_* (sternenmeer.js)
  ['stTreeAme', 'Amethystbaum', 'st_baeume2', 0, 't', { dr: [['st_starwood', 1, 3], ['st_amethyst', 1, 2], [4163, 0, 2]], ns: 1, sz: 0.82, h: 3, ...L_(5, '#c8f') }],
  ['stTreeCyan', 'Kristallbaum', 'st_baeume2', 1, 't', { dr: [['st_starwood', 1, 3], ['st_cyan', 1, 2], [4764, 0, 1]], ns: 1, sz: 0.8, h: 3, ...L_(5, '#7ef') }],
  ['stTreeStar', 'Sternblütenbaum', 'st_baeume2', 2, 't', { dr: [['st_starwood', 1, 3], ['st_petal', 1, 3], [4183, 0, 2]], ns: 1, sz: 0.84, h: 3, ...L_(5, '#fe8') }],
  ['stWillow', 'Nebelweide', 'st_baeume2', 3, 't', { dr: [['st_starwood', 1, 2], ['st_nebula', 1, 2]], ns: 1, sz: 0.84, h: 3, ...L_(5, '#e0b8ff') }],
  ['stTreeDead', 'Sternholzbaum', 'st_baeume2', 4, 't', { dr: [['st_starwood', 2, 4], ['starshard', 0, 1]], ns: 1, sz: 0.8, h: 3, ...L_(3, '#8ef') }],
  ['stTreeLamp', 'Laternenbaum', 'st_baeume2', 5, 't', { dr: [['st_starwood', 1, 2], ['st_lantern', 1, 3]], ns: 1, sz: 0.82, h: 3, ...L_(7, '#fb6') }],
  ['stCrysC', 'Türkiskristalle', 'st_flora4', 0, 'd', { dr: [['st_cyan', 1, 3], [4928, 0, 1]], sz: 0.5, h: 1.5, ...L_(4, '#7ef') }], ['stCrysV', 'Amethystkristalle', 'st_flora4', 1, 'd', { dr: [['st_amethyst', 1, 3], [4929, 0, 1]], sz: 0.5, h: 1.5, ...L_(4, '#c8f') }],
  ['stCrysP', 'Rosenkristalle', 'st_flora4', 2, 'd', { dr: [['st_rose', 1, 3]], sz: 0.46, h: 1.5, ...L_(4, '#f8c') }], ['stGrass', 'Sterngras', 'st_flora4', 3, 'f', { dr: [[4972, 0, 1]], sz: 0.44 }],
  ['stFlowerV', 'Sternblume', 'st_flora4', 4, 'f', { dr: [[4846, 1, 1], ['st_petal', 0, 1]], sz: 0.44 }], ['stBells', 'Mondglöckchen', 'st_flora4', 5, 'f', { dr: [[144, 1, 1]], sz: 0.46, ...L_(3, '#9df') }],
  ['stFlowerG', 'Goldsterne', 'st_flora4', 6, 'f', { dr: [[4825, 1, 1], ['st_petal', 1, 2]], sz: 0.46, ...L_(3, '#fe8') }], ['stBoulder', 'Sternfels', 'st_flora4', 7, 'd', { dr: [[7454, 1, 2], ['starshard', 0, 1]], sz: 0.5, h: 2 }],
  ['stObsidian', 'Obsidianhaufen', 'st_flora4', 8, 'd', { dr: [[23, 1, 2], ['st_cyan', 0, 1]], sz: 0.48, h: 2 }], ['stMush', 'Mondpilze', 'st_flora4', 9, 'd', { dr: [['st_mushroom', 1, 3]], sz: 0.46, h: 0.5, ...L_(4, '#7ef') }],
  ['stMeteorite', 'Meteorsplitter', 'st_flora4', 10, 'd', { dr: [['st_meteor', 1, 2], ['nebulit', 0, 1]], sz: 0.48, h: 2, ...L_(3, '#c8f') }], ['stShards', 'Sternsplitterstreu', 'st_flora4', 11, 'f', { dr: [['starshard', 1, 2]], sz: 0.4, ...L_(2, '#fe8') }],
  ['stLilyW', 'Sternseerose', 'st_flora4', 12, 'f', { dr: [[5000, 1, 1], ['st_petal', 0, 1]], sz: 0.46, ...L_(2, '#fff') }], ['stSpires', 'Kristallnadeln', 'st_flora4', 13, 'd', { dr: [['st_amethyst', 2, 3]], sz: 0.5, h: 1.5, ...L_(4, '#c8f') }],
  ['stSprouts', 'Kristallsprossen', 'st_flora4', 14, 'f', { dr: [[4834, 1, 1]], sz: 0.42, ...L_(2, '#7ef') }], ['stPedestal', 'Sternsockel', 'st_flora4', 15, 'D', { dr: [['st_conststone', 1, 1], [7454, 1, 2]], sz: 0.52, h: 3, ...L_(5, '#fe8') }],
  ['stLilies', 'Sternlilien', 'st_flora3', 0, 'f', { dr: [[5000, 1, 1], ['st_petal', 0, 1]], sz: 0.48, ...L_(3, '#f8c') }], ['stGoldBush', 'Goldsternbusch', 'st_flora3', 1, 'd', { dr: [['st_petal', 1, 3], ['st_starwood', 0, 1]], sz: 0.5, h: 0.6, ...L_(3, '#fe8') }],
  ['stBellsT', 'Hohe Mondglöckchen', 'st_flora3', 2, 'f', { dr: [[144, 1, 2]], sz: 0.48, ...L_(3, '#9df') }], ['stFern', 'Sternfarn', 'st_flora3', 3, 'f', { dr: [[5011, 0, 1], ['st_starwood', 0, 1]], sz: 0.48 }],
  ['stReeds', 'Lichtschilf', 'st_flora3', 4, 'f', { dr: [[4859, 1, 1]], sz: 0.48, ...L_(2, '#7ef') }], ['stBush', 'Lichterbusch', 'st_flora3', 5, 'd', { dr: [['st_starwood', 1, 2], ['st_lantern', 0, 1]], sz: 0.5, h: 0.6, ...L_(3, '#c8f') }],
  ['stSapC', 'Kristallsetzling', 'st_flora3', 6, 'd', { dr: [['st_cyan', 1, 1], ['st_starwood', 0, 1]], sz: 0.5, h: 0.8 }], ['stSapV', 'Amethystsetzling', 'st_flora3', 7, 'd', { dr: [['st_amethyst', 1, 1], ['st_starwood', 0, 1]], sz: 0.5, h: 0.8 }],
  ['stBlossom', 'Sternblüten', 'st_flora3', 8, 'f', { dr: [['st_petal', 1, 2]], sz: 0.44, ...L_(2, '#fce') }], ['stLilyP', 'Rosa Sternseerose', 'st_flora3', 9, 'f', { dr: [[5000, 1, 1], ['st_petal', 0, 1]], sz: 0.46, ...L_(2, '#f8c') }],
  ['stPad', 'Seerosenblatt', 'st_flora3', 10, 'f', { dr: [], sz: 0.44 }], ['stVine', 'Sternenranke', 'st_flora3', 11, 'f', { dr: [[4855, 1, 1]], sz: 0.46, ...L_(3, '#fe8') }],
  ['stRockP', 'Rosenkristallstein', 'st_flora3', 12, 'd', { dr: [['st_rose', 1, 2], [7454, 0, 1]], sz: 0.5, h: 2, ...L_(3, '#f8c') }], ['stMossF', 'Moosblüten', 'st_flora3', 13, 'f', { dr: [[584, 1, 1]], sz: 0.44 }],
  ['stCrysStone', 'Kristallstein', 'st_flora3', 14, 'd', { dr: [['st_cyan', 1, 2], [7454, 0, 1]], sz: 0.5, h: 2, ...L_(3, '#7ef') }], ['stGoldSprouts', 'Goldsprossen', 'st_flora3', 15, 'f', { dr: [['st_petal', 0, 1]], sz: 0.42, ...L_(2, '#fe8') }],
  ['stPortal', 'Sternentor (erloschen)', 'st_objekte2', 0, 'D', { dr: [], sz: 0.72, h: 99, ...L_(8, '#b8f') }], ['stAltar', 'Sternenaltar', 'st_objekte2', 1, 'D', { dr: [], sz: 0.62, h: 99, ...L_(7, '#fe8') }],
  ['stPillar', 'Zerbrochene Säule', 'st_objekte2', 2, 'D', { dr: [[7454, 1, 2], ['st_amethyst', 0, 1]], sz: 0.62, h: 3 }], ['stObelisk', 'Sternobelisk', 'st_objekte2', 3, 'D', { dr: [[7454, 2, 3], ['st_conststone', 0, 1]], sz: 0.66, h: 4, ...L_(5, '#7ef') }],
  ['stNode', 'Sternbildstein', 'st_objekte2', 4, 'f', { dr: [], sz: 0.56, h: 99, walk: 1 }], ['stNodeLit', 'Leuchtender Sternbildstein', 'st_objekte2', 5, 'f', { dr: [], sz: 0.56, h: 99, walk: 1, ...L_(5, '#fe8') }],
  ['stFloatRock', 'Schwebender Fels', 'st_objekte2', 6, 'd', { dr: [[7454, 1, 1], ['st_amethyst', 0, 1]], sz: 0.54, h: 2 }], ['stLamp', 'Kristalllaterne', 'st_objekte2', 7, 'd', { dr: [['st_cyan', 1, 2], [7454, 0, 1]], sz: 0.56, h: 2, ...L_(9, '#7ef') }],
  ['stFoxStatue', 'Sternfuchs-Statue', 'st_objekte2', 9, 'D', { dr: [[7454, 1, 2], ['st_foxlight', 0, 1]], sz: 0.6, h: 3 }], ['stGeode', 'Sterngeode', 'st_objekte2', 10, 'D', { dr: [['st_amethyst', 2, 4], [574, 0, 1]], sz: 0.6, h: 3, ...L_(4, '#c8f') }],
  ['stScope', 'Altes Fernrohr', 'st_objekte2', 11, 'd', { dr: [['st_starwood', 1, 2], ['copper_ingot', 0, 1]], sz: 0.6, h: 2 }], ['stScrolls', 'Sternkarten und Himmelsuhr', 'st_objekte2', 12, 'd', { dr: [['st_starmap', 0, 1], [6756, 0, 1]], sz: 0.58, h: 1 }],
  ['stStarLamps', 'Sternlaternen', 'st_objekte2', 13, 'd', { dr: [['starshard', 1, 1], ['st_lantern', 0, 1]], sz: 0.58, h: 2, ...L_(8, '#fe8') }],
  ['stBench', 'Sternsteinbank', 'st_objekte2', 14, 'd', { dr: [[7454, 1, 2]], sz: 0.6, h: 2 }], ['stFountain', 'Sternbrunnen', 'st_objekte2', 15, 'D', { dr: [[7454, 1, 2], ['st_nebula', 0, 1]], sz: 0.62, h: 3, ...L_(6, '#9df') }],
  ['stFoxSleep', 'Schlafender Sternfuchs', 'st_wesen2', 3, 'f', { dr: [], sz: 0.52, h: 99, ...L_(4, '#fe8') }],
  // Feuerreich „Glutgarten“ (Konzeptblatt Variante A, Zielbild dim_glut_a; ChatGPT-Bögen fr_baeume / fr_flora / fr_objekte / fr_mehr / fr_wesen, 18.12.2026). Eigene Drops: fr_* (feuerreich.js)
  ['frTreeEmber', 'Glutbaum', 'fr_baeume', 0, 't', { dr: [['fr_fruit', 1, 2], ['stick', 1, 3], ['fr_blossom', 0, 2]], ns: 1, sz: 0.86, h: 3, ...L_(5, '#ff8a3a') }],
  ['frTreeEmberS', 'Junger Glutbaum', 'fr_baeume', 1, 't', { dr: [['fr_fruit', 0, 1], ['stick', 1, 2], ['fr_blossom', 1, 2]], ns: 1, sz: 0.74, h: 3, ...L_(4, '#ff8a3a') }],
  ['frTreeAsh', 'Aschebaum', 'fr_baeume', 2, 't', { dr: [['stick', 2, 4], ['fr_ash', 1, 2], ['coal', 0, 1]], ns: 1, sz: 0.8, h: 3, ...L_(2, '#ff9a4a') }],
  ['frTreeObs', 'Obsidianbaum', 'fr_baeume', 3, 't', { dr: [['fr_obsid', 1, 3], ['stick', 0, 1]], ns: 1, sz: 0.82, h: 3, ...L_(3, '#b07aff') }],
  ['frTreeSulf', 'Schwefelbaum', 'fr_baeume', 4, 't', { dr: [['fr_sulfur', 1, 3], ['stick', 1, 2]], ns: 1, sz: 0.82, h: 3, ...L_(4, '#ffe36a') }],
  ['frPalm', 'Flammenpalme', 'fr_baeume', 5, 't', { dr: [['fr_fruit', 1, 2], ['stick', 1, 2]], ns: 1, sz: 0.84, h: 3, ...L_(4, '#ffa040') }],
  ['frShroomT', 'Magmapilz', 'fr_baeume', 6, 't', { dr: [['fr_shroom', 1, 3], ['fr_core', 0, 1]], ns: 1, sz: 0.8, h: 3, ...L_(6, '#ff6a3a') }],
  ['frWillow', 'Funkenweide', 'fr_baeume', 7, 't', { dr: [['stick', 1, 3], ['fr_blossom', 1, 2]], ns: 1, sz: 0.86, h: 3, ...L_(5, '#ffb050') }],
  ['frBushEmber', 'Glutblütenbusch', 'fr_flora', 0, 'd', { dr: [['fr_blossom', 1, 2]], sz: 0.52, h: 0.6, ...L_(3, '#ff7a3a') }], ['frBushGold', 'Goldglutbusch', 'fr_flora', 1, 'd', { dr: [['fr_blossom', 1, 2]], sz: 0.5, h: 0.6, ...L_(3, '#ffc84a') }],
  ['frLily', 'Feuerlilie', 'fr_flora', 2, 'f', { dr: [[710, 1, 1], ['fr_bulb', 0, 1]], sz: 0.48, ...L_(2, '#ff9a4a') }], ['frFlowers', 'Glutblumen', 'fr_flora', 3, 'f', { dr: [['fr_blossom', 1, 1]], sz: 0.46, ...L_(2, '#ff6a4a') }],
  ['frFern', 'Glutfarn', 'fr_flora', 4, 'f', { dr: [[4909, 1, 1]], sz: 0.48 }], ['frSulfS', 'Schwefelkristalle', 'fr_flora', 5, 'd', { dr: [['fr_sulfur', 1, 2]], sz: 0.46, h: 1, ...L_(3, '#ffe36a') }],
  ['frSulfL', 'Große Schwefelkristalle', 'fr_flora', 6, 'd', { dr: [['fr_sulfur', 2, 3], ['fr_crystal', 0, 1]], sz: 0.54, h: 1.5, ...L_(5, '#ffe36a') }], ['frObsS', 'Obsidiankristalle', 'fr_flora', 7, 'd', { dr: [['fr_obsid', 1, 2]], sz: 0.46, h: 1.5, ...L_(2, '#b07aff') }],
  ['frObsL', 'Große Obsidiankristalle', 'fr_flora', 8, 'D', { dr: [['fr_obsid', 2, 4]], sz: 0.58, h: 2, ...L_(4, '#b07aff') }], ['frShrooms', 'Feuerpilze', 'fr_flora', 9, 'f', { dr: [['fr_shroom', 1, 2]], sz: 0.46, ...L_(3, '#ff5a3a') }],
  ['frAshGrass', 'Aschgras', 'fr_flora', 10, 'f', { dr: [['fr_ash', 0, 1]], sz: 0.46 }], ['frThorn', 'Dornbusch', 'fr_flora', 11, 'd', { dr: [['stick', 1, 2]], sz: 0.48, h: 0.6 }],
  ['frCoal', 'Glutkohle', 'fr_flora', 12, 'd', { dr: [['coal', 1, 2]], sz: 0.46, h: 1, ...L_(3, '#ff6a2a') }], ['frMagma', 'Magmabrocken', 'fr_flora', 13, 'd', { dr: [[17, 1, 1], ['fr_core', 0, 1]], sz: 0.48, h: 1.5, ...L_(3, '#ff6a2a') }],
  ['frReeds', 'Sinterschilf', 'fr_flora', 14, 'f', { dr: [['fr_pearl', 0, 1]], sz: 0.48 }], ['frSprouts', 'Glutsprossen', 'fr_flora', 15, 'f', { dr: [['fr_blossom', 0, 1]], sz: 0.42, ...L_(2, '#ff9a4a') }],
  ['frCols', 'Basaltsäulen', 'fr_objekte', 0, 'D', { dr: [[8205, 1, 2], ['fr_brick', 1, 2]], sz: 0.66, h: 3 }], ['frCol', 'Basaltstumpf', 'fr_objekte', 1, 'd', { dr: [['fr_brick', 1, 2]], sz: 0.5, h: 2 }],
  ['frFumarole', 'Fumarole', 'fr_objekte', 2, 'd', { dr: [['fr_sulfur', 1, 1]], sz: 0.56, h: 99 }], ['frGeyserS', 'Sinterkegel', 'fr_objekte', 3, 'd', { dr: [['fr_pearl', 0, 1]], sz: 0.56, h: 99 }],
  ['frForge', 'Lavaschmiede', 'fr_objekte', 4, 'D', { dr: [], sz: 0.66, h: 99, ...L_(8, '#ff7a2a') }], ['frAnvil', 'Amboss', 'fr_objekte', 5, 'd', { dr: [], sz: 0.56, h: 99 }],
  ['frShrine', 'Feuerschrein', 'fr_objekte', 6, 'D', { dr: [], sz: 0.66, h: 99, ...L_(8, '#ff9a3a') }], ['frBrazier', 'Feuerkorb', 'fr_objekte', 7, 'd', { dr: [[738, 0, 1]], sz: 0.52, h: 2, ...L_(8, '#ffa040') }],
  ['frSalStatue', 'Salamander-Statue', 'fr_objekte', 9, 'D', { dr: [[8204, 1, 2], ['fr_scale', 0, 1]], sz: 0.6, h: 3 }], ['frObelisk', 'Glutobelisk', 'fr_objekte', 10, 'D', { dr: [[8204, 2, 3], ['fr_crystal', 0, 1]], sz: 0.66, h: 4, ...L_(5, '#ff8a3a') }],
  ['frSkull', 'Riesenschädel', 'fr_objekte', 11, 'D', { dr: [['fr_ash', 1, 2]], sz: 0.7, h: 3 }], ['frLamp', 'Magmalaterne', 'fr_objekte', 12, 'd', { dr: [['fr_core', 0, 1], ['fr_brick', 0, 1]], sz: 0.56, h: 2, ...L_(9, '#ff8a3a') }],
  ['frArch', 'Basaltbogen', 'fr_objekte', 13, 'D', { dr: [[8214, 2, 3]], sz: 0.7, h: 3 }], ['frUrns', 'Tonkrüge', 'fr_objekte', 14, 'd', { dr: [['fr_ash', 1, 2]], sz: 0.54, h: 1, loot: 1 }],
  ['frFountain', 'Sinterbrunnen', 'fr_objekte', 15, 'D', { dr: [], sz: 0.62, h: 99, ...L_(5, '#7ff0e0') }],
  ['frGeyser', 'Geysir', 'fr_mehr', 0, 'd', { dr: [], sz: 0.56, h: 99 }], ['frStep', 'Basaltscholle', 'fr_mehr', 4, 'f', { dr: [], sz: 0.5, h: 99, step: 1, ...L_(2, '#ff7a2a') }],
  ['frStep2', 'Basaltschollen', 'fr_mehr', 5, 'f', { dr: [], sz: 0.56, h: 99, step: 1, ...L_(2, '#ff7a2a') }], ['frChimney', 'Schmiedeschlot', 'fr_mehr', 8, 'D', { dr: [['fr_brick', 1, 3]], sz: 0.62, h: 3, ...L_(4, '#ff7a2a') }],
  ['frChainLamp', 'Kettenlaterne', 'fr_mehr', 9, 'd', { dr: [[28, 0, 1]], sz: 0.56, h: 2, ...L_(8, '#ffb050') }], ['frRack', 'Waffenständer', 'fr_mehr', 10, 'd', { dr: [['stick', 1, 2]], sz: 0.56, h: 2 }],
  ['frCart', 'Erzlore', 'fr_mehr', 11, 'D', { dr: [['raw_sonnit', 1, 2], ['fr_core', 0, 1]], sz: 0.6, h: 2, ...L_(3, '#ff7a2a') }], ['frThrone', 'Obsidianthron', 'fr_mehr', 12, 'D', { dr: [], sz: 0.66, h: 99, ...L_(4, '#b07aff') }],
  ['frTurq', 'Türkiskristall', 'fr_mehr', 13, 'D', { dr: [['fr_pearl', 1, 2], ['fr_crystal', 0, 1]], sz: 0.56, h: 2, ...L_(5, '#7ff0e0') }], ['frSulfPool', 'Schwefeltümpel', 'fr_mehr', 14, 'd', { dr: [], sz: 0.58, h: 99, ...L_(3, '#ffe36a') }],
  ['frTorch', 'Feuersäule', 'fr_mehr', 15, 'D', { dr: [['fr_brick', 1, 2]], sz: 0.56, h: 3, ...L_(9, '#ffa040') }],
  ['frSalSleep', 'Schlafender Salamander', 'fr_wesen', 3, 'f', { dr: [], sz: 0.46, h: 99, ...L_(3, '#ff9a4a') }],
  // Glutschlot: der Geysir außerhalb der Sinterterrassen (Wassergeysire nur dort, 18.12.) – Sockel = Fumarolen-Bild, Lavasäule gezeichnet (feuerfx.js)
  ['frLavaVent', 'Glutschlot', 'fr_objekte', 2, 'd', { dr: [], sz: 0.58, h: 99, ...L_(5, '#ff7a2a') }],
  // Kritzelreich (Skizzenreich 103, ChatGPT-Bögen sk_baeume / sk_flora / sk_objekte / sk_mehr, 18.12.2026). Eigene Drops: sk_* (skizzenreich.js)
  ['skTreeLav', 'Aquarellflieder', 'sk_baeume', 0, 't', { dr: [['stick', 1, 2], ['sk_berry', 0, 2]], ns: 1, sz: 0.86, h: 3 }],
  ['skTreePink', 'Pastellblüte', 'sk_baeume', 1, 't', { dr: [['stick', 1, 2], ['sk_berry', 0, 1]], ns: 1, sz: 0.84, h: 3 }],
  ['skTreeScrib', 'Kritzelbaum', 'sk_baeume', 2, 't', { dr: [['sk_graphite', 1, 2], ['stick', 0, 2]], ns: 1, sz: 0.84, h: 3 }],
  ['skTreeFold', 'Faltbaum', 'sk_baeume', 3, 't', { dr: [['sk_paper', 1, 3]], ns: 1, sz: 0.84, h: 3 }],
  ['skTreeInk', 'Tintenweide', 'sk_baeume', 4, 't', { dr: [['sk_ink', 1, 2], ['stick', 0, 1]], ns: 1, sz: 0.88, h: 3 }],
  ['skTreeCrayon', 'Wachsmalbaum', 'sk_baeume', 5, 't', { dr: [['sk_crayon', 1, 2], ['stick', 0, 1]], ns: 1, sz: 0.84, h: 3 }],
  ['skBrush', 'Pinselbaum', 'sk_baeume', 6, 't', { dr: [['sk_brush', 1, 1], ['sk_rainbow', 0, 1]], ns: 1, sz: 0.84, h: 3 }],
  ['skTreeYoung', 'Aquarellbäumchen', 'sk_baeume', 7, 't', { dr: [['stick', 1, 2], ['sk_berry', 0, 1]], ns: 1, sz: 0.72, h: 3 }],
  ['skFlBlue', 'Aquarell-Vergissmeinnicht', 'sk_flora', 0, 'f', { dr: [['sk_rainbow', 0, 1]], sz: 0.44 }], ['skFlPink', 'Pastellnelken', 'sk_flora', 1, 'f', { dr: [['sk_rainbow', 0, 1]], sz: 0.44 }],
  ['skFlDaisy', 'Aquarellmargeriten', 'sk_flora', 2, 'f', { dr: [['sk_rainbow', 0, 1]], sz: 0.44 }], ['skFlPaper', 'Papierblumen', 'sk_flora', 3, 'f', { dr: [['sk_paper', 0, 1]], sz: 0.46 }],
  ['skTulip', 'Origami-Tulpen', 'sk_flora', 4, 'f', { dr: [['sk_paper', 0, 1]], sz: 0.46 }], ['skReeds', 'Tintenschilf', 'sk_flora', 5, 'f', { dr: [['sk_ink', 0, 1]], sz: 0.48 }],
  ['skLily', 'Tintenseerose', 'sk_flora', 6, 'f', { dr: [['sk_ink', 0, 1]], sz: 0.5, step: 1 }], ['skCrayGrass', 'Wachsmalgras', 'sk_flora', 7, 'f', { dr: [['sk_crayon', 0, 1]], sz: 0.44 }],
  ['skScribBush', 'Kritzelbusch', 'sk_flora', 8, 'd', { dr: [['sk_graphite', 0, 1], ['sk_scribble', 0, 1]], sz: 0.5, h: 0.6 }], ['skShrooms', 'Pastellpilze', 'sk_flora', 9, 'f', { dr: [['sk_cookie', 0, 1]], sz: 0.46 }],
  ['skDrip', 'Tropfblume', 'sk_flora', 10, 'f', { dr: [['sk_rainbow', 1, 1]], sz: 0.46 }], ['skRock', 'Skizzenfels', 'sk_flora', 11, 'd', { dr: [['sk_graphite', 1, 2]], sz: 0.52, h: 2 }],
  ['skStones', 'Aquarellsteine', 'sk_flora', 12, 'd', { dr: [['sk_watercolor', 0, 1]], sz: 0.5, h: 2 }], ['skFern', 'Papierfarn', 'sk_flora', 13, 'f', { dr: [['sk_paper', 0, 1]], sz: 0.46 }],
  ['skShav', 'Bleistiftspäne', 'sk_flora', 14, 'f', { dr: [['sk_shavings', 1, 2]], sz: 0.42 }], ['skCrumbs', 'Radierkrümel', 'sk_flora', 15, 'f', { dr: [], sz: 0.4 }],
  ['skPencilBig', 'Riesenbleistift', 'sk_objekte', 0, 'D', { dr: [['sk_graphite', 2, 4], ['sk_pencil', 0, 1]], sz: 0.72, h: 3 }], ['skEraserBig', 'Riesenradiergummi', 'sk_objekte', 1, 'D', { dr: [['sk_eraser', 1, 1]], sz: 0.66, h: 2 }],
  ['skJarBlue', 'Farbglas (Blau)', 'sk_objekte', 2, 'd', { dr: [], sz: 0.56, h: 99 }], ['skJarGreen', 'Farbglas (Grün)', 'sk_objekte', 3, 'd', { dr: [], sz: 0.56, h: 99 }],
  ['skPalette', 'Farbpalette', 'sk_objekte', 4, 'f', { dr: [['sk_brush', 0, 1], ['paint_pot', 0, 1]], sz: 0.56 }], ['skEasel', 'Staffelei', 'sk_objekte', 5, 'd', { dr: [['stick', 1, 2]], sz: 0.58, h: 2 }],
  ['skEaselPic', 'Staffelei mit Bild', 'sk_objekte', 6, 'd', { dr: [], sz: 0.58, h: 99 }], ['skBoat', 'Papierboot', 'sk_objekte', 7, 'd', { dr: [], sz: 0.56, h: 99 }],
  ['skCraneTower', 'Kranichturm', 'sk_objekte', 8, 'D', { dr: [], sz: 0.74, h: 99, ...L_(5, '#ffd0e8') }], ['skPaperHouse', 'Papierhaus', 'sk_objekte', 9, 'D', { dr: [], sz: 0.78, h: 99 }],
  ['skInkSpill', 'Umgekippte Tinte', 'sk_objekte', 10, 'd', { dr: [['sk_ink', 1, 2]], sz: 0.58, h: 1 }], ['skCrayonBox', 'Wachsmalkasten', 'sk_objekte', 11, 'd', { dr: [['sk_crayon', 2, 3]], sz: 0.56, h: 1 }],
  ['skPaperStack', 'Papierstapel', 'sk_objekte', 12, 'd', { dr: [['sk_paper', 2, 4]], sz: 0.54, h: 1 }], ['skSharpener', 'Anspitzer', 'sk_objekte', 13, 'D', { dr: [], sz: 0.6, h: 99 }],
  ['skScribble', 'Kritzelknäuel', 'sk_objekte', 14, 'D', { dr: [], sz: 0.66, h: 99 }], ['skStool', 'Malhocker', 'sk_objekte', 15, 'd', { dr: [['stick', 1, 2]], sz: 0.5, h: 1 }],
  ['skCardChest', 'Kartontruhe', 'sk_mehr', 2, 'd', { dr: [['sk_card', 1, 2]], sz: 0.56, h: 1, loot: 1 }], ['skMannequin', 'Gliederpuppe', 'sk_mehr', 3, 'd', { dr: [], sz: 0.62, h: 99 }],
  ['skStamp', 'Stempel', 'sk_mehr', 4, 'd', { dr: [['sk_ink', 0, 1]], sz: 0.56, h: 1 }], ['skRuler', 'Linealpfahl', 'sk_mehr', 5, 'd', { dr: [['stick', 1, 2]], sz: 0.6, h: 99 }],
  ['skPencilCup', 'Stiftebecher', 'sk_mehr', 6, 'd', { dr: [['sk_crayon', 1, 2]], sz: 0.54, h: 1 }], ['skCompass', 'Zirkel', 'sk_mehr', 7, 'd', { dr: [], sz: 0.6, h: 99 }],
  ['skLantern', 'Papierlaterne', 'sk_mehr', 8, 'd', { dr: [['sk_paper', 0, 1]], sz: 0.58, h: 2, ...L_(8, '#ffd890') }], ['skCrayonLamp', 'Wachsmallaterne', 'sk_mehr', 9, 'd', { dr: [['sk_crayon', 0, 1]], sz: 0.58, h: 2, ...L_(8, '#ffe070') }],
  ['skBench', 'Papierbank', 'sk_mehr', 10, 'd', { dr: [['sk_paper', 1, 2]], sz: 0.58, h: 1 }], ['skSplash', 'Farbpfütze', 'sk_mehr', 11, 'f', { dr: [['paint_pot', 0, 1]], sz: 0.6 }],
  ['skButterfly', 'Papierfalter', 'sk_mehr', 12, 'f', { dr: [['sk_paper', 0, 1]], sz: 0.46 }], ['skQuill', 'Tintenfass mit Feder', 'sk_mehr', 13, 'd', { dr: [['sk_ink', 1, 1]], sz: 0.52, h: 1 }],
  ['skCraneSmall', 'Origami-Kranich', 'sk_mehr', 14, 'f', { dr: [['sk_crane', 0, 1]], sz: 0.48 }],
  // ---- Überarbeitung der Oberwelt (19.12.2026, ChatGPT-Bögen ow_baeume2 / ow_mystik / ow_kalt / ow_land) ----
  ['owStarTree', 'Sternblütenbaum', 'ow_baeume2', 0, 't', { dr: [[141, 3, 5]], ns: 1, sz: 0.84, ...L_(5, '#7ff') }], ['owGhostWillow', 'Geisterweide', 'ow_baeume2', 1, 't', { dr: [[7, 3, 5]], ns: 1, sz: 0.86 }],
  ['owSnowFir', 'Verschneite Tanne', 'ow_baeume2', 2, 't', { dr: [[250, 3, 5]], ns: 1, sz: 0.8 }], ['owFrostTree', 'Frostbaum', 'ow_baeume2', 3, 't', { dr: [['stick', 2, 4]], ns: 1, sz: 0.8, ...L_(2, '#bdf') }],
  ['owRiftTree', 'Glutrissbaum', 'ow_baeume2', 4, 't', { dr: [['coal', 1, 3], ['stick', 1, 2]], ns: 1, sz: 0.8, ...L_(4, '#f84') }], ['owMangrove', 'Mangrove', 'ow_baeume2', 5, 't', { dr: [[7, 3, 5]], ns: 1, sz: 0.86 }],
  ['owGoldMaple', 'Goldahorn', 'ow_baeume2', 6, 't', { dr: [[6000, 3, 5]], ns: 1, sz: 0.84 }], ['owBlueShroomT', 'Blauer Riesenpilz', 'ow_baeume2', 7, 't', { dr: [[143, 2, 4]], ns: 1, sz: 0.8, ...L_(7, '#5cf') }],
  ['owGlowCaps', 'Blauleuchtpilze', 'ow_mystik', 0, 'f', { dr: [[143, 1, 2]], sz: 0.5, ...L_(4, '#6cf') }], ['owFairyRing', 'Feenring', 'ow_mystik', 1, 'f', { dr: [[135, 0, 1]], sz: 0.62 }],
  ['owMoonflower', 'Mondblume', 'ow_mystik', 2, 'f', { dr: [[489, 1, 1]], sz: 0.48, ...L_(3, '#cdf') }], ['owGlowFern', 'Leuchtfarn', 'ow_mystik', 3, 'f', { dr: [[132, 1, 1]], sz: 0.52, ...L_(3, '#5fd') }],
  ['owRuneStone', 'Runenstein', 'ow_mystik', 4, 'd', { dr: [[3, 1, 2]], sz: 0.62, h: 4, ...L_(5, '#6ef') }], ['owSpiritLamp', 'Geisterlaterne', 'ow_mystik', 5, 'd', { dr: [[3, 1, 2]], sz: 0.6, h: 2, ...L_(8, '#8cf') }],
  ['owVioletCrystal', 'Violette Kristalle', 'ow_mystik', 6, 'd', { dr: [[164, 1, 2]], sz: 0.56, h: 3, ...L_(6, '#b7f') }], ['owEyeStump', 'Stumpf mit Augen', 'ow_mystik', 7, 'd', { dr: [[7, 1, 2]], sz: 0.58 }],
  ['owMossArch', 'Moosbogen', 'ow_mystik', 8, 'D', { dr: [[3, 2, 3]], sz: 0.8, h: 99 }], ['owOwlTotem', 'Eulentotem', 'ow_mystik', 9, 'd', { dr: [[7, 1, 2]], sz: 0.62, h: 2 }],
  ['owLotusPond', 'Leuchtlotus', 'ow_mystik', 10, 'd', { dr: [], sz: 0.66, h: 99, ...L_(4, '#9ef') }], ['owGlowGrass', 'Leuchtgras', 'ow_mystik', 11, 'f', { dr: [], sz: 0.5, ...L_(3, '#4cf') }],
  ['owWisp', 'Irrlicht', 'ow_mystik', 12, 'f', { dr: [], sz: 0.46, ...L_(6, '#6cf') }], ['owShroomLog', 'Pilzstamm', 'ow_mystik', 13, 'd', { dr: [[7, 1, 2], [143, 0, 1]], sz: 0.64, ...L_(3, '#6cf') }],
  ['owOrbAltar', 'Kugelaltar', 'ow_mystik', 14, 'd', { dr: [], sz: 0.6, h: 99, ...L_(9, '#7df') }], ['owSilverMoss', 'Silbermoos', 'ow_mystik', 15, 'f', { dr: [], sz: 0.5 }],
  ['owSnowman', 'Schneemann mit Hut', 'ow_kalt', 0, 'd', { dr: [[159, 2, 3], ['carrot', 0, 1]], sz: 0.6 }], ['owIceCrystal', 'Eiskristalle', 'ow_kalt', 1, 'd', { dr: [[254, 1, 2]], sz: 0.56, h: 3, ...L_(4, '#9df') }],
  ['owSnowBoulder', 'Verschneiter Fels', 'ow_kalt', 2, 'd', { dr: [[3, 1, 2]], sz: 0.62, h: 3 }], ['owWinterBerry', 'Winterbeeren', 'ow_kalt', 3, 'f', { dr: [['berries', 1, 2]], sz: 0.5, solid: 1 }],
  ['owSled', 'Schlitten', 'ow_kalt', 4, 'd', { dr: [[7, 1, 2]], sz: 0.58 }], ['owIgloo', 'Iglu', 'ow_kalt', 5, 'D', { dr: [[159, 2, 4]], sz: 0.86, h: 99 }],
  ['owCairn', 'Steinmännchen', 'ow_kalt', 6, 'd', { dr: [[3, 1, 2]], sz: 0.54, h: 2 }], ['owMossRock', 'Moosfels', 'ow_kalt', 7, 'd', { dr: [[3, 1, 2]], sz: 0.64, h: 3 }],
  ['owEdelweiss', 'Edelweißfels', 'ow_kalt', 8, 'd', { dr: [[3, 1, 1], [489, 0, 1]], sz: 0.6, h: 3 }], ['owSignpost', 'Wegweiser', 'ow_kalt', 9, 'd', { dr: [['stick', 1, 2]], sz: 0.56 }],
  ['owObsidSpikes', 'Obsidianspitzen', 'ow_kalt', 10, 'd', { dr: [[23, 1, 1]], sz: 0.6, h: 4 }], ['owFumarole', 'Fumarole', 'ow_kalt', 11, 'd', { dr: [[17, 0, 1]], sz: 0.62, h: 99, ...L_(5, '#f84') }],
  ['owBasaltCols', 'Basaltorgel', 'ow_kalt', 12, 'D', { dr: [[14, 2, 3]], sz: 0.78, h: 4 }], ['owThornBush', 'Dornstrauch', 'ow_kalt', 13, 'f', { dr: [['stick', 1, 2]], sz: 0.52, solid: 1 }],
  ['owMagmaRock', 'Magmafels', 'ow_kalt', 14, 'd', { dr: [[17, 1, 1], [14, 0, 1]], sz: 0.62, h: 4, ...L_(5, '#f73') }], ['owSulfur', 'Schwefelkristalle', 'ow_kalt', 15, 'd', { dr: [['fr_sulfur', 1, 2]], sz: 0.54, h: 2, ...L_(3, '#ee6') }],
  ['owHayRoll', 'Heurolle', 'ow_land', 0, 'd', { dr: [['wheat', 3, 6]], sz: 0.62 }], ['owPumpkinScare', 'Kürbisscheuche', 'ow_land', 1, 'd', { dr: [['pumpkin', 1, 1], ['stick', 1, 2]], sz: 0.62 }],
  ['owPumpkins', 'Kürbisranke', 'ow_land', 2, 'f', { dr: [['pumpkin', 1, 2]], sz: 0.56, solid: 1 }], ['owLeafPile', 'Laubhaufen', 'ow_land', 3, 'f', { dr: [], sz: 0.54 }],
  ['owAppleCart', 'Apfelkarren', 'ow_land', 4, 'd', { dr: [['apple', 2, 4], [7, 1, 2]], sz: 0.62 }], ['owBucketWell', 'Ziehbrunnen', 'ow_land', 5, 'd', { dr: [[7, 1, 2]], sz: 0.62, h: 99 }],
  ['owBeeBox', 'Bienenkasten', 'ow_land', 6, 'd', { dr: [['ow_bl_honey', 1, 2]], sz: 0.6 }], ['owMossLog', 'Bemooster Stamm', 'ow_land', 7, 'd', { dr: [[7, 2, 3], [135, 0, 1]], sz: 0.66 }],
  ['owCattails', 'Rohrkolbenbüschel', 'ow_land', 8, 'f', { dr: [[132, 1, 1]], sz: 0.54 }], ['owLilies', 'Seerosen', 'ow_land', 9, 'f', { dr: [], sz: 0.56, water: 1 }],
  ['owFrogLog', 'Froschstamm', 'ow_land', 10, 'd', { dr: [[7, 2, 3]], sz: 0.66 }], ['owSwampCaps', 'Sumpfschirmlinge', 'ow_land', 11, 'f', { dr: [[143, 0, 1]], sz: 0.52 }],
  ['owJetty', 'Stegpfosten', 'ow_land', 12, 'd', { dr: [[7, 1, 2]], sz: 0.62 }], ['owLavBush', 'Lavendelbusch', 'ow_land', 13, 'f', { dr: [[489, 1, 2]], sz: 0.54 }],
  ['owBirdhouse', 'Vogelhaus', 'ow_land', 14, 'd', { dr: [[7, 1, 1]], sz: 0.6 }], ['owDock', 'Anlegestelle', 'ow_land', 15, 'd', { dr: [[7, 1, 2]], sz: 0.62 }],
  // ---- Rätselsteine (Bogen raetsel): Lichträtsel und Schieberätsel, unzerstörbar ----
  ['pzMirror0', 'Spiegel', 'raetsel', 0, 'D', { dr: [], sz: 0.6, h: 99 }], ['pzMirror1', 'Spiegel', 'raetsel', 1, 'D', { dr: [], sz: 0.6, h: 99 }],
  ['pzMirror2', 'Spiegel', 'raetsel', 2, 'D', { dr: [], sz: 0.6, h: 99 }], ['pzMirror3', 'Spiegel', 'raetsel', 3, 'D', { dr: [], sz: 0.6, h: 99 }],
  ['pzSunOff', 'Sonnenkristall', 'raetsel', 4, 'D', { dr: [], sz: 0.6, h: 99 }], ['pzSunOn', 'Sonnenkristall', 'raetsel', 5, 'D', { dr: [], sz: 0.6, h: 99, ...L_(9, '#ffd050') }],
  ['pzRecvOff', 'Lichtschale', 'raetsel', 6, 'D', { dr: [], sz: 0.6, h: 99 }], ['pzRecvOn', 'Lichtschale', 'raetsel', 7, 'D', { dr: [], sz: 0.6, h: 99, ...L_(8, '#ffd050') }],
  ['pzBlock', 'Schiebestein', 'raetsel', 8, 'D', { dr: [], sz: 0.64, h: 99 }], ['pzPlate', 'Steinplatte', 'raetsel', 9, 'f', { dr: [], sz: 0.66, walk: 1 }],
  ['pzPlateOn', 'Leuchtende Platte', 'raetsel', 10, 'f', { dr: [], sz: 0.66, walk: 1, ...L_(5, '#5cf') }], ['pzGate', 'Gittertor', 'raetsel', 11, 'D', { dr: [], sz: 0.66, h: 99 }],
  ['pzGateOpen', 'Offenes Tor', 'raetsel', 12, 'f', { dr: [], sz: 0.66, walk: 1 }], ['pzBrazier', 'Feuerschale', 'raetsel', 13, 'D', { dr: [], sz: 0.58, h: 99 }],
  ['pzBrazierLit', 'Blaue Flamme', 'raetsel', 14, 'D', { dr: [], sz: 0.58, h: 99, ...L_(8, '#6cf') }], ['pzTablet', 'Symboltafel', 'raetsel', 15, 'D', { dr: [], sz: 0.64, h: 99 }],
  // ---- Monumente für Arenen, Herzorte und Rätselstätten (19.12.2026, ChatGPT-Bögen mon_ruinen / mon_herzen / mon_arena, 128er-Zellen: sz 0.8 ≈ 3 Felder hoch) ----
  ['monHead', 'Kolossalkopf', 'mon_ruinen', 0, 'D', { dr: [], sz: 0.62, h: 99 }], ['monKnight', 'Wächterstatue', 'mon_ruinen', 1, 'D', { dr: [], sz: 0.7, h: 99 }],
  ['monColumn', 'Säule', 'mon_ruinen', 2, 'D', { dr: [], sz: 0.72, h: 99 }], ['monStump', 'Säulenstumpf', 'mon_ruinen', 3, 'D', { dr: [], sz: 0.5, h: 99 }],
  ['monFallen', 'Gestürzte Säule', 'mon_ruinen', 4, 'D', { dr: [], sz: 0.62, h: 99 }], ['monArch', 'Torbogen', 'mon_ruinen', 5, 'D', { dr: [], sz: 0.8, h: 99 }],
  ['monWall', 'Mauerrest', 'mon_ruinen', 6, 'D', { dr: [], sz: 0.7, h: 99 }], ['monObelisk', 'Runenobelisk', 'mon_ruinen', 7, 'D', { dr: [], sz: 0.72, h: 99, ...L_(6, '#6cf') }],
  ['monSword', 'Schwert im Stein', 'mon_ruinen', 8, 'D', { dr: [], sz: 0.6, h: 99 }], ['monBrazier', 'Feuersäule', 'mon_ruinen', 9, 'D', { dr: [], sz: 0.62, h: 99, ...L_(9, '#ffa040') }],
  ['monBanner', 'Banner', 'mon_ruinen', 10, 'D', { dr: [], sz: 0.66, h: 99 }], ['monAngel', 'Flügelwächter', 'mon_ruinen', 11, 'D', { dr: [], sz: 0.74, h: 99 }],
  ['monStairs', 'Moostreppe', 'mon_ruinen', 12, 'f', { dr: [], sz: 0.56, walk: 1, h: 99 }], ['monMosaic', 'Mosaik', 'mon_ruinen', 13, 'f', { dr: [], sz: 0.66, walk: 1, h: 99 }],
  ['monFountain', 'Brunnen', 'mon_ruinen', 14, 'D', { dr: [], sz: 0.66, h: 99 }], ['monCrystal', 'Kristallmonolith', 'mon_ruinen', 15, 'D', { dr: [], sz: 0.68, h: 99, ...L_(8, '#9cf') }],
  ['hzmBloom', 'Blütenbogen', 'mon_herzen', 0, 'D', { dr: [], sz: 0.9, h: 99, ...L_(4, '#ffd8f0') }], ['hzmRoot', 'Wurzelherz', 'mon_herzen', 1, 'D', { dr: [], sz: 0.9, h: 99, ...L_(6, '#7f7') }],
  ['hzmFace', 'Tempelgesicht', 'mon_herzen', 2, 'D', { dr: [], sz: 0.86, h: 99 }], ['hzmSun', 'Sonnenobelisk', 'mon_herzen', 3, 'D', { dr: [], sz: 0.9, h: 99, ...L_(9, '#ffc040') }],
  ['hzmIce', 'Eiskoloss', 'mon_herzen', 4, 'D', { dr: [], sz: 0.9, h: 99, ...L_(6, '#9ef') }], ['hzmSpirit', 'Geisterbaum', 'mon_herzen', 5, 'D', { dr: [], sz: 0.92, h: 99, ...L_(8, '#c8f') }],
  ['hzmForge', 'Schmiedeamboss', 'mon_herzen', 6, 'D', { dr: [], sz: 0.84, h: 99, ...L_(8, '#f73') }], ['hzmTower', 'Leuchtturmruine', 'mon_herzen', 7, 'D', { dr: [], sz: 0.92, h: 99, ...L_(9, '#ffe080') }],
  ['hzmLion', 'Löwenwächter', 'mon_herzen', 8, 'D', { dr: [], sz: 0.6, h: 99 }], ['hzmIvy', 'Efeusäule', 'mon_herzen', 9, 'D', { dr: [], sz: 0.7, h: 99 }],
  ['hzmSteps', 'Blumentreppe', 'mon_herzen', 10, 'f', { dr: [], sz: 0.56, walk: 1, h: 99 }], ['hzmVeil', 'Rankenbogen', 'mon_herzen', 11, 'D', { dr: [], sz: 0.8, h: 99, ...L_(4, '#bdf') }],
  ['hzmMaiden', 'Steinmaid', 'mon_herzen', 12, 'D', { dr: [], sz: 0.66, h: 99, ...L_(6, '#ffe8a0') }], ['hzmCorner', 'Blumenmauer', 'mon_herzen', 13, 'D', { dr: [], sz: 0.7, h: 99 }],
  ['hzmDolmen', 'Dolmen', 'mon_herzen', 14, 'D', { dr: [], sz: 0.78, h: 99 }], ['hzmRunes', 'Runenbogen', 'mon_herzen', 15, 'D', { dr: [], sz: 0.74, h: 99, ...L_(5, '#8cf') }],
  ['amMoonThrone', 'Mondthron', 'mon_arena', 0, 'D', { dr: [], sz: 0.8, h: 99, ...L_(5, '#cdf') }], ['amStarPillar', 'Sternsäule', 'mon_arena', 1, 'D', { dr: [], sz: 0.72, h: 99, ...L_(7, '#ffe8a0') }],
  ['amConstell', 'Sternbildobelisk', 'mon_arena', 2, 'D', { dr: [], sz: 0.74, h: 99, ...L_(6, '#9cf') }], ['amCrescent', 'Mondsichelbogen', 'mon_arena', 3, 'D', { dr: [], sz: 0.8, h: 99, ...L_(5, '#cdf') }],
  ['amShellThrone', 'Muschelthron', 'mon_arena', 4, 'D', { dr: [], sz: 0.8, h: 99, ...L_(5, '#ffd6ec') }], ['amCoralPillar', 'Korallensäule', 'mon_arena', 5, 'D', { dr: [], sz: 0.72, h: 99, ...L_(4, '#ffd6ec') }],
  ['amKraken', 'Krakenstatue', 'mon_arena', 6, 'D', { dr: [], sz: 0.84, h: 99 }], ['amWhirl', 'Strudelbrunnen', 'mon_arena', 7, 'D', { dr: [], sz: 0.74, h: 99, ...L_(5, '#7ef') }],
  ['amSmith', 'Schmiedekoloss', 'mon_arena', 8, 'D', { dr: [], sz: 0.84, h: 99, ...L_(5, '#f84') }], ['amLavaPillar', 'Lavasäule', 'mon_arena', 9, 'D', { dr: [], sz: 0.72, h: 99, ...L_(8, '#f84') }],
  ['amObsidian', 'Obsidianspitze', 'mon_arena', 10, 'D', { dr: [], sz: 0.76, h: 99, ...L_(3, '#b6f') }], ['amAnvil', 'Kettenamboss', 'mon_arena', 11, 'D', { dr: [], sz: 0.72, h: 99, ...L_(6, '#f73') }],
  ['amPencil', 'Riesenbleistift', 'mon_arena', 12, 'D', { dr: [], sz: 0.76, h: 99 }], ['amPaint', 'Farbbrunnen', 'mon_arena', 13, 'D', { dr: [], sz: 0.74, h: 99, ...L_(4, '#fbf') }],
  ['amPainter', 'Skizzenstatue', 'mon_arena', 14, 'D', { dr: [], sz: 0.76, h: 99 }], ['amEasel', 'Staffeleibogen', 'mon_arena', 15, 'D', { dr: [], sz: 0.8, h: 99 }],];
// [Name, Werkzeug, Drop, -, Seitenkachel] in der Reihenfolge von tools/wr_boden.py (leer = nur Kachel, kein eigener Block)
export const WRFLOOR = [['Perlsand', 'shovel', 604], ['Wattsand', 'shovel', 604], ['Perlerde', 'shovel', 605], ['Perlstein', 'pick', 614],
  ['Riffstein', 'pick', 627, 0, 100005], ['Korallenkies', 'shovel', 605, 0, 100005], ['Riffziegel', 'pick', 627], ['Rosenkorallenstein', 'pick', 627],
  ['Perlmuttfliesen', 'pick', 636], ['Perlmuttziegel', 'pick', 636], ['Lagunengrund', 'shovel', 605], ['Tangwiese', 'shovel', 604],
  ['Perlmutt', 'pick', 614], ['Perlfels', 'pick', 614], ['Watt', 'shovel', 604], ['Muschelbank', 'shovel', 604],
  // Sternen-Dimension (ab 11016): Böden mit ChatGPT-Textur; Abbau gibt den Boden selbst
  ['Sternenwiese', 'shovel', 11016], ['Sternmoos', 'shovel', 11017], ['Mondstaub', 'shovel', 11018], ['Kristallkies', 'shovel', 11019], ['Sternerde', 'shovel', 11020],
  ['Sternblumenwiese', 'shovel', 11021], ['Sternplatten', 'pick', 11022], ['Sternen-Schwarz', 'pick', 11023], ['Regenbogenbrücke', 'pick', 11024],
  // Feuerreich (ab 11025)
  ['Basaltsäulen', 'pick', 11025], ['Vulkanasche', 'shovel', 11026], ['Glutwiese', 'shovel', 11027], ['Schwefelkruste', 'pick', 11028], ['Obsidianglas', 'pick', 11029], ['Sinterstein', 'pick', 11030], ['Erkaltete Lava', 'pick', 11031],
  // Kritzelreich (ab 11032)
  ['Zeichenpapier', 'shovel', 11032], ['Aquarellwiese', 'shovel', 11033], ['Fliederwiese', 'shovel', 11034], ['Kritzelgrund', 'shovel', 11035],
  ['Faltpapier', 'shovel', 11036], ['Kartonweg', 'shovel', 11037], ['Farbkleckse', 'shovel', 11038], ['Zeichentisch', 'axe', 11039]];
// Böden mit ChatGPT-Textur (assets/sprites/wr_texturen.png, je 256 px = 8×8 Felder, Reihenfolge tools/wr_texturen.py): ID → Index
export const WRTEX = { 11000: 0, 11014: 1, 11002: 2, 11012: 3, 11011: 4, 11004: 5, 11007: 6, 11015: 8, 11013: 9, 11001: 10, 11005: 11,
  11016: 12, 11017: 13, 11018: 14, 11019: 15, 11020: 16, 11021: 17, 11022: 18, 11023: 19, 11024: 22, // Sternen-Dimension
  11025: 23, 11026: 24, 11027: 25, 11028: 26, 11029: 27, 11030: 28, 11031: 30, // Feuerreich (29 ist Sinterwasser)
  11032: 33, 11033: 34, 11034: 35, 11035: 36, 11036: 37, 11037: 38, 11038: 39, 11039: 40 }; // Kritzelreich
export const STTEX = { black: 19, pond: 20, wall: 21, bridge: 22 }; // Sternen-Dimension: Sternen-Schwarz, Sternteich, Inselwand, Glasplatten
export const FRTEX = { pool: 29, lava: 31, wall: 32 }; // Feuerreich: Sinterwasser, Lava, Säulenwand
export const SKTEX = { ink: 41, water: 42, wall: 43 }; // Kritzelreich: Tinte, Aquarellwasser, Papierwand
export const WRWALL = 7; // Riffwand (Klippenfläche im Wasserreich)
export const DECO = {}, DECOKIND = {};
DL.forEach(([k, n, sh, cell, kind, o], i) => {
  const id = 60100 + i; DECO[k] = id; DECOKIND[id] = kind; PROPCELL[id] = [sh, cell];
  OBJINFO[id] = { n, deco: kind, tree: kind === 't', walk: o.walk || (kind === 'f' && !o.solid) ? 1 : 0, h: o.h ?? (kind === 't' ? 2.5 : kind === 'f' ? 0.15 : 1.2), dr: o.dr, loot: o.loot, ns: o.ns,
    light: o.l, col: o.c, water: o.water, step: o.step, sz: o.sz ?? (kind === 't' ? 1 : kind === 'f' ? 0.44 : kind === 'D' ? 0.82 : 0.62), mc: kind === 't' ? '#2f6b3a' : kind === 'f' ? null : '#9a96a4', giant: o.giant };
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
// Kristall (18) ist seit dem Musterbogen 17.12. eine Geode in der Felswand und glimmt lila
export const lightOf = id => { if (!id) return 0; if (id === 18) return 6; if (isObj(id)) return OBJINFO[id]?.light || 0; const e = DB.B.get(id)?.em; return e ? Math.max(e[0] || 0, e[1] || 0) : 0; };
export const lightCol = id => { if (id === 18) return '#c26dff'; if (isObj(id)) return OBJINFO[id]?.col || '#ffd98a'; const e = DB.B.get(id)?.em; return e && (e[1] || 0) > (e[0] || 0) ? '#9fd8ff' : '#ffcf7a'; };

export async function loadData(onp) {
  const [d, x] = await Promise.all([
    fetch('data/bc_data.json').then(r => r.json()),
    fetch('data/bc_extra.json').then(r => r.json()),
  ]);
  onp?.(0.3);
  for (const b of d.blocks) DB.B.set(b.id, b);
  // Wasserreich-Böden: Kacheln aus aqua3 (assets/sprites/wr_boden.png, Kachelnummer 100000 + i), IDs 11000 + i; Abbau gibt den alten Verwandten
  WRFLOOR.forEach(([n, t, d, top, side], i) => { if (n) { const T = 100000 + i; DB.B.set(11000 + i, { id: 11000 + i, n, h: t === 'pick' ? 1.4 : 0.55, t, s: t === 'pick' ? 's' : 'd', d, tl: [T, side ?? T, T] }); } });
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
