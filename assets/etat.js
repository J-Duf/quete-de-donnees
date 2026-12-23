// Quête de données — l'ÉTAT de l'apprenant (progression, profil), sans rien d'interface : versionné, migré, validé, fusionné.
// Pur et testable : aucun accès à la page ni au stockage. Le navigateur (app.js) et les tests (tests/migration.test.mjs) utilisent le même code.
//   QDDEtat(cfg, avatarParDefaut) → { VERSION, defaut, charger, migrer, nettoyer, fusionner, exporter, lireExport, xpTotal, xpPiste, niveauDe, seuil, serie, nb, BADGES, badgesGagnes }
// Règles de conservation (la progression ne doit JAMAIS se perdre à cause d'une mise à jour du site) :
//  1. l'état porte « version » ; un état sans version est un état v1 (site publié le 22/12/2026) ; chaque changement de format a une migration écrite à la main ;
//  2. un stockage illisible ou plus récent que ce code n'est JAMAIS écrasé : charger() le dit, app.js garde une copie de secours et prévient ;
//  3. les identifiants (exercices, leçons) sont immuables ; un renommage passe par contenu/commun/alias-ids.json (cfg.alias) et la progression suit ;
//  4. l'XP gagné ne baisse jamais : il est stocké par exercice (g) et par bonus, pas recalculé d'après le contenu ; fusionner() ne garde que le meilleur de chaque côté.
(function (racine) {
  'use strict';
  racine.QDDEtat = function (cfg, avatarParDefaut) {
    const VERSION = 2;
    const RE = { date: /^\d{4}-\d{2}-\d{2}$/, id: /^[\w.:-]{1,90}$/, iso: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/, couleur: /^#[0-9a-fA-F]{6}$/, href: /^\/(?!\/)[\w\-./]*\.html$/, cle: /^[a-z]+:[\w.-]{1,90}$/ };
    const ent = (v, a, b, d = 0) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
    const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, n);   // jamais de HTML dans ce qu'on garde (en plus de l'échappement à l'affichage)
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const dans = (liste, v, d) => (liste.some((x) => (x.id ?? x.c) === v) ? v : d);
    const pistes = Object.keys(cfg.titres);
    const alias = { exercices: obj(obj(cfg.alias).exercices), lecons: obj(obj(cfg.alias).lecons) };

    const defaut = () => ({ version: VERSION, profil: { pseudo: '', avatar: avatarParDefaut(), couleur: '#2457d6', cadre: 'aucun', objectif: 10, createur: false }, ex: {}, bonus: [], jours: [], dernier: {}, recettes: {}, lecons: {}, vu: { niv: 1, nouveautes: '' } });

    // ----- v1 → v2 : l'avatar était un emoji ; il devient un personnage dessiné (le compagnon / l'accessoire le plus proche), les autres choix sont conservés -----
    const EMOJI = [['🦊', { compagnon: 'renard' }], ['🐙', { compagnon: 'pieuvre' }], ['🦉', { compagnon: 'hibou' }], ['🐉', { compagnon: 'dragon' }], ['🦄', { compagnon: 'licorne' }], ['🚀', { compagnon: 'robot' }], ['🧙', { accessoire: 'chapeau' }], ['👑', { accessoire: 'couronne' }]];
    const avatarDepuisEmoji = (s) => { const t = EMOJI.find(([k]) => String(s).startsWith(k)); return t ? { ...avatarParDefaut(), ...t[1] } : avatarParDefaut(); };
    function avatarValide(a) {
      if (typeof a === 'string') return avatarDepuisEmoji(a);
      const P = cfg.personnage, d = avatarParDefaut(), x = obj(a);
      return { humain: dans(P.humains || [{ id: 'homme' }, { id: 'femme' }], x.humain, d.humain || 'homme'), peau: dans(P.peaux, x.peau, d.peau), tete: dans(P.tetes, x.tete, d.tete), cheveux: dans(P.cheveux, x.cheveux, d.cheveux), couleurCheveux: dans(P.couleursCheveux, x.couleurCheveux, d.couleurCheveux), accessoire: dans(P.accessoires, x.accessoire, d.accessoire), compagnon: dans(P.compagnons, x.compagnon, d.compagnon) };
    }

    // ----- identifiants renommés : la progression suit (alias-ids.json) -----
    const idEx = (id) => alias.exercices[id] ?? id, idLecon = (id) => alias.lecons[id] ?? id;
    const meilleurEx = (a, b) => (!a ? b : !b ? a : a.ok !== b.ok ? (a.ok ? a : b) : a.ok && b.ok ? (b.g > a.g ? b : a) : (b.essais > a.essais ? b : a));
    const bonusId = (id) => String(id).replace(/^(lecon|etape):([a-z]+):([\w.-]+)/, (m, t, p, l) => `${t}:${p}:${idLecon(l)}`);

    function nettoyer(brut) {
      const e = obj(brut), pr = obj(e.profil), n = defaut(), P = (p) => (typeof p === 'string' && Object.prototype.hasOwnProperty.call(cfg.titres, p) ? p : '');
      n.profil = { pseudo: txt(pr.pseudo, 24), avatar: avatarValide(pr.avatar), couleur: RE.couleur.test(pr.couleur) ? pr.couleur : n.profil.couleur, cadre: cfg.cadres.some((c) => c.id === pr.cadre) ? pr.cadre : 'aucun', objectif: ent(pr.objectif, 1, 100, 10), createur: false   /* le mode créateur public n'existe plus : un lien ou un fichier qui le réclame est refusé (l'aperçu administrateur a son propre état, assets/admin.js) */ };
      for (const [id0, v] of Object.entries(obj(e.ex)).slice(0, 6000)) {
        if (!RE.id.test(id0) || !v || typeof v !== 'object') continue;
        const id = idEx(id0), neuf = { ok: v.ok === true, essais: ent(v.essais, 0, 1000), indice: v.indice === true, ...(RE.date.test(v.le) ? { le: v.le } : {}), ...(RE.iso.test(v.t) ? { t: v.t } : {}), p: P(v.p), g: ent(v.g, 0, 1000) };
        n.ex[id] = meilleurEx(n.ex[id], neuf);
      }
      // les bonus gardent leurs doublons éventuels (l'XP ne baisse jamais) ; seul un conflit CRÉÉ par un alias (deux ids devenus identiques) est réduit au plus grand
      const parAlias = new Map(); n.bonus = [];
      for (const b of (Array.isArray(e.bonus) ? e.bonus : []).slice(0, 6000)) {
        if (!b || typeof b !== 'object' || !RE.id.test(String(b.id))) continue;
        const nb = { id: bonusId(b.id), p: P(b.p), xp: ent(b.xp, 0, 500), raison: txt(b.raison, 160), t: RE.iso.test(b.t) ? b.t : new Date(0).toISOString() };
        if (nb.id !== String(b.id)) { const a = parAlias.get(nb.id); if (a) { if (nb.xp > a.xp) a.xp = nb.xp; continue; } parAlias.set(nb.id, nb); }
        n.bonus.push(nb);
      }
      n.jours = [...new Set((Array.isArray(e.jours) ? e.jours : []).filter((j) => RE.date.test(j)))].sort().slice(-4000);
      for (const k of [...pistes, '_']) {
        const d = obj(obj(e.dernier)[k]); let href = String(d.href); const m = href.match(/^(.*\/lecons\/)([\w-]+)(\.html)$/); if (m) href = m[1] + idLecon(m[2]) + m[3];
        if (RE.href.test(href) && !href.includes('..')) n.dernier[k] = { href, titre: txt(d.titre, 160), id: typeof d.id === 'string' && RE.id.test(d.id) ? idLecon(d.id) : '', module: txt(d.module, 160), couleur: RE.couleur.test(d.couleur) ? d.couleur : '', etape: ent(d.etape, 0, 300), nb: ent(d.nb, 0, 300), etapeTitre: txt(d.etapeTitre, 160) };
      }
      for (const [k, v] of Object.entries(obj(e.recettes)).slice(0, 500)) if (RE.id.test(k) && v === true) n.recettes[k] = true;
      for (const [k0, v] of Object.entries(obj(e.lecons)).slice(0, 500)) {
        if (!RE.cle.test(k0)) continue;
        const k = k0.replace(/^([a-z]+):(.+)$/, (m, p, l) => `${p}:${idLecon(l)}`), neuf = { etape: ent(obj(v).etape, 0, 300), faites: (Array.isArray(obj(v).faites) ? v.faites : []).filter((x) => RE.id.test(String(x))).map(String).slice(0, 300) }, a = n.lecons[k];
        n.lecons[k] = a ? { etape: Math.max(a.etape, neuf.etape), faites: [...new Set([...a.faites, ...neuf.faites])] } : neuf;
      }
      n.vu = { niv: ent(obj(e.vu).niv, 1, 99, 1), nouveautes: txt(obj(e.vu).nouveautes, 60) };
      return n;
    }
    // migrer = nettoyer (tout ce qui est reconnu est gardé, le reste est remis à une valeur sûre) ; la version est celle de ce code
    const migrer = (brut) => nettoyer(brut);

    // lecture du stockage : ne décide rien, dit ce qui s'est passé (app.js agit : copie de secours, message)
    function charger(texte) {
      if (texte === null || texte === undefined || texte === '') return { etat: defaut(), statut: 'neuf' };
      let brut; try { brut = JSON.parse(texte); } catch { return { etat: defaut(), statut: 'illisible' }; }
      if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return { etat: defaut(), statut: 'illisible' };
      const v = ent(brut.version, 0, 9999, 1) || 1;   // absent = état v1 publié
      if (v > VERSION) return { etat: nettoyer(brut), statut: 'trop-recent', version: v };
      return { etat: migrer(brut), statut: v < VERSION ? 'migre' : 'ok', version: v };
    }

    // ----- expérience, niveaux, série, badges -----
    const seuil = (n) => 20 * (n - 1) * (n + 1), niveauDe = (xp) => { let n = 1; while (seuil(n + 1) <= xp) n++; return n; };
    const xpPiste = (e, p) => Object.values(e.ex).filter((v) => v.ok && v.p === p).reduce((s, v) => s + (v.g || 0), 0) + e.bonus.filter((b) => b.p === p).reduce((s, b) => s + b.xp, 0);
    const xpTotal = (e) => Object.values(e.ex).filter((v) => v.ok).reduce((s, v) => s + (v.g || 0), 0) + e.bonus.reduce((s, b) => s + b.xp, 0);
    const nb = (e) => Object.values(e.ex).filter((v) => v.ok).length;
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    function serie(e, ref) {
      const jours = [...new Set(e.jours)].sort(); let s = 0; const d = ref ? new Date(ref) : new Date();
      if (!jours.includes(iso(d))) d.setDate(d.getDate() - 1);   // la série tient encore si on a joué hier
      while (jours.includes(iso(d))) { s++; d.setDate(d.getDate() - 1); }
      return s;
    }
    const BADGES = [
      { id: 'premier', i: 'sprout', nom: 'Premier pas', desc: 'Réussir un premier exercice.', ok: (e) => nb(e) >= 1 },
      { id: 'dix', i: 'list-checks', nom: 'Dix réussis', desc: 'Réussir 10 exercices.', ok: (e) => nb(e) >= 10 },
      { id: 'cinquante', i: 'mountain', nom: 'Cinquante réussis', desc: 'Réussir 50 exercices.', ok: (e) => nb(e) >= 50 },
      { id: 'sans-faute', i: 'target', nom: 'Du premier coup', desc: 'Réussir 3 exercices du premier coup, sans indice.', ok: (e) => Object.values(e.ex).filter((v) => v.ok && v.essais === 1 && !v.indice).length >= 3 },
      { id: 'trois-jours', i: 'flame', nom: 'Trois jours de suite', desc: "S'entraîner trois jours d'affilée.", ok: (e, ref) => serie(e, ref) >= 3 },
      { id: 'sept-jours', i: 'rocket', nom: 'Une semaine de suite', desc: "S'entraîner sept jours d'affilée.", ok: (e, ref) => serie(e, ref) >= 7 },
      { id: 'lecon', i: 'graduation-cap', nom: 'Leçon terminée', desc: "Réussir tous les exercices d'une leçon.", ok: (e) => e.bonus.some((b) => b.id.startsWith('lecon:')) },
      { id: 'curieux', i: 'search', nom: 'Curieux', desc: 'Copier le code de cinq recettes.', ok: (e) => Object.keys(e.recettes).length >= 5 },
      { id: 'deux-pistes', i: 'compass', nom: 'Double piste', desc: 'Réussir un exercice dans deux pistes différentes (R, SQL, Python…).', ok: (e) => pistes.filter((p) => Object.values(e.ex).some((v) => v.ok && v.p === p)).length >= 2 },   // « au moins deux » : l'arrivée d'une 3e piste ne doit retirer le badge à personne
      { id: 'niveau5', i: 'crown', nom: 'Niveau 5', desc: 'Atteindre le niveau général 5.', ok: (e) => niveauDe(xpTotal(e)) >= 5 },
    ];
    // badges de PARCOURS : fin d'une piste, d'un module ou d'un ensemble de modules (configuration fabriquée au build : contenu/commun/badges-parcours.json → cfg.badgesParcours)
    // « leçon terminée » = le bonus `lecon:<piste>:<id>` est dans l'état ; un badge est gagné quand TOUTES ses leçons le sont (les récompenses suivent les règles du moment)
    for (const b of cfg.badgesParcours || []) if (Array.isArray(b.lecons) && b.lecons.length) BADGES.push({ id: b.id, i: b.i, nom: b.nom, desc: b.desc, tier: b.parcours ? 'or' : 'argent', piste: b.piste, ok: (e) => b.lecons.every((l) => e.bonus.some((x) => x.id === `lecon:${b.piste}:${l}`)) });
    const badgesGagnes = (e, ref) => BADGES.filter((b) => b.ok(e, ref)).map((b) => b.id);

    // ----- fusion de deux états (import d'un fichier ou d'un lien) : on garde le MEILLEUR de chaque côté, rien ne diminue -----
    function fusionner(courant, autre) {
      const a = nettoyer(courant), b = nettoyer(autre), n = nettoyer(a);
      for (const [id, v] of Object.entries(b.ex)) n.ex[id] = meilleurEx(n.ex[id], v);
      const par = new Map(n.bonus.map((x) => [x.id, x])); for (const x of b.bonus) { const y = par.get(x.id); if (!y || x.xp > y.xp) par.set(x.id, x); } n.bonus = [...par.values()];
      n.jours = [...new Set([...a.jours, ...b.jours])].sort();
      for (const k of Object.keys(b.recettes)) n.recettes[k] = true;
      for (const [k, v] of Object.entries(b.lecons)) { const y = n.lecons[k]; n.lecons[k] = y ? { etape: Math.max(y.etape, v.etape), faites: [...new Set([...y.faites, ...v.faites])] } : v; }
      for (const k of [...pistes, '_']) if (!n.dernier[k] && b.dernier[k]) n.dernier[k] = b.dernier[k];
      const vierge = !a.profil.pseudo && JSON.stringify(a.profil.avatar) === JSON.stringify(avatarParDefaut()) && a.profil.couleur === defaut().profil.couleur && a.profil.cadre === 'aucun';
      if (vierge) n.profil = b.profil;   // le profil d'un appareil neuf est remplacé par celui qu'on importe ; sinon on garde celui de cet appareil
      n.vu = { niv: Math.max(a.vu.niv, b.vu.niv), nouveautes: a.vu.nouveautes || b.vu.nouveautes };
      return n;
    }

    // ----- fichier d'export : l'état + une étiquette qui dit ce que c'est -----
    const exporter = (e, date) => JSON.stringify({ qdd: 'progression', version: VERSION, exporte: date || new Date().toISOString(), etat: e }, null, 1);
    function lireExport(texte) {
      if (String(texte).length > 1500000) throw new Error('fichier trop gros');
      let o; try { o = JSON.parse(texte); } catch { throw new Error('ce fichier n\'est pas lisible (ce n\'est pas un fichier de progression)'); }
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('fichier invalide');
      const brut = o.qdd === 'progression' ? o.etat : o;   // on accepte aussi un état brut
      if (!brut || typeof brut !== 'object' || (typeof brut.ex !== 'object' && !obj(brut.profil).pseudo && brut.version === undefined)) throw new Error('ce fichier ne contient pas de progression');
      if (ent(brut.version, 0, 9999, 1) > VERSION) throw new Error('ce fichier vient d\'une version plus récente du site : recharge la page (Ctrl+F5) puis réessaie');
      return nettoyer(brut);
    }

    return { VERSION, defaut, charger, migrer, nettoyer, fusionner, exporter, lireExport, avatarDepuisEmoji, xpTotal, xpPiste, niveauDe, seuil, serie, nb, BADGES, badgesGagnes };
  };
})(typeof window !== 'undefined' ? window : globalThis);
