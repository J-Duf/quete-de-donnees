// S05 — L'ordre d'exécution d'une requête SQL. Toutes les valeurs viennent de donnees.json (SQLite réel) : rien n'est écrit à la main.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S05, { T, R, A, Ln, tbl, code, chip } = L;
  const CODE = ['SELECT composant, COUNT(*) AS n,', '       ROUND(AVG(concentration), 2) AS moyenne', 'FROM mesures', 'WHERE concentration IS NOT NULL', 'GROUP BY composant', 'HAVING COUNT(*) >= 9', 'ORDER BY n DESC', 'LIMIT 2'];
  const ORDRE = [['FROM', [2]], ['WHERE', [3]], ['GROUP BY', [4]], ['HAVING', [5]], ['SELECT', [0, 1]], ['ORDER BY', [6]], ['LIMIT', [7]]];
  const ECRIT = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT'];
  const n1 = D.from.total, n2 = D.where.total, gr = D.group.rows, hv = D.having.rows, sel = D.select.rows, ord = D.order.rows, lim = D.limit.rows;
  const perdus = hv.filter((r) => !r[2]).map((r) => r[0]);

  // code + pastilles « ordre d'exécution » dans la marge ; k = étape (0 = vue d'ensemble)
  function gauche(k) {
    const on = k >= 1 ? ORDRE[k - 1][1] : null, c = code(30, 8, 450, CODE, { fs: 14, lh: 22, on });
    let s = c.svg;
    ORDRE.forEach(([nom, lignes], idx) => {
      const num = idx + 1, vis = k === 0 || num <= k, cur = num === k, y = c.y(lignes[0]) + 11;
      if (!vis) return;
      s += `<circle cx="14" cy="${y}" r="11" fill="${cur ? 'var(--accent)' : 'var(--panel)'}" stroke="${cur ? 'var(--accent)' : 'var(--ok)'}" stroke-width="2"/>` + T(14, y + 5, num, { g: 1, fs: 13, f: cur ? 'var(--accent-ink)' : 'var(--ink)' });
    });
    return s;
  }
  const titre = (y, s) => T(14, y, s, { a: 'start', g: 1, fs: 15, max: 452 });

  function permutation() {
    let s = T(120, 238, "Ordre d'écriture", { g: 1, fs: 14, max: 220 }) + T(380, 238, "Ordre d'exécution", { g: 1, fs: 14, max: 220 });
    ECRIT.forEach((nom, i) => {
      const j = ORDRE.findIndex((o) => o[0] === nom), y1 = 262 + i * 30, y2 = 262 + j * 30, sel = nom === 'SELECT';
      s += Ln([[190, y1], [310, y2]], { c: sel ? 'var(--accent)' : 'var(--muted)', sw: sel ? 3.5 : 1.8, dash: sel ? '' : '6 4' });
    });
    ECRIT.forEach((nom, i) => { s += chip(120, 262 + i * 30, `${i + 1}  ${nom}`, { w: 140, m: 1, fill: nom === 'SELECT' ? 'var(--warn-soft)' : 'var(--panel)', stroke: nom === 'SELECT' ? 'var(--warn)' : 'var(--line)', sw: nom === 'SELECT' ? 2.5 : 1.5, fs: 13 }); });
    ORDRE.forEach(([nom], j) => { s += chip(380, 262 + j * 30, `${j + 1}  ${nom}`, { w: 140, m: 1, fill: nom === 'SELECT' ? 'var(--warn-soft)' : 'var(--accent-soft)', stroke: nom === 'SELECT' ? 'var(--warn)' : 'var(--accent)', sw: nom === 'SELECT' ? 2.5 : 1.5, fs: 13 }); });
    return s + T(250, 488, 'SELECT passe de la 1re place à la 5e : trait épais', { fs: 13, f: 'var(--muted)', max: 460 });
  }

  const colsMes = [{ n: 'id', w: 44, a: 'end' }, { n: 'composant', w: 112 }, { n: 'concentration', w: 112, a: 'end' }];
  const mes = D.from.extrait.rows;

  function panneau(k) {
    if (k === 0) return permutation();
    let s = '';
    if (k === 1 || k === 2) {
      const garde = D.where.extrait.rows.map((r) => r[1]);
      s += titre(236, k === 1 ? `FROM : la table mesures, ${n1} lignes` : `WHERE : ${n2} lignes restent sur ${n1}`);
      const t = tbl(30, 256, colsMes, mes, { rh: 28, fs: 14, etat: (i) => (k === 2 && !garde[i] ? 'ecarte' : 'normal'), marque: (i) => (k === 2 ? (garde[i] ? { t: '✓ gardée', f: 'var(--ok)' } : { t: '✗ écartée : NULL', f: 'var(--bad)', max: 150 }) : null) });
      s += t.svg + T(30, t.bottom + 22, `extrait : lignes 11 à 16 (sur ${n1})`, { a: 'start', fs: 13, f: 'var(--muted)' });
      if (k === 2) s += T(30, t.bottom + 42, `Il y a ${n1 - n2} lignes NULL en tout : ${n1} − ${n1 - n2} = ${n2}.`, { a: 'start', fs: 13, f: 'var(--muted)', max: 440 });
    } else if (k === 3 || k === 4) {
      s += titre(236, k === 3 ? `GROUP BY : ${gr.length} paquets` : `HAVING : ${hv.filter((r) => r[2]).length} paquets restent sur ${gr.length}`);
      const t = tbl(30, 256, [{ n: 'composant', w: 130 }, { n: 'nb de lignes', w: 110, a: 'end' }], hv.map((r) => [r[0], r[1]]), {
        rh: 34, fs: 15, etat: (i) => (k === 4 && !hv[i][2] ? 'ecarte' : 'normal'), teinte: (i) => L.GRP[hv[i][0]].c, tag: (i) => L.GRP[hv[i][0]].l,
        marque: (i) => (k === 4 ? (hv[i][2] ? { t: `✓ ${hv[i][1]} ≥ 9`, f: 'var(--ok)' } : { t: `✗ ${hv[i][1]} < 9`, f: 'var(--bad)' }) : null) });
      s += t.svg + T(30, t.bottom + 24, 'Une ligne = un paquet (plus une ligne de la table).', { a: 'start', fs: 13, f: 'var(--muted)', max: 440 });
    } else {
      const aff = k === 5 ? sel : ord;
      s += titre(236, k === 5 ? `SELECT : on calcule n et moyenne (${sel.length} lignes)` : k === 6 ? 'ORDER BY n DESC : du plus grand n au plus petit' : `LIMIT 2 : le résultat final (${lim.length} lignes)`);
      const t = tbl(30, 256, [{ n: 'composant', w: 120 }, { n: 'n', w: 50, a: 'end' }, { n: 'moyenne', w: 90, a: 'end' }], aff, {
        rh: 34, fs: 15, etat: (i) => (k === 7 && i >= lim.length ? 'ecarte' : 'normal'), cell: (i, j) => (k === 5 && j >= 1 ? { fill: 'var(--ok)', fo: 0.22, stroke: 'var(--ok)', sw: 2.5 } : null), teinte: (i) => L.GRP[aff[i][0]].c, tag: (i) => L.GRP[aff[i][0]].l,
        col: (j) => (k === 6 && j === 1 ? 'actif' : null), marque: (i) => (k === 7 ? (i < lim.length ? { t: `✓ rang ${i + 1}`, f: 'var(--ok)' } : { t: '✗ après la limite', f: 'var(--bad)', max: 170 }) : k === 6 ? { t: `n = ${aff[i][1]}`, f: 'var(--muted)' } : null) });
      s += t.svg + T(30, t.bottom + 24, k === 5 ? 'Colonnes nouvelles : elles n\'existaient pas avant cette étape.' : k === 6 ? 'Le tri utilise l\'alias n : SELECT est déjà passé.' : `Résultat : ${lim.map((r) => r[0]).join(' et ')}.`, { a: 'start', fs: 13, f: 'var(--muted)', max: 440 });
    }
    return s;
  }

  const S = {
    id: 'S05', nom: 'ordre-execution-sql', titre: "L'ordre d'exécution d'une requête SQL", piste: 'SQL', vb: [480, 512],
    objectif: "Comprendre que SQL exécute les clauses dans un autre ordre que celui où on les écrit (FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT), et voir l'état du tableau après chaque clause.",
    sources: [{ nom: 'Idée : « ordre logique d\'exécution » (bande des clauses avec nombre de lignes à chaque stade), vue sur Well-Structured Queries', url: 'https://well-structured-queries.vercel.app/', licence: 'aucune licence affichée (tous droits réservés)', usage: 'idée seulement : dessin, texte, tables et requête sont les nôtres' }],
    etapes: [
      { titre: "Écrit dans un ordre, exécuté dans un autre", texte: "Tu écris SELECT en premier, mais SQLite commence par FROM. Les numéros dans la marge du code donnent l'ordre réel ; les traits montrent où chaque clause se déplace (SELECT : de la 1re à la 5e place).", alt: "Diagramme à deux colonnes. À gauche, les clauses dans l'ordre d'écriture : SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT. À droite, dans l'ordre d'exécution : FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Un trait épais montre SELECT qui passe de la première à la cinquième place." },
      { titre: 'FROM : on prend la table', texte: `Tout part de la table mesures : ${n1} lignes, rien n'est encore filtré ni calculé. On voit ici un extrait (lignes 11 à 16).`, alt: `La clause FROM est allumée dans le code. Un extrait de la table mesures montre six lignes, de l'identifiant 11 à 16 ; la table en contient ${n1}.` },
      { titre: 'WHERE : on écarte des lignes', texte: `Chaque ligne est testée seule : la ligne 14 n'a pas de concentration (NULL), elle est écartée. Il reste ${n2} lignes. Les paquets n'existent pas encore : WHERE ne peut donc pas utiliser COUNT(*) ni l'alias n (SQLite répond « ${D.erreur_alias} »).`, alt: `La clause WHERE est allumée. Dans l'extrait, la ligne d'identifiant 14, dont la concentration est NULL, est barrée et marquée écartée ; les cinq autres sont gardées. Au total ${n2} lignes restent sur ${n1}.` },
      { titre: 'GROUP BY : on range en paquets', texte: `Les ${n2} lignes restantes sont rangées par composant : ${gr.length} paquets (${gr.map((r) => r[0] + ' ' + r[1]).join(', ')}). À partir d'ici, une « ligne » est un paquet.`, alt: `La clause GROUP BY est allumée. Un tableau de ${gr.length} lignes donne le nombre de lignes de chaque paquet : ${gr.map((r) => r[0] + ' ' + r[1]).join(', ')}.` },
      { titre: 'HAVING : on écarte des paquets', texte: `HAVING juge les paquets entiers, après le regroupement. ${perdus.join(', ')} n'a que ${hv.find((r) => !r[2])[1]} lignes : COUNT(*) >= 9 est faux, le paquet disparaît. Il reste ${sel.length} paquets.`, alt: `La clause HAVING est allumée. Dans le tableau des paquets, ${perdus.join(', ')} est barré et marqué écarté parce que son effectif est inférieur à 9 ; les trois autres sont gardés.` },
      { titre: 'SELECT : on calcule les colonnes', texte: "C'est seulement ici que les colonnes du résultat sont calculées (n et la moyenne) et que l'alias n est créé. Elles s'affichent en vert : elles viennent d'apparaître.", alt: `La clause SELECT est allumée. Le tableau a maintenant trois colonnes : composant, n et moyenne, pour ${sel.length} lignes ; les colonnes calculées apparaissent en vert.` },
      { titre: 'ORDER BY : on trie', texte: `Le tri peut utiliser l'alias n, puisque SELECT est déjà passé : ${ord.map((r) => r[0] + ' (' + r[1] + ')').join(', ')}.`, alt: `La clause ORDER BY est allumée. Les trois lignes sont triées par n décroissant : ${ord.map((r) => r[0] + ' ' + r[1]).join(', ')}.` },
      { titre: 'LIMIT : on garde le début', texte: `On ne garde que les ${lim.length} premières lignes : c'est le résultat final (${lim.map((r) => r[0]).join(' et ')}). ${ord[2][0]} est écarté en dernier.`, alt: `La clause LIMIT est allumée. Seules les deux premières lignes sont gardées : ${lim.map((r) => r[0]).join(' et ')} ; la troisième, ${ord[2][0]}, est barrée.` },
    ],
    dessiner(k) { return gauche(k) + panneau(k); },
    statique() { return gauche(0) + panneau(0); },
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
