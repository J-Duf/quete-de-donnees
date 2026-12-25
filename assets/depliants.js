// Dépliants des pages « Leçons » et « Entraînement » (retours de Jean 25/12, F) : un dépliant par module / type / leçon, « Tout déplier / Tout replier »,
// état mémorisé dans CE navigateur (localStorage « qdd:depl:<page> »). Par défaut tout est replié sauf le module (ou la leçon) en cours.
// Pendant une recherche ou un filtre, les groupes qui ont un résultat s'ouvrent d'eux-mêmes (sans toucher à l'état mémorisé) et reprennent leur état après.
(function (g) {
  'use strict';
  const cle = (page) => 'qdd:depl:' + page;
  const charger = (page) => { try { const o = JSON.parse(g.localStorage.getItem(cle(page)) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const sauver = (page, o) => { try { g.localStorage.setItem(cle(page), JSON.stringify(o)); } catch (e) { /* navigation privée : l'état vaut pour cette page seulement */ } };
  let groupes = [], page = '', etats = {}, filtre = false;
  // pur : l'état d'un groupe = ce que l'utilisateur a choisi (oui = ouvert), sinon la valeur par défaut
  const etatDe = (memo, k, defaut) => (Object.prototype.hasOwnProperty.call(memo, k) ? memo[k] === 1 : !!defaut);
  const regler = (x, v) => { x.etat = v; x.d.open = v; };   // x.etat = ce que le code vient de décider : l'événement « toggle » qui suit n'est donc pas pris pour un geste de l'utilisateur
  function reinitialiser(p) { groupes = []; page = p; etats = charger(p); }
  // un groupe : <details data-groupe><summary><h2>titre <span class="meta">compte</span></h2></summary><div class="corps"></div></details>
  function creer(k, titre, defaut) {
    const d = document.createElement('details'), s = document.createElement('summary'), h = document.createElement('h2'), c = document.createElement('span'), corps = document.createElement('div');
    d.className = 'groupe-depl'; d.setAttribute('data-groupe', ''); h.textContent = titre; c.className = 'meta'; h.append(c); s.append(h); corps.className = 'corps-depl'; d.append(s, corps);
    const x = { d, k, defaut, etat: false }; d.open = etatDe(etats, k, defaut); x.etat = d.open;
    d.addEventListener('toggle', () => { if (d.open === x.etat) return; x.etat = d.open; etats[k] = d.open ? 1 : 0; sauver(page, etats); });   // seul un geste de l'utilisateur est mémorisé
    groupes.push(x); return { d, cpt: c, corps };
  }
  const toutRegler = (v) => { groupes.forEach((x) => { regler(x, v); etats[x.k] = v ? 1 : 0; }); sauver(page, etats); };
  function barre() {
    const b = document.createElement('span'); b.className = 'barre-depl';
    [['Tout déplier', true], ['Tout replier', false]].forEach(([t, v]) => { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'chip'; bt.textContent = t; bt.addEventListener('click', () => toutRegler(v)); b.append(bt); });
    return b;
  }
  // recherche / filtres actifs : on ouvre ce qui a un résultat ; sinon on remet l'état mémorisé
  function surFiltre(actif) {
    if (actif === filtre) { if (actif) groupes.forEach((x) => { if (!x.d.hidden) regler(x, true); }); return; }
    filtre = actif;
    groupes.forEach((x) => { regler(x, actif ? !x.d.hidden : etatDe(etats, x.k, x.defaut)); });
  }
  // un lien #ancre vers un exercice ou une carte rangés dans un dépliant fermé : on ouvre le dépliant puis on y va
  function versAncre() {
    const id = decodeURIComponent(location.hash.slice(1)), e = id && document.getElementById(id); if (!e) return;
    let ouvert = false; for (let d = e.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) { d.open = true; ouvert = true; }
    if (ouvert) setTimeout(() => e.scrollIntoView({ block: 'center' }), 60);
  }
  g.QDDDepl = { cle, etatDe, reinitialiser, creer, barre, surFiltre, versAncre, toutRegler };
  if (typeof document !== 'undefined') g.addEventListener('hashchange', versAncre);
})(typeof window !== 'undefined' ? window : globalThis);
