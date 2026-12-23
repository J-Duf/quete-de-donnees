// VISUALISEUR PAS À PAS (bloc « trace ») : rejoue une suite d'états calculée AU BUILD par le vrai Python (jamais d'exécution de code dans le navigateur).
// Un état = [ligne sur le point de s'exécuter, variables à cet instant, texte déjà affiché]. Précédent / Suivant / Début / Lecture ; clavier ← → Début Fin ; « mouvement réduit » : pas de lecture automatique.
// Pas de JavaScript ? La « version texte » (details) donne les mêmes étapes en toutes lettres.
(function (g) {
  const calme = () => g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // fonction pure (testée) : ce qui change entre deux étapes
  const changes = (avant, apres) => Object.keys(apres).filter((k) => !avant || avant[k] !== apres[k]);
  function monter(fig) {
    let d; try { d = JSON.parse(fig.querySelector('.trace-data').textContent); } catch { return; }
    const E = d.etapes, lis = [...fig.querySelectorAll('.trace-lignes li')], pos = fig.querySelector('.trace-pos'), corps = fig.querySelector('.trace-vars tbody'), sortie = fig.querySelector('.trace-sortie');
    const b = (a) => fig.querySelector(`[data-trace-act="${a}"]`); let i = 0, timer = 0;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function afficher() {
      const e = E[i], prec = i ? E[i - 1].v : null; lis.forEach((li) => li.classList.toggle('actif', e.l !== null && Number(li.dataset.l) === e.l)); lis.forEach((li) => { if (Number(li.dataset.l) === e.l) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      pos.textContent = e.l === null ? `Étape ${i + 1} sur ${E.length} — le programme est terminé.` : `Étape ${i + 1} sur ${E.length} — la ligne ${e.l} va s'exécuter.`;
      const noms = Object.keys(e.v), ch = new Set(changes(prec, e.v));
      corps.innerHTML = noms.length ? noms.map((k) => `<tr${ch.has(k) ? ' class="change"' : ''}><th scope="row"><code>${esc(k)}</code></th><td><code>${esc(e.v[k])}</code>${ch.has(k) ? ' <span class="meta">(nouveau ou modifié)</span>' : ''}</td></tr>`).join('') : '<tr><td colspan="2" class="meta">Aucune variable pour l\'instant.</td></tr>';
      sortie.textContent = e.o || ''; sortie.hidden = !e.o;
      b('debut').disabled = b('prec').disabled = i === 0; b('suiv').disabled = i === E.length - 1; if (i === E.length - 1) arreter();
    }
    const aller = (n) => { i = Math.max(0, Math.min(E.length - 1, n)); afficher(); };
    function arreter() { if (timer) { clearInterval(timer); timer = 0; } const l = b('lecture'); if (l) { l.textContent = '▶ Lecture'; l.setAttribute('aria-pressed', 'false'); } }
    b('debut').addEventListener('click', () => { arreter(); aller(0); }); b('prec').addEventListener('click', () => { arreter(); aller(i - 1); }); b('suiv').addEventListener('click', () => { arreter(); aller(i + 1); });
    const lec = b('lecture');
    if (calme()) { lec.hidden = true; } else lec.addEventListener('click', () => { if (timer) { arreter(); return; } if (i === E.length - 1) aller(0); lec.textContent = '⏸ Pause'; lec.setAttribute('aria-pressed', 'true'); timer = setInterval(() => aller(i + 1), 1300); });
    fig.addEventListener('keydown', (ev) => { const k = ev.key; if (k === 'ArrowRight') { arreter(); aller(i + 1); } else if (k === 'ArrowLeft') { arreter(); aller(i - 1); } else if (k === 'Home') { arreter(); aller(0); } else if (k === 'End') { arreter(); aller(E.length - 1); } else return; ev.preventDefault(); });
    fig.classList.add('pret'); afficher();
  }
  const tout = () => document.querySelectorAll('figure[data-trace]:not(.pret)').forEach(monter);
  g.QDDTrace = { changes, monter };
  if (typeof document !== 'undefined') { document.addEventListener('DOMContentLoaded', tout); new MutationObserver(tout).observe(document, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
