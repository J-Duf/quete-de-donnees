// S14 — Logique à trois valeurs : VRAI, FAUX, NULL (inconnu). Tables de vérité = résultats réels de SQLite ; effectifs = comptes réels sur les mesures du labo.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S14, { T, R } = L;
  const NOM = (v) => (v === 1 ? 'VRAI' : v === 0 ? 'FAUX' : 'NULL'), VAL = [1, 0, null];
  const FILL = (v) => (v === 1 ? ['var(--ok-soft)', 'var(--ok)', ''] : v === 0 ? ['var(--bad-soft)', 'var(--bad)', ''] : ['var(--warn-soft)', 'var(--warn)', '5 3']);
  const cell = (x, y, w, h, v, o = {}) => { const [f, st, da] = FILL(v); return R(x, y, w, h, { rx: 8, fill: f, stroke: st, sw: o.sw || 2, dash: da }) + T(x + w / 2, y + h / 2 + 5, NOM(v), { g: 1, fs: o.fs || 14, i: v === null, f: v === null ? 'var(--warn)' : 'var(--ink)' }); };
  function table(op, k) {
    const tb = D.tables[op], X = 100, Y = 70, w = 112, h = 52; let s = T(240, 28, op === '=' ? 'a = b' : `a ${op} b`, { g: 1, fs: 18, m: 1 }) + T(X + 1.5 * w, 54, 'b', { g: 1, fs: 14, f: 'var(--muted)' }) + T(26, Y + 22 + 1.5 * h + 6, 'a', { g: 1, fs: 14, f: 'var(--muted)' });
    VAL.forEach((v, j) => { s += T(X + j * w + w / 2, Y + 8, NOM(v), { g: 1, fs: 13, f: v === null ? 'var(--warn)' : 'var(--ink)' }); });
    VAL.forEach((a, i) => { s += T(X - 10, Y + 22 + i * h + h / 2 + 5, NOM(a), { a: 'end', g: 1, fs: 13, f: a === null ? 'var(--warn)' : 'var(--ink)' }); VAL.forEach((b, j) => { s += cell(X + j * w + 4, Y + 22 + i * h + 4, w - 8, h - 8, tb[i][j]); }); });
    return s + L.lignes(14, Y + 22 + 3 * h + 24, op === 'AND' ? ['VRAI seulement si les DEUX sont VRAI. Un FAUX suffit à tout rendre FAUX,', 'même avec NULL : FAUX AND NULL = FAUX.'] : op === 'OR' ? ['VRAI dès qu\'UN des deux est VRAI, même avec NULL.', 'Sinon, avec un NULL : on ne sait pas → NULL.'] : ['Dès qu\'un côté est NULL, le résultat est NULL — y compris NULL = NULL :', 'on ne peut pas affirmer que deux inconnus sont égaux.'], { a: 'start', fs: 13, lh: 18, f: 'var(--muted)', max: 452 });
  }
  function dessiner(k) {
    if (k === 0) {
      let s = T(240, 30, 'SQL a trois valeurs de vérité', { g: 1, fs: 16 });
      [[1, 'VRAI', 'la condition est remplie'], [0, 'FAUX', 'la condition n\'est pas remplie'], [null, 'NULL', 'on ne sait pas (valeur absente)']].forEach(([v, n, d], i) => { s += cell(14, 56 + i * 80, 150, 60, v, { fs: 17 }) + T(180, 92 + i * 80, d, { a: 'start', fs: 15, max: 290 }); });
      return s + T(14, 310, 'Pas de panique : NULL n\'est ni 0 ni vide, c\'est « inconnu ».', { a: 'start', fs: 13.5, g: 1, f: 'var(--muted)', max: 452 });
    }
    if (k === 1) return table('AND'); if (k === 2) return table('OR');
    if (k === 3) {
      let s = T(240, 28, 'NOT a', { g: 1, fs: 18, m: 1 });
      VAL.forEach((a, i) => { s += cell(30 + i * 150, 56, 120, 48, a) + T(90 + i * 150, 126, '↓ NOT', { g: 1, fs: 13, f: 'var(--muted)' }) + cell(30 + i * 150, 140, 120, 48, D.tables.NOT[i]); });
      return s + L.lignes(14, 230, ['NOT NULL reste NULL : l\'inverse d\'un inconnu est un inconnu.', 'Ce détail explique le piège du schéma suivant : WHERE ne garde', 'que les lignes VRAI ; les lignes NULL ne sont gardées ni par la', 'condition, ni par son contraire.'], { a: 'start', fs: 13.5, lh: 19, max: 452 });
    }
    if (k === 4) return table('=');
    const tot = D.total, seg = [[D.plus5, 'VRAI', 1], [D.non_plus5, 'FAUX', 0], [D.nuls, 'NULL', null]], W0 = 440; let x = 14, s = T(14, 26, `Les ${tot} mesures du labo, selon « concentration > 5 »`, { a: 'start', g: 1, fs: 14, max: 452 });
    seg.forEach(([n, nom, v]) => { const w = Math.max(60, n / tot * W0 - 4 - (n / tot < 0.2 ? 0 : 0)); s += cell(x, 44, w, 46, v, { fs: 13 }) + T(x + w / 2, 112, String(n), { g: 1, fs: 16 }); x += w + 4; });
    s += T(14, 150, 'WHERE concentration > 5', { a: 'start', m: 1, g: 1, fs: 14 }) + T(14, 172, `→ garde les lignes VRAI : ${D.plus5} lignes`, { a: 'start', fs: 14, max: 452 });
    s += T(14, 208, 'WHERE NOT (concentration > 5)', { a: 'start', m: 1, g: 1, fs: 14 }) + T(14, 230, `→ garde les lignes FAUX (NOT FAUX = VRAI) : ${D.non_plus5} lignes`, { a: 'start', fs: 14, max: 452 });
    s += R(14, 252, 452, 64, { rx: 10, fill: 'var(--warn-soft)', stroke: 'var(--warn)', sw: 2, dash: '5 3' }) + T(26, 276, `${D.plus5} + ${D.non_plus5} = ${D.plus5 + D.non_plus5}, pas ${tot} : les ${D.nuls} lignes NULL ne sont dans aucun des deux.`, { a: 'start', g: 1, fs: 13.5, max: 430 }) + T(26, 300, `Et WHERE concentration = NULL garde ${D.egal_null} ligne : il faut écrire IS NULL.`, { a: 'start', fs: 13.5, max: 430 });
    return s;
  }
  const S = {
    id: 'S14', nom: 'logique-trois-valeurs-null', titre: 'NULL : la logique à trois valeurs', piste: 'SQL', vb: [480, 340],
    objectif: "Comprendre que SQL raisonne avec trois valeurs (VRAI, FAUX, NULL = inconnu), lire les tables de vérité de AND, OR, NOT et =, et voir pourquoi WHERE ne garde que les lignes VRAI : une condition et son contraire ne couvrent pas toutes les lignes quand il y a des NULL.",
    sources: [],
    etapes: [
      { titre: 'VRAI, FAUX… et NULL', texte: "En SQL, une condition peut valoir VRAI, FAUX ou NULL (inconnu). NULL apparaît dès qu'une valeur absente entre dans la comparaison.", alt: "Trois cartes : VRAI (la condition est remplie), FAUX (elle ne l'est pas) et NULL (on ne sait pas)." },
      { titre: 'AND : un FAUX suffit', texte: "Table de vérité réelle de a AND b (chaque case a été calculée par SQLite avec SELECT a AND b). FAUX AND NULL vaut FAUX : on sait déjà que le résultat est faux. VRAI AND NULL vaut NULL.", alt: `Table 3 par 3 de a AND b. Lignes a : VRAI, FAUX, NULL ; colonnes b : VRAI, FAUX, NULL. Résultats : ${D.tables.AND.map((r) => r.map(NOM).join(' ')).join(' / ')}.` },
      { titre: 'OR : un VRAI suffit', texte: "Table de vérité réelle de a OR b. VRAI OR NULL vaut VRAI : un VRAI suffit. FAUX OR NULL vaut NULL : le résultat dépend de l'inconnu.", alt: `Table 3 par 3 de a OR b. Résultats : ${D.tables.OR.map((r) => r.map(NOM).join(' ')).join(' / ')}.` },
      { titre: 'NOT : l\'inverse d\'un inconnu', texte: "NOT VRAI = FAUX, NOT FAUX = VRAI, NOT NULL = NULL (résultats réels de SQLite).", alt: `NOT VRAI donne ${NOM(D.tables.NOT[0])}, NOT FAUX donne ${NOM(D.tables.NOT[1])}, NOT NULL donne ${NOM(D.tables.NOT[2])}.` },
      { titre: '= avec NULL : toujours inconnu', texte: "Même NULL = NULL vaut NULL, pas VRAI : deux inconnus ne sont pas « égaux ». C'est pourquoi on écrit IS NULL et non = NULL.", alt: `Table 3 par 3 de a = b : seule la case VRAI = VRAI donne VRAI, FAUX = FAUX donne VRAI, toutes les cases avec NULL donnent NULL.` },
      { titre: 'WHERE ne garde que les VRAI', texte: `Sur les ${D.total} mesures : concentration > 5 est VRAI pour ${D.plus5} lignes, FAUX pour ${D.non_plus5}, NULL pour ${D.nuls}. Les lignes NULL ne sont gardées ni par la condition, ni par son contraire : ${D.plus5} + ${D.non_plus5} ≠ ${D.total}.`, alt: `Une barre de ${D.total} mesures coupée en trois : ${D.plus5} VRAI, ${D.non_plus5} FAUX, ${D.nuls} NULL. Dessous : WHERE concentration > 5 garde ${D.plus5} lignes, WHERE NOT (concentration > 5) en garde ${D.non_plus5}, et la somme n'atteint pas ${D.total}.` },
    ],
    dessiner,
    sql: (v, k) => (k <= 0 ? 'SELECT 1 AND NULL;   -- chaque case des tables : une requête SELECT a AND b / a OR b / NOT a / a = b' : k >= 5 ? `SELECT COUNT(*) FROM mesures WHERE concentration > 5;               -- ${D.plus5}\nSELECT COUNT(*) FROM mesures WHERE NOT (concentration > 5);        -- ${D.non_plus5}\nSELECT COUNT(*) FROM mesures WHERE concentration IS NULL;          -- ${D.nuls}\nSELECT COUNT(*) FROM mesures WHERE concentration = NULL;           -- ${D.egal_null}` : (k === 3 ? 'SELECT NOT a;   -- exécuté pour VRAI = 1, FAUX = 0 et NULL' : `SELECT a ${['', 'AND', 'OR', '', '='][k]} b;   -- exécuté pour les 9 couples (VRAI = 1, FAUX = 0, NULL)`)),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
