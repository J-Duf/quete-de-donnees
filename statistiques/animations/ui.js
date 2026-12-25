// Petits outils d'interface partagés par les animations : éléments HTML / SVG, curseurs, boutons, cadre commun, échelles. Aucune dépendance.
// Les couleurs viennent des variables CSS du site (assets/style.css) avec des valeurs de secours ; le thème nuit suit prefers-color-scheme comme le site.
const NS = 'http://www.w3.org/2000/svg';
export const reduit = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function h(tag, attrs = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); }
  for (const c of enfants.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
export function hs(tag, attrs = {}, ...enfants) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  for (const c of enfants.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const STYLE = `
.an{--an-bg:var(--panel,#fff);--an-ink:var(--ink,#16213a);--an-mute:var(--muted,#5b6785);--an-line:var(--line,#d9e0ee);--an-c1:var(--c1,#2f6fdd);--an-c2:var(--c2,#e2682f);--an-c3:var(--c3,#1f9d6a);--an-c4:var(--c4,#8a56d8);--an-ok:var(--ok,#1f9d6a);--an-bad:var(--bad,#d1453b);--an-soft:var(--accent-soft,#e8f0ff);
 background:var(--an-bg);color:var(--an-ink);border:1px solid var(--an-line);border-radius:14px;padding:14px;max-width:760px;font:15px/1.45 var(--sans,system-ui,sans-serif)}
.an h3{margin:0 0 4px;font-size:1.15rem}.an .an-accroche{margin:0 0 8px}.an ul.an-consignes{margin:6px 0 10px;padding-left:1.2em;color:var(--an-mute)}
.an .an-cmd{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:flex-end;margin:8px 0}
.an label{display:flex;flex-direction:column;font-size:.86rem;color:var(--an-mute);min-width:130px;flex:1 1 130px}.an label b{color:var(--an-ink);font-weight:600}
.an input[type=range]{width:100%;min-height:28px;accent-color:var(--an-c1)}
.an select,.an button{font:inherit;min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid var(--an-line);background:var(--an-soft);color:var(--an-ink);cursor:pointer}
.an button.an-fort{background:var(--an-c1);color:#fff;border-color:transparent}
.an button:focus-visible,.an input:focus-visible,.an select:focus-visible,.an svg:focus-visible{outline:3px solid var(--an-c2);outline-offset:2px}
.an svg{display:block;width:100%;height:auto;touch-action:none;background:transparent}
.an .an-lecture{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:var(--an-soft);min-height:2.6em}
.an .an-legende{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 0;font-size:.85rem;color:var(--an-mute)}.an .an-legende i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.an text{fill:var(--an-ink);font:var(--an-fs,13px) var(--sans,system-ui,sans-serif)}.an .an-axe line,.an .an-axe path{stroke:var(--an-mute)}.an .an-grille{stroke:var(--an-line)}
@media (max-width:520px){.an{padding:10px}.an label{min-width:100%}}
@media (prefers-reduced-motion:reduce){.an *{transition:none!important;animation:none!important}}`;
export function injecterStyle() { if (!document.getElementById('an-style')) document.head.append(h('style', { id: 'an-style' }, STYLE)); }
// cadre commun : titre, accroche, consignes, zone de commandes, scène, lecture (aria-live), légende
export function cadre(el, { titre, accroche, consignes = [], legende = [] }) {
  injecterStyle(); el.textContent = '';
  const cmd = h('div', { class: 'an-cmd' }), scene = h('div', { class: 'an-scene' }), lecture = h('p', { class: 'an-lecture', 'aria-live': 'polite' });
  const racine = h('section', { class: 'an', 'aria-label': titre },
    h('h3', {}, titre), h('p', { class: 'an-accroche' }, accroche),
    consignes.length ? h('ul', { class: 'an-consignes' }, consignes.map((c) => h('li', {}, c))) : null,
    cmd, scene, lecture,
    legende.length ? h('div', { class: 'an-legende' }, legende.map(([couleur, texte]) => h('span', {}, h('i', { style: `background:${couleur}` }), texte))) : null);
  el.append(racine);
  return { cmd, scene, lecture, racine };
}
export function curseur(parent, { etiquette, min, max, pas = 1, valeur, format = (v) => v, surChangement }) {
  const sortie = h('b', {}, format(valeur));
  const entree = h('input', { type: 'range', min, max, step: pas, value: valeur, 'aria-label': etiquette });
  entree.addEventListener('input', () => { sortie.textContent = format(+entree.value); surChangement(+entree.value); });
  parent.append(h('label', {}, h('span', {}, etiquette + ' : ', sortie), entree));
  return { lire: () => +entree.value, regler: (v) => { entree.value = v; sortie.textContent = format(v); } };
}
export function bouton(parent, texte, surClic, fort = false) { const b = h('button', { type: 'button', class: fort ? 'an-fort' : '', onclick: surClic }, texte); parent.append(b); return b; }
export function choix(parent, etiquette, options, valeur, surChangement) {
  const s = h('select', { 'aria-label': etiquette }, options.map(([v, t]) => h('option', { value: v, selected: v === valeur }, t)));
  s.addEventListener('change', () => surChangement(s.value));
  parent.append(h('label', {}, h('span', {}, etiquette), s)); return s;
}
export const echelle = (d0, d1, r0, r1) => { const f = (x) => r0 + (x - d0) * (r1 - r0) / (d1 - d0); f.inverse = (y) => d0 + (y - r0) * (d1 - d0) / (r1 - r0); return f; };
// Sur écran étroit le dessin est réduit : on grossit le texte SVG (variable --an-fs, plafonnée) pour qu'il reste lisible.
export function suivre(svg, largeur) {
  const f = () => { const w = svg.getBoundingClientRect().width; if (w > 0) svg.style.setProperty('--an-fs', Math.min(19, Math.max(13, 13 * largeur / w)).toFixed(1) + 'px'); };
  if (typeof ResizeObserver === 'function') new ResizeObserver(f).observe(svg);
  f(); return svg;
}
export function svgBase(largeur, hauteur, titre) {
  const svg = hs('svg', { viewBox: `0 0 ${largeur} ${hauteur}`, role: 'img', 'aria-label': titre });
  suivre(svg, largeur);
  return svg;
}
export const chemin = (xs, ys, sx, sy) => xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(ys[i]).toFixed(1)}`).join('');
export function axeX(svg, sx, ticks, y, etiquette, format = (v) => v) {
  const g = hs('g', { class: 'an-axe' }); g.append(hs('line', { x1: sx(ticks[0]), x2: sx(ticks[ticks.length - 1]), y1: y, y2: y }));
  for (const t of ticks) { g.append(hs('line', { x1: sx(t), x2: sx(t), y1: y, y2: y + 4 }), hs('text', { x: sx(t), y: y + 16, 'text-anchor': 'middle' }, format(t))); }
  if (etiquette) g.append(hs('text', { x: (sx(ticks[0]) + sx(ticks[ticks.length - 1])) / 2, y: y + 32, 'text-anchor': 'middle' }, etiquette));
  svg.append(g);
}
export const fr = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
export const fp = (p) => (p < 0.0001 ? 'p < 0,0001' : 'p = ' + p.toFixed(4).replace('.', ','));
