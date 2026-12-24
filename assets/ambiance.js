// Quête de données — AMBIANCES animées (thèmes de couleur « chat noir ») : Nuit de librairie (livres qui volent, lettres qui se baladent),
// Sorcellerie douce (chaudron vert qui bouillonne, étincelles), Bougies et velours (flammes qui vacillent, petites bougies qui flottent).
// Un calque décoratif DERRIÈRE le contenu : léger (≤ 16 éléments), aucune information n'y passe, désactivable (case dans Profil, mémorisée), arrêté en « mouvement réduit ».
(function () {
  'use strict';
  const CLE = 'qdd:ambiance-off', coupee = () => { try { return localStorage.getItem(CLE) === '1'; } catch { return false; } };
  const alea = (graine) => { let s = graine; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; };   // même disposition à chaque visite (pas de hasard qui change à chaque page)
  const LIVRE = (c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H19v17H6.5A2.5 2.5 0 0 0 4 21.5z" fill="${c}"/><path d="M7 2v17" stroke="#fff" stroke-opacity=".4" stroke-width="1.2"/><path d="M9 6h7M9 9h5" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/></svg>`;
  const ETINCELLE = (c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill="${c}"/></svg>`;
  const BOUGIE = (h = 1) => `<svg viewBox="0 0 24 40" aria-hidden="true"><ellipse cx="12" cy="30" rx="10" ry="9" fill="#ff9a3c" opacity=".16" class="halo"/><rect x="7" y="16" width="10" height="${22 * h}" rx="2" fill="#f4e6c8"/><rect x="7" y="16" width="10" height="3" rx="1.5" fill="#fff6e0"/><path d="M12 16v-3" stroke="#6b4a2a" stroke-width="1.2" stroke-linecap="round"/><path d="M12 3c3 3.6 4 6.2 4 8a4 4 0 0 1-8 0c0-1.8 1-4.4 4-8z" fill="#ffb347" class="flamme"/><path d="M12 7c1.5 2 2 3.4 2 4.4a2 2 0 0 1-4 0c0-1 .5-2.4 2-4.4z" fill="#fff3b0" class="flamme"/></svg>`;
  const CHAUDRON = '<svg viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="40" rx="42" ry="10" fill="#3ddc84"/><ellipse cx="60" cy="40" rx="42" ry="10" fill="none" stroke="#1a1a24" stroke-width="5"/><path d="M18 40 Q10 92 60 94 Q110 92 102 40" fill="#23232e"/><path d="M26 52 Q30 80 56 86" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/><path d="M14 94 L22 100 M106 94 L98 100" stroke="#23232e" stroke-width="6" stroke-linecap="round"/></svg>';
  const sceneries = {
    librairie: (n, r) => Array.from({ length: n }, (_, k) => k % 3 === 2 ? `<span class="am-lettre" style="${pos(r)}">${'abcdéèfghijmnoqrstuvyz&'[Math.floor(r() * 23)]}</span>` : `<span class="am-objet am-livre" style="${pos(r)}">${LIVRE(['#c0504d', '#4a7fb5', '#5f9e6e', '#e0a43b', '#8a5aa6'][k % 5])}</span>`).join(''),
    sorcellerie: (n, r) => `<span class="am-chaudron">${CHAUDRON}${Array.from({ length: 7 }, (_, k) => `<i class="am-bulle" style="left:${22 + k * 10}%;animation-delay:${(k * 0.6).toFixed(1)}s"></i>`).join('')}</span>` + Array.from({ length: n }, (_, k) => `<span class="am-objet am-etincelle" style="${pos(r)}">${ETINCELLE(['#f2c85b', '#cdb8f0', '#8ee6a8', '#fff3b0'][k % 4])}</span>`).join(''),
    // thèmes de couleur RARES (24/12, retour de Jean #17 : « plus d'animations de thème ») : même calque décoratif, léger, désactivable
    galaxie: (n, r) => Array.from({ length: 26 }, () => `<i class="am-etoile" style="left:${Math.round(r() * 98)}%;top:${Math.round(r() * 96)}%;--t:${(2 + r() * 4).toFixed(1)}s;animation-delay:-${(r() * 6).toFixed(1)}s;--e:${(1 + r() * 2).toFixed(1)}px"></i>`).join('') + '<i class="am-filante" style="top:10%;left:72%"></i><i class="am-filante deux" style="top:36%;left:97%"></i>',
    aurore: () => '<i class="am-ruban r1"></i><i class="am-ruban r2"></i><i class="am-ruban r3"></i>',
    arc: (n, r) => Array.from({ length: 9 }, () => `<i class="am-bulle-arc" style="left:${Math.round(r() * 96)}%;--d:${24 + Math.round(r() * 36)}px;--t:${14 + Math.round(r() * 12)}s;animation-delay:-${Math.round(r() * 20)}s"></i>`).join(''),
    holo: (n, r) => Array.from({ length: 9 }, () => `<i class="am-bulle-arc holo" style="left:${Math.round(r() * 96)}%;--d:${22 + Math.round(r() * 40)}px;--t:${15 + Math.round(r() * 12)}s;animation-delay:-${Math.round(r() * 20)}s"></i>`).join(''),
    'or-liquide': (n, r) => Array.from({ length: 14 }, (_, k) => `<span class="am-objet am-etincelle" style="${pos(r)};--s:.55">${ETINCELLE(['#f6d365', '#fff3b0', '#d4a017'][k % 3])}</span>`).join(''),
    cuivre: (n, r) => Array.from({ length: 14 }, (_, k) => `<span class="am-objet am-etincelle" style="${pos(r)};--s:.55">${ETINCELLE(['#ea580c', '#34d399', '#38bdf8'][k % 3])}</span>`).join(''),
    bougies: (n, r) => `<span class="am-bougie g">${BOUGIE(1.2)}</span><span class="am-bougie d">${BOUGIE(0.9)}</span>` + Array.from({ length: n }, () => `<span class="am-objet am-flotte" style="${pos(r)}">${BOUGIE(0.7)}</span>`).join(''),
  };
  const pos = (r) => `left:${Math.round(r() * 94)}%;top:${Math.round(r() * 88)}%;--dx:${Math.round((r() - 0.5) * 90)}px;--dy:${Math.round((r() - 0.5) * 90)}px;--r:${Math.round((r() - 0.5) * 50)}deg;animation-delay:-${Math.round(r() * 20)}s;animation-duration:${18 + Math.round(r() * 14)}s;--s:${(0.7 + r() * 0.7).toFixed(2)}`;
  function appliquer(theme) {
    document.querySelectorAll('.ambiance').forEach((x) => x.remove()); document.body.classList.remove('avec-ambiance');
    if (!theme || !sceneries[theme] || coupee()) return;
    const d = document.createElement('div'); d.className = 'ambiance amb-' + theme; d.setAttribute('aria-hidden', 'true'); d.innerHTML = sceneries[theme](11, alea(theme.length * 977));
    document.body.prepend(d); document.body.classList.add('avec-ambiance');
  }
  window.QDDAmbiance = { appliquer, CLE, ids: Object.keys(sceneries) };
})();
