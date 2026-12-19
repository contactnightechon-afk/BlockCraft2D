// Gemeinsamer Baukasten für Musterbögen/Konzeptblätter mit Abstimmung (Variante wählen, ✓/~/✗, Kommentar, „Ergebnis kopieren“).
// Seite setzt window.SEITE = { key, titel, punkte:[{id, t, text, jetzt:[[bild, beschriftung]], vars:[{k, n, bild|bilder|ausschnitt:[bild, spalte, spalten], p}], frage?}] }
(() => {
  const S = window.SEITE, store = JSON.parse(localStorage[S.key] || '{}'), save = () => localStorage[S.key] = JSON.stringify(store);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const root = document.getElementById('punkte'), toc = document.getElementById('toc');
  const fig = (src, cap, opt = {}) => { const f = el('figure', 'fig' + (opt.big ? ' big' : ''));
    if (opt.cut) { const d = el('div', 'cut'); d.style.backgroundImage = `url(${src})`; d.style.backgroundSize = (opt.cut[1] * 100) + '% 100%'; d.style.backgroundPosition = (opt.cut[1] > 1 ? opt.cut[0] / (opt.cut[1] - 1) * 100 : 0) + '% 0'; d.onclick = () => zoom(src); f.append(d); }
    else { const i = el('img'); i.src = src; i.loading = 'lazy'; i.onclick = () => zoom(src); f.append(i); }
    if (cap) f.append(el('figcaption', null, cap)); return f; };
  const zoom = src => { const z = document.getElementById('zoom'); z.querySelector('img').src = src; z.style.display = 'flex'; };
  document.getElementById('zoom').onclick = e => e.currentTarget.style.display = 'none';
  for (const P of S.punkte) {
    const st = store[P.id] = store[P.id] || {};
    const sec = el('section', 'panel'); sec.id = P.id; toc.append(Object.assign(el('a', null, P.t), { href: '#' + P.id }));
    sec.append(el('h2', null, P.t)); if (P.text) sec.append(el('p', 'lead', P.text));
    if (P.jetzt?.length) { sec.append(el('h3', null, 'Heute im Spiel')); const r = el('div', 'row'); for (const [b, c] of P.jetzt) r.append(fig(b, c)); sec.append(r); }
    if (P.gross) for (const [b, c] of P.gross) sec.append(fig(b, c, { big: true }));
    const vg = el('div', 'vars');
    for (const V of P.vars) { const v = el('div', 'var'); v.dataset.k = V.k;
      v.append(el('b', 'k', V.k + ' · ' + V.n));
      if (V.bild) v.append(fig(V.bild, V.cap || '', {}));
      if (V.ausschnitt) v.append(fig(V.ausschnitt[0], V.cap || '', { cut: [V.ausschnitt[1], V.ausschnitt[2]] }));
      if (V.bilder) { const r = el('div', 'row2'); for (const [b, c] of V.bilder) r.append(fig(b, c)); v.append(r); }
      if (V.p) v.append(el('p', null, V.p));
      const pick = el('button', 'btn pick', 'Diese nehmen'); pick.onclick = () => { st.wahl = st.wahl === V.k ? null : V.k; save(); upd(); }; v.append(pick);
      vg.append(v); }
    sec.append(vg);
    if (P.frage) sec.append(el('p', 'need', P.frage));
    const vo = el('div', 'vote');
    const B = [['g', '✓ Gut'], ['v', '~ Ändern'], ['c', '✗ Nicht gut']].map(([k, t]) => { const b = el('button', 'btn ' + k, t); b.onclick = () => { st.urteil = st.urteil === k ? null : k; save(); upd(); }; vo.append(b); return [k, b]; });
    const inp = el('input'); inp.placeholder = 'Kommentar (z. B. „A, aber mit den Blumen aus C“)'; inp.value = st.kom || ''; inp.oninput = () => { st.kom = inp.value; save(); }; vo.append(inp);
    sec.append(vo); root.append(sec);
    function upd() { for (const v of vg.children) { const on = v.dataset.k === st.wahl; v.classList.toggle('on', on); v.querySelector('.pick').textContent = on ? '✓ gewählt' : 'Diese nehmen'; } for (const [k, b] of B) b.classList.toggle('on', st.urteil === k); }
    upd();
  }
  const U = { g: 'gut', v: 'ändern', c: 'nicht gut' };
  document.getElementById('exp').onclick = () => {
    const t = S.titel + '\n' + S.punkte.map(P => { const s = store[P.id] || {}; return '- ' + P.t + ': ' + (s.wahl ? 'Variante ' + s.wahl : 'keine Variante') + (s.urteil ? ' · ' + U[s.urteil] : '') + (s.kom ? ' · „' + s.kom + '“' : ''); }).join('\n');
    navigator.clipboard?.writeText(t); const b = document.getElementById('exp'); b.textContent = 'kopiert'; setTimeout(() => b.textContent = 'Ergebnis kopieren', 1500);
  };
})();
