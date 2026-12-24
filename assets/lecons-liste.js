// Page « Leçons » : les cartes se regroupent par module (ordre du parcours, avec l'avancement), par famille, ou restent en vrac (retour de Jean 24/12, #21).
// Les cartes sont déplacées telles quelles ; recherche et filtres (type, famille, avancement) continuent de s'appliquer.
(function () {
  var grille = document.querySelector('.grille-cartes'); if (!grille) return;
  var cartes = Array.prototype.slice.call(grille.querySelectorAll('[data-item]')), parent = grille.parentNode, zone = document.createElement('div'), mode = 'module';
  zone.className = 'cartes-groupees'; parent.insertBefore(zone, grille);
  var etats = {}; // pour le compte « terminées »
  function cle(c) { return mode === 'module' ? (c.dataset.module || 'Autres') : (c.dataset.famNom || 'Autres'); }
  function compter() {
    zone.querySelectorAll('section[data-groupe]').forEach(function (s) {
      var l = s.querySelectorAll('.carte-lecon'), f = 0; l.forEach(function (c) { if (c.dataset.etat === 'fait') f++; });
      var m = s.querySelector('h2 .meta'); if (m) m.textContent = l.length ? ' · ' + f + '/' + l.length + ' terminée' + (l.length > 1 ? 's' : '') : '';
    });
  }
  function disposer(m) {
    mode = m; zone.textContent = '';
    if (m === 'aucun') { cartes.forEach(function (c) { grille.appendChild(c); }); grille.hidden = false; return; }
    var g = new Map(); cartes.forEach(function (c) { var k = cle(c); if (!g.has(k)) g.set(k, []); g.get(k).push(c); });
    var ordre = Array.from(g.keys()); if (m === 'module') ordre.sort(function (a, b) { var A = /comment faire/.test(a) ? 1 : 0, B = /comment faire/.test(b) ? 1 : 0; return A - B; });
    ordre.forEach(function (k) {
      var sec = document.createElement('section'), h = document.createElement('h2'), sp = document.createElement('span'), cont = document.createElement('div');
      sec.setAttribute('data-groupe', ''); h.textContent = k; sp.className = 'meta'; h.appendChild(sp); cont.className = 'grille-cartes'; g.get(k).forEach(function (c) { cont.appendChild(c); }); sec.appendChild(h); sec.appendChild(cont); zone.appendChild(sec);
    });
    grille.hidden = true; compter();
    var r = document.querySelector('[data-recherche]'); if (r) r.dispatchEvent(new Event('input'));
  }
  document.querySelectorAll('[data-regr-l]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-regr-l]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); disposer(b.dataset.regrL); }); });
  document.addEventListener('qdd:maj', function () { setTimeout(compter, 0); });
  disposer('module'); setTimeout(compter, 50);
})();
