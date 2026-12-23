// S15 — Types et conversions en R : l'échelle logical → integer → numeric → character, as.numeric(), le piège du facteur. Toutes les sorties et avertissements sont ceux de R 4.3.2 (donnees.json).
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S15.conversions, { T, R, A, chip } = L;
  const C = (code) => D.find((c) => c.code === code);
  const sortie = (c) => c.sortie.split('\n').join('  ');
  const sv = (c) => sortie(c).replace(/\[1\] /g, '');
  const ECH = ['logical', 'integer', 'numeric', 'character'];
  const ETAPES = [   // par étape : titre, expressions R, mise en avant de l'échelle
    { t: "L'échelle des types", ex: ['class(5L)', 'class(5)', 'typeof(5)'], haut: -1 },
    { t: 'c() mélange : le plus général gagne', ex: ['c(TRUE, 2L)', 'class(c(1L, 2.5))', 'c(1, "a", TRUE)', 'class(c(1, "a", TRUE))'], haut: 3 },
    { t: 'Convertir : as.numeric(), as.integer()', ex: ['as.numeric("12.5")', 'as.numeric("12,5")', 'as.integer(3.9)', 'is.na(as.numeric("abc"))'], haut: 2 },
    { t: 'Le piège du facteur', ex: ['as.numeric(factor(c("10", "20", "10")))', 'as.numeric(as.character(factor(c("10", "20", "10"))))'], haut: 2 },
    { t: 'Comparer et compter', ex: ['1 == "1"', '"10" < "9"', 'sum(c(TRUE, FALSE, TRUE))', 'as.logical(c("TRUE", "T", "oui", "0"))'], haut: 0 },
  ];
  function dessiner(k) {
    const E = ETAPES[k]; let s = '';
    ECH.forEach((n, i) => { const x = 14 + i * 116, on = E.haut === i || (k === 1 && i >= 0 && false); s += R(x, 12, 104, 44, { rx: 10, fill: E.haut === i ? 'var(--accent-soft)' : 'var(--panel)', stroke: E.haut === i ? 'var(--accent)' : 'var(--line)', sw: E.haut === i ? 3 : 2 }) + T(x + 52, 40, n, { m: 1, g: 1, fs: 13.5 }); if (i < 3) s += A([[x + 106, 34], [x + 114, 34]], { c: 'var(--muted)', sw: 2, h: 7 }); });
    s += T(14, 76, k === 1 ? '→ en cas de mélange, tout monte vers la droite' : k === 0 ? 'du plus étroit au plus général' : '', { a: 'start', fs: 12.5, f: 'var(--muted)', max: 452 });
    let y = 92;
    E.ex.forEach((code) => {
      const c = C(code), warn = !!c.avertissement, h = 58 + (warn ? 20 : 0);
      s += R(14, y, 452, h, { rx: 8, fill: 'var(--code-bg)', stroke: warn ? 'var(--warn)' : 'var(--line)', sw: warn ? 2.5 : 1.5, dash: warn ? '' : '' }) + T(24, y + 20, '> ' + c.code, { a: 'start', m: 1, g: 1, fs: 12.5, f: 'var(--code-in)', max: 432 }) + T(24, y + 42, sortie(c), { a: 'start', m: 1, fs: 13, f: 'var(--code-fg)', max: 432 });
      if (warn) s += T(24, y + 62, '⚠ ' + c.avertissement, { a: 'start', fs: 12.5, g: 1, f: 'var(--warn)', max: 432 }).replace('fill="var(--warn)"', 'fill="#f2c36b"');
      y += h + 8;
    });
    if (k === 3) s += L.lignes(14, y + 12, ['as.numeric(facteur) donne les CODES (1, 2),', 'pas les valeurs : passer par as.character().'], { a: 'start', fs: 13, g: 1, lh: 18, max: 452 });
    return s;
  }
  const TX = [
    `class(5) vaut « ${C('class(5)').sortie.replace(/\[1\] |"/g, '')} » (un nombre décimal), class(5L) « ${C('class(5L)').sortie.replace(/\[1\] |"/g, '')} » (le L force un entier) ; typeof(5) révèle « ${C('typeof(5)').sortie.replace(/\[1\] |"/g, '')} ». Dans un mélange, R convertit vers la droite : logical → integer → numeric → character.`,
    `c() range tout dans un seul type : TRUE et 2L deviennent des nombres (${sv(C('c(TRUE, 2L)'))}), 1, "a" et TRUE deviennent du texte (${sv(C('c(1, "a", TRUE)'))}) : le plus général gagne.`,
    `as.numeric("12.5") marche ; as.numeric("12,5") (virgule française) donne NA avec l'avertissement réel « ${C('as.numeric("12,5")').avertissement} » ; as.integer(3.9) tronque à 3, il n'arrondit pas.`,
    `as.numeric() sur un facteur renvoie les codes internes (${sv(C('as.numeric(factor(c("10", "20", "10")))'))}), pas 10 20 10. La bonne méthode : as.numeric(as.character(f)) (${sv(C('as.numeric(as.character(factor(c("10", "20", "10"))))'))}).`,
    `Comparer un nombre et un texte convertit le nombre en texte (1 == "1" : ${sv(C('1 == "1"'))}) ; et "10" < "9" vaut ${sv(C('"10" < "9"'))} car l'ordre est alphabétique. Les logiques comptent comme 0 et 1 : sum(c(TRUE, FALSE, TRUE)) = ${sv(C('sum(c(TRUE, FALSE, TRUE))')).replace('[1] ', '')}.`,
  ];
  const S = {
    id: 'S15', nom: 'types-conversions-r', titre: 'Types et conversions en R', piste: 'R', vb: [480, 470], alto: (k) => [300, 370, 410, 275, 370][k],
    objectif: "Connaître les types de base de R (logical, integer, numeric, character), comprendre que c() convertit vers le type le plus général, et éviter les pièges de as.numeric() (virgule décimale, facteur) — avec les vraies sorties et avertissements de R.",
    sources: [],
    etapes: ETAPES.map((e, i) => ({ titre: e.t, texte: TX[i], alt: `${TX[i]} Expressions affichées avec leur vraie sortie : ${e.ex.map((c) => c + ' donne ' + sortie(C(c))).join(' ; ')}.` })),
    dessiner,
    sql: (v, k) => ETAPES[k].ex.map((c) => '> ' + c + '\n' + C(c).sortie + (C(c).avertissement ? '\nAvis : ' + C(c).avertissement : '')).join('\n'),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
