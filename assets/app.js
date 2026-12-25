// Quête de données — interactivité : exercices (QCM, « prédis le résultat », code à trous, ordre), indices, expérience (XP) par piste,
// niveaux et titres, récompenses à débloquer, série, objectif de la semaine, profil, reprise sur un autre appareil (lien de reprise, sans compte).
// Tout reste dans ce navigateur (localStorage) : aucune donnée n'est envoyée, aucun script externe n'est chargé.
(function () {
  'use strict';
  const cfg = JSON.parse(document.getElementById('qdd-config').textContent), PISTE = document.body.dataset.piste || '';
  // Aperçu administrateur (assets/admin.js) : un état SÉPARÉ, jamais la vraie progression. Sinon la clé « qdd:v1 » (HISTORIQUE, elle ne change JAMAIS).
  const ADM = window.QDDAdmin, apercu = !!(ADM && cfg.admin && ADM.actif(sessionStorage)), CLE = apercu ? ADM.CLES.apercu : 'qdd:v1', tout = () => apercu && ADM.options(localStorage).tout;
  const refuseEnApercu = () => { toast('Désactivé dans l\'aperçu administrateur : il ne touche jamais la vraie progression.'); };
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const aujourdhui = () => iso(new Date());
  // L'état (progression + profil) vit dans etat.js : versionné, migré, validé, fusionné. Ici : le stockage et les messages.
  // La clé « qdd:v1 » est HISTORIQUE et ne change JAMAIS : les visiteurs du site publié y ont déjà leur progression (l'état porte sa propre « version »).
  const Etat = window.QDDEtat(cfg, window.QDDAvatar.defaut), { defaut, nettoyer, xpTotal, xpPiste, niveauDe, seuil, serie, nb, BADGES } = Etat;
  let alerte = null;   // ce qu'on a constaté en lisant le stockage : 'illisible' | 'trop-recent' | 'migre'
  const secours = (nom, texte) => { try { localStorage.setItem(`${CLE}:secours-${nom}`, texte); const k = Object.keys(localStorage).filter((x) => x.startsWith(CLE + ':secours-')).sort(); k.slice(0, Math.max(0, k.length - 4)).forEach((x) => localStorage.removeItem(x)); } catch { /* stockage plein ou fermé */ } };
  function lire() {
    let texte = null; try { texte = localStorage.getItem(CLE); } catch { /* stockage inaccessible */ }
    const r = Etat.charger(texte);
    if (r.statut === 'illisible') { if (!alerte) { secours('illisible-' + aujourdhui(), texte); alerte = { type: 'illisible' }; } }   // jamais de remise à zéro SILENCIEUSE : copie de secours + message
    else if (r.statut === 'trop-recent') alerte = { type: 'trop-recent' };
    else if (r.statut === 'migre') { secours('avant-v' + r.version + '-' + aujourdhui(), texte); try { localStorage.setItem(CLE, JSON.stringify(r.etat)); } catch { /* */ } alerte = { type: 'migre' }; }
    else if (r.statut === 'neuf') r.etat.vu.nouveautes = (cfg.nouveautes || []).slice(-1)[0]?.id || '';   // un·e nouveau·elle venu·e n'a pas besoin des nouveautés passées
    return r.etat;
  }
  // on n'écrase jamais une sauvegarde plus récente que ce code (page restée ouverte, ancienne version en cache)
  const stockeeTropRecente = () => { try { const m = (localStorage.getItem(CLE) || '').match(/"version":\s*(\d+)/); return !!m && Number(m[1]) > Etat.VERSION; } catch { return false; } };
  const ecrire = (e) => { try { if (stockeeTropRecente()) { alerte = { type: 'trop-recent' }; return; } localStorage.setItem(CLE, JSON.stringify(e)); } catch { /* navigation privée */ } };
  const telecharger = (nom, texte, type = 'application/json') => { const u = URL.createObjectURL(new Blob([texte], { type: type + ';charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  const exos = () => { const el = document.getElementById('exos'); return el ? JSON.parse(el.textContent) : []; };
  const ico = (n) => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;   // icônes : le sprite est dans chaque page (outils/icones.mjs)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- niveaux : le niveau n commence à 20·(n−1)·(n+1) XP (60, 160, 300, 480, 700, 960…) ----------
  const titrePiste = (p, n) => { const t = cfg.titres[p] || ['—']; return t[Math.min(n - 1, t.length - 1)]; };
  const pistes = Object.keys(cfg.titres);
  const snap = (e) => ({ g: niveauDe(xpTotal(e)), p: Object.fromEntries(pistes.map((p) => [p, niveauDe(xpPiste(e, p))])) });
  // jour d'entraînement + bonus de série (une fois par jour), commun aux exercices réussis et aux étapes terminées
  function jourEtSerie(e, p, t, gains) {
    const auj = aujourdhui(), R = cfg.regles; if (e.jours.includes(auj)) return;
    e.jours.push(auj); const s = serie(e);
    if (s >= 2) { const b = Math.min(R.serieMax, R.serieParJour * s); e.bonus.push({ id: 'serie:' + auj, p, xp: b, raison: `Série de ${s} jours`, t }); gains.push([`Série de ${s} jours`, b]); }
  }
  const debutSemaine = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const faitsSemaine = (e) => Object.values(e.ex).filter((v) => v.ok && v.le >= debutSemaine()).length;
  const CATS = [['peaux', 'teint'], ['tetes', 'forme de visage'], ['cheveux', 'coiffure'], ['couleursCheveux', 'couleur de cheveux'], ['accessoires', 'accessoire'], ['compagnons', 'compagnon']];
  const niveauPour = (e, it) => (it.piste ? niveauDe(xpPiste(e, it.piste)) : niveauDe(xpTotal(e)));   // une récompense « piste » se gagne dans CETTE piste
  const etiquetteNiv = (it) => `${it.niveau}${it.piste ? ' en ' + it.piste.toUpperCase() : ''}`;
  const recompensesDe = (n, piste) => [...CATS.flatMap(([k, nom]) => (cfg.personnage[k] || []).filter((x) => x.niveau === n && (x.piste || '') === (piste || '')).map((x) => `${nom} « ${x.nom} »`)), ...cfg.couleurs.filter((c) => c.niveau === n && (c.piste || '') === (piste || '')).map((c) => `couleur du site « ${c.nom} »`), ...cfg.cadres.filter((c) => c.niveau === n && c.id !== 'aucun' && (c.piste || '') === (piste || '')).map((c) => `cadre « ${c.nom} »`)];

  // ---------- défi du jour (XP doublés) ----------
  function defiDuJour(liste) {
    if (!liste.length) return null; let h = 0; for (const ch of aujourdhui()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return liste[h % liste.length];
  }

  // défi du jour tiré d'une banque DÉDIÉE (assets/defis.js : sans répétition) ; une seule récompense par question (bonus « defi:<id> »)
  function defiBanque(zone, banque) {
    const D = window.QDDDefis, auj = aujourdhui(), d = D.tirer(banque, D.numeroDuJour(auj)), cle = 'defi:' + d.id, fait = () => lire().bonus.some((b) => b.id === cle);
    const explic = `<p class="explic">${esc(d.explication).replace(/`([^`]+)`/g, '<code>$1</code>')}</p>`, code = d.code ? `<pre class="code"><code>${esc(d.code)}</code></pre>` : '';
    const entete = `<h2>${ico('dices')} Défi du jour <span class="badge">XP ×${cfg.regles.defiMultiplicateur}</span></h2><p><strong>${esc(d.question)}</strong></p>${code}`;
    if (fait()) { zone.innerHTML = `${entete}<p class="retour ok">✔ Déjà relevé aujourd'hui : « ${esc(d.choix[d.bonne])} ».</p>${explic}<p class="meta">Un nouveau défi demain.</p>`; return; }
    zone.innerHTML = `${entete}<form class="choix-defi">${D.ordreChoix(d, auj).map((i) => `<label class="case"><input type="radio" name="dj" value="${i}"> ${esc(d.choix[i])}</label>`).join('')}<p class="actions"><button type="submit" class="btn">Valider</button>${d.indice ? ' <button type="button" class="btn sec indice-defi">Un indice</button>' : ''}</p></form>${d.indice ? `<p class="indice" hidden>💡 ${esc(d.indice)}</p>` : ''}<p class="retour" aria-live="polite"></p>`;
    const bi = zone.querySelector('.indice-defi'); if (bi) bi.addEventListener('click', () => { zone.querySelector('.indice').hidden = false; bi.disabled = true; });
    zone.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault(); const c = zone.querySelector('input[name=dj]:checked'), r = zone.querySelector('.retour'); if (!c) { r.className = 'retour ko'; r.textContent = 'Choisis une réponse.'; return; }
      if (Number(c.value) !== d.bonne) { r.className = 'retour ko'; r.textContent = "✖ Pas tout à fait : réessaie (tu peux changer de réponse)."; return; }
      const e = lire(), avant = snap(e), t = new Date().toISOString(), xp = cfg.xp.qcm * cfg.regles.defiMultiplicateur, gains = [[`Défi du jour (×${cfg.regles.defiMultiplicateur})`, xp]];
      if (!e.bonus.some((b) => b.id === cle)) { e.bonus.push({ id: cle, p: PISTE, xp, raison: 'Défi du jour', t }); jourEtSerie(e, PISTE, t, gains); ecrire(e); toast(`<b>+${gains.reduce((s, x) => s + x[1], 0)} XP</b><br>${gains.map((x) => `${esc(x[0])} : +${x[1]}`).join('<br>')}`, gains.length > 1); const apres = snap(e); if (apres.g > avant.g || pistes.some((p) => apres.p[p] > avant.p[p])) setTimeout(() => felicitations(avant, apres), 700); maj(); }
      zone.innerHTML = `${entete}<p class="retour ok">✔ Bonne réponse : « ${esc(d.choix[d.bonne])} ».</p>${explic}<p class="meta">Un nouveau défi demain.</p>`;
    });
  }

  // ---------- profil appliqué à la page ----------
  const AMB_VARS = ['--bg', '--panel', '--ink', '--muted', '--line', '--accent-vif', '--code-bg', '--ok', '--ok-soft', '--warn', '--warn-soft', '--bad', '--bad-soft'];
  function appliquerProfil(e) {
    const c = e.profil.couleur, sombre = matchMedia('(prefers-color-scheme: dark)').matches, r = document.documentElement, C = window.QDDCouleurs, ent = cfg.couleurs.find((x) => x.c === c) || {};
    for (const v of AMB_VARS) r.style.removeProperty(v); r.style.removeProperty('color-scheme');
    if (window.QDDAmbiance) window.QDDAmbiance.appliquer(ent.ambiance || (ent.rarete && window.QDDAmbiance.ids.includes(ent.theme)) ? ent.theme : null);   // calque animé (livres, chaudron, bougies), désactivable
    if (ent.ambiance) {   // une AMBIANCE a sa propre palette sombre (contrastes AA vérifiés par test) : elle remplace les couleurs du site
      const A = ent.ambiance; r.dataset.theme = ent.theme; delete r.dataset.rarete; r.classList.remove('teinte'); r.style.setProperty('color-scheme', 'dark');
      Object.entries({ '--bg': A.bg, '--panel': A.panel, '--ink': A.ink, '--muted': A.muted, '--line': A.line, '--accent': A.accent, '--accent-vif': A.accent, '--accent-ink': A.accentInk, '--accent-soft': `color-mix(in srgb, ${A.accent} 16%, ${A.panel})`, '--code-bg': `color-mix(in srgb, ${A.bg} 70%, #000)`, '--ok': '#6fd6a1', '--ok-soft': '#12372a', '--warn': '#f2c36b', '--warn-soft': '#3a2d10', '--bad': '#ff9d94', '--bad-soft': '#40201e' }).forEach(([k, v]) => r.style.setProperty(k, v)); return;
    }
    r.dataset.theme = ent.theme || ''; if (!ent.theme) delete r.dataset.theme; if (ent.rarete) r.dataset.rarete = ent.rarete; else delete r.dataset.rarete; r.classList.toggle('teinte', c !== (cfg.couleurs[0] || {}).c);
    // la couleur par défaut (« Bleu ») laisse la feuille de style choisir son accent (A13) ; seul un choix de l'élève le remplace
    if (c === (cfg.couleurs[0] || {}).c) { for (const v of ['--accent', '--accent-ink', '--accent-soft', '--accent-vif']) r.style.removeProperty(v); return; }
    // une couleur VIVE (néon, citron vert…) décore (liseré, barres, avatar) ; le texte, les liens et les boutons prennent la même teinte ajustée pour rester lisibles (≥ 4,5 : 1)
    const txt = C.lisible(c, sombre ? C.FOND_SOMBRE : C.FOND_CLAIR);
    r.style.setProperty('--accent', txt); r.style.setProperty('--accent-ink', C.encre(txt)); r.style.setProperty('--accent-vif', c); r.style.setProperty('--accent-soft', `color-mix(in srgb, ${txt} 13%, var(--panel))`);
  }
  const avatarHtml = (p, grand) => `<span class="avatar cadre-${esc(p.cadre)} ${grand ? 'grand' : ''}" aria-hidden="true"><span class="av-in">${window.QDDAvatar.svg(p.avatar, p.couleur)}</span></span>`;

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
    document.querySelectorAll('[data-reprendre-global]').forEach((z) => { const d = e.dernier._, caches = window.QDDAffichage ? window.QDDAffichage.masques() : []; if (d && d.href && d.titre && !caches.some((c) => d.href.includes('/' + c + '/'))) { z.innerHTML = carteReprise(d); z.style.setProperty('--c', d.couleur || ''); z.hidden = false; } else z.hidden = true; });
    document.querySelectorAll('[data-profil-mini]').forEach((el) => {
      const obj = e.profil.objectif, f = faitsSemaine(e);
      el.innerHTML = `<div class="pm">${avatarHtml(e.profil, true)}<div><b>${e.profil.pseudo ? esc(e.profil.pseudo) : 'Voyageur·se'}</b> · niveau ${ng} <span class="meta">(${xp} XP)</span><div class="barre nvb"><i style="width:${Math.round(100 * (xp - seuil(ng)) / (seuil(ng + 1) - seuil(ng)))}%"></i></div><p class="meta">Objectif de la semaine : ${f} / ${obj} exercices${f >= obj ? ' ✔ atteint' : ''} · <a href="profil.html">ton profil et tes récompenses</a></p></div></div>`;
    });
    const pr = document.querySelector('[data-profil]'); if (pr && !pr.dataset.edition) profil(pr, e);
    document.dispatchEvent(new CustomEvent('qdd:maj'));   // lecon.js et parcours.js mettent leur affichage à jour
  }
  // carte « Dernière leçon » : même contenu sur l'accueil et sur la page du parcours ; aux couleurs du module de la leçon
  const carteReprise = (d) => { const fin = d.nb && d.etape >= d.nb - 1, pct = d.nb ? Math.round(100 * (d.etape + 1) / d.nb) : 0; return `<p class="reprendre-t">${ico('footprints')} Dernière leçon</p><p class="reprendre-l">${d.module ? `<span class="meta">${esc(d.module)}</span><br>` : ''}<b>${esc(d.titre)}</b>${d.nb ? ` — ${fin ? 'terminée' : d.etape === 0 ? 'présentation' : `étape ${d.etape} sur ${d.nb - 2}${d.etapeTitre ? ' : ' + esc(d.etapeTitre) : ''}`}` : ''}</p>${d.nb ? `<div class="barre" aria-hidden="true"><i style="width:${pct}%"></i></div>` : ''}<p><a class="btn" href="${esc(d.href)}${d.nb && !fin ? '#etape-' + d.etape : ''}">${fin ? 'Revoir la leçon' : 'Reprendre la leçon'}</a></p>`; };
  // quitter le mode créateur : un choix pas encore gagné est remplacé par le premier choix disponible de sa catégorie
  function reverrouiller(e) {
    const ng = niveauDe(xpTotal(e)), P = cfg.personnage, av = e.profil.avatar, niv = (x) => (x.piste ? niveauDe(xpPiste(e, x.piste)) : ng), ok = (liste, v, k) => { const x = liste.find((y) => (y.id ?? y.c) === v); return x && niv(x) >= x.niveau ? v : (liste.find((y) => niv(y) >= y.niveau) || liste[0])[k]; };
    av.peau = ok(P.peaux, av.peau, 'c'); av.tete = ok(P.tetes, av.tete, 'id'); av.cheveux = ok(P.cheveux, av.cheveux, 'id'); av.couleurCheveux = ok(P.couleursCheveux, av.couleurCheveux, 'c'); av.accessoire = ok(P.accessoires, av.accessoire, 'id'); av.compagnon = ok(P.compagnons, av.compagnon, 'id');
    e.profil.couleur = ok(cfg.couleurs, e.profil.couleur, 'c'); e.profil.cadre = ok(cfg.cadres, e.profil.cadre, 'id');
  }
  const profilHref = () => (PISTE ? (document.body.dataset.lecon ? '../../' : '../') : '') + 'profil.html';
  const toast = (t, long) => { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); } el.innerHTML = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, long ? 6000 : 3600); };

  // ---------- niveau gagné : fenêtre de félicitations + confettis ----------
  function felicitations(avant, apres) {
    const lignes = []; let titre = '', recompenses = [];
    for (let n = avant.g + 1; n <= apres.g; n++) { recompenses.push(...recompensesDe(n)); titre = `Niveau général ${n} !`; }
    for (const p of pistes) for (let n = avant.p[p] + 1; n <= apres.p[p]; n++) recompenses.push(...recompensesDe(n, p).map((r) => `${r} (niveau ${n} en ${p.toUpperCase()})`));
    for (const p of pistes) if (apres.p[p] > avant.p[p]) lignes.push(`<p>${ico('award')} Nouveau titre en <b>${p.toUpperCase()}</b> : <b>${esc(titrePiste(p, apres.p[p]))}</b> (niveau ${apres.p[p]})</p>`);
    if (!titre) titre = `Niveau ${apres.p[PISTE] || ''} en ${PISTE.toUpperCase()} !`;
    const msg = cfg.messages[String(apres.g)] && apres.g > avant.g ? `<p>${esc(cfg.messages[String(apres.g)])}</p>` : '';
    const d = document.createElement('dialog'); d.className = 'niveau-up';
    d.innerHTML = `<div class="confettis" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<span style="left:${(i * 37) % 100}%;background:hsl(${(i * 53) % 360} 85% 55%);animation-delay:${(i % 10) * .12}s"></span>`).join('')}</div><h2>${ico('trophy')} ${esc(titre)}</h2>${msg}${lignes.join('')}${recompenses.length ? `<p><b>Débloqué :</b></p><ul>${recompenses.map((r) => `<li>${r}</li>`).join('')}</ul><p class="meta">Choisis-les dans ton <a href="${profilHref()}">profil</a>.</p>` : ''}<p><button class="btn" value="ok">Continuer</button></p>`;
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.querySelector('button').addEventListener('click', () => d.close());
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  // ---------- exercices ----------
  const norm = (s) => String(s).replace(/\s+/g, '').replace(/'/g, '"');
  function essai(ex, ok, texteOk, texteKo) {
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
    const OK = { trou: 'Code complet et juste.', ordre: 'Dans le bon ordre.', associer: 'Toutes les paires sont justes.', corriger: 'Code corrigé : bravo.', commande: 'Commande reconnue (ou sortie comparée par toi) : bravo.' }, KO = { trou: 'Corrige les cases en rouge.', ordre: 'Cet ordre ne marche pas encore : chaque ligne doit utiliser ce que la précédente a créé.', associer: 'Certaines paires sont fausses (cases en rouge) : corrige-les et revérifie.', corriger: "Ce n'est pas encore ça : relis le message du moteur (« Ce que le moteur répond »), cherche ce qui ne va pas et réessaie." };
    r.className = 'retour ' + (ok ? 'ok' : 'ko'); r.textContent = ok ? '✔ ' + (texteOk || OK[g] || 'Bonne réponse.') : '✖ ' + (texteKo || KO[g] || "Pas tout à fait : relis la leçon, ouvre l'indice et réessaie.");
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
  // lecture bornée : un lien malveillant ne doit pas pouvoir faire gonfler la mémoire (bombe de décompression) ; le contenu décodé est ensuite VALIDÉ par nettoyer()
  const MAX = 600000;
  async function lireBorne(flux) { const r = flux.getReader(), morceaux = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX) { r.cancel(); throw new Error('trop gros'); } morceaux.push(value); } const u = new Uint8Array(n); let k = 0; for (const m of morceaux) { u.set(m, k); k += m.length; } return new TextDecoder().decode(u); }
  async function decoder(code) {
    const c = code.trim().replace(/^.*#reprise=/, ''), k = c.slice(0, 2); if (c.length > MAX || !/^[zp]\.[\w-]+$/.test(c)) throw new Error('code invalide');
    const bytes = unb64(c.slice(2)), texte = k === 'z.' ? await lireBorne(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))) : new TextDecoder().decode(bytes);
    const o = JSON.parse(texte);
    if (!o || typeof o.ex !== 'object' || Array.isArray(o.ex)) throw new Error('sauvegarde invalide');
    return nettoyer(o);
  }
  // un lien ou un fichier reçu est FUSIONNÉ avec la progression de cet appareil : on garde le meilleur de chaque côté, rien ne diminue
  const fusionnerEtSauver = (recu) => { const avant = lire(), fus = Etat.fusionner(avant, recu); ecrire(fus); return { avant, fus }; };
  const resume = (x) => `${nb(x)} exercice${nb(x) > 1 ? 's' : ''} réussi${nb(x) > 1 ? 's' : ''}, ${xpTotal(x)} XP`;
  async function repriseDepuisLien() {
    const m = location.hash.match(/^#reprise=(.+)$/); if (!m) return; if (apercu) { history.replaceState(null, '', location.pathname); refuseEnApercu(); return; }
    try { const n = await decoder(m[1]); history.replaceState(null, '', location.pathname); const { avant, fus } = fusionnerEtSauver(n); toast(`Progression reprise ✔ (${resume(avant)} ici + ${resume(n)} dans le lien → ${resume(fus)}) : rien n'a été perdu`, true); maj(); }
    catch { toast('Ce lien de reprise est invalide ou incomplet.'); }
  }

  // ---------- messages sur l'état de la progression (copie de secours, mise à jour, version plus récente) ----------
  function bandeau(html, classe) { const d = document.createElement('div'); d.className = 'bandeau-etat ' + (classe || ''); d.setAttribute('role', 'status'); d.innerHTML = html; (document.getElementById('contenu') || document.body).prepend(d); return d; }
  function messagesEtat() {
    const e = lire(), derniere = (cfg.nouveautes || []).slice(-1)[0];
    if (alerte && alerte.type === 'illisible') { const k = Object.keys(localStorage).filter((x) => x.startsWith(CLE + ':secours-illisible')).sort().pop(); bandeau(`${ico('triangle-alert')} <div><b>Ta progression n'a pas pu être lue sur cet appareil</b> (les données du navigateur sont abîmées). Je n'ai rien effacé : une copie de secours est gardée. <button type="button" class="chip" data-act="secours" data-cle="${esc(k || '')}">${ico('download')} Télécharger la copie</button> <button type="button" class="chip" data-act="fermer-bandeau">Compris</button></div>`, 'alerte'); return; }
    if (alerte && alerte.type === 'trop-recent') { bandeau(`${ico('triangle-alert')} <div><b>Cette page est plus ancienne que ta progression enregistrée.</b> Je n'y touche pas pour ne rien abîmer : recharge la page (Ctrl+F5) pour avoir la dernière version du site.</div>`, 'alerte'); return; }
    const aDuContenu = nb(e) > 0 || xpTotal(e) > 0;
    let dejaVue = false; try { dejaVue = sessionStorage.getItem('qdd:banniere-vue') === '1'; sessionStorage.setItem('qdd:banniere-vue', '1'); } catch { /* */ }   // T-22 : une seule fois par visite, jusqu'à « Compris »
    if (derniere && aDuContenu && e.vu.nouveautes !== derniere.id && !dejaVue) {
      const idx = (cfg.nouveautes || []).findIndex((n) => n.id === e.vu.nouveautes), liste = (cfg.nouveautes || []).slice(idx + 1);
      const b = bandeau(`${ico('circle-check')} <div><b>Le site a été mis à jour : ta progression est conservée.</b>${liste.length ? `<ul>${liste.map((n) => `<li><b>${esc(n.titre)}</b> — ${esc(n.texte)}</li>`).join('')}</ul>` : ''}<button type="button" class="chip" data-act="vu-nouveautes">Compris</button></div>`, 'ok');
      b.dataset.derniere = derniere.id;
    }
  }

  // ---------- page profil ----------
  let persoOuvert = false;   // le dépliant « personnaliser » reste ouvert quand on enchaîne les essais (la page se redessine à chaque choix)
  document.addEventListener('toggle', (ev) => { if (ev.target.matches && ev.target.matches('details.perso')) persoOuvert = ev.target.open; }, true);
  function profil(el, e) {
    const ng = niveauDe(xpTotal(e)), xp = xpTotal(e), liste = exos(), titreEx = (id) => { const x = liste.find((y) => y.id === id); return x ? x.question.replace(/\s+/g, ' ').slice(0, 60) : id; };
    const crea = tout(), A = window.QDDAvatar, av = e.profil.avatar, P = cfg.personnage;
    const ouvert = (it) => crea || niveauPour(e, it) >= it.niveau;
    // un bouton de choix : miniature dessinée, nom, verrou si le niveau n'est pas atteint (sauf en mode créateur)
    const bouton = (cle, val, it, vignette, actif, cat) => { const o = ouvert(it); return `<button type="button" class="choix-pf ${actif ? 'actif' : ''} ${!o ? 'verrou' : ''}" ${cat === 'av' ? `data-av="${cle}"` : `data-set="${cle}"`} data-val="${esc(val)}" ${o ? '' : 'disabled'} title="${o ? esc(it.nom) : 'Débloqué au niveau ' + etiquetteNiv(it)}" aria-pressed="${actif}"><em class="coin-niv" aria-hidden="true">${it.piste ? ({ r: 'R', sql: 'SQL', python: 'Py' }[it.piste] || it.piste) + ' · ' + it.niveau : 'niv. ' + it.niveau}</em><span class="vignette">${o ? vignette : ico('lock')}</span><small>${esc(it.nom)}</small></button>`; };
    const parNiveau = (liste) => [...liste].sort((a, b) => a.niveau - b.niveau);   // du plus facile au plus rare : on voit l'ordre de déblocage (le tri est stable)
    const mini = (patch) => `<span class="avatar mini"><span class="av-in">${A.svg({ ...av, ...patch }, e.profil.couleur)}</span></span>`;
    const pastille = (c, it) => `<span class="pastille-c${it && it.theme && it.theme !== 'neon' ? ' t-' + esc(it.theme) : ''}${it && it.theme === 'neon' ? ' neon' : ''}" style="background:${esc(c)}"></span>${it && it.rarete ? `<span class="rarete rarete-${it.rarete === 'rare' ? 'rare' : 'legende'}">${esc(it.rarete)}</span>` : ''}`;
    const groupe = (titre, items, cle, vign, valeur) => `<h3>${titre}</h3><div class="choix-grille">${items.map((it) => bouton(cle, valeur(it), it, vign(it), av[cle] === valeur(it), 'av')).join('')}</div>`;
    const journal = [...Object.entries(e.ex).filter(([, v]) => v.ok && v.t).map(([id, v]) => ({ t: v.t, xp: v.g || 0, r: 'Exercice réussi : ' + titreEx(id), p: v.p })), ...e.bonus.map((b) => ({ t: b.t, xp: b.xp, r: b.raison, p: b.p }))].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 15);
    const suivantes = recompensesDe(ng + 1);
    el.innerHTML = `<div class="grille-pf"><section class="carte-pf"><h2>Mon profil</h2><div class="pm">${avatarHtml(e.profil, true)}<label>Pseudo (reste sur cet appareil)<br><input type="text" data-set-input="pseudo" maxlength="24" value="${esc(e.profil.pseudo)}" placeholder="Ex. Camille, ou rien du tout"></label></div>
      ${crea ? `<p class="bandeau-createur" role="status">${ico('sparkles')} Aperçu administrateur : tout est débloqué. Ta vraie progression ne change pas.</p>` : ''}
      <details class="perso" ${persoOuvert ? 'open' : ''}><summary>${ico('wand-sparkles')} Personnaliser mon personnage et mes couleurs</summary>
        <h3>Personnage <span class="meta">(le compagnon prend la place du personnage)</span></h3><div class="choix-grille">${(P.humains || []).map((h) => bouton('humain', h.id, h, mini({ compagnon: 'aucun', humain: h.id }), av.compagnon === 'aucun' && (av.humain || 'homme') === h.id, 'av')).join('')}${parNiveau(P.compagnons.filter((x) => x.id !== 'aucun')).map((it) => bouton('compagnon', it.id, it, mini({ compagnon: it.id }), av.compagnon === it.id, 'av')).join('')}</div>
        <h3>Accessoire</h3><div class="choix-grille">${parNiveau(P.accessoires.filter((it) => A.compatible(av.compagnon, it.id, av.humain))).map((it) => bouton('accessoire', it.id, it, mini({ accessoire: it.id }), av.accessoire === it.id, 'av')).join('')}</div>
        <p class="meta">${av.compagnon !== 'aucun' ? 'Certains accessoires ne vont qu\'aux humains (pas de barbe sur un animal).' : 'Choisis un animal pour qu\'il prenne ta place : il portera lui aussi les accessoires.'}</p>
        <h3>Couleur du site</h3><p class="meta"><label class="case"><input type="checkbox" data-ambiance-anim ${(() => { try { return localStorage.getItem('qdd:ambiance-off') === '1' ? '' : 'checked'; } catch { return 'checked'; } })()}> Animations des thèmes (livres, chaudron, bougies, étoiles, aurores, bulles…)</label></p><div class="choix-grille">${parNiveau(cfg.couleurs).map((c) => bouton('couleur', c.c, c, pastille(c.c, c), e.profil.couleur === c.c, 'set')).join('')}</div>
      <h3>Cadre</h3><div class="choix-grille">${parNiveau(cfg.cadres).map((c) => bouton('cadre', c.id, c, `<span class="avatar cadre-${c.id} mini"><span class="av-in">${A.svg(av, e.profil.couleur)}</span></span>`, e.profil.cadre === c.id, 'set')).join('')}</div>
      
    
      </details>
    </section>
    <section class="carte-pf"><h2>Niveau général ${ng}</h2><div class="barre nvb"><i style="width:${Math.round(100 * (xp - seuil(ng)) / (seuil(ng + 1) - seuil(ng)))}%"></i></div><p class="meta">${xp} XP · encore ${seuil(ng + 1) - xp} XP pour le niveau ${ng + 1}${suivantes.length ? ` : ${suivantes.join(', ')}` : ''}.</p>
      ${pistes.map((p) => `<div data-cours="${p}"><h3>${p.toUpperCase()}</h3>${barreNiveau(e, p, false)}</div>`).join('')}
      <h3>Objectif de la semaine</h3><p><label>Exercices à réussir : <input type="number" min="1" max="100" data-set-input="objectif" value="${e.profil.objectif}" style="width:5em"></label> — <b>${faitsSemaine(e)}</b> réussis depuis lundi${faitsSemaine(e) >= e.profil.objectif ? ' ✔' : ''}.</p>
      <h3>Comment gagner de l'XP</h3><ul class="meta"><li>Réponse juste : QCM ${cfg.xp.qcm}, prédiction ${cfg.xp.predire}, code à trous ${cfg.xp.trou}, remise en ordre ${cfg.xp.ordre}, association ${cfg.xp.associer}, code à corriger ${cfg.xp.corriger}, commande à écrire ${cfg.xp.commande}.</li><li>Étape de leçon terminée (lecture) : +${cfg.regles.etapeLue}, une fois par étape.</li><li>Du premier coup, sans indice : +${cfg.regles.premierCoup}.</li><li>Défi du jour : points doublés.</li><li>Série (à partir de 2 jours) : +${cfg.regles.serieParJour} par jour de série, jusqu'à ${cfg.regles.serieMax}, une fois par jour.</li><li>Leçon terminée : +${cfg.regles.leconTerminee}.</li></ul></section>
    <section class="carte-pf"><h2>Journal d'expérience</h2>${journal.length ? `<ul class="journal">${journal.map((j) => `<li><b>+${j.xp}</b> ${esc(j.r)} <span class="meta">${esc(j.p || '')} · ${new Date(j.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></li>`).join('')}</ul>` : '<p class="meta">Rien pour l\'instant : réussis un exercice !</p>'}</section>
    <section class="carte-pf large"><h2>Badges</h2>${cfg.medailles !== false ? '<p class="meta">Une médaille gagnée arrive ternie : <b>frotte-la</b> (souris, doigt, ou Entrée) pour la nettoyer, puis <b>fais-la tourner</b> en glissant. <b>La patine revient 10 minutes après le nettoyage</b>, même si tu fermes la page : repasse la frotter quand tu veux.</p><p><button type="button" class="btn sec" data-act="nettoyer-tout">Tout nettoyer d\'un coup</button></p>' : ''}<div class="badges">${BADGES.map((x, k) => ({ x, k, tier: x.tier || (k < 3 ? 'bronze' : k < 6 ? 'argent' : 'or') })).sort((a, b) => ['bronze', 'argent', 'or'].indexOf(a.tier) - ['bronze', 'argent', 'or'].indexOf(b.tier) || a.k - b.k).map(({ x, tier }) => { const g = tout() || x.ok(e), etiq = `${x.nom} : gagnée. ${x.desc} Frotte pour la nettoyer (Entrée : d'un coup).`; return `<div class="insigne ${g ? 'gagne' : ''}">${g && cfg.medailles !== false ? `<div class="med ${tier}" data-medaille="${esc(x.id)}" data-icone="${esc(x.i)}" data-nom="${esc(x.nom)}" data-date="${esc(aujourdhui().split('-').reverse().join('/'))}" data-etiquette="${esc(etiq)}" tabindex="0" role="img" aria-label="${esc(etiq)}"></div>` : `<div class="medaille" aria-hidden="true">${ico(x.i)}</div>`}<div><strong>${x.nom}</strong> ${g ? '<span class="badge ok">gagné</span>' : '<span class="badge">à gagner</span>'}<br><span class="meta">${x.desc}</span></div></div>`; }).join('')}</div></section>
    <section class="carte-pf large"><h2>Reprendre sur un autre appareil</h2><p class="meta">Pas de compte, pas de serveur : ta progression est encodée dans un lien. Ouvre ce lien sur l'autre appareil et elle s'y installe. Garde-le pour toi : il contient ton pseudo et tes résultats.</p>
      <div class="btns"><button type="button" class="btn" data-act="lien">Créer mon lien de reprise</button><button type="button" class="btn sec" data-act="restaurer">Restaurer depuis un code ou un lien</button></div>
      <h3>Sauvegarde dans un fichier</h3><p class="meta">Un fichier à garder (clé USB, mail à toi-même) : il te protège si tu effaces les données du navigateur ou si tu changes d'appareil. L'importer <b>fusionne</b> : on garde le meilleur de chaque côté, rien ne diminue.</p>
      <div class="btns"><button type="button" class="btn" data-act="exporter">${ico('download')} Exporter ma progression</button><label class="btn sec fichier">${ico('upload')} Importer un fichier<input type="file" accept="application/json,.json" data-act-fichier hidden></label><button type="button" class="btn sec" data-act="effacer">Tout effacer sur cet appareil</button></div>
      <textarea class="sauv" id="zone-reprise" aria-label="Lien ou code de reprise" placeholder="Le lien apparaît ici. Pour restaurer, colle un lien ou un code ici puis clique « Restaurer »."></textarea><p class="meta" id="etat-reprise" role="status"></p>
      <details class="ou-progression"><summary>${ico('info')} Où est ma progression ? Quelles sont les limites ?</summary><ul><li>Elle est gardée <b>dans ce navigateur, sur cet appareil</b> : aucun serveur ne la voit, personne d'autre ne peut la lire.</li><li>Elle disparaît si tu effaces les données du navigateur (cookies et « données de sites »), en navigation privée, ou si tu changes de navigateur ou d'appareil sans lien de reprise ni fichier.</li><li>Elle est liée à l'<b>adresse</b> du site : si l'adresse change, la progression ne suit pas toute seule (exporte-la avant, importe-la après).</li><li>Une mise à jour du site ne la touche pas : elle est migrée automatiquement, et une copie de secours est gardée à chaque migration.</li></ul></details></section></div>`;
  }
  document.addEventListener('change', async (ev) => {
    const f = ev.target; if (f.matches && f.matches('[data-act-fichier]')) {
      const s = document.getElementById('etat-reprise'), fichier = f.files && f.files[0]; f.value = ''; if (!fichier) return; if (apercu) { refuseEnApercu(); return; }
      try { if (fichier.size > 1500000) throw new Error('fichier trop gros'); const n = Etat.lireExport(await fichier.text()), { avant, fus } = fusionnerEtSauver(n); const m = `Fichier importé et fusionné ✔ (${resume(avant)} ici + ${resume(n)} dans le fichier → ${resume(fus)}).`; s.textContent = m; toast(m, true); maj(); }
      catch (x) { const m = 'Import impossible : ' + (x.message || 'fichier invalide') + '. Rien n\'a été modifié.'; s.textContent = m; toast(m, true); }
      return;
    }
    if (ev.target.matches && ev.target.matches('[data-ambiance-anim]')) { try { localStorage.setItem('qdd:ambiance-off', ev.target.checked ? '0' : '1'); } catch { /* */ } maj(); return; }
    const t = ev.target; if (!t.dataset || !t.dataset.setInput) return; const e = lire();
    if (t.dataset.setInput === 'pseudo') e.profil.pseudo = t.value.trim().slice(0, 24); else e.profil.objectif = Math.max(1, Math.min(100, Number(t.value) || 10));
    ecrire(e); maj();
  });

  // ---------- clics ----------
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.av) { const e = lire(); e.profil.avatar[b.dataset.av] = b.dataset.val; if (b.dataset.av === 'humain') e.profil.avatar.compagnon = 'aucun'; if (!window.QDDAvatar.compatible(e.profil.avatar.compagnon, e.profil.avatar.accessoire, e.profil.avatar.humain)) e.profil.avatar.accessoire = 'aucun'; ecrire(e); maj(); return; }
    if (b.dataset.act === 'hasard') { const e = lire(), ng = niveauDe(xpTotal(e)), P = cfg.personnage, dispo = (liste) => liste.filter((x) => tout() || niveauPour(e, x) >= x.niveau), au = (liste) => { const d = dispo(liste); return d[Math.floor(Math.random() * d.length)]; }; const a = e.profil.avatar; a.humain = au(P.humains || [{ id: 'homme' }]).id; a.peau = au(P.peaux).c; a.tete = au(P.tetes).id; a.cheveux = au(P.cheveux).id; a.couleurCheveux = au(P.couleursCheveux).c; a.accessoire = au(P.accessoires).id; a.compagnon = au(P.compagnons).id; ecrire(e); maj(); return; }
    if (b.dataset.set) { const e = lire(); e.profil[b.dataset.set] = b.dataset.val; ecrire(e); maj(); return; }
    if (apercu && ['lien', 'restaurer', 'exporter'].includes(b.dataset.act)) { refuseEnApercu(); return; }
    if (b.dataset.act === 'lien') { const t = document.getElementById('zone-reprise'), code = await coder(lire()); t.value = location.origin + location.pathname.replace(/[^/]*$/, '') + 'profil.html#reprise=' + code; t.select(); try { await navigator.clipboard.writeText(t.value); document.getElementById('etat-reprise').textContent = 'Lien copié ✔ (colle-le dans un message à toi-même, ou garde-le en favori).'; } catch { document.getElementById('etat-reprise').textContent = 'Sélectionné : copie-le avec Ctrl+C.'; } return; }
    if (b.dataset.act === 'restaurer') { const s = document.getElementById('etat-reprise'); try { const n = await decoder(document.getElementById('zone-reprise').value), { fus } = fusionnerEtSauver(n); const m = `Progression reprise et fusionnée ✔ (${resume(fus)})`; s.textContent = m; toast(m); maj(); } catch { s.textContent = 'Code invalide : colle un lien ou un code complet.'; } return; }
    if (b.dataset.act === 'exporter') { const e = lire(); telecharger(`qdd-progression-${aujourdhui()}.json`, Etat.exporter(e)); const m = `Fichier créé (${resume(e)}). Garde-le précieusement.`; document.getElementById('etat-reprise').textContent = m; toast(m); return; }
    if (b.dataset.act === 'secours') { const t = b.dataset.cle && localStorage.getItem(b.dataset.cle); if (t) telecharger('qdd-copie-de-secours.json', t); return; }
    if (b.dataset.act === 'fermer-bandeau') { b.closest('.bandeau-etat').remove(); return; }
    if (b.dataset.act === 'vu-nouveautes') { const d = b.closest('.bandeau-etat'), e = lire(); e.vu.nouveautes = d.dataset.derniere; ecrire(e); d.remove(); return; }
    if (b.dataset.act === 'effacer') { if (confirm('Effacer toute ta progression sur cet appareil ?\n\n(Une copie de secours reste gardée dans ce navigateur ; tu peux aussi d\'abord exporter ta progression.)')) { try { const t = localStorage.getItem(CLE); if (t) secours('efface-' + aujourdhui(), t); localStorage.removeItem(CLE); } catch { /* */ } maj(); } return; }
    if (b.matches('[data-copier]')) { const cible = b.closest('[data-copiable]').querySelector('[data-code]'); try { await navigator.clipboard.writeText(cible.textContent); b.textContent = 'Copié ✔'; const rid = b.closest('[data-recette-id]'); if (rid) { const e = lire(); e.recettes[rid.dataset.recetteId] = true; ecrire(e); maj(); } } catch { b.textContent = 'Copie impossible'; } setTimeout(() => { b.textContent = 'Copier le code'; }, 1800); return; }
    if (b.matches('[data-chip]')) { const g = b.closest('[data-chips]'); const actif = b.getAttribute('aria-pressed') === 'true'; g.querySelectorAll('[data-chip]').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(!actif)); filtrer(); return; }
    const ex = b.closest('.ex'); if (!ex) return;
    const genre = ex.dataset.genre;
    if (b.matches('.verif')) {
      if (genre === 'qcm' || genre === 'predire') { const c = ex.querySelector('input:checked'); if (!c) { const r = ex.querySelector('.retour'); r.className = 'retour ko'; r.textContent = 'Choisis une réponse.'; return; } essai(ex, Number(c.value) === Number(ex.dataset.reponse)); }
      if (genre === 'trou') { const att = JSON.parse(ex.dataset.reponses); let bons = 0; const vides = [...ex.querySelectorAll('input[data-i]')].filter((i) => !i.value.trim()).length, casse = [...ex.querySelectorAll('input[data-i]')].filter((i) => i.value.trim() && !att[Number(i.dataset.i)].some((r) => norm(r) === norm(i.value)) && att[Number(i.dataset.i)].some((r) => norm(r).toLowerCase() === norm(i.value).toLowerCase())).length; ex.dataset.detail = vides ? `Il reste ${vides} case${vides > 1 ? 's' : ''} vide${vides > 1 ? 's' : ''}.` : casse ? 'Presque : attention aux majuscules et minuscules (R et SQL les distinguent souvent).' : '';
        ex.querySelectorAll('input[data-i]').forEach((inp) => { const ok = att[Number(inp.dataset.i)].some((r) => norm(r) === norm(inp.value)); inp.classList.toggle('juste', ok); inp.classList.toggle('faux', !ok); inp.setAttribute('aria-invalid', String(!ok)); if (ok) bons++; }); essai(ex, bons === att.length, null, ex.dataset.detail || null); }
      if (genre === 'associer') { const att = JSON.parse(ex.dataset.paires); let bons = 0; ex.querySelectorAll('select[data-i]').forEach((sel) => { const ok = sel.value === att[Number(sel.dataset.i)][1]; sel.classList.toggle('juste', ok); sel.classList.toggle('faux', !ok); sel.setAttribute('aria-invalid', String(!ok)); if (ok) bons++; }); const vides = [...ex.querySelectorAll('select[data-i]')].filter((x) => !x.value).length; essai(ex, bons === att.length, null, vides ? `Il reste ${vides} ligne${vides > 1 ? 's' : ''} sans réponse : choisis une réponse pour chacune.` : null); }
      if (genre === 'corriger') {
        const zone = ex.querySelector('textarea'), brutes = JSON.parse(ex.dataset.solutions), C = window.QDDCommande, att = ex.querySelector('.sortie-attendue'), canon = (c) => { const n = C && C.normaliser(c, ex.dataset.piste || 'r'); return n && !n.erreur ? n.canon : null; };
        const v = canon(zone.value), ok = brutes.map(norm).includes(norm(zone.value)) || (v !== null && brutes.some((x) => canon(x) === v));   // espaces, guillemets, = ou <-, %>% ou |>, ordre des arguments nommés sans effet…
        zone.classList.toggle('juste', ok); zone.classList.remove('faux');
        if (ok) { if (att) att.hidden = true; essai(ex, true); }
        else if (att) { ex.dataset.indiceVu = '1'; const ret = ex.querySelector('.retour'); ret.className = 'retour inc'; ret.textContent = 'Correction non reconnue : ça ne veut pas dire qu\'elle est fausse, seulement que je ne la retrouve pas parmi mes écritures acceptées.'; att.hidden = false; }
        else essai(ex, false, null, "Je ne reconnais pas cette correction (elle peut être juste écrite autrement) : relis le message du moteur, compare avec ta console et réessaie.");
      }
      if (genre === 'commande') {   // rien n'est exécuté : la commande est comparée à des écritures acceptées (assets/commande.js) ; non reconnue ≠ fausse
        const zone = ex.querySelector('textarea'), r = window.QDDCommande.evaluer(zone.value, JSON.parse(ex.dataset.spec)), ret = ex.querySelector('.retour'), att = ex.querySelector('.sortie-attendue');
        if (r.statut === 'ok') { zone.classList.add('juste'); att.hidden = true; essai(ex, true, 'Commande reconnue : bravo.'); }
        else {
          zone.classList.remove('juste'); att.hidden = r.statut === 'vide'; if (r.statut !== 'vide') ex.dataset.indiceVu = '1';
          ret.className = 'retour inc'; ret.replaceChildren();
          const t = document.createElement('p'); t.textContent = r.statut === 'vide' ? 'Écris d\'abord ta commande.' : 'Commande non reconnue : ça ne veut pas dire qu\'elle est fausse, seulement que je ne la retrouve pas dans mes écritures acceptées.'; ret.append(t);
          if (r.messages.length && r.statut !== 'vide') { const ul = document.createElement('ul'); r.messages.forEach((m) => { const li = document.createElement('li'); li.textContent = m.texte; ul.append(li); }); ret.append(ul); }
        }
      }
      if (genre === 'ordre') { const l = [...ex.querySelectorAll('ol.lignes li code')].map((c) => c.textContent); essai(ex, JSON.stringify(l) === JSON.stringify(JSON.parse(ex.dataset.ordre))); }
    }
    if (b.matches('.confirmer-console')) { const z = ex.querySelector('textarea'); if (z && z.value.trim()) { ex.dataset.indiceVu = '1'; essai(ex, true, 'Tu as comparé la sortie toi-même : bravo.'); ex.querySelector('.sortie-attendue').hidden = true; } else { const r = ex.querySelector('.retour'); r.className = 'retour ko'; r.textContent = 'Écris d\'abord ta commande, puis lance-la dans ta console.'; } }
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
    if (window.QDDDepl) window.QDDDepl.surFiltre(!!q || Object.keys(actifs).length > 0);   // pages en dépliants : un groupe qui a un résultat s'ouvre pendant une recherche
  }
  // un filtre peut être annoncé dans l'adresse : videos.html?theme=statistiques appuie sur la pastille « statistiques » du groupe « theme »
  try { new URLSearchParams(location.search).forEach((v, k) => { const b = [...document.querySelectorAll('[data-chips]')].filter((g) => g.dataset.chips === k).map((g) => g.querySelector('[data-chip]' + '[data-chip="' + CSS.escape(v) + '"]')).find(Boolean); if (b) b.setAttribute('aria-pressed', 'true'); }); } catch (e) { /* adresse inattendue : on ignore */ }
  const rch = document.querySelector('[data-recherche]'); if (rch) rch.addEventListener('input', filtrer);
  const dfi = document.querySelector('[data-defi]'), banqueDefis = (cfg.defis || []).filter((d) => d.piste === PISTE);
  if (dfi && banqueDefis.length) defiBanque(dfi, banqueDefis);   // banque dédiée (retour de Jean) ; sinon repli : un exercice de leçon
  else if (dfi) { const masques = window.QDDAffichage ? window.QDDAffichage.masques() : [], liste = exos().filter((x) => (!PISTE || x.piste === PISTE) && !masques.includes(x.piste)), x = defiDuJour(liste); if (x) { const ok = (lire().ex[x.id] || {}).ok, dossier = PISTE ? '' : x.piste + '/'; dfi.innerHTML = `<h2>${ico('dices')} Défi du jour <span class="badge">XP ×${cfg.regles.defiMultiplicateur}</span></h2><p><strong>${esc(x.question)}</strong></p><p class="meta">${x.piste.toUpperCase()} · leçon : ${esc(x.moduleTitre)} · ${ok ? '✔ déjà réussi' : 'à relever'}</p><a class="btn" href="${dossier}entrainement.html#${x.id}">Relever le défi</a>`; } }
  const lecon = document.body.dataset.lecon; if (lecon) { const e = lire(); e.dernier[PISTE] = { href: location.pathname, titre: document.body.dataset.titre, id: lecon }; e.dernier._ = e.dernier[PISTE]; ecrire(e); }
  if (location.hash && !location.hash.startsWith('#reprise=')) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView({ block: 'center' }), 50); }
  repriseDepuisLien(); maj(); filtrer(); messagesEtat();
  document.addEventListener('qdd:affichage', maj);   // un cours masqué ou remis : la reprise, le défi et les niveaux se mettent à jour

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
  // un lien #ancre qui vise l'intérieur d'un <details> replié (ex. « Ma console ») : on déplie, puis on y va
  function ouvrirCible() { const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id); if (!el) return; for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; el.scrollIntoView(); }
  window.addEventListener('hashchange', ouvrirCible); if (document.querySelector('details.console-module')) ouvrirCible();
  window.QDD = { Etat, reverrouiller, lire, ecrire, maj, toast, esc, ico, carteReprise, filtrer, etapesFaites, validerEtape, verifierLecon, cleLecon, piste: PISTE, cfg };
})();
