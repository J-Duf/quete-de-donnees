// Animation 9 : bootstrap. Rééchantillonner avec remise pour estimer l'incertitude d'une statistique. Écrit pour ce projet (aucun code tiers).
import { qt, graine, rnorm, moyenne, ecartType, quantile } from './maths.js';
import { hs, cadre, curseur, bouton, choix, echelle, svgBase, axeX, fr } from './ui.js';

export default {
  id: 'bootstrap',
  titre: 'Bootstrap : rééchantillonner pour mesurer l’incertitude',
  resume: "Tire au hasard AVEC remise dans ton propre échantillon, des milliers de fois : la dispersion des résultats donne l'incertitude de la statistique, sans formule.",
  fiches: ['permutation-bootstrap', 'tailles-effet', 'valeurs-aberrantes'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'Bootstrap : rééchantillonner pour mesurer l’incertitude',
      accroche: "Tu n'as qu'un seul échantillon, mais tu veux savoir de combien ta statistique (moyenne, médiane…) varierait avec un autre échantillon. Le bootstrap simule ces autres échantillons en retirant n valeurs AVEC remise parmi les tiennes.",
      consignes: ["Clique sur « 1 rééchantillon » : certaines valeurs sont tirées plusieurs fois (gros ronds), d'autres pas du tout (ronds vides, environ 37 % en moyenne).", "Clique sur « 1000 rééchantillons » : l'histogramme donne l'incertitude. Change la statistique pour la médiane ou l'écart-type, pour lesquels il n'y a pas de formule simple."],
      legende: [['var(--an-c1)', 'valeurs de ton échantillon d’origine (taille du rond = nombre de fois tirée)'], ['var(--an-c2)', 'intervalle bootstrap à 95 % (percentiles 2,5 % et 97,5 %)'], ['var(--an-ink)', 'statistique de l’échantillon d’origine']]
    });
    const L = 640, M = { g: 20, d: 14 };
    let n = 15, stat = 'moyenne', graineN = 1, origine = [], boot = [], alea = null, dernier = null;
    const H1 = 150, H2 = 226;
    const svg1 = svgBase(L, H1, 'Échantillon d’origine et dernier rééchantillon'), svg2 = svgBase(L, H2, 'Histogramme des statistiques bootstrap'); scene.append(svg1, svg2);
    const calcul = { moyenne: moyenne, mediane: (v) => quantile(v, 0.5), 'ecart-type': ecartType };
    const nomStat = { moyenne: 'moyenne', mediane: 'médiane', 'ecart-type': 'écart-type' };
    function nouvelEchantillon() { const a = graine(graineN * 48271); origine = Array.from({ length: n }, () => Math.exp(rnorm(a, 1, 0.6))); recommencer(); }
    function recommencer() { boot = []; dernier = null; alea = graine(graineN * 7 + n); dessiner(); }
    function tirer(k) { for (let t = 0; t < k; t++) { const compte = new Array(n).fill(0); for (let i = 0; i < n; i++) compte[Math.floor(alea() * n)]++; boot.push(calcul[stat](origine.flatMap((x, i) => new Array(compte[i]).fill(x)))); dernier = compte; } dessiner(); }
    function dessiner() {
      svg1.textContent = ''; svg2.textContent = '';
      const obs = calcul[stat](origine), xmax = Math.max(...origine) * 1.1, sx = echelle(0, xmax, M.g, L - M.d), y0 = 80;
      origine.forEach((x, i) => {
        const c = dernier ? dernier[i] : 1, jitter = ((i * 37) % 11 - 5) * 3.2;
        svg1.append(hs('circle', { cx: sx(x), cy: y0 + jitter, r: c === 0 ? 5 : 4 + 3 * c, fill: c === 0 ? 'none' : 'var(--an-c1)', 'fill-opacity': 0.7, stroke: 'var(--an-c1)', 'stroke-width': 1.5 }));
      });
      svg1.append(hs('line', { x1: sx(obs), x2: sx(obs), y1: 28, y2: 112, stroke: 'var(--an-ink)', 'stroke-width': 3 }));
      axeX(svg1, sx, Array.from({ length: Math.floor(xmax / 2) + 1 }, (_, i) => 2 * i), 122, null);
      svg1.append(hs('text', { x: M.g, y: 12 }, `Échantillon d’origine (n = ${n})${dernier ? ' — dernier rééchantillon' : ''}`));
      const manquants = dernier ? dernier.filter((c) => c === 0).length : null;
      if (!boot.length) { lecture.textContent = `Statistique de l’échantillon : ${nomStat[stat]} = ${fr(obs)}. Clique sur un bouton de rééchantillonnage.`; return; }
      const lo = quantile(boot, 0.025), hi = quantile(boot, 0.975), se = ecartType(boot);
      const mn = Math.min(...boot, obs), mx = Math.max(...boot, obs), pad = (mx - mn) * 0.08 || 0.5, bx = echelle(mn - pad, mx + pad, M.g, L - M.d), nb = 30, bw = (mx - mn + 2 * pad) / nb;
      const bins = new Array(nb).fill(0); boot.forEach((v) => { bins[Math.min(nb - 1, Math.floor((v - (mn - pad)) / bw))]++; });
      const hmax = Math.max(...bins), by = echelle(0, hmax, H2 - 38, 32);
      bins.forEach((c, i) => { const x0 = mn - pad + i * bw, dans = x0 + bw / 2 >= lo && x0 + bw / 2 <= hi; svg2.append(hs('rect', { x: bx(x0) + 0.5, y: by(c), width: Math.max(1, bx(x0 + bw) - bx(x0) - 1), height: by(0) - by(c), fill: dans ? 'var(--an-c2)' : 'var(--an-mute)', 'fill-opacity': dans ? 0.8 : 0.5 })); });
      svg2.append(hs('line', { x1: bx(obs), x2: bx(obs), y1: 28, y2: H2 - 38, stroke: 'var(--an-ink)', 'stroke-width': 3 }));
      const pas = Math.max(0.5, Math.round(((mx - mn) / 6) * 2) / 2), t0 = Math.ceil((mn - pad) / pas) * pas, ticks = []; for (let t = t0; t <= mx + pad; t += pas) ticks.push(+t.toFixed(6));
      axeX(svg2, bx, ticks, H2 - 38, `${nomStat[stat]} de chaque rééchantillon`, (v) => fr(v, 1));
      svg2.append(hs('text', { x: M.g, y: 12 }, `${boot.length} rééchantillons`));
      const manq = manquants != null ? ` Dernier rééchantillon : ${manquants} valeur(s) sur ${n} jamais tirée(s) (${fr(100 * manquants / n, 0)} %).` : '';
      if (boot.length < 2) { lecture.textContent = `Un seul rééchantillon : ${nomStat[stat]} = ${fr(boot[0])}, contre ${fr(obs)} dans l’échantillon d’origine. Il faut en tirer beaucoup pour voir la variabilité.${manq}`; return; }
      let txt = `${nomStat[stat][0].toUpperCase()}${nomStat[stat].slice(1)} de l’échantillon d’origine : ${fr(obs)}. Sur ${boot.length} rééchantillons : erreur standard bootstrap = ${fr(se)}, intervalle à 95 % par les percentiles = [${fr(lo)} ; ${fr(hi)}].`;
      if (stat === 'moyenne') { const t = qt(0.975, n - 1) * ecartType(origine) / Math.sqrt(n); txt += ` Pour comparaison, l'intervalle t classique de la moyenne vaut [${fr(obs - t)} ; ${fr(obs + t)}].`; }
      lecture.textContent = txt + manq;
    }
    choix(cmd, 'Statistique étudiée', [['moyenne', 'Moyenne'], ['mediane', 'Médiane'], ['ecart-type', 'Écart-type']], stat, (v) => { stat = v; recommencer(); });
    curseur(cmd, { etiquette: 'Taille de l’échantillon n', min: 5, max: 60, valeur: n, surChangement: (v) => { n = v; nouvelEchantillon(); } });
    bouton(cmd, '1 rééchantillon', () => tirer(1), true);
    bouton(cmd, '100 rééchantillons', () => tirer(100));
    bouton(cmd, '1000 rééchantillons', () => tirer(1000));
    bouton(cmd, 'Nouvel échantillon d’origine', () => { graineN++; nouvelEchantillon(); });
    bouton(cmd, 'Effacer le bootstrap', recommencer);
    nouvelEchantillon();
  }
};
