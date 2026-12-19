// Klang: alle Geräusche prozedural (WebAudio), Musik generativ je Biom/Tiefe/Kampf/Boss. Später durch MuseScore-Aufnahmen ersetzbar (assets/music/<name>.ogg).
export const AU = { ctx: null, master: null, sfxG: null, musG: null, vol: { sfx: 0.8, mus: 0.55 }, mood: null, next: 0, step: 0, files: {} };
let noiseBuf = null;
export function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = C;
  // App im Hintergrund (Handy gesperrt, andere App): Ton anhalten, beim Zurückkommen weiter
  document.addEventListener('visibilitychange', () => { if (document.hidden) C.suspend().catch(() => 0); else C.resume().catch(() => 0); });
  AU.master = C.createGain(); AU.master.connect(C.destination);
  const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(AU.master);
  AU.sfxG = C.createGain(); AU.sfxG.gain.value = AU.vol.sfx; AU.sfxG.connect(comp);
  AU.musG = C.createGain(); AU.musG.gain.value = AU.vol.mus * 0.5; AU.musG.connect(comp);
  // Hall für Musik
  const rev = C.createConvolver(), len = C.sampleRate * 1.6, ir = C.createBuffer(2, len, C.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  rev.buffer = ir; AU.rev = C.createGain(); AU.rev.gain.value = 0.32; AU.rev.connect(rev); rev.connect(AU.musG);
  AU.musN = C.createGain(); AU.musN.connect(AU.musG); // normale Musik (Weltphasen wie Zwiel blenden sie aus und wieder ein)
  AU.comp = comp;
  noiseBuf = C.createBuffer(1, C.sampleRate, C.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  setInterval(musicTick, 50);
}
export function setVol(k, v) { AU.vol[k] = v; if (!AU.ctx) return; if (k === 'sfx') AU.sfxG.gain.value = v; else AU.musG.gain.value = v * 0.5; }

// ---------------------------------------------------------------- Bausteine
export function tone(o) {
  const C = AU.ctx; if (!C) return; const t = C.currentTime + (o.at || 0);
  const g = C.createGain(), osc = C.createOscillator(); osc.type = o.w || 'square';
  osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.d || 0.1));
  const v = o.v ?? 0.2, a = o.a ?? 0.004, d = o.d ?? 0.1;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  let node = osc; if (o.lp) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
  node.connect(g); g.connect(o.bus || AU.sfxG); if (o.rv && AU.rev) g.connect(AU.rev);
  osc.start(t); osc.stop(t + a + d + 0.05);
}
export function noise(o) {
  const C = AU.ctx; if (!C) return; const t = C.currentTime + (o.at || 0);
  const s = C.createBufferSource(); s.buffer = noiseBuf; const f = C.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.d || 0.1)); f.Q.value = o.q || 1;
  const g = C.createGain(), v = o.v ?? 0.25, d = o.d ?? 0.08; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + (o.a || 0.003) + d);
  s.connect(f); f.connect(g); g.connect(o.bus || AU.sfxG); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
}
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- Geräusche
const MAT = { // Abbau-/Schrittklang je Material
  stone: () => { noise({ f: rnd(1400, 2000), q: 3, d: 0.05, v: 0.22 }); tone({ f: rnd(180, 220), w: 'triangle', d: 0.04, v: 0.1 }); },
  wood: () => { noise({ f: rnd(500, 700), q: 4, d: 0.06, v: 0.24 }); tone({ f: rnd(130, 160), w: 'triangle', d: 0.06, v: 0.14 }); },
  dirt: () => noise({ f: rnd(300, 500), q: 1, d: 0.07, v: 0.22 }),
  grass: () => noise({ f: rnd(2200, 3200), q: 0.8, d: 0.06, v: 0.12, ft: 'highpass' }),
  sand: () => noise({ f: rnd(3000, 4000), q: 0.5, d: 0.08, v: 0.12, ft: 'highpass' }),
  snow: () => noise({ f: rnd(900, 1300), q: 0.6, d: 0.09, v: 0.16 }),
  leaf: () => noise({ f: rnd(3500, 5000), q: 0.7, d: 0.05, v: 0.12 }),
  glass: () => { tone({ f: rnd(1800, 2400), w: 'sine', d: 0.08, v: 0.08 }); noise({ f: 5000, q: 2, d: 0.04, v: 0.1 }); },
  metal: () => { tone({ f: rnd(700, 900), w: 'square', d: 0.05, v: 0.07, lp: 2500 }); noise({ f: 3000, q: 5, d: 0.04, v: 0.12 }); },
  water: () => noise({ f: rnd(600, 1200), f2: 300, q: 2, d: 0.12, v: 0.18 }),
};
export function matOf(b) { // BlockCraft-Block → Material
  if (!b) return 'grass'; const s = b.s, t = b.t, n = b.n || '';
  if (s === 'l') return 'leaf'; if (b.gl) return 'glass'; if (t === 'axe') return 'wood'; if (/Sand/.test(n)) return 'sand'; if (/Schnee|Eis/.test(n)) return 'snow';
  if (t === 'shovel') return 'dirt'; if (/Kupfer|Metall|Eisen/.test(n)) return 'metal'; if (b.ns) return 'grass'; return 'stone';
}
const S = {
  click: () => { tone({ f: 880, w: 'square', d: 0.03, v: 0.08, lp: 3000 }); tone({ f: 1320, w: 'square', d: 0.03, v: 0.05, at: 0.025, lp: 3000 }); },
  tab: () => tone({ f: 660, f2: 990, w: 'triangle', d: 0.06, v: 0.1 }),
  open: () => { tone({ f: 440, f2: 880, w: 'triangle', d: 0.12, v: 0.1 }); noise({ f: 4000, f2: 8000, q: 1, d: 0.12, v: 0.05 }); },
  close: () => tone({ f: 700, f2: 350, w: 'triangle', d: 0.1, v: 0.09 }),
  error: () => { tone({ f: 200, w: 'square', d: 0.08, v: 0.1, lp: 1200 }); tone({ f: 150, w: 'square', d: 0.1, v: 0.1, at: 0.08, lp: 1200 }); },
  swing: () => noise({ f: 1800, f2: 600, q: 1.2, d: 0.12, v: 0.2 }),
  swing2: () => noise({ f: 2600, f2: 800, q: 1.4, d: 0.1, v: 0.22 }),
  hit: () => { noise({ f: 1200, q: 1, d: 0.06, v: 0.3 }); tone({ f: 160, f2: 70, w: 'sine', d: 0.1, v: 0.3 }); },
  crit: () => { noise({ f: 2400, q: 1, d: 0.08, v: 0.32 }); tone({ f: 220, f2: 60, w: 'sawtooth', d: 0.14, v: 0.2, lp: 2000 }); tone({ f: 1760, w: 'sine', d: 0.15, v: 0.08, at: 0.02 }); },
  hurt: () => { tone({ f: 300, f2: 120, w: 'sawtooth', d: 0.16, v: 0.18, lp: 1500 }); noise({ f: 700, q: 1, d: 0.1, v: 0.2 }); },
  dash: () => noise({ f: 800, f2: 3000, q: 0.8, d: 0.16, v: 0.2 }),
  break: () => { noise({ f: 900, f2: 200, q: 0.8, d: 0.18, v: 0.3 }); tone({ f: 120, f2: 50, w: 'triangle', d: 0.15, v: 0.2 }); },
  place: () => { noise({ f: 600, q: 2, d: 0.05, v: 0.22 }); tone({ f: 200, w: 'triangle', d: 0.05, v: 0.14 }); },
  pickup: () => { tone({ f: 988, w: 'square', d: 0.04, v: 0.07, lp: 4000 }); tone({ f: 1319, w: 'square', d: 0.06, v: 0.07, at: 0.04, lp: 4000 }); },
  coin: () => { tone({ f: 1568, w: 'square', d: 0.04, v: 0.06 }); tone({ f: 2093, w: 'square', d: 0.12, v: 0.06, at: 0.05 }); },
  craft: () => { [523, 659, 784].forEach((f, i) => tone({ f, w: 'triangle', d: 0.08, v: 0.1, at: i * 0.05 })); noise({ f: 1500, q: 3, d: 0.05, v: 0.15 }); },
  eat: () => { for (let i = 0; i < 3; i++) noise({ f: rnd(700, 1100), q: 2, d: 0.05, v: 0.18, at: i * 0.12 }); },
  chest: () => { tone({ f: 330, f2: 220, w: 'triangle', d: 0.15, v: 0.14 }); [784, 988, 1175, 1568].forEach((f, i) => tone({ f, w: 'sine', d: 0.25, v: 0.07, at: 0.15 + i * 0.07, rv: 1 })); },
  levelup: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, w: 'square', d: 0.22, v: 0.07, at: i * 0.08, lp: 3500, rv: 1 })),
  quest: () => [659, 784, 988, 1319].forEach((f, i) => tone({ f, w: 'triangle', d: 0.3, v: 0.1, at: i * 0.1, rv: 1 })),
  solve: () => { [523, 784, 1047, 1568, 2093].forEach((f, i) => tone({ f, w: 'sine', d: 0.4, v: 0.08, at: i * 0.09, rv: 1 })); noise({ f: 6000, q: 1, d: 0.6, v: 0.05, at: 0.2 }); },
  wrong: () => { tone({ f: 330, f2: 300, w: 'triangle', d: 0.2, v: 0.1 }); tone({ f: 311, f2: 280, w: 'triangle', d: 0.25, v: 0.1, at: 0.12 }); },
  rune: () => tone({ f: rnd(500, 900), w: 'sine', d: 0.5, v: 0.1, rv: 1 }),
  lever: () => { noise({ f: 1200, q: 4, d: 0.05, v: 0.2 }); tone({ f: 180, w: 'square', d: 0.05, v: 0.08, at: 0.04, lp: 900 }); },
  waypoint: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone({ f, w: 'sine', d: 0.6, v: 0.08, at: i * 0.06, rv: 1 })); noise({ f: 3000, f2: 9000, q: 1, d: 0.5, v: 0.05 }); },
  portal: () => { tone({ f: 110, f2: 880, w: 'sawtooth', d: 0.7, v: 0.1, lp: 1800, rv: 1 }); noise({ f: 300, f2: 4000, q: 2, d: 0.7, v: 0.12 }); },
  fall: () => { tone({ f: 600, f2: 90, w: 'triangle', d: 0.5, v: 0.14 }); noise({ f: 300, q: 1, d: 0.25, v: 0.3, at: 0.45 }); },
  splash: () => MAT.water(),
  die: () => [392, 330, 262, 196].forEach((f, i) => tone({ f, w: 'triangle', d: 0.3, v: 0.12, at: i * 0.15 })),
  boss: () => { tone({ f: 55, f2: 40, w: 'sawtooth', d: 1.2, v: 0.25, lp: 400 }); noise({ f: 200, q: 0.5, d: 1, v: 0.2 }); },
  roar: () => { tone({ f: 90, f2: 60, w: 'sawtooth', d: 0.7, v: 0.22, lp: 700 }); noise({ f: 400, f2: 200, q: 0.7, d: 0.7, v: 0.2 }); },
  shoot: () => noise({ f: 2500, f2: 1200, q: 2, d: 0.08, v: 0.15 }),
  magic: () => { tone({ f: 880, f2: 1760, w: 'sine', d: 0.2, v: 0.1, rv: 1 }); noise({ f: 6000, q: 2, d: 0.2, v: 0.06 }); },
  swap: () => { tone({ f: 523, f2: 1047, w: 'triangle', d: 0.12, v: 0.1 }); noise({ f: 5000, q: 1, d: 0.15, v: 0.06 }); },
  heal: () => [784, 988, 1175].forEach((f, i) => tone({ f, w: 'sine', d: 0.3, v: 0.07, at: i * 0.06, rv: 1 })),
  bell: (p = 0) => { const f = [523, 587, 659, 784, 880, 1047][p % 6]; tone({ f, w: 'sine', d: 1.2, v: 0.14, rv: 1 }); tone({ f: f * 2.76, w: 'sine', d: 0.6, v: 0.04, rv: 1 }); },
  react: () => { tone({ f: 1175, w: 'square', d: 0.1, v: 0.07, lp: 3000 }); tone({ f: 1568, w: 'square', d: 0.15, v: 0.07, at: 0.06, lp: 3000 }); noise({ f: 4000, q: 1, d: 0.2, v: 0.12 }); },
  fire: () => noise({ f: 600, f2: 200, q: 0.6, d: 0.35, v: 0.28 }), water: () => noise({ f: 900, f2: 400, q: 1.5, d: 0.3, v: 0.25 }),
  bolt: () => { noise({ f: 3000, q: 0.5, d: 0.2, v: 0.3 }); tone({ f: 80, w: 'sawtooth', d: 0.2, v: 0.15, lp: 800 }); }, nature: () => noise({ f: 4500, f2: 1500, q: 1, d: 0.3, v: 0.18 }),
  ult: () => { tone({ f: 130, f2: 520, w: 'sawtooth', d: 0.5, v: 0.14, lp: 2500, rv: 1 }); [523, 659, 784, 1047].forEach((f, i) => tone({ f, w: 'square', d: 0.25, v: 0.06, at: 0.3 + i * 0.05, lp: 3000, rv: 1 })); },
  night: () => [262, 330, 392].forEach((f, i) => tone({ f, w: 'sine', d: 1, v: 0.05, at: i * 0.2, rv: 1 })),
  ding: () => tone({ f: 1760, w: 'sine', d: 0.3, v: 0.08, rv: 1 }),
};
// Tierstimmen und Monsterlaute (Formant-artig)
const VOICE = {
  baa: [520, 480, 0.35, 'sawtooth', 1], oink: [260, 180, 0.18, 'square', 1], moo: [180, 140, 0.6, 'sawtooth', 0], cluck: [700, 600, 0.08, 'square', 2], yip: [900, 1300, 0.08, 'triangle', 0],
  squeak: [1600, 2000, 0.06, 'sine', 0], bleat: [600, 520, 0.25, 'sawtooth', 1], chirp: [2200, 2600, 0.05, 'sine', 1], growl: [110, 90, 0.4, 'sawtooth', 0], roar: [90, 60, 0.6, 'sawtooth', 0],
  hoot: [420, 380, 0.25, 'sine', 1], squawk: [900, 700, 0.12, 'sawtooth', 1], grunt: [140, 110, 0.2, 'sawtooth', 0], chitter: [1400, 1200, 0.04, 'square', 3],
  slime: [200, 400, 0.12, 'sine', 0], groan: [150, 120, 0.5, 'sawtooth', 0], rattle: [0, 0, 0.15, 'noise', 3], buzz: [180, 190, 0.3, 'sawtooth', 0], hiss: [0, 0, 0.3, 'noise', 0], whisper: [0, 0, 0.5, 'noise', 0], spark: [1800, 900, 0.1, 'square', 0],
  giggle: [880, 1250, 0.06, 'sine', 3], boo: [330, 150, 0.55, 'triangle', 0],
};
export function voice(k, vol = 1) {
  const V = VOICE[k] || VOICE.groan, [f, f2, d, w, rep] = V;
  for (let i = 0; i <= (rep || 0); i++) {
    if (w === 'noise') noise({ f: k === 'whisper' ? 2500 : k === 'hiss' ? 4500 : 1800, q: k === 'rattle' ? 6 : 0.7, d, v: 0.15 * vol, at: i * 0.07 });
    else tone({ f: f * rnd(0.95, 1.05), f2: f2, w, d, v: 0.13 * vol, at: i * (d + 0.04), lp: 1800 });
  }
}
let lastStep = 0;
export function sfx(k, p) {
  if (!AU.ctx) return; const s = S[k] || MAT[k]; if (!s) return; s(p);
}
export function step(mat) { const t = performance.now(); if (t - lastStep < 230) return; lastStep = t; if (AU.ctx) (MAT[mat] || MAT.grass)(); }
export function mineTick(mat) { if (AU.ctx) (MAT[mat] || MAT.stone)(); }

// ---------------------------------------------------------------- Musik (generativ, 16tel-Raster)
const SCALES = { maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10], dor: [0, 2, 3, 7, 9], lyd: [0, 2, 4, 6, 7, 11], phr: [0, 1, 3, 7, 8], hira: [0, 2, 3, 7, 8], whole: [0, 2, 4, 6, 8, 10] };
export const MOODS = {
  title: { root: 57, sc: 'lyd', bpm: 72, pad: 1, arp: 0.5, bass: 1, lead: 0.35, w: 'triangle' },
  wiese: { root: 60, sc: 'maj', bpm: 96, pad: 1, arp: 0.7, bass: 1, lead: 0.45, w: 'square' }, wald: { root: 57, sc: 'dor', bpm: 84, pad: 1, arp: 0.6, bass: 1, lead: 0.3, w: 'triangle' },
  herbst: { root: 55, sc: 'dor', bpm: 80, pad: 1, arp: 0.5, bass: 1, lead: 0.35, w: 'triangle' }, bluete: { root: 62, sc: 'hira', bpm: 76, pad: 1, arp: 0.6, bass: 0.6, lead: 0.4, w: 'sine' },
  kalt: { root: 59, sc: 'min', bpm: 70, pad: 1, arp: 0.4, bass: 0.7, lead: 0.25, w: 'sine' }, schnee: { root: 64, sc: 'lyd', bpm: 66, pad: 1, arp: 0.5, bass: 0.5, lead: 0.3, w: 'sine' },
  wueste: { root: 57, sc: 'phr', bpm: 88, pad: 0.7, arp: 0.6, bass: 1, lead: 0.4, w: 'sawtooth' }, savanne: { root: 55, sc: 'maj', bpm: 90, pad: 0.7, arp: 0.6, bass: 1, lead: 0.35, w: 'triangle' },
  dschungel: { root: 58, sc: 'dor', bpm: 100, pad: 0.6, arp: 0.8, bass: 1, lead: 0.3, w: 'square', perc: 1 }, sumpf: { root: 53, sc: 'min', bpm: 72, pad: 1, arp: 0.35, bass: 0.8, lead: 0.2, w: 'triangle' },
  mystik: { root: 61, sc: 'whole', bpm: 64, pad: 1, arp: 0.55, bass: 0.5, lead: 0.3, w: 'sine' }, basalt: { root: 50, sc: 'phr', bpm: 78, pad: 1, arp: 0.4, bass: 1, lead: 0.2, w: 'sawtooth' },
  strand: { root: 62, sc: 'maj', bpm: 86, pad: 1, arp: 0.6, bass: 0.8, lead: 0.4, w: 'triangle' }, meer: { root: 60, sc: 'lyd', bpm: 70, pad: 1, arp: 0.4, bass: 0.6, lead: 0.2, w: 'sine' },
  gebirge: { root: 55, sc: 'dor', bpm: 74, pad: 1, arp: 0.45, bass: 1, lead: 0.35, w: 'triangle' }, dorf: { root: 60, sc: 'maj', bpm: 104, pad: 0.7, arp: 0.8, bass: 1, lead: 0.55, w: 'square', perc: 1 },
  hoehle: { root: 50, sc: 'min', bpm: 60, pad: 1, arp: 0.25, bass: 0.6, lead: 0.12, w: 'sine', drip: 1 }, dungeon: { root: 52, sc: 'phr', bpm: 76, pad: 1, arp: 0.4, bass: 1, lead: 0.2, w: 'triangle', perc: 1 },
  kampf: { root: 57, sc: 'min', bpm: 140, pad: 0.5, arp: 0.9, bass: 1, lead: 0.5, w: 'square', perc: 2 }, boss: { root: 50, sc: 'phr', bpm: 150, pad: 0.8, arp: 1, bass: 1, lead: 0.6, w: 'sawtooth', perc: 2 },
  nacht: { root: 57, sc: 'lyd', bpm: 60, pad: 1, arp: 0.3, bass: 0.5, lead: 0.2, w: 'sine' }, dim: { root: 59, sc: 'whole', bpm: 70, pad: 1, arp: 0.6, bass: 0.6, lead: 0.3, w: 'sine' },
};
let M = null, chord = 0, phrase = [], want = null, wantT = 0, padSkip = 0;
// Stimmungswechsel ohne Überlappung: ein neuer Wunsch muss eine Weile bestehen bleiben (an Biomgrenzen oder wenn ein Monster
// um die Kampf-Grenze pendelt, sprang die Musik sonst alle 1,5 s hin und her), gewechselt wird erst am nächsten Taktanfang,
// und der erste neue Takt lässt die Flächenklänge weg, damit die alte Stimmung ausklingt statt darüber zu liegen.
const MOOD_HOLD = { boss: 0, title: 0, kampf: 0.6 }, MOOD_LEAVE_FIGHT = 5, MOOD_HOLD_DEF = 3.5;
export function setMood(k) {
  if (!M || MOOD_HOLD[k] === 0) { want = null; if (AU.mood !== k) switchMood(k); return; }
  if (k === AU.mood) { want = null; return; }
  if (k !== want) { want = k; wantT = performance.now(); }
}
function switchMood(k) { AU.mood = k; M = MOODS[k] || MOODS.wiese; phrase = []; padSkip = 1; }
function moodDue() {
  if (!want) return false; const hold = AU.mood === 'kampf' || AU.mood === 'boss' ? MOOD_LEAVE_FIGHT : MOOD_HOLD[want] ?? MOOD_HOLD_DEF;
  return (performance.now() - wantT) / 1000 >= hold;
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function musicTick() {
  if (!AU.ctx || !M || AU.vol.mus <= 0) return; const C = AU.ctx, now = C.currentTime, MB = AU.musN || AU.musG; // MB: eigener Regler der normalen Musik (Weltphasen blenden über)
  if (AU.next < now) AU.next = now + 0.05;
  while (AU.next < now + 0.2) {
    if (AU.step % (want === 'kampf' ? 4 : 16) === 0 && moodDue()) { switchMood(want); want = null; AU.step = 0; } // Wechsel am Taktanfang (Kampf: am nächsten Schlag)
    const s16 = 60 / M.bpm / 4, sc = SCALES[M.sc];
    const st = AU.step++, at = AU.next - now, bar = (st >> 4) % 4;
    const deg = [0, 3, 4, 2][bar] % sc.length, root = M.root + sc[deg] - 12;
    if (st % 16 === 0 && padSkip) { padSkip = 0; chord = deg; }
    else if (st % 16 === 0) { chord = deg; if (M.pad) [0, 2, 4].forEach(i => { const n = M.root + sc[(deg + i) % sc.length] + (deg + i >= sc.length ? 12 : 0); tone({ f: mtof(n), w: 'sine', d: s16 * 15, a: 0.3, v: 0.035 * M.pad, at, bus: MB, rv: 1 }); }); }
    if (M.bass && st % 8 === 0) tone({ f: mtof(root - 12), w: 'triangle', d: s16 * 6, v: 0.09 * M.bass, at, bus: MB, lp: 600 });
    if (M.bass && M.perc && st % 8 === 4) tone({ f: mtof(root - 5), w: 'triangle', d: s16 * 3, v: 0.06, at, bus: MB, lp: 600 });
    if (Math.random() < M.arp * (st % 2 ? 0.35 : 0.8)) { const i = (st >> 1) % 3, n = M.root + sc[(chord + i * 2) % sc.length] + 12 * (((chord + i * 2) / sc.length) | 0); tone({ f: mtof(n + 12), w: M.w === 'sawtooth' ? 'triangle' : M.w, d: s16 * 1.6, v: 0.028, at, bus: MB, lp: 2600, rv: 1 }); }
    if (M.lead && st % 4 === 0) { // kleine wiederkehrende Melodie (Motiv je 2 Takte)
      if (!phrase.length) for (let i = 0; i < 8; i++) phrase.push(Math.random() < M.lead ? sc[(Math.random() * sc.length) | 0] + (Math.random() < 0.3 ? 12 : 0) : null);
      const n = phrase[(st >> 2) % 8]; if (n != null) tone({ f: mtof(M.root + 12 + n), w: M.w, d: s16 * 3.5, a: 0.02, v: 0.04, at, bus: MB, lp: 3200, rv: 1 });
      if (st % 128 === 0 && Math.random() < 0.4) phrase = [];
    }
    if (M.perc) { if (st % 4 === 0) noise({ f: 120, ft: 'lowpass', q: 1, d: 0.08, v: 0.12, at, bus: MB }); if (st % 8 === 4) noise({ f: 2200, q: 0.8, d: 0.07, v: 0.06 * M.perc, at, bus: MB }); if (M.perc > 1 && st % 2) noise({ f: 8000, ft: 'highpass', q: 1, d: 0.02, v: 0.025, at, bus: MB }); }
    if (M.drip && Math.random() < 0.03) tone({ f: rnd(1400, 2400), f2: 900, w: 'sine', d: 0.08, v: 0.05, at, bus: MB, rv: 1 });
    AU.next += s16;
  }
}
