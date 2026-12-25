// Animation 7 : ANOVA à un facteur. Variation entre les groupes contre variation dans les groupes. Écrit pour ce projet (aucun code tiers).
import { graine, rnorm, moyenne, anova1 } from './maths.js';
import { hs, cadre, curseur, bouton, choix, echelle, svgBase, fr, fp } from './ui.js';

export default {
  id: 'anova',
  titre: 'ANOVA : variation entre et dans les groupes',
  resume: "Compare plusieurs groupes : l'ANOVA regarde si les moyennes des groupes diffèrent plus que ne le voudrait la dispersion des points à l'intérieur de chaque groupe.",
  fiches: ['anova-1-facteur', 'post-hoc-multiples', 'kruskal-wallis', 'tailles-effet'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'ANOVA : variation entre et dans les groupes',
      accroche: "L'ANOVA décompose la variation totale en deux parts : celle qui sépare les moyennes des groupes (entre) et celle qui reste à l'intérieur de chaque groupe (dans). Le rapport des deux, F, dit si les groupes diffèrent plus que le hasard seul ne l'explique.",
      consignes: ["Mets l'écart entre les groupes à 0 : les moyennes de groupe bougent un peu au hasard et F reste proche de 1. Augmente l'écart : la barre orange grandit et F aussi.", "Garde un écart moyen, puis augmente la dispersion dans les groupes : la barre bleue gonfle, F retombe, les groupes se mélangent."],
      legende: [['var(--an-c1)', 'variation DANS les groupes (point → moyenne de son groupe)'], ['var(--an-c2)', 'variation ENTRE les groupes (moyenne du groupe → moyenne générale)'], ['var(--an-mute)', 'observations ; trait pointillé = moyenne générale']]
    });
    const L = 640, H = 330, Y0 = 14, Y1 = H - 36;
    const sy = echelle(-11, 11, Y1, Y0);
    let k = 3, n = 10, ecart = 1, sd = 1.5, graineN = 1, mode = 'les-deux', z = [];
    const svg = svgBase(L, H, 'Points de plusieurs groupes avec moyennes de groupe et moyenne générale'); scene.append(svg);
    function tirer() { const a = graine(graineN * 15485863); z = Array.from({ length: 6 }, () => Array.from({ length: 40 }, () => rnorm(a))); }
    const hash = (g, i) => ((Math.sin((g + 1) * 91.7 + i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    function dessiner() {
      svg.textContent = '';
      const groupes = Array.from({ length: k }, (_, g) => z[g].slice(0, n).map((u) => ecart * (g - (k - 1) / 2) + sd * u));
      const gm = moyenne(groupes.flat()), res = anova1(groupes);
      const zone = { x0: 46, x1: 430 }, pas = (zone.x1 - zone.x0) / k;
      for (let v = -10; v <= 10; v += 5) { svg.append(hs('line', { class: 'an-grille', x1: zone.x0, x2: zone.x1, y1: sy(v), y2: sy(v) }), hs('text', { x: zone.x0 - 6, y: sy(v) + 4, 'text-anchor': 'end' }, v)); }
      svg.append(hs('line', { x1: zone.x0, x2: zone.x1, y1: sy(gm), y2: sy(gm), stroke: 'var(--an-ink)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }));
      groupes.forEach((v, g) => {
        const cx = zone.x0 + pas * (g + 0.5), m = moyenne(v), bord = (x) => Math.max(-10.8, Math.min(10.8, x));
        v.forEach((x, i) => {
          const px = cx + (hash(g, i) - 0.5) * Math.min(pas * 0.7, 70);
          if (mode !== 'entre') svg.append(hs('line', { x1: px, x2: px, y1: sy(bord(x)), y2: sy(m), stroke: 'var(--an-c1)', 'stroke-width': 1.2, 'stroke-opacity': 0.8 }));
          svg.append(hs('circle', { cx: px, cy: sy(bord(x)), r: 3.8, fill: 'var(--an-mute)', 'fill-opacity': 0.85 }));
        });
        svg.append(hs('line', { x1: cx - pas * 0.4, x2: cx + pas * 0.4, y1: sy(m), y2: sy(m), stroke: 'var(--an-ink)', 'stroke-width': 3 }));
        if (mode !== 'dans') svg.append(hs('line', { x1: cx + pas * 0.4, x2: cx + pas * 0.4, y1: sy(gm), y2: sy(m), stroke: 'var(--an-c2)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
        svg.append(hs('text', { x: cx, y: H - 14, 'text-anchor': 'middle' }, `Groupe ${g + 1}`));
      });
      // barre empilée : part de la variation totale
      const tot = res.ssb + res.ssw, bx = 466, bw = 50, hb = (Y1 - Y0), hS = hb * res.ssb / tot;
      svg.append(hs('rect', { x: bx, y: Y1 - hS, width: bw, height: hS, fill: 'var(--an-c2)', 'fill-opacity': 0.85 }), hs('rect', { x: bx, y: Y0, width: bw, height: hb - hS, fill: 'var(--an-c1)', 'fill-opacity': 0.85 }));
      svg.append(hs('text', { x: bx + bw / 2, y: Y0 - 3, 'text-anchor': 'middle' }, 'Variation totale'), hs('text', { x: bx + bw + 6, y: Y1 - hS / 2 + 4 }, `${fr(100 * res.ssb / tot, 0)} % entre`), hs('text', { x: bx + bw + 6, y: Y0 + (hb - hS) / 2 + 4 }, `${fr(100 * res.ssw / tot, 0)} % dans`));
      lecture.textContent = `Variation entre les groupes (SC = ${fr(res.ssb, 1)}, variance ${fr(res.ssb / res.ddl1, 2)} pour ${res.ddl1} ddl) ÷ variation dans les groupes (SC = ${fr(res.ssw, 1)}, variance ${fr(res.ssw / res.ddl2, 2)} pour ${res.ddl2} ddl) : F = ${fr(res.F)}, ${fp(res.p)}. ${res.p < 0.05 ? 'Au moins un groupe diffère des autres (significatif à 5 %) : un test post hoc dira lesquels.' : 'Pas de différence démontrée entre les groupes à 5 %.'}`;
    }
    curseur(cmd, { etiquette: 'Écart entre les moyennes des groupes', min: 0, max: 2, pas: 0.05, valeur: ecart, format: (v) => fr(v), surChangement: (v) => { ecart = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Dispersion dans les groupes (écart-type)', min: 0.3, max: 2.5, pas: 0.1, valeur: sd, format: (v) => fr(v, 1), surChangement: (v) => { sd = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Nombre de groupes', min: 2, max: 5, valeur: k, surChangement: (v) => { k = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Effectif par groupe', min: 3, max: 40, valeur: n, surChangement: (v) => { n = v; dessiner(); } });
    choix(cmd, 'Écarts affichés', [['les-deux', 'Les deux'], ['entre', 'Seulement entre les groupes'], ['dans', 'Seulement dans les groupes']], mode, (v) => { mode = v; dessiner(); });
    bouton(cmd, 'Nouveaux échantillons', () => { graineN++; tirer(); dessiner(); }, true);
    tirer(); dessiner();
  }
};
