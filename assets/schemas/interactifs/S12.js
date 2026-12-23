// S12 — Sous-requête et CTE (WITH). Valeurs : SQLite réel (donnees.json) — moyenne du glucose, lignes retenues, table moy de la CTE, 20 lignes au-dessus de la moyenne de leur composant.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S12, C = g.QDD_DONNEES.S11, { T, R, A, tbl } = L;
  const gl = D.glucose.rows, gardees = new Set(D.sous.rows.map((r) => r[0])), moy = D.moyenne_glucose, moy2 = +moy.toFixed(2);
  const ctePris = new Set(D.cte.rows.map((r) => r[0])), mc = Object.fromEntries(D.cte_def.rows), ech = C.chips.rows.filter((r) => r[0] >= 9 && r[0] <= 16).sort((a, b) => a[0] - b[0]);

  function sous(k) {
    let s = '';
    const t = tbl(14, 40, [{ n: 'id', w: 40, a: 'end' }, { n: 'concentration', w: 108, a: 'end' }], gl, { rh: 30, fs: 13, etat: (i) => (k >= 2 ? (gardees.has(gl[i][0]) ? 'normal' : k >= 3 ? 'ecarte' : 'normal') : 'normal'), marque: (i) => (k >= 2 ? (gardees.has(gl[i][0]) ? { t: `✓ > ${moy2}`, f: 'var(--ok)' } : { t: `✗ ≤ ${moy2}`, f: 'var(--bad)' }) : null) });
    s += T(14, 28, 'mesures de glucose (8 lignes)', { a: 'start', g: 1, fs: 13.5, max: 300 }) + t.svg;
    const bx = 300;
    s += R(bx, 40, 170, 92, { rx: 12, fill: k === 1 ? 'var(--accent-soft)' : 'var(--panel)', stroke: 'var(--accent)', sw: k === 1 ? 3 : 2 }) + T(bx + 12, 62, '1 · requête interne', { a: 'start', g: 1, fs: 13, max: 150 }) + L.lignes(bx + 12, 84, ['AVG(concentration)', 'pour le glucose'], { a: 'start', m: 1, fs: 12, lh: 17, max: 150 });
    if (k >= 1) s += R(bx + 12, 106, 146, 22, { rx: 11, fill: 'var(--ok-soft)', stroke: 'var(--ok)', sw: 2 }) + T(bx + 85, 122, `= ${moy}`, { g: 1, m: 1, fs: 12.5 });
    if (k >= 2) s += A([[bx + 85, 134], [bx + 85, 166]], { c: 'var(--accent)', sw: 3 });
    s += R(bx, 170, 170, 92, { rx: 12, fill: k >= 2 ? 'var(--accent-soft)' : 'var(--panel)', stroke: 'var(--accent)', sw: k >= 2 ? 3 : 2, dash: k >= 2 ? '' : '5 4' }) + T(bx + 12, 192, '2 · requête externe', { a: 'start', g: 1, fs: 13, max: 150 }) + L.lignes(bx + 12, 214, ['WHERE concentration', `> ${moy2}`], { a: 'start', m: 1, fs: 12, lh: 17, max: 150 });
    if (k >= 3) s += T(bx + 85, 252, `${D.sous.rows.length} lignes retenues`, { g: 1, fs: 12.5, f: 'var(--ok)' });
    if (k < 2) s += T(bx + 85, 214, k === 0 ? '(attend la valeur)' : '(attend…)', { fs: 12.5, f: 'var(--muted)' });
    return s + T(14, 344, k === 0 ? 'Question : quelles mesures dépassent la moyenne du glucose ?' : k === 1 ? `La requête interne s'exécute d'abord, une seule fois : ${moy}.` : k === 2 ? 'Chaque ligne est comparée à cette valeur.' : `Résultat : les lignes ${D.sous.rows.map((r) => r[0]).join(', ')}.`, { a: 'start', g: 1, fs: 13.5, max: 452 });
  }
  function cte(k) {
    let s = '';
    const tm = tbl(14, 40, [{ n: 'composant', w: 100 }, { n: 'm', w: 70, a: 'end' }], Object.entries(mc), { rh: 30, fs: 13, etat: () => (k >= 1 ? 'nouveau' : 'normal'), teinte: (i) => L.GRP[Object.keys(mc)[i]].c });
    s += T(14, 28, k >= 1 ? 'CTE « moy » : une ligne par composant' : 'CTE « moy » (à calculer)', { a: 'start', g: 1, fs: 13.5, max: 300 }) + (k >= 1 ? tm.svg : R(14, 40, 170, 150, { rx: 0, fill: 'none', stroke: 'var(--line)', dash: '5 4', sw: 1.5 }));
    const tab = tbl(14, 252, [{ n: 'id', w: 40, a: 'end' }, { n: 'composant', w: 100 }, { n: 'concentration', w: 108, a: 'end' }, { n: 'm', w: 54, a: 'end' }], ech.map((r) => [r[0], r[1], r[2], k >= 2 ? mc[r[1]] : '']), { rh: 24, fs: 12.5, nul: 'NULL', etat: (i) => (k >= 3 ? (ctePris.has(ech[i][0]) ? 'normal' : 'ecarte') : 'normal'), marque: (i) => (k >= 3 ? (ctePris.has(ech[i][0]) ? { t: '✓ gardée', f: 'var(--ok)' } : { t: ech[i][2] === null ? '✗ NULL' : '✗ ≤ m', f: 'var(--bad)' }) : null), teinte: (i) => L.GRP[ech[i][1]].c });
    s += T(14, 240, 'mesures (extrait : id 9 à 16)', { a: 'start', g: 1, fs: 13.5, max: 300 }) + tab.svg;
    if (k >= 2) s += A([[300, 196], [300, 248]], { c: 'var(--accent)', sw: 3 }) + T(312, 226, 'JOIN sur le composant', { a: 'start', fs: 12.5, g: 1, f: 'var(--accent)', max: 160 });
    return s + T(14, 492, k === 0 ? 'Question : quelles mesures dépassent la moyenne de LEUR composant ?' : k === 1 ? 'La CTE s\'exécute d\'abord : c\'est une table temporaire nommée.' : k === 2 ? 'Chaque mesure reçoit la moyenne m de son composant.' : `Sur les 43 mesures, ${D.cte.rows.length} dépassent la moyenne de leur composant.`, { a: 'start', g: 1, fs: 13.5, max: 452 });
  }
  const S = {
    id: 'S12', nom: 'sous-requete-cte', titre: 'Sous-requête et CTE (WITH)', piste: 'SQL', vb: [480, 330], alto: (k, v) => (v === 'sous' ? 360 : 510),
    objectif: "Comprendre qu'une requête peut en contenir une autre : la sous-requête (ou la CTE introduite par WITH) s'exécute d'abord et son résultat sert à la requête externe, et savoir quand une CTE (une table temporaire nommée) est plus lisible qu'une sous-requête.",
    sources: [],
    variantes: { titre: 'Forme', options: [{ id: 'sous', label: 'Sous-requête (une valeur)' }, { id: 'cte', label: 'CTE WITH (un tableau)' }] },
    etapes: (v) => (v === 'sous' ? [
      { titre: 'La question', texte: "On veut les mesures de glucose supérieures à la moyenne du glucose. Mais cette moyenne n'est pas dans la table : il faut d'abord la calculer.", alt: "Un tableau de 8 mesures de glucose à gauche ; à droite deux cadres : la requête interne (moyenne) et la requête externe (comparaison), pas encore remplis." },
      { titre: 'La requête interne s\'exécute d\'abord', texte: `La sous-requête SELECT AVG(concentration) … ne dépend pas de la ligne en cours : SQLite la calcule une fois. Résultat : ${moy}.`, alt: `Le cadre de la requête interne affiche la valeur ${moy}.` },
      { titre: 'La requête externe compare', texte: `La valeur passe dans la requête externe, qui compare chaque ligne : WHERE concentration > ${moy2}.`, alt: `Une flèche descend de la requête interne vers la requête externe. Chaque ligne du tableau reçoit une coche si elle dépasse ${moy2}, une croix sinon.` },
      { titre: 'Le résultat', texte: `${D.sous.rows.length} lignes passent : ${D.sous.rows.map((r) => 'id ' + r[0] + ' (' + r[1] + ')').join(', ')}. Les autres sont écartées.`, alt: `Les lignes qui ne dépassent pas ${moy2} sont barrées ; il reste ${D.sous.rows.length} lignes.` },
    ] : [
      { titre: 'La question', texte: "Cette fois on compare chaque mesure à la moyenne de SON composant : il faut une moyenne par composant, donc un tableau, pas une seule valeur.", alt: "Un cadre pointillé pour la table temporaire moy et, dessous, un extrait de huit mesures." },
      { titre: 'La CTE : une table temporaire nommée', texte: "WITH moy AS (SELECT composant, AVG(concentration) AS m … GROUP BY composant) calcule une moyenne par composant et lui donne un nom, utilisable comme une table dans la requête qui suit.", alt: `La table temporaire moy apparaît : ${Object.entries(mc).map(([c, m]) => c + ' ' + m).join(', ')}.` },
      { titre: 'On la relie aux mesures', texte: "JOIN moy ON moy.composant = mesures.composant : chaque mesure reçoit la moyenne m de son composant.", alt: "Une flèche relie la table moy au tableau des mesures ; une colonne m apparaît avec la moyenne du composant de chaque ligne." },
      { titre: 'Le filtre', texte: `WHERE concentration > m garde ${D.cte.rows.length} mesures sur 43. Une mesure NULL (ligne 14) n'est jamais gardée : la comparaison avec NULL est inconnue (voir S14).`, alt: `Les mesures qui ne dépassent pas leur moyenne, et celle dont la concentration est NULL, sont barrées. Il reste ${D.cte.rows.length} mesures sur 43.` },
    ]),
    dessiner: (k, v) => (v === 'sous' ? sous(k) : cte(k)),
    sql: (v, k) => (v === 'sous' ? D.sous.sql : D.cte.sql) + ';',
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
