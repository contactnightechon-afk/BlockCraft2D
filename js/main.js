// Start: Laden, Titelbild, Spielschleife, Autospeichern
import { loadData, DB } from './data.js';
import { loadArt } from './art.js';
import { initRender, draw, R, resize } from './render.js';
import { CEL } from './celshade.js';
import { G, update, newGame, listSaves, applySave, saveGame, deleteSave, freeSlot, UI } from './game.js';
import { initUI, frameUI, registerCustom, refresh } from './ui.js';
import { audioInit, setMood, sfx, setVol, AU } from './audio.js';
import { CHAPTERS } from './story.js';
import { $, el } from './util.js';
import './zwiel.js'; // Weltphase „Zwiel“ (meldet sich bei phase.js an)
import './mobtraits.js'; // eigene Mechaniken für Tiere und Monster (docs/MECHANIKEN.md)

const bar = p => { const b = $('#load i'); if (b) b.style.width = Math.round(p * 100) + '%'; };
async function boot() {
  try {
    await loadData(bar); await loadArt(bar); registerCustom(); bar(1);
  } catch (e) { $('#load-t').textContent = 'Fehler beim Laden: ' + e.message; console.error(e); return; }
  if (localStorage.bcpMus) AU.vol.mus = +localStorage.bcpMus; if (localStorage.bcpSfx) AU.vol.sfx = +localStorage.bcpSfx;
  initRender($('#game')); initUI();
  const saves = await listSaves();
  $('#loading').classList.add('done'); setTimeout(() => $('#loading').remove(), 600);
  title(saves);
  // Prüfstand (nur im Testfenster): spielt die Geschichte in vielen Welten automatisch durch (tools/pruefstand_story.js)
  if (/[?&]nosave/.test(location.search) && /[?&]pruefstand/.test(location.search)) import('../tools/pruefstand_story.js').then(m => { window.PSM = m; m.auto(); });
  if (/[?&]nosave/.test(location.search) && /[?&]bilder/.test(location.search)) import('../tools/pruefstand_bilder.js').then(m => { window.PBM = m; m.auto(); });
}
// Titelbild: Liste der Welten (neueste oben, antippen = weiterspielen, × = löschen) und „Neues Abenteuer“ (eigener, neuer Platz)
const WNAMES = ['Morgenland', 'Silberau', 'Eichenhall', 'Wolkenmoor', 'Sternfels', 'Bernsteintal', 'Nebelgrund', 'Glutheide', 'Mondwasser', 'Kupferbucht', 'Hainmark', 'Lichtenruh'];
function title(saves) {
  const T = $('#title'); T.classList.add('on');
  const box = $('#t-btns'); box.innerHTML = '';
  if (/[?&]nosave/.test(location.search)) box.append(el('div', 't-note', 'Testfenster: Spielstände hier sind von deinen echten getrennt.'));
  let going = false;
  const go = async (save) => {
    if (going) return; going = true; // Doppel-Tipp startete zwei Spielschleifen → doppeltes Tempo
    audioInit(); setVol('mus', AU.vol.mus); setVol('sfx', AU.vol.sfx); sfx('portal');
    T.classList.add('out');
    if (!save) { const seed = (Math.random() * 1e9) | 0; newGame(seed); G.slot = freeSlot(saves); G.worldName = WNAMES[(seed >>> 3) % WNAMES.length]; saveGame().catch(() => 0); }
    else { G.slot = save.slot; applySave(save.d); G.worldName ||= 'Welt ' + save.slot.replace('slot', ''); }
    setTimeout(() => { T.remove(); start(!save); }, 700);
  };
  const list = el('div', 't-saves');
  saves.forEach((s, i) => { const d = s.d, row = el('div', 't-save');
    const b = el('button', 'tbtn' + (i === 0 ? ' gold' : ''), `${i === 0 ? 'Weiterspielen: ' : ''}${d.name || 'Welt ' + s.slot.replace('slot', '')}<small>Tag ${d.day} · Stufe ${d.lv} · ${fmtTime(d.playTime)} · ${fmtWhen(d.saved)}</small>`);
    b.onclick = () => go(s);
    const x = el('button', 't-del', '×'); x.title = 'Welt löschen';
    x.onclick = async () => { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Löschen?'; x.classList.add('sure'); sfx?.('click'); setTimeout(() => { if (x.isConnected) { delete x.dataset.sure; x.textContent = '×'; x.classList.remove('sure'); } }, 3000); return; }
      await deleteSave(s.slot); saves.splice(saves.indexOf(s), 1); title(saves); };
    row.append(b, x); list.append(row); });
  if (saves.length) box.append(list);
  const n = el('button', 'tbtn' + (saves.length ? '' : ' gold'), 'Neues Abenteuer<small>' + (saves.length ? 'neue Welt – deine anderen bleiben erhalten' : 'eine neue Welt entsteht') + '</small>');
  n.onclick = () => go(null); box.append(n);
  addEventListener('pointerdown', () => { audioInit(); setMood('title'); }, { once: true });
}
const fmtWhen = t => { if (!t) return ''; const d = new Date(t), now = new Date(), same = d.toDateString() === now.toDateString(), hm = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); return same ? 'heute ' + hm : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }) + ' ' + hm; };
const fmtTime = s => { s = s || 0; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} Std ${m} Min` : `${m} Min`; };
function start(fresh) {
  document.body.classList.add('playing'); refresh();
  if (fresh) setTimeout(() => UI.chapter?.(CHAPTERS[0]), 400);
  let last = performance.now(), acc = 0;
  // Grafik-Automatik: misst nach dem Start je 5 s die echte Bildrate. Unter 45 Bildern: Pixeldichte 1; danach unter 38: ohne Cel-Shading
  const Q = { t0: performance.now() + 3000, sum: 0, n: 0, step: 0 };
  const quality = ft => {
    if ((localStorage.bcpGfx || 'auto') !== 'auto' || Q.step >= 2 || performance.now() < Q.t0 || ft > 200) return;
    Q.sum += ft; Q.n++; if (Q.sum < 5000) return; const fps = 1000 * Q.n / Q.sum; Q.sum = Q.n = 0;
    if (Q.step === 0) { Q.step = 1; if (fps < 45 && (devicePixelRatio || 1) > 1) { R.low = 1; resize(); UI.toast?.('Grafik automatisch auf „Schnell“ gestellt (Optionen → Grafik)'); return; } }
    if (Q.step === 1 && fps < 38) { Q.step = 2; CEL.on = false; UI.toast?.('Licht & Schatten aus, damit es flüssig bleibt (Optionen)'); }
    else Q.step = 2;
  };
  const loop = t => {
    // Bildschirme mit 120/144 Hz: jedes zweite Bild auslassen (höchstens ~60–72 Bilder je s) – halbe Arbeit, kühleres Handy
    if (t - last < 10) { requestAnimationFrame(loop); return; }
    const ft = t - last, dt = Math.min(0.05, ft / 1000); last = t; quality(ft);
    try { update(dt); draw(G, dt); frameUI(dt); } catch (e) { console.error(e); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  // Speichern: kurz nach dem Start (sonst gibt es beim frühen Verlassen gar keinen Stand), dann alle 20 s und beim Verlassen der Seite
  const autosave = () => { if (!G.dead) saveGame().catch(e => console.warn('Speichern', e)); };
  setTimeout(autosave, 4000); setInterval(autosave, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });
  addEventListener('pagehide', autosave);
}
boot();
window.G = G; // für Tests in der Konsole
