// Page « Leçons » : les cartes se regroupent par module (ordre du parcours, avec l'avancement), par famille, ou restent en vrac (retour de Jean 24/12, #21).
// Chaque groupe est un DÉPLIANT (retour de Jean 25/12, F) : tout replié sauf le module de la dernière leçon ouverte ; « Tout déplier / Tout replier » ; état mémorisé (assets/depliants.js).
// Les cartes sont déplacées telles quelles ; recherche et filtres (type, famille, avancement) continuent de s'appliquer.
(function () {
  var grille = document.querySelector('.grille-cartes'); if (!grille || !window.QDD) return;
  var D = window.QDDDepl, PISTE = document.body.dataset.piste || '';
  var cartes = Array.prototype.slice.call(grille.querySelectorAll('[data-item]')), parent = grille.parentNode, zone = document.createElement('div'), mode = 'module', comptes = [];
  zone.className = 'cartes-groupees'; parent.insertBefore(zone, grille);
  function cle(c) { return mode === 'module' ? (c.dataset.module || 'Autres') : (c.dataset.famNom || 'Autres'); }
  // la leçon où l'on en était : son module (ou sa famille) s'ouvre ; sinon le premier groupe
  function courante() { try { var d = window.QDD.lire().dernier[PISTE]; return d && d.id; } catch (e) { return null; } }
  function compter() {
    comptes.forEach(function (g) {
      var l = g.corps.querySelectorAll('.carte-lecon'), f = 0; l.forEach(function (c) { if (c.dataset.etat === 'fait') f++; });
      g.cpt.textContent = l.length ? ' · ' + f + '/' + l.length + ' terminée' + (l.length > 1 ? 's' : '') + (g.corps.querySelectorAll('.carte-astuce').length ? ' · ' + g.corps.querySelectorAll('.carte-astuce').length + ' fiche' + (g.corps.querySelectorAll('.carte-astuce').length > 1 ? 's' : '') : '') : ' · ' + g.corps.querySelectorAll('.carte-astuce').length + ' fiche' + (g.corps.querySelectorAll('.carte-astuce').length > 1 ? 's' : '');
    });
  }
  function disposer(m) {
    mode = m; zone.textContent = ''; comptes = [];
    var ancienne = document.querySelector('.barre-depl'); if (ancienne) ancienne.remove();
    if (m === 'aucun') { cartes.forEach(function (c) { grille.appendChild(c); }); grille.hidden = false; D.reinitialiser(PISTE + '/lecons:aucun'); return; }
    D.reinitialiser(PISTE + '/lecons:' + m);
    var g = new Map(); cartes.forEach(function (c) { var k = cle(c); if (!g.has(k)) g.set(k, []); g.get(k).push(c); });
    var ordre = Array.from(g.keys()); if (m === 'module') ordre.sort(function (a, b) { var A = /comment faire/.test(a) ? 1 : 0, B = /comment faire/.test(b) ? 1 : 0; return A - B; });
    var cur = courante(), ouvrir = !cur ? undefined : ordre.find(function (k) { return g.get(k).some(function (c) { return c.dataset.leconGrille === cur; }); });
    if (ouvrir === undefined) ouvrir = ordre[0];   // première visite : le premier module est ouvert, pour voir à quoi ça ressemble
    ordre.forEach(function (k) {
      var x = D.creer(k, k, k === ouvrir); x.corps.className = 'corps-depl grille-cartes'; g.get(k).forEach(function (c) { x.corps.appendChild(c); }); zone.appendChild(x.d); comptes.push({ cpt: x.cpt, corps: x.corps });
    });
    grille.hidden = true; compter();
    var reg = document.querySelector('.regroupe'); if (reg) reg.appendChild(D.barre());
    var r = document.querySelector('[data-recherche]'); if (r) r.dispatchEvent(new Event('input'));
    D.versAncre();
  }
  document.querySelectorAll('[data-regr-l]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-regr-l]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); disposer(b.dataset.regrL); }); });
  document.addEventListener('qdd:maj', function () { setTimeout(compter, 0); });
  disposer('module'); setTimeout(compter, 50);
})();
