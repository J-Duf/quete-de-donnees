// Quête de données — « Écris la commande » : on COMPARE la commande de l'élève à des écritures acceptées, on n'exécute JAMAIS rien.
// Pur et testable : aucun accès à la page. Le navigateur (app.js), le build (outils/commande.mjs) et les tests utilisent le même code.
//   QDDCommande.evaluer(code, spec) → { statut: 'ok' | 'incertain' | 'vide', messages: [{ genre, texte }] }
//   QDDCommande.normaliser(code, piste, options) → { canon, tokens, erreur }
// Règles :
//  - « ok » seulement si la commande, une fois normalisée, est identique à UNE des écritures acceptées (chacune est exécutée au build :
//    le build s'arrête si l'une ne donne pas la sortie attendue). Tout le reste est « incertain » (affiché « non reconnu ») : JAMAIS « faux ».
//  - Normalisation R : espaces, retours à la ligne, commentaires, ' ou ", %>% = |>, x |> f(y) = f(x, y), T/F = TRUE/FALSE, = ou <- pour une affectation,
//    pkg::f = f, library() ignoré, ordre des arguments NOMMÉS seulement pour les fonctions où il est sans effet (liste ORDRE_LIBRE + spec.ordreLibre).
//  - Normalisation SQL : espaces, casse des mots-clés et des noms, guillemets des noms, != = <>, INNER JOIN = JOIN, ASC par défaut, AS facultatif, ; final,
//    alias de table (si la table n'apparaît qu'une fois), préfixe de table inutile sans JOIN, ordre des conditions d'un WHERE en AND seulement.
(function (g) {
  'use strict';
  const MOTS_SQL = new Set('SELECT FROM WHERE GROUP BY ORDER HAVING LIMIT OFFSET JOIN INNER LEFT RIGHT FULL OUTER CROSS NATURAL ON USING AS AND OR NOT IN IS NULL LIKE GLOB BETWEEN EXISTS DISTINCT UNION ALL INTERSECT EXCEPT CASE WHEN THEN ELSE END ASC DESC INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE VIEW INDEX DROP ALTER PRIMARY KEY REFERENCES DEFAULT UNIQUE OVER PARTITION WITH CAST COLLATE TRUE FALSE'.split(' '));
  const FIN_WHERE = new Set(['GROUP', 'ORDER', 'HAVING', 'LIMIT', 'UNION', 'INTERSECT', 'EXCEPT', ';']);
  const ORDRE_LIBRE = new Set('read.csv read.csv2 read.table read_csv read_csv2 read_delim read_excel seq rep round signif mean median sd var sum min max quantile cor aes labs theme geom_point geom_line geom_col geom_bar geom_histogram geom_boxplot geom_smooth geom_density plot hist boxplot barplot t.test head tail'.split(' '));
  const OPS3 = ['<<-', ':::', '%>%'], OPS2 = ['|>', '<-', '->', '<=', '>=', '==', '!=', '<>', '&&', '||', '::', '||'];

  // ---------- 1. découpage en jetons ----------
  function jetons(src, piste) {
    const out = [], n = src.length, sql = piste === 'sql'; let i = 0;
    while (i < n) {
      const c = src[i];
      if (c === '\n') { out.push({ t: 'nl', v: '\n' }); i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (!sql && c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
      if (sql && c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') i++; continue; }
      if (sql && c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
      if (c === "'" || c === '"' || c === '`' || (sql && c === '[')) {
        const fin = c === '[' ? ']' : c; let j = i + 1, s = '';
        for (; j < n; j++) {
          if (!sql && src[j] === '\\' && c !== '`') { s += src[j] + (src[j + 1] || ''); j++; continue; }
          if (src[j] === fin) { if (sql && c !== '[' && src[j + 1] === fin) { s += fin; j++; continue; } break; }
          s += src[j];
        }
        if (j >= n) return { erreur: c === '[' ? 'un crochet [ n\'est pas refermé' : `un guillemet ${c} n'est pas refermé` };
        out.push({ t: c === "'" || (c === '"' && !sql) ? 'str' : 'qid', v: s, q: c }); i = j + 1; continue;
      }
      const num = src.slice(i).match(/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?L?/);
      if (num && (/\d/.test(c) || /\d/.test(src[i + 1] || ''))) { out.push({ t: 'num', v: num[0] }); i += num[0].length; continue; }
      const id = src.slice(i).match(sql ? /^[\p{L}_][\p{L}\p{N}_]*/u : /^[\p{L}_.][\p{L}\p{N}_.]*/u);
      if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
      const pc = !sql && src.slice(i).match(/^%[^%\n]*%/);
      if (pc) { out.push({ t: 'op', v: pc[0] }); i += pc[0].length; continue; }
      const o = OPS3.find((x) => src.startsWith(x, i)) || OPS2.find((x) => src.startsWith(x, i)) || c; out.push({ t: 'op', v: o }); i += o.length;
    }
    return { jetons: out };
  }
  const OUVRANTS = { '(': ')', '[': ']', '{': '}' }, FERMANTS = new Set([')', ']', '}']);
  const estOpBinaire = (t) => t && t.t === 'op' && !OUVRANTS[t.v] && !FERMANTS.has(t.v) && t.v !== ';' && t.v !== '.';

  // ---------- 2. R : instructions, arbre des parenthèses, tube, arguments nommés ----------
  function arbre(toks, piste) {   // renvoie { items } (instructions séparées par ; ou retour à la ligne) ou { erreur }
    const pile = [{ open: null, items: [[]] }], sql = piste === 'sql';
    let prec = null, paren = 0;
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k], haut = pile[pile.length - 1];
      if (t.t === 'nl') {
        const suiv = toks.slice(k + 1).find((x) => x.t !== 'nl');
        const dansParen = pile.some((p) => p.open === '(' || p.open === '[');
        if (!dansParen && prec && !estOpBinaire(prec) && prec.v !== ',' && !OUVRANTS[prec.v] && prec.v !== 'else' && suiv && !(suiv.t === 'id' && suiv.v === 'else') && !(sql && suiv.t === 'id' && /^(FROM|WHERE|GROUP|ORDER|HAVING|LIMIT|JOIN|LEFT|INNER|ON|UNION|AND|OR)$/i.test(suiv.v))) haut.items.push([]), prec = null;
        continue;
      }
      if (t.t === 'op' && OUVRANTS[t.v]) { pile.push({ open: t.v, items: [[]] }); prec = t; continue; }
      if (t.t === 'op' && FERMANTS.has(t.v)) {
        const p = pile.pop(); if (!p.open || OUVRANTS[p.open] !== t.v) return { erreur: p.open ? `une parenthèse « ${p.open} » est refermée par « ${t.v} »` : `un « ${t.v} » est en trop` };
        pile[pile.length - 1].items[pile[pile.length - 1].items.length - 1].push({ g: true, open: p.open, close: t.v, items: p.items }); prec = t; continue;
      }
      if (t.t === 'op' && t.v === ',' && (haut.open === '(' || haut.open === '[')) { haut.items.push([]); prec = t; continue; }
      if (t.t === 'op' && t.v === ';') { if (!haut.open || haut.open === '{') haut.items.push([]); prec = null; continue; }
      haut.items[haut.items.length - 1].push(t); prec = t;
    }
    if (pile.length > 1) return { erreur: `une parenthèse « ${pile[pile.length - 1].open} » n'est pas refermée` };
    return { items: pile[0].items };
  }

  const estId = (x, v) => x && !x.g && x.t === 'id' && (v === undefined || x.v === v);
  const estOp = (x, v) => x && !x.g && x.t === 'op' && x.v === v;
  function valStr(t) {   // valeur canonique d'un jeton (R)
    if (t.t === 'str') { const c = t.q === "'" ? t.v.replace(/\\'/g, "'").replace(/(^|[^\\])"/g, '$1\\"') : t.v; return `"${c}"`; }
    if (t.t === 'qid') return '`' + t.v + '`';
    if (t.t === 'id') return t.v === 'T' ? 'TRUE' : t.v === 'F' ? 'FALSE' : t.v;
    return t.v === '%>%' ? '|>' : t.v;
  }
  function exprR(nodes, libre, instruction) {   // une expression : liste de jetons / groupes ; instruction = vrai en tête d'instruction (là seulement « = » est une affectation)
    // pkg::f → f
    let a = []; for (let k = 0; k < nodes.length; k++) { if (nodes[k + 1] && (estOp(nodes[k + 1], '::') || estOp(nodes[k + 1], ':::')) && nodes[k].t === 'id' && !nodes[k].g) { k += 1; continue; } a.push(nodes[k]); }
    // récursion dans les groupes
    a = a.map((x) => (x.g ? { ...x, items: x.items.map((it) => exprR(it, libre, x.open === '{')) } : x));
    // arguments nommés dans l'ordre alphabétique, seulement pour les fonctions où l'ordre est sans effet
    a = a.map((x, k) => {
      if (!x.g || x.open !== '(' || !estId(a[k - 1])) return x;
      const nom = a[k - 1].v, noms = x.items.map((it) => (it.length >= 3 && estId(it[0]) && estOp(it[1], '=') ? it[0].v : null));
      if (!(ORDRE_LIBRE.has(nom) || libre.has(nom)) || x.items.length < 2 || noms.some((v) => !v)) return x;
      return { ...x, items: x.items.map((it, i) => ({ it, n: noms[i] })).sort((p, q) => (p.n < q.n ? -1 : p.n > q.n ? 1 : 0)).map((p) => p.it) };
    });
    // affectation : « = » ou « <- » après un nom en tête d'instruction ; le tube ne s'applique qu'à la partie droite
    let tete = [], reste = a;
    const ia = a.findIndex((x, k) => estOp(x, '<-') || (instruction && k === 1 && estOp(x, '=') && estId(a[0])));
    if (ia > 0) { tete = [...a.slice(0, ia), { t: 'op', v: '<-' }]; reste = a.slice(ia + 1); }
    reste = tubeR(reste);
    return [...tete, ...reste];
  }
  function tubeR(a) {   // x |> f(y)  →  f(x, y)  (seulement si chaque étape est un appel de fonction simple, sans « . » à la magrittr)
    const marq = (x) => estOp(x, '|>') || estOp(x, '%>%');
    if (!a.some(marq)) return a;
    const segs = [[]]; for (const x of a) { if (marq(x)) segs.push([]); else segs[segs.length - 1].push(x); }
    if (segs.some((s) => !s.length)) return a.map((x) => (marq(x) ? { t: 'op', v: '|>' } : x));
    let acc = segs[0];
    for (const s of segs.slice(1)) {
      const g = s[s.length - 1];
      if (!(s.length === 2 && estId(s[0]) && g && g.g && g.open === '(') || g.items.some((it) => it.length === 1 && estId(it[0], '.'))) return a.map((x) => (marq(x) ? { t: 'op', v: '|>' } : x));
      const vide = g.items.length === 1 && !g.items[0].length;
      acc = [s[0], { g: true, open: '(', close: ')', items: [acc, ...(vide ? [] : g.items)] }];
    }
    return acc;
  }
  function aplatirR(nodes) {   // liste de jetons (textes) ; les groupes redonnent leurs parenthèses et leurs virgules
    return nodes.flatMap((x) => (x.g ? [x.open, ...x.items.flatMap((it, k) => [...(k ? [x.open === '{' ? ';' : ','] : []), ...aplatirR(it)]), x.close] : [valStr(x)]));
  }
  function normaliserR(src, libre) {
    const j = jetons(src, 'r'); if (j.erreur) return { erreur: j.erreur };
    const t = arbre(j.jetons, 'r'); if (t.erreur) return { erreur: t.erreur };
    const instr = t.items.filter((it) => it.length).filter((it) => !(estId(it[0]) && /^(library|require|suppressPackageStartupMessages)$/.test(it[0].v) && it[1] && it[1].g)).map((it) => aplatirR(exprR(it, libre, true)));
    return { tokens: instr.flat(), canon: instr.map((a) => a.join(' ')).join(' ; ') };
  }

  // ---------- 3. SQL ----------
  function normaliserSQL(src) {
    const j = jetons(src, 'sql'); if (j.erreur) return { erreur: j.erreur };
    let toks = j.jetons.filter((t) => t.t !== 'nl').map((t) => {
      if (t.t === 'str') return { t: 'str', v: `'${t.v.replace(/'/g, "''")}'` };
      if (t.t === 'qid') return { t: 'id', v: t.v.toLowerCase() };
      if (t.t === 'id') return { t: 'id', v: MOTS_SQL.has(t.v.toUpperCase()) ? t.v.toUpperCase() : t.v.toLowerCase(), mot: MOTS_SQL.has(t.v.toUpperCase()) };
      if (t.t === 'op' && t.v === '!=') return { t: 'op', v: '<>' };
      return t;
    });
    // parenthèses équilibrées ?
    let d = 0; for (const t of toks) { if (t.t === 'op' && t.v === '(') d++; if (t.t === 'op' && t.v === ')') d--; if (d < 0) return { erreur: 'une parenthèse fermante « ) » est en trop' }; } if (d > 0) return { erreur: 'une parenthèse « ( » n\'est pas refermée' };
    // mots facultatifs ou équivalents
    const sortie = [], pile = [];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k], av = toks[k - 1], ap = toks[k + 1];
      if (t.v === '(' && t.t === 'op') pile.push(av && av.v); if (t.v === ')' && t.t === 'op') pile.pop();
      if (t.mot && t.v === 'INNER') continue;
      if (t.mot && t.v === 'OUTER') continue;
      if (t.mot && t.v === 'ASC' && !(av && av.v === 'BY')) continue;
      if (t.mot && t.v === 'AS' && pile[pile.length - 1] !== 'CAST') continue;
      sortie.push(t);
    }
    toks = sortie; while (toks.length && toks[toks.length - 1].v === ';') toks.pop();
    // alias de table : FROM t a / JOIN t AS a  →  on remplace a par t si t n'apparaît qu'une fois
    const tables = [], alias = {};
    for (let k = 0; k < toks.length; k++) if (toks[k].mot && (toks[k].v === 'FROM' || toks[k].v === 'JOIN') && toks[k + 1] && toks[k + 1].t === 'id' && !toks[k + 1].mot) { tables.push(toks[k + 1].v); const a = toks[k + 2]; if (a && a.t === 'id' && !a.mot && !(toks[k + 2].v === 'ON')) alias[a.v] = toks[k + 1].v; }
    const unique = (tb) => tables.filter((x) => x === tb).length === 1;
    const aliasOk = Object.fromEntries(Object.entries(alias).filter(([, tb]) => unique(tb)));
    const sansJoin = !toks.some((t) => t.mot && t.v === 'JOIN') && tables.length === 1;
    const fin = [];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.t === 'id' && !t.mot && aliasOk[t.v] !== undefined && toks[k - 1] && toks[k - 1].t === 'id' && toks[k - 2] && toks[k - 2].mot && (toks[k - 2].v === 'FROM' || toks[k - 2].v === 'JOIN')) continue;   // l'alias lui-même
      if (t.t === 'id' && toks[k + 1] && toks[k + 1].v === '.' && (aliasOk[t.v] !== undefined || (sansJoin && t.v === tables[0]))) { if (sansJoin) { k++; continue; } fin.push({ t: 'id', v: aliasOk[t.v] }); continue; }
      fin.push(t);
    }
    toks = fin;
    // WHERE a AND b : l'ordre des conditions ne change rien (sauf avec OR, BETWEEN ou parenthèses)
    const iw = toks.findIndex((t) => t.mot && t.v === 'WHERE');
    if (iw >= 0) {
      let fw = toks.findIndex((t, k) => k > iw && ((t.mot && FIN_WHERE.has(t.v)) || t.v === ';')); if (fw < 0) fw = toks.length;
      const cond = toks.slice(iw + 1, fw);
      if (!cond.some((t) => (t.mot && (t.v === 'OR' || t.v === 'BETWEEN')) || t.v === '(' || t.v === ')')) {
        const parts = [[]]; for (const t of cond) { if (t.mot && t.v === 'AND') parts.push([]); else parts[parts.length - 1].push(t); }
        const tri = parts.map((p) => p.map((t) => t.v).join(' ')).sort();
        toks = [...toks.slice(0, iw + 1), ...tri.flatMap((s, i) => [...(i ? [{ t: 'id', v: 'AND', mot: true }] : []), { t: 'id', v: s }]), ...toks.slice(fw)];
      }
    }
    const tokens = toks.map((t) => t.v).flatMap((s) => (s.includes(' ') && !s.startsWith("'") ? s.split(' ') : [s]));
    return { tokens, canon: toks.map((t) => t.v).join(' ') };
  }

  function normaliser(code, piste, options = {}) {
    const libre = new Set(options.ordreLibre || []);
    return piste === 'sql' ? normaliserSQL(String(code)) : normaliserR(String(code), libre);
  }

  // ---------- 4. évaluation ----------
  const contient = (tokens, terme, sql) => {
    const mots = String(terme).trim().split(/\s+/).map((m) => (sql ? m.toLowerCase() : m)), T = sql ? tokens.map((t) => t.toLowerCase()) : tokens;
    return T.some((_, k) => mots.every((m, i) => T[k + i] === m || (!sql && (T[k + i] === `"${m}"` || T[k + i] === '`' + m + '`'))));
  };
  function evaluer(code, spec) {
    const piste = spec.piste === 'sql' ? 'sql' : 'r', sql = piste === 'sql', msgs = [], libre = spec.ordreLibre || [];
    if (!String(code || '').trim()) return { statut: 'vide', messages: [{ genre: 'info', texte: 'Écris d\'abord ta commande.' }] };
    const a = normaliser(code, piste, { ordreLibre: libre });
    if (a.erreur) return { statut: 'incertain', messages: [{ genre: 'syntaxe', texte: `Je n'arrive pas à lire ta commande : ${a.erreur}.` }] };
    if ((spec.acceptees || []).some((x) => { const b = normaliser(x, piste, { ordreLibre: libre }); return !b.erreur && b.canon === a.canon; })) return { statut: 'ok', messages: [] };
    for (const t of spec.exige || []) if (!contient(a.tokens, t, sql)) msgs.push({ genre: 'manque', texte: sql ? `Il manque « ${t} » dans ta requête.` : `Je ne vois pas « ${t} » dans ta commande : la consigne en a besoin.` });
    for (const t of spec.colonnes || []) if (!contient(a.tokens, t, sql)) msgs.push({ genre: 'manque', texte: `Je ne vois pas la colonne « ${t} » dans ta ${sql ? 'requête' : 'commande'}.` });
    for (const t of spec.clauses || []) if (!contient(a.tokens, t, sql)) msgs.push({ genre: 'manque', texte: `Il manque « ${t} ».` });
    for (const t of spec.interdit || []) if (contient(a.tokens, t, sql)) msgs.push({ genre: 'interdit', texte: `Ici, on n'utilise pas « ${t} » (relis la consigne).` });
    for (const r of spec.retours || []) { try { if (new RegExp(r.motif, 'i').test(String(code)) && !msgs.some((m) => m.texte === r.message)) msgs.push({ genre: 'retour', texte: r.message }); } catch { /* motif invalide : refusé au build */ } }
    return { statut: 'incertain', messages: msgs };
  }
  g.QDDCommande = { normaliser, evaluer, jetons };
})(typeof window !== 'undefined' ? window : globalThis);
