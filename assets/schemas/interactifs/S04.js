// S04 — Les jointures (INNER, LEFT, RIGHT, FULL, SEMI, ANTI). Tables et résultats : SQLite réel (donnees.json), jamais écrits à la main.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S04, { T, R, A, Ln, tbl, code } = L;
  const ech = D.echantillons.rows, chr = D.chercheurs.rows, J = D.jointures;
  const NOMS = { inner: 'INNER JOIN', left: 'LEFT JOIN', right: 'RIGHT JOIN', full: 'FULL OUTER JOIN', semi: 'SEMI-JOIN (EXISTS)', anti: 'ANTI-JOIN (NOT EXISTS)' };
  const idx = (v) => {   // lignes de chaque table qui apparaissent dans le résultat, retrouvées par leur contenu
    const rows = J[v].rows, gk = new Set(rows.map((r) => r[0]).filter((x) => x !== null)), dk = new Set(rows.map((r) => r[2]).filter((x) => x != null));
    return { g: ech.map((r) => gk.has(r[0])), d: v === 'semi' || v === 'anti' ? chr.map(() => false) : chr.map((r) => dk.has(r[1])) };
  };
  const paires = ech.map((r, i) => [i, chr.findIndex((c) => c[0] === r[1])]).filter((p) => p[1] >= 0);   // E001→Boris… : égalité des clés (NULL n'est égal à rien)
  const XG = 24, XD = 290, Y0 = 132, RH = 30;
  const colsG = [{ n: 'code', w: 68 }, { n: 'chercheur_id', w: 104, a: 'end' }], colsD = [{ n: 'id', w: 40, a: 'end' }, { n: 'nom', w: 110 }];

  function dessiner(k, v) {
    const sqlLignes = J[v].sql.split('\n'), cj = code(12, 8, 456, sqlLignes, { fs: 13, lh: 21, on: k >= 2 ? sqlLignes.map((l, i) => i).filter((i) => /JOIN|EXISTS/.test(sqlLignes[i])) : null });
    let s = cj.svg;
    const gardees = idx(v), fin = k === 2, semianti = v === 'semi' || v === 'anti';
    const tg = tbl(XG, Y0, colsG, ech, { rh: RH, fs: 13, col: (j) => (k === 0 && j === 1 ? 'actif' : null), etat: (i) => (fin && !gardees.g[i] ? 'ecarte' : fin && (v === 'left' || v === 'full' || v === 'anti') && ech[i][1] === null ? 'actif' : 'normal'), tag: (i) => (fin ? (gardees.g[i] ? '✓' : '✗') : null) });
    const td = tbl(XD, Y0, colsD, chr, { rh: RH, fs: 13, col: (j) => (k === 0 && j === 0 ? 'actif' : null), etat: (i) => (fin && !semianti && !gardees.d[i] ? 'ecarte' : fin && semianti ? 'pale' : fin && (v === 'right' || v === 'full') && !paires.some((p) => p[1] === i) ? 'actif' : 'normal'), marque: (i) => (fin && !semianti ? (gardees.d[i] ? { t: '✓', f: 'var(--ok)' } : { t: '✗', f: 'var(--bad)' }) : null) });
    s += T(XG + 86, Y0 - 8, 'echantillons', { m: 1, g: 1, fs: 14 }) + T(XD + 75, Y0 - 8, 'chercheurs', { m: 1, g: 1, fs: 14 });
    if (k >= 1) paires.forEach(([i, j]) => { s += A([[XG + 172 + 4, tg.cy(i)], [XD - 8, td.cy(j)]], { c: 'var(--accent)', sw: fin && semianti ? 1.5 : 3, op: fin && v === 'anti' ? 0.35 : 1, dash: fin && v === 'anti' ? '5 4' : '', h: 9 }); });
    s += tg.svg + td.svg;
    if (k >= 1) {   // lignes sans partenaire : étiquette
      ech.forEach((r, i) => { if (r[1] === null && !fin) s += T(XG, tg.bottom + 18, 'E017 : NULL, aucun partenaire', { a: 'start', fs: 12.5, g: 1, f: 'var(--warn)', max: 230 }); });
      chr.forEach((c, j) => { if (!paires.some((p) => p[1] === j) && !fin) s += T(XD + 160, td.bottom + 18, 'Alice : jamais citée', { a: 'end', fs: 12.5, g: 1, f: 'var(--warn)', max: 170 }); });
    }
    // résultat
    const yr = 344, res = J[v];
    s += T(XG, yr - 10, k < 2 ? 'Résultat : à venir (étape 3)' : `Résultat : ${res.rows.length} ligne${res.rows.length > 1 ? 's' : ''}`, { a: 'start', g: 1, fs: 15, max: 300 });
    const colsR = res.cols.map((c, j) => ({ n: c === 'chercheur_id' ? 'chercheur_id' : c, w: c === 'code' ? 68 : c === 'chercheur_id' ? 104 : 92, a: c === 'chercheur_id' ? 'end' : undefined }));
    if (k < 2) s += R(XG, yr, colsR.reduce((a, c) => a + c.w, 0), 56, { rx: 0, fill: 'none', stroke: 'var(--line)', dash: '5 4', sw: 1.5 });
    else {
      const tr = tbl(XG, yr, colsR, res.rows, { rh: 28, fs: 13, etat: () => 'nouveau', marque: (i) => (res.rows[i].some((x) => x === null) && !semianti ? { t: '← pas de partenaire : NULL', f: 'var(--warn)', max: 190 } : null) });
      s += tr.svg;
    }
    return s;
  }
  const info = (v) => { const r = J[v].rows, nul = (v === 'left' || v === 'full') ? 'E017' : null; return { n: r.length }; };
  const PHRASE = {
    inner: () => `INNER JOIN ne garde que les paires : ${J.inner.rows.length} lignes. E017 (sans chercheur) et Alice (aucun échantillon dans cet extrait) disparaissent, sans message d'erreur.`,
    left: () => `LEFT JOIN garde toutes les lignes de gauche : ${J.left.rows.length} lignes. E017 reste, avec NULL à la place du nom. Alice, qui est à droite, disparaît.`,
    right: () => `RIGHT JOIN garde toutes les lignes de droite : ${J.right.rows.length} lignes. Alice reste, avec NULL à la place du code. E017, qui est à gauche, disparaît.`,
    full: () => `FULL OUTER JOIN garde tout des deux côtés : ${J.inner.rows.length} paires + E017 + Alice = ${J.full.rows.length} lignes, avec des NULL là où il n'y a pas de partenaire.`,
    semi: () => `Il n'existe pas de mot-clé SEMI JOIN : on l'écrit avec EXISTS. On garde les lignes de gauche qui ont au moins un partenaire (${J.semi.rows.length} lignes), sans ajouter de colonne de droite.`,
    anti: () => `NOT EXISTS garde les lignes de gauche qui n'ont aucun partenaire : ${J.anti.rows.length} ligne, ${J.anti.rows[0][0]}. C'est la façon de trouver ce qui manque.`,
  };
  const ALT3 = (v) => `Le résultat de ${NOMS[v]} contient ${J[v].rows.length} ligne(s) : ${J[v].rows.map((r) => r.map(L.val).join(' / ')).join(' ; ')}. Dans les tableaux d'origine, les lignes gardées sont cochées, les lignes perdues sont barrées.`;

  const S = {
    id: 'S04', nom: 'jointures', titre: 'Les jointures : quelles lignes survivent ?', piste: 'SQL', vb: [480, 516],
    objectif: "Voir, ligne par ligne, ce que gardent INNER, LEFT, RIGHT et FULL JOIN, et à quoi servent EXISTS / NOT EXISTS (semi et anti-jointure), avec un échantillon sans chercheur et un chercheur sans échantillon.",
    sources: [{ nom: 'Idée : montrer les lignes perdues par une jointure interne plutôt que de le dire (leçons INNER JOIN / LEFT JOIN de Well-Structured Queries)', url: 'https://well-structured-queries.vercel.app/', licence: 'aucune licence affichée (tous droits réservés)', usage: 'idée seulement : tables, requêtes, dessins et textes sont les nôtres' }],
    variantes: { titre: 'Type de jointure', options: [{ id: 'inner', label: 'INNER' }, { id: 'left', label: 'LEFT' }, { id: 'right', label: 'RIGHT' }, { id: 'full', label: 'FULL' }, { id: 'semi', label: 'SEMI' }, { id: 'anti', label: 'ANTI' }] },
    etapes: (v) => [
      { titre: 'Deux tables et une clé', texte: "La colonne chercheur_id des échantillons contient l'id d'un chercheur : c'est la clé étrangère. La condition ON (ou WHERE c.id = e.chercheur_id) dit comment relier les deux tables.", alt: "Deux tableaux : echantillons (code, chercheur_id) avec quatre lignes E001, E002, E003 et E017, et chercheurs (id, nom) avec Alice, Boris, Chloe et David. Les colonnes chercheur_id et id sont encadrées : ce sont elles qui servent à relier." },
      { titre: 'On cherche les paires', texte: "Chaque trait relie deux lignes qui ont la même valeur de clé : 3 paires. E017 n'a pas de chercheur (NULL n'est égal à rien, pas même à lui-même) ; Alice n'est citée par aucun de ces échantillons. Ces deux lignes n'ont pas de partenaire.", alt: "Trois traits relient E001 à Boris, E002 à Chloe et E003 à David. E017 et Alice n'ont aucun trait : une étiquette signale qu'elles n'ont pas de partenaire." },
      { titre: `${NOMS[v]} : le résultat`, texte: PHRASE[v](), alt: ALT3(v) },
    ],
    dessiner,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
