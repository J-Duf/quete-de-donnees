// S17 — La carte des tests : 10 tests rangés selon ce qu'on compare (colonnes) et la forme des données (lignes). Trois questions éliminent les cartes jusqu'au test conseillé (exécuté dans R : voir S16).
// Idée seulement : carte « 3 questions, 9 tests » vue dans l'Inbox de Jean (Statistics Visually) ; carte, pictogrammes, textes et exemples sont les nôtres.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S16, { T, R } = L;
  const TEST = Object.fromEntries(D.tests.map((t) => [t.id, t])), sim = D.n3.sim, n3 = D.n3;
  const fp = (p) => (p < 0.0001 ? p.toExponential(1).replace('e', ' e') : p.toFixed(4).replace(/0+$/, '').replace(/\.$/, ''));
  // position (colonne c, ligne r) + attributs servant à éliminer
  const CARTES = [
    { id: 'A', c: 0, r: 0, type: 'num', col: 'indep', forme: 'cloche', nom: 'Welch (t)', fn: 't.test()' },
    { id: 'C', c: 1, r: 0, type: 'num', col: 'pair', forme: 'cloche', nom: 't apparié', fn: 't.test()', plus: 'paired = TRUE' },
    { id: 'E', c: 2, r: 0, type: 'num', col: 'multi', forme: 'cloche', nom: 'ANOVA', fn: 'aov()' },
    { id: 'B', c: 0, r: 1, type: 'num', col: 'indep', forme: 'rang', nom: 'Mann-Whitney', fn: 'wilcox.test()' },
    { id: 'D', c: 1, r: 1, type: 'num', col: 'pair', forme: 'rang', nom: 'Wilcoxon signé', fn: 'wilcox.test()', plus: 'paired = TRUE' },
    { id: 'F', c: 2, r: 1, type: 'num', col: 'multi', forme: 'rang', nom: 'Kruskal-Wallis', fn: 'kruskal.test()' },
    { id: 'G', c: 0, r: 2, type: 'num', col: 'lien', forme: 'cloche', nom: 'Pearson', fn: 'cor.test()' },
    { id: 'H', c: 1, r: 2, type: 'num', col: 'lien', forme: 'rang', nom: 'Spearman', fn: 'cor.test()' },
    { id: 'I', c: 2, r: 2, type: 'cat', col: 'lien', forme: 'att5', nom: 'χ²', fn: 'chisq.test()', plus: 'attendus ≥ 5' },
    { id: 'J', c: 2, r: 3, type: 'cat', col: 'lien', forme: 'petit', nom: 'Fisher', fn: 'fisher.test()', plus: 'effectifs < 5' },
  ];
  const COLS = ['2 groupes indépendants', 'mêmes sujets, 2 fois', '3 groupes ou plus'], COLS3 = ['nombre × nombre', '', 'catégories'];
  const ROWS = ['Nombres en cloche', 'Nombres asymétriques (rangs)', 'Lien / catégories'];
  const W = 146, H = 64, GX = 7, X0 = 14, Y0 = 46, PASR = 90;
  const pos = (c) => ({ x: X0 + c.c * (W + GX), y: c.r <= 2 ? Y0 + c.r * PASR : Y0 + 2 * PASR + H + 8 });

  // glyphes : petits pictogrammes (formes génériques, pas des données)
  const glyphe = (c, x, y) => {
    const d = (a, b, f) => `<circle cx="${x + a}" cy="${y + b}" r="2.6" fill="${f || 'var(--ink)'}"/>`; let s = '';
    if (c.col === 'indep') s = [[4, 12], [8, 8], [12, 14], [6, 18], [10, 20]].map(([a, b]) => d(a, b)).join('') + [[26, 5], [30, 10], [34, 4], [28, 14], [32, 17]].map(([a, b]) => d(a, b)).join('') + (c.forme === 'rang' ? d(36, 26) : '');
    else if (c.col === 'pair') s = [8, 14, 20].map((b, i) => d(6, b) + d(32, b - 5 + i * 2) + `<path d="M${x + 6} ${y + b} L${x + 32} ${y + b - 5 + i * 2}" stroke="var(--muted)" stroke-width="1.2"/>`).join('') + (c.forme === 'rang' ? d(32, 28) : '');
    else if (c.col === 'multi') s = [[3, 14], [7, 10], [5, 18]].map(([a, b]) => d(a, b)).join('') + [[16, 6], [20, 11], [18, 15]].map(([a, b]) => d(a, b)).join('') + [[30, 18], [34, 22], [32, 14]].map(([a, b]) => d(a, b)).join('') + (c.forme === 'rang' ? d(38, 3) : '');
    else if (c.type === 'cat') s = [[4, 18, 8], [14, 10, 16], [26, 14, 12], [36, 6, 20]].map(([a, b, h], i) => `<rect x="${x + a}" y="${y + 26 - h}" width="8" height="${h}" fill="${i % 2 ? 'var(--c2)' : 'var(--c1)'}" stroke="var(--ink)" stroke-width="1"/>`).join('');
    else s = [[4, 22], [9, 18], [14, 19], [20, 12], [26, 14], [32, 6]].map(([a, b]) => d(a, b)).join('') + (c.forme === 'cloche' ? `<path d="M${x + 2} ${y + 24} L${x + 36} ${y + 4}" stroke="var(--accent)" stroke-width="1.6"/>` : `<path d="M${x + 2} ${y + 24} Q${x + 14} ${y + 20} ${x + 20} ${y + 12} T${x + 36} ${y + 5}" stroke="var(--accent)" stroke-width="1.6" fill="none"/>`);
    return s;
  };
  // quelles cartes survivent à l'étape k pour le test visé v ?
  function vivantes(k, v) {
    const cible = CARTES.find((c) => c.id === v);
    return CARTES.filter((c) => {
      if (k >= 1 && c.type !== cible.type) return false;
      if (k >= 2 && c.col !== cible.col) return false;
      if (k >= 3 && cible.type === 'num' && c.forme !== cible.forme) return false;
      if (k >= 3 && cible.type === 'cat' && c.id !== v) return false;
      return true;
    }).map((c) => c.id);
  }
  function dessiner(k, v) {
    const viv = new Set(vivantes(k, v)); let s = '';
    COLS.forEach((n, i) => { s += T(X0 + i * (W + GX) + W / 2, 18, n, { fs: 12.5, g: 1, max: W }); });
    s += T(X0, 36, ROWS[0], { a: 'start', fs: 12.5, g: 1, f: 'var(--muted)' }) + T(X0, Y0 + PASR - 10, ROWS[1], { a: 'start', fs: 12.5, g: 1, f: 'var(--muted)' }) + T(X0, Y0 + 2 * PASR - 10, ROWS[2], { a: 'start', fs: 12.5, g: 1, f: 'var(--muted)' });
    CARTES.forEach((c) => {
      const { x, y } = pos(c), on = viv.has(c.id), cible = c.id === v && k === 3;
      s += `<g opacity="${on ? 1 : 0.28}">` + R(x, y, W, H, { rx: 10, fill: cible ? 'var(--ok-soft)' : 'var(--panel)', stroke: cible ? 'var(--ok)' : on && k > 0 ? 'var(--accent)' : 'var(--line)', sw: cible ? 3.5 : on && k > 0 ? 2.2 : 1.6, dash: on ? '' : '5 4' }) + glyphe(c, x + W - 44, y + 8);
      s += T(x + 8, y + 22, c.nom, { a: 'start', fs: 12.5, g: 1, max: W - 54 }) + T(x + 8, y + 39, c.fn, { a: 'start', m: 1, fs: 12, f: 'var(--muted)', max: W - 16 }) + (c.plus ? T(x + 8, y + 55, c.plus, { a: 'start', m: 1, fs: 12, g: 1, f: 'var(--muted)', max: W - 16 }) : '') + (!on ? T(x + W - 12, y + H - 8, '✗', { a: 'end', g: 1, fs: 14, f: 'var(--bad)' }) : cible ? T(x + W - 12, y + H - 8, '✓', { a: 'end', g: 1, fs: 16, f: 'var(--ok)' }) : '') + '</g>';
    });
    // carte J (Fisher) : sous la carte χ², même colonne
    const t = TEST[v];
    const yb = Y0 + 2 * PASR + 2 * H + 8 + 34;
    if (k === 3) {
      s += T(14, yb, `Vrai résultat dans R (${t.jeu}) : p = ${fp(t.p)}`, { a: 'start', g: 1, fs: 14, max: 452 });
      s += T(14, yb + 22, t.code.length > 58 ? t.code.slice(0, 58) + '…' : t.code, { a: 'start', m: 1, fs: 12, f: 'var(--muted)', max: 452 });
    } else s += T(14, yb, ['', 'Question 1 : les cartes barrées ne conviennent pas.', 'Question 2 : une seule colonne reste.', ''][k], { a: 'start', g: 1, fs: 13, max: 452 });
    return s;
  }
  const NOMQ = { num: 'des nombres', cat: 'des catégories' };
  const S = {
    id: 'S17', nom: 'carte-des-tests', titre: 'La carte des tests : 3 questions, un test', piste: 'R', vb: [480, 456],
    objectif: "Voir d'un coup d'œil la famille des tests (qui compare quoi) et comment trois questions — nombres ou catégories ? que compare-t-on ? forme en cloche ou asymétrique ? — éliminent les cartes jusqu'au bon test, rangé à côté de son « jumeau » sur les rangs.",
    sources: [{ nom: "Idée : carte « 3 questions, 9 tests » avec un test et son jumeau sur les rangs (Statistics Visually, Instagram), vue dans l'Inbox de Jean (entrée 8d3abfa55374)", url: 'https://www.instagram.com/reel/Dg4mf1GOWMf/', licence: 'contenu de tiers, aucune licence réutilisable : images non copiées', usage: "idée seulement : carte, pictogrammes et textes sont les nôtres ; j'ajoute Fisher (10 tests) ; chaque test a été exécuté dans R" }],
    variantes: { titre: 'Test visé', options: CARTES.map((c) => ({ id: c.id, label: c.nom.replace(/\s+\(.*\)/, '') })) },
    etapes: (v) => {
      const c = CARTES.find((x) => x.id === v), t = TEST[v], n = (k) => vivantes(k, v).length;
      const qui = { indep: 'deux groupes indépendants', pair: 'les mêmes sujets mesurés deux fois', multi: 'trois groupes ou plus', lien: c.type === 'cat' ? 'un lien entre deux catégories' : 'un lien entre deux nombres' }[c.col];
      return [
        { titre: 'Les dix tests', texte: `Chaque carte est un test, avec sa fonction R. Colonnes : ce qu'on compare. Lignes : la forme des données — les tests de la ligne du bas de « nombres » sont les jumeaux, fondés sur les rangs, de ceux de la ligne du haut. Ici, on cherche le bon test pour : ${t.desc}.`, alt: `Une grille de dix cartes de tests, rangées en trois colonnes (2 groupes indépendants, mêmes sujets deux fois, 3 groupes ou plus) et trois lignes (nombres en cloche, nombres asymétriques, lien ou catégories). Aucune carte n'est encore éliminée.` },
        { titre: 'Question 1 : nombres ou catégories ?', texte: `Ici on mesure ${NOMQ[c.type]}. ${c.type === 'num' ? 'Les cartes des catégories (χ², Fisher) sont éliminées.' : 'Seuls χ² et Fisher restent : ils comptent des effectifs.'} Il reste ${n(1)} cartes.`, alt: `Les cartes qui ne conviennent pas à des ${NOMQ[c.type]} sont grisées et barrées. Il reste ${n(1)} cartes.` },
        { titre: 'Question 2 : que compare-t-on ?', texte: `Ici : ${qui}. Il reste ${n(2)} carte${n(2) > 1 ? 's' : ''} : ${vivantes(2, v).map((i) => CARTES.find((x) => x.id === i).nom).join(' et ')}.`, alt: `Seules les cartes de la bonne colonne restent allumées : ${vivantes(2, v).map((i) => CARTES.find((x) => x.id === i).nom).join(', ')}.` },
        { titre: c.type === 'num' ? 'Question 3 : cloche ou asymétrique ?' : 'Question 3 : effectifs attendus ≥ 5 ?', texte: c.type === 'num' ? `${c.forme === 'cloche' ? 'Données à peu près en cloche et sans valeur extrême : le test sur les moyennes.' : 'Données asymétriques ou avec valeurs extrêmes : le jumeau fondé sur les rangs.'} Test conseillé : ${t.nom} (${t.fn}). Résultat réel dans R : p = ${fp(t.p)}. À n = 3 par groupe, ${v === 'B' ? 'la p minimale de Mann-Whitney est ' + n3.wilcox_p_min.toFixed(2) + ' : rien ne peut être significatif.' : v === 'D' ? 'la p minimale de Wilcoxon signé est ' + n3.wilcox_apparie_p_min.toFixed(2) + ' : impossible d\'atteindre 0,05.' : v === 'F' ? 'Kruskal-Wallis donne p ≥ ' + n3.kw_p_chi2.toFixed(3) + ' par approximation du χ², non fiable (p exacte minimale : ' + n3.kw_p_exact_min.toFixed(4) + ').' : 'le test existe mais manque de puissance (voir S16).'}` : `${c.id === 'I' ? 'Tous les effectifs attendus sont au moins 5 (minimum ' + D.attendus_min.I.toFixed(1) + ') : le χ² convient.' : 'Un effectif attendu est inférieur à 5 (minimum ' + D.attendus_min.J.toFixed(1) + ') : R avertit « ' + D.avert_chi2_cyl[0] + ' », on prend Fisher.'} Résultat réel dans R : p = ${fp(t.p)}.`, alt: `Une seule carte reste allumée et cochée : ${t.nom}, fonction ${t.fn}. Résultat réel dans R : p = ${fp(t.p)}.` },
      ];
    },
    dessiner,
    sql: (v, k) => (k === 3 ? '# exécuté dans R 4.3.2 — ' + TEST[v].desc + '\n' + TEST[v].code : '# la dernière étape montre le code R exécuté'),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
