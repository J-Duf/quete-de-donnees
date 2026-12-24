// S25 — Python : fonction, paramètre, argument, return. Valeurs : vrai Python (donnees.json : moyenne() exécutée, variables locales lues avec sys.settrace). Leçon liée : pyb-fonctions.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S25, { T, R, A, code, chip } = L;
  const val = (x) => L.val(x);
  const boite = (x, y, w, h, o = {}) => R(x, y, w, h, { rx: 9, fill: o.fill || 'var(--panel)', fo: o.fo, stroke: o.stroke || 'var(--line)', sw: o.sw || 2, dash: o.dash || '' });

  function dessiner(k, v) {
    const C = D.cas[v];
    const lignes = [...D.code, '', C.appel];
    const on = k === 0 ? [0, 1, 2] : k === 1 ? [4] : k === 2 ? [0, 4] : k === 3 ? [1] : [2, 4];
    let s = code(8, 8, 464, lignes, { fs: 12.5, lh: 20, on }).svg;
    const y0 = 160;
    // deux « mondes » : le programme (appel) et l'intérieur de la fonction
    s += T(24, y0, 'Le programme', { a: 'start', g: 1, fs: 13 }) + T(264, y0, 'Dans la fonction moyenne()', { a: 'start', g: 1, fs: 13, max: 210 });
    s += boite(16, y0 + 10, 220, 200, { stroke: 'var(--line)', dash: '6 4', sw: 1.5 }) + boite(256, y0 + 10, 216, 200, { stroke: 'var(--accent)', sw: 2, fill: 'var(--accent-soft)', fo: 0.5 });
    if (k === 0) s += L.lignes(24, y0 + 36, ['Rien ne s\'exécute encore :', 'def enregistre la fonction,', 'avec un paramètre : valeurs.'], { a: 'start', fs: 13, max: 205, lh: 19 }) + L.lignes(264, y0 + 36, ['valeurs : le NOM qui recevra', 'ce qu\'on donnera à la', 'fonction (le paramètre).'], { a: 'start', fs: 13, max: 200, lh: 19 });
    // chaque variable : son nom au-dessus, sa valeur en dessous (rien ne se chevauche)
    if (k >= 1) s += T(24, y0 + 36, 'argument :', { a: 'start', fs: 13, f: 'var(--muted)' }) + chip(126, y0 + 58, C.argument, { m: 1, fs: 12.5, w: 190 });
    if (k >= 2) s += T(264, y0 + 36, 'valeurs', { a: 'start', m: 1, g: 1, fs: 13 }) + chip(364, y0 + 58, C.argument, { m: 1, fs: 12.5, w: 190, fill: 'var(--panel)' }) + A([[224, y0 + 58], [264 - 4, y0 + 58]], { c: 'var(--accent)', sw: 2.5 });
    if (k >= 3) s += T(264, y0 + 94, 'total', { a: 'start', m: 1, g: 1, fs: 13 }) + chip(364, y0 + 116, `sum(valeurs) = ${C.total_repr}`, { m: 1, fs: 12.5, w: 190, fill: 'var(--ok-soft)', stroke: 'var(--ok)' });
    if (k >= 4) {
      s += T(264, y0 + 152, 'return', { a: 'start', m: 1, g: 1, fs: 13 }) + chip(364, y0 + 174, `${C.total_repr} / ${C.n} = ${C.retour_repr}`, { m: 1, fs: 12.5, w: 190, fill: 'var(--ok-soft)', stroke: 'var(--ok)' });
      s += T(24, y0 + 152, 'resultat', { a: 'start', m: 1, g: 1, fs: 13 }) + chip(76, y0 + 174, C.retour_repr, { m: 1, fs: 14, w: 100, fill: 'var(--ok-soft)', stroke: 'var(--ok)' }) + A([[264, y0 + 174], [134, y0 + 174]], { c: 'var(--ok)', sw: 2.5 });
    }
    return s;
  }

  const S = {
    id: 'S25', nom: 'fonction-appel-return', titre: 'Une fonction : paramètre, argument, return', piste: 'Python', vb: [480, 380],
    objectif: "Suivre un appel de fonction de bout en bout : def enregistre la fonction sans rien calculer ; l'appel copie l'argument dans le paramètre ; les lignes du corps s'exécutent avec leurs variables locales ; return renvoie le résultat à l'endroit de l'appel. Leçon : « Fonctions ».",
    sources: [],
    variantes: { titre: 'Argument', options: [{ id: 'trois', label: '[2, 4, 9]' }, { id: 'deux', label: '[10, 20]' }, { id: 'quatre', label: '[1.5, 2.5, 3.5, 4.5]' }] },
    etapes: (v) => {
      const C = D.cas[v];
      return [
        { titre: 'def : on décrit la fonction', texte: "La ligne def moyenne(valeurs): enregistre une fonction. Rien n'est calculé : Python mémorise seulement les trois lignes du corps. valeurs est le PARAMÈTRE : le nom que la fonction donnera à ce qu'on lui transmettra.", alt: "Les trois lignes de la fonction moyenne sont surlignées. À droite, la zone « Dans la fonction » ne contient encore que le nom du paramètre : valeurs." },
        { titre: "L'appel : on donne un argument", texte: `La dernière ligne appelle la fonction avec l'ARGUMENT ${C.argument}. C'est la valeur réelle fournie au moment de l'appel.`, alt: `La ligne ${C.appel} est surlignée. L'argument ${C.argument} apparaît dans la zone « Le programme ».` },
        { titre: "L'argument est copié dans le paramètre", texte: `Python entre dans la fonction : le paramètre valeurs reçoit l'argument, donc valeurs vaut ${C.argument}. Les variables créées dans la fonction (valeurs, total) sont LOCALES : elles disparaissent quand la fonction se termine.`, alt: `Une flèche mène de l'argument ${C.argument} vers le paramètre valeurs, dans la zone « Dans la fonction ».` },
        { titre: 'Le corps s\'exécute', texte: `total = sum(valeurs) additionne les valeurs : total vaut ${C.total_repr}. (Ces valeurs viennent d'une vraie exécution : Python a lu les variables locales au moment du return.)`, alt: `Dans la fonction, total vaut ${C.total_repr}.` },
        { titre: 'return : le résultat revient', texte: `return total / len(valeurs) calcule ${C.total_repr} / ${C.n} = ${C.retour_repr} et le renvoie à l'endroit de l'appel : resultat vaut ${C.retour_repr}. Sans return, la fonction renverrait None.`, alt: `La fonction renvoie ${C.retour_repr} (${C.total_repr} divisé par ${C.n}). La variable resultat, dans le programme, vaut ${C.retour_repr}.` },
      ];
    },
    dessiner,
    sql: (v) => `${D.code.join('\n')}\n\n${D.cas[v].appel}\nprint(resultat)   # ${D.cas[v].retour_repr}`,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
