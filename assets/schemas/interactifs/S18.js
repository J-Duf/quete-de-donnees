// S18 — Python / pandas : groupby() + agg() = découper, calculer, recoller. Valeurs : vrai pandas (donnees.json, lignes 1 à 14 de la table mesures). Leçon liée : pp-groupby-et-agregats.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S18, { T, R, tbl, code } = L;
  const rows = D.lignes.rows, G = D.groupes, ordre = Object.keys(G);
  const res = (v) => D[v].rows;
  const XT = 34, YT = 134, XR = 268;
  const fmt = (x) => (x === null ? 'NaN' : L.val(x));

  function pile(y, nom, v, k) {
    const ids = G[nom], r = res(v).find((x) => x[0] === nom), gr = L.GRP[nom], h = k >= 2 ? 72 : 52;
    let s = R(XR, y, 204, h, { fill: 'var(--panel)', stroke: gr.c, sw: 2 }) + R(XR, y, 7, h, { rx: 2, fill: gr.c, stroke: 'none', sw: 0 });
    s += T(XR + 16, y + 17, `${gr.l}  ${nom}`, { a: 'start', m: 1, g: 1, fs: 12.5, max: 150 }) + T(XR + 196, y + 17, `${ids.length} lignes`, { a: 'end', fs: 12, f: 'var(--muted)' });
    ids.forEach((id, i) => {
      const val = rows.find((x) => x[0] === id)[2], na = val === null, cx = XR + 16 + i * 46;
      s += R(cx, y + 24, 42, 20, { rx: 5, fill: na ? 'var(--warn-soft)' : 'var(--accent-soft)', stroke: na ? 'var(--warn)' : 'var(--line)', sw: 1.5, dash: na ? '3 2' : '' }) + T(cx + 21, y + 38, fmt(val), { m: 1, fs: 12, i: na, f: na ? 'var(--warn)' : 'var(--ink)', max: 40 });
    });
    if (k >= 2) s += T(XR + 16, y + 63, `n = ${r[1]}   moyenne = ${fmt(r[2])}`, { a: 'start', m: 1, g: 1, fs: 12.5, f: 'var(--ink)', max: 184 });
    return s;
  }

  function dessiner(k, v) {
    const c = code(8, 8, 464, D.code[v], { fs: 12.5, lh: 20, on: k === 0 ? null : k === 1 ? [0] : k === 2 ? [1, 2] : [3] });
    let s = c.svg;
    const t = tbl(XT, YT, [{ n: 'id', w: 36, a: 'end' }, { n: 'composant', w: 92 }, { n: 'concentration', w: 96, a: 'end' }], rows, { rh: 22, fs: 12.5, nul: 'NaN', etat: () => (k === 3 ? 'pale' : 'normal'), teinte: (i) => (k >= 1 ? L.GRP[rows[i][1]].c : null), tag: (i) => (k >= 1 ? L.GRP[rows[i][1]].l : null) });
    s += T(XT, YT - 8, `df : ${rows.length} lignes`, { a: 'start', g: 1, fs: 13, m: 1 }) + t.svg;
    if (k === 0) s += R(XR, YT, 204, 120, { rx: 8, fill: 'none', stroke: 'var(--line)', dash: '6 4', sw: 1.5 }) + T(XR + 102, YT + 56, 'les groupes', { fs: 13, f: 'var(--muted)' }) + T(XR + 102, YT + 76, 'apparaissent', { fs: 13, f: 'var(--muted)' }) + T(XR + 102, YT + 96, "à l'étape 2", { fs: 13, f: 'var(--muted)' });
    if (k === 1 || k === 2) {
      const y0 = k === 1 ? YT + 4 : YT - 14, pas = k === 1 ? 58 : 78;
      ordre.forEach((nom, i) => { s += pile(y0 + i * pas, nom, v, k); });
    }
    if (k === 3) {
      s += T(XR, YT - 8, 'Une ligne par groupe', { a: 'start', g: 1, fs: 13, max: 204 });
      const rt = tbl(XR, YT, [{ n: 'composant', w: 96 }, { n: 'n', w: 36, a: 'end' }, { n: 'moyenne', w: 72, a: 'end' }], res(v), { rh: 32, fs: 12.5, nul: 'NaN', etat: () => 'nouveau', teinte: (i) => L.GRP[res(v)[i][0]].c, cell: (i, j) => (j === 1 && res(v)[i][0] === 'lactate' ? { fill: 'var(--warn)', fo: 0.2, stroke: 'var(--warn)', sw: 2.5 } : null) });
      s += rt.svg + T(XR, rt.bottom + 22, `${rows.length} lignes → ${res(v).length} lignes`, { a: 'start', g: 1, fs: 13, max: 204 });
      s += L.lignes(XR, rt.bottom + 46, v === 'size' ? ['n = 4 pour le lactate :', 'size() compte la ligne NaN'] : ['n = 3 pour le lactate :', 'count() ignore la ligne NaN'], { a: 'start', fs: 12.5, f: 'var(--warn)', g: 1, max: 204, lh: 17 });
    }
    return s;
  }

  const lac = res('size').find((r) => r[0] === 'lactate');
  const S = {
    id: 'S18', nom: 'pandas-groupby-agg', titre: 'Découper, calculer, recoller : groupby() + agg() de pandas', piste: 'Python', vb: [480, 500],
    objectif: "Comprendre que groupby() découpe le tableau en groupes (sans changer les données), que agg() calcule une valeur par groupe, et que le résultat recolle une ligne par groupe. Voir la différence entre size() (compte les lignes) et count() (compte les valeurs présentes), et pourquoi la moyenne, elle, ignore les NaN. Leçon : « Grouper et résumer : groupby et agg ».",
    sources: [],
    variantes: { titre: 'Compter avec', options: [{ id: 'size', label: '"size"' }, { id: 'count', label: '"count"' }] },
    etapes: (v) => [
      { titre: 'Un tableau, les quatre composants mélangés', texte: `Le DataFrame df contient ${rows.length} mesures réelles (lignes 1 à 14 de la table mesures). Les composants sont mélangés ; on veut une ligne par composant. Une mesure de lactate (id 14) est manquante : pandas la note NaN.`, alt: `Un tableau de ${rows.length} lignes (id, composant, concentration). Les composants glucose, creatinine, lactate et cholesterol sont mélangés. Une mesure de lactate (id 14) est manquante : NaN.` },
      { titre: 'groupby : on découpe (split)', texte: `df.groupby("composant") ne calcule encore rien et ne change aucune valeur : il prépare ${D.ngroupes} groupes, un par composant. À droite, les mêmes lignes rangées en groupes ; la couleur est doublée d'une lettre (Gl, Cr, La, Ch). Le groupe lactate contient la valeur NaN.`, alt: `Les lignes du tableau portent une marque de couleur et de lettre. À droite, ${ordre.length} groupes : ${ordre.map((n) => `${n} (${G[n].length} lignes)`).join(', ')}. Le groupe lactate contient une valeur NaN.` },
      { titre: 'agg : on calcule par groupe (apply)', texte: v === 'size' ? `n=("concentration", "size") compte les LIGNES du groupe, NaN compris : n vaut ${lac[1]} pour le lactate. mean() calcule la moyenne des valeurs présentes : pandas ignore les NaN (contrairement à R, qui renvoie NA).` : `n=("concentration", "count") compte les valeurs PRÉSENTES : n vaut ${res('count').find((r) => r[0] === 'lactate')[1]} pour le lactate, car le NaN n'est pas compté. mean() ignore aussi les NaN : la moyenne ne change pas.`, alt: `Chaque groupe affiche son nombre n et sa moyenne. Pour le lactate, n vaut ${res(v).find((r) => r[0] === 'lactate')[1]} et la moyenne ${fmt(res(v).find((r) => r[0] === 'lactate')[2])}.` },
      { titre: 'Le résultat : on recolle (combine)', texte: `Les valeurs calculées sont recollées en un nouveau tableau : une ligne par groupe, ${rows.length} lignes → ${res(v).length} lignes. reset_index() fait de composant une vraie colonne. Le tableau d'origine est grisé : il n'a pas changé.`, alt: `Un tableau de résultat à ${res(v).length} lignes : ${res(v).map((r) => `${r[0]} n=${r[1]} moyenne ${fmt(r[2])}`).join(' ; ')}. Le tableau d'origine est grisé.` },
    ],
    dessiner,
    sql: (v) => D.code[v].join('\n'),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
