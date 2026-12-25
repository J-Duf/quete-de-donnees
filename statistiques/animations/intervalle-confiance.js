// Animation 3 : intervalle de confiance. Écrit pour ce projet (aucun code tiers).
import { graine, rnorm, moyenne, ecartType, qt } from './maths.js';
import { hs, cadre, curseur, choix, bouton, echelle, svgBase, axeX, fr } from './ui.js';

export default {
  id: 'intervalle-confiance',
  titre: 'Intervalle de confiance : que veut dire « 95 % » ?',
  resume: "Refais 100 fois la même étude : environ 95 des 100 intervalles contiennent la vraie valeur. Un intervalle isolé la contient ou non, on ne le sait jamais.",
  fiches: ['t-welch', 'tailles-effet', 'permutation-bootstrap'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: "Intervalle de confiance : que veut dire « 95 % » ?",
      accroche: "Chaque barre est l'intervalle de confiance de la moyenne calculé sur UN échantillon différent d'une même population (vraie moyenne = 50). Le « 95 % » décrit la procédure répétée, pas un intervalle particulier.",
      consignes: ["Clique plusieurs fois sur « Nouveaux échantillons » : le nombre de barres qui manquent la ligne verticale varie autour de 5 sur 100.", "Baisse la taille d'échantillon n : les barres s'allongent mais la proportion qui contient 50 reste la même. Change le niveau de confiance : les barres s'allongent avec 99 %."],
      legende: [['var(--an-c3)', 'intervalle qui contient la vraie moyenne'], ['var(--an-c2)', 'intervalle qui la manque'], ['var(--an-ink)', 'vraie moyenne (50)']]
    });
    const MU = 50, SIGMA = 10, K = 100; let n = 10, niveau = 0.95, tirage = 0, alea;
    const L = 640, M = { g: 20, d: 16, h: 10, b: 40 }, ligne = 4.2, H = M.h + K * ligne + M.b;
    const sx = echelle(25, 75, M.g, L - M.d), svg = svgBase(L, H, 'Cent intervalles de confiance'); scene.append(svg);
    function tirer() {
      tirage++; alea = graine(1000 + tirage); svg.textContent = ''; let dedans = 0, largeur = 0;
      svg.append(hs('line', { x1: sx(MU), x2: sx(MU), y1: M.h - 4, y2: H - M.b, stroke: 'var(--an-ink)', 'stroke-width': 2 }));
      for (let i = 0; i < K; i++) {
        const v = Array.from({ length: n }, () => rnorm(alea, MU, SIGMA)), m = moyenne(v), e = qt(1 - (1 - niveau) / 2, n - 1) * ecartType(v) / Math.sqrt(n);
        const ok = Math.abs(m - MU) <= e; if (ok) dedans++; largeur += 2 * e; const y = M.h + i * ligne + ligne / 2, c = ok ? 'var(--an-c3)' : 'var(--an-c2)';
        svg.append(hs('line', { x1: sx(m - e), x2: sx(m + e), y1: y, y2: y, stroke: c, 'stroke-width': ok ? 2 : 3 }), hs('circle', { cx: sx(m), cy: y, r: 1.6, fill: c }));
      }
      axeX(svg, sx, [30, 40, 50, 60, 70], H - M.b + 2, 'moyenne de l’échantillon et intervalle');
      lecture.textContent = `${dedans} intervalles sur ${K} contiennent la vraie moyenne (attendu : environ ${Math.round(niveau * K)}). Largeur moyenne d'un intervalle : ${fr(largeur / K, 1)} (n = ${n}, niveau ${Math.round(niveau * 100)} %). Plus n est grand, plus les intervalles sont étroits ; plus le niveau est élevé, plus ils sont larges.`;
    }
    curseur(cmd, { etiquette: "Taille d'échantillon n", min: 3, max: 100, valeur: n, surChangement: (v) => { n = v; tirer(); } });
    choix(cmd, 'Niveau de confiance', [['0.8', '80 %'], ['0.9', '90 %'], ['0.95', '95 %'], ['0.99', '99 %']], '0.95', (v) => { niveau = +v; tirer(); });
    bouton(cmd, 'Nouveaux échantillons', tirer, true);
    tirer();
  }
};
