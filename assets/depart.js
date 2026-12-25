// « Par où je commence ? » : trois questions, une leçon conseillée. Tout est calculé dans la page (rien n'est envoyé nulle part).
// choisir(regles, reponses, masques) est pur : la PREMIÈRE règle dont tous les critères « si » correspondent gagne ; une règle sans « si » sert de repli.
// masques : les cours que la personne a retirés de sa barre (assets/affichage.js) : une règle qui y mène est sautée, on ne recommande pas un cours masqué.
(function (g) {
  'use strict';
  const choisir = (regles, reponses, masques) => (regles || []).find((r) => !(masques || []).includes(r.piste) && Object.entries(r.si || {}).every(([k, v]) => reponses[k] === v)) || null;
  g.QDDDepart = { choisir };
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', () => {
    const liste = document.querySelector('[data-avant]');   // page « Avant de commencer » : les cases cochées sont retenues dans ce navigateur (clé à part, hors de la progression)
    if (liste) { const k = 'qdd:avant:' + liste.dataset.avant; let s = []; try { s = JSON.parse(localStorage.getItem(k) || '[]'); } catch { /* */ } const cases = liste.querySelectorAll('input[type=checkbox]');
      cases.forEach((c) => { c.checked = s.includes(+c.dataset.n); c.addEventListener('change', () => { try { localStorage.setItem(k, JSON.stringify([...cases].filter((x) => x.checked).map((x) => +x.dataset.n))); } catch { /* */ } }); }); }
    const racine = document.querySelector('[data-depart]'); if (!racine) return;
    const donnees = JSON.parse(document.getElementById('depart-data').textContent), sortie = racine.querySelector('[data-depart-resultat]'), CLE = 'qdd:depart';
    const lire = () => { const r = {}; racine.querySelectorAll('input[type=radio]:checked').forEach((i) => { r[i.name] = i.value; }); return r; };
    const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };
    const lien = (l, cls) => { const a = el('a', l.titre, cls); a.href = l.href; return a; };
    function afficher() {
      const rep = lire(); try { localStorage.setItem(CLE, JSON.stringify(rep)); } catch { /* navigation privée : tant pis */ }
      sortie.replaceChildren();
      if (donnees.questions.some((q) => !rep[q.id])) { sortie.hidden = true; return; }
      const masques = g.QDDAffichage ? g.QDDAffichage.masques() : [], voulue = choisir(donnees.regles, rep), r = choisir(donnees.regles, rep, masques);
      if (!voulue) { sortie.hidden = true; return; }
      if (!r) { sortie.hidden = false; sortie.append(el('h3', 'Le cours conseillé est masqué'), el('p', `Pour tes réponses, je te conseillerais ${voulue.pisteNom}, mais tu l'as retiré de ta barre du haut. Remets-le avec le bouton « Affichage » en haut de la page, ou choisis un cours dans la barre.`)); return; }
      sortie.hidden = false;
      sortie.append(el('h3', 'Ta première leçon'), (() => { const p = el('p', '', 'depart-lecon'); p.append(lien(r.lecon, 'btn'), el('span', ` ${r.lecon.duree ? `· environ ${r.lecon.duree} min ` : ''}· ${r.pisteNom || r.piste.toUpperCase()}`, 'meta')); return p; })(), el('p', r.pourquoi));
      if (voulue !== r) sortie.append(el('p', `(${voulue.pisteNom} est masqué dans ta barre du haut : je te propose donc ce cours-ci.)`, 'meta'));
      if (r.puis) { const p = el('p', 'Ensuite : '); p.append(lien(r.puis)); sortie.append(p); }
      const p2 = el('p', '', 'meta'); if (r.avant) { const a = el('a', 'Avant de commencer : ce qu\'il faut installer, dans l\'ordre'); a.href = r.avant; p2.append(a, ' · '); } p2.append('tu peux changer tes réponses ci-dessus quand tu veux.'); sortie.append(p2);
    }
    racine.addEventListener('change', afficher); document.addEventListener('qdd:affichage', afficher);
    try { const s = JSON.parse(localStorage.getItem(CLE) || '{}'); for (const [k, v] of Object.entries(s)) { const i = racine.querySelector(`input[name="${CSS.escape(k)}"][value="${CSS.escape(v)}"]`); if (i) i.checked = true; } } catch { /* rien à restaurer */ }
    racine.querySelector('[data-depart-js]').hidden = false; racine.querySelectorAll('[data-depart-sans-js]').forEach((x) => { x.hidden = true; });
    afficher();
  });
})(typeof window !== 'undefined' ? window : globalThis);
