// S21 — Python : indices et tranches d'une liste. Valeurs : vrai Python (donnees.json, les 6 premiers codes d'échantillons). Leçon liée : pyb-listes-et-dictionnaires.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S21, { T, R, A, code, chip } = L;
  const X = D.liste, N = X.length, X0 = 28, BW = 64, GAP = 8, YB = 150;
  const bx = (i) => X0 + i * (BW + GAP);
  const EXPL = {
    'x[0]': ['Le premier élément est à la position 0 : en Python on compte à partir de 0.', 'Un seul élément : le résultat est un texte, pas une liste.'],
    'x[-1]': ['Un indice négatif compte depuis la FIN : -1 est le dernier élément, -2 l\'avant-dernier.', 'Un seul élément : le résultat est un texte, pas une liste.'],
    'x[1:4]': ['Une tranche [début:fin] va de la position 1 (INCLUSE) à la position 4 (EXCLUE) : positions 1, 2 et 3.', 'Une tranche renvoie toujours une nouvelle liste.'],
    'x[:3]': ['Sans début, on part du début : positions 0, 1 et 2. La position 3 est la fin, exclue.', 'Une tranche renvoie toujours une nouvelle liste.'],
    'x[-2:]': ['Sans fin, on va jusqu\'à la fin : à partir de l\'avant-dernier, donc les deux derniers éléments.', 'Une tranche renvoie toujours une nouvelle liste.'],
    'x[::2]': ['Le troisième nombre est le pas : un élément sur deux, en partant du début (0, 2, 4).', 'Une tranche renvoie toujours une nouvelle liste.'],
  };

  function dessiner(k, v) {
    const E = D.expr[v], pos = new Set(E.positions);
    const c = code(8, 8, 464, [`x = ${D.liste_repr}`, `x_extrait = ${v}`, 'print(x_extrait)'], { fs: 12.5, lh: 22, on: k === 0 ? [0] : k === 1 ? [1] : [1, 2] });
    let s = c.svg;
    s += T(X0, YB - 36, 'positions', { a: 'start', fs: 12.5, f: 'var(--muted)', g: 1 }) + T(X0, YB + 82, 'positions depuis la fin', { a: 'start', fs: 12.5, f: 'var(--muted)', g: 1, max: 260 });
    X.forEach((t, i) => {
      const sel = k >= 1 && pos.has(i);
      s += T(bx(i) + BW / 2, YB - 12, String(i), { m: 1, fs: 13, g: 1, f: sel ? 'var(--accent)' : 'var(--muted)' });
      s += R(bx(i), YB, BW, 40, { rx: 8, fill: sel ? 'var(--accent)' : 'var(--panel)', fo: sel ? 0.3 : 1, stroke: sel ? 'var(--accent)' : 'var(--line)', sw: sel ? 3 : 1.5 });
      s += T(bx(i) + BW / 2, YB + 25, t, { m: 1, fs: 13, g: sel ? 1 : 0, max: BW - 6 });
      s += T(bx(i) + BW / 2, YB + 62, String(i - N), { m: 1, fs: 13, g: 1, f: sel ? 'var(--accent)' : 'var(--muted)' });
    });
    if (k === 1) {
      const a = E.positions[0], b = E.positions[E.positions.length - 1];
      s += R(bx(a) - 4, YB - 4, bx(b) + BW - bx(a) + 8, 48, { rx: 10, fill: 'none', stroke: 'var(--accent)', sw: 2, dash: E.scalaire ? '' : '6 3' });
      if (!E.scalaire) s += T(X0, YB + 118, `positions retenues : ${E.positions.join(', ')}`, { a: 'start', g: 1, fs: 13, max: 440 });
      else s += T(X0, YB + 118, `position retenue : ${E.positions[0]}`, { a: 'start', g: 1, fs: 13, max: 440 });
      s += L.lignes(X0, YB + 144, E.scalaire ? ['Un indice désigne une seule case.'] : ['Une tranche désigne plusieurs cases :', 'le début est inclus, la fin est exclue.'], { a: 'start', fs: 12.5, f: 'var(--muted)', max: 440, lh: 18 });
    }
    if (k === 2) {
      s += T(X0, YB + 124, `print(x_extrait) affiche :`, { a: 'start', fs: 13, g: 1, max: 440 });
      s += R(X0, YB + 134, 424, 38, { rx: 8, fill: 'var(--code-bg)', stroke: 'var(--line)', sw: 1.5 }) + T(X0 + 12, YB + 158, E.sortie, { a: 'start', m: 1, fs: 14, f: 'var(--code-fg)', max: 400 });
      s += T(X0, YB + 196, E.scalaire ? 'Un seul élément : un texte (str).' : `Une nouvelle liste de ${E.positions.length} éléments ; x est intact.`, { a: 'start', fs: 13, g: 1, max: 440 });
    }
    return s;
  }

  const options = Object.keys(D.expr).map((e) => ({ id: e, label: e }));
  const S = {
    id: 'S21', nom: 'indices-et-tranches', titre: 'Indices et tranches : x[0], x[-1], x[1:4]…', piste: 'Python', vb: [480, 420],
    objectif: "Savoir quelle position désigne chaque élément d'une liste (de 0 à n-1, ou de -1 à -n depuis la fin), et lire une tranche [début:fin:pas] : le début est inclus, la fin est exclue. Voir qu'un indice donne un élément et qu'une tranche donne une nouvelle liste. Leçon : « Listes et dictionnaires ».",
    sources: [],
    variantes: { titre: 'Expression', options },
    etapes: (v) => [
      { titre: 'Une liste, deux numérotations', texte: `x contient ${N} codes d'échantillons réels. Au-dessus de chaque case, sa position en comptant depuis le début (0, 1, 2…) ; en dessous, sa position en comptant depuis la fin (-6 est le premier, -1 le dernier). Choisis une expression en haut pour voir ce qu'elle désigne.`, alt: `Une liste de ${N} cases : ${X.join(', ')}. Positions depuis le début : 0 à ${N - 1}. Positions depuis la fin : ${-N} à -1.` },
      { titre: `${v} : quelles cases ?`, texte: EXPL[v].join(' '), alt: `Avec ${v}, ${D.expr[v].scalaire ? 'la case' : 'les cases'} aux positions ${D.expr[v].positions.join(', ')} ${D.expr[v].scalaire ? 'est surlignée' : 'sont surlignées'} : ${D.expr[v].positions.map((p) => X[p]).join(', ')}.` },
      { titre: 'Ce que Python affiche', texte: `L'expression ${v} renvoie ${D.expr[v].sortie}. ${D.expr[v].scalaire ? "C'est un seul élément, pas une liste." : "C'est une nouvelle liste : la liste x d'origine n'a pas changé."}`, alt: `Python affiche ${D.expr[v].sortie}.` },
    ],
    dessiner,
    sql: (v) => `x = ${D.liste_repr}\nx_extrait = ${v}\nprint(x_extrait)   # ${D.expr[v].sortie}`,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
