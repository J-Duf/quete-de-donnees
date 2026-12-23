// Retours de Jean sur le site (B11) — fenêtre de l'onglet Admin, utilisable au TÉLÉPHONE, sans Claude.
//   1. on note : page (menu déroulant, présélectionnée d'après la page d'où Jean vient) + type + texte ; le contexte est joint automatiquement ;
//   2. tout est enregistré D'ABORD sur l'appareil (clé qdd:retours) : rien ne se perd, même hors ligne ; export texte possible ;
//   3. « Envoyer » ouvre un brouillon d'issue GitHub PRÉ-REMPLI dans le dépôt privé (aucun jeton dans le site : Jean valide dans son GitHub) ;
//   4. côté PC : outils/lire-retours.mjs liste ces issues dans RETOURS-DU-SITE.md.
// Les fonctions pures (lire, ajouter, supprimer, lien, texte, pageChoisie…) sont exportées pour tests/retours.test.mjs.
(function (g) {
  const CLE = 'qdd:retours', CLE_PAGE = 'qdd:derniere-page', CLE_DEPOT = 'qdd:retours-depot';
  const TYPES = { bug: 'Un bug', deplait: "Je n'aime pas", idee: 'Une idée' };
  const lire = (stock) => { try { const l = JSON.parse(stock.getItem(CLE)); return Array.isArray(l) ? l.filter((r) => r && typeof r.texte === 'string') : []; } catch { return []; } };
  const ecrire = (stock, l) => stock.setItem(CLE, JSON.stringify(l.slice(-200)));
  function ajouter(stock, { type, page, texte, contexte }, maintenant = new Date()) {
    const t = String(texte || '').trim(); if (!t) return null;
    const r = { id: maintenant.getTime().toString(36) + Math.random().toString(36).slice(2, 6), t: maintenant.toISOString(), type: TYPES[type] ? type : 'bug', page: page || { titre: 'Tout le site', url: '' }, texte: t.slice(0, 4000), contexte: contexte || {}, envoye: '' };
    ecrire(stock, [...lire(stock), r]); return r;
  }
  const supprimer = (stock, id) => ecrire(stock, lire(stock).filter((r) => r.id !== id));
  const marquerEnvoye = (stock, id, quand = new Date()) => ecrire(stock, lire(stock).map((r) => (r.id === id ? { ...r, envoye: quand.toISOString() } : r)));
  const ctxTexte = (c) => Object.entries(c || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `- ${k} : ${v}`).join('\n');
  const texte = (r) => `${TYPES[r.type] || r.type} — ${r.page.titre}${r.page.url ? ' (' + r.page.url + ')' : ''}\n${r.texte}\n\nContexte :\n${ctxTexte(r.contexte)}`;
  const titre = (r, prefixe = '[Retour site]') => `${prefixe} ${TYPES[r.type] || r.type} — ${r.page.titre}`.slice(0, 120);
  // brouillon d'issue : l'URL est limitée (~8 000 caractères) → corps tronqué pour que la partie encodée reste sous 6 000
  function lien(depot, r, etiquette = 'site', prefixe = '[Retour site]') {
    if (!/^[\w.-]+\/[\w.-]+$/.test(depot || '')) return '';
    let corps = texte(r), n = corps.length; while (n > 200 && encodeURIComponent(corps.slice(0, n)).length > 6000) n = Math.floor(n * 0.85);   // c'est la longueur ENCODÉE qui compte (é = 6 caractères)
    if (n < corps.length) corps = corps.slice(0, n) + '\n[…tronqué : le texte complet est dans la fenêtre Retours]';
    return `https://github.com/${depot}/issues/new?title=${encodeURIComponent(titre(r, prefixe))}&body=${encodeURIComponent(corps)}${etiquette ? '&labels=' + encodeURIComponent(etiquette) : ''}`;
  }
  const exportTexte = (liste) => liste.length ? liste.map((r, i) => `#${i + 1} · ${r.t.slice(0, 16).replace('T', ' ')}\n${texte(r)}`).join('\n\n———\n\n') : 'Aucun retour enregistré.';
  // présélection : l'option dont l'adresse est celle de la dernière page visitée (hors Admin)
  const pageChoisie = (options, derniere) => { const d = derniere && derniere.path; const i = options.findIndex((o) => d && o.path === d); return i < 0 ? 0 : i; };

  // ---------- partie navigateur ----------
  const oui = () => typeof document !== 'undefined';
  const appareil = () => { const u = navigator.userAgent, os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : '?', nav = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '?'; return `${os} · ${nav} · écran ${innerWidth}×${innerHeight} · ${'ontouchstart' in g ? 'tactile' : 'souris'}`; };
  const versionSite = () => { const s = document.querySelector('script[src*="app.js"]'), m = s && s.src.match(/[?&]v=(\w+)/); return m ? m[1] : '?'; };
  function contexte(Q, page) {
    let niveaux = ''; try { const E = Q.Etat, e = E.charger(localStorage.getItem('qdd:v1') || '').etat; niveaux = `général ${E.niveauDe(E.xpTotal(e))} · ` + Object.keys(Q.cfg.titres).map((p) => `${p.toUpperCase()} ${E.niveauDe(E.xpPiste(e, p))}`).join(' · '); } catch { /* état illisible : on n'invente rien */ }
    const h = document.documentElement;
    return { page: page.url || 'tout le site', thème: [h.dataset.theme, h.dataset.rarete].filter(Boolean).join(' / ') || 'défaut', niveaux, appareil: appareil(), version: versionSite(), date: new Date().toLocaleString('fr-FR') };
  }
  function enregistrerPage() {   // dernière page visitée (hors Admin) : sert à présélectionner le menu
    if (!oui() || document.querySelector('[data-admin-page]')) return;
    try { sessionStorage.setItem(CLE_PAGE, JSON.stringify({ path: location.pathname, titre: document.title.replace(/ — Quête de données$/, '') })); } catch { /* */ }
  }
  function optionsPages(racine, lecons) {
    const abs = (u) => new URL(racine + u, location.href).pathname;
    const fixes = [['Tout le site / je ne sais pas', ''], ['Accueil', 'index.html'], ['Parcours', 'parcours.html'], ['Profil (personnage, couleurs, médailles, badges)', 'profil.html'], ['Erreurs (décodeur)', 'erreurs.html'], ['Données', 'donnees.html'], ['Schémas', 'schemas.html'], ['Vidéos', 'videos.html'], ['Recherche', 'recherche.html'], ['Piste R', 'r/index.html'], ['Piste SQL', 'sql/index.html'], ['Piste Python', 'python/index.html'], ['Admin', 'admin.html']];
    return { fixes: fixes.map(([titre, u]) => ({ titre, url: u, path: u ? abs(u) : '' })), lecons: lecons.map((x) => ({ titre: `${x.piste.toUpperCase()} · ${x.leconTitre}`, url: `${x.piste}/lecons/${x.lecon}.html`, path: abs(`${x.piste}/lecons/${x.lecon}.html`) })) };
  }
  let etat = null;   // { Q, racine, opts }
  function panneau(Q) {
    const racine = (document.querySelector('.logo') ? document.querySelector('.logo').getAttribute('href') : 'index.html').replace(/index\.html$/, '');
    let exos = []; try { exos = JSON.parse(document.getElementById('exos').textContent); } catch { /* */ }
    const lecons = [...new Map(exos.map((x) => [x.piste + '/' + x.lecon, x])).values()], o = optionsPages(racine, lecons), tous = [...o.fixes, ...o.lecons];
    let der = null; try { der = JSON.parse(sessionStorage.getItem(CLE_PAGE)); } catch { /* */ }
    const sel = pageChoisie(tous, der); etat = { Q, tous };
    const opt = (x, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${Q.esc(x.titre)}</option>`;
    return `<section class="carte-pf large panneau-retours" id="retours"><h2>Retours sur le site</h2>
      <p class="meta">Note ce qui ne te va pas, même depuis le téléphone. C'est enregistré d'abord sur cet appareil (rien ne se perd, même hors ligne) ; « Envoyer » ouvre un brouillon GitHub déjà rempli que tu n'as qu'à valider.</p>
      <form data-retours-form><label>De quelle page ou fenêtre parles-tu ?<select name="page">${o.fixes.map((x, i) => opt(x, i)).join('')}<optgroup label="Une leçon">${o.lecons.map((x, i) => opt(x, i + o.fixes.length)).join('')}</optgroup></select></label>
      <fieldset class="types"><legend>C'est…</legend>${Object.entries(TYPES).map(([k, v], i) => `<label class="case"><input type="radio" name="type" value="${k}" ${i === 0 ? 'checked' : ''}> ${v}</label>`).join('')}</fieldset>
      <label>Ce qui ne va pas, ce que tu voudrais<textarea name="texte" rows="5" maxlength="4000" required placeholder="Écris comme tu parles : « le bouton … ne fait rien », « je n'aime pas … », « et si … »"></textarea></label>
      <p><button type="submit" class="btn">Enregistrer ce retour</button></p></form>
      <div data-retours-liste></div></section>`;
  }
  function listeHtml() {
    const { Q } = etat, liste = lire(localStorage).slice().reverse(), depot = depotActuel();
    const sans = depot ? '' : `<p class="meta">Dépôt GitHub pour l'envoi (une seule fois sur cet appareil) : <input type="text" data-retours-depot placeholder="propriétaire/dépôt" autocapitalize="off" spellcheck="false" size="28"> <button type="button" class="btn sec" data-retour-act="depot">Garder</button></p>`;
    return `<h3>Retours enregistrés (${liste.length})</h3>${sans}${liste.length ? `<ul class="retours">${liste.map((r) => `<li data-id="${r.id}"><div><strong>${Q.esc(TYPES[r.type] || r.type)}</strong> · ${Q.esc(r.page.titre)} <span class="meta">${new Date(r.t).toLocaleString('fr-FR')} · ${r.envoye ? 'brouillon GitHub ouvert le ' + new Date(r.envoye).toLocaleDateString('fr-FR') : 'pas encore envoyé'}</span></div><p>${Q.esc(r.texte)}</p><div class="btns"><button type="button" class="btn" data-retour-act="envoyer">Envoyer</button><button type="button" class="btn sec" data-retour-act="copier">Copier</button><button type="button" class="btn sec" data-retour-act="supprimer">Supprimer</button></div></li>`).join('')}</ul><div class="btns"><button type="button" class="btn sec" data-retour-act="copier-tout">Copier tout (texte)</button><button type="button" class="btn sec" data-retour-act="telecharger">Télécharger (.txt)</button></div>` : '<p class="meta">Aucun retour pour l\'instant.</p>'}`;
  }
  const depotActuel = () => { const c = etat && etat.Q.cfg.retours; return (c && c.depot) || (() => { try { return localStorage.getItem(CLE_DEPOT) || ''; } catch { return ''; } })(); };
  function rafraichir() { const z = document.querySelector('[data-retours-liste]'); if (z) z.innerHTML = listeHtml(); }
  const copier = async (t, Q) => { try { await navigator.clipboard.writeText(t); Q.toast('Copié.'); } catch { Q.toast('Copie impossible ici : utilise « Télécharger (.txt) ».'); } };
  function monter() {   // appelé par admin.js quand la page Admin est affichée
    if (!document.querySelector('#retours')) return; rafraichir();
  }
  if (oui()) {
    document.addEventListener('submit', (ev) => {
      const f = ev.target.closest && ev.target.closest('[data-retours-form]'); if (!f || !etat) return; ev.preventDefault();
      const p = etat.tous[Number(f.elements.page.value)] || { titre: 'Tout le site', url: '' }, r = ajouter(localStorage, { type: f.elements.type.value, page: { titre: p.titre, url: p.url }, texte: f.elements.texte.value, contexte: contexte(etat.Q, p) });
      if (!r) return; f.elements.texte.value = ''; etat.Q.toast('Retour enregistré sur cet appareil.'); rafraichir();
    });
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('[data-retour-act]'); if (!b || !etat) return; const a = b.dataset.retourAct, Q = etat.Q, li = b.closest('li'), r = li && lire(localStorage).find((x) => x.id === li.dataset.id);
      if (a === 'depot') { const v = (document.querySelector('[data-retours-depot]') || {}).value || ''; if (/^[\w.-]+\/[\w.-]+$/.test(v.trim())) { localStorage.setItem(CLE_DEPOT, v.trim()); rafraichir(); } else Q.toast('Écris « propriétaire/dépôt », par exemple abc/mon-depot.'); }
      else if (a === 'envoyer' && r) { const c = Q.cfg.retours || {}, u = lien(depotActuel(), r, c.etiquette, c.prefixe); if (!u) { Q.toast('Dépôt GitHub inconnu : renseigne-le plus bas (une seule fois).'); return; } window.open(u, '_blank', 'noopener'); marquerEnvoye(localStorage, r.id); rafraichir(); }
      else if (a === 'copier' && r) copier(texte(r), Q);
      else if (a === 'supprimer' && r) { supprimer(localStorage, r.id); rafraichir(); }
      else if (a === 'copier-tout') copier(exportTexte(lire(localStorage)), Q);
      else if (a === 'telecharger') { const u = URL.createObjectURL(new Blob([exportTexte(lire(localStorage))], { type: 'text/plain;charset=utf-8' })), l = document.createElement('a'); l.href = u; l.download = 'retours-du-site.txt'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
    });
    document.addEventListener('DOMContentLoaded', enregistrerPage);
  }
  g.QDDRetours = { TYPES, lire, ajouter, supprimer, marquerEnvoye, texte, titre, lien, exportTexte, pageChoisie, panneau, monter };
})(typeof window !== 'undefined' ? window : globalThis);
