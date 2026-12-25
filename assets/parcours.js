// Quête de données — la carte du parcours : état (à faire / en cours / fait) de chaque leçon et module, barres de progression, « reprendre où j'en étais »,
// bouton Commencer / Continuer / Revoir, conseils d'ordre (jamais bloquants). Les données viennent du HTML construit (#plan-parcours) et de la progression locale.
(function () {
  'use strict';
  const Q = window.QDD, planEl = document.getElementById('plan-parcours'); if (!Q || !planEl) return;
  const plan = JSON.parse(planEl.textContent), ETAT = { 'a-faire': 'à faire', 'en-cours': 'en cours', fait: 'fait' }, ICONE = { 'a-faire': '○', 'en-cours': '◐', fait: '✔' };
  const racine = (p) => document.body.dataset.piste ? '' : p + '/';   // sur la page globale, les liens passent par le dossier de la piste

  function etatLecon(e, p, l) {
    const faites = Q.etapesFaites(e, p, l), n = faites.filter(Boolean).length, st = e.lecons[Q.cleLecon(p, l.id)];
    return { n, total: faites.length, etat: n === faites.length ? 'fait' : n > 0 || (st && st.etape > 0) ? 'en-cours' : 'a-faire', etape: st ? st.etape : 0, faites };
  }
  function maj() {
    const e = Q.lire(); let faitesTot = 0, totTot = 0, minutes = 0, reprise = null; const etatModule = {}, caches = window.QDDAffichage ? window.QDDAffichage.masques() : [];   // un cours masqué (barre du haut) ne compte plus dans le résumé ni dans la reprise
    for (const p of Object.keys(plan)) for (const m of plan[p]) {
      const li = document.querySelector(`[data-module="${m.id}"][data-piste="${p}"]`); if (!li || !m.lecons.length) continue;
      const es = m.lecons.map((l) => ({ l, ...etatLecon(e, p, l) })), nF = es.filter((x) => x.etat === 'fait').length, enCours = es.find((x) => x.etat === 'en-cours'), prochaine = enCours || es.find((x) => x.etat === 'a-faire');
      const stM = nF === es.length ? 'fait' : nF > 0 || enCours || es.some((x) => x.n > 0) ? 'en-cours' : 'a-faire'; etatModule[p + ':' + m.id] = stM;
      li.dataset.etat = stM; li.classList.toggle('fait', stM === 'fait'); li.classList.toggle('encours', stM === 'en-cours');
      const sm = li.querySelector('[data-statut-module]'); sm.textContent = ETAT[stM]; sm.className = 'etat ' + (stM === 'fait' ? 'ok' : stM === 'en-cours' ? 'cours' : 'plus');
      const pctM = Math.round(100 * es.reduce((s, x) => s + x.n, 0) / es.reduce((s, x) => s + x.total, 0));
      li.querySelector('[data-module-prog]').textContent = `${nF} leçon${nF > 1 ? 's' : ''} sur ${es.length} terminée${nF > 1 ? 's' : ''} · ${pctM} %`; li.querySelector('.barre i').style.width = pctM + '%';
      const cta = li.querySelector('[data-cta]');
      if (stM === 'fait') { cta.textContent = 'Revoir'; cta.classList.add('sec'); cta.href = racine(p) + `lecons/${m.lecons[0].id}.html`; }
      else { cta.textContent = stM === 'en-cours' ? `Continuer : ${prochaine.l.titre}` : 'Commencer'; cta.classList.toggle('sec', false); cta.href = racine(p) + `lecons/${prochaine.l.id}.html` + (prochaine.etape > 0 && prochaine.etat === 'en-cours' ? '#etape-' + prochaine.etape : ''); }
      es.forEach((x) => {
        const c = li.querySelector(`[data-lecon-carte="${x.l.id}"]`); if (!c) return;
        c.dataset.etat = x.etat; c.querySelector('.st').textContent = ICONE[x.etat]; const s = c.querySelector('[data-statut-lecon]'); s.textContent = x.etat === 'en-cours' ? `en cours (${x.n}/${x.total})` : ETAT[x.etat]; s.className = 'etat ' + (x.etat === 'fait' ? 'ok' : x.etat === 'en-cours' ? 'cours' : 'plus');
        if (!caches.includes(p)) { faitesTot += x.etat === 'fait' ? 1 : 0; totTot++; if (x.etat !== 'fait') minutes += x.l.duree * (1 - x.n / x.total); }
      });
      if (stM === 'en-cours' && !li.dataset.ouvert) { li.querySelector('details.module-detail').open = true; li.dataset.ouvert = '1'; }
    }
    // cartes de la grille « Leçons » : même état que la carte du parcours
    for (const p of Object.keys(plan)) for (const m of plan[p]) for (const l of m.lecons) { const c = document.querySelector(`[data-lecon-grille="${l.id}"]`); if (!c) continue; const x = etatLecon(e, p, l), s = c.querySelector('[data-statut-grille]'); s.textContent = x.etat === 'en-cours' ? `en cours (${x.n}/${x.total})` : ETAT[x.etat]; s.className = 'etat ' + (x.etat === 'fait' ? 'ok' : x.etat === 'en-cours' ? 'cours' : 'plus'); c.dataset.etat = x.etat; }
    // conseils d'ordre : « fait » ou « pas encore fait » (jamais un verrou)
    document.querySelectorAll('[data-prereq]').forEach((s) => { const li = s.closest('[data-module]'), p = li.dataset.piste, ids = s.dataset.prereq.split(',').filter(Boolean), ok = ids.every((i) => etatModule[p + ':' + i] === 'fait'); s.textContent = ids.length ? (ok ? '· ✔ déjà fait' : '· pas encore fait') : ''; });
    // reprendre où j'en étais
    const zone = document.querySelector('[data-reprendre]');
    if (zone) {
      const pist = document.body.dataset.piste, d = pist ? e.dernier[pist] : e.dernier._, h = d && d.href;
      let cible = null;
      if (d && h) { const p = d.href.match(/\/(r|sql|python)\/lecons\//)?.[1] || pist, l = plan[p]?.flatMap((m) => m.lecons).find((x) => x.id === d.id); if (l && !caches.includes(p)) { const s = etatLecon(e, p, l); if (s.etat !== 'fait') cible = { p, l, s }; } }
      if (cible) { zone.innerHTML = Q.carteReprise({ ...d, nb: cible.s.total, etape: cible.s.etape, etapeTitre: cible.l.etapes[cible.s.etape]?.titre || d.etapeTitre }); zone.style.setProperty('--c', d.couleur || ''); zone.hidden = false; }
      else zone.hidden = true;
    }
    const r = document.querySelector('[data-resume]');
    if (r) r.innerHTML = totTot ? `<b>${faitesTot}</b> leçon${faitesTot > 1 ? 's' : ''} terminée${faitesTot > 1 ? 's' : ''} sur ${totTot} · environ <b>${Math.round(minutes)}</b> min restantes` : '';
    Q.filtrer();
  }
  document.addEventListener('click', (ev) => { const t = ev.target.closest('.module-titre, .module-resume'); if (t) { const d = t.closest('.module-carte').querySelector('details.module-detail'); d.open = !d.open; } });
  document.addEventListener('qdd:maj', maj); document.addEventListener('qdd:affichage', maj); maj();
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t && t.matches('[data-module]')) { const d = t.querySelector('details.module-detail'); if (d) d.open = true; } }
})();
