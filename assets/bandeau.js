// Bandeau du haut repliable (retour de Jean 24/12, #1) : un bouton plie le bandeau, le choix est mémorisé (localStorage « qdd:bandeau » : « 0 » = déplié, « 1 » = plié ; sans choix, le bandeau est REPLIÉ d'office).
// La classe « bandeau-plie » est posée très tôt par un petit script dans <head> (pas de clignotement) ; ici on ne gère que le bouton.
(function () {
  var CLE = 'qdd:bandeau', racine = document.documentElement;
  var lire = function () { try { return localStorage.getItem(CLE) !== '0'; } catch (e) { return true; } };   // replié d'office (demande de Jean, 24/12) : seul « 0 » = déplié volontairement
  var ecrire = function (v) { try { localStorage.setItem(CLE, v ? '1' : '0'); } catch (e) { /* navigation privée : on garde le choix pour la page seulement */ } };
  var appliquer = function (btn, plie) {
    racine.classList.toggle('bandeau-plie', plie);
    btn.setAttribute('aria-expanded', plie ? 'false' : 'true');
    btn.setAttribute('aria-label', plie ? 'Déplier le bandeau du haut' : 'Plier le bandeau du haut pour gagner de la place');
  };
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.querySelector('.plier-bandeau');
    if (!btn) return;
    appliquer(btn, lire());
    btn.addEventListener('click', function () { var plie = !racine.classList.contains('bandeau-plie'); ecrire(plie); appliquer(btn, plie); });
  });
})();
