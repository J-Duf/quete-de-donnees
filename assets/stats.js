// Module Statistiques : bascule R / Python des fiches (le choix est gardé dans ce navigateur) et « Copier tout le code ».
// Sans JavaScript, les deux versions du code sont affichées l'une sous l'autre : rien n'est caché.
(() => {
  const CLE = 'qdd:stats-langage', LANGUES = ['r', 'python'];
  const groupe = document.querySelector('[data-bascule-langage]');
  if (groupe) {
    const panneaux = [...document.querySelectorAll('[data-langue-panneau]')];
    const choisir = (l, retenir) => {
      if (!LANGUES.includes(l)) l = 'r';
      panneaux.forEach((p) => { p.hidden = p.dataset.languePanneau !== l; });
      groupe.querySelectorAll('[data-langue]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.langue === l)));
      if (retenir) try { localStorage.setItem(CLE, l); } catch (e) { /* stockage refusé : le choix ne sera pas gardé */ }
    };
    let depart = 'r';
    try { depart = localStorage.getItem(CLE) || 'r'; } catch (e) { /* idem */ }
    if (/^#code-(r|python)$/.test(location.hash)) depart = location.hash.slice(6);
    choisir(depart, false);
    groupe.addEventListener('click', (e) => { const b = e.target.closest('[data-langue]'); if (b) choisir(b.dataset.langue, true); });
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copier-tout]'); if (!b) return;
    const panneau = document.querySelector(`[data-langue-panneau="${b.dataset.copierTout}"]`); if (!panneau) return;
    const code = [...panneau.querySelectorAll('[data-code]')].map((x) => x.textContent.trim()).join('\n\n');
    const avant = b.textContent;
    try { await navigator.clipboard.writeText(code); b.textContent = 'Copié ✔'; } catch (err) { b.textContent = 'Copie impossible : sélectionne le code à la main'; }
    setTimeout(() => { b.textContent = avant; }, 2200);
  });
})();
