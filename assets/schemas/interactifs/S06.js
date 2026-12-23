// S06 — Les couches de ggplot2, construites une à une. Les six images sont de VRAIS tracés de ggplot2 (donnees.json) ; le code montré sous le schéma est celui qui a été évalué.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S06, { T, R, A, chip } = L;
  const E = D.etapes;
  const NOMS = ['Données', 'Esthétiques', 'Géométries', 'Échelles', 'Facettes', 'Thème'];
  const AJOUT = ['ggplot(data = pingouins)', '+ aes(x = flipper_length_mm, y = body_mass_g)', '+ geom_point(aes(color = species, shape = species))', '+ scale_color_manual(…) + scale_x_continuous(…)', '+ facet_wrap(~ island)', '+ theme_minimal(…) + labs(…)'];
  const DECIDE = ["d'où viennent les lignes", 'quelle colonne va sur quel axe', 'comment dessiner chaque ligne (points, barres…)', 'comment les valeurs deviennent positions et couleurs', 'un panneau par valeur d\'une colonne', "l'habillage : fond, grilles, polices, titres"];
  function dessiner(k) {
    let s = '';
    NOMS.forEach((n, i) => {
      const cur = i === k, vu = i < k, x = 14 + (i % 3) * 154, y = 8 + Math.floor(i / 3) * 36;
      s += L.R(x, y, 146, 30, { rx: 15, fill: cur ? 'var(--accent)' : vu ? 'var(--accent-soft)' : 'var(--panel)', stroke: cur || vu ? 'var(--accent)' : 'var(--line)', sw: cur ? 2.5 : 1.5, dash: cur || vu ? '' : '4 3' });
      s += T(x + 73, y + 20, `${i + 1}  ${n}`, { fs: 13.5, g: 1, f: cur ? 'var(--accent-ink)' : 'var(--ink)', max: 134 });
    });
    s += L.R(14, 86, 452, 311, { rx: 6, fill: '#fff', stroke: 'var(--line)', sw: 2 }) + `<image href="${E[k].png}" x="14" y="86" width="452" height="311" preserveAspectRatio="xMidYMid meet"/>`;
    s += T(14, 426, AJOUT[k], { a: 'start', m: 1, g: 1, fs: 13, max: 452 });
    s += T(14, 450, `${NOMS[k]} : ${DECIDE[k]}`, { a: 'start', fs: 13.5, f: 'var(--muted)', max: 452 });
    return s;
  }
  const ALT = [
    "Un graphique ggplot2 presque vide : seulement un panneau gris, sans axes gradués ni points. Les données sont déclarées, rien n'est encore dessiné.",
    "Le panneau gris a maintenant deux axes gradués : longueur de nageoire en abscisse (flipper_length_mm), masse en ordonnée (body_mass_g). Aucun point n'est tracé.",
    "Les points apparaissent, un par manchot, colorés et de forme différente selon l'espèce (couleurs par défaut de ggplot2), avec une légende à droite.",
    "Les mêmes points avec des couleurs choisies à la main (bleu pour Adelie, orange pour Chinstrap, vert pour Gentoo) et trois graduations seulement sur l'axe horizontal : 180, 200 et 220.",
    "Le graphique est découpé en trois panneaux, un par île : Biscoe, Dream et Torgersen.",
    "Le graphique reçoit un thème minimal (fond blanc, grilles légères) et des titres d'axes et de légende en français.",
  ];
  const S = {
    id: 'S06', nom: 'couches-ggplot2', titre: 'Les couches de ggplot2, une par une', piste: 'R', vb: [480, 466],
    objectif: "Comprendre qu'un graphique ggplot2 s'assemble avec + : on déclare les données, on relie colonnes et axes (esthétiques), on choisit comment dessiner (géométrie), on règle les échelles, on découpe en facettes, on habille avec un thème. Voir chaque ajout changer vraiment l'image.",
    sources: [],
    etapes: [
      { titre: 'Données : ggplot(data = …)', texte: "Première couche : seulement les données. ggplot() prépare un panneau vide ; il ne sait encore ni quoi mettre sur les axes, ni comment dessiner.", alt: ALT[0] },
      { titre: 'Esthétiques : aes(x, y)', texte: "aes() relie des colonnes à des propriétés visuelles : ici x = longueur de nageoire, y = masse. Les axes apparaissent, avec leurs graduations, mais rien n'est encore dessiné.", alt: ALT[1] },
      { titre: 'Géométrie : geom_point()', texte: "La géométrie dit COMMENT dessiner chaque ligne : un point par manchot. aes(color = species, shape = species) relie aussi la couleur et la forme à l'espèce : double repérage, lisible même sans les couleurs ; ggplot2 ajoute la légende.", alt: ALT[2] },
      { titre: 'Échelles : scale_…()', texte: "Une échelle règle la traduction « valeur → couleur ou position ». scale_color_manual() remplace les couleurs par défaut par les nôtres ; scale_x_continuous(breaks = …) choisit les graduations de l'axe x. Aucune donnée n'est modifiée.", alt: ALT[3] },
      { titre: 'Facettes : facet_wrap()', texte: "facet_wrap(~ island) répète le même graphique pour chaque valeur de la colonne island : trois panneaux, mêmes axes, pour comparer.", alt: ALT[4] },
      { titre: 'Thème : theme_…() et labs()', texte: "Le thème change l'habillage (fond, grilles, tailles de texte) sans changer ce que le graphique raconte ; labs() donne des titres lisibles. Chaque couche s'ajoute avec +.", alt: ALT[5] },
    ],
    dessiner,
    sql: (v, k) => '# chaque + ajoute une couche ; ce code est exactement celui qui a produit l\'image\n' + E[k].code,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
