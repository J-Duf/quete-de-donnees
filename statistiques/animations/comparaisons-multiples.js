// Animation 8 : comparaisons multiples. Risque d'au moins un faux positif, Bonferroni, FDR (Benjamini-Hochberg). Écrit pour ce projet (aucun code tiers).
import { pnorm, graine, rnorm, padjust } from './maths.js';
import { hs, cadre, curseur, bouton, choix, echelle, svgBase, chemin, axeX, fr } from './ui.js';

export default {
  id: 'comparaisons-multiples',
  titre: 'Comparaisons multiples : trop de tests, trop de faux positifs',
  resume: "Plus on fait de tests, plus la chance d'obtenir au moins un faux « significatif » grimpe. Compare ici l'absence de correction, Bonferroni et le contrôle du taux de fausses découvertes.",
  fiches: ['comparaisons-multiples', 'post-hoc-multiples', 'omiques-bases'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'Comparaisons multiples : trop de tests, trop de faux positifs',
      accroche: "Avec un seuil α = 5 %, chaque test sans effet réel a 1 chance sur 20 de sortir « significatif ». Sur 20 tests, il est donc probable d'avoir au moins une fausse alerte.",
      consignes: ["Courbe du haut : monte le nombre de tests m et regarde la probabilité d'au moins un faux positif grimper (1 − (1 − α)^m).", "Clique sur « Simuler une étude » avec 0 % de vrais effets, puis avec 20 % : compare les trois méthodes dans le graphique du bas et dans le texte."],
      legende: [['var(--an-c2)', 'sans correction'], ['var(--an-c1)', 'Bonferroni (seuil α/m)'], ['var(--an-c3)', 'Benjamini-Hochberg (taux de fausses découvertes α)'], ['var(--an-mute)', 'test sans vrai effet'], ['var(--an-ink)', 'test avec vrai effet'], ['var(--an-bad)', 'faux positif (rond plein rouge) ; rond plein noir = vrai effet détecté']]
    });
    const L = 640, H1 = 190, H2 = 270, M = { g: 44, d: 14, h: 12, b: 38 };
    let m = 20, alpha = 0.05, pi1 = 0.2, delta = 3.5, graineN = 1, methode = 'BH', etude = null;
    const svg1 = svgBase(L, H1, "Probabilité d'au moins un faux positif selon le nombre de tests"), svg2 = svgBase(L, H2, 'P-values triées et seuils des trois méthodes');
    scene.append(svg1, svg2);
    function courbe() {
      svg1.textContent = '';
      const sx = echelle(1, 100, M.g, L - M.d), sy = echelle(0, 1, H1 - M.b, M.h), ms = Array.from({ length: 100 }, (_, i) => i + 1);
      for (const v of [0, 0.25, 0.5, 0.75, 1]) svg1.append(hs('line', { class: 'an-grille', x1: M.g, x2: L - M.d, y1: sy(v), y2: sy(v) }), hs('text', { x: M.g - 6, y: sy(v) + 4, 'text-anchor': 'end' }, `${fr(100 * v, 0)} %`));
      svg1.append(hs('path', { d: chemin(ms, ms.map((k) => 1 - (1 - alpha) ** k), sx, sy), fill: 'none', stroke: 'var(--an-c2)', 'stroke-width': 2.5 }), hs('path', { d: chemin(ms, ms.map((k) => 1 - (1 - alpha / k) ** k), sx, sy), fill: 'none', stroke: 'var(--an-c1)', 'stroke-width': 2.5 }));
      const fw = 1 - (1 - alpha) ** m, fb = 1 - (1 - alpha / m) ** m;
      svg1.append(hs('line', { x1: sx(m), x2: sx(m), y1: M.h, y2: H1 - M.b, stroke: 'var(--an-ink)', 'stroke-dasharray': '5 4' }), hs('circle', { cx: sx(m), cy: sy(fw), r: 6, fill: 'var(--an-c2)' }), hs('circle', { cx: sx(m), cy: sy(fb), r: 6, fill: 'var(--an-c1)' }));
      axeX(svg1, sx, [1, 20, 40, 60, 80, 100], H1 - M.b, 'nombre de tests m (tous sans vrai effet)');
      svg1.append(hs('text', { x: M.g + 6, y: M.h + 10 }, 'P(au moins un faux positif)'));
      return { fw, fb };
    }
    function simuler() {
      const a = graine(graineN * 2654435 + m), nul = [], p = [];
      for (let i = 0; i < m; i++) { const reel = a() < pi1; nul.push(!reel); p.push(2 * (1 - pnorm(Math.abs(rnorm(a, reel ? delta : 0, 1))))); }
      etude = { p, nul };
    }
    function bilan(adj) { const sig = etude.p.map((_, i) => adj[i] <= alpha); return { sig, decouvertes: sig.filter(Boolean).length, faux: sig.filter((s, i) => s && etude.nul[i]).length, manques: sig.filter((s, i) => !s && !etude.nul[i]).length }; }
    function nuage() {
      svg2.textContent = '';
      if (!etude) { lecture.textContent += ' Clique sur « Simuler une étude » pour voir des p-values simulées.'; return; }
      const { p, nul } = etude, ordre = p.map((v, i) => i).sort((u, v) => p[u] - p[v]);
      const adj = { aucune: p, bonferroni: padjust(p, 'bonferroni'), BH: padjust(p, 'BH') }[methode], b = bilan(adj);
      const sx = echelle(0, m + 1, M.g, L - M.d), sr = echelle(0, 1, H2 - M.b, M.h), sy = (v) => sr(Math.sqrt(v));   // échelle racine carrée : les petits seuils restent lisibles
      for (const v of [0, 0.01, 0.05, 0.1, 0.25, 0.5, 1]) svg2.append(hs('line', { class: 'an-grille', x1: M.g, x2: L - M.d, y1: sy(v), y2: sy(v) }), hs('text', { x: M.g - 6, y: sy(v) + 4, 'text-anchor': 'end' }, fr(v)));
      const rangs = Array.from({ length: m }, (_, r) => r + 1);
      const trace = (f, couleur, cle) => svg2.append(hs('path', { d: chemin(rangs, rangs.map(f), sx, sy), fill: 'none', stroke: couleur, 'stroke-width': 2.5, 'stroke-opacity': methode === cle ? 1 : 0.35 }));
      trace(() => alpha, 'var(--an-c2)', 'aucune'); trace(() => alpha / m, 'var(--an-c1)', 'bonferroni'); trace((r) => alpha * r / m, 'var(--an-c3)', 'BH');
      ordre.forEach((i, r) => svg2.append(hs('circle', { cx: sx(r + 1), cy: sy(p[i]), r: 5, fill: b.sig[i] ? (nul[i] ? 'var(--an-bad)' : 'var(--an-ink)') : 'none', stroke: nul[i] ? 'var(--an-mute)' : 'var(--an-ink)', 'stroke-width': 2 })));
      axeX(svg2, sx, [1, Math.round(m / 2), m].filter((v, i, t) => t.indexOf(v) === i), H2 - M.b, 'rang (p-values triées)');
      svg2.append(hs('text', { x: M.g + 6, y: M.h + 10 }, 'p-value (échelle racine carrée)'));
      const tous = { aucune: ['sans correction', p], bonferroni: ['Bonferroni', padjust(p, 'bonferroni')], BH: ['Benjamini-Hochberg', padjust(p, 'BH')] };
      const resume = Object.entries(tous).map(([k, [nom, aj]]) => { const r = bilan(aj); return `${nom} : ${r.decouvertes} significatif(s) dont ${r.faux} faux, ${r.manques} effet(s) réel(s) manqué(s)`; }).join(' ; ');
      lecture.textContent += ` Étude simulée (${m} tests, ${fr(100 * pi1, 0)} % de vrais effets) — ${resume}. Méthode surlignée en haut du graphique : ${tous[methode][0]}.`;
    }
    function tout() {
      const { fw, fb } = courbe();
      lecture.textContent = `Avec m = ${m} tests sans aucun effet réel et α = ${fr(alpha, 2)} : probabilité d'au moins un faux positif = ${fr(100 * fw, 1)} % sans correction, ${fr(100 * fb, 1)} % avec Bonferroni.`;
      nuage();
    }
    curseur(cmd, { etiquette: 'Nombre de tests m', min: 1, max: 100, valeur: m, surChangement: (v) => { m = v; etude = null; tout(); } });
    curseur(cmd, { etiquette: 'Seuil α', min: 0.01, max: 0.1, pas: 0.01, valeur: alpha, format: (v) => fr(v, 2), surChangement: (v) => { alpha = v; tout(); } });
    curseur(cmd, { etiquette: 'Part de vrais effets', min: 0, max: 0.5, pas: 0.05, valeur: pi1, format: (v) => `${fr(100 * v, 0)} %`, surChangement: (v) => { pi1 = v; if (etude) simuler(); tout(); } });
    curseur(cmd, { etiquette: 'Taille des vrais effets (z moyen)', min: 2, max: 5, pas: 0.25, valeur: delta, format: (v) => fr(v), surChangement: (v) => { delta = v; if (etude) simuler(); tout(); } });
    choix(cmd, 'Méthode mise en évidence', [['aucune', 'Sans correction'], ['bonferroni', 'Bonferroni'], ['BH', 'Benjamini-Hochberg (FDR)']], methode, (v) => { methode = v; tout(); });
    bouton(cmd, 'Simuler une étude', () => { graineN++; simuler(); tout(); }, true);
    tout();
  }
};
