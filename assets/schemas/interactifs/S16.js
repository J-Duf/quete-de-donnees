// S16 — Arbre de décision : quel test statistique ? Questions successives ; chaque test conseillé a été exécuté dans R (donnees.json) ; avertissement « petits effectifs » chiffré par R.
// Idée seulement (arbre « comparer / associer… » vu dans l'Inbox) : questions, textes, mise en page et exemples sont les nôtres.
(function (g) {
  const L = g.QDD_LIB, D = g.QDD_DONNEES.S16, { T, R, A, code, chip } = L;
  const TEST = Object.fromEntries(D.tests.map((t) => [t.id, t])), n3 = D.n3, sim = n3.sim;
  const pc = (x) => Math.round(100 * x) + ' %';
  const fp = (p) => (p < 0.0001 ? p.toExponential(1).replace('e', ' e') : p.toFixed(4).replace(/0+$/, '').replace(/\.$/, ''));
  const Q = {
    but: { q: 'Que veux-tu faire ?', rep: ['Comparer des groupes', 'Chercher un lien entre deux variables'] },
    type: { q: 'Que mesures-tu ?', rep: ['Des nombres (concentration, masse…)', 'Des catégories (oui/non, matrice…)'] },
    nb: { q: 'Combien de groupes compares-tu ?', rep: ['2 groupes', '3 groupes ou plus'] },
    app: { q: 'Les mesures sont-elles indépendantes ou appariées ?', rep: ['Indépendantes (individus différents)', 'Appariées (mêmes individus mesurés 2 fois)'] },
    loi: { q: 'Les données ont-elles une forme de cloche, sans valeur extrême ?', rep: ['Oui, à peu près en cloche', 'Non : asymétriques ou valeurs extrêmes'] },
    att: { q: 'Les effectifs attendus sont-ils tous au moins 5 ?', rep: ['Oui', 'Non (petits effectifs)'] },
  };
  const CHEMIN = {   // test → [[question, indice de la réponse choisie], …]
    A: [['but', 0], ['type', 0], ['nb', 0], ['app', 0], ['loi', 0]], B: [['but', 0], ['type', 0], ['nb', 0], ['app', 0], ['loi', 1]],
    C: [['but', 0], ['type', 0], ['nb', 0], ['app', 1], ['loi', 0]], D: [['but', 0], ['type', 0], ['nb', 0], ['app', 1], ['loi', 1]],
    E: [['but', 0], ['type', 0], ['nb', 1], ['app', 0], ['loi', 0]], F: [['but', 0], ['type', 0], ['nb', 1], ['app', 0], ['loi', 1]],
    G: [['but', 1], ['type', 0], ['loi', 0]], H: [['but', 1], ['type', 0], ['loi', 1]],
    I: [['but', 1], ['type', 1], ['att', 0]], J: [['but', 1], ['type', 1], ['att', 1]],
  };
  const COURT = { but: ['Comparer', 'Lien'], type: ['Nombres', 'Catégories'], nb: ['2 groupes', '3 groupes ou +'], app: ['Indépendantes', 'Appariées'], loi: ['En cloche', 'Asymétriques'], att: ['Attendus ≥ 5', 'Attendus < 5'] };
  const NOM_COURT = { A: 'Welch', B: 'M-Whitney', C: 't apparié', D: 'Wilcoxon', E: 'ANOVA', F: 'K-Wallis', G: 'Pearson', H: 'Spearman', I: 'χ²', J: 'Fisher' };
  const wrap = (s, n) => { const out = []; let cur = ''; s.split(' ').forEach((w) => { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; };

  // avertissement chiffré « petits effectifs » propre à chaque test (valeurs calculées par R)
  const PETIT = {
    A: [`À n = 3 par groupe, le t de Welch existe mais un écart de 2 écarts-types n'est détecté que dans ${pc(sim.welch_puissance_n3_d2)} des cas (${pc(sim.welch_puissance_n10_d2)} à n = 10).`],
    B: [`À n = 3 contre 3, la p minimale est ${n3.wilcox_p_min.toFixed(2)} (${n3.wilcox_arrangements} répartitions possibles) : impossible d'atteindre 0,05, quelles que soient les valeurs.`],
    C: [`À n = 3 paires, le t apparié reste possible mais très peu puissant ; la normalité des différences ne peut pas se vérifier.`],
    D: [`À n = 3 paires, la p minimale est ${n3.wilcox_apparie_p_min.toFixed(2)} : impossible d'atteindre 0,05.`],
    E: [`À n = 3 par groupe, l'ANOVA est possible mais ses hypothèses (normalité, variances égales) ne se vérifient pas.`],
    F: [`À 3 groupes de 3, R donne p ≥ ${n3.kw_p_chi2.toFixed(3)} par approximation du χ² ; la p exacte minimale serait ${n3.kw_p_exact_min.toFixed(4)}. L'écart montre que cette approximation n'est pas fiable à cette taille.`],
    G: [`À n = 3, une corrélation n'a aucun sens statistique (trop peu de points).`], H: [`À n = 3, une corrélation de rang ne prend que quelques valeurs : à éviter.`],
    I: [`Avec de petits effectifs attendus, le χ² n'est plus fiable : voir Fisher.`], J: [`Fisher convient aux petits effectifs.`],
  };

  function dessiner(k, v) {
    const ch = CHEMIN[v], nq = ch.length, t = TEST[v]; let s = '';
    // fil d'Ariane : réponses déjà données
    let x = 14, y = 8;
    ch.slice(0, Math.min(k, nq)).forEach(([q, r]) => { const lab = COURT[q][r], w = L.tw(lab, 12.5, 0, 1) + 22; if (x + w > 466) { x = 14; y += 30; } s += chip(x + w / 2, y + 14, lab, { w, h: 24, fs: 12.5 }); x += w + 6; });
    const yq = y + 40;
    if (k < nq) {
      const [q, r] = ch[k], d = Q[q];
      s += R(14, yq, 452, 74, { rx: 12, fill: 'var(--accent-soft)', stroke: 'var(--accent)', sw: 2.5 }) + T(26, yq + 18, `Question ${k + 1} sur ${nq}`, { a: 'start', fs: 12, g: 1, f: 'var(--muted)' }) + L.lignes(26, yq + 40, wrap(d.q, 46), { a: 'start', g: 1, fs: 16, lh: 21, max: 430 });
      d.rep.forEach((rep, i) => {
        const yy = yq + 92 + i * 66, pris = i === r;
        s += R(14, yy, 452, 56, { rx: 12, fill: pris ? 'var(--ok-soft)' : 'var(--panel)', stroke: pris ? 'var(--ok)' : 'var(--line)', sw: pris ? 3 : 1.8, dash: pris ? '' : '6 4' });
        s += T(32, yy + 33, (pris ? '✓ ' : '') + rep, { a: 'start', fs: 14.5, g: pris, f: pris ? 'var(--ink)' : 'var(--muted)', max: 400 });
        s += T(458, yy + 33, pris ? 'réponse suivie' : 'autre branche', { a: 'end', fs: 12, f: pris ? 'var(--ok)' : 'var(--muted)', g: pris });
      });
      // tests encore possibles : la carte de l'arbre se resserre à chaque réponse
      const ok = Object.keys(CHEMIN).filter((id) => CHEMIN[id].slice(0, k).every(([qq, rr], i) => rr === ch[i][1] && qq === ch[i][0]));
      s += T(14, yq + 92 + 2 * 66 + 26, `Tests encore possibles : ${ok.length} sur 10`, { a: 'start', g: 1, fs: 13, max: 452 });
      Object.keys(CHEMIN).forEach((id, i) => { const on = ok.includes(id), cx = 14 + (i % 5) * 91 + 44, cy = yq + 92 + 2 * 66 + 52 + Math.floor(i / 5) * 32; s += chip(cx, cy, `${id} ${NOM_COURT[id]}`, { w: 88, h: 26, fs: 12, g: on ? 1 : 0, fill: on ? 'var(--accent-soft)' : 'var(--panel)', stroke: on ? 'var(--accent)' : 'var(--line)', dash: on ? '' : '4 3', f: on ? 'var(--ink)' : 'var(--muted)', op: on ? 1 : 0.7 }); });
    } else {   // résultat : le test, son code R et le vrai résultat de R
      s += R(14, yq, 452, 64, { rx: 12, fill: 'var(--ok-soft)', stroke: 'var(--ok)', sw: 3 }) + T(26, yq + 20, 'Test conseillé', { a: 'start', fs: 12, g: 1, f: 'var(--muted)' }) + T(26, yq + 48, t.nom, { a: 'start', g: 1, fs: 21, max: 430 });
      const c = code(14, yq + 80, 452, [t.code.length > 52 ? t.code.slice(0, t.code.lastIndexOf(',', 52) + 1) : t.code, ...(t.code.length > 52 ? ['  ' + t.code.slice(t.code.lastIndexOf(',', 52) + 2)] : [])], { fs: 12.5, lh: 20 });
      s += c.svg;
      let yy = yq + 80 + c.h + 28;
      s += T(14, yy, 'Exécuté pour de vrai dans R sur le jeu ' + t.jeu + ' :', { a: 'start', g: 1, fs: 13.5, max: 452 }); yy += 22;
      s += L.lignes(14, yy, wrap(t.desc, 62), { a: 'start', fs: 12.5, lh: 17, f: 'var(--muted)', max: 452 }); yy += wrap(t.desc, 62).length * 17 + 8;
      const sn = [].concat(t.statNom || [])[0] || '', nom = /Kruskal/.test(sn) ? 'χ²' : /X-squared/.test(sn) ? 'χ²' : sn;
      s += T(14, yy, `${t.stat != null ? nom + ' = ' + +(+t.stat).toFixed(3) + '     ' : ''}p = ${fp(t.p)}`, { a: 'start', m: 1, g: 1, fs: 15, max: 452 }); yy += 28;
      s += R(14, yy, 452, 64, { rx: 10, fill: 'var(--warn-soft)', stroke: 'var(--warn)', sw: 2, dash: '6 4' }) + T(26, yy + 17, 'Et si tu as n = 3 par groupe ?', { a: 'start', g: 1, fs: 12.5, f: 'var(--warn)' }) + L.lignes(26, yy + 34, wrap(PETIT[v][0], 66).slice(0, 2), { a: 'start', fs: 12, lh: 15, max: 430 });
    }
    return s;
  }
  const S = {
    id: 'S16', nom: 'arbre-tests-statistiques', titre: 'Arbre de décision : quel test statistique ?', piste: 'R', vb: [480, 540], alto: (k, v) => (k < CHEMIN[v].length ? 400 : 470),
    objectif: "Choisir un test en répondant à quelques questions dans l'ordre (que veux-tu faire ? que mesures-tu ? combien de groupes ? indépendants ou appariés ? forme des données ?), arriver au test conseillé avec sa fonction R et un vrai résultat, et savoir ce qui change quand on n'a que 3 mesures par groupe.",
    sources: [{ nom: "Idée : arbre « comparer / associer… » selon le type de données et le nombre de groupes (infographie « Statistical Tests Overview », Instagram @she_explores_data) et méthode « 3 questions » (Statistics Visually), vus dans l'Inbox de Jean (entrées 29c37d7bffb2 et 8d3abfa55374)", url: 'https://www.instagram.com/reel/Dg7x4igTNsb/', licence: 'contenu de tiers, aucune licence réutilisable : images non copiées', usage: 'idée seulement : questions, textes, dessin et exemples sont les nôtres, chaque test a été exécuté dans R' }],
    variantes: { titre: 'Situation', options: [{ id: 'A', label: '2 groupes indép. · cloche' }, { id: 'B', label: '2 groupes indép. · asymétrique' }, { id: 'C', label: 'Appariés · cloche' }, { id: 'D', label: 'Appariés · asymétrique' }, { id: 'E', label: '3 groupes+ · cloche' }, { id: 'F', label: '3 groupes+ · asymétrique' }, { id: 'G', label: 'Lien de 2 nombres · cloche' }, { id: 'H', label: 'Lien de 2 nombres · asymétrique' }, { id: 'I', label: 'Catégories · effectifs ≥ 5' }, { id: 'J', label: 'Catégories · petits effectifs' }] },
    etapes: (v) => {
      const ch = CHEMIN[v], t = TEST[v];
      const POURQUOI = { but: "Comparer des groupes ou chercher un lien : ce n'est pas la même famille de tests.", type: "Des nombres se résument par des moyennes ou des rangs ; des catégories se comptent.", nb: "Deux groupes : un test de Student ou son équivalent sur les rangs. Trois ou plus : ANOVA ou Kruskal-Wallis, jamais plusieurs tests à deux.", app: "Appariées = les mêmes individus mesurés deux fois (avant/après) : on travaille sur les différences.", loi: "En cloche et sans valeur extrême : tests sur les moyennes. Sinon : le jumeau fondé sur les rangs. À n = 3, on ne peut pas vérifier cette forme (Shapiro-Wilk ne rejette l'asymétrie que dans " + pc(sim.shapiro_rejet_exp_n3) + ' des cas contre ' + pc(sim.shapiro_rejet_exp_n30) + ' à n = 30).', att: "Le χ² compare des effectifs observés à des effectifs attendus ; si un effectif attendu est inférieur à 5, R avertit et on préfère Fisher." };
      return ch.map(([q, r], i) => ({ titre: Q[q].q, texte: `Réponse suivie : « ${Q[q].rep[r]} ». ${POURQUOI[q]}`, alt: `Question ${i + 1} sur ${ch.length} : ${Q[q].q} Deux réponses possibles : ${Q[q].rep.join(' ; ')}. La réponse suivie est « ${Q[q].rep[r]} ».` }))
        .concat([{ titre: `Test conseillé : ${t.nom}`, texte: `${t.nom}, avec ${t.fn}. Exécuté dans R sur ${t.desc} : p = ${fp(t.p)}. ${v === 'E' ? 'Si l\'ANOVA est significative, on cherche quels groupes diffèrent avec TukeyHSD() (p ajustées : ' + t.posthoc.paires.map((p, i) => p + ' ' + t.posthoc.p_ajuste[i]).join(', ') + '). ' : ''}${v === 'J' ? 'Pour comparaison, chisq.test() sur la même table avertit : « ' + D.avert_chi2_cyl[0] + ' » (effectifs attendus minimaux : ' + D.attendus_min.J.toFixed(1) + '). ' : ''}Si tu n'as que 3 mesures par groupe : ${PETIT[v][0]}`, alt: `Le test conseillé est ${t.nom}, fonction R ${t.fn}. Résultat réel dans R : p vaut ${fp(t.p)}. Avertissement petits effectifs : ${PETIT[v][0]}` }]);
    },
    dessiner,
    sql: (v, k) => (k >= CHEMIN[v].length ? '# exécuté dans R 4.3.2 — ' + TEST[v].desc + '\n' + TEST[v].code + (v === 'E' ? '\n' + TEST[v].posthoc.code : '') : '# réponds aux questions : le code R apparaît à la dernière étape'),
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
