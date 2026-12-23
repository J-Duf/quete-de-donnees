// Quête de données — recherche de commandes, fonctions et mots-clés. L'index (fonctions réellement présentes dans les leçons, astuces, packages, glossaire, erreurs)
// est dans la page ; la recherche est tolérante : accents, majuscules, parenthèses et arguments ignorés, petites fautes de frappe, synonymes. Rien n'est exécuté.
(function () {
  'use strict';
  const motEntier = (texte, mot) => new RegExp('(^|[^a-z0-9])' + mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(texte);
  window.QDDRecherche = Object.assign(window.QDDRecherche || {}, { motEntier });
  const idxEl = document.getElementById('index-recherche'), sortie = document.getElementById('rech-res'), champ = document.getElementById('rech-q'); if (!idxEl || !sortie) return;
  const I = JSON.parse(idxEl.textContent), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const NOMS = { lecon: 'Leçons', astuce: 'Astuces « comment faire »', package: 'Packages', glossaire: 'Glossaire', erreur: 'Erreurs connues' };
  const PIST = { r: 'R', sql: 'SQL' };

  function chercher(q) {
    const brut = q.trim(), appel = brut.match(/^\s*([A-Za-z_.][\w.:]*)\s*\(/), n = norm(brut);
    const mots = [...new Set(n.split(/[^a-z0-9_.]+/).filter((t) => t.length > 1))];
    // 1. commandes et fonctions
    const F = [];
    for (const f of I.fonctions) {
      const nom = norm(f.n); let s = 0;
      if (appel && norm(appel[1]) === nom) s = 100;
      else if (n.replace(/\s+/g, ' ').trim() === nom || mots.includes(nom) || (nom.includes(' ') && n.includes(nom))) s = 100;
      else for (const t of mots) { if (t.length >= 3 && nom.startsWith(t)) s = Math.max(s, 70); else if (t.length >= 4 && nom.includes(t)) s = Math.max(s, 50); else if (t.length >= 4 && t.length >= nom.length - 2 && lev(nom, t) <= (t.length >= 8 ? 2 : 1)) s = Math.max(s, 40); }
      if (s) F.push({ f, s });
    }
    F.sort((a, b) => b.s - a.s || b.f.occ.length - a.f.occ.length); 
    // 2. fiches : chaque mot (ou un de ses synonymes) doit figurer ; sinon on accepte la moitié des mots
    const alternatives = mots.map((t) => { const g = I.syn.filter((x) => x.includes(t)).flat(); return [...new Set([t, ...g])]; });
    const K = [];
    for (const k of I.fiches) {
      const texte = norm(k.x + ' ' + k.t), titre = norm(k.t); let ok = 0, bonus = 0;
      alternatives.forEach((alt, i) => { if (alt.some((a) => (a === mots[i] ? texte.includes(a) : motEntier(texte, a)))) {   // le mot tapé peut être un morceau de mot ; un SYNONYME doit être un mot entier (T-06 : « cor » ne doit pas trouver « corriger »)
         ok++; if (titre.includes(mots[i])) bonus += 2; } });
      if (mots.length && (ok === mots.length || (mots.length > 2 && ok >= mots.length / 2))) K.push({ k, s: ok * 3 + bonus + (ok === mots.length ? 5 : 0) });
    }
    K.sort((a, b) => b.s - a.s);
    return { F: F.slice(0, 8), K };
  }

  function afficher(q) {
    if (!q.trim()) { sortie.innerHTML = '<p class="meta">Tape une commande (<code>basename(chemin)</code>, <code>group_by</code>, <code>LEFT JOIN</code>), un mot (« graphique », « importer ») ou un morceau de message d\'erreur.</p>'; return; }
    const { F, K } = chercher(q); let h = '';
    if (F.length) h += `<h2>Commandes et fonctions</h2>${F.map(({ f }) => `<article class="res-fn"><h3><code>${esc(f.n)}</code> <span class="badge">${PIST[f.p]}</span></h3>${f.def ? `<p>${esc(f.def)}</p>` : ''}${f.occ.length ? `<p class="meta">Utilisée dans le site :</p><ul>${f.occ.map((o) => `<li><a href="${esc(o.href)}">${esc(o.titre)}</a><br><code class="ligne">${esc(o.l)}</code>${o.e ? `<br><span class="meta">${esc(o.e)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="meta">Pas encore utilisée dans une leçon : elle est expliquée dans le glossaire.</p>'}</article>`).join('')}`;
    const par = {}; for (const { k } of K) (par[k.k] = par[k.k] || []).push(k);
    for (const type of Object.keys(NOMS)) if (par[type]) h += `<h2>${NOMS[type]} <span class="meta">(${par[type].length})</span></h2><ul class="res-liste">${par[type].slice(0, 12).map((k) => `<li><a href="${esc(k.h)}"><b>${esc(k.t)}</b></a> <span class="badge">${PIST[k.p]}</span><br><span class="meta">${esc(k.r)}</span></li>`).join('')}</ul>`;
    if (!h) { const proches = I.fonctions.map((f) => ({ f, d: lev(norm(f.n), norm(q.replace(/\(.*$/, '').trim())) })).filter((x) => x.d <= 3).sort((a, b) => a.d - b.d).slice(0, 5); h = `<div class="dec-non" role="status"><p><strong>Rien trouvé pour « ${esc(q)} ».</strong></p><p>Essaie un mot plus simple (« graphique » plutôt que « diagramme à barres groupées »), sans les arguments, ou le début du nom de la commande.${proches.length ? ` Tu cherchais peut-être : ${proches.map((x) => `<a href="?q=${encodeURIComponent(x.f.n)}"><code>${esc(x.f.n)}</code></a>`).join(', ')} ?` : ''}</p><p class="meta">Si la commande n'existe pas encore dans une leçon, c'est une lacune du contenu : dis-le, elle sera ajoutée.</p></div>`; }
    sortie.innerHTML = h;
  }
  const depart = new URLSearchParams(location.search).get('q') || ''; champ.value = depart; afficher(depart);
  champ.addEventListener('input', () => { afficher(champ.value); history.replaceState(null, '', champ.value ? '?q=' + encodeURIComponent(champ.value) : location.pathname); });
})();
