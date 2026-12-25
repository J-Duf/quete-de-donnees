// Animation 5 : corrélation et régression. Nuage de points déplaçable, droite des moindres carrés, r, effet d'un point aberrant. Écrit pour ce projet (aucun code tiers).
import { pt, graine, rnorm, correlation, droiteMC } from './maths.js';
import { hs, cadre, curseur, bouton, choix, echelle, suivre, axeX, fr, fp } from './ui.js';

export default {
  id: 'regression',
  titre: 'Corrélation et régression',
  resume: "Déplace les points d'un nuage et regarde la droite des moindres carrés et le coefficient r réagir ; ajoute un point aberrant pour voir qu'un seul point peut tout changer.",
  fiches: ['pearson-spearman', 'regression-lineaire', 'valeurs-aberrantes', 'deming-theil-sen'],
  monter(el) {
    const { cmd, scene, lecture } = cadre(el, {
      titre: 'Corrélation et régression',
      accroche: "La droite des moindres carrés minimise la somme des carrés des écarts verticaux entre les points et la droite. Le coefficient de corrélation r (entre −1 et 1) mesure à quel point les points s'alignent.",
      consignes: ["Fais glisser un point (souris, doigt, ou touches fléchées après l'avoir sélectionné au clavier) : la droite et r bougent.", "Clique sur « Ajouter un point aberrant » : regarde combien r et la pente changent à cause d'un seul point. Sélectionne-le et retire-le pour comparer."],
      legende: [['var(--an-c1)', 'points du nuage'], ['var(--an-c2)', 'point sélectionné'], ['var(--an-ink)', 'droite des moindres carrés'], ['var(--an-c4)', 'écarts verticaux (résidus)']]
    });
    const L = 640, H = 340, M = { g: 38, d: 14, h: 26, b: 42 };
    const sx = echelle(0, 10, M.g, L - M.d), sy = echelle(0, 10, H - M.b, M.h);
    let rho = 0.7, graineN = 1, pts = [], sel = null, residus = false;
    const svg = hs('svg', { viewBox: `0 0 ${L} ${H}`, role: 'group', 'aria-label': 'Nuage de points déplaçable et droite de régression' }); scene.append(svg); suivre(svg, L);
    const fond = hs('g'), gRes = hs('g'), droite = hs('line', { stroke: 'var(--an-ink)', 'stroke-width': 2.5 }), gPts = hs('g');
    svg.append(fond, gRes, droite, gPts);
    for (let v = 0; v <= 10; v += 2) { fond.append(hs('line', { class: 'an-grille', x1: M.g, x2: L - M.d, y1: sy(v), y2: sy(v) }), hs('text', { x: M.g - 6, y: sy(v) + 4, 'text-anchor': 'end' }, v)); }
    axeX(svg, sx, [0, 2, 4, 6, 8, 10], H - M.b, 'x');
    svg.append(hs('text', { x: 10, y: 14 }, 'y'));
    const cerclesDe = () => [...gPts.children];
    function nuage() {
      const a = graine(graineN * 7919); pts = [];
      for (let i = 0; i < 15; i++) { const zx = rnorm(a), zy = rnorm(a), yy = rho * zx + Math.sqrt(1 - rho * rho) * zy; pts.push({ x: Math.min(9.6, Math.max(0.4, 5 + 1.5 * zx)), y: Math.min(9.6, Math.max(0.4, 5 + 1.5 * yy)) }); }
      sel = null; construire();
    }
    function construire() {
      gPts.textContent = '';
      pts.forEach((p, i) => {
        const c = hs('circle', { r: 9, 'data-i': i, tabindex: 0, role: 'img', style: 'cursor:grab;touch-action:none' });
        c.addEventListener('focus', () => { sel = i; maj(); });
        c.addEventListener('keydown', (e) => {
          const pas = e.shiftKey ? 1 : 0.2, d = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, pas], ArrowDown: [0, -pas] }[e.key];
          if (!d) return; e.preventDefault(); p.x = Math.min(10, Math.max(0, p.x + d[0])); p.y = Math.min(10, Math.max(0, p.y + d[1])); maj();
        });
        gPts.append(c);
      });
      maj();
    }
    function maj() {
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), n = pts.length;
      const r = correlation(xs, ys), { pente, ordonnee } = droiteMC(xs, ys);
      const t = r * Math.sqrt((n - 2) / (1 - r * r)), p = Number.isFinite(t) ? 2 * (1 - pt(Math.abs(t), n - 2)) : 0;
      // segment de droite limité au cadre 0–10
      const bornes = [0, 10].flatMap((x) => [[x, ordonnee + pente * x]]).concat([0, 10].filter((y) => pente !== 0).map((y) => [(y - ordonnee) / pente, y])).filter(([x, y]) => x >= -1e-9 && x <= 10 + 1e-9 && y >= -1e-9 && y <= 10 + 1e-9).sort((u, v) => u[0] - v[0]);
      if (bornes.length >= 2) { const a = bornes[0], b = bornes[bornes.length - 1]; droite.setAttribute('x1', sx(a[0])); droite.setAttribute('y1', sy(a[1])); droite.setAttribute('x2', sx(b[0])); droite.setAttribute('y2', sy(b[1])); droite.removeAttribute('visibility'); } else droite.setAttribute('visibility', 'hidden');
      gRes.textContent = '';
      if (residus) pts.forEach((q) => gRes.append(hs('line', { x1: sx(q.x), x2: sx(q.x), y1: sy(q.y), y2: sy(ordonnee + pente * q.x), stroke: 'var(--an-c4)', 'stroke-width': 2 })));
      cerclesDe().forEach((c, i) => { c.setAttribute('cx', sx(pts[i].x)); c.setAttribute('cy', sy(pts[i].y)); c.setAttribute('fill', i === sel ? 'var(--an-c2)' : 'var(--an-c1)'); c.setAttribute('fill-opacity', 0.85); c.setAttribute('stroke', 'var(--an-ink)'); c.setAttribute('stroke-width', i === sel ? 2.5 : 1); c.setAttribute('aria-label', `Point ${i + 1} : x = ${fr(pts[i].x, 1)}, y = ${fr(pts[i].y, 1)}`); });
      let txt = `n = ${n} points. r = ${fr(r)} (r² = ${fr(r * r)}), droite : y = ${fr(ordonnee)} ${pente < 0 ? '−' : '+'} ${fr(Math.abs(pente))} × x. Test de r = 0 : ${fp(p)}. `;
      if (sel != null && n > 3) {
        const x2 = xs.filter((_, i) => i !== sel), y2 = ys.filter((_, i) => i !== sel), r2 = correlation(x2, y2), d2 = droiteMC(x2, y2);
        txt += `Sans le point sélectionné : r = ${fr(r2)}, pente = ${fr(d2.pente)}.${Math.abs(r - r2) > 0.15 ? ' Ce seul point change beaucoup le résultat : méfie-toi des points aberrants.' : ''}`;
      } else txt += 'Sélectionne un point (clic ou Tab) pour voir le résultat sans lui.';
      lecture.textContent = txt;
    }
    curseur(cmd, { etiquette: 'Force du lien du nuage de départ (r visé)', min: -0.95, max: 0.95, pas: 0.05, valeur: rho, format: (v) => fr(v), surChangement: (v) => { rho = v; nuage(); } });
    bouton(cmd, 'Nouveau nuage', () => { graineN++; nuage(); }, true);
    bouton(cmd, 'Ajouter un point aberrant', () => { pts.push({ x: 9.3, y: 0.7 }); sel = pts.length - 1; construire(); });
    bouton(cmd, 'Retirer le point sélectionné', () => { if (sel != null && pts.length > 3) { pts.splice(sel, 1); sel = null; construire(); } });
    choix(cmd, 'Écarts verticaux (résidus)', [['non', 'Masqués'], ['oui', 'Affichés']], 'non', (v) => { residus = v === 'oui'; maj(); });
    // glisser-déposer (souris et doigt)
    let glisse = null;
    const depuis = (e) => { const r = svg.getBoundingClientRect(), k = L / r.width; return { x: Math.min(10, Math.max(0, sx.inverse((e.clientX - r.left) * k))), y: Math.min(10, Math.max(0, sy.inverse((e.clientY - r.top) * k))) }; };
    svg.addEventListener('pointerdown', (e) => { const i = e.target.dataset && e.target.dataset.i; if (i == null) return; glisse = +i; sel = glisse; svg.setPointerCapture(e.pointerId); maj(); e.preventDefault(); });
    svg.addEventListener('pointermove', (e) => { if (glisse == null) return; Object.assign(pts[glisse], depuis(e)); maj(); });
    const fin = () => { glisse = null; };
    svg.addEventListener('pointerup', fin); svg.addEventListener('pointercancel', fin);
    nuage();
  }
};
