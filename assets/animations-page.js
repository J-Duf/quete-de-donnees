// Page « Animations pour comprendre » : monte À LA DEMANDE les 10 animations interactives du site (statistiques/animations/, JavaScript + SVG écrits pour ce projet).
// Module ES chargé par la page elle-même ; aucune requête vers l'extérieur : tout se calcule ici, avec des données simulées à la volée.
// Rien n'est monté avant le clic sur « Essayer » : la page reste légère, et une animation en panne n'empêche pas les autres.
import { animations } from '../statistiques/animations/index.js';

const par = new Map(animations.map((a) => [a.id, a]));
const zoneDe = (id) => document.querySelector(`[data-anim="${CSS.escape(id)}"]`);

function essayer(bouton) {
  const id = bouton.dataset.essayer, a = par.get(id), zone = zoneDe(id);
  if (!a || !zone) return;
  zone.textContent = '';
  try { a.monter(zone); bouton.textContent = 'Recommencer'; bouton.setAttribute('aria-label', `Recommencer l'animation « ${a.titre} »`); }
  catch (e) { const p = document.createElement('p'); p.className = 'encart encart-attention'; p.textContent = `Cette animation n'a pas pu démarrer (${e && e.message ? e.message : 'erreur inconnue'}). Les autres ne sont pas touchées.`; zone.append(p); }
}

document.querySelectorAll('[data-essayer]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => essayer(b)); });
document.querySelectorAll('.js-seul-non').forEach((x) => { x.hidden = true; });
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-anim-tout]'); if (b) document.querySelectorAll('details.anim-carte').forEach((d) => { d.open = b.dataset.animTout === 'ouvrir'; }); });
// un lien #anim-xxx ouvre la carte visée
const cible = () => { const e = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (e && e.matches('details.anim-carte')) { e.open = true; e.scrollIntoView({ block: 'start' }); } };
addEventListener('hashchange', cible); cible();
