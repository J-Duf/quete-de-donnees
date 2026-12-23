// S07 — Schéma relationnel de la base de labo fictive : clés primaires, clés étrangères, cardinalités. Colonnes, types et clés lus par PRAGMA dans SQLite ; effectifs comptés sur les données.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S07, { T, R, A, chip } = L;
  const noms = ['chercheurs', 'echantillons', 'mesures'], BX = 40, BW = 262, RH = 24, HH = 30;
  const Y = { chercheurs: 36, echantillons: 36 + (HH + 4 * RH) + 46, mesures: 36 + (HH + 4 * RH) + 46 + (HH + 5 * RH) + 46 };
  const fkCol = { echantillons: 'chercheur_id', mesures: 'echantillon_id' }, parent = { echantillons: 'chercheurs', mesures: 'echantillons' };
  const rowY = (t, col) => Y[t] + HH + D.tables[t].findIndex((c) => c.nom === col) * RH + RH / 2;
  const bor = D.bornes, ne = D.ech_sans_chercheur;

  function boite(t, k, ch) {
    const cols = D.tables[t], h = HH + cols.length * RH; let s = R(BX, Y[t], BW, h, { fill: 'var(--panel)', stroke: 'var(--accent)', sw: 2.5 }) + R(BX, Y[t], BW, HH, { rx: 8, fill: 'var(--accent)', stroke: 'var(--accent)', sw: 2.5 });
    s += T(BX + 12, Y[t] + 20, t, { a: 'start', m: 1, g: 1, fs: 14, f: 'var(--accent-ink)' }) + T(BX + BW - 10, Y[t] + 20, `${D.n[t]} lignes`, { a: 'end', fs: 12.5, f: 'var(--accent-ink)' });
    cols.forEach((c, i) => {
      const y = Y[t] + HH + i * RH, fk = fkCol[t] === c.nom, lit = (k === 1 && fk && t === 'echantillons') || (k === 2 && fk && t === 'mesures') || (k === 4 && (fk || c.pk));
      if (lit || (k === 1 && c.pk && t === 'chercheurs') || (k === 2 && c.pk && t === 'echantillons')) s += R(BX + 3, y + 1, BW - 6, RH - 2, { rx: 4, fill: 'var(--accent)', fo: 0.22, stroke: 'var(--accent)', sw: 2 });
      s += T(BX + 12, y + 17, c.nom, { a: 'start', m: 1, fs: 13, g: c.pk || fk }) + T(BX + 160, y + 17, c.type, { a: 'start', fs: 12, f: 'var(--muted)', m: 1 });
      if (c.pk) s += chip(BX + BW - 22, y + 12, 'PK', { w: 34, h: 18, fs: 12, fill: 'var(--ok-soft)', stroke: 'var(--ok)' });
      if (fk && k >= 1) s += chip(BX + BW - 22, y + 12, 'FK', { w: 34, h: 18, fs: 12, fill: 'var(--warn-soft)', stroke: 'var(--warn)' });
    });
    return s;
  }
  function dessiner(k, v) {
    let s = '';
    noms.forEach((t) => { s += boite(t, k); });
    // flèches FK → PK : sortent de la colonne FK de l'enfant, entrent dans la clé primaire du parent
    const fleche = (t, on) => { const gauche = t === 'mesures', x0 = gauche ? BX : BX + BW, x1 = gauche ? BX - 24 : x0 + 22, y0 = rowY(t, fkCol[t]), y1 = rowY(parent[t], 'id'); return A([[x0, y0], [x1, y0], [x1, y1], [x0 + (gauche ? -3 : 3), y1]], { c: on ? 'var(--accent)' : 'var(--muted)', sw: on ? 3 : 2, dash: k === 4 && v === '36' && t === 'echantillons' ? '6 4' : '' }); };
    if (k >= 1) s += fleche('echantillons', true);
    if (k >= 2) s += fleche('mesures', true);
    const XA = BX + BW + 30;
    if (k === 1) s += L.lignes(XA, rowY('echantillons', 'chercheur_id') - 14, ['echantillons', '.chercheur_id', '→ chercheurs.id'], { a: 'start', m: 1, g: 1, fs: 12.5, lh: 17, max: 160 });
    if (k === 2) s += L.lignes(XA, rowY('mesures', 'echantillon_id') - 14, ['mesures', '.echantillon_id', '→ echantillons.id'], { a: 'start', m: 1, g: 1, fs: 12.5, lh: 17, max: 160 });
    if (k === 3) {
      const ya = (y0, y1) => (y0 + y1) / 2;
      s += T(XA + 2, ya(rowY('echantillons', 'chercheur_id'), rowY('chercheurs', 'id')) - 44, 'Flèche de droite :', { a: 'start', fs: 12, g: 1, f: 'var(--muted)', max: 150 }) + T(XA + 2, ya(rowY('echantillons', 'chercheur_id'), rowY('chercheurs', 'id')) - 22, '1 chercheur', { a: 'start', g: 1, fs: 12.5 }) + T(XA + 2, ya(rowY('echantillons', 'chercheur_id'), rowY('chercheurs', 'id')) - 6, `a de ${bor.ech_par_chercheur[0]} à ${bor.ech_par_chercheur[1]}`, { a: 'start', fs: 12.5, max: 160 }) + T(XA + 2, ya(rowY('echantillons', 'chercheur_id'), rowY('chercheurs', 'id')) + 10, 'échantillons', { a: 'start', fs: 12.5 });
      s += T(XA + 2, ya(rowY('echantillons', 'chercheur_id'), rowY('chercheurs', 'id')) + 34, `1 échantillon a 0 ou 1`, { a: 'start', g: 1, fs: 12.5, max: 170 }) + T(XA + 2, ya(rowY('echantillons', 'chercheur_id'), rowY('chercheurs', 'id')) + 50, `chercheur (${ne} sans)`, { a: 'start', fs: 12.5, max: 170 });
      s += T(XA + 2, ya(rowY('mesures', 'echantillon_id'), rowY('echantillons', 'id')) - 44, 'Flèche de gauche :', { a: 'start', fs: 12, g: 1, f: 'var(--muted)', max: 150 }) + T(XA + 2, ya(rowY('mesures', 'echantillon_id'), rowY('echantillons', 'id')) - 22, '1 échantillon', { a: 'start', g: 1, fs: 12.5 }) + T(XA + 2, ya(rowY('mesures', 'echantillon_id'), rowY('echantillons', 'id')) - 6, `a de ${bor.mes_par_ech[0]} à ${bor.mes_par_ech[1]}`, { a: 'start', fs: 12.5, max: 160 }) + T(XA + 2, ya(rowY('mesures', 'echantillon_id'), rowY('echantillons', 'id')) + 10, 'mesures', { a: 'start', fs: 12.5 });
      s += T(XA + 2, ya(rowY('mesures', 'echantillon_id'), rowY('echantillons', 'id')) + 34, '1 mesure a 1 échantillon', { a: 'start', g: 1, fs: 12.5, max: 170 }) + T(XA + 2, ya(rowY('mesures', 'echantillon_id'), rowY('echantillons', 'id')) + 50, `(${D.mesures_orphelines} orpheline)`, { a: 'start', fs: 12.5, max: 170 });
    }
    if (k === 4) {
      const c = D.chaine[v].rows[0], vide = c[4] === null;
      s += L.lignes(XA, rowY('mesures', 'id') - 10, [`mesure ${c[0]}`, `${c[1]} ${c[2]}`, `echantillon_id = ${parseInt(c[3].slice(1), 10)}`], { a: 'start', m: 1, g: 1, fs: 12.5, lh: 17, max: 168 });
      s += L.lignes(XA, rowY('echantillons', 'id') - 10, [`échantillon ${c[3]}`, `chercheur_id = ${L.val(c[4])}`], { a: 'start', m: 1, g: 1, fs: 12.5, lh: 17, max: 168, f: vide ? 'var(--warn)' : 'var(--ink)' });
      s += L.lignes(XA, rowY('chercheurs', 'id') - 10, vide ? ['aucun chercheur', 'à retrouver'] : [`chercheur ${c[4]}`, c[5]], { a: 'start', m: 1, g: 1, fs: 12.5, lh: 17, max: 168, f: vide ? 'var(--warn)' : 'var(--ink)' });
    }
    return s;
  }
  const S = {
    id: 'S07', nom: 'schema-relationnel-labo', titre: 'Le schéma relationnel de la base du labo', piste: 'SQL', vb: [480, 572],
    objectif: "Lire un schéma de base de données : chaque table a une clé primaire (PK) ; une clé étrangère (FK) pointe vers la clé primaire d'une autre table ; la cardinalité dit combien de lignes d'un côté correspondent à une ligne de l'autre. Savoir suivre le chemin mesure → échantillon → chercheur.",
    sources: [],
    variantes: { titre: 'Chaîne suivie à l\'étape 5', options: [{ id: '1', label: 'Mesure 1 (chaîne complète)' }, { id: '36', label: 'Mesure 36 (chaîne coupée)' }] },
    etapes: (v) => [
      { titre: 'Trois tables, chacune avec sa clé primaire', texte: `Chaque table du labo est une boîte : ses colonnes, leur type (lu dans SQLite) et, marquée PK, la clé primaire qui identifie chaque ligne de façon unique. Effectifs : ${D.n.chercheurs} chercheurs, ${D.n.echantillons} échantillons, ${D.n.mesures} mesures.`, alt: `Trois boîtes empilées : chercheurs (id, nom, equipe, embauche), echantillons (id, code, matrice, date_prelevement, chercheur_id) et mesures (id, echantillon_id, composant, concentration, unite). La colonne id de chaque table porte l'étiquette PK.` },
      { titre: 'Clé étrangère : echantillons → chercheurs', texte: "La colonne chercheur_id de echantillons (FK) contient l'id d'un chercheur. La flèche va de la colonne qui référence vers la clé primaire référencée.", alt: "Une flèche part de la colonne chercheur_id de la table echantillons, marquée FK, vers la colonne id de la table chercheurs." },
      { titre: 'Clé étrangère : mesures → echantillons', texte: "Même principe : echantillon_id (FK) de mesures pointe vers l'id d'un échantillon. Une mesure appartient donc à un échantillon, qui appartient à un chercheur.", alt: "Une seconde flèche part de la colonne echantillon_id de la table mesures vers la colonne id de la table echantillons." },
      { titre: 'Cardinalités : combien de lignes ?', texte: `Comptées sur les données : un chercheur a de ${bor.ech_par_chercheur[0]} à ${bor.ech_par_chercheur[1]} échantillons ; un échantillon a 0 ou 1 chercheur (${ne} seul sans chercheur : E017, chercheur_id NULL) ; il a de ${bor.mes_par_ech[0]} à ${bor.mes_par_ech[1]} mesures ; chaque mesure a 1 échantillon (${D.mesures_orphelines} orpheline, ${D.mesures_sans_ech} NULL) — mais le schéma n'interdit pas le NULL (pas de NOT NULL).`, alt: `Des annotations expliquent les cardinalités : un chercheur a de ${bor.ech_par_chercheur[0]} à ${bor.ech_par_chercheur[1]} échantillons ; un échantillon a zéro ou un chercheur ; un échantillon a de ${bor.mes_par_ech[0]} à ${bor.mes_par_ech[1]} mesures ; une mesure a un échantillon.` },
      { titre: v === '1' ? 'Suivre une chaîne complète' : 'Suivre une chaîne coupée', texte: v === '1' ? "Mesure 1 → echantillon_id = 1 → échantillon E001 → chercheur_id = 2 → Boris Leroy. Chaque flèche se suit en lisant une valeur de clé." : "Mesure 36 → echantillon_id = 17 → échantillon E017 → chercheur_id = NULL : il n'y a pas de chercheur à retrouver. La dernière flèche est en pointillés : c'est pourquoi on utilise LEFT JOIN pour ne pas perdre cette mesure.", alt: v === '1' ? "Les colonnes clés sont surlignées. À côté de chaque table, la valeur suivie : mesure 1, échantillon E001, chercheur Boris Leroy." : "Les colonnes clés sont surlignées. À côté des tables : mesure 36, échantillon E017 avec chercheur_id NULL, et la mention aucun chercheur à retrouver ; la flèche vers chercheurs est en pointillés." },
    ],
    dessiner,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
