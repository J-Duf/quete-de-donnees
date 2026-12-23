// S10 — Index d'une table : parcours complet (SCAN) ou recherche par l'index (SEARCH). Plans EXPLAIN QUERY PLAN et lignes : SQLite réel (donnees.json). Le nombre de comparaisons dichotomiques est un MODÈLE simplifié (un vrai B-tree range les clés par pages).
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S10, { T, R, A } = L;
  const lignes = D.lignes.rows, N = lignes.length, cible = 'lactate', res = new Set(D.resultat), idx = D.index.rows;
  const plan = (p) => p.rows[0][3];
  // recherche dichotomique (borne inférieure) dans la liste triée des clés de l'index : positions examinées
  const sondes = []; { let lo = 0, hi = idx.length; while (lo < hi) { const mid = (lo + hi) >> 1; sondes.push(mid); if (idx[mid][0] < cible) lo = mid + 1; else hi = mid; } }
  const blocs = []; idx.forEach((r, i) => { const b = blocs[blocs.length - 1]; if (b && b.n === r[0]) b.fin = i + 1; else blocs.push({ n: r[0], deb: i, fin: i + 1 }); });
  const CW = 38, CH = 30, PX = 14, PY = 64, PAR = 11;
  const cellPos = (i) => ({ x: PX + (i % PAR) * (CW + 3), y: PY + Math.floor(i / PAR) * (CH + 3) });

  function grille(k) {
    let s = T(14, 24, `table mesures : ${N} lignes`, { a: 'start', g: 1, fs: 14 }) + T(14, 46, "SELECT * FROM mesures WHERE composant = 'lactate'", { a: 'start', m: 1, fs: 12, max: 452 });
    lignes.forEach(([id, comp], i) => {
      const { x, y } = cellPos(i), ok = res.has(id), lu = k === 1 || (k === 3 && ok), faux = k === 1 && !ok;
      s += R(x, y, CW, CH, { rx: 5, fill: ok && (k >= 1) ? 'var(--ok-soft)' : lu ? 'var(--accent-soft)' : 'var(--panel)', stroke: ok && k >= 1 ? 'var(--ok)' : lu ? 'var(--accent)' : 'var(--line)', sw: ok && k >= 1 ? 2.6 : 1.5, dash: k === 3 && !ok ? '3 3' : '', op: k === 3 && !ok ? 0.35 : 1 });
      s += T(x + CW / 2, y + 20, String(id), { m: 1, fs: 12, g: ok && k >= 1, op: k === 3 && !ok ? 0.5 : 1 });
    });
    return s;
  }
  function dessiner(k) {
    const bas = PY + Math.ceil(N / PAR) * (CH + 3) + 10; let s = grille(k);
    if (k === 0) s += L.lignes(14, bas + 18, ['Chaque case est une ligne (son id). Où sont les lignes de lactate ?', 'SQLite ne le sait pas : sans index, il doit regarder chaque ligne.'], { a: 'start', fs: 13.5, lh: 20, max: 452 });
    if (k === 1) s += R(14, bas + 4, 452, 74, { rx: 10, fill: 'var(--warn-soft)', stroke: 'var(--warn)', sw: 2 }) + T(26, bas + 26, `Plan réel : ${plan(D.plan_sans)}`, { a: 'start', m: 1, g: 1, fs: 13, max: 430 }) + T(26, bas + 50, `${N} lignes lues pour en garder ${res.size} (cadres verts).`, { a: 'start', g: 1, fs: 14, max: 430 }) + T(26, bas + 68, 'Si la table avait un million de lignes, il en lirait un million.', { a: 'start', fs: 12.5, f: 'var(--muted)', max: 430 });
    if (k >= 2) {   // la liste triée de l'index, en blocs
      const y0 = bas + 8, W0 = 440, tot = idx.length; let x = 14;
      s += T(14, y0 + 14, "L'index : les clés (composant, rowid) triées", { a: 'start', g: 1, fs: 13.5, max: 452 });
      blocs.forEach((b) => { const w = (b.fin - b.deb) / tot * W0, g = L.GRP[b.n], visee = b.n === cible; s += R(x, y0 + 24, w - 2, 40, { rx: 6, fill: visee ? 'var(--ok-soft)' : 'var(--panel)', stroke: visee ? 'var(--ok)' : g.c, sw: visee ? 3 : 2 }) + T(x + w / 2 - 1, y0 + 41, g.l, { g: 1, fs: 13 }) + T(x + w / 2 - 1, y0 + 58, String(b.fin - b.deb), { fs: 12, f: 'var(--muted)' }); x += w; });
      if (k === 2) {
        sondes.forEach((p, i) => { const px = 14 + (p + 0.5) / tot * W0; s += `<polygon points="${px - 6},${y0 + 70} ${px + 6},${y0 + 70} ${px},${y0 + 82}" fill="var(--accent)"/>` + T(px, y0 + 96 + (i % 2) * 15, String(i + 1), { g: 1, fs: 12.5 }); });
        s += L.lignes(14, y0 + 134, [`${sondes.length} comparaisons suffisent pour trouver « lactate »`, '(modèle : on coupe la liste en deux à chaque fois)'], { a: 'start', fs: 13, lh: 18, max: 452 });
        s += R(14, y0 + 176, 452, 62, { rx: 8, fill: 'var(--ok-soft)', stroke: 'var(--ok)', sw: 2 }) + T(26, y0 + 196, 'Plan réel :', { a: 'start', g: 1, fs: 12.5 }) + L.lignes(26, y0 + 214, plan(D.plan_avec).split(' USING INDEX ').map((x, i) => (i ? 'USING INDEX ' + x : x)), { a: 'start', m: 1, g: 1, fs: 12.5, lh: 17, max: 430 });
      } else {
        s += T(14, y0 + 90, `Le bloc « lactate » donne directement les ${res.size} rowid à aller chercher.`, { a: 'start', fs: 13.5, g: 1, max: 452 }) + T(14, y0 + 112, `${res.size} lignes lues au lieu de ${N} (cadres verts de la grille).`, { a: 'start', fs: 13.5, max: 452 });
      }
    }
    return s;
  }
  const S = {
    id: 'S10', nom: 'index-table', titre: "Un index : parcourir tout ou chercher directement", piste: 'SQL', vb: [480, 420], alto: (k) => [340, 350, 470, 370][k],
    objectif: "Comprendre ce que fait un index : sans lui, SQLite lit toutes les lignes (SCAN) ; avec lui, il se rend directement aux lignes cherchées (SEARCH), à la manière de l'index d'un livre. Lire les deux plans d'exécution réels.",
    sources: [{ nom: "Idée : l'index vu comme un chemin dans un arbre, avec un compteur de lignes lues (leçons « Indexes & Performance » de Well-Structured Queries)", url: 'https://well-structured-queries.vercel.app/', licence: 'aucune licence affichée (tous droits réservés)', usage: 'idée seulement : table, requête, plans et dessin sont les nôtres' }],
    etapes: [
      { titre: 'Une table, une question', texte: `La table mesures a ${N} lignes. On cherche celles du lactate (${res.size} lignes). Sans index, SQLite n'a aucun moyen de deviner où elles sont.`, alt: `Une grille de ${N} cases numérotées représente les lignes de la table mesures.` },
      { titre: 'Sans index : SCAN, tout est lu', texte: `Le plan réel d'EXPLAIN QUERY PLAN dit « ${plan(D.plan_sans)} » : SQLite lit les ${N} lignes une à une et ne garde que celles du lactate. Le travail croît avec la taille de la table.`, alt: `Toutes les cases de la grille sont lues ; les ${res.size} cases du lactate sont encadrées en vert. Le plan affiché est : ${plan(D.plan_sans)}.` },
      { titre: 'Avec index : on trouve le bloc', texte: `Après CREATE INDEX idx_mesures_composant ON mesures(composant), SQLite tient une liste triée des composants avec les numéros de lignes. En la coupant en deux à chaque comparaison (${sondes.length} ici, modèle simplifié), il atteint le bloc « lactate ». Plan réel : « ${plan(D.plan_avec)} ».`, alt: `Une barre découpée en quatre blocs triés (cholesterol, creatinine, glucose, lactate) ; des triangles numérotés de 1 à ${sondes.length} montrent les comparaisons qui mènent au bloc lactate. Plan : ${plan(D.plan_avec)}.` },
      { titre: 'On ne lit que les lignes utiles', texte: `Le bloc donne les ${res.size} numéros de lignes : SQLite lit ${res.size} lignes au lieu de ${N}. Contrepartie : l'index occupe de la place et doit être mis à jour à chaque écriture.`, alt: `Seules les ${res.size} cases du lactate sont lues dans la grille ; les autres sont estompées.` },
    ],
    dessiner,
    sql: (v, k) => (k >= 2 ? 'CREATE INDEX idx_mesures_composant ON mesures(composant);\n' : '') + 'EXPLAIN QUERY PLAN\n' + D.requete + ';\n-- plan réel : ' + (k >= 2 ? plan(D.plan_avec) : plan(D.plan_sans)),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
