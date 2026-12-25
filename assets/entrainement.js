// Page « Entraînement » : regrouper les exercices (leçon, module, type) et filtrer « à faire / réussis » (retour de Jean 24/12, #22).
// Chaque groupe est un DÉPLIANT (retour de Jean 25/12, F) : tout replié sauf la leçon / le module en cours ; « Tout déplier / Tout replier » ; état mémorisé (assets/depliants.js).
// Les exercices sont déplacés tels quels (réponses déjà saisies conservées) ; l'état « fait » vient de la progression (localStorage via QDD.lire).
(function () {
  var zone = document.querySelector('[data-regroupable]'); if (!zone || !window.QDD) return;
  var D = window.QDDDepl, PISTE = document.body.dataset.piste || '';
  var GENRES = { qcm: 'QCM', predire: 'Prédis le résultat', trou: 'Code à trous', ordre: 'Remettre en ordre', associer: 'Associer', corriger: 'Corriger le code', commande: 'Écris la commande' };
  var items = Array.prototype.slice.call(zone.querySelectorAll('[data-item]')), mode = 'lecon', entetes = [];
  var cle = { lecon: function (it) { return it.dataset.ltitre; }, module: function (it) { return it.dataset.mtitre; }, type: function (it) { return GENRES[it.dataset.genre] || it.dataset.genre; } };
  function fait(it) { var ex = it.querySelector('.ex'), e = window.QDD.lire(); return !!(ex && e.ex[ex.dataset.id] && e.ex[ex.dataset.id].ok); }
  function courante() { try { var d = window.QDD.lire().dernier[PISTE]; return d && d.id; } catch (e) { return null; } }
  function majStatuts() {
    var n = 0; items.forEach(function (it) { var f = fait(it); it.dataset.statut = f ? 'fait' : 'afaire'; if (f) n++; });
    entetes.forEach(function (h) { var its = h.corps.querySelectorAll('[data-item]'), f = 0; its.forEach(function (it) { if (it.dataset.statut === 'fait') f++; }); h.cpt.textContent = ' · ' + f + '/' + its.length + ' réussi' + (its.length > 1 ? 's' : ''); });
    var b = document.querySelector('[data-bilan-entr]'); if (b) b.textContent = n + ' exercice' + (n > 1 ? 's' : '') + ' réussi' + (n > 1 ? 's' : '') + ' sur ' + items.length + '.';
  }
  function regrouper(m) {
    mode = m; var g = new Map(); items.forEach(function (it) { var k = cle[m](it); if (!g.has(k)) g.set(k, []); g.get(k).push(it); });
    var ordre = Array.from(g.keys()); if (m === 'type') ordre.sort(function (a, b) { var A = Object.values(GENRES).indexOf(a), B = Object.values(GENRES).indexOf(b); return A - B; });
    zone.textContent = ''; entetes = []; D.reinitialiser(PISTE + '/entrainement:' + m);
    var ancienne = document.querySelector('.barre-depl'); if (ancienne) ancienne.remove();
    // ouvert au départ : le groupe de la leçon où l'on en était (par type d'exercice, pas de « en cours » : le premier type)
    var cur = courante(), ouvrir = m === 'type' ? ordre[0] : !cur ? undefined : ordre.find(function (k) { return g.get(k).some(function (it) { return it.dataset.lecon === cur; }); });
    if (ouvrir === undefined) ouvrir = ordre[0];
    ordre.forEach(function (k) { var x = D.creer(k, k, k === ouvrir); g.get(k).forEach(function (it) { x.corps.appendChild(it); }); zone.appendChild(x.d); entetes.push({ corps: x.corps, cpt: x.cpt }); });
    var reg = document.querySelector('.regroupe'); if (reg) reg.appendChild(D.barre());
    majStatuts(); var r = document.querySelector('[data-recherche]'); if (r) r.dispatchEvent(new Event('input'));   // refait le filtrage (chips, recherche) sur la nouvelle disposition
    D.versAncre();
  }
  document.querySelectorAll('[data-regr]').forEach(function (b) {
    b.addEventListener('click', function () { document.querySelectorAll('[data-regr]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); regrouper(b.dataset.regr); });
  });
  // le statut se met à jour après chaque réponse (sans refiltrer : un exercice qu'on vient de réussir ne disparaît pas sous les yeux) ; le filtre « à faire / réussis » s'applique au clic suivant
  zone.addEventListener('click', function () { setTimeout(majStatuts, 120); });
  document.querySelectorAll('[data-chips="statut"] [data-chip]').forEach(function (b) { b.addEventListener('click', majStatuts, true); });   // avant le filtrage d'app.js
  regrouper('lecon');
})();
