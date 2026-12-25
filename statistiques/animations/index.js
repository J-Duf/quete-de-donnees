// Déclaration des animations (ordre d'affichage). Chaque entrée : { id, titre, resume, fiches (ids de contenu-stats/fiches), monter(element) }.
import tcl from './tcl.js';
import pvalue from './pvalue.js';
import intervalleConfiance from './intervalle-confiance.js';
import puissance from './puissance.js';
import regression from './regression.js';
import deuxGroupes from './deux-groupes.js';
import anova from './anova.js';
import comparaisonsMultiples from './comparaisons-multiples.js';
import bootstrap from './bootstrap.js';
import roc from './roc.js';
export const animations = [tcl, pvalue, intervalleConfiance, puissance, regression, deuxGroupes, anova, comparaisonsMultiples, bootstrap, roc];
export default animations;
