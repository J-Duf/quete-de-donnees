// Bibliothèque de dessin SVG partagée par tous les schémas (aucune dépendance). Sans DOM : chaque fonction renvoie une chaîne SVG,
// donc le MÊME code produit le schéma interactif de la galerie et les fichiers svg/Sxx-nom.svg statiques.
// Couleurs = variables CSS (palette du site, clair/sombre). Aucune information portée par la couleur seule : libellé, forme, tirets ou lettre en plus.
(function (g) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = { ctx: '', avert: [] };
  L.esc = esc;
  L.val = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(+v.toFixed(4)) : String(v));
  // largeur estimée d'un texte (px) : sert au contrôle automatique des débordements (le rendu en image reste la vraie vérification)
  L.tw = (s, fs, mono, gras) => String(s).length * fs * (mono ? 0.6 : gras ? 0.58 : 0.54);
  const lint = (s, fs, max, mono, gras) => { if (max && L.tw(s, fs, mono, gras) > max) L.avert.push(`${L.ctx} : « ${String(s).slice(0, 40)} » ≈ ${Math.round(L.tw(s, fs, mono, gras))} px pour ${Math.round(max)} px`); };

  // texte : o = { fs, a: start|middle|end, f: couleur, g: gras, m: monospace, i: italique, op, td: barré, max: largeur max (contrôle) }
  const T = (x, y, s, o = {}) => {
    lint(s, o.fs || 14, o.max, o.m, o.g);
    if ((o.fs || 14) < 12) L.avert.push(`${L.ctx} : police ${o.fs} px (< 12) « ${String(s).slice(0, 30)} »`);
    return `<text x="${x}" y="${y}" font-size="${o.fs || 14}" text-anchor="${o.a || 'middle'}" fill="${o.f || 'var(--ink)'}"${o.g ? ' font-weight="700"' : ''}${o.m ? ' class="m" xml:space="preserve"' : ''}${o.i ? ' font-style="italic"' : ''}${o.op != null ? ` opacity="${o.op}"` : ''}${o.td ? ' text-decoration="line-through"' : ''}>${esc(s)}</text>`;
  };
  // plusieurs lignes ; o.lh = interligne
  L.lignes = (x, y, arr, o = {}) => arr.map((s, k) => T(x, y + k * (o.lh || (o.fs || 14) * 1.35), s, o)).join('');
  // rectangle : fill, stroke, sw, dash, rx, fo (opacité du remplissage), op, cls
  const R = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 8}" fill="${o.fill || 'var(--panel)'}" stroke="${o.stroke || 'var(--line)'}" stroke-width="${o.sw ?? 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.fo != null ? ` fill-opacity="${o.fo}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}/>`;
  // flèche : suite de points [[x,y],…], la pointe est au dernier point, orientée selon le dernier segment
  const A = (pts, o = {}) => {
    const c = o.c || 'var(--accent)', sw = o.sw || 2.5, h = o.h || 10, n = pts.length, [x2, y2] = pts[n - 1], [x1, y1] = pts[n - 2];
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, bx = x2 - ux * h, by = y2 - uy * h;
    const path = pts.slice(0, -1).map((p, k) => (k ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ` L${bx.toFixed(1)} ${by.toFixed(1)}`;
    return `<g${o.op != null ? ` opacity="${o.op}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}><path d="${path}" stroke="${c}" stroke-width="${sw}" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''} stroke-linejoin="round"/><polygon points="${x2},${y2} ${(bx - uy * h * 0.55).toFixed(1)},${(by + ux * h * 0.55).toFixed(1)} ${(bx + uy * h * 0.55).toFixed(1)},${(by - ux * h * 0.55).toFixed(1)}" fill="${c}"/></g>`;
  };
  // trait simple (sans pointe)
  const Ln = (pts, o = {}) => `<path d="${pts.map((p, k) => (k ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ')}" stroke="${o.c || 'var(--line)'}" stroke-width="${o.sw || 2}" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}/>`;
  // pastille (étiquette arrondie) : centrée en (x,y)
  const chip = (x, y, s, o = {}) => { const fs = o.fs || 13, w = o.w || Math.max(28, L.tw(s, fs, o.m, true) + 18), h = o.h || fs + 12; return R(x - w / 2, y - h / 2, w, h, { fill: o.fill || 'var(--accent-soft)', stroke: o.stroke || 'var(--accent)', sw: o.sw ?? 1.5, rx: h / 2, dash: o.dash, op: o.op, fo: o.fo }) + T(x, y + fs * 0.36, s, { fs, g: o.g ?? 1, m: o.m, f: o.f || 'var(--ink)', op: o.op }); };

  // les quatre composants du labo : couleur + lettre (jamais la couleur seule)
  L.GRP = { glucose: { c: 'var(--c1)', l: 'Gl' }, creatinine: { c: 'var(--c2)', l: 'Cr' }, lactate: { c: 'var(--c3)', l: 'La' }, cholesterol: { c: 'var(--c4)', l: 'Ch' } };

  // tableau : cols = [{n, w, a}], rows = tableaux de valeurs (null → NULL) ; o = { rh, fs, etat(i), col(j), cell(i,j), teinte(i), tag(i), marque(i), tete }
  // états de ligne : normal | actif (cadre épais) | nouveau (apparaît) | ecarte (pointillés + barré + libellé) | pale
  const tbl = (x, y, cols, rows, o = {}) => {
    const rh = o.rh || 24, fs = o.fs || 13, hh = o.hh || rh, W = cols.reduce((a, c) => a + c.w, 0), xs = []; let s = '', cx = x;
    cols.forEach((c, j) => {
      xs.push(cx);
      const on = o.col && o.col(j) === 'actif', dim = o.col && o.col(j) === 'dim';
      s += `<g${dim ? ' opacity=".4"' : ''}>${R(cx, y, c.w, hh, { rx: 0, fill: on ? 'var(--accent)' : 'var(--accent-soft)', fo: on ? 0.35 : 1, stroke: on ? 'var(--accent)' : 'var(--line)', sw: on ? 2.5 : 1.5 })}${T(cx + c.w / 2, y + hh / 2 + (fs - 1) * 0.36, c.n, { m: 1, g: 1, fs: Math.max(12, fs - 1), max: c.w - 6 })}</g>`;
      cx += c.w;
    });
    rows.forEach((r, i) => {
      const st = (o.etat && o.etat(i)) || 'normal', ry = y + hh + i * rh; let cx2 = x;
      const wrap = (inner) => `<g${st === 'nouveau' ? ' class="nv"' : ''}${st === 'ecarte' ? ' opacity=".62"' : st === 'pale' ? ' opacity=".4"' : ''}>${inner}</g>`;
      let row = '';
      cols.forEach((c, j) => {
        const v = r[j], nul = v === null || v === undefined, ov = (o.cell && o.cell(i, j)) || {}, dimc = o.col && o.col(j) === 'dim';
        const fill = ov.fill || (st === 'actif' ? 'var(--accent)' : st === 'nouveau' ? 'var(--ok)' : 'var(--panel)'), fo = ov.fo ?? (st === 'actif' ? 0.26 : st === 'nouveau' ? 0.2 : 1);
        const stroke = ov.stroke || (st === 'actif' ? 'var(--accent)' : st === 'nouveau' ? 'var(--ok)' : st === 'ecarte' ? 'var(--bad)' : 'var(--line)');
        row += `<g${dimc ? ' opacity=".4"' : ''}>${R(cx2, ry, c.w, rh, { rx: 0, fill, fo, stroke, sw: st === 'actif' || st === 'nouveau' || ov.sw ? ov.sw || 2.5 : 1.5, dash: nul ? '4 2' : st === 'ecarte' ? '5 3' : '' })}`;
        const txt = nul ? (o.nul || 'NULL') : L.val(v), ax = c.a === 'end' ? cx2 + c.w - 7 : c.a === 'start' ? cx2 + 7 : cx2 + c.w / 2;
        row += T(ax, ry + rh / 2 + fs * 0.36, txt, { a: c.a === 'end' ? 'end' : c.a === 'start' ? 'start' : 'middle', m: 1, fs, i: nul, f: nul ? 'var(--warn)' : ov.f || 'var(--ink)', td: st === 'ecarte', g: ov.g, max: c.w - 6 }) + '</g>';
        cx2 += c.w;
      });
      if (o.teinte && o.teinte(i)) row += R(x - 6, ry + 1, 6, rh - 2, { rx: 2, fill: o.teinte(i), stroke: 'none', sw: 0 });
      if (o.tag && o.tag(i)) row += T(x - 11, ry + rh / 2 + fs * 0.36, o.tag(i), { a: 'end', m: 1, g: 1, fs: Math.max(12, fs - 1.5), f: 'var(--muted)' });
      const mq = o.marque && o.marque(i);
      if (mq) row += T(x + W + 8, ry + rh / 2 + (fs - 1) * 0.36, mq.t, { a: 'start', fs: Math.max(12, fs - 1), g: 1, f: mq.f || 'var(--muted)', max: mq.max });
      s += wrap(row);
    });
    return { svg: s, w: W, h: hh + rows.length * rh, xs, top: y, left: x, cy: (i) => y + hh + i * rh + rh / 2, cx: (j) => xs[j] + cols[j].w / 2, right: x + W, bottom: y + hh + rows.length * rh };
  };

  // bloc de code (fond sombre dans les deux thèmes) ; o.on = indices des lignes actives, o.max = largeur max de texte pour le contrôle
  const code = (x, y, w, lines, o = {}) => {
    const fs = o.fs || 13, lh = o.lh || Math.round(fs * 1.6), on = o.on || null; let s = R(x, y, w, lines.length * lh + 14, { fill: 'var(--code-bg)', stroke: 'var(--line)', sw: 1.5, rx: 8 });
    lines.forEach((l, k) => {
      const act = on && on.includes(k), yy = y + 7 + k * lh;
      if (act) s += R(x + 4, yy, w - 8, lh, { fill: 'var(--accent)', fo: 0.3, stroke: 'var(--accent)', sw: 1.5, rx: 5 }) + R(x + 4, yy, 4, lh, { fill: 'var(--code-in)', stroke: 'none', sw: 0, rx: 1 });
      s += T(x + 14, yy + lh * 0.7, l, { a: 'start', m: 1, fs, f: act ? '#fff' : 'var(--code-fg)', op: on && !act ? 0.55 : 1, max: w - 22 });
    });
    return { svg: s, h: lines.length * lh + 14, lh, y: (k) => y + 7 + k * lh };
  };

  L.T = T; L.R = R; L.A = A; L.Ln = Ln; L.chip = chip; L.tbl = tbl; L.code = code;
  L.cle = (S, v) => (typeof S.etapes === 'function' ? S.etapes(v) : S.etapes);
  L.txt = (x, v) => (typeof x === 'function' ? x(v) : x);

  // CSS commun (galerie + SVG autonomes)
  L.vars = { clair: '--c1:#2457d6;--c2:#c4502b;--c3:#12805f;--c4:#8a4bd1;--bg:#f5f7fc;--panel:#fff;--ink:#101a33;--muted:#4b5872;--line:#d8dfee;--accent:#2457d6;--accent-ink:#fff;--accent-soft:#e6edff;--ok:#12805f;--ok-soft:#dff5ec;--bad:#b3261e;--bad-soft:#fde8e6;--warn:#8a5a00;--warn-soft:#fff1d1;--code-bg:#0f1b2d;--code-fg:#e8eefc;--code-in:#8fc2ff;',
    sombre: '--c1:#7db2ff;--c2:#ff9b73;--c3:#6fd6a1;--c4:#c6a2ff;--bg:#0c1426;--panel:#15213a;--ink:#e9eefb;--muted:#a9b6d0;--line:#2a3a5d;--accent:#7db2ff;--accent-ink:#0c1426;--accent-soft:#1b2c4d;--ok:#6fd6a1;--ok-soft:#12372a;--bad:#ff9d94;--bad-soft:#40201e;--warn:#f2c36b;--warn-soft:#3a2d10;--code-bg:#08101d;--code-fg:#e8eefc;--code-in:#8fc2ff;' };
  L.cssSvg = '.qdd text.m{white-space:pre}.qdd text{font-family:"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;font-variant-ligatures:none}.qdd text.m{font-family:ui-monospace,"Cascadia Code",Consolas,monospace}.qdd .nv{animation:qnv .6s ease-out}@keyframes qnv{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.qdd .nv{animation:none}}';

  // schéma complet pour l'étape i : <svg> avec titre + description accessibles (la description = texte alternatif de l'étape)
  L.svg = (S, i, v, o = {}) => {
    L.ctx = `${S.id} étape ${i + 1}`;
    const E = L.cle(S, v)[i], uid = `${S.id}-${o.uid || 'f'}`, corps = o.statique && S.statique ? S.statique(v) : S.dessiner(i, v);
    return `<svg class="qdd" viewBox="0 0 ${S.vb[0]} ${S.alto ? S.alto(i, v) : S.vb[1]}" role="img" aria-labelledby="${uid}-t ${uid}-d" xmlns="http://www.w3.org/2000/svg"><title id="${uid}-t">${esc(S.id + ' — ' + S.titre + (E ? ' — ' + L.txt(E.titre, v) : ''))}</title><desc id="${uid}-d">${esc(E ? L.txt(E.alt, v) : '')}</desc>${corps}</svg>`;
  };
  // fichier SVG autonome (état final) : styles et thèmes embarqués
  L.svgAutonome = (S, v) => {
    const E = L.cle(S, v), derniere = E.length - 1; L.ctx = `${S.id} statique`;
    const corps = S.statique ? S.statique(v) : S.dessiner(derniere, v), alt = E.map((e, k) => `${k + 1}. ${L.txt(e.titre, v)} — ${L.txt(e.alt, v)}`).join(' ');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" class="qdd" viewBox="0 0 ${S.vb[0]} ${S.vb[1]}" width="${S.vb[0]}" height="${S.vb[1]}" role="img" aria-labelledby="t d"><title id="t">${esc(S.id + ' — ' + S.titre)}</title><desc id="d">${esc(alt)}</desc><style>svg.qdd{${L.vars.clair}}@media (prefers-color-scheme:dark){svg.qdd{${L.vars.sombre}}}${L.cssSvg}</style><rect width="${S.vb[0]}" height="${S.vb[1]}" fill="var(--bg)"/>${corps}</svg>\n`;
  };

  g.QDD_LIB = L;
})(typeof window !== 'undefined' ? window : globalThis);
