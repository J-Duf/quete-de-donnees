// Quête de données — interactivité : exercices (QCM, « prédis le résultat », code à trous, ordre), indices, expérience (XP) par piste,
// niveaux et titres, récompenses à débloquer, série, objectif de la semaine, profil, reprise sur un autre appareil (lien de reprise, sans compte).
// Tout reste dans ce navigateur (localStorage) : aucune donnée n'est envoyée, aucun script externe n'est chargé.
(function () {
  'use strict';
  const CLE = 'qdd:v1', cfg = JSON.parse(document.getElementById('qdd-config').textContent), PISTE = document.body.dataset.piste || '';
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const aujourdhui = () => iso(new Date());
  const defaut = () => ({ profil: { pseudo: '', avatar: '🙂', couleur: '#2457d6', cadre: 'aucun', objectif: 10 }, ex: {}, bonus: [], jours: [], dernier: {}, recettes: {}, lecons: {}, vu: { niv: 1 } });
  const nettoyer = (e) => { const d = defaut(), n = { ...d, ...e, profil: { ...d.profil, ...(e && e.profil) } }; if (typeof n.ex !== 'object' || !n.ex) n.ex = {}; if (!Array.isArray(n.bonus)) n.bonus = []; if (!Array.isArray(n.jours)) n.jours = []; if (typeof n.lecons !== 'object' || !n.lecons) n.lecons = {}; return n; };
  function lire() { try { const e = JSON.parse(localStorage.getItem(CLE) || 'null'); if (e) return nettoyer(e); } catch { /* stockage illisible : on repart de zéro */ } return defaut(); }
  const ecrire = (e) => { try { localStorage.setItem(CLE, JSON.stringify(e)); } catch { /* navigation privée */ } };
  const exos = () => { const el = document.getElementById('exos'); return el ? JSON.parse(el.textContent) : []; };
  const ico = (n) => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;   // icônes : le sprite est dans chaque page (outils/icones.mjs)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- niveaux : le niveau n commence à 20·(n−1)·(n+1) XP (60, 160, 300, 480, 700, 960…) ----------
  const seuil = (n) => 20 * (n - 1) * (n + 1), niveauDe = (xp) => { let n = 1; while (seuil(n + 1) <= xp) n++; return n; };
  const xpPiste = (e, p) => Object.values(e.ex).filter((v) => v.ok && v.p === p).reduce((s, v) => s + (v.g || 0), 0) + e.bonus.filter((b) => b.p === p).reduce((s, b) => s + b.xp, 0);
  const xpTotal = (e) => Object.values(e.ex).filter((v) => v.ok).reduce((s, v) => s + (v.g || 0), 0) + e.bonus.reduce((s, b) => s + b.xp, 0);
  const titrePiste = (p, n) => { const t = cfg.titres[p] || ['—']; return t[Math.min(n - 1, t.length - 1)]; };
  const pistes = Object.keys(cfg.titres);
  const snap = (e) => ({ g: niveauDe(xpTotal(e)), p: Object.fromEntries(pistes.map((p) => [p, niveauDe(xpPiste(e, p))])) });
  function serie(e) {
    const jours = [...new Set(e.jours)].sort(); let s = 0, d = new Date();
    if (!jours.includes(iso(d))) d.setDate(d.getDate() - 1);   // la série tient encore si on a joué hier
    while (jours.includes(iso(d))) { s++; d.setDate(d.getDate() - 1); }
    return s;
  }
  // jour d'entraînement + bonus de série (une fois par jour), commun aux exercices réussis et aux étapes terminées
  function jourEtSerie(e, p, t, gains) {
    const auj = aujourdhui(), R = cfg.regles; if (e.jours.includes(auj)) return;
    e.jours.push(auj); const s = serie(e);
    if (s >= 2) { const b = Math.min(R.serieMax, R.serieParJour * s); e.bonus.push({ id: 'serie:' + auj, p, xp: b, raison: `Série de ${s} jours`, t }); gains.push([`Série de ${s} jours`, b]); }
  }
  const debutSemaine = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const faitsSemaine = (e) => Object.values(e.ex).filter((v) => v.ok && v.le >= debutSemaine()).length;
  const recompensesDe = (n) => [...cfg.avatars.filter((a) => a.niveau === n).map((a) => `${a.e} avatar « ${a.nom} »`), ...cfg.couleurs.filter((c) => c.niveau === n).map((c) => `🎨 couleur « ${c.nom} »`), ...cfg.cadres.filter((c) => c.niveau === n && c.id !== 'aucun').map((c) => `🖼️ cadre « ${c.nom} »`)];

  const BADGES = [
    { id: 'premier', i: 'sprout', nom: 'Premier pas', desc: 'Réussir un premier exercice.', ok: (e) => nb(e) >= 1 },
    { id: 'dix', i: 'list-checks', nom: 'Dix réussis', desc: 'Réussir 10 exercices.', ok: (e) => nb(e) >= 10 },
    { id: 'cinquante', i: 'mountain', nom: 'Cinquante réussis', desc: 'Réussir 50 exercices.', ok: (e) => nb(e) >= 50 },
    { id: 'sans-faute', i: 'target', nom: 'Du premier coup', desc: 'Réussir 3 exercices du premier coup, sans indice.', ok: (e) => Object.values(e.ex).filter((v) => v.ok && v.essais === 1 && !v.indice).length >= 3 },
    { id: 'trois-jours', i: 'flame', nom: 'Trois jours de suite', desc: "S'entraîner trois jours d'affilée.", ok: (e) => serie(e) >= 3 },
    { id: 'sept-jours', i: 'rocket', nom: 'Une semaine de suite', desc: "S'entraîner sept jours d'affilée.", ok: (e) => serie(e) >= 7 },
    { id: 'lecon', i: 'graduation-cap', nom: 'Leçon terminée', desc: "Réussir tous les exercices d'une leçon.", ok: (e) => e.bonus.some((b) => b.id.startsWith('lecon:')) },
    { id: 'curieux', i: 'search', nom: 'Curieux', desc: 'Copier le code de cinq recettes.', ok: (e) => Object.keys(e.recettes).length >= 5 },
    { id: 'deux-pistes', i: 'compass', nom: 'Double piste', desc: 'Réussir un exercice en R et un en SQL.', ok: (e) => pistes.every((p) => Object.values(e.ex).some((v) => v.ok && v.p === p)) },
    { id: 'niveau5', i: 'crown', nom: 'Niveau 5', desc: 'Atteindre le niveau général 5.', ok: (e) => niveauDe(xpTotal(e)) >= 5 },
  ];
  const nb = (e) => Object.values(e.ex).filter((v) => v.ok).length;

  // ---------- défi du jour (XP doublés) ----------
  function defiDuJour(liste) {
    if (!liste.length) return null; let h = 0; for (const ch of aujourdhui()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return liste[h % liste.length];
  }

  // ---------- profil appliqué à la page ----------
  const eclaircir = (hex) => { const m = hex.match(/^#(..)(..)(..)$/); if (!m) return hex; return '#' + [1, 2, 3].map((i) => Math.round(parseInt(m[i], 16) * .6 + 255 * .4).toString(16).padStart(2, '0')).join(''); };
  function appliquerProfil(e) {
    const c = e.profil.couleur, sombre = matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.style.setProperty('--accent', sombre ? eclaircir(c) : c);
  }
  const avatarHtml = (p, grand) => `<span class="avatar cadre-${esc(p.cadre)} ${grand ? 'grand' : ''}" aria-hidden="true">${esc(p.avatar)}</span>`;

  // ---------- affichage ----------
  function barreNiveau(e, p, mini) {
    const xp = xpPiste(e, p), n = niveauDe(xp), a = seuil(n), b = seuil(n + 1), pct = Math.round(100 * (xp - a) / (b - a));
    return `<div class="nv"><div class="nv-t"><b>${esc(titrePiste(p, n))}</b> · niveau ${n} <span class="meta">(${xp} XP au total)</span></div><div class="barre nvb" role="img" aria-label="${pct} % vers le niveau ${n + 1}"><i style="width:${pct}%"></i></div>${mini ? '' : `<p class="meta">${xp - a} / ${b - a} XP vers « ${esc(titrePiste(p, n + 1))} » (niveau ${n + 1}).</p>`}</div>`;
  }
  function maj() {
    const e = lire(), xp = xpTotal(e), ng = niveauDe(xp); appliquerProfil(e);
    document.querySelectorAll('[data-stats]').forEach((el) => {
      const pp = PISTE ? `<span class="t-piste" title="Ton titre sur cette piste">${esc(titrePiste(PISTE, niveauDe(xpPiste(e, PISTE))))}</span>` : '';
      el.innerHTML = `<a class="moi" href="${profilHref()}" title="Ouvrir ton profil">${avatarHtml(e.profil)} ${e.profil.pseudo ? esc(e.profil.pseudo) : 'Moi'}</a>${pp}<span title="Expérience totale">${ico('star')} ${xp} XP</span><span title="Niveau général">niv. ${ng}</span><span title="Jours d'entraînement de suite">${ico('flame')} ${serie(e)}</span>`;
    });
    document.querySelectorAll('[data-niveau-piste]').forEach((el) => { el.innerHTML = barreNiveau(e, el.dataset.niveauPiste, el.classList.contains('mini')); });
    document.querySelectorAll('[data-progression]').forEach((el) => {
      const ids = el.dataset.progression.split(',').filter(Boolean), n = ids.filter((i) => (e.ex[i] || {}).ok).length;
      el.innerHTML = `<b>${'■'.repeat(n)}${'□'.repeat(ids.length - n)}</b> ${n} sur ${ids.length} exercice${ids.length > 1 ? 's' : ''} réussi${n > 1 ? 's' : ''}`;
      const li = el.closest('li[data-module]'); if (li) li.classList.toggle('fait', ids.length > 0 && n === ids.length);
    });
    document.querySelectorAll('[data-barre]').forEach((el) => { const ids = el.dataset.barre.split(',').filter(Boolean), n = ids.filter((i) => (e.ex[i] || {}).ok).length; el.firstElementChild.style.width = (ids.length ? Math.round(100 * n / ids.length) : 0) + '%'; el.setAttribute('aria-label', `${n} sur ${ids.length}`); });
    document.querySelectorAll('.ex').forEach((ex) => ex.classList.toggle('reussi', !!(e.ex[ex.dataset.id] || {}).ok));
    document.querySelectorAll('[data-suivi]').forEach((el) => {
      const liste = exos().filter((x) => x.piste === PISTE), faits = liste.filter((x) => (e.ex[x.id] || {}).ok).length;
      el.innerHTML = `<div class="score"><b>${xpPiste(e, PISTE)}</b><span>XP sur cette piste</span></div><div class="score"><b>${serie(e)}</b><span>jour${serie(e) > 1 ? 's' : ''} de suite</span></div><div class="score"><b>${faits}</b><span>exercice${faits > 1 ? 's' : ''} réussi${faits > 1 ? 's' : ''} sur ${liste.length}</span></div>`;
    });
    document.querySelectorAll('[data-modules-suivi] [data-m]').forEach((el) => { const ids = (el.dataset.ids || '').split(',').filter(Boolean), n = ids.filter((i) => (e.ex[i] || {}).ok).length; el.querySelector('.n').textContent = ids.length ? `${n} / ${ids.length}` : 'en préparation'; el.querySelector('.barre i').style.width = (ids.length ? Math.round(100 * n / ids.length) : 0) + '%'; });
    const c = document.querySelector('[data-continuer]'); const dj = e.dernier[PISTE || '_']; if (c && dj && dj.href) { c.href = dj.href; c.textContent = `Continuer : ${dj.titre}`; c.hidden = false; }
    document.querySelectorAll('[data-profil-mini]').forEach((el) => {
      const obj = e.profil.objectif, f = faitsSemaine(e);
      el.innerHTML = `<div class="pm">${avatarHtml(e.profil, true)}<div><b>${e.profil.pseudo ? esc(e.profil.pseudo) : 'Voyageur·se'}</b> · niveau ${ng} <span class="meta">(${xp} XP)</span><div class="barre nvb"><i style="width:${Math.round(100 * (xp - seuil(ng)) / (seuil(ng + 1) - seuil(ng)))}%"></i></div><p class="meta">Objectif de la semaine : ${f} / ${obj} exercices${f >= obj ? ' ✔ atteint' : ''} · <a href="profil.html">ton profil et tes récompenses</a></p></div></div>`;
    });
    const pr = document.querySelector('[data-profil]'); if (pr && !pr.dataset.edition) profil(pr, e);
    document.dispatchEvent(new CustomEvent('qdd:maj'));   // lecon.js et parcours.js mettent leur affichage à jour
  }
  const profilHref = () => (PISTE ? (document.body.dataset.lecon ? '../../' : '../') : '') + 'profil.html';
  const toast = (t, long) => { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); } el.innerHTML = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, long ? 6000 : 3600); };

  // ---------- niveau gagné : fenêtre de félicitations + confettis ----------
  function felicitations(avant, apres) {
    const lignes = []; let titre = '', recompenses = [];
    for (let n = avant.g + 1; n <= apres.g; n++) { recompenses.push(...recompensesDe(n)); titre = `Niveau général ${n} !`; }
    for (const p of pistes) if (apres.p[p] > avant.p[p]) lignes.push(`<p>🏷️ Nouveau titre en <b>${p.toUpperCase()}</b> : <b>${esc(titrePiste(p, apres.p[p]))}</b> (niveau ${apres.p[p]})</p>`);
    if (!titre) titre = `Niveau ${apres.p[PISTE] || ''} en ${PISTE.toUpperCase()} !`;
    const msg = cfg.messages[String(apres.g)] && apres.g > avant.g ? `<p>${esc(cfg.messages[String(apres.g)])}</p>` : '';
    const d = document.createElement('dialog'); d.className = 'niveau-up';
    d.innerHTML = `<div class="confettis" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<span style="left:${(i * 37) % 100}%;background:hsl(${(i * 53) % 360} 85% 55%);animation-delay:${(i % 10) * .12}s"></span>`).join('')}</div><h2>🎉 ${esc(titre)}</h2>${msg}${lignes.join('')}${recompenses.length ? `<p><b>Débloqué :</b></p><ul>${recompenses.map((r) => `<li>${r}</li>`).join('')}</ul><p class="meta">Choisis-les dans ton <a href="${profilHref()}">profil</a>.</p>` : ''}<p><button class="btn" value="ok">Continuer</button></p>`;
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.querySelector('button').addEventListener('click', () => d.close());
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  // ---------- exercices ----------
  const norm = (s) => String(s).replace(/\s+/g, '').replace(/'/g, '"');
  function essai(ex, ok) {
    const e = lire(), id = ex.dataset.id, v = e.ex[id] || { ok: false, essais: 0, indice: false }, avant = snap(e);
    v.essais++; if (ex.dataset.indiceVu) v.indice = true;
    const dejaOk = v.ok, gains = [], R = cfg.regles, liste = exos();
    if (ok && !dejaOk) {
      const info = liste.find((x) => x.id === id) || {}, p = info.piste || PISTE, t = new Date().toISOString(), auj = aujourdhui();
      v.ok = true; v.le = auj; v.t = t; v.p = p; e.ex[id] = v;
      gains.push(['Réponse juste', Number(ex.dataset.xp) || 10]);
      if (v.essais === 1 && !v.indice) gains.push(['Du premier coup, sans indice', R.premierCoup]);
      const defi = defiDuJour(liste.filter((x) => x.piste === p)); if (defi && defi.id === id) gains.push([`Défi du jour (×${R.defiMultiplicateur})`, gains.reduce((s, g) => s + g[1], 0) * (R.defiMultiplicateur - 1)]);
      v.g = gains.reduce((s, g) => s + g[1], 0);
      jourEtSerie(e, p, t, gains);
      const mod = info.lecon || info.module, tous = liste.filter((x) => (x.lecon || x.module) === mod && x.piste === p);
      if (mod && tous.every((x) => (e.ex[x.id] || {}).ok) && !e.bonus.some((b) => b.id === `lecon:${p}:${mod}`)) { e.bonus.push({ id: `lecon:${p}:${mod}`, p, xp: R.leconTerminee, raison: `Leçon terminée : ${info.leconTitre || info.moduleTitre}`, t }); gains.push(['Leçon terminée', R.leconTerminee]); }
    } else e.ex[id] = v;
    ecrire(e);
    const r = ex.querySelector('.retour'), g = ex.dataset.genre;
    r.className = 'retour ' + (ok ? 'ok' : 'ko');
    const OK = { trou: 'Code complet et juste.', ordre: 'Dans le bon ordre.', associer: 'Toutes les paires sont justes.', corriger: 'Code corrigé : bravo.' }, KO = { trou: 'Corrige les cases en rouge.', ordre: 'Cet ordre ne marche pas encore : chaque ligne doit utiliser ce que la précédente a créé.', associer: 'Certaines paires sont fausses (cases en rouge) : corrige-les et revérifie.', corriger: "Ce n'est pas encore ça : relis le message du moteur (« Ce que le moteur répond »), cherche ce qui ne va pas et réessaie." };
    r.className = 'retour ' + (ok ? 'ok' : 'ko'); r.textContent = ok ? '✔ ' + (OK[g] || 'Bonne réponse.') : '✖ ' + (KO[g] || "Pas tout à fait : relis la leçon, ouvre l'indice et réessaie.");
    if (ok) { const x = ex.querySelector('.explic'); if (x) x.hidden = false; }
    if (gains.length) {
      ex.classList.add('bravo');
      toast(`<b>+${gains.reduce((s, x) => s + x[1], 0)} XP</b><br>${gains.map((x) => `${esc(x[0])} : +${x[1]}`).join('<br>')}`, gains.length > 2);
      const apres = snap(e); if (apres.g > avant.g || pistes.some((p) => apres.p[p] > avant.p[p])) setTimeout(() => felicitations(avant, apres), 700);
    }
    maj();
  }

  // ---------- reprise sur un autre appareil : l'état est encodé dans le lien ; rien n'est envoyé nulle part ----------
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function coder(e) {
    const txt = JSON.stringify(e);
    if ('CompressionStream' in window) return 'z.' + b64(new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
    return 'p.' + b64(new TextEncoder().encode(txt));
  }
  async function decoder(code) {
    const c = code.trim().replace(/^.*#reprise=/, ''), k = c.slice(0, 2), bytes = unb64(c.slice(2));
    const o = k === 'z.' ? JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()) : JSON.parse(new TextDecoder().decode(bytes));
    if (!o || typeof o.ex !== 'object') throw new Error('sauvegarde invalide');
    return nettoyer(o);
  }
  async function repriseDepuisLien() {
    const m = location.hash.match(/^#reprise=(.+)$/); if (!m) return;
    try { const n = await decoder(m[1]); history.replaceState(null, '', location.pathname); if (!nb(lire()) || confirm(`Remplacer la progression de cet appareil par celle du lien (${nb(n)} exercices réussis, ${xpTotal(n)} XP) ?`)) { ecrire(n); toast('Progression reprise ✔'); maj(); } }
    catch { toast('Ce lien de reprise est invalide ou incomplet.'); }
  }

  // ---------- page profil ----------
  function profil(el, e) {
    const ng = niveauDe(xpTotal(e)), xp = xpTotal(e), liste = exos(), titreEx = (id) => { const x = liste.find((y) => y.id === id); return x ? x.question.replace(/\s+/g, ' ').slice(0, 60) : id; };
    const bascule = (items, cle, rendu) => items.map((it) => { const ouvert = ng >= it.niveau, actif = e.profil[cle] === rendu.val(it); return `<button type="button" class="choix-pf ${actif ? 'actif' : ''}" data-set="${cle}" data-val="${esc(rendu.val(it))}" ${ouvert ? '' : 'disabled'} title="${ouvert ? esc(it.nom) : 'Débloqué au niveau ' + it.niveau}" aria-pressed="${actif}">${ouvert ? rendu.html(it) : '🔒'}<small>${ouvert ? esc(it.nom) : 'niv. ' + it.niveau}</small></button>`; }).join('');
    const journal = [...Object.entries(e.ex).filter(([, v]) => v.ok && v.t).map(([id, v]) => ({ t: v.t, xp: v.g || 0, r: 'Exercice réussi : ' + titreEx(id), p: v.p })), ...e.bonus.map((b) => ({ t: b.t, xp: b.xp, r: b.raison, p: b.p }))].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 15);
    const suivantes = recompensesDe(ng + 1);
    el.innerHTML = `<div class="grille-pf"><section class="carte-pf"><h2>Mon profil</h2><div class="pm">${avatarHtml(e.profil, true)}<label>Pseudo (reste sur cet appareil)<br><input type="text" data-set-input="pseudo" maxlength="24" value="${esc(e.profil.pseudo)}" placeholder="Ex. Camille, ou rien du tout"></label></div>
      <h3>Compagnon</h3><div class="choix-grille">${bascule(cfg.avatars, 'avatar', { val: (a) => a.e, html: (a) => `<span class="av">${a.e}</span>` })}</div>
      <h3>Couleur</h3><div class="choix-grille">${bascule(cfg.couleurs, 'couleur', { val: (c) => c.c, html: (c) => `<span class="pastille-c" style="background:${c.c}"></span>` })}</div>
      <h3>Cadre</h3><div class="choix-grille">${bascule(cfg.cadres, 'cadre', { val: (c) => c.id, html: (c) => `<span class="avatar cadre-${c.id}">🙂</span>` })}</div></section>
    <section class="carte-pf"><h2>Niveau général ${ng}</h2><div class="barre nvb"><i style="width:${Math.round(100 * (xp - seuil(ng)) / (seuil(ng + 1) - seuil(ng)))}%"></i></div><p class="meta">${xp} XP · encore ${seuil(ng + 1) - xp} XP pour le niveau ${ng + 1}${suivantes.length ? ` : ${suivantes.join(', ')}` : ''}.</p>
      ${pistes.map((p) => `<h3>${p.toUpperCase()}</h3>${barreNiveau(e, p, false)}`).join('')}
      <h3>Objectif de la semaine</h3><p><label>Exercices à réussir : <input type="number" min="1" max="100" data-set-input="objectif" value="${e.profil.objectif}" style="width:5em"></label> — <b>${faitsSemaine(e)}</b> réussis depuis lundi${faitsSemaine(e) >= e.profil.objectif ? ' ✔' : ''}.</p>
      <h3>Comment gagner de l'XP</h3><ul class="meta"><li>Réponse juste : QCM ${cfg.xp.qcm}, prédiction ${cfg.xp.predire}, code à trous ${cfg.xp.trou}, remise en ordre ${cfg.xp.ordre}, association ${cfg.xp.associer}, code à corriger ${cfg.xp.corriger}.</li><li>Étape de leçon terminée (lecture) : +${cfg.regles.etapeLue}, une fois par étape.</li><li>Du premier coup, sans indice : +${cfg.regles.premierCoup}.</li><li>Défi du jour : points doublés.</li><li>Série (à partir de 2 jours) : +${cfg.regles.serieParJour} par jour de série, jusqu'à ${cfg.regles.serieMax}, une fois par jour.</li><li>Leçon terminée : +${cfg.regles.leconTerminee}.</li></ul></section>
    <section class="carte-pf"><h2>Journal d'expérience</h2>${journal.length ? `<ul class="journal">${journal.map((j) => `<li><b>+${j.xp}</b> ${esc(j.r)} <span class="meta">${esc(j.p || '')} · ${new Date(j.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></li>`).join('')}</ul>` : '<p class="meta">Rien pour l\'instant : réussis un exercice !</p>'}</section>
    <section class="carte-pf large"><h2>Badges</h2><div class="badges">${BADGES.map((x) => { const g = x.ok(e); return `<div class="insigne ${g ? 'gagne' : ''}"><div class="medaille" aria-hidden="true">${ico(x.i)}</div><div><strong>${x.nom}</strong> ${g ? '<span class="badge ok">gagné</span>' : '<span class="badge">à gagner</span>'}<br><span class="meta">${x.desc}</span></div></div>`; }).join('')}</div></section>
    <section class="carte-pf large"><h2>Reprendre sur un autre appareil</h2><p class="meta">Pas de compte, pas de serveur : ta progression est encodée dans un lien. Ouvre ce lien sur l'autre appareil et elle s'y installe. Garde-le pour toi : il contient ton pseudo et tes résultats.</p>
      <div class="btns"><button type="button" class="btn" data-act="lien">Créer mon lien de reprise</button><button type="button" class="btn sec" data-act="restaurer">Restaurer depuis un code ou un lien</button><button type="button" class="btn sec" data-act="effacer">Tout effacer sur cet appareil</button></div>
      <textarea class="sauv" id="zone-reprise" aria-label="Lien ou code de reprise" placeholder="Le lien apparaît ici. Pour restaurer, colle un lien ou un code ici puis clique « Restaurer »."></textarea><p class="meta" id="etat-reprise" role="status"></p></section></div>`;
  }
  document.addEventListener('change', (ev) => {
    const t = ev.target; if (!t.dataset || !t.dataset.setInput) return; const e = lire();
    if (t.dataset.setInput === 'pseudo') e.profil.pseudo = t.value.trim().slice(0, 24); else e.profil.objectif = Math.max(1, Math.min(100, Number(t.value) || 10));
    ecrire(e); maj();
  });

  // ---------- clics ----------
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.set) { const e = lire(); e.profil[b.dataset.set] = b.dataset.val; ecrire(e); maj(); return; }
    if (b.dataset.act === 'lien') { const t = document.getElementById('zone-reprise'), code = await coder(lire()); t.value = location.origin + location.pathname.replace(/[^/]*$/, '') + 'profil.html#reprise=' + code; t.select(); try { await navigator.clipboard.writeText(t.value); document.getElementById('etat-reprise').textContent = 'Lien copié ✔ (colle-le dans un message à toi-même, ou garde-le en favori).'; } catch { document.getElementById('etat-reprise').textContent = 'Sélectionné : copie-le avec Ctrl+C.'; } return; }
    if (b.dataset.act === 'restaurer') { const s = document.getElementById('etat-reprise'); try { const n = await decoder(document.getElementById('zone-reprise').value); ecrire(n); s.textContent = `Progression restaurée ✔ (${nb(n)} exercices, ${xpTotal(n)} XP)`; maj(); } catch { s.textContent = 'Code invalide : colle un lien ou un code complet.'; } return; }
    if (b.dataset.act === 'effacer') { if (confirm('Effacer toute ta progression sur cet appareil ?')) { localStorage.removeItem(CLE); maj(); } return; }
    if (b.matches('[data-copier]')) { const cible = b.closest('[data-copiable]').querySelector('[data-code]'); try { await navigator.clipboard.writeText(cible.textContent); b.textContent = 'Copié ✔'; const rid = b.closest('[data-recette-id]'); if (rid) { const e = lire(); e.recettes[rid.dataset.recetteId] = true; ecrire(e); maj(); } } catch { b.textContent = 'Copie impossible'; } setTimeout(() => { b.textContent = 'Copier le code'; }, 1800); return; }
    if (b.matches('[data-chip]')) { const g = b.closest('[data-chips]'); const actif = b.getAttribute('aria-pressed') === 'true'; g.querySelectorAll('[data-chip]').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(!actif)); filtrer(); return; }
    const ex = b.closest('.ex'); if (!ex) return;
    const genre = ex.dataset.genre;
    if (b.matches('.verif')) {
      if (genre === 'qcm' || genre === 'predire') { const c = ex.querySelector('input:checked'); if (!c) { const r = ex.querySelector('.retour'); r.className = 'retour ko'; r.textContent = 'Choisis une réponse.'; return; } essai(ex, Number(c.value) === Number(ex.dataset.reponse)); }
      if (genre === 'trou') { const att = JSON.parse(ex.dataset.reponses); let bons = 0; ex.querySelectorAll('input[data-i]').forEach((inp) => { const ok = att[Number(inp.dataset.i)].some((r) => norm(r) === norm(inp.value)); inp.classList.toggle('juste', ok); inp.classList.toggle('faux', !ok); inp.setAttribute('aria-invalid', String(!ok)); if (ok) bons++; }); essai(ex, bons === att.length); }
      if (genre === 'associer') { const att = JSON.parse(ex.dataset.paires); let bons = 0; ex.querySelectorAll('select[data-i]').forEach((sel) => { const ok = sel.value === att[Number(sel.dataset.i)][1]; sel.classList.toggle('juste', ok); sel.classList.toggle('faux', !ok); sel.setAttribute('aria-invalid', String(!ok)); if (ok) bons++; }); essai(ex, bons === att.length); }
      if (genre === 'corriger') { const sols = JSON.parse(ex.dataset.solutions).map(norm), v = norm(ex.querySelector('textarea').value); const ok = sols.includes(v); ex.querySelector('textarea').classList.toggle('juste', ok); ex.querySelector('textarea').classList.toggle('faux', !ok); essai(ex, ok); }
      if (genre === 'ordre') { const l = [...ex.querySelectorAll('ol.lignes li code')].map((c) => c.textContent); essai(ex, JSON.stringify(l) === JSON.stringify(JSON.parse(ex.dataset.ordre))); }
    }
    if (b.matches('.indice-btn')) { ex.dataset.indiceVu = '1'; const i = ex.querySelector('.indice'); i.hidden = false; b.disabled = true; }
    if (b.matches('.solution')) { const x = ex.querySelector('.explic'); if (x) x.hidden = false; const s = ex.querySelector('[data-solution]'); if (s) s.hidden = false; ex.dataset.indiceVu = '1'; }
    if (b.matches('.haut,.bas')) { const li = b.closest('li'), cible = b.matches('.haut') ? li.previousElementSibling : li.nextElementSibling; if (cible) { b.matches('.haut') ? li.parentNode.insertBefore(li, cible) : li.parentNode.insertBefore(cible, li); li.querySelector('button.' + (b.matches('.haut') ? 'haut' : 'bas')).focus(); } }
  });

  // ---------- pages : filtres, défi du jour, mémoire de la dernière leçon ----------
  function filtrer() {
    const q = ((document.querySelector('[data-recherche]') || {}).value || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const actifs = {}; document.querySelectorAll('[data-chips]').forEach((g) => { const p = g.querySelector('[aria-pressed="true"]'); if (p) actifs[g.dataset.chips] = p.dataset.chip; });
    let n = 0; document.querySelectorAll('[data-item]').forEach((it) => { const t = (it.dataset.texte || it.textContent).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const ok = (!q || t.includes(q)) && Object.entries(actifs).every(([k, v]) => (it.dataset[k] || '').split(' ').includes(v)); it.hidden = !ok; if (ok) n++; });
    const c = document.querySelector('[data-compte]'); if (c) c.textContent = `${n} résultat${n > 1 ? 's' : ''}`;
    document.querySelectorAll('[data-groupe]').forEach((g) => { g.hidden = ![...g.querySelectorAll('[data-item]')].some((x) => !x.hidden); });
  }
  const rch = document.querySelector('[data-recherche]'); if (rch) rch.addEventListener('input', filtrer);
  const dfi = document.querySelector('[data-defi]');
  if (dfi) { const liste = exos().filter((x) => !PISTE || x.piste === PISTE), x = defiDuJour(liste); if (x) { const ok = (lire().ex[x.id] || {}).ok, dossier = PISTE ? '' : x.piste + '/'; dfi.innerHTML = `<h2>🎲 Défi du jour <span class="badge">XP ×${cfg.regles.defiMultiplicateur}</span></h2><p><strong>${esc(x.question)}</strong></p><p class="meta">${x.piste.toUpperCase()} · leçon : ${esc(x.moduleTitre)} · ${ok ? '✔ déjà réussi' : 'à relever'}</p><a class="btn" href="${dossier}entrainement.html#${x.id}">Relever le défi</a>`; } }
  const lecon = document.body.dataset.lecon; if (lecon) { const e = lire(); e.dernier[PISTE] = { href: location.pathname, titre: document.body.dataset.titre, id: lecon }; e.dernier._ = e.dernier[PISTE]; ecrire(e); }
  if (location.hash && !location.hash.startsWith('#reprise=')) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView({ block: 'center' }), 50); }
  repriseDepuisLien(); maj(); filtrer();

  // ---------- étapes de leçon : lecture, XP, état (utilisé par lecon.js et parcours.js) ----------
  const cleLecon = (p, id) => p + ':' + id;
  // état de chaque étape d'une leçon : « faite » si lue (Suivant) ou, pour une étape d'exercices, si tous ses exercices sont réussis
  const etapesFaites = (e, p, plan) => { const st = e.lecons[cleLecon(p, plan.id)] || { faites: [] }; return plan.etapes.map((x) => st.faites.includes(x.id) || (x.ex.length > 0 && x.ex.every((i) => (e.ex[i] || {}).ok))); };
  function validerEtape(p, plan, k) {
    const e = lire(), cle = cleLecon(p, plan.id), st = e.lecons[cle] || (e.lecons[cle] = { etape: 0, faites: [] }), x = plan.etapes[k], avant = snap(e);
    if (!x || st.faites.includes(x.id)) return 0;
    st.faites.push(x.id); const gains = [], t = new Date().toISOString(), R = cfg.regles;
    if (!x.ex.length && x.id !== 'intro' && x.id !== 'bilan' && R.etapeLue) { e.bonus.push({ id: `etape:${cle}:${x.id}`, p, xp: R.etapeLue, raison: `Étape terminée : ${x.titre}`, t }); gains.push(['Étape terminée', R.etapeLue]); jourEtSerie(e, p, t, gains); }
    ecrire(e);
    if (gains.length) { toast(`<b>+${gains.reduce((s, g) => s + g[1], 0)} XP</b><br>${gains.map((g) => `${esc(g[0])} : +${g[1]}`).join('<br>')}`); const apres = snap(e); if (apres.g > avant.g || pistes.some((q) => apres.p[q] > avant.p[q])) setTimeout(() => felicitations(avant, apres), 700); }
    maj(); return gains.reduce((s, g) => s + g[1], 0);
  }
  // leçon terminée : toutes les étapes (sauf le bilan) faites ; donne le bonus « leçon terminée » une seule fois (celui des exercices peut l'avoir déjà donné)
  function verifierLecon(p, plan) {
    const e = lire(), faites = etapesFaites(e, p, plan), k = plan.etapes.length - 1, ok = faites.slice(0, k).every(Boolean), id = `lecon:${p}:${plan.id}`;
    if (ok && !e.bonus.some((b) => b.id === id)) { const avant = snap(e), t = new Date().toISOString(); e.bonus.push({ id, p, xp: cfg.regles.leconTerminee, raison: `Leçon terminée : ${plan.titre}`, t }); const g = []; jourEtSerie(e, p, t, g); ecrire(e); toast(`<b>+${cfg.regles.leconTerminee + g.reduce((s, x) => s + x[1], 0)} XP</b><br>Leçon terminée : +${cfg.regles.leconTerminee}`); const apres = snap(e); if (apres.g > avant.g || pistes.some((q) => apres.p[q] > avant.p[q])) setTimeout(() => felicitations(avant, apres), 700); maj(); }
    return ok;
  }
  window.QDD = { lire, ecrire, maj, toast, esc, filtrer, etapesFaites, validerEtape, verifierLecon, cleLecon, piste: PISTE, cfg };
})();
