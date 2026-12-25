// Animation 10 : courbe ROC et choix du seuil. Écrit pour ce projet (aucun code tiers).
import { dnorm, pnorm, graine, rnorm, auc } from './maths.js';
import { hs, cadre, curseur, bouton, choix, echelle, svgBase, chemin, axeX, fr } from './ui.js';

export default {
  id: 'roc',
  titre: 'Courbe ROC et choix du seuil',
  resume: "Un test donne un score ; où placer le seuil ? Déplace-le et regarde sensibilité, spécificité et valeur prédictive changer, et le point glisser sur la courbe ROC.",
  fiches: ['roc-auc', 'kappa', 'classification-supervisee'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'Courbe ROC et choix du seuil',
      accroche: "Un test donne un score : les malades ont en général un score plus élevé que les sains, mais les deux groupes se recouvrent. On décide « positif » au-dessus d'un seuil. Chaque seuil donne un compromis entre malades détectés et sains faussement alertés ; la courbe ROC les montre tous.",
      consignes: ["Fais glisser le trait vertical (souris, doigt, ou curseur « Seuil ») : le point rouge parcourt la courbe ROC.", "Réduis la séparation entre les groupes : la courbe se rapproche de la diagonale (AUC = 0,5, test inutile). Baisse la prévalence à 1 % : même un bon test donne surtout de fausses alertes (valeur prédictive positive faible)."],
      legende: [['var(--an-c3)', 'vrais positifs (malades au-dessus du seuil)'], ['var(--an-c2)', 'faux positifs (sains au-dessus du seuil)'], ['var(--an-ink)', 'seuil ; courbe pleine = sains, pointillée = malades'], ['var(--an-c1)', 'courbe ROC (l’aire en bleu clair est l’AUC) ; point rouge = seuil actuel']]
    });
    const L1 = 640, H1 = 232, M1 = { g: 16, d: 14, h: 22, b: 56 }, sx = echelle(-4, 7.5, M1.g, L1 - M1.d), sy = echelle(0, 0.45, H1 - M1.b, M1.h);
    let d = 1.5, t = 0.75, prev = 0.1, source = 'modele', graineN = 1, pos = [], neg = [];
    const svg1 = svgBase(L1, H1, 'Scores des sains et des malades, avec le seuil'); svg1.setAttribute('tabindex', '0');
    const W2 = 360, H2 = 340, M2 = { g: 46, d: 14, h: 28, b: 46 }, rx = echelle(0, 1, M2.g, W2 - M2.d), ry = echelle(0, 1, H2 - M2.b, M2.h);
    const svg2 = svgBase(W2, H2, 'Courbe ROC'); svg2.style.maxWidth = '380px'; svg2.style.margin = '8px auto 0';
    scene.append(svg1, svg2);
    function tirer() { const a = graine(graineN * 69069); neg = Array.from({ length: 40 }, () => rnorm(a)); pos = Array.from({ length: 40 }, () => rnorm(a)); }
    // sensibilité / spécificité au seuil s, selon la source (modèle ou échantillon)
    const sens = (s) => (source === 'modele' ? 1 - pnorm(s - d) : pos.filter((x) => x + d >= s).length / pos.length);
    const spec = (s) => (source === 'modele' ? pnorm(s) : neg.filter((x) => x < s).length / neg.length);
    function courbeRoc() {
      if (source === 'modele') { const xs = [], ys = []; for (let s = 9; s >= -6; s -= 0.05) { xs.push(1 - spec(s)); ys.push(sens(s)); } return { xs, ys }; }
      const sc = [...neg.map((x) => [x, 0]), ...pos.map((x) => [x + d, 1])].sort((u, v) => v[0] - u[0]); let tp = 0, fp = 0; const xs = [0], ys = [0];
      for (const [, cl] of sc) { if (cl) tp++; else fp++; xs.push(fp / neg.length); ys.push(tp / pos.length); }
      return { xs, ys };
    }
    function dessiner() {
      svg1.textContent = ''; svg2.textContent = '';
      const xs = Array.from({ length: 231 }, (_, i) => -4 + i * 0.05), f0 = (x) => dnorm(x), f1 = (x) => dnorm(x, d);
      const aire = (f, a, b, couleur) => { const px = xs.filter((x) => x >= a && x <= b); if (px.length > 1) svg1.append(hs('path', { d: chemin(px, px.map(f), sx, sy) + `L${sx(px[px.length - 1])},${sy(0)}L${sx(px[0])},${sy(0)}Z`, fill: couleur, 'fill-opacity': 0.6 })); };
      aire(f1, t, 7.5, 'var(--an-c3)'); aire(f0, t, 7.5, 'var(--an-c2)');
      svg1.append(hs('path', { d: chemin(xs, xs.map(f0), sx, sy), fill: 'none', stroke: 'var(--an-ink)', 'stroke-width': 2 }), hs('path', { d: chemin(xs, xs.map(f1), sx, sy), fill: 'none', stroke: 'var(--an-ink)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
      svg1.append(hs('line', { x1: sx(t), x2: sx(t), y1: M1.h - 6, y2: H1 - M1.b, stroke: 'var(--an-ink)', 'stroke-width': 3 }), hs('circle', { cx: sx(t), cy: M1.h - 6, r: 8, fill: 'var(--an-ink)' }));
      svg1.append(hs('text', { x: sx(-1.9), y: 14, 'text-anchor': 'middle' }, 'sains'), hs('text', { x: sx(d + 1.9), y: 14, 'text-anchor': 'middle' }, 'malades'));
      if (source === 'echantillon') { neg.forEach((x) => svg1.append(hs('line', { x1: sx(x), x2: sx(x), y1: H1 - M1.b + 2, y2: H1 - M1.b + 10, stroke: 'var(--an-c1)', 'stroke-width': 1.5 }))); pos.forEach((x) => svg1.append(hs('line', { x1: sx(x + d), x2: sx(x + d), y1: H1 - M1.b + 12, y2: H1 - M1.b + 20, stroke: 'var(--an-c4)', 'stroke-width': 1.5 }))); }
      axeX(svg1, sx, [-4, -2, 0, 2, 4, 6], H1 - M1.b + (source === 'echantillon' ? 20 : 0), 'score du test');
      // ROC
      for (const v of [0, 0.25, 0.5, 0.75, 1]) svg2.append(hs('line', { class: 'an-grille', x1: M2.g, x2: W2 - M2.d, y1: ry(v), y2: ry(v) }), hs('line', { class: 'an-grille', x1: rx(v), x2: rx(v), y1: M2.h, y2: H2 - M2.b }), hs('text', { x: M2.g - 6, y: ry(v) + 4, 'text-anchor': 'end' }, fr(v)));
      svg2.append(hs('line', { x1: rx(0), y1: ry(0), x2: rx(1), y2: ry(1), stroke: 'var(--an-mute)', 'stroke-dasharray': '5 4' }));
      const c = courbeRoc(), aire2 = c.xs.reduce((s, x, i) => (i ? s + (x - c.xs[i - 1]) * (c.ys[i] + c.ys[i - 1]) / 2 : 0), 0);
      svg2.append(hs('path', { d: chemin(c.xs, c.ys, rx, ry) + `L${rx(1)},${ry(0)}L${rx(0)},${ry(0)}Z`, fill: 'var(--an-c1)', 'fill-opacity': 0.15 }), hs('path', { d: chemin(c.xs, c.ys, rx, ry), fill: 'none', stroke: 'var(--an-c1)', 'stroke-width': 2.5 }));
      const se = sens(t), sp = spec(t);
      svg2.append(hs('circle', { cx: rx(1 - sp), cy: ry(se), r: 7, fill: 'var(--an-bad)', stroke: 'var(--an-ink)', 'stroke-width': 1.5 }));
      axeX(svg2, rx, [0, 0.25, 0.5, 0.75, 1], H2 - M2.b, '1 − spécificité (taux de faux positifs)', (v) => fr(v));
      svg2.append(hs('text', { x: 6, y: 14 }, 'sensibilité (malades détectés)'));
      const vpp = se * prev / (se * prev + (1 - sp) * (1 - prev)), vpn = sp * (1 - prev) / (sp * (1 - prev) + (1 - se) * prev), j = se + sp - 1;
      const aucTheo = source === 'modele' ? pnorm(d / Math.SQRT2) : auc(pos.map((x) => x + d), neg);
      lecture.textContent = `Seuil = ${fr(t)} : sensibilité ${fr(100 * se, 1)} % (malades détectés), spécificité ${fr(100 * sp, 1)} % (sains correctement écartés), indice de Youden ${fr(j)}. Pour une prévalence de ${fr(100 * prev, 1)} % : valeur prédictive positive ${fr(100 * vpp, 1)} %, valeur prédictive négative ${fr(100 * vpn, 1)} %. AUC ${source === 'modele' ? 'théorique' : 'de l’échantillon (40 + 40)'} = ${fr(aucTheo, 3)}${source === 'echantillon' ? ` (aire sous la courbe tracée : ${fr(aire2, 3)})` : ''}.`;
      svg1.setAttribute('aria-label', `Seuil ${fr(t)}, sensibilité ${fr(100 * se, 0)} %, spécificité ${fr(100 * sp, 0)} %`);
    }
    const cs = curseur(cmd, { etiquette: 'Seuil de décision', min: -3, max: 6, pas: 0.05, valeur: t, format: (v) => fr(v), surChangement: (v) => { t = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Séparation entre sains et malades', min: 0, max: 3.5, pas: 0.1, valeur: d, format: (v) => fr(v, 1), surChangement: (v) => { d = v; dessiner(); } });
    curseur(cmd, { etiquette: 'Prévalence de la maladie', min: 0.01, max: 0.5, pas: 0.01, valeur: prev, format: (v) => `${fr(100 * v, 0)} %`, surChangement: (v) => { prev = v; dessiner(); } });
    choix(cmd, 'Données', [['modele', 'Populations idéales'], ['echantillon', 'Échantillon de 40 sains + 40 malades']], source, (v) => { source = v; dessiner(); });
    bouton(cmd, 'Nouvel échantillon', () => { graineN++; tirer(); if (source === 'echantillon') dessiner(); });
    bouton(cmd, 'Seuil optimal (Youden)', () => { let meilleur = t, bj = -2; for (let s = -3; s <= 6; s += 0.05) { const j = sens(s) + spec(s) - 1; if (j > bj) { bj = j; meilleur = s; } } t = Math.round(meilleur * 20) / 20; cs.regler(t); dessiner(); });
    const depuis = (e) => { const r = svg1.getBoundingClientRect(); t = Math.max(-3, Math.min(6, Math.round(sx.inverse((e.clientX - r.left) * L1 / r.width) * 20) / 20)); cs.regler(t); dessiner(); };
    let glisse = false;
    svg1.addEventListener('pointerdown', (e) => { glisse = true; svg1.setPointerCapture(e.pointerId); depuis(e); });
    svg1.addEventListener('pointermove', (e) => { if (glisse) depuis(e); });
    svg1.addEventListener('pointerup', () => { glisse = false; });
    svg1.addEventListener('keydown', (e) => { const k = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key]; if (k) { e.preventDefault(); t = Math.max(-3, Math.min(6, Math.round((t + k) * 20) / 20)); cs.regler(t); dessiner(); } });
    tirer(); dessiner();
  }
};
