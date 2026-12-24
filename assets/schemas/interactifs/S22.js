// S22 — Python / pandas : repérer et traiter une valeur manquante (NaN). Valeurs : vrai pandas (donnees.json, les 4 mesures réelles de lactate des lignes 1 à 14). Leçon liée : pp-valeurs-manquantes.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S22, { T, R, A, tbl, code } = L;
  const rows = D.lignes.rows, fl = (x) => (x === null ? 'NaN' : Number.isInteger(x) ? x.toFixed(1) : L.val(x));
  const XT = 34, YT = 120, RH = 30;
  const nom = { dropna: 'dropna()', fillna0: 'fillna(0)', fillmoy: 'fillna(s.mean())' };
  const apres = (v) => rows.map((r) => { const i = D[v].ids.indexOf(r[0]); return i < 0 ? null : D[v].valeurs[i]; });

  function barre(y, lib, n, m, on) {
    const w = Math.round((m / 1.3) * 250);
    return T(XT, y - 6, lib, { a: 'start', g: 1, fs: 13, m: 1, max: 300 }) + R(XT, y, w, 26, { rx: 6, fill: on ? 'var(--warn)' : 'var(--accent)', fo: 0.3, stroke: on ? 'var(--warn)' : 'var(--accent)', sw: 2 }) + T(XT + w + 8, y + 18, `${L.val(m)}  (${n} valeurs)`, { a: 'start', m: 1, g: 1, fs: 13, max: 200 });
  }

  function dessiner(k, v) {
    const c = code(8, 8, 464, D.code[v], { fs: 12.5, lh: 22, on: k <= 1 ? null : k === 2 ? [0] : [1] });
    let s = c.svg;
    const cols = [{ n: 'id', w: 40, a: 'end' }, { n: 'concentration', w: 108, a: 'end' }];
    if (k <= 1) {
      const cols2 = k === 1 ? [...cols, { n: 's.isna()', w: 84, a: 'end' }] : cols;
      const r2 = k === 1 ? rows.map((r, i) => [...r, D.masque[i] ? 'True' : 'False']) : rows;
      const t = tbl(XT, YT, cols2, r2, { rh: RH, fs: 13, nul: 'NaN', cell: (i, j) => (k === 1 && j === 2 ? { fill: D.masque[i] ? 'var(--warn)' : 'var(--ok)', fo: 0.2, stroke: D.masque[i] ? 'var(--warn)' : 'var(--line)', sw: D.masque[i] ? 2.5 : 1.5 } : null), teinte: () => 'var(--c3)' });
      s += T(XT, YT - 8, `s : colonne concentration du lactate`, { a: 'start', g: 1, fs: 13, m: 1, max: 330 }) + t.svg;
      s += L.lignes(XT, t.bottom + 28, k === 0 ? [`s.count() = ${D.avant_n} valeurs présentes sur ${rows.length}`, `s.mean() = ${L.val(D.avant_moyenne)} : pandas ignore le NaN`] : [`isna() répond True là où il manque une valeur :`, 'ici, une seule case (id 14).'], { a: 'start', fs: 13, g: 1, max: 440, lh: 19 });
    } else if (k === 2) {
      const A_ = apres(v), r2 = rows.map((r, i) => [r[0], A_[i]]);
      const t = tbl(XT, YT, cols, r2, { rh: RH, fs: 13, nul: 'NaN', etat: (i) => (A_[i] === null ? 'ecarte' : rows[i][1] === null ? 'nouveau' : 'normal'), marque: (i) => (A_[i] === null ? { t: '✗ ligne supprimée', f: 'var(--bad)', max: 130 } : rows[i][1] === null ? { t: `✓ remplacée par ${fl(A_[i])}`, f: 'var(--ok)', max: 170 } : null), teinte: () => 'var(--c3)' });
      s += T(XT, YT - 8, `apres : ${D[v].n} valeurs`, { a: 'start', g: 1, fs: 13, m: 1 }) + t.svg;
      s += L.lignes(XT, t.bottom + 28, v === 'dropna' ? ['dropna() supprime les lignes qui contiennent un NaN :', 'le tableau passe de 4 à 3 lignes.'] : v === 'fillna0' ? ['fillna(0) remplace le NaN par un VRAI zéro :', 'la ligne reste, avec une valeur inventée.'] : ['fillna(s.mean()) remplace le NaN par la moyenne', `des valeurs présentes (${L.val(D.avant_moyenne)}) : une valeur inventée aussi.`], { a: 'start', fs: 13, g: 1, max: 440, lh: 19 });
    } else {
      s += T(XT, YT - 6, 'La moyenne, avant et après', { a: 'start', g: 1, fs: 14, max: 330 });
      s += barre(YT + 26, 's.mean()  avant', D.avant_n, D.avant_moyenne, false) + barre(YT + 96, `apres.mean()  ${nom[v]}`.slice(0, 40), D[v].n, D[v].moyenne, D[v].moyenne !== D.avant_moyenne);
      const msg = v === 'dropna' ? ['Même moyenne : le NaN était déjà ignoré.', 'Mais on travaille sur 3 valeurs, pas 4.'] : v === 'fillna0' ? [`La moyenne baisse de ${L.val(D.avant_moyenne)} à ${L.val(D[v].moyenne)} :`, 'le zéro inventé tire la moyenne vers le bas.'] : ['Même moyenne, mais 4 valeurs au lieu de 3 :', 'la valeur inventée fait croire à plus de précision.'];
      s += L.lignes(XT, YT + 170, msg, { a: 'start', fs: 13, g: 1, f: v === 'fillna0' ? 'var(--warn)' : 'var(--ink)', max: 440, lh: 19 });
      s += L.lignes(XT, YT + 216, ['Avant de remplacer ou de supprimer, demande-toi POURQUOI', 'la valeur manque : mesure ratée, ou sous la limite de détection ?'], { a: 'start', fs: 12.5, f: 'var(--muted)', max: 440, lh: 18 });
    }
    return s;
  }

  const S = {
    id: 'S22', nom: 'pandas-valeurs-manquantes', titre: 'Valeurs manquantes : isna(), dropna(), fillna()', piste: 'Python', vb: [480, 400],
    objectif: "Repérer une valeur manquante (NaN) avec isna(), puis comparer trois façons de la traiter : supprimer la ligne (dropna), la remplacer par 0 (fillna(0)) ou par la moyenne (fillna(s.mean())). Voir l'effet réel de chaque choix sur la moyenne et sur le nombre de valeurs. Leçon : « Valeurs manquantes : les repérer, les traiter, les assumer ».",
    sources: [],
    variantes: { titre: 'Traitement', options: [{ id: 'dropna', label: 'dropna()' }, { id: 'fillna0', label: 'fillna(0)' }, { id: 'fillmoy', label: 'fillna(s.mean())' }] },
    etapes: (v) => [
      { titre: 'Une colonne avec un NaN', texte: `s est la colonne concentration des ${rows.length} mesures de lactate (lignes 1 à 14 de la table mesures, vraies valeurs). La mesure 14 manque : pandas la note NaN. s.count() compte ${D.avant_n} valeurs présentes, et s.mean() vaut ${L.val(D.avant_moyenne)} : la moyenne ignore le NaN.`, alt: `Un tableau de ${rows.length} lignes (id, concentration) : ${rows.map((r) => `${r[0]} : ${fl(r[1])}`).join(' ; ')}. La concentration de la ligne 14 est NaN.` },
      { titre: 'isna() : où manque-t-il une valeur ?', texte: `s.isna() renvoie une colonne de True/False de la même taille : True là où la valeur manque. Ici, une seule case (id 14). On peut compter les manquants avec s.isna().sum().`, alt: `Une colonne s.isna() est ajoutée : ${D.masque.map((b, i) => `id ${rows[i][0]} ${b ? 'True' : 'False'}`).join(' ; ')}. La case True est surlignée.` },
      { titre: `${nom[v]} : on traite le NaN`, texte: v === 'dropna' ? 'dropna() supprime la ligne qui contient le NaN : il reste 3 lignes. Les autres lignes ne changent pas.' : v === 'fillna0' ? 'fillna(0) remplace le NaN par 0.0. Attention : c\'est un VRAI zéro pour la suite des calculs, alors que la mesure manquait simplement.' : `fillna(s.mean()) remplace le NaN par la moyenne des valeurs présentes (${L.val(D.avant_moyenne)}). La moyenne ne bouge pas, mais la valeur est inventée.`, alt: v === 'dropna' ? `La ligne 14 est barrée et supprimée : il reste ${D[v].n} lignes.` : `La valeur de la ligne 14 est remplacée par ${fl(D[v].valeurs[D[v].valeurs.length - 1])} (en vert) : les ${D[v].n} lignes restent.` },
      { titre: 'Effet sur la moyenne', texte: v === 'dropna' ? `Avec dropna(), apres.mean() vaut ${L.val(D[v].moyenne)}, comme avant : pandas ignorait déjà le NaN. Mais on n'a plus que ${D[v].n} valeurs.` : v === 'fillna0' ? `Avec fillna(0), apres.mean() tombe à ${L.val(D[v].moyenne)} (avant : ${L.val(D.avant_moyenne)}) : le zéro inventé compte comme une vraie mesure. C'est le piège classique.` : `Avec fillna(s.mean()), apres.mean() reste à ${L.val(D[v].moyenne)}, mais sur ${D[v].n} valeurs : une valeur de plus qui n'a jamais été mesurée.`, alt: `Deux barres : s.mean() avant vaut ${L.val(D.avant_moyenne)} sur ${D.avant_n} valeurs ; apres.mean() vaut ${L.val(D[v].moyenne)} sur ${D[v].n} valeurs.` },
    ],
    dessiner,
    sql: (v) => `import pandas as pd\n# s = colonne concentration des mesures de lactate (lignes 1 à 14)\n${D.code[v].join('\n')}   # ${L.val(D[v].moyenne)}`,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
