// Page d'entrée « Statistiques » : une recherche qui comprend les façons de dire courantes, et « Tout déplier / Tout replier » des objectifs.
// Rien n'est envoyé nulle part : l'index (texte des 53 fiches + façons de dire de leurs objectifs) est dans la page (#stats-index).
// Principe : on retire les petits mots (« je veux », « de », « les »…), on ramène chaque mot à sa racine simple (pluriels), puis une fiche est proposée
// quand elle contient les mots de la question (début de mot accepté : « apparie » trouve « appariés »). Les fiches qui contiennent TOUS les mots passent d'abord.
(() => {
  const brut = document.getElementById('stats-index'), q = document.getElementById('stats-q'), res = document.getElementById('stats-resultats'), obj = document.getElementById('stats-objectifs');
  // « Tout déplier / Tout replier » (ne dépend pas de la recherche)
  document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-stats-tout]'); if (!b) return; document.querySelectorAll('details.stats-obj').forEach((d) => { d.open = b.dataset.statsTout === 'ouvrir'; }); });
  // un lien #obj-xxx (fil d'Ariane d'une fiche) ouvre l'objectif visé
  const ouvrirCible = () => { const e = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (e && e.matches('details.stats-obj')) { e.open = true; e.scrollIntoView({ block: 'start' }); } };
  window.addEventListener('hashchange', ouvrirCible); ouvrirCible();
  if (!brut || !q || !res || !obj) return;
  const index = JSON.parse(brut.textContent);
  const PETITS = new Set('le la les l un une des du de d et ou en au aux a à pour par sur dans avec sans entre mes mon ma ton ta ses son sa je j tu il on nous vous ils ce cet cette ces qui que quoi dont où est sont suis ai as avons avez ont veux veut voudrais faut faire peut puis comment quel quelle quels quelles y ne pas plus moins si se s n m t c qu mes quand comme tout tous toute toutes'.split(' '));
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
  // racine simple : pluriels, infinitif en -er et « e » final (« groupes » → « group », « comparer » et « comparées » → « compar », « appariés » → « apparie »)
  const racine = (m) => { if (m.length <= 3) return m; const r = m.replace(/[sx]$/, ''); return r.length > 3 ? r.replace(/(er|e+)$/, '') : r; };
  const mots = (s) => norm(s).split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !PETITS.has(m)).map(racine);
  // trois niveaux : le titre de la fiche (le plus parlant), les façons de dire de ses objectifs, le texte de la fiche
  const fiches = index.map((f) => ({ ...f, titre: new Set(mots(f.t)), objectifs: new Set(mots(f.m)), tous: new Set(mots(f.x)) }));
  const connu = (f, m, dans) => dans.has(m) || (m.length >= 4 && [...dans].some((x) => x.startsWith(m)));
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
  function chercher() {
    const mq = [...new Set(mots(q.value))];
    if (!mq.length) { res.hidden = true; res.replaceChildren(); obj.hidden = false; return; }
    const notes = fiches.map((f) => { let n = 0, score = 0; for (const m of mq) { const t = connu(f, m, f.titre), o = connu(f, m, f.objectifs), x = connu(f, m, f.tous); if (t || o || x) n++; score += (t ? 5 : 0) + (o ? 4 : 0) + (x ? 1 : 0); } return { f, n, score: score + n * 10 }; })
      .filter((x) => x.n > 0 && x.n >= Math.ceil(mq.length / 2)).sort((a, b) => b.score - a.score || a.f.t.localeCompare(b.f.t, 'fr'));
    const tous = notes.filter((x) => x.n === mq.length);
    obj.hidden = true; res.hidden = false; res.replaceChildren();
    const t = el('h2', 'sans-marge'); t.textContent = notes.length ? `${notes.length} fiche${notes.length > 1 ? 's' : ''} pour « ${q.value.trim()} »` : `Aucune fiche pour « ${q.value.trim()} »`; res.append(t);
    if (!notes.length) { const p = el('p'); p.append('Essaie avec d\'autres mots (« comparer », « avant après », « corrélation »…), ou laisse-toi guider : '); const a = el('a', '', 'choisir le bon test pas à pas'); a.href = 'choisir.html'; p.append(a, '.'); res.append(p); return; }
    if (tous.length < notes.length && mq.length > 1) res.append(el('p', 'meta', tous.length ? `${tous.length} contiennent tous tes mots ; les autres n'en contiennent qu'une partie.` : 'Aucune fiche ne contient tous tes mots : voici celles qui en contiennent une partie.'));
    const ul = el('ul', 'stats-fiches stats-resultats-liste');
    notes.forEach(({ f, n }) => { const li = el('li'); const a = el('a', '', f.t); a.href = f.id + '.html'; li.append(a); if (f.s) li.append(' ', el('span', 'meta', '— ' + f.s)); if (f.o.length) li.append(el('br'), el('span', 'meta stats-o', 'Rangé sous : ' + f.o.join(' · '))); if (n < mq.length) li.classList.add('partiel'); ul.append(li); });
    res.append(ul);
  }
  q.addEventListener('input', chercher);
  const url = new URLSearchParams(location.search).get('q'); if (url) { q.value = url; chercher(); }
})();
