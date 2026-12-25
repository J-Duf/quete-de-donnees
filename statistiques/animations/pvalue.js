// Animation 2 : test d'hypothèse et p-value. Écrit pour ce projet (aucun code tiers).
import { dnorm, pnorm, qnorm, dt, pt, qt } from './maths.js';
import { hs, cadre, curseur, choix, echelle, svgBase, chemin, axeX, fr, fp } from './ui.js';

export default {
  id: 'pvalue',
  titre: "Test d'hypothèse et p-value",
  resume: "Déplace la valeur observée sur la courbe de ce qu'on attend si l'hypothèse nulle est vraie : la p-value est l'aire colorée, le seuil α décide.",
  fiches: ['t-welch', 'comparaisons-multiples', 'puissance'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: "Test d'hypothèse et p-value",
      accroche: "La courbe montre les valeurs de la statistique de test qu'on obtiendrait si l'hypothèse nulle H0 était vraie. La p-value est la probabilité, SOUS H0, d'obtenir une valeur au moins aussi extrême que celle observée.",
      consignes: ["Fais glisser la valeur observée (souris, doigt ou curseur) : l'aire orange grandit ou rétrécit.", "Change α : la zone de rejet (bleu) s'agrandit ou se réduit. Passe en test unilatéral : la p-value est divisée par deux si la valeur va dans le bon sens."],
      legende: [['var(--an-c2)', 'p-value (aire au-delà de la valeur observée)'], ['var(--an-c1)', 'zone de rejet de H0 (aire totale = α)'], ['var(--an-ink)', 'valeur observée']]
    });
    let obs = 1.8, alpha = 0.05, bilat = true, ddl = 0;   // ddl = 0 : loi normale
    const L = 640, H = 250, M = { g: 24, d: 14, h: 16, b: 42 };
    const sx = echelle(-4.5, 4.5, M.g, L - M.d);
    const svg = svgBase(L, H, "Distribution de la statistique sous l'hypothèse nulle"); svg.setAttribute('tabindex', '0'); scene.append(svg);
    const dens = (x) => (ddl ? dt(x, ddl) : dnorm(x)), cdf = (x) => (ddl ? pt(x, ddl) : pnorm(x)), quant = (p) => (ddl ? qt(p, ddl) : qnorm(p));
    const xs = Array.from({ length: 181 }, (_, i) => -4.5 + i * 0.05), sy = echelle(0, 0.42, H - M.b, M.h);
    function aire(a, b, couleur, opacite) { const px = xs.filter((x) => x >= a && x <= b); if (px.length < 2) return; svg.append(hs('path', { d: chemin(px, px.map(dens), sx, sy) + `L${sx(px[px.length - 1])},${sy(0)}L${sx(px[0])},${sy(0)}Z`, fill: couleur, 'fill-opacity': opacite })); }
    function dessiner() {
      svg.textContent = '';
      const crit = bilat ? quant(1 - alpha / 2) : quant(1 - alpha), p = bilat ? 2 * (1 - cdf(Math.abs(obs))) : 1 - cdf(obs);
      aire(crit, 4.5, 'var(--an-c1)', 0.35); if (bilat) aire(-4.5, -crit, 'var(--an-c1)', 0.35);
      if (bilat) { aire(Math.abs(obs), 4.5, 'var(--an-c2)', 0.75); aire(-4.5, -Math.abs(obs), 'var(--an-c2)', 0.75); } else aire(obs, 4.5, 'var(--an-c2)', 0.75);
      svg.append(hs('path', { d: chemin(xs, xs.map(dens), sx, sy), fill: 'none', stroke: 'var(--an-ink)', 'stroke-width': 2 }));
      svg.append(hs('line', { x1: sx(obs), x2: sx(obs), y1: M.h, y2: H - M.b, stroke: 'var(--an-ink)', 'stroke-width': 3 }), hs('circle', { cx: sx(obs), cy: M.h + 2, r: 8, fill: 'var(--an-ink)' }));
      axeX(svg, sx, [-4, -3, -2, -1, 0, 1, 2, 3, 4], H - M.b, ddl ? `statistique t (${ddl} ddl)` : 'statistique z');
      const rejet = p < alpha;
      lecture.innerHTML = '';
      lecture.append(`Valeur observée : ${fr(obs)}. ${fp(p)} (${bilat ? 'test bilatéral' : 'test unilatéral à droite'}), seuil α = ${fr(alpha, 3)}, valeur critique ${bilat ? '±' : ''}${fr(crit)}. `, hs('span', {}, '') );
      lecture.append(rejet ? 'On rejette H0 : le résultat est « statistiquement significatif ». Cela ne dit rien de l’importance pratique.' : 'On ne rejette pas H0 : pas de preuve d’écart, ce qui n’est pas une preuve d’absence d’écart.');
      svg.setAttribute('aria-label', `Valeur observée ${fr(obs)}, p-value ${fr(p, 4)}`);
    }
    const c = curseur(cmd, { etiquette: 'Valeur observée', min: -4, max: 4, pas: 0.05, valeur: obs, format: (v) => fr(v), surChangement: (v) => { obs = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Seuil α', min: 0.005, max: 0.2, pas: 0.005, valeur: alpha, format: (v) => fr(v, 3), surChangement: (v) => { alpha = v; dessiner(); } });
    choix(cmd, 'Type de test', [['b', 'Bilatéral'], ['u', 'Unilatéral à droite']], 'b', (v) => { bilat = v === 'b'; dessiner(); });
    curseur(cmd, { etiquette: 'Degrés de liberté (0 = loi normale)', min: 0, max: 30, pas: 1, valeur: 0, format: (v) => (v ? v : 'normale'), surChangement: (v) => { ddl = v; dessiner(); } });
    const depuisPointeur = (e) => { const r = svg.getBoundingClientRect(); const x = sx.inverse((e.clientX - r.left) * L / r.width); obs = Math.max(-4, Math.min(4, Math.round(x * 20) / 20)); c.regler(obs); dessiner(); };
    let glisse = false;
    svg.addEventListener('pointerdown', (e) => { glisse = true; svg.setPointerCapture(e.pointerId); depuisPointeur(e); });
    svg.addEventListener('pointermove', (e) => { if (glisse) depuisPointeur(e); });
    svg.addEventListener('pointerup', () => { glisse = false; });
    svg.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key]; if (d) { e.preventDefault(); obs = Math.max(-4, Math.min(4, Math.round((obs + d) * 20) / 20)); c.regler(obs); dessiner(); } });
    dessiner();
  }
};
