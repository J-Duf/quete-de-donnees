// S03 — Données « tidy » (format long) et format large : pivot_wider() / pivot_longer() de tidyr. Tableaux : vrai R (donnees.json), échantillons 1, 2 et 5 de la table mesures.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S03, { T, R, A, tbl } = L;
  const lg = D.long, lr = D.large, nbNA = D.na_crees;
  const colsL = [{ n: 'echantillon_id', w: 112, a: 'end' }, { n: 'composant', w: 100 }, { n: 'concentration', w: 104, a: 'end' }];
  const colsW = [{ n: 'echantillon_id', w: 112, a: 'end' }, { n: 'glucose', w: 72, a: 'end' }, { n: 'creatinine', w: 86, a: 'end' }, { n: 'lactate', w: 72, a: 'end' }, { n: 'cholesterol', w: 94, a: 'end' }];
  const XL = 14, YL = 58, XW = 14, YW = 346;
  // par étape : ce qui est visible et surligné — { l: long visible, w: large visible, hl: colonnes (long), hw: colonnes (large), tete: en-têtes du large, na: cases NA }
  const PLAN = {
    large: [{ l: 1, w: 0, hl: [0, 1, 2] }, { l: 1, w: 1, hl: [0], hw: [0], vide: 1 }, { l: 1, w: 1, hl: [1], tete: 1, vide: 1 }, { l: 1, w: 1, hl: [2], hw: [1, 2, 3, 4] }, { l: 1, w: 1, na: 1 }],
    long: [{ l: 0, w: 1, hw: [0, 1, 2, 3, 4] }, { l: 1, w: 1, hw: [0], hl: [0], vide: 1 }, { l: 1, w: 1, tete: 1, hl: [1], vide: 1 }, { l: 1, w: 1, hw: [1, 2, 3, 4], hl: [2] }, { l: 1, w: 1, na: 1 }],
  };
  const isNA = (i, j) => lr.rows[i][j] === null;

  function dessiner(k, v) {
    const p = PLAN[v][k]; let s = '';
    const colL = (j) => (p.hl ? (p.hl.includes(j) ? 'actif' : 'dim') : null), colW = (j) => (p.hw ? (p.hw.includes(j) ? 'actif' : 'dim') : p.tete && j >= 1 ? 'actif' : null);
    s += T(XL, YL - 8, p.l ? `Format long : ${lg.rows.length} lignes (1 ligne = 1 mesure)` : 'Format long (à produire)', { a: 'start', g: 1, fs: 14, max: 450 });
    if (p.l) { const t = tbl(XL, YL, colsL, lg.rows, { rh: 22, fs: 12.5, col: colL, etat: () => (v === 'long' && k === 4 ? 'nouveau' : 'normal') }); s += t.svg; }
    else s += R(XL, YL, 316, 120, { rx: 0, fill: 'none', stroke: 'var(--line)', dash: '5 4', sw: 1.5 }) + T(XL + 158, YL + 64, 'apparaît à l\'étape 5', { fs: 13, f: 'var(--muted)' });
    // flèche entre les deux tableaux
    const ya = YL + 24 + 9 * 22 + 10, bas = v === 'large';
    s += A(bas ? [[XL + 236, ya], [XL + 236, YW - 36]] : [[XL + 236, YW - 36], [XL + 236, ya]], { c: 'var(--accent)', sw: 3 }) + T(XL + 252, (ya + YW - 36) / 2 + 5, bas ? 'pivot_wider()' : 'pivot_longer()', { a: 'start', m: 1, g: 1, fs: 13, max: 200 });
    s += T(XW, YW - 8, p.w ? `Format large : ${lr.rows.length} × ${lr.cols.length} (1 ligne = 1 échantillon)` : 'Format large (à produire)', { a: 'start', g: 1, fs: 14, max: 452 });
    if (p.w) {
      const rowsW = lr.rows.map((r, i) => r.map((x, j) => (p.vide && j >= 1 ? '' : x)));
      const t = tbl(XW, YW, colsW, p.vide ? lr.rows.map((r) => r.map((x, j) => (j === 0 ? x : '\u00a0'))) : lr.rows, { rh: 30, fs: 12.5, nul: 'NA', col: colW, etat: (i) => 'normal', cell: (i, j) => (j >= 1 && !p.vide && isNA(i, j) && (p.na || v === 'long' && k === 4) ? { fill: 'var(--warn)', fo: 0.25, stroke: 'var(--warn)', sw: 3 } : p.tete ? null : null) });
      s += t.svg;
      if (p.na) s += T(XW, t.bottom + 22, v === 'large' ? `${nbNA} combinaisons absentes du format long → cases NA` : `${nbNA} cases NA : values_drop_na = TRUE ne les reprend pas`, { a: 'start', g: 1, fs: 13, f: 'var(--warn)', max: 452 });
    } else s += R(XW, YW, 426, 114, { rx: 0, fill: 'none', stroke: 'var(--line)', dash: '5 4', sw: 1.5 }) + T(XW + 213, YW + 60, 'le tableau large apparaît ici', { fs: 13, f: 'var(--muted)' });
    return s;
  }
  const CODE = { large: 'long |> pivot_wider(names_from = composant, values_from = concentration)', long: 'large |> pivot_longer(-echantillon_id, names_to = "composant", values_to = "concentration", values_drop_na = TRUE)' };
  const S = {
    id: 'S03', nom: 'tidy-vs-large', titre: 'Données « tidy » (long) et format large : pivot', piste: 'R', vb: [480, 504],
    objectif: "Comprendre que le même jeu de mesures s'écrit en format long (une ligne par mesure : facile à filtrer, regrouper, tracer) ou large (une colonne par composant : facile à lire), et ce que font pivot_wider() et pivot_longer() — y compris les NA créés par les combinaisons absentes.",
    sources: [],
    variantes: { titre: 'Sens', options: [{ id: 'large', label: 'long → large (pivot_wider)' }, { id: 'long', label: 'large → long (pivot_longer)' }] },
    etapes: (v) => (v === 'large' ? [
      { titre: 'Format long : une ligne par mesure', texte: `Le tableau long a ${lg.rows.length} lignes : pour chaque mesure, l'échantillon, le composant mesuré et la valeur. C'est le format « tidy » : chaque variable a sa colonne, chaque observation sa ligne.`, alt: `Un tableau de ${lg.rows.length} lignes et trois colonnes (echantillon_id, composant, concentration). Au-dessous, un emplacement pointillé pour le tableau large à produire.` },
      { titre: 'Les lignes du large : echantillon_id', texte: "Les identifiants des échantillons (1, 2, 5) restent des identifiants : chacun deviendra UNE ligne du tableau large. C'est la colonne qu'on ne pivote pas.", alt: "La colonne echantillon_id est surlignée dans les deux tableaux. Le tableau large a trois lignes vides, pour les échantillons 1, 2 et 5." },
      { titre: 'names_from : les composants deviennent des colonnes', texte: "names_from = composant : chaque valeur distincte de la colonne composant (glucose, creatinine, lactate, cholesterol) devient le NOM d'une colonne.", alt: "La colonne composant du tableau long est surlignée ; les quatre colonnes glucose, creatinine, lactate et cholesterol du tableau large sont surlignées." },
      { titre: 'values_from : les valeurs vont dans les cases', texte: "values_from = concentration : chaque concentration est posée dans la case qui correspond à son échantillon (ligne) et à son composant (colonne).", alt: `Les concentrations du tableau long sont surlignées, ainsi que les cases remplies du tableau large : ${lr.rows.map((r) => r.join(' / ')).join(' ; ')}.` },
      { titre: 'Cases vides : NA', texte: `Le format long ne contenait pas toutes les combinaisons échantillon × composant (l'échantillon 2 n'a pas de glucose, par exemple). Le format large a pourtant une case pour chacune : pivot_wider() y met NA — ${nbNA} cases ici.`, alt: `Dans le tableau large, ${nbNA} cases NA sont entourées : échantillon 2 sans glucose ni cholesterol, échantillon 5 sans glucose.` },
    ] : [
      { titre: 'Format large : une colonne par composant', texte: `Le tableau large a ${lr.rows.length} lignes (échantillons 1, 2, 5) et une colonne par composant. Il est pratique à lire, moins pour tracer ou filtrer par composant.`, alt: `Un tableau de ${lr.rows.length} lignes et cinq colonnes : echantillon_id, glucose, creatinine, lactate, cholesterol. Certaines cases sont NA.` },
      { titre: 'On garde echantillon_id', texte: "-echantillon_id dit : « pivote toutes les colonnes SAUF celle-là ». echantillon_id reste en colonne dans le tableau long.", alt: "La colonne echantillon_id est surlignée dans les deux tableaux." },
      { titre: 'names_to : les noms de colonnes deviennent des valeurs', texte: 'names_to = "composant" : les NOMS des quatre colonnes (glucose, creatinine, …) sont rangés comme VALEURS dans une nouvelle colonne composant.', alt: "Les en-têtes des colonnes glucose à cholesterol du tableau large sont surlignés, ainsi que la colonne composant du tableau long." },
      { titre: 'values_to : les cases deviennent des valeurs', texte: 'values_to = "concentration" : le contenu des cases est rangé dans une nouvelle colonne concentration.', alt: "Les cases du tableau large sont surlignées, ainsi que la colonne concentration du tableau long." },
      { titre: 'values_drop_na : les NA ne reviennent pas', texte: `Les ${nbNA} cases NA du tableau large ne sont pas reprises (values_drop_na = TRUE) : on retrouve ${lg.rows.length} lignes, les mêmes mesures qu'au départ (vérifié avec all.equal() dans R).`, alt: `Les ${nbNA} cases NA du tableau large sont entourées. Le tableau long de ${lg.rows.length} lignes apparaît.` },
    ]),
    dessiner,
    sql: (v) => '# long : les mesures des échantillons 1, 2 et 5 (filter + select sur mesures)\n' + CODE[v],
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
