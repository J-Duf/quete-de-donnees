// S01 — Le pipe : |> (natif, R ≥ 4.1) et %>% (magrittr/dplyr). Valeurs : vrai R (donnees.json) ; les trois écritures donnent un résultat identique (identical() vérifié).
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S01, { T, R, A, tbl, code, chip } = L;
  const E = D.etapes, N = D.decompte;
  const CODE = {
    pipe: ['m |>', '  filter(composant == "lactate") |>', '  filter(!is.na(concentration)) |>', '  summarise(n = n(),', '            moyenne = round(mean(concentration), 2))'],
    magrittr: ['m %>%', '  filter(composant == "lactate") %>%', '  filter(!is.na(concentration)) %>%', '  summarise(n = n(),', '            moyenne = round(mean(concentration), 2))'],
    imbrique: D.imbrique.split('\n'),
  };
  const LIGNES = { pipe: [[0], [1], [2], [3, 4]], magrittr: [[0], [1], [2], [3, 4]], imbrique: [[2], [2], [3], [0, 4, 5]] };
  const cols = [{ n: 'id', w: 40, a: 'end' }, { n: 'composant', w: 104 }, { n: 'concentration', w: 110, a: 'end' }];
  const colsR = [{ n: 'n', w: 60, a: 'end' }, { n: 'moyenne', w: 90, a: 'end' }];
  const LIB = ['m', 'filter(composant == "lactate")', 'filter(!is.na(concentration))', 'summarise(…)'];

  function dessiner(k, v) {
    const c = code(8, 8, 464, CODE[v], { fs: 12.5, lh: 20, on: LIGNES[v][k] });
    let s = c.svg; const Y0 = 8 + c.h + 38;
    const e = E[k], n = N[k], dernier = k === 3;
    s += T(14, Y0 - 12, dernier ? `Résultat : ${n} ligne` : `Le tableau à ce stade : ${n} lignes${e.rows.length < n ? ' (on en voit 6)' : ''}`, { a: 'start', g: 1, fs: 14, max: 450 });
    const t = tbl(14, Y0, dernier ? colsR : cols, e.rows, { rh: 26, fs: 13, etat: () => (dernier ? 'nouveau' : k > 0 && e.rows.some((r) => r[2] === null) ? 'normal' : 'normal'), nul: 'NA', cell: (i, j) => (!dernier && e.rows[i][2] === null && j === 2 ? { fill: 'var(--warn)', fo: 0.2, stroke: 'var(--warn)', sw: 2.5 } : null) });
    s += t.svg;
    // piste du nombre de lignes le long du pipe : 43 → 13 → 12 → 1
    const yp = Y0 + 24 + 6 * 26 + 30; let xs = 30;
    N.forEach((x, i) => { const cur = i === k, vu = i <= k; s += chip(xs + 24, yp, String(x), { w: 52, h: 28, fs: 14, fill: cur ? 'var(--accent)' : vu ? 'var(--accent-soft)' : 'var(--panel)', stroke: cur ? 'var(--accent)' : vu ? 'var(--accent)' : 'var(--line)', f: cur ? 'var(--accent-ink)' : 'var(--ink)', dash: vu ? '' : '4 3' }); if (i < 3) s += A([[xs + 52, yp], [xs + 92, yp]], { c: vu && i < k ? 'var(--accent)' : 'var(--muted)', sw: 2, h: 8, dash: i < k ? '' : '4 3' }); xs += 112; });
    s += T(14, yp + 34, 'lignes après chaque étape', { a: 'start', fs: 12.5, f: 'var(--muted)' });
    if (k === 1 && v === 'pipe') s += L.lignes(14, yp + 58, ['R lit ce pipe comme :', D.traduction.replace(/^\[1\] /, '')], { a: 'start', m: 1, fs: 12.5, lh: 18, g: 1, max: 452, f: 'var(--muted)' });
    return s;
  }
  const dec = D.etapes[3].rows[0];
  const S = {
    id: 'S01', nom: 'le-pipe', titre: 'Le pipe : |> et %>%', piste: 'R', vb: [480, 456],
    objectif: "Comprendre que le pipe passe le résultat de l'étape précédente comme PREMIER argument de la fonction suivante : on lit le code de haut en bas, comme les étapes du calcul, au lieu de l'intérieur vers l'extérieur.",
    sources: [],
    variantes: { titre: 'Écriture', options: [{ id: 'pipe', label: '|> (natif)' }, { id: 'magrittr', label: '%>% (dplyr)' }, { id: 'imbrique', label: 'Sans pipe (imbriqué)' }] },
    etapes: (v) => {
      const sans = v === 'imbrique';
      return [
        { titre: 'Le tableau de départ : m', texte: `On part du tableau m (id, composant, concentration) : ${N[0]} lignes, quatre composants. ${sans ? 'Sans pipe, m est tout au fond de la parenthèse : on commence à lire par l\'intérieur.' : 'La première ligne du code est juste m, suivie du pipe.'}`, alt: `Le code est affiché et la ligne qui contient m est allumée. Un tableau montre les six premières lignes de m, qui en compte ${N[0]}. Une piste en bas indique le nombre de lignes : ${N.join(', puis ')}.` },
        { titre: 'filter(composant == "lactate")', texte: sans ? `La fonction la plus intérieure s'exécute d'abord : filter(m, composant == "lactate"). Il reste ${N[1]} lignes, toutes du lactate.` : `Le pipe place m comme premier argument : m ${v === 'magrittr' ? '%>%' : '|>'} filter(…) équivaut à filter(m, …). Il reste ${N[1]} lignes, toutes du lactate. Remarque la ligne 14, dont la concentration est NA.`, alt: `La ligne filter(composant == "lactate") est allumée. Le tableau montre six lignes de lactate sur ${N[1]} ; la ligne d'identifiant 14 a une concentration NA, surlignée.` },
        { titre: 'filter(!is.na(concentration))', texte: sans ? `Le filter extérieur reçoit le résultat du premier : ${N[2]} lignes, sans NA.` : `Le résultat de l'étape précédente est passé tel quel : ${N[1]} → ${N[2]} lignes. La ligne NA a disparu.`, alt: `La ligne filter(!is.na(concentration)) est allumée. Le tableau montre six lignes ; la ligne NA n'y est plus. Il reste ${N[2]} lignes.` },
        { titre: 'summarise(…) : une seule ligne', texte: `summarise() résume les ${N[2]} lignes en une seule : n = ${dec[0]}, moyenne = ${dec[1]}. ${sans ? 'Écrit sans pipe, il faut lire l\'appel de l\'intérieur vers l\'extérieur, puis revenir aux arguments de summarise.' : 'Le code se lit de haut en bas, dans l\'ordre du calcul.'} Les trois écritures donnent exactement le même résultat (testé avec identical() dans R).`, alt: `Le résultat est un tableau d'une ligne : n vaut ${dec[0]} et moyenne vaut ${dec[1]}. La piste en bas indique ${N.join(', puis ')} lignes.` },
      ];
    },
    dessiner,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
