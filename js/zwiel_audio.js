// Zwiel – Klang. Eigene Musik (5/4, Viertel = 56, schwebende Akkorde in Terzverwandtschaft) und wenige eigene Geräusche.
// Musik: bevorzugt die MuseScore-Aufnahme assets/zwiel/zwiel_loop.ogg (aus tools/zwiel_musik.py); fehlt sie, spielt dieselbe
// Partitur (zwiel_score.js) prozedural. Überblendung: die normale Musik (AU.musN) wird leiser, Zwiel lauter – beides folgt der
// Stärke der Phase, also langsam und ohne Sprung. Im Kampf tritt Zwiel zurück und die Kampfmusik kommt wieder.
import { AU, noise } from './audio.js';
import { ZSCORE } from './zwiel_score.js';

export const ZAC = {
  vol: 0.7,           // Lautstärke der Zwiel-Musik (relativ zur Musik-Einstellung)
  fileGain: 1.5,      // Ausgleich: die MuseScore-Aufnahme ist leiser gemischt als die prozeduralen Stimmen
  normalMin: 0.04,    // so leise wird die normale Musik bei vollem Zwiel
  fightZwiel: 0.2,    // Zwiel-Musik im Kampf/Bosskampf
  sfx: 0.55,          // Lautstärke der Zwiel-Geräusche
  sfxGap: 5,          // Sekunden Mindestabstand je Geräuschart
  file: 'assets/zwiel/zwiel_loop.ogg',
};
const S = { on: false, out: null, rev: null, send: null, buf: null, tried: false, src: [], nextLoop: 0, next: 0, step: 0, iv: 0, last: {}, k: 0 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const beat = () => 60 / ZSCORE.bpm, barLen = () => beat() * ZSCORE.beats, loopLen = () => barLen() * ZSCORE.bars.length;

function graph() {
  const C = AU.ctx; if (!C || S.out) return !!S.out;
  S.out = C.createGain(); S.out.gain.value = 0; S.out.connect(AU.musG);
  // eigener, langer und weicher Hall (nur für Zwiel; folgt der eigenen Lautstärke)
  const len = C.sampleRate * 3.2, ir = C.createBuffer(2, len, C.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp = lp * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] = lp * Math.pow(1 - i / len, 2.2); } }
  S.rev = C.createConvolver(); S.rev.buffer = ir; S.send = C.createGain(); S.send.gain.value = 0.55; S.send.connect(S.rev); S.rev.connect(S.out);
  S.sfx = C.createGain(); S.sfx.gain.value = ZAC.sfx; S.sfx.connect(AU.sfxG); S.sfx.connect(S.send);
  return true;
}
function loadFile() {
  if (S.tried || !AU.ctx) return; S.tried = true;
  fetch(ZAC.file).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => AU.ctx.decodeAudioData(b)).then(buf => { S.buf = buf; }).catch(() => { S.buf = null; });
}
// ---------------------------------------------------------------- Stimmen (prozedural, nur über den eigenen Bus)
function voice(o) {
  const C = AU.ctx, t = C.currentTime + (o.at || 0), g = C.createGain(), a = o.a ?? 0.01, d = o.d ?? 1, v = Math.max(0.0002, o.v ?? 0.05);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
  if (o.hold) g.gain.setValueAtTime(v, t + a + o.hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + (o.hold || 0) + d);
  let node = g;
  if (o.lp) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.connect(g); node = f; }
  for (const [mul, w, det, lvl] of o.parts || [[1, o.w || 'sine', 0, 1]]) {
    const osc = C.createOscillator(); osc.type = w; osc.frequency.value = o.f * mul; osc.detune.value = det || 0;
    let src = osc; if (lvl !== 1) { const lg = C.createGain(); lg.gain.value = lvl; osc.connect(lg); src = lg; }
    src.connect(node); osc.start(t); osc.stop(t + a + (o.hold || 0) + d + 0.1);
  }
  g.connect(o.dry ?? S.out); if (o.wet) { const sg = C.createGain(); sg.gain.value = o.wet; g.connect(sg); sg.connect(S.send); }
}
const CEL = [[1, 'sine', 0, 1], [4, 'sine', 3, 0.12], [2, 'triangle', 0, 0.18]];
const PAD = [[1, 'sine', -5, 1], [1, 'sine', 6, 1], [2, 'sine', 0, 0.15]];
function playBar(bi, at) {
  const B = ZSCORE.bars[bi], b = beat(), L = barLen();
  for (const m of B.pad) voice({ f: mtof(m), parts: PAD, a: 1.6, hold: L - 2.2, d: 2.4, v: 0.016, lp: 1400, at, wet: 0.6 });
  voice({ f: mtof(B.bass - 12), w: 'sine', a: 0.6, hold: L * 0.6, d: 1.8, v: 0.06, at, wet: 0.2 });
  for (const [s, m, d] of B.harp) voice({ f: mtof(m), w: 'triangle', a: 0.004, d: 1.6 + d * b * 0.4, v: 0.03, lp: 2200, at: at + s * b, wet: 0.5 });
  for (const [s, m] of B.arp) voice({ f: mtof(m), parts: CEL, a: 0.003, d: 1.3, v: 0.018, at: at + s * b + (Math.random() - 0.5) * 0.01, wet: 0.7 });
  for (const [s, m, d] of B.mel) voice({ f: mtof(m), parts: [[1, 'sine', 0, 1], [3, 'sine', 0, 0.08], [1, 'triangle', 4, 0.3]], a: 0.02, hold: d * b * 0.5, d: d * b * 0.7 + 1, v: 0.04, lp: 3000, at: at + s * b, wet: 0.65 });
  // ab und zu ein einzelner Glaston hoch oben (nicht in der Partitur – jedes Mal anders)
  if (Math.random() < 0.35) { const m = B.pad[(Math.random() * B.pad.length) | 0] + 36; voice({ f: mtof(m), parts: CEL, a: 0.003, d: 2.2, v: 0.008, at: at + Math.floor(Math.random() * 10) * b / 2, wet: 1 }); }
}
function schedule() {
  if (!S.on || !AU.ctx) return; const C = AU.ctx, now = C.currentTime;
  if (S.buf) { // Aufnahme: Schleifen leicht überlappend (der Nachhall der alten läuft aus, während die neue beginnt)
    if (S.nextLoop < now + 0.3) { const s = C.createBufferSource(); s.buffer = S.buf; if (!S.fg) { S.fg = C.createGain(); S.fg.gain.value = ZAC.fileGain; S.fg.connect(S.out); } s.connect(S.fg); const at = Math.max(now + 0.05, S.nextLoop); s.start(at); S.src.push(s); s.onended = () => { S.src = S.src.filter(q => q !== s); }; S.nextLoop = at + loopLen(); }
    return;
  }
  if (S.next < now) S.next = now + 0.1;
  while (S.next < now + 1.2) { playBar(S.step % ZSCORE.bars.length, S.next - now); S.step++; S.next += barLen(); }
}

// ---------------------------------------------------------------- Geräusche (sparsam, leise, alle über den eigenen Hall)
const SFX = {
  start: () => { [0, 4, 7, 11].forEach((s, i) => voice({ f: mtof(64 + s), parts: PAD, a: 2.5 + i * 0.6, hold: 1, d: 3, v: 0.02, at: i * 0.5, dry: S.sfx, wet: 1 })); voice({ f: mtof(28), w: 'sine', a: 3, hold: 1, d: 3, v: 0.05, dry: S.sfx }); },
  end: () => { [11, 7, 4, 0].forEach((s, i) => voice({ f: mtof(76 + s), parts: CEL, a: 0.004, d: 2.6, v: 0.025, at: i * 0.45, dry: S.sfx, wet: 1 })); },
  pluck: v => { const m = 76 + [0, 3, 7, 10][(Math.random() * 4) | 0]; voice({ f: mtof(m), parts: CEL, a: 0.003, d: 1.4, v: 0.03 * (v ?? 1), dry: S.sfx, wet: 0.8 }); voice({ f: mtof(m + 7), parts: CEL, a: 0.003, d: 1.2, v: 0.02, at: 0.12, dry: S.sfx, wet: 0.8 }); },
  huge: () => { voice({ f: 55, parts: [[1, 'sine', 0, 1], [1.5, 'sine', 3, 0.5], [2.01, 'sine', 0, 0.3]], a: 4, hold: 2, d: 5, v: 0.06, lp: 500, dry: S.sfx, wet: 0.6 }); },
  distort: () => { voice({ f: 880, parts: [[1, 'sine', 0, 1], [1.06, 'sine', 0, 1]], a: 0.4, d: 1.4, v: 0.015, dry: S.sfx, wet: 1 }); },
  giant: () => { if (AU.ctx) noise({ f: 90, ft: 'lowpass', q: 0.7, a: 3, d: 5, v: 0.06, bus: S.sfx }); voice({ f: 41, w: 'sine', a: 3, hold: 2, d: 4, v: 0.05, dry: S.sfx }); },
  unison: () => { [0, 7, 12, 16, 19].forEach(s => voice({ f: mtof(57 + s), parts: CEL, a: 0.01, d: 3.5, v: 0.018, dry: S.sfx, wet: 1 })); },
  turn: () => { if (AU.ctx) noise({ f: 3000, f2: 6000, q: 3, a: 0.05, d: 0.25, v: 0.025, bus: S.sfx }); },
  schweb: () => { voice({ f: 660, parts: [[1, 'sine', 0, 1], [1.5, 'sine', 0, 0.3]], a: 0.15, d: 1.2, v: 0.02, dry: S.sfx, wet: 1 }); voice({ f: 990, w: 'sine', a: 0.2, d: 1, v: 0.012, at: 0.25, dry: S.sfx, wet: 1 }); },
  form: () => { [0, 4, 7, 11, 14].forEach((s, i) => voice({ f: mtof(81 + s), parts: CEL, a: 0.003, d: 0.9, v: 0.015, at: i * 0.09, dry: S.sfx, wet: 0.9 })); },
  shatter: () => { for (let i = 0; i < 6; i++) voice({ f: 2400 + Math.random() * 2600, w: 'sine', a: 0.002, d: 0.25 + Math.random() * 0.3, v: 0.012, at: i * 0.035, dry: S.sfx, wet: 0.7 }); if (AU.ctx) noise({ f: 7000, ft: 'highpass', q: 1, d: 0.15, v: 0.02, bus: S.sfx }); },
  still: () => { if (AU.ctx) noise({ f: 400, q: 0.6, a: 1, d: 2.5, v: 0.03, bus: S.sfx }); voice({ f: mtof(40), w: 'sine', a: 1.2, d: 2.4, v: 0.035, dry: S.sfx, wet: 0.6 }); },
  tend: () => { voice({ f: mtof(69), parts: CEL, a: 0.004, d: 1.6, v: 0.025, dry: S.sfx, wet: 1 }); voice({ f: mtof(76), parts: CEL, a: 0.004, d: 1.8, v: 0.025, at: 0.3, dry: S.sfx, wet: 1 }); },
  moos: () => { voice({ f: 150, w: 'triangle', a: 0.003, d: 0.12, v: 0.05, lp: 900, dry: S.sfx }); voice({ f: 130, w: 'triangle', a: 0.003, d: 0.12, v: 0.04, lp: 900, at: 0.22, dry: S.sfx }); if (AU.ctx) noise({ f: 4000, q: 0.7, d: 0.2, v: 0.03, bus: S.sfx }); },
};

export const ZA = {
  start(fast) { if (!graph()) return; loadFile(); S.on = true; S.next = 0; S.step = 0; S.nextLoop = 0; if (!S.iv) S.iv = setInterval(schedule, 250); this.sfx('start'); },
  stop() { this.sfx('end'); },
  tick(dt, k, Z) {
    if (!AU.ctx || !S.out) { if (k > 0 && AU.ctx) this.start(); return; }
    const C = AU.ctx, now = C.currentTime, fight = AU.mood === 'kampf' || AU.mood === 'boss';
    const zk = Math.pow(k, 0.8) * ZAC.vol * (fight ? ZAC.fightZwiel : 1), nk = fight ? 1 : 1 - k * (1 - ZAC.normalMin);
    S.out.gain.setTargetAtTime(zk, now, 0.6);
    if (AU.musN) AU.musN.gain.setTargetAtTime(nk, now, 0.6);
    // erst wenn die Phase fast weg ist, hört die eigene Musik auf (Nachhall darf auslaufen)
    if (Z.st === 'out' && k < 0.03 && S.on) { S.on = false; }
    else if (Z.st !== 'off' && k > 0.02 && !S.on) { S.on = true; S.next = 0; S.nextLoop = 0; }
  },
  sfx(k, v) {
    if (!AU.ctx || !S.out || !SFX[k]) return; const now = AU.ctx.currentTime;
    if (S.last[k] && now - S.last[k] < ZAC.sfxGap) return; S.last[k] = now; try { SFX[k](v); } catch (e) { console.warn('zwiel sfx', k, e); }
  },
  // sauberes Ende: alles stoppen, normale Musik wieder voll, keine Intervalle mehr
  reset() {
    S.on = false; if (S.iv) { clearInterval(S.iv); S.iv = 0; }
    for (const s of S.src) try { s.stop(); } catch (e) {} S.src.length = 0;
    if (AU.ctx) { const now = AU.ctx.currentTime; S.out?.gain.setTargetAtTime(0, now, 0.4); AU.musN?.gain.setTargetAtTime(1, now, 0.8); }
    S.last = {};
  },
  state() { return { on: S.on, file: !!S.buf, out: S.out ? +S.out.gain.value.toFixed(3) : null, normal: AU.musN ? +AU.musN.gain.value.toFixed(3) : null }; },
};
