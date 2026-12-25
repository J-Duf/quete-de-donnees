// « Choisir le bon test » : arbre de décision. Les données (questions, feuilles, titres des fiches) sont écrites dans la page par le build :
// ici on ne calcule rien, on navigue. Deux vues sur les MÊMES données :
//  - « Pas à pas » : une question à la fois ;
//  - « L'arbre en entier » : du haut vers le bas, chaque question se déplie en ses réponses ; une branche à la fois (sélecteur), « tout voir » ajuste à la fenêtre.
// Chaque feuille renvoie à la fiche du test (même page, comme un lien du site). Sans JavaScript : la liste complète de l'arbre est dans la page.
(() => {
  const racineEl = document.getElementById('arbre-interactif'), brut = document.getElementById('arbre-stats-donnees');
  if (!racineEl || !brut) return;
  const { racine, noeuds, fiches } = JSON.parse(brut.textContent);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
  // « fiche mon-id » dans un texte devient un lien quand la fiche existe
  const avecLiens = (texte) => {
    const frag = document.createDocumentFragment(); let reste = texte;
    for (const m of texte.matchAll(/fiche (?:« )?([a-z0-9]+(?:-[a-z0-9]+)*)(?: »)?/g)) {   // « fiche mon-id » ou « fiche « mon-id » »
      if (!fiches[m[1]]) continue;
      const i = reste.indexOf(m[0]); frag.append(reste.slice(0, i)); const a = el('a', '', m[0]); a.href = m[1] + '.html'; frag.append(a); reste = reste.slice(i + m[0].length);
    }
    frag.append(reste); return frag;
  };

  // ---------- vue 1 : pas à pas ----------
  let pile = [{ id: racine, choix: '' }];
  function afficher(focus) {
    const cur = pile[pile.length - 1], n = noeuds[cur.id];
    racineEl.replaceChildren();
    const tete = el('div', 'arbre-tete');
    const chemin = el('ol', 'arbre-fil'); chemin.setAttribute('aria-label', 'Tes réponses jusqu\'ici');
    pile.slice(1).forEach((p) => chemin.append(el('li', '', p.choix)));
    if (pile.length > 1) tete.append(chemin);
    racineEl.append(tete);
    let titre;
    if (n.feuille) {
      const f = n.fiche ? fiches[n.fiche] : null;
      const carte = el('div', 'encart encart-astuce arbre-feuille');
      carte.append(el('p', 'encart-t', 'Test conseillé'));
      titre = el('h2', 'arbre-q', n.test); titre.tabIndex = -1; carte.append(titre);
      if (f) carte.append(el('p', '', f.d));
      if (n.aussi) { const p = el('p', 'meta'); p.append('À noter : ', avecLiens(n.aussi)); carte.append(p); }
      if (n.outil) carte.append(el('p', 'meta', 'Nom dans l\'outil à télécharger : ' + n.outil + '.'));
      if (f) { const a = el('a', 'btn', 'Ouvrir la fiche : ' + f.t); a.href = n.fiche + '.html'; const p = el('p', 'actions'); p.append(a); carte.append(p); }
      else carte.append(el('p', 'meta', 'La fiche de ce test n\'est pas encore écrite.'));
      racineEl.append(carte);
    } else {
      titre = el('h2', 'arbre-q'); titre.append(avecLiens(n.question)); titre.tabIndex = -1; racineEl.append(titre);
      const liste = el('div', 'arbre-options');
      for (const [label, vers] of n.options) { const b = el('button', 'btn sec arbre-opt', label); b.type = 'button'; b.addEventListener('click', () => { pile.push({ id: vers, choix: label }); afficher(true); }); liste.append(b); }
      racineEl.append(liste);
    }
    const nav = el('div', 'actions arbre-nav');
    const retour = el('button', 'chip', '← Revenir d\'une question'); retour.type = 'button'; retour.disabled = pile.length < 2; retour.addEventListener('click', () => { if (pile.length > 1) pile.pop(); afficher(true); });
    const debut = el('button', 'chip', 'Recommencer'); debut.type = 'button'; debut.disabled = pile.length < 2; debut.addEventListener('click', () => { pile = [{ id: racine, choix: '' }]; afficher(true); });
    nav.append(retour, debut); racineEl.append(nav);
    if (focus && titre) titre.focus({ preventScroll: false });
  }
  afficher(false);

  // ---------- vue 2 : l'arbre en entier, du haut vers le bas ----------
  const zone = document.getElementById('at-zone'), branche = document.getElementById('at-branche'), complet = document.getElementById('arbre-complet');
  const onglets = { pas: document.getElementById('at-tab-pas'), arbre: document.getElementById('at-tab-arbre') };
  if (!zone || !branche || !complet) return;
  const lienTest = (n) => { if (!n.fiche) return el('span', 'at-test', n.test + ' (fiche à venir)'); const a = el('a', 'at-test', n.test); a.href = n.fiche + '.html'; return a; };
  // la question en tête (jusqu'au premier « ? »), ses précisions entre parenthèses ensuite : « Tout voir » ne garde que l'essentiel
  const texteQuestion = (t) => { const q = el('span', 'at-qt'), i = t.indexOf('?'); if (i > 0 && i < t.length - 1) { q.append(avecLiens(t.slice(0, i + 1))); const d = el('span', 'at-d'); d.append(' ', avecLiens(t.slice(i + 1).trim())); q.append(d); } else q.append(avecLiens(t)); return q; };
  const etiquette = (li, label) => { if (label) li.append(el('span', 'at-lab', label), el('span', 'at-fl', '→')); };
  // prof : profondeur (0 = enfants directs de la question du haut) ; ouvert : jusqu'à quelle profondeur les questions sont dépliées au départ
  function noeud(id, label, prof, ouvert) {
    const n = noeuds[id], li = el('li');
    if (n.feuille) { li.className = 'at-f'; etiquette(li, label); li.append(lienTest(n)); return li; }
    li.className = 'at-q';
    const d = el('details'); d.open = prof < ouvert;
    const s = el('summary'); etiquette(s, label); s.append(texteQuestion(n.question));
    const ul = el('ul'); n.options.forEach(([lab, vers]) => ul.append(noeud(vers, lab, prof + 1, ouvert)));
    if (n.options.every(([, vers]) => noeuds[vers].feuille)) ul.className = 'at-feuilles';   // que des tests au bout : ils se rangent côte à côte (gain de place)
    d.append(s, ul); li.append(d); return li;
  }
  let ajuste = false;
  function dessiner() {
    const id = branche.value || racine, n = noeuds[id], ouvert = branche.value ? 99 : 0;   // une branche choisie s'affiche entièrement dépliée ; la vue d'ensemble, seulement ses réponses
    zone.replaceChildren();
    const haut = el('p', 'at-haut'); haut.append(texteQuestion(n.question)); zone.append(haut);
    const ul = el('ul'); n.options.forEach(([lab, vers]) => ul.append(noeud(vers, lab, 0, ouvert))); zone.append(ul);
    if (ajuste) fitter();
  }
  const tousLesDetails = () => [...zone.querySelectorAll('details')];
  // « tout voir » : tout déplié, en colonnes, texte réduit juste assez pour tenir dans la hauteur de la fenêtre (jamais sous 12 px)
  function fitter() {
    tousLesDetails().forEach((d) => { d.open = true; });
    zone.classList.add('at-ajuste'); zone.style.fontSize = '';
    const larg = zone.clientWidth, colonnes = Math.max(1, Math.min(4, Math.floor(larg / 250)));
    zone.style.setProperty('--at-col', String(colonnes));
    const base = parseFloat(getComputedStyle(zone).fontSize) || 16, plancher = 100 * 12 / base;
    let taille = 100; zone.style.fontSize = '100%';
    const dispo = () => window.innerHeight - 24;
    while (colonnes > 1 && zone.getBoundingClientRect().height > dispo() && taille > plancher) { taille -= 3; zone.style.fontSize = taille + '%'; }
    zone.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function desajuster() { ajuste = false; zone.classList.remove('at-ajuste'); zone.style.fontSize = ''; zone.style.removeProperty('--at-col'); complet.querySelector('[data-at="ajuster"]').setAttribute('aria-pressed', 'false'); }
  complet.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-at]'); if (!b) return;
    if (b.dataset.at === 'deplier') { tousLesDetails().forEach((d) => { d.open = true; }); }
    if (b.dataset.at === 'replier') { desajuster(); tousLesDetails().forEach((d) => { d.open = false; }); }
    if (b.dataset.at === 'ajuster') { ajuste = !ajuste; b.setAttribute('aria-pressed', String(ajuste)); if (ajuste) fitter(); else { desajuster(); dessiner(); } }
  });
  branche.addEventListener('change', () => { if (ajuste) desajuster(); dessiner(); });
  window.addEventListener('resize', () => { if (ajuste && !complet.hidden) fitter(); });
  dessiner();

  // ---------- onglets ----------
  function montrer(vue, focus) {
    const arbre = vue === 'arbre';
    racineEl.hidden = arbre; complet.hidden = !arbre;
    onglets.pas.setAttribute('aria-selected', String(!arbre)); onglets.arbre.setAttribute('aria-selected', String(arbre));
    onglets.pas.tabIndex = arbre ? -1 : 0; onglets.arbre.tabIndex = arbre ? 0 : -1;
    if (arbre && ajuste) fitter();
    if (focus) (arbre ? onglets.arbre : onglets.pas).focus();
    try { history.replaceState(null, '', arbre ? '#arbre' : location.pathname + location.search); } catch (e) { /* page chargée depuis un fichier : pas grave */ }
  }
  // un clic sur un onglet remonte l'arbre en haut de l'écran : on le voit tout de suite, sans défiler
  const monter = () => document.getElementById('arbre-stats').scrollIntoView({ block: 'start', behavior: 'instant' });
  onglets.pas.addEventListener('click', () => { montrer('pas'); monter(); });
  onglets.arbre.addEventListener('click', () => { montrer('arbre'); monter(); });
  [onglets.pas, onglets.arbre].forEach((t) => t.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); montrer(t === onglets.pas ? 'arbre' : 'pas', true); } }));
  onglets.pas.tabIndex = 0; onglets.arbre.tabIndex = -1;
  if (location.hash === '#arbre') montrer('arbre');
})();
