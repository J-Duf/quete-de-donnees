// « Choisir le bon test » : arbre de décision interactif. Les données (questions, feuilles, titres des fiches) sont écrites dans la page par le build :
// ici on ne calcule rien, on navigue. Chaque feuille renvoie à la fiche du test. Sans JavaScript : la liste complète de l'arbre est dans la page.
(() => {
  const racineEl = document.getElementById('arbre-interactif'), brut = document.getElementById('arbre-stats-donnees');
  if (!racineEl || !brut) return;
  const { racine, noeuds, fiches } = JSON.parse(brut.textContent);
  let pile = [{ id: racine, choix: '' }];
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
  // « fiche mon-id » dans un texte devient un lien quand la fiche existe
  const avecLiens = (texte) => {
    const frag = document.createDocumentFragment(); let reste = texte;
    for (const m of texte.matchAll(/fiche (?:« )?([a-z0-9]+(?:-[a-z0-9]+)*)(?: »)?/g)) {   // « fiche mon-id » ou « fiche « mon-id » »
      if (!fiches[m[1]]) continue;
      const i = reste.indexOf(m[0]); frag.append(reste.slice(0, i)); const a = el('a', '', m[0]); a.href = m[1] + '.html'; frag.append(a); reste = reste.slice(i + m[0].length);
    }
    frag.append(reste); return frag;
  };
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
})();
