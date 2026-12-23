// S13 — Fonctions de fenêtre : PARTITION BY, ORDER BY, cadre. 8 mesures réelles (4 glucose, 4 lactate) ; SQLite réel.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S13, { T, R, A, tbl } = L;
  const base = D.lignes.rows, moy = D.moy.rows, rang = D.rang.rows, cum = D.cumul.rows;
  const ordre = ['glucose', 'lactate'], X = 44, Y = 60, RH = 30;
  const calc = { moy: { n: 'moy_composant', w: 108, rows: moy, ex: 'AVG(concentration) OVER (PARTITION BY composant)' }, rang: { n: 'rang', w: 60, rows: rang }, cumul: { n: 'cumul', w: 78, rows: cum } };
  // contrôle de l'exactitude : la somme cumulée recalculée à la main doit être celle de SQLite
  cum.forEach((r, i) => { const part = cum.filter((x) => x[1] === r[1] && x[0] <= r[0]); const s = part.reduce((a, x) => a + x[2], 0); if (Math.abs(s - r[3]) > 0.011) throw new Error('S13 : cumul incohérent ligne ' + r[0]); });

  function dessiner(k, v) {
    const c = calc[v], fenetre = (v === 'rang' && k >= 2) ? rang : base;     // pour le rang, on réordonne dans la bande
    const montreCol = (v === 'moy' && k >= 2) || (v === 'rang' && k >= 3) || (v === 'cumul' && k >= 3), bandes = k >= 1 && !(v === 'moy' && k === 0);
    const cols = [{ n: 'id', w: 36, a: 'end' }, { n: 'composant', w: 92 }, { n: 'concentration', w: 96, a: 'end' }].concat(montreCol ? [{ n: c.n, w: c.w, a: 'end' }] : []);
    const valeurs = fenetre.map((r, i) => { const rr = (v === 'rang' ? rang : v === 'moy' ? moy : cum).find((x) => x[0] === r[0]); return montreCol ? [r[0], r[1], r[2], rr[3]] : [r[0], r[1], r[2]]; });
    const cur = 2;   // ligne courante pour la démonstration du cadre : 3e ligne de la bande
    const etat = (i) => { if (v !== 'cumul' || k !== 2) return 'normal'; return i < 4 && i <= cur ? 'actif' : 'pale'; };
    let s = '';
    const t = tbl(X, Y, cols, valeurs, { rh: RH, fs: 13, etat, tag: (i) => (k >= 1 ? L.GRP[valeurs[i][1]].l : null), col: (j) => (j === 3 ? 'actif' : (v === 'rang' && k >= 2 && j === 2 ? 'actif' : null)), cell: (i, j) => (j === 3 ? { fill: 'var(--ok)', fo: 0.22, stroke: 'var(--ok)', sw: 2.5 } : null) });
    s += T(X, Y - 10, k === 0 ? 'mesures (extrait) : 8 lignes' : `8 lignes conservées${v === 'rang' && k >= 2 ? ', triées par bande' : ''}`, { a: 'start', g: 1, fs: 14, max: 300 }) + t.svg;
    if (bandes) ordre.forEach((nom, b) => {
      const y1 = Y + RH + b * 4 * RH, gr = L.GRP[nom];
      s += R(X - 4, y1 - 2, t.w + 8, 4 * RH + 4, { rx: 10, fill: 'none', stroke: gr.c, sw: 3, dash: '' }) + T(X + t.w + 14, y1 + RH, `bande ${gr.l}`, { a: 'start', g: 1, fs: 13 }) + T(X + t.w + 14, y1 + RH + 18, nom, { a: 'start', fs: 12.5, f: 'var(--muted)', max: 120 });
    });
    if (k === 0) {   // contraste avec GROUP BY
      const gt = tbl(X + 250, Y + 40, [{ n: 'composant', w: 96 }, { n: 'moyenne', w: 76, a: 'end' }], D.group.rows, { rh: 30, fs: 12.5 });
      s += T(X + 250, Y + 28, 'GROUP BY : 2 lignes', { a: 'start', g: 1, fs: 13 }) + gt.svg + L.lignes(X + 250, Y + 150, ['Les 8 lignes', 'ont disparu.', 'Avec OVER, elles', 'restent.'], { a: 'start', fs: 13, f: 'var(--muted)', lh: 18 });
    }
    if (v === 'moy' && k === 2) s += T(X + 2, Y + RH + 8 * RH + 24, 'même valeur dans toute la bande', { a: 'start', fs: 13, g: 1, f: 'var(--ok)', max: 300 });
    if (v === 'rang' && k >= 2) s += T(X + 2, Y + RH + 8 * RH + 24, k === 2 ? '↓ ORDER BY concentration DESC, dans chaque bande' : 'rang 1 = la plus grande concentration de la bande', { a: 'start', fs: 13, g: 1, f: 'var(--muted)', max: 430 });
    if (v === 'cumul' && k === 2) {
      const sm = cum.filter((x) => x[1] === 'glucose').slice(0, cur + 1), tot = sm.map((x) => x[2]).join(' + ');
      s += T(X + 2, Y + RH + 8 * RH + 24, 'cadre : de la 1re ligne de la bande à la ligne courante', { a: 'start', fs: 13, g: 1, f: 'var(--muted)', max: 430 }) + T(X + 2, Y + RH + 8 * RH + 46, `${tot} = ${sm[cur][3]}`, { a: 'start', m: 1, fs: 13, g: 1, max: 430 });
      s += T(X + t.w + 14, Y + RH + (cur + 0.5) * RH + 5, '◀ ligne courante', { a: 'start', g: 1, fs: 12.5, max: 120 });
    }
    return s;
  }
  const S = {
    id: 'S13', nom: 'fonctions-de-fenetre', titre: 'Fonctions de fenêtre : OVER, PARTITION BY, ORDER BY, cadre', piste: 'SQL', vb: [480, 410],
    objectif: "Comprendre qu'une fonction de fenêtre calcule par bande (PARTITION BY) sans supprimer de lignes — contrairement à GROUP BY — puis voir ORDER BY ranger les lignes dans la bande (rang) et le cadre (ROWS BETWEEN …) limiter les lignes prises en compte (cumul).",
    sources: [{ nom: 'Idée : la partition qu\'on change pour voir les bandes se reformer (leçon PARTITION BY de Well-Structured Queries)', url: 'https://well-structured-queries.vercel.app/', licence: 'aucune licence affichée (tous droits réservés)', usage: 'idée seulement : tables, requêtes, dessins et textes sont les nôtres' }],
    variantes: { titre: 'Fonction', options: [{ id: 'moy', label: 'AVG … OVER' }, { id: 'rang', label: 'RANK() OVER' }, { id: 'cumul', label: 'SUM … cadre' }] },
    etapes: (v) => ({
      moy: [
        { titre: '8 lignes, et GROUP BY pour comparer', texte: "À gauche, 8 mesures. GROUP BY composant ne renverrait que 2 lignes : les mesures disparaîtraient. Une fonction de fenêtre, elle, garde les 8 lignes.", alt: "Un tableau de 8 mesures (4 glucose, 4 lactate). À droite, le résultat d'un GROUP BY : seulement 2 lignes, une moyenne par composant." },
        { titre: 'PARTITION BY : des bandes', texte: "PARTITION BY composant coupe les lignes en deux bandes, glucose et lactate. Rien n'est supprimé : les lignes restent là où elles sont.", alt: "Le tableau est entouré de deux bandes : une pour les 4 lignes de glucose (Gl), une pour les 4 lignes de lactate (La)." },
        { titre: 'La même valeur dans toute la bande', texte: `AVG(concentration) OVER (PARTITION BY composant) calcule la moyenne de la bande et l'écrit sur CHAQUE ligne de la bande : ${moy[0][3]} pour le glucose, ${moy[4][3]} pour le lactate. Tu peux ainsi comparer chaque mesure à la moyenne de son groupe.`, alt: `Une colonne moy_composant est ajoutée : ${moy[0][3]} sur les quatre lignes de glucose, ${moy[4][3]} sur les quatre lignes de lactate.` },
      ],
      rang: [
        { titre: '8 lignes, et GROUP BY pour comparer', texte: "À gauche, 8 mesures. GROUP BY ne garderait que 2 lignes. Avec OVER, on garde les 8 lignes et on ajoute une colonne.", alt: "Un tableau de 8 mesures, et à droite un GROUP BY réduit à 2 lignes." },
        { titre: 'PARTITION BY : des bandes', texte: "PARTITION BY composant : deux bandes indépendantes. Le rang recommencera à 1 dans chacune.", alt: "Deux bandes entourent les lignes de glucose et de lactate." },
        { titre: 'ORDER BY : on range dans chaque bande', texte: "ORDER BY concentration DESC range les lignes de chaque bande de la plus grande à la plus petite (les lignes ont changé de place, mais restent dans leur bande).", alt: "Dans chaque bande, les lignes sont triées par concentration décroissante. La colonne concentration est encadrée." },
        { titre: 'RANK : le numéro dans la bande', texte: `RANK() numérote les lignes dans cet ordre : ${rang[0][1]} ${rang.slice(0, 4).map((r) => r[3]).join(', ')} puis ${rang[4][1]} ${rang.slice(4).map((r) => r[3]).join(', ')}. La plus grande concentration de chaque bande a le rang 1.`, alt: `Une colonne rang est ajoutée : de 1 à 4 dans la bande glucose, de 1 à 4 dans la bande lactate.` },
      ],
      cumul: [
        { titre: '8 lignes, et GROUP BY pour comparer', texte: "À gauche, 8 mesures. GROUP BY ne garderait que 2 lignes. Une fonction de fenêtre les garde toutes.", alt: "Un tableau de 8 mesures, et à droite un GROUP BY réduit à 2 lignes." },
        { titre: 'PARTITION BY : des bandes', texte: "PARTITION BY composant : deux bandes. Le cumul recommencera à zéro dans chacune.", alt: "Deux bandes entourent les lignes de glucose et de lactate." },
        { titre: 'Le cadre : jusqu\'à la ligne courante', texte: `Pour chaque ligne, SQLite additionne les lignes du cadre : ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW = de la première ligne de la bande jusqu'à la ligne courante. Pour la 3e ligne du glucose : ${cum.filter((x) => x[1] === 'glucose').slice(0, 3).map((x) => x[2]).join(' + ')} = ${cum[2][3]}.`, alt: "Dans la bande glucose, les trois premières lignes sont encadrées en gras : c'est le cadre de la ligne courante, la troisième. La quatrième ligne est grisée. Une somme est affichée sous le tableau." },
        { titre: 'Le cumul, ligne par ligne', texte: `Chaque ligne a son propre cadre, donc sa propre somme : ${cum.slice(0, 4).map((r) => r[3]).join(', ')} pour le glucose. Le cumul repart de ${cum[4][3]} au début de la bande lactate.`, alt: `Une colonne cumul est ajoutée : ${cum.map((r) => r[3]).join(', ')}.` },
      ],
    }[v]),
    dessiner,
    sql: (v) => ({ moy: D.moy, rang: D.rang, cumul: D.cumul }[v].sql + ';'),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
