// Animation 4 : erreurs de type I et II, puissance. Écrit pour ce projet (aucun code tiers).
import { dnorm, pnorm, qnorm } from './maths.js';
import { hs, cadre, curseur, choix, echelle, svgBase, chemin, axeX, fr } from './ui.js';

export default {
  id: 'puissance',
  titre: 'Erreurs de type I et II, et puissance',
  resume: "Deux courbes : ce qu'on observe si H0 est vraie et si l'effet existe. Le seuil α, la taille d'effet et l'effectif décident de la puissance.",
  fiches: ['puissance', 'tailles-effet', 't-welch'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'Erreurs de type I et II, et puissance',
      accroche: "Comparer deux groupes de n individus, c'est regarder une statistique qui vaut 0 en moyenne si H0 est vraie, et d = effet × √(n/2) en moyenne si l'effet existe. Le seuil α fixe la frontière de décision.",
      consignes: ["Fixe un petit effet (d = 0,3) et n = 20 : la puissance est faible, l'aire orange (β) domine. Augmente n jusqu'à 80 % de puissance.", "Baisse α à 0,01 : le risque de faux positif diminue, mais la puissance aussi."],
      legende: [['var(--an-c1)', 'α : erreur de type I (conclure à un effet qui n’existe pas)'], ['var(--an-c2)', 'β : erreur de type II (manquer un effet réel)'], ['var(--an-c3)', 'puissance = 1 − β (détecter l’effet réel)']]
    });
    let alpha = 0.05, d = 0.5, n = 30, bilat = true;
    const L = 640, H = 240, M = { g: 20, d: 14, h: 14, b: 42 }, sy = echelle(0, 0.42, H - M.b, M.h);
    let sx = echelle(-4, 8, M.g, L - M.d), xs = [];
    const svg = svgBase(L, H, 'Distribution sous H0 et sous H1'); scene.append(svg);
    function aire(f, a, b, couleur, op) { const px = xs.filter((x) => x >= a && x <= b); if (px.length < 2) return; svg.append(hs('path', { d: chemin(px, px.map(f), sx, sy) + `L${sx(px[px.length - 1])},${sy(0)}L${sx(px[0])},${sy(0)}Z`, fill: couleur, 'fill-opacity': op })); }
    function dessiner() {
      svg.textContent = ''; const delta = d * Math.sqrt(n / 2), crit = bilat ? qnorm(1 - alpha / 2) : qnorm(1 - alpha);
      const xmax = Math.max(6, Math.ceil(delta + 4)); sx = echelle(-4, xmax, M.g, L - M.d); xs = Array.from({ length: Math.round((xmax + 4) / 0.05) + 1 }, (_, i) => -4 + i * 0.05);
      const f0 = (x) => dnorm(x), f1 = (x) => dnorm(x, delta, 1);
      aire(f1, bilat ? -crit : -4, crit, 'var(--an-c2)', 0.45); aire(f1, crit, xmax, 'var(--an-c3)', 0.45); if (bilat) aire(f1, -4, -crit, 'var(--an-c3)', 0.45); aire(f0, crit, xmax, 'var(--an-c1)', 0.7); if (bilat) aire(f0, -4, -crit, 'var(--an-c1)', 0.7);
      svg.append(hs('path', { d: chemin(xs, xs.map(f0), sx, sy), fill: 'none', stroke: 'var(--an-ink)', 'stroke-width': 2 }), hs('path', { d: chemin(xs, xs.map(f1), sx, sy), fill: 'none', stroke: 'var(--an-ink)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
      for (const c of bilat ? [-crit, crit] : [crit]) svg.append(hs('line', { x1: sx(c), x2: sx(c), y1: M.h, y2: H - M.b, stroke: 'var(--an-ink)', 'stroke-width': 1.5 }));
      svg.append(hs('text', { x: sx(0), y: M.h + 4, 'text-anchor': 'middle' }, 'H0 vraie'), hs('text', { x: sx(delta), y: M.h + 4, 'text-anchor': 'middle' }, 'effet réel'));
      axeX(svg, sx, Array.from({ length: Math.floor((xmax + 4) / 2) + 1 }, (_, i) => -4 + 2 * i), H - M.b, 'statistique de test');
      const puiss = 1 - pnorm(crit - delta) + (bilat ? pnorm(-crit - delta) : 0);
      lecture.textContent = `α = ${fr(alpha, 3)} (risque de faux positif), puissance = ${fr(100 * puiss, 1)} %, β = ${fr(100 * (1 - puiss), 1)} % (risque de manquer l'effet). Effet d = ${fr(d)}, n = ${n} par groupe, paramètre de décalage d√(n/2) = ${fr(delta)}. Calcul par la loi normale : le test t exact donne un peu moins quand n est petit.`;
    }
    curseur(cmd, { etiquette: 'Seuil α', min: 0.005, max: 0.2, pas: 0.005, valeur: alpha, format: (v) => fr(v, 3), surChangement: (v) => { alpha = v; dessiner(); } });
    curseur(cmd, { etiquette: "Taille d'effet d (écart / écart-type)", min: 0, max: 2, pas: 0.05, valeur: d, format: (v) => fr(v), surChangement: (v) => { d = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Effectif n par groupe', min: 2, max: 200, valeur: n, surChangement: (v) => { n = v; dessiner(); } });
    choix(cmd, 'Type de test', [['b', 'Bilatéral'], ['u', 'Unilatéral']], 'b', (v) => { bilat = v === 'b'; dessiner(); });
    dessiner();
  }
};
