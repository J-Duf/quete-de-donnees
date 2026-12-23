// Ordre des RÉPONSES d'un QCM ou d'un « prédis le résultat » : mélangé à chaque affichage (jamais l'ordre des questions).
// La bonne réponse est reconnue par sa VALEUR (l'indice d'origine, écrit dans le bouton radio), jamais par sa position : l'XP déjà gagnée (clé = identifiant d'exercice) n'est pas touchée.
// Stable pendant une tentative : l'ordre est calculé au chargement de la page, pas à chaque clic. Sans JavaScript : ordre d'origine (rien ne casse).
// Pour tester : « ?graine=abc » dans l'adresse donne toujours le même ordre.
(function (g) {
  'use strict';
  const hash = (s) => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; };
  const prng = (graine) => { let a = hash(String(graine))(); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // permutation de 0…n-1 (Fisher–Yates) : ordre(n, graine)[k] = indice d'origine de la réponse affichée en position k
  function ordre(n, graine) { const a = Array.from({ length: n }, (_, i) => i), r = prng(graine); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  g.QDDMelange = { ordre };
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', () => {
    const nonce = new URLSearchParams(location.search).get('graine') || String(Math.random());
    let etat = {}; try { etat = (g.QDD && g.QDD.lire().ex) || {}; } catch { /* état illisible : on mélange quand même */ }
    document.querySelectorAll('form.ex[data-genre="qcm"],form.ex[data-genre="predire"]').forEach((f) => {
      const fs = f.querySelector('fieldset'), choix = [...fs.querySelectorAll(':scope > label.choix')]; if (choix.length < 2) return;
      const tentative = (etat[f.dataset.id] || {}).essais || 0;   // graine : exercice + tentative + chargement de la page
      ordre(choix.length, `${f.dataset.id}:${tentative}:${nonce}`).forEach((i) => fs.append(choix[i]));
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
