// Animation 6 : deux groupes et test t. Chevauchement des populations, échantillons, taille d'effet, p-value. Écrit pour ce projet (aucun code tiers).
import { pnorm, dnorm, graine, rnorm, moyenne, ecartType, tWelch } from './maths.js';
import { hs, cadre, curseur, bouton, echelle, svgBase, chemin, axeX, fr, fp } from './ui.js';

export default {
  id: 'deux-groupes',
  titre: 'Deux groupes et test t',
  resume: "Deux populations plus ou moins éloignées, deux échantillons tirés dedans : glisse l'écart ou l'effectif et vois quand le test t de Welch devient significatif.",
  fiches: ['t-welch', 'tailles-effet', 'puissance', 'mann-whitney'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'Deux groupes et test t',
      accroche: "On compare la moyenne de deux groupes. Le test t de Welch rapporte l'écart observé entre les moyennes à son incertitude : plus les groupes sont éloignés (relativement à leur dispersion) et nombreux, plus le test est « significatif ».",
      consignes: ["Mets un écart de 0,3 écart-type avec n = 10 : les courbes se chevauchent presque totalement et le test ne voit presque rien. Monte n à 100 puis clique sur « Répéter 200 fois » : le même écart est détecté bien plus souvent, mais pas toujours.", "Mets un grand écart avec n = 5 : tu peux rater un effet pourtant énorme. Le bouton « Répéter 200 fois » donne la fréquence des tests significatifs sur 200 expériences identiques."],
      legende: [['var(--an-c1)', 'groupe A'], ['var(--an-c2)', 'groupe B'], ['var(--an-c4)', 'zone de chevauchement des deux populations'], ['var(--an-ink)', 'moyennes observées (traits verticaux)']]
    });
    const L = 640, H = 336, M = { g: 16, d: 14 }, sx = echelle(-4, 6, M.g, L - M.d), sy = echelle(0, 0.45, 150, 12);
    let ecart = 1, n = 20, graineN = 1, za = [], zb = [], derniere = '';
    const svg = svgBase(L, H, 'Deux populations et deux échantillons'); scene.append(svg);
    function tirer() { const a = graine(graineN * 104729); za = Array.from({ length: 100 }, () => rnorm(a)); zb = Array.from({ length: 100 }, () => rnorm(a)); }
    const xs = Array.from({ length: 201 }, (_, i) => -4 + i * 0.05);
    function dessiner() {
      svg.textContent = '';
      const A = za.slice(0, n), B = zb.slice(0, n).map((z) => z + ecart);
      const mi = (x) => Math.min(dnorm(x), dnorm(x, ecart));
      svg.append(hs('path', { d: chemin(xs, xs.map(mi), sx, sy) + `L${sx(6)},${sy(0)}L${sx(-4)},${sy(0)}Z`, fill: 'var(--an-c4)', 'fill-opacity': 0.5 }));
      svg.append(hs('path', { d: chemin(xs, xs.map((x) => dnorm(x)), sx, sy), fill: 'none', stroke: 'var(--an-c1)', 'stroke-width': 2.5 }), hs('path', { d: chemin(xs, xs.map((x) => dnorm(x, ecart)), sx, sy), fill: 'none', stroke: 'var(--an-c2)', 'stroke-width': 2.5 }));
      const a2 = graine(7);
      const bande = (v, y, couleur, nom) => {
        svg.append(hs('text', { x: M.g, y: y - 22 }, nom));
        v.forEach((x) => svg.append(hs('circle', { cx: sx(x), cy: y + (a2() - 0.5) * 24, r: 4, fill: couleur, 'fill-opacity': 0.75 })));
        svg.append(hs('line', { x1: sx(moyenne(v)), x2: sx(moyenne(v)), y1: y - 20, y2: y + 20, stroke: 'var(--an-ink)', 'stroke-width': 3 }));
      };
      bande(A, 202, 'var(--an-c1)', `Groupe A (n = ${n})`); bande(B, 262, 'var(--an-c2)', `Groupe B (n = ${n})`);
      axeX(svg, sx, [-4, -2, 0, 2, 4, 6], 296, 'unités d’écart-type de la population A');
      const w = tWelch(B, A), sp = Math.sqrt((ecartType(A) ** 2 + ecartType(B) ** 2) / 2), dObs = (moyenne(B) - moyenne(A)) / sp;
      const recouvre = 2 * pnorm(-Math.abs(ecart) / 2), pbs = pnorm(ecart / Math.SQRT2);
      lecture.textContent = `Écart réel entre populations : ${fr(ecart)} écart-type, soit ${fr(100 * recouvre, 0)} % de chevauchement ; un individu de B dépasse un individu de A dans ${fr(100 * pbs, 0)} % des cas. Observé : moyenne A ${fr(moyenne(A))}, B ${fr(moyenne(B))}, d de Cohen ${fr(dObs)}. Test t de Welch : t = ${fr(w.t)}, ddl = ${fr(w.ddl, 1)}, ${fp(w.p)} → ${w.p < 0.05 ? 'significatif à 5 %' : 'non significatif à 5 %'}. ${derniere}`;
    }
    function repeter() {
      let sig = 0; const a = graine(graineN * 31 + n * 7 + Math.round(ecart * 100));
      for (let k = 0; k < 200; k++) { const A = Array.from({ length: n }, () => rnorm(a)), B = Array.from({ length: n }, () => rnorm(a, ecart)); if (tWelch(B, A).p < 0.05) sig++; }
      derniere = `Sur 200 expériences identiques, ${sig} sont significatives (${fr(sig / 2, 1)} %) : c'est la puissance du plan (n = ${n}, écart = ${fr(ecart)}).`; dessiner();
    }
    const maj = () => { derniere = ''; dessiner(); };
    curseur(cmd, { etiquette: 'Écart entre les moyennes (en écarts-types)', min: 0, max: 2, pas: 0.05, valeur: ecart, format: (v) => fr(v), surChangement: (v) => { ecart = v; maj(); } });
    curseur(cmd, { etiquette: 'Effectif n par groupe', min: 3, max: 100, valeur: n, surChangement: (v) => { n = v; maj(); } });
    bouton(cmd, 'Nouveaux échantillons', () => { graineN++; tirer(); maj(); }, true);
    bouton(cmd, 'Répéter 200 fois', repeter);
    tirer(); dessiner();
  }
};
