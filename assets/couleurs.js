// Couleurs du site : calcul de contraste (WCAG) et ajustement d'un accent pour qu'il reste LISIBLE (texte ≥ 4,5 : 1) quelle que soit la couleur choisie.
// Une couleur vive (néon, citron vert…) sert aux décors (liseré, barres, avatar) ; le texte, les liens et les boutons utilisent la version ajustée, de même teinte.
(function (g) {
  'use strict';
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (h) => { const [r, g2, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g2 + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  function hsl(h) { const [r, g2, b] = rgb(h).map((c) => c / 255), mx = Math.max(r, g2, b), mn = Math.min(r, g2, b), l = (mx + mn) / 2, d = mx - mn; let t = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); t = mx === r ? ((g2 - b) / d) % 6 : mx === g2 ? (b - r) / d + 2 : (r - g2) / d + 4; t *= 60; if (t < 0) t += 360; } return [t, s, l]; }
  function hex([t, s, l]) { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((t / 60) % 2) - 1)), m = l - c / 2, [r, g2, b] = t < 60 ? [c, x, 0] : t < 120 ? [x, c, 0] : t < 180 ? [0, c, x] : t < 240 ? [0, x, c] : t < 300 ? [x, 0, c] : [c, 0, x]; return '#' + [r, g2, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join(''); }
  // même teinte, clarté ajustée (plus sombre sur fond clair, plus claire sur fond sombre) jusqu'au contraste voulu ; 5,2 par défaut : de la marge pour les fonds teintés
  function lisible(couleur, fond, min = 5.2) {
    const [t, s, l0] = hsl(couleur), clair = lum(fond) > 0.4; let l = l0;
    for (let i = 0; i < 100 && ratio(hex([t, s, l]), fond) < min; i++) l = Math.max(0, Math.min(1, l + (clair ? -0.01 : 0.01)));
    return hex([t, s, l]);
  }
  const encre = (c) => (ratio('#ffffff', c) >= ratio('#0c1426', c) ? '#ffffff' : '#0c1426');   // texte blanc ou bleu nuit, le plus lisible sur cette couleur
  g.QDDCouleurs = { lum, ratio, lisible, encre, FOND_CLAIR: '#f5f7fc', PANNEAU_CLAIR: '#ffffff', FOND_SOMBRE: '#0c1426', PANNEAU_SOMBRE: '#15213a' };
})(typeof window !== 'undefined' ? window : globalThis);
