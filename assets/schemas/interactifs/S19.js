// S19 — Python / pandas : pd.merge(), quelles lignes survivent ? Valeurs : vrai pandas (donnees.json, extrait réel du labo). Leçon liée : pp-jointures.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S19, { T, R, A, tbl, code } = L;
  const E = D.gauche, C = D.droite, cle = (x) => (x === null ? null : parseFloat(x));
  const colsE = [{ n: 'code', w: 56 }, { n: 'matrice', w: 64 }, { n: 'chercheur_id', w: 98, a: 'end' }];
  const colsC = [{ n: 'chercheur_id', w: 98, a: 'end' }, { n: 'nom', w: 112 }];
  const colsR = [{ n: 'code', w: 56 }, { n: 'matrice', w: 66 }, { n: 'chercheur_id', w: 98, a: 'end' }, { n: 'nom', w: 124 }];
  const XE = 14, XC = 266, YT = 100, RH = 26;
  const paires = E.rows.map((r, i) => [i, C.rows.findIndex((c) => cle(c[0]) === cle(r[2]))]).filter((p) => p[1] >= 0);
  const vuG = new Set(paires.map((p) => p[0])), vuD = new Set(paires.map((p) => p[1]));

  function haut(k, v) {
    const te = tbl(XE, YT, colsE, E.rows, { rh: RH, fs: 12.5, nul: 'NaN', col: (j) => (j === 2 && k <= 1 ? 'actif' : k >= 2 ? 'dim' : null), etat: (i) => (k >= 2 ? 'pale' : k === 1 ? (vuG.has(i) ? 'normal' : 'ecarte') : 'normal'), marque: (i) => (k === 1 ? (vuG.has(i) ? null : { t: '✗', f: 'var(--bad)' }) : null) });
    const tc = tbl(XC, YT, colsC, C.rows, { rh: RH, fs: 12.5, nul: 'NaN', col: (j) => (j === 0 && k <= 1 ? 'actif' : k >= 2 ? 'dim' : null), etat: (i) => (k >= 2 ? 'pale' : k === 1 ? (vuD.has(i) ? 'normal' : 'ecarte') : 'normal') });
    let s = T(XE, YT - 8, `e : ${E.rows.length} lignes`, { a: 'start', g: 1, fs: 13, m: 1 }) + te.svg + T(XC, YT - 8, `c : ${C.rows.length} lignes`, { a: 'start', g: 1, fs: 13, m: 1 }) + tc.svg;
    if (k === 1) paires.forEach(([i, j]) => { s += A([[te.right + 2, te.cy(i)], [XC - 2, tc.cy(j)]], { c: 'var(--ok)', sw: 2 }); });
    return s;
  }

  function dessiner(k, v) {
    const c = code(8, 8, 464, D.code[v], { fs: 12.5, lh: 22, on: k >= 2 ? [0] : null });
    let s = c.svg + haut(k, v);
    if (k === 0) s += L.lignes(14, 262, ['La colonne commune chercheur_id (surlignée) est la CLÉ :', 'c\'est elle que pandas compare. Elle porte le même nom dans', 'les deux tableaux (sinon : left_on= et right_on=).'], { a: 'start', fs: 12.5, g: 0, f: 'var(--muted)', max: 452, lh: 18 });
    if (k === 1) s += L.lignes(14, 262, ['Une flèche relie les lignes qui ont la même clé. Il y a', `${paires.length} paires. E017 n'a pas de chercheur (clé NaN) ; le chercheur 1`, "n'a aucun échantillon dans cet extrait (✗ ou barré)."], { a: 'start', fs: 12.5, f: 'var(--muted)', max: 452, lh: 18 });
    if (k === 2) {
      const R_ = D[v].rows, ya = 270;
      const marque = (r) => (r[0] !== null && r[3] !== null ? { t: '✓ paire', f: 'var(--ok)' } : r[3] === null ? { t: 'pas de nom', f: 'var(--warn)', max: 94 } : { t: 'pas de code', f: 'var(--warn)', max: 94 });
      const tr = tbl(34, ya, colsR, R_, { rh: RH, fs: 12.5, nul: 'NaN', etat: () => 'nouveau', marque: (i) => marque(R_[i]), cell: (i, j) => (R_[i][j] === null ? { fill: 'var(--warn)', fo: 0.2, stroke: 'var(--warn)', sw: 2.5 } : null) });
      s += T(34, ya - 8, `resultat : ${R_.length} lignes`, { a: 'start', g: 1, fs: 13, m: 1 }) + tr.svg;
      s += T(34, tr.bottom + 24, v === 'inner' ? `inner : ${R_.length} paires, rien d'autre.` : v === 'left' ? `left : les ${E.rows.length} lignes de e, complétées par NaN.` : v === 'right' ? `right : les ${C.rows.length} lignes de c, complétées par NaN.` : `outer : toutes les lignes des deux côtés (${R_.length}).`, { a: 'start', g: 1, fs: 13, max: 440 });
    }
    return s;
  }

  const n = (v) => D[v].rows.length;
  const S = {
    id: 'S19', nom: 'pandas-merge', titre: 'Joindre deux tableaux : pd.merge() et ses quatre how', piste: 'Python', vb: [480, 470],
    objectif: "Voir, ligne par ligne, ce que gardent how=\"inner\", \"left\", \"right\" et \"outer\" dans pd.merge(), avec un échantillon sans chercheur (E017) et un chercheur sans échantillon. Comprendre que la clé est comparée valeur à valeur et que les lignes sans paire reçoivent NaN. Leçon : « Joindre deux tableaux : merge ».",
    sources: [],
    variantes: { titre: 'how', options: [{ id: 'inner', label: '"inner"' }, { id: 'left', label: '"left"' }, { id: 'right', label: '"right"' }, { id: 'outer', label: '"outer"' }] },
    etapes: (v) => [
      { titre: 'Deux tableaux et une clé', texte: `e liste ${E.rows.length} échantillons (code, matrice, et le numéro de leur chercheur) ; c liste ${C.rows.length} chercheurs. La colonne chercheur_id, surlignée, existe dans les deux : c'est la clé de jointure (on a renommé id en chercheur_id dans c pour que les deux colonnes portent le même nom).`, alt: `Deux tableaux : e (code, matrice, chercheur_id), ${E.rows.length} lignes, et c (chercheur_id, nom), ${C.rows.length} lignes. La colonne chercheur_id est surlignée dans les deux. L'échantillon E017 n'a pas de chercheur (NaN).` },
      { titre: 'On cherche les paires', texte: `pandas compare les clés valeur à valeur. ${paires.length} lignes de e trouvent leur chercheur dans c (flèches vertes). E017 n'a pas de clé (NaN) et le chercheur 1 n'a aucun échantillon : ces deux lignes n'ont pas de paire. Ce que devient une ligne sans paire dépend de how.`, alt: `${paires.length} flèches relient des échantillons à leur chercheur. L'échantillon E017 et le chercheur 1 n'ont aucune flèche : ils sont barrés.` },
      { titre: v === 'inner' ? 'inner : seulement les paires' : v === 'left' ? 'left : toutes les lignes de e' : v === 'right' ? 'right : toutes les lignes de c' : 'outer : tout, des deux côtés', texte: v === 'inner' ? `how="inner" garde uniquement les lignes qui ont une paire : ${n(v)} lignes. E017 et le chercheur 1 disparaissent.` : v === 'left' ? `how="left" garde toutes les lignes de e (le tableau de GAUCHE) : ${n(v)} lignes. E017 reste, avec NaN à la place du nom. Le chercheur 1 disparaît.` : v === 'right' ? `how="right" garde toutes les lignes de c (le tableau de DROITE) : ${n(v)} lignes. Le chercheur 1 apparaît avec NaN à la place du code et de la matrice. E017 disparaît.` : `how="outer" garde tout des deux côtés : ${n(v)} lignes. E017 (sans nom) et le chercheur 1 (sans échantillon) sont là, avec des NaN. La clé chercheur_id s'affiche en décimal (1.0, 2.0…) car la colonne contient un NaN.`, alt: `Le résultat de merge avec how=${v} compte ${n(v)} lignes : ${D[v].rows.map((r) => r.map((x) => (x === null ? 'NaN' : x)).join(' / ')).join(' ; ')}.` },
    ],
    dessiner,
    sql: (v) => `import pandas as pd\n${D.code[v].join('\n')}`,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
