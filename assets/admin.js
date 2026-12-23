// Quête de données — MODE ADMINISTRATEUR (rien que pour Jean) : une porte cachée, puis un APERÇU des récompenses dans un état SÉPARÉ.
// Règles (testées dans tests/admin.test.mjs) :
//  - le code n'est jamais dans le site : seulement un condensat salé PBKDF2-SHA-256 (≥ 600 000 itérations) venu de contenu/commun/admin.json ;
//  - l'ouverture vaut pour l'ONGLET (sessionStorage) ; l'aperçu a sa propre clé « qdd:admin-apercu » : la vraie progression (« qdd:v1 ») n'est jamais écrite ni exportée depuis l'aperçu ;
//  - l'aperçu part d'une COPIE (lecture seule) de la vraie progression ; export, import, lien de reprise y sont désactivés (app.js).
// Limite honnête : le site est statique, rien n'est « secret » dans le navigateur de celui qui le bidouille (voir PROTEGER-LE-SITE.md) :
// cette porte empêche d'ouvrir l'aperçu sans le code et de deviner le code, pas de modifier SON PROPRE navigateur (ce qui n'affecte que lui).
(function (g) {
  'use strict';
  const CLES = { reel: 'qdd:v1', apercu: 'qdd:admin-apercu', options: 'qdd:admin-apercu:options', session: 'qdd:admin' }, MIN_ITER = 600000;
  const b64 = (buf) => { let s = ''; new Uint8Array(buf).forEach((c) => { s += String.fromCharCode(c); }); return btoa(s); };
  const deb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const normaliser = (code) => String(code || '').normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');   // « ab12-cd34 » = « AB12 CD34 » = « ab12cd34 »

  async function condensat(code, selB64, iterations, crypto = g.crypto) {
    const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(normaliser(code)), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deb64(selB64), iterations }, cle, 256));
  }
  async function verifier(code, adm, crypto = g.crypto) {
    if (!adm || !adm.sel || !adm.condensat || !(adm.iterations >= MIN_ITER) || !normaliser(code)) return false;   // une configuration affaiblie n'ouvre rien
    const a = await condensat(code, adm.sel, adm.iterations, crypto), b = adm.condensat; let d = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);   // comparaison sans sortie anticipée
    return d === 0;
  }

  // ----- session et état d'aperçu (le stockage est passé en paramètre : testable sans navigateur) -----
  const actif = (session) => { try { return session.getItem(CLES.session) === '1'; } catch { return false; } };
  const cleStockage = (session) => (actif(session) ? CLES.apercu : CLES.reel);
  function ouvrir(session, local) {   // l'aperçu démarre d'une COPIE de la vraie progression (lecture seule de la vraie clé)
    session.setItem(CLES.session, '1');
    if (!local.getItem(CLES.apercu)) { const reel = local.getItem(CLES.reel); if (reel) local.setItem(CLES.apercu, reel); }
  }
  const quitter = (session) => { session.removeItem(CLES.session); };
  function reinitialiser(local, depuisReel) { local.removeItem(CLES.apercu); if (depuisReel) { const reel = local.getItem(CLES.reel); if (reel) local.setItem(CLES.apercu, reel); } }
  const options = (local) => { try { return { tout: false, reponses: false, ...JSON.parse(local.getItem(CLES.options) || '{}') }; } catch { return { tout: false, reponses: false }; } };
  const reglerOptions = (local, o) => local.setItem(CLES.options, JSON.stringify({ ...options(local), ...o }));
  // niveau d'une piste : on AJOUTE l'XP qui manque (jamais d'XP en moins : « Repartir de zéro » pour redescendre)
  function fixerNiveau(Etat, etat, piste, niveau) {
    const pref = 'admin-xp-' + piste + '-', sans = { ...etat, bonus: etat.bonus.filter((b) => !b.id.startsWith(pref)) };
    let manque = Math.max(0, Etat.seuil(niveau) - Etat.xpPiste(sans, piste)); etat.bonus = sans.bonus;
    for (let k = 1; manque > 0; k++) { const xp = Math.min(500, manque); manque -= xp; etat.bonus.push({ id: pref + k, p: piste, xp, raison: 'Aperçu administrateur : niveau ' + niveau, t: new Date().toISOString() }); }   // un bonus vaut au plus 500 XP (garde-fou de etat.js)
    return etat;
  }
  const simulerV1 = (etat) => { const v1 = JSON.parse(JSON.stringify(etat)); delete v1.version; return v1; };   // un état « publié le 22/12 » : sans numéro de version

  g.QDDAdmin = { CLES, MIN_ITER, normaliser, condensat, verifier, actif, cleStockage, ouvrir, quitter, reinitialiser, options, reglerOptions, fixerNiveau, simulerV1 };
  if (typeof document === 'undefined') return;

  // ===================== interface (navigateur) =====================
  const cfgEl = () => { try { return JSON.parse(document.getElementById('qdd-config').textContent).admin || null; } catch { return null; } };
  let echecs = 0, bloqueJusqua = 0;
  function dialogue() {
    if (document.querySelector('dialog.dlg-admin')) return;
    const d = document.createElement('dialog'); d.className = 'dlg-admin';
    d.innerHTML = '<form method="dialog"><h2>Accès administrateur</h2><label>Code<br><input type="password" name="code" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><p class="msg" role="status" aria-live="polite"></p><p><button type="submit" class="btn">Ouvrir</button> <button type="button" class="btn sec" data-fermer>Annuler</button></p></form>';
    document.body.append(d); d.addEventListener('close', () => d.remove());
    d.querySelector('[data-fermer]').addEventListener('click', () => d.close());
    d.querySelector('form').addEventListener('submit', async (ev) => {
      ev.preventDefault(); const msg = d.querySelector('.msg'), champ = d.querySelector('input'), adm = cfgEl();
      if (Date.now() < bloqueJusqua) { msg.textContent = `Patiente ${Math.ceil((bloqueJusqua - Date.now()) / 1000)} s avant un nouvel essai.`; return; }
      msg.textContent = 'Vérification…';
      let ok = false; try { ok = await verifier(champ.value, adm); } catch { ok = false; }
      champ.value = '';
      if (ok) { echecs = 0; try { ouvrir(sessionStorage, localStorage); } catch { msg.textContent = 'Le navigateur refuse le stockage : impossible d\'ouvrir l\'aperçu.'; return; } d.close(); location.href = document.querySelector('.logo') ? document.querySelector('.logo').getAttribute('href').replace(/index\.html$/, 'admin.html') : 'admin.html'; }
      else { echecs++; bloqueJusqua = Date.now() + Math.min(30000, 1000 * 2 ** echecs); msg.textContent = 'Code refusé.'; }
    });
    d.showModal ? d.showModal() : d.setAttribute('open', ''); d.querySelector('input').focus();
  }
  // entrée cachée : 7 appuis rapides sur la petite marque du logo, ou Ctrl + Alt + Maj + A
  function entreeCachee() {
    let n = 0, t0 = 0;
    document.addEventListener('click', (ev) => {
      const m = ev.target.closest && ev.target.closest('.logo-mark'); if (!m) return;
      ev.preventDefault(); const now = Date.now(); if (now - t0 > 4000) n = 0; if (n === 0) t0 = now; if (++n >= 7) { n = 0; dialogue(); }
    });
    document.addEventListener('keydown', (ev) => { if (ev.ctrlKey && ev.altKey && ev.shiftKey && ev.key.toLowerCase() === 'a') { ev.preventDefault(); dialogue(); } });
  }
  function bandeau() {
    document.body.classList.add('apercu-admin'); if (localStorage && options(localStorage).reponses) document.body.classList.add('admin-reponses');
    const b = document.createElement('div'); b.className = 'bandeau-admin'; b.setAttribute('role', 'status');
    const racine = (document.querySelector('.logo') ? document.querySelector('.logo').getAttribute('href') : 'index.html').replace(/index\.html$/, '');
    b.innerHTML = `<strong>Aperçu administrateur</strong> <span>rien de ce que tu fais ici ne touche ta vraie progression</span> <a href="${racine}admin.html">Paramètres</a> <button type="button" data-admin-act="quitter">Quitter</button>`;
    document.body.prepend(b);
    const hauteur = () => document.documentElement.style.setProperty('--h-bandeau', b.offsetHeight + 'px'); hauteur(); window.addEventListener('resize', hauteur);   // l'en-tête colle sous le bandeau
  }
  // panneau (page Profil) : rendu par app.js, qui lui passe l'API de la page
  function panneau(Q) {
    const o = options(localStorage), e = Q.lire(), liste = (() => { try { return JSON.parse(document.getElementById('exos').textContent); } catch { return []; } })();
    const lecons = [...new Map(liste.map((x) => [x.piste + '/' + x.lecon, x])).values()];
    const racine = (document.querySelector('.logo') ? document.querySelector('.logo').getAttribute('href') : 'index.html').replace(/index\.html$/, '');
    const pistes = Object.keys(Q.cfg.titres), niv = Array.from({ length: 30 }, (_, i) => i + 1);
    return `<section class="carte-pf large panneau-admin"><h2>Aperçu administrateur</h2><p class="meta">Tout se passe dans un état d'aperçu séparé (copie de ta progression au moment de l'ouverture). Ta vraie progression n'est jamais modifiée, exportée ni fusionnée depuis ici.</p>
      <p><label class="case"><input type="checkbox" data-admin-opt="tout" ${o.tout ? 'checked' : ''}> Tout débloquer (couleurs, personnages, accessoires, cadres, médailles) — décoche pour tout re-verrouiller</label><br><label class="case"><input type="checkbox" data-admin-opt="reponses" ${o.reponses ? 'checked' : ''}> Voir les réponses des exercices</label></p>
      <h3>Niveau (on ajoute de l'XP, on n'en retire pas)</h3><div class="btns">${pistes.map((p) => `<label>${p.toUpperCase()} <select data-admin-niveau="${p}">${niv.map((n) => `<option value="${n}" ${Q.Etat.niveauDe(Q.Etat.xpPiste(e, p)) === n ? 'selected' : ''}>niveau ${n}</option>`).join('')}</select></label>`).join(' ')}</div>
      <h3>Aller à une leçon</h3><p><select data-admin-lecon aria-label="Leçon">${lecons.map((x) => `<option value="${racine}${x.piste}/lecons/${x.lecon}.html">${x.piste.toUpperCase()} · ${Q.esc(x.leconTitre)}</option>`).join('')}</select> <button type="button" class="btn sec" data-admin-act="aller">Ouvrir</button></p>
      <h3>Simuler</h3><div class="btns"><button type="button" class="btn sec" data-admin-act="banniere">La bannière « Le site a été mis à jour »</button><button type="button" class="btn sec" data-admin-act="v1">Un état publié le 22/12 (migration)</button><button type="button" class="btn sec" data-admin-act="copie">Repartir d'une copie de la vraie progression</button><button type="button" class="btn sec" data-admin-act="zero">Repartir de zéro</button><button type="button" class="btn sec" data-admin-act="patine">Ternir à nouveau les médailles</button></div></section>`;
  }
  document.addEventListener('change', (ev) => {
    const t = ev.target; if (!actif(sessionStorage)) return; const Q = g.QDD;
    if (t.dataset && t.dataset.adminOpt) { reglerOptions(localStorage, { [t.dataset.adminOpt]: t.checked }); if (t.dataset.adminOpt === 'tout' && !t.checked) { const e = Q.lire(); Q.reverrouiller(e); Q.ecrire(e); } document.body.classList.toggle('admin-reponses', options(localStorage).reponses); Q.maj(); }
    if (t.dataset && t.dataset.adminNiveau) { const e = Q.lire(); fixerNiveau(Q.Etat, e, t.dataset.adminNiveau, Number(t.value)); Q.ecrire(e); Q.maj(); }
  });
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-admin-act]'); if (!b || !actif(sessionStorage)) return; const Q = g.QDD, a = b.dataset.adminAct;
    if (a === 'quitter') { quitter(sessionStorage); location.reload(); }
    else if (a === 'aller') { const s = document.querySelector('[data-admin-lecon]'); if (s && s.value) location.href = s.value; }
    else if (a === 'banniere') { const e = Q.lire(); e.vu.nouveautes = ''; Q.ecrire(e); Q.toast('Rechargement : la bannière de mise à jour va apparaître.'); setTimeout(() => location.reload(), 600); }
    else if (a === 'v1') { localStorage.setItem(CLES.apercu, JSON.stringify(simulerV1(Q.lire()))); Q.toast('État v1 simulé : la page se recharge et le site le migre.'); setTimeout(() => location.reload(), 600); }
    else if (a === 'patine') { try { localStorage.removeItem('qdd:medailles'); } catch { /* */ } Q.toast('Les médailles sont de nouveau ternies.'); }
    else if (a === 'copie' || a === 'zero') { reinitialiser(localStorage, a === 'copie'); location.reload(); }
  });
  g.QDDAdmin.panneau = panneau;
  function marquerReponses() { document.querySelectorAll('.ex[data-reponse]').forEach((ex) => { const i = ex.querySelector(`input[type=radio][value="${ex.dataset.reponse}"]`); if (i) i.dataset.bonne = '1'; }); }
  // onglet « Admin » dans la barre du haut, à droite de « Erreurs » : seulement quand l'administrateur est actif
  function ongletAdmin() {
    const nav = document.querySelector('header.site nav.pistes'), logo = document.querySelector('.logo'); if (!nav || !logo) return;
    const racine = logo.getAttribute('href').replace(/index\.html$/, ''), a = document.createElement('a'); a.href = racine + 'admin.html'; a.textContent = 'Admin'; a.className = 'onglet-admin'; if (document.querySelector('[data-admin-page]')) a.setAttribute('aria-current', 'true'); nav.append(a);
  }
  function pageAdmin() {   // contenu de admin.html : les paramètres, ou un refus poli
    const zone = document.querySelector('[data-admin-page]'); if (!zone) return;
    const Q = { lire: g.QDD.lire, Etat: g.QDD.Etat, cfg: g.QDD.cfg, esc: g.QDD.esc, toast: g.QDD.toast };
    zone.innerHTML = actif(sessionStorage) ? (g.QDDRetours ? g.QDDRetours.panneau(Q) : '') + panneau(Q) : '<p class="lead">Cette page est réservée à l\'administrateur du site.</p><p class="meta">Elle sert à prévisualiser toutes les récompenses sans toucher à une vraie progression.</p>';
    if (actif(sessionStorage) && g.QDDRetours) g.QDDRetours.monter();
  }
  document.addEventListener('DOMContentLoaded', () => { entreeCachee(); if (actif(sessionStorage)) { bandeau(); ongletAdmin(); if (options(localStorage).reponses) marquerReponses(); } pageAdmin(); });
})(typeof window !== 'undefined' ? window : globalThis);
