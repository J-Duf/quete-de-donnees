// Quête de données — terrain d'essai (PRÊT, ÉTEINT). Ce fichier n'est chargé que si « playground.actif » vaut true dans contenu/commun/fonctionnalites.json
// ET que le moteur a été déposé dans assets/vendor/ APRÈS l'accord de Jean (ACCORDS/qdd-moteur.md). Il ne contient AUCUN code tiers :
// il charge à la demande le moteur indiqué par le bloc (data-moteur) et l'appelle. Rien n'est envoyé nulle part : tout s'exécute dans le navigateur.
//   SQL : sql.js (SQLite en WebAssembly) — interface utilisée : window.initSqlJs(config) → SQL ; new SQL.Database() ; db.run(sql) ; db.exec(sql) → [{columns, values}]
//   R   : webR — pas encore branché : l'interface (init, evalR…) doit d'abord être vérifiée sur la documentation officielle de la version installée.
(function () {
  'use strict';
  const racine = (document.querySelector('script[src*="assets/app.js"]') || { src: location.href }).src.replace(/assets\/app\.js.*$/, '');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const charges = {};
  const charger = (src) => (charges[src] = charges[src] || new Promise((ok, ko) => { const s = document.createElement('script'); s.src = racine + src; s.onload = ok; s.onerror = () => ko(new Error('Moteur introuvable : ' + src + ' (il doit être déposé dans assets/vendor/ après accord)')); document.head.append(s); }));
  const moteurs = {};

  async function moteurSql(src) {
    if (moteurs.sql) return moteurs.sql;
    await charger(src);
    if (typeof window.initSqlJs !== 'function') throw new Error("le fichier chargé n'expose pas initSqlJs");
    const SQL = await window.initSqlJs({ locateFile: (f) => racine + 'assets/vendor/' + f });
    const db = new SQL.Database(); db.run(await (await fetch(racine + 'donnees/labo.sql')).text());   // la même base fictive que les leçons
    return (moteurs.sql = { exec: (code) => db.exec(code) });
  }
  const tableau = (res) => (!res.length ? '<p class="meta">(fait — aucune ligne à afficher)</p>' : res.map((r) => `<div class="tbl-scroll"><table class="apercu"><thead><tr>${r.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.values.map((l) => `<tr>${l.map((v) => `<td>${v === null ? '<span class="na">NULL</span>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join(''));

  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-pg]'), pg = b && b.closest('.playground.actif'); if (!pg) return;
    const zone = pg.querySelector('.pg-code'), sortie = pg.querySelector('.pg-sortie');
    if (b.dataset.pg === 'init') { zone.value = zone.defaultValue; return; }
    b.disabled = true; sortie.textContent = 'Exécution…';
    try {
      if (pg.dataset.langage === 'sql') sortie.innerHTML = tableau((await moteurSql(pg.dataset.moteur)).exec(zone.value));
      else throw new Error("le terrain d'essai R (webR) n'est pas encore branché");
    } catch (e) { sortie.innerHTML = `<pre class="console err" tabindex="0">${esc(e.message || e)}</pre>`; }
    b.disabled = false;
  });
})();
