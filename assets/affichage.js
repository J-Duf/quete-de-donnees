// Affichage personnalisable (retours de Jean 25/12, D et H) : quels COURS (R, SQL, Python, Statistiques) apparaissent dans la barre du haut, la taille du texte
// (70 à 150 %) et la largeur du contenu (étroite / large / pleine). Tout reste dans CE navigateur (localStorage « qdd:affichage ») : rien n'est envoyé nulle part.
// Les classes sont posées très tôt par un petit script dans <head> (voir build.mjs : pas de clignotement) ; ici : la lecture/écriture, le dialogue ⚙ et le bouton « remettre ».
// Un cours masqué n'efface RIEN de la progression : il disparaît seulement de la barre, de l'accueil, des conseils de départ et du défi du jour.
(function (g) {
  'use strict';
  const CLE = 'qdd:affichage', COURS = ['r', 'sql', 'python', 'statistiques'], LARGEURS = ['etroite', 'large', 'pleine'], TAILLE_MIN = 70, TAILLE_MAX = 150;
  const defaut = () => ({ masques: [], taille: 100, largeur: 'large' });
  // un réglage lu dans le stockage n'est jamais cru sur parole : valeurs connues seulement, taille bornée et arrondie à 5
  const nettoyer = (a) => {
    a = a && typeof a === 'object' && !Array.isArray(a) ? a : {};
    const t = Math.round(Number(a.taille) / 5) * 5;
    return { masques: [...new Set(Array.isArray(a.masques) ? a.masques.filter((c) => COURS.includes(c)) : [])], taille: Number.isFinite(t) && t >= TAILLE_MIN && t <= TAILLE_MAX ? t : 100, largeur: LARGEURS.includes(a.largeur) ? a.largeur : 'large' };
  };
  const lire = (stock) => { try { return nettoyer(JSON.parse((stock || g.localStorage).getItem(CLE) || '{}')); } catch (e) { return defaut(); } };
  const ecrire = (a, stock) => { try { (stock || g.localStorage).setItem(CLE, JSON.stringify(nettoyer(a))); } catch (e) { /* navigation privée : le réglage vaut pour cette page seulement */ } };
  // au moins un cours reste affiché : sinon la barre du haut serait vide et la page d'accueil n'aurait plus rien à proposer
  const basculerCours = (a, cours, afficher) => {
    const m = new Set(a.masques); if (afficher) m.delete(cours); else m.add(cours);
    if (COURS.every((c) => m.has(c))) return a;
    return { ...a, masques: [...m] };
  };
  g.QDDAffichage = { CLE, COURS, LARGEURS, TAILLE_MIN, TAILLE_MAX, defaut, nettoyer, lire, ecrire, basculerCours, masques: () => lire().masques };
  if (typeof document === 'undefined') return;

  const racine = document.documentElement;
  const appliquer = (a) => {
    COURS.forEach((c) => racine.classList.toggle('cache-' + c, a.masques.includes(c)));
    racine.style.fontSize = a.taille === 100 ? '' : a.taille + '%';
    racine.style.setProperty('--zoom-texte', String(a.taille / 100));   // pour ce qui n'est pas en rem (texte des dessins SVG des animations)
    LARGEURS.forEach((l) => racine.classList.toggle('largeur-' + l, l !== 'large' && a.largeur === l));
  };
  let etat = lire();
  const changer = (nouveau) => { etat = nettoyer(nouveau); ecrire(etat); appliquer(etat); majBoutons(); document.dispatchEvent(new CustomEvent('qdd:affichage', { detail: etat })); };

  // ----- le chip « + N cours masqués » dans la barre : un moyen VISIBLE de les remettre -----
  const nomCours = (c) => { const a = document.querySelector(`nav.pistes [data-cours="${c}"]`); return a ? a.textContent.trim() : c.toUpperCase(); };
  const coursDispo = () => COURS.filter((c) => document.querySelector(`nav.pistes [data-cours="${c}"]`));
  function majBoutons() {
    document.querySelectorAll('.aff-remettre').forEach((b) => b.remove());
    const m = etat.masques.filter((c) => coursDispo().includes(c)); if (!m.length) return;
    const nav = document.querySelector('nav.pistes'); if (!nav) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'aff-remettre'; b.dataset.aff = 'ouvrir';
    b.textContent = `+ ${m.map(nomCours).join(', ')} masqué${m.length > 1 ? 's' : ''}`; b.title = 'Remettre ce cours dans la barre du haut'; nav.append(b);
  }

  // ----- le dialogue -----
  function dialogue() {
    if (document.querySelector('dialog.dlg-affichage')) return;
    const d = document.createElement('dialog'); d.className = 'dlg-affichage'; d.setAttribute('aria-labelledby', 'aff-t');
    const cases = coursDispo().map((c) => `<label class="case"><input type="checkbox" data-aff-cours="${c}"> ${nomCours(c)}</label>`).join('');
    d.innerHTML = `<form method="dialog"><h2 id="aff-t">Affichage et barre du haut</h2>
<fieldset><legend>Cours dans la barre du haut</legend><p class="meta">Décoche ceux que tu n'utilises pas : ils disparaissent de la barre, de l'accueil et des conseils « Par où je commence ? ». Ta progression est conservée, et tu peux les remettre ici (ou avec le bouton « + » de la barre).</p><div class="aff-cours">${cases}</div></fieldset>
<fieldset><legend>Taille du texte : <output id="aff-taille-v"></output></legend><input type="range" id="aff-taille" min="${TAILLE_MIN}" max="${TAILLE_MAX}" step="5" aria-label="Taille du texte, de ${TAILLE_MIN} à ${TAILLE_MAX} pour cent"><div class="aff-rapide"><button type="button" class="chip" data-aff-taille="70">70 %</button><button type="button" class="chip" data-aff-taille="85">85 %</button><button type="button" class="chip" data-aff-taille="100">100 %</button><button type="button" class="chip" data-aff-taille="125">125 %</button><button type="button" class="chip" data-aff-taille="150">150 %</button></div><p class="meta">70 % montre beaucoup plus de contenu à la fois ; 150 % agrandit tout.</p></fieldset>
<fieldset><legend>Largeur du contenu</legend><div class="aff-larg"><label class="case"><input type="radio" name="aff-largeur" value="etroite"> Étroite</label><label class="case"><input type="radio" name="aff-largeur" value="large"> Large (par défaut)</label><label class="case"><input type="radio" name="aff-largeur" value="pleine"> Pleine largeur</label></div></fieldset>
<p class="aff-actions"><button type="button" class="btn sec" data-aff="defaut">Tout remettre par défaut</button> <button type="submit" class="btn">Fermer</button></p></form>`;
    document.body.append(d); d.addEventListener('close', () => d.remove());
    const synchro = () => {
      const m = etat.masques, un = COURS.filter((c) => !m.includes(c)).length === 1;
      d.querySelectorAll('[data-aff-cours]').forEach((i) => { i.checked = !m.includes(i.dataset.affCours); i.disabled = i.checked && un; i.title = i.disabled ? 'Au moins un cours reste affiché' : ''; });
      d.querySelector('#aff-taille').value = etat.taille; d.querySelector('#aff-taille-v').textContent = etat.taille + ' %';
      d.querySelectorAll('[data-aff-taille]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.affTaille) === etat.taille)));
      d.querySelectorAll('input[name=aff-largeur]').forEach((r) => { r.checked = r.value === etat.largeur; });
    };
    d.addEventListener('change', (ev) => {
      const t = ev.target;
      if (t.dataset.affCours) changer(basculerCours(etat, t.dataset.affCours, t.checked));
      else if (t.name === 'aff-largeur') changer({ ...etat, largeur: t.value });
      synchro();
    });
    d.addEventListener('input', (ev) => { if (ev.target.id === 'aff-taille') { changer({ ...etat, taille: Number(ev.target.value) }); synchro(); } });
    d.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.affTaille) changer({ ...etat, taille: Number(b.dataset.affTaille) });
      if (b.dataset.aff === 'defaut') changer(defaut());
      synchro();
    });
    synchro(); d.showModal ? d.showModal() : d.setAttribute('open', '');
  }
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-aff="ouvrir"]'); if (b) dialogue(); });
  // l'autre onglet du navigateur change un réglage : celui-ci suit
  g.addEventListener('storage', (ev) => { if (ev.key === CLE) { etat = lire(); appliquer(etat); majBoutons(); document.dispatchEvent(new CustomEvent('qdd:affichage', { detail: etat })); } });
  document.addEventListener('DOMContentLoaded', () => { appliquer(etat); majBoutons(); });
})(typeof window !== 'undefined' ? window : globalThis);
