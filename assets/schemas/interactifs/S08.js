// S08 — Le cycle d'un projet d'analyse : importer → nettoyer → explorer → modéliser → communiquer, avec les scripts et les dossiers.
// Schéma conceptuel (pas de données) : les fonctions R citées ont été vérifiées avec exists() (voir verifs).
(function (g) {
  const L = g.QDD_LIB, { T, R, A, chip } = L;
  const ST = [
    { n: 'Importer', f: '01-importer.R', fn: 'read.csv()', lit: 'brut', ecrit: null },
    { n: 'Nettoyer', f: '02-nettoyer.R', fn: 'na.omit(), write.csv()', lit: 'brut', ecrit: 'propre' },
    { n: 'Explorer', f: '03-explorer.R', fn: 'summary(), graphiques', lit: 'propre', ecrit: 'resultats' },
    { n: 'Modéliser', f: '04-modeliser.R', fn: 'lm(), saveRDS()', lit: 'propre', ecrit: 'resultats' },
    { n: 'Communiquer', f: '05-communiquer.R', fn: 'ggsave(), tableaux', lit: 'resultats', ecrit: null },
  ];
  const DOS = { brut: { y: 48, n: 'donnees/brut/', d: ['fichiers reçus,', 'jamais modifiés'] }, propre: { y: 196, n: 'donnees/propre/', d: ['fichiers nettoyés', 'par ton code'] }, resultats: { y: 344, n: 'resultats/', d: ['figures, tableaux,', 'modèles'] } };
  const XC = 12, WC = 214, HC = 72, PAS = 86, Y0 = 36, XD = 296, WD = 176, HD = 66;
  const cy = (i) => Y0 + i * PAS + HC / 2;
  function dessiner(k) {
    let s = ''; const cur = k - 1;   // k = 0 : vue d'ensemble
    Object.entries(DOS).forEach(([id, d]) => {
      const on = k === 0 || ST[cur].lit === id || ST[cur].ecrit === id;
      s += `<g opacity="${on ? 1 : 0.4}">` + R(XD, d.y, WD, HD, { fill: 'var(--panel)', stroke: 'var(--ok)', sw: on && k ? 3 : 2, rx: 10 }) + T(XD + 12, d.y + 26, d.n, { a: 'start', m: 1, g: 1, fs: 13, max: WD - 16 }) + L.lignes(XD + 12, d.y + 43, d.d, { a: 'start', fs: 12, lh: 15, f: 'var(--muted)', max: WD - 16 }) + '</g>';
    });
    ST.forEach((st, i) => {
      const on = k === 0 || i === cur, y = Y0 + i * PAS;
      s += `<g opacity="${on ? 1 : 0.45}">` + R(XC, y, WC, HC, { fill: on && k ? 'var(--accent-soft)' : 'var(--panel)', stroke: 'var(--accent)', sw: on && k ? 3 : 2, rx: 10 });
      s += `<circle cx="${XC + 22}" cy="${y + 22}" r="13" fill="var(--accent)"/>` + T(XC + 22, y + 27, i + 1, { g: 1, fs: 14, f: 'var(--accent-ink)' });
      s += T(XC + 44, y + 27, st.n, { a: 'start', g: 1, fs: 15, max: WC - 52 }) + T(XC + 12, y + 47, st.f, { a: 'start', m: 1, fs: 12.5, g: 1, max: WC - 16 }) + T(XC + 12, y + 64, st.fn, { a: 'start', m: 1, fs: 12, f: 'var(--muted)', max: WC - 16 }) + '</g>';
      if (i < 4) s += A([[XC + WC / 2, y + HC + 1], [XC + WC / 2, y + PAS - 1]], { c: 'var(--muted)', sw: 2, h: 7, op: on ? 1 : 0.45 });
    });
    // flèches scripts ↔ dossiers : trait plein = écrit, pointillés = lit
    const liens = []; ST.forEach((st, i) => { if (st.lit) liens.push({ i, id: st.lit, ecrit: false }); if (st.ecrit) liens.push({ i, id: st.ecrit, ecrit: true }); });
    liens.forEach((l, n) => {
      const mem = liens.filter((x) => x.id === l.id), j = mem.indexOf(l), d = DOS[l.id], y1 = cy(l.i) + (l.ecrit ? 8 : -8), y2 = d.y + HD / 2 + (j - (mem.length - 1) / 2) * 14, xm = XC + WC + 14 + n * 7, on = k === 0 || l.i === cur, plein = on && k > 0;
      s += A(l.ecrit ? [[XC + WC + 2, y1], [xm, y1], [xm, y2], [XD - 3, y2]] : [[XD - 3, y2], [xm, y2], [xm, y1], [XC + WC + 3, y1]], { c: l.ecrit ? 'var(--accent)' : 'var(--ok)', sw: plein ? 3 : 2, dash: l.ecrit ? '' : '6 4', h: 9, op: plein ? 1 : 0.5 });
    });
    if (k === 0 || cur === 2 || cur === 3) s += A([[XC + 2, cy(2) + 12], [XC - 6, cy(2) + 12], [XC - 6, cy(1)], [XC + 2, cy(1)]], { c: 'var(--warn)', sw: 2.5, dash: '5 4', h: 8, op: k === 0 || cur === 2 ? 1 : 0.5 });
    s += T(XD, 470, '── écrit', { a: 'start', fs: 12.5, g: 1, f: 'var(--accent)' }) + T(XD + 70, 470, '- - lit', { a: 'start', fs: 12.5, g: 1, f: 'var(--ok)' }) + T(XD + 120, 470, '⟲ retour', { a: 'start', fs: 12.5, g: 1, f: 'var(--warn)' });
    return s;
  }
  const S = {
    id: 'S08', nom: 'cycle-projet-analyse', titre: "Le cycle d'un projet d'analyse", piste: 'R', vb: [480, 482],
    objectif: "Voir un projet d'analyse comme cinq étapes enchaînées (importer, nettoyer, explorer, modéliser, communiquer), chacune dans son script numéroté, qui lit et écrit dans des dossiers précis : le fichier brut n'est jamais modifié, tout le reste se refait en relançant les scripts.",
    sources: [{ nom: "Pour aller plus loin : la présentation du cycle d'une analyse de données dans R for Data Science (Wickham et Grolemund)", url: 'https://r4ds.hadley.nz/', licence: "CC BY-NC-ND (d'après REGLES-SESSIONS.md ; non revérifiée en ligne dans cette session) : ni texte, ni figure, ni exemple repris", usage: 'simple renvoi ; schéma, noms de scripts et dossiers sont les nôtres' }],
    etapes: [
      { titre: 'Cinq étapes, cinq scripts, trois dossiers', texte: "Un projet propre = un script par étape, numéroté pour garder l'ordre, et trois dossiers : le brut (jamais modifié), le propre (produit par ton code) et les résultats. On peut tout refaire en relançant les scripts dans l'ordre.", alt: "Cinq cartes empilées : 1 Importer (01-importer.R), 2 Nettoyer (02-nettoyer.R), 3 Explorer (03-explorer.R), 4 Modéliser (04-modeliser.R), 5 Communiquer (05-communiquer.R), reliées par des flèches vers le bas. À droite, trois dossiers : donnees/brut, donnees/propre et resultats. Des traits pleins (écrit) et pointillés (lit) relient scripts et dossiers ; une flèche pointillée orange revient d'Explorer vers Nettoyer." },
      { titre: '1 · Importer', texte: "01-importer.R lit le fichier reçu dans donnees/brut/ avec read.csv() et le met dans un objet R. Il ne modifie jamais le fichier : c'est ta preuve de ce que tu as reçu.", alt: "La carte Importer est surlignée. Une flèche pointillée la relie au dossier donnees/brut : le script lit ce dossier." },
      { titre: '2 · Nettoyer', texte: "02-nettoyer.R corrige ce qui doit l'être (types, valeurs manquantes avec na.omit() ou un filtre) et écrit le résultat dans donnees/propre/ avec write.csv(). Le brut reste intact : on peut refaire le nettoyage autrement.", alt: "La carte Nettoyer est surlignée. Elle lit le dossier donnees/brut (pointillés) et écrit dans donnees/propre (trait plein)." },
      { titre: '3 · Explorer', texte: "03-explorer.R lit le propre, calcule des résumés avec summary() et trace des graphiques d'exploration vers resultats/. Une surprise (valeur aberrante, erreur de saisie) renvoie à l'étape 2 : la flèche orange.", alt: "La carte Explorer est surlignée. Elle lit donnees/propre, écrit dans resultats. Une flèche pointillée orange revient d'Explorer vers Nettoyer." },
      { titre: '4 · Modéliser', texte: "04-modeliser.R lit le propre, ajuste un modèle (par exemple lm()) et le range dans resultats/ avec saveRDS(), pour ne pas le recalculer à chaque fois.", alt: "La carte Modéliser est surlignée. Elle lit donnees/propre et écrit dans resultats." },
      { titre: '5 · Communiquer', texte: "05-communiquer.R ne lit que les résultats : il met en forme les figures finales (ggsave()) et les tableaux du rapport. Rien ici ne recalcule l'analyse.", alt: "La carte Communiquer est surlignée. Elle lit le dossier resultats (pointillés) et n'écrit dans aucun des trois dossiers." },
    ],
    dessiner,
  };
  (g.QDD_SCHEMAS = g.QDD_SCHEMAS || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
