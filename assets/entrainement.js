// Page « Entraînement » : regrouper les exercices (leçon, module, type) et filtrer « à faire / réussis » (retour de Jean 24/12, #22).
// Les exercices sont déplacés tels quels (réponses déjà saisies conservées) ; l'état « fait » vient de la progression (localStorage via QDD.lire).
(function () {
  var zone = document.querySelector('[data-regroupable]'); if (!zone || !window.QDD) return;
  var GENRES = { qcm: 'QCM', predire: 'Prédis le résultat', trou: 'Code à trous', ordre: 'Remettre en ordre', associer: 'Associer', corriger: 'Corriger le code', commande: 'Écris la commande' };
  var items = Array.prototype.slice.call(zone.querySelectorAll('[data-item]')), mode = 'lecon', entetes = [];
  var cle = { lecon: function (it) { return it.dataset.ltitre; }, module: function (it) { return it.dataset.mtitre; }, type: function (it) { return GENRES[it.dataset.genre] || it.dataset.genre; } };
  function fait(it) { var ex = it.querySelector('.ex'), e = window.QDD.lire(); return !!(ex && e.ex[ex.dataset.id] && e.ex[ex.dataset.id].ok); }
  function majStatuts() {
    var n = 0; items.forEach(function (it) { var f = fait(it); it.dataset.statut = f ? 'fait' : 'afaire'; if (f) n++; });
    entetes.forEach(function (h) { var its = h.sec.querySelectorAll('[data-item]'), f = 0; its.forEach(function (it) { if (it.dataset.statut === 'fait') f++; }); h.cpt.textContent = ' · ' + f + '/' + its.length + ' réussi' + (its.length > 1 ? 's' : ''); });
    var b = document.querySelector('[data-bilan-entr]'); if (b) b.textContent = n + ' exercice' + (n > 1 ? 's' : '') + ' réussi' + (n > 1 ? 's' : '') + ' sur ' + items.length + '.';
  }
  function regrouper(m) {
    mode = m; var g = new Map(); items.forEach(function (it) { var k = cle[m](it); if (!g.has(k)) g.set(k, []); g.get(k).push(it); });
    var ordre = Array.from(g.keys()); if (m === 'type') ordre.sort(function (a, b) { var A = Object.values(GENRES).indexOf(a), B = Object.values(GENRES).indexOf(b); return A - B; });
    zone.textContent = ''; entetes = [];
    ordre.forEach(function (k) { var sec = document.createElement('section'), h = document.createElement('h2'), c = document.createElement('span'); sec.setAttribute('data-groupe', ''); h.textContent = k; c.className = 'meta'; h.appendChild(c); sec.appendChild(h); g.get(k).forEach(function (it) { sec.appendChild(it); }); zone.appendChild(sec); entetes.push({ sec: sec, cpt: c }); });
    majStatuts(); var r = document.querySelector('[data-recherche]'); if (r) r.dispatchEvent(new Event('input'));   // refait le filtrage (chips, recherche) sur la nouvelle disposition
  }
  document.querySelectorAll('[data-regr]').forEach(function (b) {
    b.addEventListener('click', function () { document.querySelectorAll('[data-regr]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); regrouper(b.dataset.regr); });
  });
  // le statut se met à jour après chaque réponse (sans refiltrer : un exercice qu'on vient de réussir ne disparaît pas sous les yeux) ; le filtre « à faire / réussis » s'applique au clic suivant
  zone.addEventListener('click', function () { setTimeout(majStatuts, 120); });
  document.querySelectorAll('[data-chips="statut"] [data-chip]').forEach(function (b) { b.addEventListener('click', majStatuts, true); });   // avant le filtrage d'app.js
  regrouper('lecon');
})();
