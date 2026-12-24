// S20 — Python : la boucle for et la compréhension de liste font la même chose. Valeurs : vrai Python (donnees.json, 6 concentrations réelles). Leçons liées : pyb-conditions-et-boucles, pyb-comprehensions.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S20, { T, R, A, code, chip } = L;
  const V = D.tours, ia = V.findIndex((t) => t.garde), ib = V.findIndex((t) => !t.garde);
  const X0 = 28, BW = 64, GAP = 8, YV = 168, YR = 300;
  const bx = (i) => X0 + i * (BW + GAP);
  const lignesActives = (v, k) => (v === 'comp' ? (k === 0 ? null : [0]) : k === 0 ? [0] : k === 1 ? [1, 2, 3] : k === 2 ? [1, 2] : k === 3 ? [1, 2, 3] : null);

  function dessiner(k, v) {
    const lg = D.code[v], c = code(8, 8, 464, lg, { fs: 12.5, lh: 20, on: lignesActives(v, k) });
    let s = c.svg;
    s += T(X0, YV - 14, `valeurs : ${V.length} concentrations (mmol/L)`, { a: 'start', g: 1, fs: 13, m: 1, max: 420 });
    V.forEach((t, i) => {
      const actif = (k === 1 && i === ia) || (k === 2 && i === ib), fait = k >= 3 || (k === 1 && i < ia) || (k === 2 && i < ib) || false;
      const montre = k >= 3 || actif || (k === 2 && i === ia);
      const ok = t.garde, st = actif ? 'var(--accent)' : montre ? (ok ? 'var(--ok)' : 'var(--bad)') : 'var(--line)';
      s += R(bx(i), YV, BW, 40, { rx: 8, fill: actif ? 'var(--accent)' : 'var(--panel)', fo: actif ? 0.28 : 1, stroke: st, sw: actif ? 3 : montre ? 2.5 : 1.5, dash: montre && !ok && !actif ? '4 3' : '' });
      s += T(bx(i) + BW / 2, YV + 25, L.val(t.v), { m: 1, g: actif ? 1 : 0, fs: 14, td: montre && !ok && !actif, op: k >= 1 && !actif && !montre ? 0.5 : 1, max: BW - 6 });
      if (montre || actif) s += T(bx(i) + BW / 2, YV + 62, ok ? '✓ ≥ 3' : '✗ < 3', { fs: 12.5, g: 1, f: ok ? 'var(--ok)' : 'var(--bad)', max: BW + 4 });
    });
    // la liste résultat
    s += T(X0, YR - 16, k === 0 ? 'resultat = []' : 'resultat', { a: 'start', g: 1, fs: 13, m: 1, max: 300 });
    const kept = V.map((t, i) => ({ t, i })).filter((o) => o.t.garde && (k >= 3 || (k === 1 && o.i <= ia) || (k === 2 && o.i <= ib)));
    if (!kept.length) s += R(X0, YR, 424, 40, { rx: 8, fill: 'none', stroke: 'var(--line)', dash: '6 4', sw: 1.5 }) + T(X0 + 212, YR + 25, k === 0 ? 'une liste vide au départ' : 'rien encore', { fs: 13, f: 'var(--muted)' });
    kept.forEach((o, j) => {
      const x = X0 + j * (BW + GAP), nouveau = (k === 1 && o.i === ia) || (k === 2 && false);
      s += R(x, YR, BW, 40, { rx: 8, fill: 'var(--ok-soft)', stroke: 'var(--ok)', sw: nouveau ? 3 : 2 }) + T(x + BW / 2, YR + 25, L.val(o.t.sortie), { m: 1, g: 1, fs: 14, max: BW - 6 });
      if (k >= 1 && k <= 2 || k === 3) s += A([[bx(o.i) + BW / 2, YV + 68], [x + BW / 2, YR - 4]], { c: 'var(--ok)', sw: 1.5 });
    });
    if (k === 1) s += T(X0, YR + 66, `round(${L.val(V[ia].v)}, 1) → ${L.val(V[ia].sortie)} est ajouté à resultat`, { a: 'start', fs: 13, g: 1, max: 440 });
    if (k === 2) s += T(X0, YR + 66, `${L.val(V[ib].v)} < 3 : le test est faux, rien n'est ajouté`, { a: 'start', fs: 13, g: 1, f: 'var(--bad)', max: 440 });
    if (k === 3) s += T(X0, YR + 66, `${kept.length} valeurs sur ${V.length} passent le test`, { a: 'start', fs: 13, g: 1, max: 440 });
    if (k === 4) {
      s += T(X0, YR + 66, `resultat = ${D.resultat_repr}`, { a: 'start', fs: 14, g: 1, m: 1, max: 440 });
      s += chip(X0 + 212, YR + 106, 'même résultat avec les deux écritures', { fs: 13, w: 320 });
    }
    return s;
  }

  const S = {
    id: 'S20', nom: 'boucle-et-comprehension', titre: 'Boucle for ou compréhension de liste : le même travail', piste: 'Python', vb: [480, 440],
    objectif: "Suivre, valeur par valeur, une boucle for qui filtre et transforme une liste, puis voir que la compréhension de liste fait exactement le même travail en une ligne. Comprendre le rôle du test (if) : une valeur qui ne le passe pas n'entre pas dans le résultat. Leçons : « Conditions et boucles », « Compréhensions ».",
    sources: [],
    variantes: { titre: 'Écriture', options: [{ id: 'boucle', label: 'Boucle for' }, { id: 'comp', label: 'Compréhension' }] },
    etapes: (v) => [
      { titre: 'La liste de départ', texte: `valeurs contient ${V.length} concentrations réelles : ${D.valeurs_repr}. On veut ne garder que celles qui valent au moins 3, arrondies à une décimale. ${v === 'boucle' ? 'La boucle commence avec une liste vide.' : 'La compréhension de liste tient en une seule ligne.'}`, alt: `Une liste de ${V.length} valeurs : ${V.map((t) => L.val(t.v)).join(', ')}. En dessous, la liste resultat est vide.` },
      { titre: v === 'boucle' ? 'Un tour de boucle : la valeur gardée' : 'On lit la compréhension : la valeur gardée', texte: `${v === 'boucle' ? 'for v in valeurs prend les valeurs une par une.' : 'La compréhension lit : « pour chaque v de valeurs… ».'} Première valeur : ${L.val(V[ia].v)}. Le test v >= 3 est vrai, donc round(v, 1) donne ${L.val(V[ia].sortie)}, ajouté à resultat.`, alt: `La valeur ${L.val(V[ia].v)} est surlignée et passe le test (au moins 3). Elle devient ${L.val(V[ia].sortie)} dans la liste resultat.` },
      { titre: 'Une valeur écartée', texte: `Valeur suivante : ${L.val(V[ib].v)}. Le test v >= 3 est faux : ${v === 'boucle' ? 'le bloc du if est sauté' : 'la clause « if » écarte la valeur'}. Elle n'entre pas dans resultat.`, alt: `La valeur ${L.val(V[ib].v)} est surlignée et ne passe pas le test. La liste resultat ne change pas.` },
      { titre: 'Tous les tours sont faits', texte: `Chaque valeur a été testée : ${V.filter((t) => t.garde).length} passent (bordure verte, ✓), ${V.filter((t) => !t.garde).length} sont écartées (pointillés, ✗). Les valeurs gardées, arrondies, forment la liste resultat.`, alt: `Les ${V.length} valeurs sont marquées : ${V.map((t) => `${L.val(t.v)} ${t.garde ? 'gardée' : 'écartée'}`).join(', ')}. La liste resultat contient ${V.filter((t) => t.garde).map((t) => L.val(t.sortie)).join(', ')}.` },
      { titre: 'Le résultat : les deux écritures se valent', texte: `Le résultat est ${D.resultat_repr} avec la boucle comme avec la compréhension. La compréhension est plus courte ; la boucle est plus facile à compléter quand il y a beaucoup d'étapes. Choisis celle que tu relis sans effort.`, alt: `La liste resultat vaut ${D.resultat_repr}, identique pour la boucle for et pour la compréhension de liste.` },
    ],
    dessiner,
    sql: (v) => `valeurs = ${D.valeurs_repr}\n${D.code[v].join('\n')}\nprint(resultat)   # ${D.resultat_repr}`,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
