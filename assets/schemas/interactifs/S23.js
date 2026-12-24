// S23 — Python / pandas : loc (étiquettes) et iloc (positions). Valeurs : vrai pandas (donnees.json, les 6 premiers échantillons, index = code). Leçon liée : pp-selectionner.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S23, { T, R, tbl, code } = L;
  const TB = D.tableau, cols = [{ n: 'code', w: 58 }, { n: 'matrice', w: 74 }, { n: 'chercheur_id', w: 108, a: 'end' }];
  const XT = 40, YT = 78, RH = 28, XR = 296;
  const fl = (x) => (x === null ? 'NaN' : Number.isInteger(x) && typeof x === 'number' ? x.toFixed(1) : L.val(x));   // pandas écrit 2.0 : la colonne est décimale
  const rows = TB.rows.map((r, i) => [TB.index[i], ...r.map((x) => (typeof x === 'number' ? fl(x) : x))]);
  const EXPL = {
    'df.loc["E003"]': ['loc cherche l\'ÉTIQUETTE « E003 » dans l\'index', '(la colonne code) : la ligne qui porte ce nom.'],
    'df.iloc[2]': ['iloc compte les POSITIONS à partir de 0 :', 'la position 2 est la 3e ligne, ici E003.'],
    'df.loc["E002":"E004"]': ['Avec loc, une tranche d\'étiquettes INCLUT', 'la dernière : E002, E003 et E004.'],
    'df.iloc[1:4]': ['Avec iloc, une tranche de positions EXCLUT', 'la fin : positions 1, 2 et 3 (mêmes lignes).'],
    'df.loc["E003", "matrice"]': ['Deux éléments : l\'étiquette de la ligne,', 'puis le nom de la colonne : une seule case.'],
    'df.iloc[2, 0]': ['Deux positions : la ligne 2, puis la colonne 0 :', 'la même case que loc["E003", "matrice"].'],
  };

  function dessiner(k, v) {
    const E = D.expr[v], sel = new Set(E.cases.map((c) => c.join(',')));
    const c = code(8, 8, 464, [`resultat = ${v}`], { fs: 13, lh: 24, on: k >= 1 ? [0] : null });
    let s = c.svg;
    const t = tbl(XT, YT, cols, rows, { rh: RH, fs: 12.5, nul: 'NaN', tag: (i) => String(i), cell: (i, j) => (k >= 1 && j >= 1 && sel.has(`${i},${j - 1}`) ? { fill: 'var(--accent)', fo: 0.3, stroke: 'var(--accent)', sw: 2.5 } : j === 0 ? { f: 'var(--muted)', g: 1 } : null) });
    s += T(XT, YT - 8, 'df : 6 lignes', { a: 'start', g: 1, fs: 13, m: 1 }) + T(XT - 12, YT - 8, 'pos.', { a: 'end', fs: 12, f: 'var(--muted)' }) + t.svg;
    s += T(XT, t.bottom + 20, 'à gauche : les positions ; colonne code : les étiquettes', { a: 'start', fs: 12, f: 'var(--muted)', max: 440 });
    if (k === 0) {
      s += L.lignes(XR, YT + 14, ['Deux façons de désigner :', '', 'loc → par ÉTIQUETTE', '(ce qui est écrit dans', 'la colonne code)', '', 'iloc → par POSITION', '(le numéro à gauche,', 'à partir de 0)'], { a: 'start', fs: 13, g: 0, max: 180, lh: 18 });
    }
    if (k === 1) s += L.lignes(40, t.bottom + 52, EXPL[v], { a: 'start', fs: 13, g: 1, max: 430, lh: 20 });
    if (k === 2) {
      const so = E.sortie;
      s += T(XR, YT - 8, 'Ce que Python renvoie', { a: 'start', g: 1, fs: 13, max: 180 });
      if (E.genre === 'tableau') {
        const r2 = so.rows.map((r, i) => [so.index[i], ...r.map((x) => fl(x))]);
        const t2 = tbl(XR - 6, YT, [{ n: 'code', w: 50 }, { n: 'matrice', w: 62 }, { n: 'chercheur', w: 78, a: 'end' }], r2, { rh: RH, fs: 12, etat: () => 'nouveau' });
        s += t2.svg + T(XR, t2.bottom + 22, `un DataFrame de ${so.rows.length} lignes`, { a: 'start', fs: 13, g: 1, max: 190 });
      } else if (E.genre === 'serie') {
        const r2 = so.index.map((n, i) => [n, fl(so.valeurs[i])]);
        const t2 = tbl(XR, YT, [{ n: 'étiquette', w: 100, a: 'start' }, { n: so.nom, w: 72, a: 'end' }], r2, { rh: RH, fs: 12.5, etat: () => 'nouveau' });
        s += t2.svg + T(XR, t2.bottom + 22, 'une Series', { a: 'start', fs: 13, g: 1, max: 190 }) + T(XR, t2.bottom + 42, `son nom : « ${so.nom} »`, { a: 'start', fs: 12.5, f: 'var(--muted)', max: 190 });
      } else {
        s += R(XR, YT, 170, 40, { rx: 8, fill: 'var(--ok-soft)', stroke: 'var(--ok)', sw: 2.5 }) + T(XR + 85, YT + 25, so.repr, { m: 1, g: 1, fs: 14, max: 150 }) + T(XR, YT + 64, 'une seule valeur', { a: 'start', fs: 13, g: 1, max: 190 });
      }
      s += T(40, t.bottom + 52, E.genre === 'valeur' ? 'Deux repères (ligne, colonne) : une seule case.' : 'Une ligne : une Series ; plusieurs lignes : un DataFrame.', { a: 'start', fs: 13, g: 1, max: 430 });
    }
    return s;
  }

  const options = Object.keys(D.expr).map((e) => ({ id: e, label: e.replace('df.', '') }));
  const S = {
    id: 'S23', nom: 'pandas-loc-iloc', titre: 'loc ou iloc : étiquettes ou positions ?', piste: 'Python', vb: [480, 400],
    objectif: "Distinguer loc (on désigne par ÉTIQUETTE : les valeurs de l'index) et iloc (on désigne par POSITION, à partir de 0). Voir que la fin d'une tranche est incluse avec loc et exclue avec iloc, et ce que renvoie chaque expression : une Series, un DataFrame ou une seule valeur. Leçon : « Sélectionner des colonnes et des lignes ».",
    sources: [],
    variantes: { titre: 'Expression', options },
    etapes: (v) => [
      { titre: 'Un tableau, deux façons de désigner', texte: `df contient les ${TB.index.length} premiers échantillons réels, avec le code comme index. Chaque ligne a donc une ÉTIQUETTE (E001, E002…) et une POSITION (0, 1, 2…). loc utilise les étiquettes, iloc les positions. Choisis une expression en haut.`, alt: `Un tableau de ${TB.index.length} lignes : ${TB.index.join(', ')}, avec les colonnes matrice et chercheur_id. Les positions 0 à ${TB.index.length - 1} sont écrites à gauche.` },
      { titre: `${v.replace('df.', '')} : quelles cases ?`, texte: EXPL[v].join(' '), alt: `Avec ${v}, les cases surlignées sont : ${E_(v).cases.map((c) => `ligne ${TB.index[c[0]]}, colonne ${TB.cols[c[1]]}`).join(' ; ')}.` },
      { titre: 'Ce que pandas renvoie', texte: D.expr[v].genre === 'tableau' ? `Un DataFrame de ${D.expr[v].sortie.rows.length} lignes (étiquettes ${D.expr[v].sortie.index.join(', ')}). Plusieurs lignes : on garde un tableau.` : D.expr[v].genre === 'serie' ? `Une seule ligne choisie : pandas renvoie une Series (la ligne « tournée » : chaque colonne devient une étiquette). Pour garder un tableau, écris df.loc[["E003"]] avec des doubles crochets.` : `Une seule case : pandas renvoie directement la valeur, ${D.expr[v].sortie.repr}.`, alt: `Le résultat de ${v} : ${D.expr[v].genre === 'valeur' ? D.expr[v].sortie.repr : D.expr[v].genre === 'serie' ? D.expr[v].sortie.index.map((n, i) => `${n} = ${D.expr[v].sortie.valeurs[i]}`).join(', ') : `${D.expr[v].sortie.rows.length} lignes`}.` },
    ],
    dessiner,
    sql: (v) => `# df : les 6 premiers échantillons, index = code\nresultat = ${v}`,
  };
  function E_(v) { return D.expr[v]; }
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
