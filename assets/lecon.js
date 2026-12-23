// Quête de données — la leçon en étapes : une étape à la fois, barre de progression, sommaire, flèches du clavier, étape sauvegardée automatiquement,
// XP par étape (via window.QDD défini dans app.js). Sans JavaScript, toutes les étapes sont affichées à la suite.
(function () {
  'use strict';
  const Q = window.QDD, planEl = document.getElementById('plan-lecon'); if (!Q || !planEl) return;
  const plan = JSON.parse(planEl.textContent), P = plan.piste, cle = Q.cleLecon(P, plan.id);
  const sections = [...document.querySelectorAll('.etape')], N = sections.length, article = document.querySelector('article.lecon');
  const barre = document.querySelector('.barre-etapes'), titre = document.querySelector('.etape-titre'), pos = document.querySelector('.lecon-pos');
  const prec = document.querySelector('[data-nav="prec"]'), suiv = document.querySelector('[data-nav="suiv"]'), liens = [...document.querySelectorAll('.sommaire [data-go]')];
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1;

  const exosReussis = (k) => { const e = Q.lire(), x = plan.etapes[k]; return x.ex.length > 0 && x.ex.every((i) => (e.ex[i] || {}).ok); };
  function enregistrer(i) {
    const e = Q.lire(), st = e.lecons[cle] || (e.lecons[cle] = { etape: 0, faites: [] });
    st.etape = i; e.dernier[P] = { href: location.pathname, titre: plan.titre, id: plan.id, module: plan.moduleTitre, couleur: plan.couleur, etape: i, nb: N, etapeTitre: plan.etapes[i].titre }; e.dernier._ = e.dernier[P]; Q.ecrire(e);
  }
  function afficher(i, { focus } = {}) {
    i = Math.max(0, Math.min(N - 1, i)); const change = i !== cur; cur = i;
    sections.forEach((s, k) => s.classList.toggle('active', k === i));
    barre.setAttribute('aria-valuenow', String(i + 1)); barre.firstElementChild.style.width = Math.round(100 * (i + 1) / N) + '%';
    titre.querySelector('.et-pos').textContent = i === 0 ? 'Présentation' : i === N - 1 ? 'Bilan' : `Étape ${i} sur ${N - 2}`;   // T-10 : le compteur est celui annoncé (Présentation et Bilan encadrent les étapes)
     titre.querySelector('.et-nom').textContent = plan.etapes[i].titre; pos.textContent = `${i + 1} / ${N}`;
    prec.disabled = i === 0; suiv.hidden = i === N - 1; document.querySelector('.lecon-nav').classList.toggle('fin', i === N - 1);
    history.replaceState(null, '', '#etape-' + i); enregistrer(i);
    if (i === N - 1) { Q.validerEtape(P, plan, N - 1); Q.verifierLecon(P, plan); }
    rafraichir();
    if (change) { const h = sections[i].querySelector('h2'); if (focus) h.focus({ preventScroll: true }); article.scrollIntoView({ behavior: reduit() ? 'auto' : 'smooth', block: 'start' }); }
  }
  function suivant() {
    if (cur >= N - 1) return; const x = plan.etapes[cur];
    if (!x.ex.length || exosReussis(cur)) Q.validerEtape(P, plan, cur);   // une étape d'exercices non réussie peut être passée, mais ne compte pas comme faite
    afficher(cur + 1, { focus: true });
  }
  const precedent = () => { if (cur > 0) afficher(cur - 1, { focus: true }); };

  function rafraichir() {
    const e = Q.lire(), faites = Q.etapesFaites(e, P, plan), x = plan.etapes[cur];
    if (x.ex.length && faites[cur] && !(e.lecons[cle] || { faites: [] }).faites.includes(x.id)) { Q.validerEtape(P, plan, cur); return; }   // exercices réussis : l'étape est faite (déclenche un nouveau rafraîchissement)
    liens.forEach((a, k) => {
      a.querySelector('.st').textContent = k === cur ? '●' : faites[k] ? '✔' : '○'; a.parentElement.classList.toggle('fait', faites[k]); a.parentElement.classList.toggle('courante', k === cur);
      if (k === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      a.querySelector('.st-sr').textContent = faites[k] ? ' (terminée)' : k === cur ? ' (étape en cours)' : ' (à faire)';
    });
    const contenu = faites.slice(1, N - 1), n = contenu.filter(Boolean).length, prog = document.querySelector('[data-lecon-prog]');
    if (prog) prog.innerHTML = `<b>${'■'.repeat(n)}${'□'.repeat(contenu.length - n)}</b> ${n} sur ${contenu.length} étape${contenu.length > 1 ? 's' : ''} terminée${n > 1 ? 's' : ''}`;
    const pret = x.ex.length > 0 && faites[cur]; suiv.classList.toggle('pret', pret);
    suiv.textContent = cur === 0 ? 'Commencer →' : x.ex.length && !faites[cur] ? 'Passer →' : 'Suivant →';
    if (cur === N - 1) Q.verifierLecon(P, plan);   // si les dernières étapes viennent d'être faites depuis le bilan
    const bilan = document.querySelector('[data-bilan]');
    if (bilan) { const reste = faites.slice(0, N - 1).map((f, k) => (f ? null : k)).filter((k) => k !== null); bilan.innerHTML = !reste.length ? '✔ <b>Leçon terminée !</b> Toutes les étapes sont faites.' : `Il reste ${reste.length} étape${reste.length > 1 ? 's' : ''} à faire pour terminer la leçon : ${reste.map((k) => `<button type="button" class="chip" data-go="${k}">${Q.esc(plan.etapes[k].titre)}</button>`).join(' ')}`; }
  }

  document.addEventListener('qdd:maj', () => { if (cur >= 0) rafraichir(); });
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-go]'), n = ev.target.closest('[data-nav]');
    if (a) { ev.preventDefault(); afficher(Number(a.dataset.go), { focus: true }); }
    else if (n) { const k = n.dataset.nav; if (k === 'suiv') suivant(); else if (k === 'prec') precedent(); else if (k === 'debut') afficher(0, { focus: true }); }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.target.closest('input,textarea,select,[contenteditable],dialog,details>summary')) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); suivant(); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); precedent(); }
  });

  // départ : l'étape de l'adresse (#etape-3) ; sinon celle où l'on s'était arrêté (sauf leçon finie) ; sinon la présentation
  const h = location.hash.match(/^#etape-(\d+)$/), st = Q.lire().lecons[cle]; let debut = 0, reprise = false;
  if (h && Number(h[1]) < N) debut = Number(h[1]); else if (st && st.etape > 0 && st.etape < N - 1) { debut = st.etape; reprise = true; }
  if (matchMedia('(max-width: 980px)').matches) document.querySelector('.sommaire')?.removeAttribute('open');
  afficher(debut);
  if (reprise) { const b = document.createElement('p'); b.className = 'reprise-bandeau'; b.setAttribute('role', 'status'); b.innerHTML = `↩ Tu reprends là où tu t'étais arrêté·e : étape ${debut + 1} sur ${N}. <button type="button" class="chip" data-nav="debut">Recommencer au début</button>`; article.querySelector('.lecon-corps').before(b); b.querySelector('button').addEventListener('click', () => b.remove()); }
})();
