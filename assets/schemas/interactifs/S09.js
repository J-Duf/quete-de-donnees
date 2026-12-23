// S09 — Les structures de R : vecteur, liste, tableau (data.frame), facteur. Toutes les sorties affichées sont celles que R 4.3.2 a imprimées (donnees.json).
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S09, { T, R, tbl, chip } = L;
  const V = D.vals;
  const sortie = (o) => (o.sortie || '').split('\n');
  // par structure : étapes → expressions R réellement évaluées
  const EXPR = {
    vecteur: [[D.vecteur[0], D.vecteur[1]], [D.vecteur[2]], [D.vecteur[3], D.vecteur[4]]],
    liste: [[D.liste[0]], [D.liste[1], D.liste[2]], [D.liste[3], D.liste[4]]],
    tableau: [[D.table[0]], [D.table[1], D.table[2]], [D.table[3], D.table[4]]],
    facteur: [[D.facteur[0]], [D.facteur[1], D.facteur[2]], [D.facteur[3]]],
  };
  const na = (x) => (x === null ? 'NA' : L.val(x));
  function image(v, k) {
    let s = '';
    if (v === 'vecteur') {
      s += T(14, 22, 'v : un vecteur numérique', { a: 'start', g: 1, fs: 14, m: 1 });
      V.v.forEach((x, i) => { const n = x === null, px = 14 + i * 112, hl = k === 1 && i === 1; s += T(px + 52, 52, `[${i + 1}]`, { m: 1, fs: 13, f: 'var(--muted)' }) + R(px, 60, 104, 52, { rx: 8, fill: hl ? 'var(--accent-soft)' : n ? 'var(--warn-soft)' : 'var(--panel)', stroke: hl ? 'var(--accent)' : n ? 'var(--warn)' : 'var(--c1)', sw: hl ? 3.5 : 2.2, dash: n ? '5 3' : '' }) + T(px + 52, 93, na(x), { m: 1, g: 1, fs: 17, i: n, f: n ? 'var(--warn)' : 'var(--ink)' }); });
      s += T(14, 138, 'Toutes les cases ont le MÊME type (ici des nombres). NA = valeur manquante.', { a: 'start', fs: 13, f: 'var(--muted)', max: 452 });
    } else if (v === 'liste') {
      s += T(14, 22, 'l : une liste (cases de types différents)', { a: 'start', g: 1, fs: 14, m: 1 });
      [['code', '"E001"', 'texte'], ['valeurs', 'c(4.72, 79.88)', 'vecteur de 2 nombres'], ['ok', 'TRUE', 'logique']].forEach(([nom, val, typ], i) => { const px = 14 + i * 152, hl = k === 1 && i === 0; s += T(px + 70, 50, `$${nom}`, { m: 1, g: 1, fs: 13 }) + R(px, 58, 144, 58, { rx: 8, fill: hl ? 'var(--accent-soft)' : 'var(--panel)', stroke: hl ? 'var(--accent)' : ['var(--c1)', 'var(--c2)', 'var(--c3)'][i], sw: hl ? 3.5 : 2.2, dash: ['', '6 3', '2 3'][i] }) + T(px + 72, 82, val, { m: 1, g: 1, fs: 13.5, max: 132 }) + T(px + 72, 104, typ, { fs: 12, f: 'var(--muted)', max: 132 }); });
      s += T(14, 142, 'Chaque case a un nom et peut contenir n\'importe quoi (même une liste).', { a: 'start', fs: 13, f: 'var(--muted)', max: 452 });
    } else if (v === 'tableau') {
      const t = V.df, types = ['texte', 'texte', 'entier'];
      s += T(14, 22, 'df : un tableau = des vecteurs de même longueur', { a: 'start', g: 1, fs: 14, m: 1, max: 452 });
      const tb = tbl(14, 58, [{ n: 'code', w: 110 }, { n: 'matiere', w: 120 }, { n: 'n', w: 70, a: 'end' }], t.rows, { rh: 28, fs: 13, col: (j) => (k === 1 && j === 0 ? 'actif' : null), etat: (i) => (k === 1 && i === 1 ? 'actif' : 'normal') });
      s += tb.svg;
      types.forEach((ty, j) => { s += T(tb.xs[j] + [110, 120, 70][j] / 2, 50, ty, { fs: 12, f: 'var(--muted)', g: 1 }); });
      s += T(14, tb.bottom + 24, 'Chaque colonne a un seul type ; chaque ligne mélange des types.', { a: 'start', fs: 13, f: 'var(--muted)', max: 452 });
    } else {
      s += T(14, 22, 'f : un facteur = des codes + une table de niveaux', { a: 'start', g: 1, fs: 14, m: 1, max: 452 });
      V.f.forEach((x, i) => { const px = 14 + i * 112; s += R(px, 40, 104, 40, { rx: 8, fill: 'var(--panel)', stroke: 'var(--c1)', sw: 2 }) + T(px + 52, 66, x, { m: 1, fs: 13.5, g: 1 }) + T(px + 52, 98, '↓ code', { fs: 12, f: 'var(--muted)' }) + R(px, 106, 104, 36, { rx: 8, fill: k >= 1 ? 'var(--accent-soft)' : 'var(--panel)', stroke: 'var(--accent)', sw: 2 }) + T(px + 52, 130, String(V.codes[i]), { m: 1, g: 1, fs: 16 }); });
      V.niveaux.forEach((n, i) => { s += R(14 + i * 152, 160, 144, 32, { rx: 16, fill: 'var(--ok-soft)', stroke: 'var(--ok)', sw: 2 }) + T(14 + i * 152 + 72, 182, `${i + 1} = ${n}`, { m: 1, g: 1, fs: 13.5 }); });
      s += T(14, 214, 'Les niveaux (levels) sont rangés par ordre alphabétique.', { a: 'start', fs: 13, f: 'var(--muted)', max: 452 });
    }
    return s;
  }
  function dessiner(k, v) {
    let s = image(v, k); const bas = { vecteur: 170, liste: 170, tableau: 210, facteur: 240 }[v]; let y = bas;
    const lots = EXPR[v][k] || [];
    lots.forEach((o) => { const sor = sortie(o); s += R(14, y, 452, 24 + sor.length * 18, { rx: 8, fill: 'var(--code-bg)', stroke: 'var(--line)', sw: 1.5 }) + T(24, y + 17, '> ' + o.code, { a: 'start', m: 1, g: 1, fs: 12.5, f: 'var(--code-in)', max: 430 }) + L.lignes(24, y + 36, sor, { a: 'start', m: 1, fs: 12.5, lh: 18, f: 'var(--code-fg)', max: 430 }); y += 24 + sor.length * 18 + 8; });
    return s;
  }
  const TITRES = { vecteur: ['À quoi ça ressemble', 'Y accéder avec [ ]', 'Le piège : NA'], liste: ['À quoi ça ressemble', '[ ] ou [[ ]]', 'Ce que renvoie chacun'], tableau: ['À quoi ça ressemble', 'Colonne ($) ou ligne ([ , ])', 'Taille et types'], facteur: ['À quoi ça ressemble', 'Codes et textes', 'Compter par niveau'] };
  const TEXTES = {
    vecteur: ["Un vecteur est une rangée de valeurs du même type, numérotées à partir de 1. class(v) et length(v) sont les sorties réelles de R.", "v[2] donne la 2e valeur. Les crochets simples numérotent à partir de 1 (pas de 0).", "Une seule valeur manquante suffit pour que mean(v) renvoie NA ; il faut dire mean(v, na.rm = TRUE) pour l'ignorer."],
    liste: ["Une liste range des éléments de types différents, chacun avec son nom. str(l) en montre la structure (sortie réelle de R).", "l[\"code\"] avec des crochets simples renvoie une PETITE LISTE ; l[[\"code\"]] avec des doubles crochets renvoie le CONTENU.", "class() le confirme : list d'un côté, character de l'autre. C'est l'erreur n°1 avec les listes."],
    tableau: ["Un data.frame est une liste de colonnes de même longueur. str(df) montre le type de chaque colonne (sortie réelle de R).", "df$code extrait une colonne (un vecteur) ; df[2, ] extrait une ligne (un petit tableau).", "dim(df) donne lignes et colonnes ; chaque colonne a son type propre (class(df$n))."],
    facteur: ["Un facteur stocke des CODES entiers et une table de NIVEAUX (levels). levels(f) est la sortie réelle de R.", "as.integer(f) montre les codes, as.character(f) retrouve les textes : ce ne sont pas les mêmes valeurs !", "table(f) compte les observations de chaque niveau : le plus courant des usages d'un facteur."],
  };
  const S = {
    id: 'S09', nom: 'structures-r', titre: 'Les structures de R : vecteur, liste, tableau, facteur', piste: 'R', vb: [480, 360], alto: (k, v) => ({ vecteur: 340, liste: 350, tableau: 400, facteur: 400 }[v]),
    objectif: "Reconnaître les quatre structures de base de R (vecteur, liste, data.frame, facteur), savoir ce que contient chaque case, et comprendre la différence entre [ ], [[ ]] et $ — avec les vraies sorties de R.",
    sources: [],
    variantes: { titre: 'Structure', options: [{ id: 'vecteur', label: 'Vecteur' }, { id: 'liste', label: 'Liste' }, { id: 'tableau', label: 'data.frame' }, { id: 'facteur', label: 'Facteur' }] },
    etapes: (v) => TITRES[v].map((t, i) => ({ titre: t, texte: TEXTES[v][i], alt: `${TEXTES[v][i]} Expressions R affichées avec leur vraie sortie : ${(EXPR[v][i] || []).map((o) => o.code + ' donne ' + o.sortie.replace(/\n/g, ' ')).join(' ; ')}.` })),
    dessiner,
    sql: () => '# définitions évaluées dans R 4.3.2 :\n' + D.def,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
