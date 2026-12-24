// S24 — Python : try / except. Valeurs : vrai Python (donnees.json : la fonction lire() exécutée avec trois entrées). Leçon liée : pyb-erreurs-try-except.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S24, { T, R, A, code, chip } = L;
  const rp = (s) => `'${s}'`, CX = 240;
  const boite = (x, y, w, h, txt, o = {}) => R(x - w / 2, y, w, h, { rx: 9, fill: o.on ? 'var(--accent)' : o.fill || 'var(--panel)', fo: o.on ? 0.28 : 1, stroke: o.on ? 'var(--accent)' : o.stroke || 'var(--line)', sw: o.on ? 3 : 1.8, dash: o.dash || '', op: o.pale ? 0.45 : 1 }) + T(x, y + h / 2 + 5, txt, { m: 1, fs: o.fs || 12.5, g: o.on ? 1 : 0, op: o.pale ? 0.5 : 1, max: w - 8 });

  function dessiner(k, v) {
    const C = D.cas[v], err = !!C.erreur;
    const on = k === 0 ? null : k === 1 ? [1, 2] : k === 2 ? (err ? [2, 3] : [2]) : err ? [3, 4, 5] : [5];
    let s = code(8, 8, 464, D.code, { fs: 12.5, lh: 20, on }).svg;
    const yA = 164, yB = 206, yC = 280, yE = 346, yR = 404;
    const okOn = k >= 2 && !err, erOn = k >= 2 && err, pale = (b) => k >= 2 && b;
    s += boite(CX, yA, 250, 28, `lire(${rp(C.entree)})`, { on: k === 1 || k === 0 && false, fill: 'var(--panel)' });
    s += boite(CX, yB, 250, 30, `try : x = float(${rp(C.entree)})`, { on: k === 1 });
    s += A([[CX, yA + 28], [CX, yB - 2]], { c: 'var(--muted)', sw: 2 });
    // deux sorties possibles
    s += A([[CX - 60, yB + 30], [120, yC - 2]], { c: okOn ? 'var(--ok)' : 'var(--line)', sw: okOn ? 3 : 2, dash: k >= 2 && !okOn ? '5 4' : '' }) + A([[CX + 60, yB + 30], [360, yC - 2]], { c: erOn ? 'var(--bad)' : 'var(--line)', sw: erOn ? 3 : 2, dash: k >= 2 && !erOn ? '5 4' : '' });
    s += T(118, yB + 50, '✓ aucune erreur', { a: 'end', fs: 12.5, g: 1, f: 'var(--ok)', op: pale(err) ? 0.45 : 1, max: 110 }) + T(364, yB + 50, '✗ ValueError', { a: 'start', fs: 12.5, g: 1, f: 'var(--bad)', op: pale(!err) ? 0.45 : 1, max: 110 });
    s += boite(120, yC, 190, 34, err ? 'x = le nombre lu' : `x = ${C.retour_repr}`, { on: okOn, pale: pale(err), stroke: 'var(--ok)' });
    s += boite(360, yC, 190, 34, 'except : x = None', { on: erOn, pale: pale(!err), stroke: 'var(--bad)' });
    s += A([[120, yC + 34], [CX - 40, yE - 2]], { c: 'var(--muted)', sw: 2, op: pale(err) ? 0.4 : 1 }) + A([[360, yC + 34], [CX + 40, yE - 2]], { c: 'var(--muted)', sw: 2, op: pale(!err) ? 0.4 : 1 });
    s += boite(CX, yE, 150, 30, 'return x', { on: k === 3 });
    if (k === 2 && err) s += R(8, yR - 22, 464, 44, { rx: 8, fill: 'var(--bad-soft)', stroke: 'var(--bad)', sw: 2 }) + T(18, yR - 6, 'Python lève :', { a: 'start', g: 1, fs: 12.5, f: 'var(--bad)' }) + T(18, yR + 13, C.erreur, { a: 'start', m: 1, fs: 12, max: 440 });
    if (k === 3) s += chip(CX, yR, `lire(${rp(C.entree)}) renvoie ${C.retour_repr}`, { fs: 14, w: 330, m: 1, fill: err ? 'var(--warn-soft)' : 'var(--ok-soft)', stroke: err ? 'var(--warn)' : 'var(--ok)' });
    return s;
  }

  const S = {
    id: 'S24', nom: 'try-except', titre: 'try / except : attraper une erreur au lieu de planter', piste: 'Python', vb: [480, 450],
    objectif: "Suivre le chemin que prend Python dans un try / except : on essaie l'opération ; si elle réussit, le bloc except est ignoré ; si elle lève l'erreur nommée, Python saute directement dans except. Voir le vrai message d'erreur et la valeur renvoyée dans chaque cas. Leçon : « Erreurs : try et except ».",
    sources: [],
    variantes: { titre: 'Entrée', options: [{ id: 'ok', label: 'lire("12.5")' }, { id: 'texte', label: 'lire("abc")' }, { id: 'vide', label: 'lire("")' }] },
    etapes: (v) => {
      const C = D.cas[v];
      return [
        { titre: 'Une fonction qui se protège', texte: `lire(texte) transforme un texte en nombre avec float(). Sans protection, un texte comme « abc » arrêterait tout le programme. Le bloc try dit : « essaie » ; le bloc except dit quoi faire si l'erreur ValueError se produit. On l'appelle ici avec ${rp(C.entree)}.`, alt: `Le code de la fonction lire et, en dessous, un schéma : l'appel lire(${rp(C.entree)}), le bloc try, deux sorties possibles (aucune erreur ou ValueError) qui rejoignent return x.` },
        { titre: 'try : on essaie', texte: `Python exécute le contenu du try, ligne par ligne : x = float(${rp(C.entree)}). Tant qu'aucune erreur ne se produit, il continue normalement.`, alt: `La ligne x = float(${rp(C.entree)}) est surlignée dans le code et dans le schéma.` },
        { titre: C.erreur ? "Une erreur : on saute dans except" : 'Pas d\'erreur : except est ignoré', texte: C.erreur ? `float(${rp(C.entree)}) lève une ValueError (le message exact est affiché). Python abandonne le reste du try et saute dans le bloc except, qui correspond à ce type d'erreur : x vaut None.` : `float(${rp(C.entree)}) réussit : x vaut ${C.retour_repr}. Le bloc except est complètement ignoré (flèche en pointillés).`, alt: C.erreur ? `Le message ${C.erreur} apparaît. Le chemin ValueError est surligné : x = None.` : `Le chemin sans erreur est surligné : x = ${C.retour_repr}. Le chemin except est en pointillés.` },
        { titre: 'return : la valeur est renvoyée', texte: `Dans les deux cas, le programme continue après le try / except : return x renvoie ${C.retour_repr}. Le programme n'a pas planté. Toujours nommer l'erreur attendue (ValueError) : un « except » sans nom cacherait aussi tes vraies fautes.`, alt: `lire(${rp(C.entree)}) renvoie ${C.retour_repr}.` },
      ];
    },
    dessiner,
    sql: (v) => `${D.code.join('\n')}\n\nprint(lire(${rp(D.cas[v].entree)}))   # ${D.cas[v].retour_repr}`,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
