// Quête de données — décodeur d'erreurs. RIEN n'est exécuté : le message collé est comparé (expressions régulières) aux motifs de la base, qui ont été
// vérifiés au build contre de VRAIS messages de R (en anglais et en français) et de SQLite. Le code collé sert à repérer des fautes typiques (indices).
(function () {
  'use strict';
  const droit = (s) => s.replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"');
  const teste = (re, s) => { try { return new RegExp(re, 'i').test(s); } catch { return false; } };
  // reconnaître : PUR (testé sur de vraies erreurs, tests/decodeur.mjs). piste = 'r' | 'sql' | 'python' | '?' ; renvoie { T: entrées reconnues (ordre d'affichage), indices }
  function reconnaitre(base, piste, msgBrut, code) {
    const msg = droit(String(msgBrut || '').trim()), langueCode = /\bSELECT\b[\s\S]*\bFROM\b|\bINSERT\s+INTO\b|\bCREATE\s+TABLE\b|\bPRAGMA\b/i.test(code || '') ? 'sql' : /^\s*(def |import |from \w+ import |print\()/m.test(code || '') ? 'python' : 'r';   // « je ne sais pas » : le code dit souvent de quel langage il s'agit
    const liste = base.filter((e) => piste === '?' || e.p === piste), pourCode = liste.filter((e) => piste !== '?' || !(code || '').trim() || e.p === langueCode), trouves = new Map(), indices = [];
    if (msg) for (const e of liste) if (e.t !== 'resultat' && (teste(e.m, msg) || (e.f && teste(e.f, msg)))) trouves.set(e.id, { e, par: 'message' });
    if (code) for (const e of pourCode) for (const i of e.i) if (teste(i.si, code)) { indices.push({ e, dit: i.dit }); if (!msg && !trouves.has(e.id)) trouves.set(e.id, { e, par: 'code' }); }
    // les entrées écrites à la main passent avant celles qui viennent des pièges des leçons (mêmes messages)
    const manuel = [...trouves.values()].some((x) => !x.e.a); if (manuel) for (const [k, x] of trouves) if (x.e.a) trouves.delete(k);
    const T = [...trouves.values()].sort((a, b) => (a.par === 'message' ? 0 : 1) - (b.par === 'message' ? 0 : 1) || b.e.m.length - a.e.m.length).slice(0, 4);
    return { T, indices };
  }
  (typeof window !== 'undefined' ? window : globalThis).QDDErreurs = { reconnaitre, droit };
  if (typeof document === 'undefined') return;
  const baseEl = document.getElementById('base-erreurs'), res = document.getElementById('dec-res'); if (!baseEl || !res) return;
  const base = JSON.parse(baseEl.textContent), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function decoder() {
    const piste = document.querySelector('input[name="dec-piste"]:checked').value, msg = document.getElementById('dec-msg').value.trim(), code = document.getElementById('dec-code').value;
    const { T, indices } = reconnaitre(base, piste, msg, code);
    let h = '';
    if (!msg.trim() && !code) h = '<p class="meta">Colle au moins le message d\'erreur (ou ton code) puis clique sur « Décoder ».</p>';
    else if (!T.length) h = `<div class="dec-non" role="status"><p><strong>Je ne reconnais pas cette erreur.</strong></p><p>Je préfère te le dire plutôt que d'inventer une explication. Quelques pistes :</p><ul><li>Lis la <b>première ligne</b> du message : elle dit presque toujours ce qui ne va pas (« objet introuvable », « argument manquant »…).</li><li>Cherche un mot du message dans <a href="${location.pathname.replace(/[^/]*$/, '')}recherche.html${msg ? '?q=' + encodeURIComponent(msg.split('\n')[0].slice(0, 60)) : ''}">la recherche</a> ou parcours « Toutes les erreurs connues » plus bas.</li><li>Colle le message tel quel (sans le raccourcir) dans un moteur de recherche, entre guillemets, avec « R » ou « SQLite ».</li></ul></div>`;
    else h = T.map(({ e, par }) => { const n = document.getElementById(e.id); if (!n) return ''; const c = n.cloneNode(true); c.removeAttribute('id'); c.querySelector('details')?.setAttribute('open', ''); return `<section class="dec-trouve"><p class="dec-t">${window.QDD.ico('circle-check')} ${par === 'message' ? 'Je reconnais ce message' : 'Même sans message, ton code ressemble à un piège connu'} : <b>${esc(n.querySelector('h3')?.textContent || '')}</b></p>${c.outerHTML}</section>`; }).join('');
    if (indices.length) h += `<aside class="encart encart-astuce"><p class="encart-t">${window.QDD.ico('lightbulb')} Ce que j'ai remarqué dans ton code</p><ul>${indices.map((x) => `<li>${esc(x.dit)}</li>`).join('')}</ul></aside>`;
    res.innerHTML = h; res.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  }
  document.getElementById('dec-go').addEventListener('click', decoder);
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t && t.matches('article')) { t.querySelector('details')?.setAttribute('open', ''); setTimeout(() => t.scrollIntoView({ block: 'center' }), 60); } }
})();
