// S11 — GROUP BY, agrégats (COUNT(*) ≠ COUNT(col)) et HAVING ; WHERE retire des LIGNES avant, HAVING retire des PAQUETS après. SQLite réel.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S11, { T, R, tbl } = L;
  const chips = D.chips.rows;                                      // [id, composant, concentration] triés par composant puis id
  const parId = [...chips].sort((a, b) => a[0] - b[0]);
  const noms = ['cholesterol', 'creatinine', 'glucose', 'lactate'];
  const SQL = { sans: D.sans.sql, where: D.where.sql, having: D.having.sql };
  const AGG = { sans: D.sans.rows, where: D.where.rows, having: D.having.rows };
  const PH = { sans: ['lignes', 'paquets', 'agregats', 'resultat'], where: ['lignes', 'where', 'paquets', 'agregats'], having: ['lignes', 'paquets', 'agregats', 'having'] };
  const sq = (x, y, nul, o = {}) => R(x, y, 20, 20, { rx: 4, fill: nul ? 'var(--warn-soft)' : o.fill || 'var(--accent-soft)', stroke: o.stroke || (nul ? 'var(--warn)' : 'var(--accent)'), sw: o.sw || 1.8, dash: nul ? '3 2' : '' }) + (o.croix ? T(x + 10, y + 15, '✗', { g: 1, fs: 14, f: 'var(--bad)' }) : '');
  const leg = (y) => sq(14, y, false) + T(40, y + 15, 'une mesure', { a: 'start', fs: 13 }) + sq(150, y, true) + T(176, y + 15, 'NULL (valeur absente)', { a: 'start', fs: 13 });

  function plat(v, ph) {   // toutes les lignes, dans l'ordre des id
    let s = T(14, 24, `mesures : ${parId.length} lignes`, { a: 'start', g: 1, fs: 14 });
    parId.forEach((r, i) => { const x = 14 + (i % 14) * 33, y = 36 + Math.floor(i / 14) * 32, nul = r[2] === null; s += sq(x, y, nul, { croix: ph === 'where' && nul, stroke: ph === 'where' && nul ? 'var(--bad)' : null }); });
    s += leg(36 + 4 * 32 + 6);
    if (ph === 'where') s += T(14, 36 + 4 * 32 + 56, `WHERE retire ${D.sans.rows.reduce((a, r) => a + r[1] - r[2], 0)} lignes NULL : ${parId.length} → ${D.where.rows.reduce((a, r) => a + r[1], 0)}`, { a: 'start', g: 1, fs: 14, max: 440 });
    return s;
  }
  function piles(v, ph) {
    const fin = ph === 'agregats' || ph === 'resultat' || ph === 'having', ag = AGG[v], ok = new Set(D.having.rows.map((r) => r[0]));
    let s = '';
    noms.forEach((nom, k) => {
      const x = 8 + k * 118, y = 14, hP = ph === 'having' ? 226 : 204, gr = L.GRP[nom], lg = chips.filter((r) => r[1] === nom && !(v === 'where' && r[2] === null)), drop = ph === 'having' && !ok.has(nom);
      const a = ag.find((r) => r[0] === nom) || D.sans.rows.find((r) => r[0] === nom), h = fin ? hP : 150;
      s += `<g${drop ? ' opacity=".55"' : ''}>` + R(x, y, 110, h, { fill: 'var(--panel)', stroke: drop ? 'var(--bad)' : gr.c, sw: 2.2, dash: drop ? '6 4' : '' }) + R(x, y, 110, 26, { rx: 8, fill: gr.c, fo: 0.2, stroke: 'none', sw: 0 });
      s += T(x + 6, y + 18, `${gr.l} ${nom}`, { a: 'start', g: 1, fs: 12.5, max: 100, td: drop });
      lg.forEach((r, i) => { s += sq(x + 8 + (i % 4) * 25, y + 34 + Math.floor(i / 4) * 26, r[2] === null); });
      if (fin) {
        const ya = y + 34 + 4 * 26 + 6;
        s += L.lignes(x + 8, ya + 14, [`COUNT(*) = ${a[1]}`, `COUNT(c) = ${a[2]}`, `AVG = ${a[3]}`], { a: 'start', m: 1, fs: 12, g: 1, lh: 18, max: 98 });
        if (ph === 'having') s += T(x + 55, y + h - 8, drop ? `✗ ${a[1]} < 10` : `✓ ${a[1]} ≥ 10`, { g: 1, fs: 13, f: drop ? 'var(--bad)' : 'var(--ok)' });
      } else s += T(x + 55, y + h - 8, `${lg.length} lignes`, { fs: 12.5, f: 'var(--muted)' });
      s += '</g>';
    });
    return s;
  }
  function dessiner(k, v) {
    const ph = PH[v][k];
    if (ph === 'lignes' || ph === 'where') return plat(v, ph);
    let s = piles(v, ph);
    const yl = ph === 'having' ? 252 : 230;
    if (ph === 'agregats' || ph === 'resultat' || ph === 'having') s += leg(yl);
    if (ph === 'resultat') {
      const t = tbl(14, 304, [{ n: 'composant', w: 110 }, { n: 'n_lignes', w: 80, a: 'end' }, { n: 'n_valeurs', w: 90, a: 'end' }, { n: 'moyenne', w: 80, a: 'end' }], D.sans.rows, { rh: 28, fs: 13, etat: () => 'nouveau', teinte: (i) => L.GRP[D.sans.rows[i][0]].c });
      s += T(14, 296, 'Résultat : une ligne par paquet', { a: 'start', g: 1, fs: 14 }) + t.svg;
    }
    if (ph === 'having') s += T(14, 296, `Résultat : ${D.having.rows.length} lignes (les paquets de moins de 10 lignes ont disparu)`, { a: 'start', g: 1, fs: 13, max: 452 });
    if (ph === 'agregats') s += T(14, 272, v === 'where' ? 'Plus de NULL : COUNT(*) et COUNT(concentration) sont égaux.' : 'COUNT(*) compte les lignes ; COUNT(concentration) ignore les NULL.', { a: 'start', fs: 13, g: 1, max: 452 });
    return s;
  }
  const S = {
    id: 'S11', nom: 'group-by-agregats-having', titre: 'GROUP BY, agrégats et HAVING', piste: 'SQL', vb: [480, 450], alto: (k, v) => ({ sans: 450, where: 310, having: 320 }[v]),
    objectif: "Voir GROUP BY ranger les lignes en paquets, les fonctions d'agrégat (COUNT, AVG) calculer une valeur par paquet, COUNT(*) différer de COUNT(colonne) quand il y a des NULL, et HAVING (après les paquets) différer de WHERE (avant).",
    sources: [],
    variantes: { titre: 'Filtre', options: [{ id: 'sans', label: 'Aucun filtre' }, { id: 'where', label: 'WHERE' }, { id: 'having', label: 'HAVING' }] },
    etapes: (v) => ({
      sans: [
        { titre: 'Les lignes de la table', texte: "Chaque carré est une mesure de la table mesures. Les carrés en pointillés sont les mesures sans valeur (NULL).", alt: `${parId.length} carrés alignés représentent les mesures ; quatre d'entre eux, en pointillés, sont NULL.` },
        { titre: 'GROUP BY : un paquet par composant', texte: "GROUP BY composant range les carrés en 4 paquets. Chaque paquet reçoit une couleur ET deux lettres (Gl, Cr, La, Ch) : on ne se fie pas à la couleur seule.", alt: `Quatre paquets de carrés : ${noms.map((n) => n + ' ' + chips.filter((r) => r[1] === n).length).join(', ')}.` },
        { titre: 'Agrégats : une valeur par paquet', texte: `COUNT(*) compte toutes les lignes du paquet ; COUNT(concentration) ne compte que celles qui ont une valeur ; AVG ignore les NULL. Cholesterol : ${AGG.sans[0][1]} lignes mais ${AGG.sans[0][2]} valeurs.`, alt: `Sous chaque paquet, COUNT(*), COUNT(concentration) et AVG : ${AGG.sans.map((r) => `${r[0]} ${r[1]}, ${r[2]}, ${r[3]}`).join(' ; ')}.` },
        { titre: 'Le résultat : une ligne par paquet', texte: "Chaque paquet devient une ligne du résultat, avec ses agrégats. Aucun paquet n'a été écarté : il n'y a ni WHERE ni HAVING.", alt: `Un tableau de ${AGG.sans.length} lignes : ${AGG.sans.map((r) => r.join(' / ')).join(' ; ')}.` },
      ],
      where: [
        { titre: 'Les lignes de la table', texte: "Chaque carré est une mesure de la table mesures. Les carrés en pointillés sont les mesures sans valeur (NULL).", alt: `${parId.length} carrés représentent les mesures ; quatre sont NULL.` },
        { titre: 'WHERE : on retire des LIGNES', texte: "WHERE s'exécute avant le regroupement : il retire les lignes une par une. Ici les 4 lignes NULL sont barrées et disparaissent avant que les paquets n'existent.", alt: "Les quatre carrés NULL sont barrés d'une croix : ils sont écartés avant le regroupement." },
        { titre: 'GROUP BY : paquets des lignes restantes', texte: `Les paquets ne contiennent plus que les lignes qui ont passé WHERE : ${AGG.where.map((r) => r[0] + ' ' + r[1]).join(', ')}.`, alt: `Quatre paquets, sans aucun carré NULL : ${AGG.where.map((r) => r[0] + ' ' + r[1] + ' lignes').join(', ')}.` },
        { titre: 'Agrégats : les effectifs ont changé', texte: "Comme les NULL sont partis avant, COUNT(*) et COUNT(concentration) sont égaux. Retirer des lignes change les effectifs ET les moyennes.", alt: `Sous chaque paquet, COUNT(*) égale COUNT(concentration) : ${AGG.where.map((r) => `${r[0]} ${r[1]}`).join(', ')}.` },
      ],
      having: [
        { titre: 'Les lignes de la table', texte: "Chaque carré est une mesure de la table mesures. Les carrés en pointillés sont les mesures sans valeur (NULL).", alt: `${parId.length} carrés représentent les mesures ; quatre sont NULL.` },
        { titre: 'GROUP BY : un paquet par composant', texte: "On regroupe d'abord, sans rien retirer : les NULL restent dans leurs paquets.", alt: `Quatre paquets : ${noms.map((n) => n + ' ' + chips.filter((r) => r[1] === n).length).join(', ')}.` },
        { titre: 'Agrégats : une valeur par paquet', texte: `Les agrégats sont calculés pour chaque paquet. HAVING pourra s'en servir, ce que WHERE ne peut pas faire (les paquets n'existent pas encore au moment de WHERE).`, alt: `Sous chaque paquet, les agrégats : ${AGG.sans.map((r) => `${r[0]} ${r[1]}, ${r[2]}, ${r[3]}`).join(' ; ')}.` },
        { titre: 'HAVING : on retire des PAQUETS', texte: `HAVING COUNT(*) >= 10 juge chaque paquet entier, après le calcul : glucose (8) et creatinine (9) disparaissent en bloc. Il reste ${AGG.having.map((r) => r[0]).join(' et ')}.`, alt: `Les paquets glucose et creatinine sont barrés et marqués écartés (moins de 10 lignes) ; cholesterol et lactate sont gardés.` },
      ],
    }[v]),
    dessiner,
    sql: (v) => SQL[v] + ';',
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
