// Mathématiques des animations : probabilités écrites à la main (aucune bibliothèque), testées contre R dans contenu-stats/tests/animations.test.mjs.
// Module ES : fonctionne dans le navigateur (<script type="module">) et dans Node.
const EPS = 1e-15, TINY = 1e-300;

// ---- fonction gamma et bêta ----
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1; let a = LANCZOS[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
export const lchoose = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);

// bêta incomplète régularisée I_x(a, b) (fraction continue de Lentz)
export function pbeta(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const lbeta = lgamma(a) + lgamma(b) - lgamma(a + b);
  const devant = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lbeta);
  const fc = (x, a, b) => {
    let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < TINY) d = TINY; d = 1 / d; let h = d;
    for (let m = 1; m <= 500; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY; c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d; h *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY; c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? devant * fc(x, a, b) / a : 1 - devant * fc(1 - x, b, a) / b;
}

// gamma incomplète régularisée P(a, x)
export function pgamma(x, a) {
  if (x <= 0) return 0;
  const lg = lgamma(a);
  if (x < a + 1) { let s = 1 / a, t = s; for (let n = 1; n < 1000; n++) { t *= x / (a + n); s += t; if (Math.abs(t) < Math.abs(s) * EPS) break; } return s * Math.exp(-x + a * Math.log(x) - lg); }
  let b = x + 1 - a, c = 1 / TINY, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < TINY) d = TINY; c = b + an / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - lg) * h;
}

// ---- recherche de racine pour les quantiles ----
function quantileParBissection(cdf, p, bas, haut) {
  for (let i = 0; i < 80; i++) { if (cdf(haut) < p) { bas = haut; haut *= 2; } else break; }
  for (let i = 0; i < 80; i++) { if (cdf(bas) > p) { haut = bas; bas = bas < 0 ? bas * 2 : bas - 1; } else break; }
  for (let i = 0; i < 200; i++) { const m = (bas + haut) / 2; if (cdf(m) < p) bas = m; else haut = m; if (haut - bas < 1e-13 * Math.max(1, Math.abs(m))) break; }
  return (bas + haut) / 2;
}

// ---- loi normale ----
export const dnorm = (x, mu = 0, sd = 1) => Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
export function pnorm(x, mu = 0, sd = 1) { const z = (x - mu) / (sd * Math.SQRT2); const e = pgamma(z * z, 0.5); return z >= 0 ? 0.5 + 0.5 * e : 0.5 - 0.5 * e; }
export function qnorm(p, mu = 0, sd = 1) { if (p <= 0) return -Infinity; if (p >= 1) return Infinity; return mu + sd * quantileParBissection((x) => pnorm(x), p, -8, 8); }

// ---- loi de Student ----
export function dt(x, df) { return Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - (df + 1) / 2 * Math.log(1 + x * x / df)); }
export function pt(x, df) { const m = pbeta(x * x / (df + x * x), 0.5, df / 2); return 0.5 + (x >= 0 ? 0.5 : -0.5) * m; }   // P(|T| < |x|) calculée directement : pas de perte de précision près de 0
export function qt(p, df) { if (p <= 0) return -Infinity; if (p >= 1) return Infinity; return quantileParBissection((x) => pt(x, df), p, -10, 10); }

// ---- khi-deux et F ----
export const pchisq = (x, df) => pgamma(x / 2, df / 2);
export const qchisq = (p, df) => quantileParBissection((x) => pchisq(x, df), p, 0, Math.max(10, df * 3));
export const pf = (x, d1, d2) => (x <= 0 ? 0 : pbeta(d1 * x / (d1 * x + d2), d1 / 2, d2 / 2));
export const qf = (p, d1, d2) => quantileParBissection((x) => pf(x, d1, d2), p, 0, 10);

// ---- binomiale ----
export const dbinom = (k, n, p) => (k < 0 || k > n ? 0 : p === 0 ? (k === 0 ? 1 : 0) : p === 1 ? (k === n ? 1 : 0) : Math.exp(lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p)));
export const pbinom = (k, n, p) => (k < 0 ? 0 : k >= n ? 1 : pbeta(1 - p, n - k, k + 1));

// ---- générateur pseudo-aléatoire reproductible (mulberry32) et lois simulées ----
export function graine(s) { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function rnorm(alea, mu = 0, sd = 1) { let u = 0; while (u === 0) u = alea(); return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * alea()); }

// ---- statistiques descriptives ----
export const moyenne = (v) => v.reduce((s, x) => s + x, 0) / v.length;
export const variance = (v) => { const m = moyenne(v); return v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1); };
export const ecartType = (v) => Math.sqrt(variance(v));
export function quantile(v, p) { const s = [...v].sort((a, b) => a - b); const h = (s.length - 1) * p; const i = Math.floor(h); return s[i] + (h - i) * ((s[i + 1] ?? s[i]) - s[i]); }
export function correlation(x, y) { const mx = moyenne(x), my = moyenne(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sxx * syy); }
export function droiteMC(x, y) { const mx = moyenne(x), my = moyenne(y); let sxy = 0, sxx = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; } const pente = sxy / sxx; return { pente, ordonnee: my - pente * mx }; }

// ---- tests usuels ----
export function tWelch(a, b) {
  const va = variance(a) / a.length, vb = variance(b) / b.length, se = Math.sqrt(va + vb);
  const t = (moyenne(a) - moyenne(b)) / se, ddl = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  return { t, ddl, p: 2 * (1 - pt(Math.abs(t), ddl)) };
}
export function anova1(groupes) {
  const k = groupes.length, N = groupes.reduce((s, g) => s + g.length, 0), gm = moyenne(groupes.flat());
  const ssb = groupes.reduce((s, g) => s + g.length * (moyenne(g) - gm) ** 2, 0), ssw = groupes.reduce((s, g) => s + g.reduce((u, x) => u + (x - moyenne(g)) ** 2, 0), 0);
  const F = (ssb / (k - 1)) / (ssw / (N - k));
  return { F, ssb, ssw, ddl1: k - 1, ddl2: N - k, p: 1 - pf(F, k - 1, N - k) };
}
export function auc(positifs, negatifs) { let s = 0; for (const p of positifs) for (const n of negatifs) s += p > n ? 1 : p === n ? 0.5 : 0; return s / (positifs.length * negatifs.length); }

// ---- comparaisons multiples : p ajustées (mêmes définitions que p.adjust de R) ----
export function padjust(p, methode) {
  const m = p.length, ordre = p.map((v, i) => i).sort((a, b) => p[a] - p[b]), res = new Array(m);
  if (methode === 'bonferroni') return p.map((v) => Math.min(1, v * m));
  if (methode === 'holm') { let mx = 0; ordre.forEach((i, r) => { mx = Math.max(mx, (m - r) * p[i]); res[i] = Math.min(1, mx); }); return res; }
  if (methode === 'BH') { let mn = 1; for (let r = m - 1; r >= 0; r--) { const i = ordre[r]; mn = Math.min(mn, p[i] * m / (r + 1)); res[i] = mn; } return res; }
  throw new Error('méthode inconnue : ' + methode);
}
