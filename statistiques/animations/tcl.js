// Animation 1 : distribution d'échantillonnage et théorème central limite. Écrit pour ce projet (aucun code tiers).
import { graine, rnorm, dnorm, moyenne, ecartType } from './maths.js';
import { h, hs, cadre, curseur, bouton, choix, echelle, svgBase, chemin, axeX, fr } from './ui.js';

const POPULATIONS = {
  normale: { nom: 'Normale (en cloche)', mu: 5, sigma: 1.5, tirer: (a) => rnorm(a, 5, 1.5), densite: (x) => dnorm(x, 5, 1.5) },
  asymetrique: { nom: 'Asymétrique (queue vers la droite)', mu: 2, sigma: 2, tirer: (a) => -2 * Math.log(1 - a()), densite: (x) => (x < 0 ? 0 : Math.exp(-x / 2) / 2) },
  bimodale: { nom: 'Bimodale (deux bosses)', mu: 5, sigma: Math.sqrt(0.49 + 4), tirer: (a) => rnorm(a, a() < 0.5 ? 3 : 7, 0.7), densite: (x) => 0.5 * dnorm(x, 3, 0.7) + 0.5 * dnorm(x, 7, 0.7) }
};

export default {
  id: 'tcl',
  titre: "Distribution d'échantillonnage et théorème central limite",
  resume: "Tire des échantillons dans une population de forme étrange : la distribution des MOYENNES devient une cloche, d'autant plus étroite que l'échantillon est grand.",
  fiches: ['t-welch', 'tailles-effet', 'puissance'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: "Distribution d'échantillonnage et théorème central limite",
      accroche: "Une moyenne d'échantillon change à chaque tirage : elle a sa propre distribution. Quelle que soit la forme de la population, cette distribution tend vers une cloche quand la taille d'échantillon n augmente.",
      consignes: ["Choisis la population « asymétrique » avec n = 1, tire 1000 échantillons, puis passe à n = 30 et recommence : compare les formes.", "Observe que l'écart-type des moyennes vaut environ σ/√n (courbe pointillée)."],
      legende: [['var(--an-c1)', 'population'], ['var(--an-c2)', 'moyennes observées'], ['var(--an-c3)', 'cloche théorique (normale de moyenne μ et d’écart-type σ/√n)']]
    });
    let alea = graine(2026), pop = POPULATIONS.normale, n = 5, moyennes = [], dernier = [];
    const L = 640, HP = 150, HM = 190, M = { g: 30, d: 14, h: 10, b: 36 };
    const sx = echelle(0, 10, M.g, L - M.d);
    const svgP = svgBase(L, HP, 'Population et dernier échantillon'), svgM = svgBase(L, HM, 'Histogramme des moyennes d’échantillons');
    scene.append(svgP, svgM);
    const BINS = 40, largeurBin = 10 / BINS;
    function dessiner() {
      svgP.textContent = ''; svgM.textContent = '';
      const xs = Array.from({ length: 201 }, (_, i) => i * 0.05), dens = xs.map(pop.densite), dmax = Math.max(...dens);
      const syP = echelle(0, dmax * 1.1, HP - M.b, M.h);
      svgP.append(hs('path', { d: chemin(xs, dens, sx, syP) + `L${sx(10)},${syP(0)}L${sx(0)},${syP(0)}Z`, fill: 'var(--an-c1)', 'fill-opacity': 0.25, stroke: 'var(--an-c1)', 'stroke-width': 2 }));
      for (const v of dernier) svgP.append(hs('circle', { cx: sx(Math.min(10, Math.max(0, v))), cy: HP - M.b - 6, r: 3.2, fill: 'var(--an-c2)', 'fill-opacity': 0.75 }));
      svgP.append(hs('line', { x1: sx(pop.mu), x2: sx(pop.mu), y1: M.h, y2: HP - M.b, stroke: 'var(--an-ink)', 'stroke-dasharray': '4 3' }), hs('text', { x: sx(pop.mu) + 4, y: M.h + 10 }, 'μ'));
      axeX(svgP, sx, [0, 2, 4, 6, 8, 10], HP - M.b, 'valeur mesurée');
      const comptes = new Array(BINS).fill(0);
      for (const m of moyennes) { const i = Math.min(BINS - 1, Math.max(0, Math.floor(m / largeurBin))); comptes[i]++; }
      const sigmaM = pop.sigma / Math.sqrt(n), total = moyennes.length || 1;
      const densMax = Math.max(dnorm(pop.mu, pop.mu, sigmaM), ...comptes.map((c) => c / total / largeurBin));
      const syM = echelle(0, densMax * 1.1, HM - M.b, M.h);
      comptes.forEach((c, i) => { const y = syM(c / total / largeurBin); svgM.append(hs('rect', { x: sx(i * largeurBin) + 0.5, y, width: Math.max(0, sx(largeurBin) - sx(0) - 1), height: HM - M.b - y, fill: 'var(--an-c2)', 'fill-opacity': 0.8 })); });
      const gx = Array.from({ length: 201 }, (_, i) => i * 0.05);
      svgM.append(hs('path', { d: chemin(gx, gx.map((x) => dnorm(x, pop.mu, sigmaM)), sx, syM), fill: 'none', stroke: 'var(--an-c3)', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
      axeX(svgM, sx, [0, 2, 4, 6, 8, 10], HM - M.b, `moyenne de n = ${n} valeurs`);
      lecture.textContent = moyennes.length
        ? `${moyennes.length} moyennes tirées. Moyenne des moyennes : ${fr(moyenne(moyennes))} (μ = ${fr(pop.mu)}). Écart-type des moyennes : ${fr(moyennes.length > 1 ? ecartType(moyennes) : NaN)} (σ/√n = ${fr(sigmaM)}).`
        : `Aucun échantillon tiré. Population : μ = ${fr(pop.mu)}, σ = ${fr(pop.sigma)}. Clique sur « Tirer un échantillon ».`;
    }
    function tirer(k) { for (let j = 0; j < k; j++) { dernier = Array.from({ length: n }, () => pop.tirer(alea)); moyennes.push(moyenne(dernier)); } dessiner(); }
    choix(cmd, 'Population', Object.entries(POPULATIONS).map(([k, p]) => [k, p.nom]), 'normale', (v) => { pop = POPULATIONS[v]; moyennes = []; dernier = []; dessiner(); });
    curseur(cmd, { etiquette: "Taille d'échantillon n", min: 1, max: 100, valeur: n, surChangement: (v) => { n = v; moyennes = []; dernier = []; dessiner(); } });
    bouton(cmd, 'Tirer un échantillon', () => tirer(1), true);
    bouton(cmd, 'Tirer 1000 échantillons', () => tirer(1000));
    bouton(cmd, 'Recommencer', () => { alea = graine(2026); moyennes = []; dernier = []; dessiner(); });
    dessiner();
  }
};
