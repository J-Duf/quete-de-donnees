// Quête de données — schémas interactifs (Sxx) : le module d'un schéma (schemas/interactifs/Sxx.js) ne se charge qu'au clic sur « Voir pas à pas ».
// Étapes suivant / précédent, variantes, lecture automatique, flèches du clavier. Aucun réseau : les fichiers sont ceux du site (assets/schemas/).
(function () {
  'use strict';
  const base = ((document.querySelector('script[src*="assets/schemas.js"]') || { src: '' }).src || '').replace(/schemas\.js.*$/, 'schemas/'), deja = {};
  const charge = (src) => (deja[src] = deja[src] || new Promise((ok, ko) => { const s = document.createElement('script'); s.src = base + src; s.onload = ok; s.onerror = () => ko(new Error(src)); document.head.append(s); }));
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, at, ...kids) => { const e = document.createElement(tag); for (const k in at || {}) { if (k === 'class') e.className = at[k]; else if (k === 'text') e.textContent = at[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), at[k]); else e.setAttribute(k, at[k]); } kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
  document.querySelectorAll('.schema-s [data-sch="pas"]').forEach((b) => { b.hidden = false; });
  let n = 0;

  function monter(figure, S) {
    const L = window.QDD_LIB, uid = 'sx' + (++n), st = { i: 0, v: S.variantes ? S.variantes.options[0].id : null, lecture: null };
    const vue = figure.querySelector('.schema-vue'), actions = figure.querySelector('.schema-actions');
    const fig = el('div', { class: 'fig', tabindex: '0', role: 'group', 'aria-roledescription': 'schéma interactif', 'aria-label': `${S.id} — ${S.titre}. Flèches gauche et droite : changer d'étape.` });
    const pre = S.sql ? el('pre', { class: 'console', tabindex: '0', 'aria-label': (S.piste === 'R' ? 'Code R' : S.piste === 'Python' ? 'Code Python' : 'Requête SQL') + ' de ce schéma' }) : null;
    const cap = el('div', { class: 'cap', 'aria-live': 'polite' }), dots = el('div', { class: 'dots', role: 'group', 'aria-label': 'Aller à une étape' });
    const bPrec = el('button', { type: 'button', class: 'chip', onclick: () => aller(-1) }, '◀ Précédente'), bSuiv = el('button', { type: 'button', class: 'chip primaire', onclick: () => aller(1) }, 'Suivante ▶'), bLect = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => lecture() }, '▶ Lecture');
    const variantes = S.variantes ? el('div', { class: 'variantes', role: 'radiogroup', 'aria-label': S.variantes.titre }, el('span', { class: 'axe-l', text: S.variantes.titre + ' :' }), S.variantes.options.map((o, k) => el('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': k === 0 ? 'true' : 'false', 'data-v': o.id, text: o.label, onclick: () => { st.v = o.id; st.i = Math.min(st.i, etapes().length - 1); rendre(); } }))) : null;
    const etapes = () => L.cle(S, st.v);
    function aller(d) { arret(); st.i = Math.max(0, Math.min(etapes().length - 1, st.i + d)); rendre(); }
    function arret() { if (st.lecture) { clearInterval(st.lecture); st.lecture = null; bLect.setAttribute('aria-pressed', 'false'); bLect.textContent = '▶ Lecture'; } }
    function lecture() { if (st.lecture) { arret(); return; } if (st.i >= etapes().length - 1) st.i = 0; rendre(); bLect.setAttribute('aria-pressed', 'true'); bLect.textContent = '❚❚ Pause'; st.lecture = setInterval(() => { if (st.i >= etapes().length - 1) { arret(); return; } st.i++; rendre(); }, reduit() ? 4200 : 2800); }
    function rendre() {
      const E = etapes(), e = E[st.i], N = E.length;
      fig.innerHTML = L.svg(S, st.i, st.v, { uid }); const svg = fig.querySelector('svg'); if (svg && S.vb) svg.style.minWidth = S.vb[0] + 'px';
      if (pre) pre.textContent = S.sql(st.v, st.i);
      cap.replaceChildren(el('p', { class: 'etape-n', text: `Étape ${st.i + 1} sur ${N}` }), el('h4', { class: 'etape-t', text: L.txt(e.titre, st.v) }), el('p', { class: 'etape-x', text: L.txt(e.texte, st.v) }));
      dots.replaceChildren(...E.map((x, k) => el('button', { type: 'button', class: 'dot' + (k === st.i ? ' on' : ''), 'aria-label': `Étape ${k + 1} : ${L.txt(x.titre, st.v)}`, 'aria-current': k === st.i ? 'step' : 'false', text: String(k + 1), onclick: () => { arret(); st.i = k; rendre(); } })));
      bPrec.disabled = st.i === 0; bSuiv.disabled = st.i === N - 1;
      if (variantes) variantes.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === st.v)));
    }
    fig.addEventListener('keydown', (ev) => { if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = ev.key; if (k === 'ArrowRight' || k === 'ArrowDown') aller(1); else if (k === 'ArrowLeft' || k === 'ArrowUp') aller(-1); else if (k === 'Home') { arret(); st.i = 0; rendre(); } else if (k === 'End') { arret(); st.i = etapes().length - 1; rendre(); } else if (k === 'p' || k === 'P') lecture(); else return; ev.preventDefault(); ev.stopPropagation(); });
    vue.replaceChildren(...[variantes, el('div', { class: 'schema-fig' }, fig), pre, cap, dots, el('div', { class: 'cmd' }, bPrec, bSuiv, bLect)].filter(Boolean));
    actions.querySelector('[data-sch]').remove(); rendre(); fig.focus({ preventScroll: true });
  }

  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-sch="pas"]'); if (!b) return;
    const figure = b.closest('.schema-s'), id = figure.dataset.schema; b.disabled = true; b.textContent = 'Chargement…';
    try { await charge('donnees.js'); await charge('interactifs/_lib.js'); await charge(`interactifs/${id}.js`); monter(figure, window.QDD_SCHEMAS[id]); }
    catch { b.disabled = false; b.textContent = 'Impossible de charger le pas à pas (réessaie)'; }
  });
})();
