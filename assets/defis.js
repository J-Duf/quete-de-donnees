// Défi du jour (retour de Jean, 23/12) : une banque de questions DÉDIÉE, indépendante des exercices de leçons.
// Fonctions pures (testées dans tests/defis.test.mjs) : le tirage du jour est déterministe et SANS RÉPÉTITION tant que toute la banque n'est pas passée.
(function (g) {
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const numeroDuJour = (isoDate) => Math.floor(Date.parse(isoDate + 'T00:00:00Z') / 86400000);   // « 2026-12-23 » → nombre de jours depuis 1970
  // cycle = N jours consécutifs ; dans chaque cycle, chaque question passe UNE fois, dans un ordre qui change d'un cycle à l'autre
  function tirer(banque, jour) {
    if (!banque.length) return null;
    const n = banque.length, cycle = Math.floor(jour / n), ordre = banque.slice().sort((a, b) => hash(cycle + a.id) - hash(cycle + b.id) || (a.id < b.id ? -1 : 1));
    return ordre[((jour % n) + n) % n];
  }
  // ordre d'affichage des réponses (la bonne n'est pas toujours au même endroit) : stable pour un jour et une question donnés
  const ordreChoix = (d, isoDate) => d.choix.map((_, i) => i).sort((a, b) => hash(isoDate + d.id + a) - hash(isoDate + d.id + b));
  g.QDDDefis = { hash, numeroDuJour, tirer, ordreChoix };
})(typeof window !== 'undefined' ? window : globalThis);
