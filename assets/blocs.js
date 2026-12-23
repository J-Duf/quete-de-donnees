// Quête de données — comportements des blocs de leçon : infobulles du glossaire, exemples à variantes, transformations animées,
// cartes mémoire, explorateur de jeu de données. Rien n'est calculé ici : le contenu vient du HTML construit avec les vraies sorties de R / SQLite.
// Sans JavaScript, tout reste lisible (les variantes sont toutes visibles, la transformation montre l'avant et l'après, les cartes les deux faces).
(function () {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ico = (n) => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
  const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- infobulles du glossaire : survol, focus, clic / toucher ; Échap ferme ----------
  let bulle = null, source = null;
  function fermerBulle() { if (bulle) { bulle.remove(); bulle = null; } if (source) { source.removeAttribute('aria-describedby'); source.setAttribute('aria-expanded', 'false'); source = null; } }
  function ouvrirBulle(b) {
    if (source === b) return; fermerBulle(); source = b;
    bulle = document.createElement('div'); bulle.className = 'gl-bulle'; bulle.id = 'gl-bulle'; bulle.setAttribute('role', 'tooltip'); bulle.textContent = b.dataset.def;
    document.body.append(bulle); b.setAttribute('aria-describedby', 'gl-bulle'); b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect(), w = bulle.offsetWidth, h = bulle.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    const dessous = r.bottom + 8 + h < innerHeight || r.top - 8 - h < 0;
    bulle.style.left = x + scrollX + 'px'; bulle.style.top = (dessous ? r.bottom + 8 : r.top - 8 - h) + scrollY + 'px';
  }
  document.addEventListener('click', (ev) => { const b = ev.target.closest('button.gl'); if (b) { source === b ? fermerBulle() : ouvrirBulle(b); ev.preventDefault(); } else if (!ev.target.closest('.gl-bulle')) fermerBulle(); });
  document.addEventListener('mouseover', (ev) => { const b = ev.target.closest && ev.target.closest('button.gl'); if (b && matchMedia('(hover: hover)').matches) ouvrirBulle(b); });
  document.addEventListener('mouseout', (ev) => { const b = ev.target.closest && ev.target.closest('button.gl'); if (b && source === b && document.activeElement !== b) fermerBulle(); });
  document.addEventListener('focusin', (ev) => { const b = ev.target.closest && ev.target.closest('button.gl'); if (b) ouvrirBulle(b); else if (source && !ev.target.closest('.gl-bulle')) fermerBulle(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fermerBulle(); });
  addEventListener('scroll', fermerBulle, { passive: true });

  // ---------- exemples à variantes ----------
  document.querySelectorAll('.exemple').forEach((ex) => {
    const ctl = ex.querySelector('.controles'); if (ctl) ctl.hidden = false;
    const choisi = () => [...ex.querySelectorAll('.axe')].map((a) => a.querySelector('[aria-pressed="true"]').dataset.val).join('-');
    ex.addEventListener('click', (ev) => {
      const b = ev.target.closest('.chip[data-axe]'); if (!b) return;
      b.closest('.axe').querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const cle = choisi(); ex.querySelectorAll('.variante').forEach((v) => v.classList.toggle('sel', v.dataset.cle === cle));
      const v = ex.querySelector('.variante.sel'); if (v) { const s = v.querySelector('.variante-l'); if (s) s.setAttribute('aria-live', 'polite'); }
    });
  });

  // ---------- transformations animées : 3 phases (départ, action, résultat) ----------
  document.querySelectorAll('.transfo').forEach((f) => {
    const ctl = f.querySelector('.transfo-ctl'), leg = f.querySelector('.transfo-legende'), textes = JSON.parse(leg.dataset.textes), max = Number(f.dataset.phases) - 1;
    let phase = 0, minuteur = null;
    const prec = f.querySelector('[data-t="prec"]'), suiv = f.querySelector('[data-t="suiv"]'), auto = f.querySelector('[data-t="auto"]'), pos = f.querySelector('.phase-n');
    function aller(p) {
      phase = Math.max(0, Math.min(max, p)); f.dataset.phase = String(phase); leg.textContent = textes[phase]; pos.textContent = `Étape ${phase + 1} sur ${max + 1}`;
      prec.disabled = phase === 0; suiv.disabled = phase === max; if (phase === max) arret();
    }
    function arret() { clearInterval(minuteur); minuteur = null; auto.setAttribute('aria-pressed', 'false'); auto.innerHTML = ico('play') + ' Lecture'; }
    f.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-t]'); if (!b) return; const t = b.dataset.t;
      if (t === 'debut') { arret(); aller(0); } else if (t === 'prec') { arret(); aller(phase - 1); } else if (t === 'suiv') { arret(); aller(phase + 1); }
      else if (t === 'auto') { if (minuteur) { arret(); return; } if (phase === max) aller(0); auto.setAttribute('aria-pressed', 'true'); auto.innerHTML = ico('pause') + ' Pause'; minuteur = setInterval(() => aller(phase + 1), mouvementReduit() ? 3500 : 2400); }
    });
    ctl.hidden = false; f.querySelector('.seul-sans-js')?.remove(); aller(0);
  });

  // ---------- cartes mémoire : retourner ----------
  document.addEventListener('click', (ev) => { const c = ev.target.closest('.carte-m'); if (c) c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true')); });

  // ---------- explorateur de jeu de données : tri, filtre, pages ----------
  document.querySelectorAll('.donnees').forEach((d) => {
    const bouton = d.querySelector('.don-explorer'), data = d.querySelector('.don-data'); if (!bouton || !data) return;
    const D = JSON.parse(data.textContent), nombre = (t) => ['numeric', 'integer', 'INTEGER', 'REAL'].includes(t);
    let tri = { c: -1, sens: 1 }, page = 0, q = ''; const TAILLE = 10;
    const cell = (v) => (v === null ? `<span class="na" title="valeur manquante">${D.na}</span>` : esc(String(v)));
    function rendre() {
      let L = D.rows.map((r, i) => ({ r, i })).filter((x) => !q || x.r.some((v) => v !== null && String(v).toLowerCase().includes(q)));
      if (tri.c >= 0) L.sort((a, b) => { const x = a.r[tri.c], y = b.r[tri.c]; if (x === null) return 1; if (y === null) return -1; return (nombre(D.cols[tri.c].type) ? x - y : String(x).localeCompare(String(y), 'fr')) * tri.sens; });
      const n = L.length, pages = Math.max(1, Math.ceil(n / TAILLE)); page = Math.min(page, pages - 1); const vue = L.slice(page * TAILLE, page * TAILLE + TAILLE);
      d.querySelector('.don-apercu').innerHTML = `<div class="tbl-scroll"><table class="apercu"><caption class="sr-only">${n} lignes${tri.c >= 0 ? ', triées par ' + esc(D.cols[tri.c].nom) : ''}</caption><thead><tr>${D.cols.map((c, j) => `<th scope="col" aria-sort="${tri.c === j ? (tri.sens > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="tri" data-c="${j}">${esc(c.nom)} <span aria-hidden="true">${tri.c === j ? (tri.sens > 0 ? '▲' : '▼') : '↕'}</span></button></th>`).join('')}</tr></thead><tbody>${vue.map((x) => `<tr>${x.r.map((v, j) => `<td${nombre(D.cols[j].type) ? ' class="n"' : ''}>${cell(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      d.querySelector('.don-pied').innerHTML = `<label class="don-filtre">Filtrer : <input type="search" value="${esc(q)}" aria-label="Filtrer les lignes" placeholder="un mot, un nombre…"></label> <span role="status">${n} ligne${n > 1 ? 's' : ''}${D.total > D.rows.length ? ` (aperçu des ${D.rows.length} premières sur ${D.total} : le fichier à télécharger contient tout)` : ''}</span> <span class="pages"><button type="button" data-p="-1" ${page === 0 ? 'disabled' : ''} aria-label="Page précédente">‹</button> page ${page + 1} / ${pages} <button type="button" data-p="1" ${page >= pages - 1 ? 'disabled' : ''} aria-label="Page suivante">›</button></span>`;
    }
    d.addEventListener('click', (ev) => {
      const t = ev.target.closest('button.tri'), p = ev.target.closest('button[data-p]'); if (!t && !p) return;
      if (t) { const c = Number(t.dataset.c); tri = tri.c === c ? { c, sens: -tri.sens } : { c, sens: 1 }; page = 0; rendre(); d.querySelector(`button.tri[data-c="${c}"]`).focus(); }
      else { page += Number(p.dataset.p); rendre(); d.querySelector(`button[data-p="${p.dataset.p}"]`)?.focus(); }
    });
    d.addEventListener('input', (ev) => { if (ev.target.matches('.don-filtre input')) { q = ev.target.value.toLowerCase(); page = 0; const pos = ev.target.selectionStart; rendre(); const i = d.querySelector('.don-filtre input'); i.focus(); i.setSelectionRange(pos, pos); } });
    const lancer = () => { bouton.hidden = true; rendre(); };
    if (d.dataset.plein) lancer(); else { bouton.hidden = false; bouton.addEventListener('click', lancer); }
  });
})();
