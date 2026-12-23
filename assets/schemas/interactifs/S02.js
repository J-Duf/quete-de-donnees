// S02 — Split-apply-combine : group_by() + summarise() de dplyr. Valeurs : vrai R (donnees.json, lignes 1 à 14 de la table mesures).
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S02, { T, R, tbl, code } = L;
  const rows = D.lignes.rows, G = D.groupes, ordre = Object.keys(G);
  const res = (v) => (v === 'sans' ? D.sans_narm : D.avec_narm).rows;
  const CODE = (v) => ['d |>', '  group_by(composant) |>', '  summarise(', '    n = n(),', v === 'sans' ? '    moyenne = round(mean(concentration), 2)' : '    moyenne = round(mean(concentration, na.rm = TRUE), 2)', '  )'];
  const XT = 34, YT = 166, XR = 268;
  const fmt = (x) => (x === null ? 'NA' : L.val(x));

  function pile(y, nom, v, k) {
    const ids = G[nom], r = res(v).find((x) => x[0] === nom), gr = L.GRP[nom], h = k >= 2 ? 72 : 52;
    let s = L.R(XR, y, 204, h, { fill: 'var(--panel)', stroke: gr.c, sw: 2 }) + L.R(XR, y, 7, h, { rx: 2, fill: gr.c, stroke: 'none', sw: 0 });
    s += T(XR + 16, y + 17, `${gr.l}  ${nom}`, { a: 'start', m: 1, g: 1, fs: 12.5, max: 150 }) + T(XR + 196, y + 17, `${ids.length} lignes`, { a: 'end', fs: 12, f: 'var(--muted)' });
    ids.forEach((id, i) => { const val = rows.find((x) => x[0] === id)[2], na = val === null, cx = XR + 16 + i * 46;
      s += L.R(cx, y + 24, 42, 20, { rx: 5, fill: na ? 'var(--warn-soft)' : 'var(--accent-soft)', stroke: na ? 'var(--warn)' : 'var(--line)', sw: 1.5, dash: na ? '3 2' : '' }) + T(cx + 21, y + 38, fmt(val), { m: 1, fs: 12, i: na, f: na ? 'var(--warn)' : 'var(--ink)', max: 40 }); });
    if (k >= 2) {
      const na = r[2] === null;
      s += T(XR + 16, y + 63, `n = ${r[1]}   moyenne = ${fmt(r[2])}`, { a: 'start', m: 1, g: 1, fs: 12.5, f: na ? 'var(--warn)' : 'var(--ink)', max: 184 });
    }
    return s;
  }

  function dessiner(k, v) {
    const c = code(8, 8, 464, CODE(v), { fs: 12.5, lh: 20, on: k === 0 ? [0] : k === 1 ? [1] : k === 2 ? [2, 3, 4, 5] : [0, 1, 2, 3, 4, 5] });
    let s = c.svg;
    const tint = k >= 1;
    const t = tbl(XT, YT, [{ n: 'id', w: 36, a: 'end' }, { n: 'composant', w: 92 }, { n: 'concentration', w: 96, a: 'end' }], rows, { rh: 22, fs: 12.5, nul: 'NA', etat: () => (k === 3 ? 'pale' : 'normal'), teinte: (i) => (tint ? L.GRP[rows[i][1]].c : null), tag: (i) => (tint ? L.GRP[rows[i][1]].l : null) });
    s += T(XT, YT - 8, `d : ${rows.length} lignes`, { a: 'start', g: 1, fs: 13, m: 1 }) + t.svg;
    if (k === 0) s += R(XR, YT, 204, 120, { rx: 8, fill: 'none', stroke: 'var(--line)', dash: '6 4', sw: 1.5 }) + T(XR + 102, YT + 56, 'les paquets', { fs: 13, f: 'var(--muted)' }) + T(XR + 102, YT + 76, 'apparaissent', { fs: 13, f: 'var(--muted)' }) + T(XR + 102, YT + 96, 'à l\'étape 2', { fs: 13, f: 'var(--muted)' });
    if (k === 1 || k === 2) {
      if (k === 1) s += code(XR, YT - 14, 204, D.entete_groupe, { fs: 12, lh: 20 }).svg;
      const y0 = k === 1 ? YT + 50 : YT - 14, pas = k === 1 ? 58 : 78;
      ordre.forEach((nom, i) => { s += pile(y0 + i * pas, nom, v, k); });
    }
    if (k === 3) {
      s += T(XR, YT - 8, 'Une ligne par paquet', { a: 'start', g: 1, fs: 13, max: 204 });
      const rt = tbl(XR, YT, [{ n: 'composant', w: 96 }, { n: 'n', w: 36, a: 'end' }, { n: 'moyenne', w: 72, a: 'end' }], res(v), { rh: 32, fs: 12.5, nul: 'NA', etat: () => 'nouveau', teinte: (i) => L.GRP[res(v)[i][0]].c, cell: (i, j) => (res(v)[i][j] === null ? { fill: 'var(--warn)', fo: 0.2, stroke: 'var(--warn)', sw: 2.5 } : null) });
      s += rt.svg + T(XR, rt.bottom + 22, `${rows.length} lignes → ${res(v).length} lignes`, { a: 'start', g: 1, fs: 13, max: 204 });
      if (v === 'sans') s += L.lignes(XR, rt.bottom + 46, ['NA : une valeur manquante', 'rend la moyenne du groupe NA'], { a: 'start', fs: 12.5, f: 'var(--warn)', g: 1, max: 204, lh: 17 });
    }
    return s;
  }

  const S = {
    id: 'S02', nom: 'split-apply-combine', titre: 'Découper, calculer, recoller : group_by() + summarise()', piste: 'R', vb: [480, 560],
    objectif: "Comprendre que group_by() découpe le tableau en paquets (sans changer les données), que summarise() calcule une valeur par paquet, et que le résultat recolle une ligne par paquet. Voir pourquoi une valeur manquante (NA) contamine la moyenne de son groupe.",
    sources: [],
    variantes: { titre: 'Moyenne', options: [{ id: 'sans', label: 'mean(x)' }, { id: 'avec', label: 'mean(x, na.rm = TRUE)' }] },
    etapes: (v) => [
      { titre: 'Un tableau, les quatre composants mélangés', texte: `Le tableau d contient ${rows.length} mesures réelles (lignes 1 à 14 de la table mesures). Les composants sont mélangés ; on veut une ligne par composant.`, alt: `Un tableau de ${rows.length} lignes (id, composant, concentration). Les composants glucose, creatinine, lactate et cholesterol sont mélangés. Une mesure de lactate (id 14) est manquante : NA.` },
      { titre: 'group_by : on découpe (split)', texte: `group_by(composant) ne change aucune valeur : il ajoute seulement une marque « groupé par composant » (R affiche « ${D.entete_groupe[1].replace(/\s+/g, ' ')} »). À droite, les mêmes lignes rangées en ${ordre.length} paquets ; la couleur est doublée d'une lettre (Gl, Cr, La, Ch).`, alt: `Les lignes du tableau portent maintenant une marque de couleur et de lettre selon leur composant. À droite, quatre paquets : ${ordre.map((n) => n + ' ' + G[n].length + ' lignes').join(', ')}. Un encadré reproduit l'affichage réel de R : un tibble de 14 lignes groupé par composant, 4 groupes.` },
      { titre: 'summarise : on calcule par paquet (apply)', texte: v === 'sans' ? "n() compte les lignes du paquet ; mean() fait la moyenne de ses valeurs. Le paquet lactate contient une valeur manquante (NA) : sa moyenne vaut NA. R ne devine pas : il te laisse décider de l'ignorer ou non." : "na.rm = TRUE retire les NA avant la moyenne : lactate est calculé sur 3 valeurs, mais n vaut toujours 4, car n() compte les lignes, pas les valeurs.", alt: `Dans chaque paquet apparaissent n et la moyenne : ${res(v).map((r) => `${r[0]} n = ${r[1]}, moyenne = ${fmt(r[2])}`).join(' ; ')}.` },
      { titre: 'Le résultat : on recolle (combine)', texte: `Les valeurs calculées sont recollées en un nouveau tableau : une ligne par groupe, ${rows.length} lignes → ${res(v).length} lignes. Le tableau d'origine est grisé : il n'a pas changé.`, alt: `Un tableau de résultat à ${res(v).length} lignes : ${res(v).map((r) => `${r[0]} ${r[1]} ${fmt(r[2])}`).join(' ; ')}. Le tableau d'origine est grisé.` },
    ],
    dessiner,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
