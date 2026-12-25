# choisir_et_lancer_test() : outil d'automatisation, version PYTHON (24/12/2026) du projet « Statistiques ». Mêmes règles de décision que la version R
# (outils/choisir_et_lancer_test.R) : pour un tableau et un plan donnés, il décrit les données, VÉRIFIE les hypothèses, CHOISIT le test (en disant pourquoi),
# le lance, corrige les comparaisons multiples, calcule une taille d'effet, trace la figure et écrit une phrase de résultat en français.
# Dépendances : numpy, pandas, scipy (testé avec scipy 1.18.1, Python 3.13) ; matplotlib seulement pour la figure. Rien d'autre à installer.
# Plans pris en charge : 2 groupes indépendants, 2 conditions appariées, k >= 3 groupes indépendants, k >= 3 conditions appariées (blocs),
#                         2 variables catégorielles (association), 2 variables numériques (corrélation).
# Règles de décision (toutes modifiables par argument, aucune cachée) :
#   normalité jugée acceptable si Shapiro-Wilk p > alpha dans chaque groupe (ou sur les différences / résidus), OU si chaque groupe a au moins seuil_n valeurs ;
#   égalité des variances : Brown-Forsythe (Levene centré sur la médiane), p > alpha ;
#   khi-deux si tous les effectifs attendus >= 5, sinon test exact de Fisher.
# Les formules écrites à la main ici (ANOVA de Welch, test de Fisher r x c, ajustement des p-values, statistique S de Spearman) sont VÉRIFIÉES par
# contrôle croisé avec R et scipy dans tests/essai-choisir-test.py : si un écart apparaît, ce test échoue.
import itertools
import math

import numpy as np
import pandas as pd
from scipy import stats
from scipy.stats import contingency

NAN = float("nan")


def _fn(x, d=2):
    return "NA" if x is None or (isinstance(x, float) and math.isnan(x)) else f"{x:.{d}f}".replace(".", ",")


def _fp(p):
    return "NA" if p is None or math.isnan(p) else ("p < 0,0001" if p < 0.0001 else "p = " + f"{p:.4f}".replace(".", ","))


def _etoiles(p):
    return "****" if p < 0.0001 else "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"


def _etiquette(v):
    if isinstance(v, (float, np.floating)) and float(v).is_integer():
        return str(int(v))
    return str(v)


def _numerique(s):
    return pd.api.types.is_numeric_dtype(s) and not pd.api.types.is_bool_dtype(s) and not isinstance(s.dtype, pd.CategoricalDtype)


def _niveaux(s):
    u = s.dropna().unique()
    try:
        return sorted(u)
    except TypeError:
        return sorted(u, key=str)


def p_ajuster(p, methode="holm"):
    """Ajustement des p-values (comme stats::p.adjust de R) : holm, bonferroni, BH (= fdr) ou none."""
    p = np.asarray(p, float)
    m = len(p)
    if methode == "none" or m <= 1:
        return p.copy()
    if methode == "bonferroni":
        return np.minimum(1.0, p * m)
    if methode == "holm":
        o = np.argsort(p)
        aj = np.minimum(1.0, np.maximum.accumulate((m - np.arange(m)) * p[o]))
        res = np.empty(m)
        res[o] = aj
        return res
    if methode in ("BH", "fdr"):
        o = np.argsort(-p)
        i = np.arange(m, 0, -1)
        aj = np.minimum(1.0, np.minimum.accumulate(m / i * p[o]))
        res = np.empty(m)
        res[o] = aj
        return res
    raise ValueError("Ajustement inconnu : " + methode)


def _verif_normalite(x, alpha=0.05, seuil_n=30):
    x = np.asarray(x, float)
    x = x[np.isfinite(x)]
    n = len(x)
    p = float(stats.shapiro(x).pvalue) if (3 <= n <= 5000 and len(np.unique(x)) > 2) else NAN
    sd = float(x.std(ddof=1)) if n >= 2 else NAN
    asym = float(np.mean(((x - x.mean()) / sd) ** 3)) if (n >= 3 and sd > 0) else NAN
    acceptable = (math.isnan(p) and n >= seuil_n) or (not math.isnan(p) and (p > alpha or n >= seuil_n))
    return {"n": n, "p_shapiro": p, "asymetrie": asym, "acceptable": bool(acceptable)}


def _verif_variances(groupes):
    return float(stats.levene(*groupes, center="median", proportiontocut=0.05).pvalue)


def _anova_welch(groupes):
    """ANOVA de Welch (comme oneway.test(var.equal = FALSE)) : F, ddl1, ddl2, p. Contrôlée contre scipy.f_oneway(equal_var=False) et R dans les tests."""
    k = len(groupes)
    n_i = np.array([len(g) for g in groupes], float)
    m_i = np.array([g.mean() for g in groupes])
    v_i = np.array([g.var(ddof=1) for g in groupes])
    w_i = n_i / v_i
    W = w_i.sum()
    mt = (w_i * m_i).sum() / W
    A = (w_i * (m_i - mt) ** 2).sum() / (k - 1)
    lam = ((1 - w_i / W) ** 2 / (n_i - 1)).sum()
    F = A / (1 + 2 * (k - 2) / (k ** 2 - 1) * lam)
    df2 = (k ** 2 - 1) / (3 * lam)
    return float(F), k - 1, float(df2), float(stats.f.sf(F, k - 1, df2))


def _fisher_rxc(tab, max_noeuds=2_000_000):
    """Test exact de Fisher pour un tableau r x c (loi hypergéométrique multivariée à marges fixées) : somme des probabilités des tableaux
    au plus aussi probables que l'observé (tolérance relative 1e-7, comme R). Énumère tous les tableaux : réservé aux petits effectifs.
    Retourne None si l'énumération dépasse max_noeuds (l'appelant bascule alors sur la méthode Monte-Carlo de scipy)."""
    tab = np.asarray(tab, int)
    lignes, cols = tab.sum(axis=1), tab.sum(axis=0)
    n = int(tab.sum())
    lg = lambda v: math.lgamma(v + 1)
    const = sum(lg(int(r)) for r in lignes) + sum(lg(int(c)) for c in cols) - lg(n)
    logp_obs = const - sum(lg(int(v)) for v in tab.ravel())
    seuil = logp_obs + math.log1p(1e-7)
    r, c = tab.shape
    noeuds = [0]
    total = [0.0]

    def compositions(somme, restes):
        if len(restes) == 1:
            if somme <= restes[0]:
                yield (somme,)
            return
        for v in range(min(somme, restes[0]) + 1):
            for suite in compositions(somme - v, restes[1:]):
                yield (v,) + suite

    def rec(i, restes, acc):
        if i == r - 1:   # dernière ligne : déterminée par les marges
            ligne = tuple(restes)
            if sum(ligne) != lignes[i]:
                return
            logp = const - acc - sum(lg(v) for v in ligne)
            if logp <= seuil:
                total[0] += math.exp(logp)
            return
        for ligne in compositions(int(lignes[i]), tuple(restes)):
            noeuds[0] += 1
            if noeuds[0] > max_noeuds:
                raise OverflowError
            rec(i + 1, [a - b for a, b in zip(restes, ligne)], acc + sum(lg(v) for v in ligne))

    try:
        rec(0, [int(x) for x in cols], 0.0)
    except OverflowError:
        return None
    return min(1.0, total[0])


def _tableau_post_hoc(paires, p_brutes, ajustement):
    return pd.DataFrame({"paire": paires, "p_brute": p_brutes, "p_ajustee": p_ajuster(p_brutes, ajustement)})


def choisir_et_lancer_test(donnees, reponse, groupe=None, apparie_par=None, alpha=0.05, seuil_n=30, ajustement="holm", tracer=True, afficher=True):
    if not isinstance(donnees, pd.DataFrame):
        raise TypeError("'donnees' doit être un DataFrame pandas.")
    if reponse not in donnees.columns:
        raise ValueError(f"Colonne introuvable : {reponse}")
    if groupe is None:
        raise ValueError("Il faut au moins une deuxième variable (argument 'groupe') : un groupe, une condition, une variable numérique ou catégorielle.")
    if groupe not in donnees.columns:
        raise ValueError(f"Colonne introuvable : {groupe}")
    if apparie_par is not None and apparie_par not in donnees.columns:
        raise ValueError(f"Colonne introuvable : {apparie_par}")
    d = donnees.copy()
    y, g = d[reponse], d[groupe]
    res = {"reponse": reponse, "groupe": groupe, "apparie_par": apparie_par, "alpha": alpha, "verifications": {}, "limites": [], "post_hoc": None}

    # ---- 1. quel plan ? ----
    if _numerique(y) and _numerique(g) and g.dropna().nunique() > 6 and apparie_par is None:
        plan = "correlation"
    elif not _numerique(y) and not _numerique(g):
        plan = "association"
    elif not _numerique(y) and _numerique(g):
        plan = "association"
    elif _numerique(y):
        k = g.dropna().nunique()
        if k < 2:
            raise ValueError("Le groupe n'a qu'une seule modalité.")
        plan = ("deux_independants" if k == 2 else "k_independants") if apparie_par is None else ("deux_apparies" if k == 2 else "k_apparies")
    else:
        raise ValueError("Plan non reconnu.")
    res["plan"] = plan

    # ---- 2. données propres ----
    if plan in ("deux_independants", "k_independants", "deux_apparies", "k_apparies"):
        d = d[d[reponse].notna() & d[groupe].notna()]
        niv = _niveaux(d[groupe])
        etiq = [_etiquette(v) for v in niv]
        y = d[reponse].astype(float)
        g = d[groupe]

    # ---- 3. vérifications et test ----
    if plan == "deux_independants":
        parg = [y[g == v].to_numpy() for v in niv]
        nor = [_verif_normalite(v, alpha, seuil_n) for v in parg]
        pv = _verif_variances(parg)
        ok_nor = all(z["acceptable"] for z in nor)
        res["verifications"] = {"effectifs": [z["n"] for z in nor], "shapiro_p": [z["p_shapiro"] for z in nor], "normalite_acceptable": ok_nor, "variances_p": pv}
        n1, n2 = len(parg[0]), len(parg[1])
        if ok_nor:
            t = stats.ttest_ind(parg[0], parg[1], equal_var=False)
            ci = t.confidence_interval(0.95)
            sd_p = math.sqrt(((n1 - 1) * parg[0].var(ddof=1) + (n2 - 1) * parg[1].var(ddof=1)) / (len(y) - 2))
            dcoh = (parg[0].mean() - parg[1].mean()) / sd_p
            J = 1 - 3 / (4 * (len(y) - 2) - 1)
            res["test"], res["resultat"], res["effet"] = "test t de Welch", t, {"g_de_Hedges": dcoh * J}
            grands = any(z["n"] >= seuil_n for z in nor)
            res["raison"] = f"Normalité acceptable dans les deux groupes ({'Shapiro ou effectif >= ' if grands else 'Shapiro p > '}{seuil_n if grands else alpha}) : test t ; la variante de Welch ne suppose pas l'égalité des variances (Brown-Forsythe p = {_fn(pv, 3)})."
            res["phrase"] = (f"{etiq[0]} : moyenne {_fn(parg[0].mean())} ; {etiq[1]} : moyenne {_fn(parg[1].mean())}. Différence {_fn(parg[0].mean() - parg[1].mean())} "
                             f"(IC à 95 % : {_fn(ci.low)} à {_fn(ci.high)}), test t de Welch, t({_fn(t.df, 1)}) = {_fn(t.statistic)}, {_fp(t.pvalue)}, g de Hedges = {_fn(dcoh * J)} (n = {n1} et {n2}).")
        else:
            ties = len(np.unique(y)) < len(y)
            exact = (n1 < 50 and n2 < 50 and not ties)   # même règle que wilcox.test(exact = NULL) de R
            w = stats.mannwhitneyu(parg[0], parg[1], use_continuity=True, alternative="two-sided", method="exact" if exact else "asymptotic")
            rrb = 2 * w.statistic / (n1 * n2) - 1
            res["test"], res["resultat"], res["effet"] = "test de Mann-Whitney (Wilcoxon sur rangs)", w, {"correlation_bisériale_des_rangs": rrb}
            res["raison"] = "Normalité douteuse dans au moins un groupe et effectifs faibles : on compare les rangs (Mann-Whitney) plutôt que les moyennes."
            res["phrase"] = (f"Médianes : {etiq[0]} {_fn(float(np.median(parg[0])))}, {etiq[1]} {_fn(float(np.median(parg[1])))}. Test de Mann-Whitney, W = {_fn(w.statistic, 1)}, "
                             f"{_fp(w.pvalue)}, corrélation bisériale des rangs = {_fn(rrb)} (n = {n1} et {n2}).")
            res["limites"].append("Mann-Whitney compare des distributions (rangs), pas seulement des médianes, sauf si les deux formes sont semblables.")

    elif plan == "k_independants":
        parg = [y[g == v].to_numpy() for v in niv]
        k = len(parg)
        n = len(y)
        nor = [_verif_normalite(v, alpha, seuil_n) for v in parg]
        ok_nor = all(z["acceptable"] for z in nor)
        pv = _verif_variances(parg)
        res["verifications"] = {"effectifs": [z["n"] for z in nor], "shapiro_p": [z["p_shapiro"] for z in nor], "normalite_acceptable": ok_nor, "variances_p": pv}
        paires = [(i, j) for j in range(1, k) for i in range(j)]   # (j - i), j > i : même ordre que TukeyHSD et pairwise.* de R
        noms = [f"{etiq[j]}-{etiq[i]}" for i, j in paires]
        if ok_nor and pv > alpha:
            tout = np.concatenate(parg)
            ss_inter = sum(len(v) * (v.mean() - tout.mean()) ** 2 for v in parg)
            ss_intra = sum(((v - v.mean()) ** 2).sum() for v in parg)
            F = (ss_inter / (k - 1)) / (ss_intra / (n - k))
            p = float(stats.f.sf(F, k - 1, n - k))
            eta2 = ss_inter / (ss_inter + ss_intra)
            tuk = stats.tukey_hsd(*parg)
            post = pd.DataFrame({"paire": noms, "difference": [tuk.statistic[j][i] for i, j in paires], "p_ajustee": [tuk.pvalue[j][i] for i, j in paires]})
            res["test"], res["resultat"], res["post_hoc"], res["effet"] = "ANOVA à un facteur + Tukey HSD", {"F": float(F), "ddl": (k - 1, n - k), "p": p}, post, {"eta2": float(eta2)}
            res["raison"] = f"Normalité acceptable et variances comparables (Brown-Forsythe p = {_fn(pv, 3)}) : ANOVA classique, comparaisons deux à deux par Tukey HSD (toutes les paires)."
            res["phrase"] = (f"ANOVA à un facteur : F({k - 1}, {n - k}) = {_fn(F)}, {_fp(p)}, eta2 = {_fn(eta2)} (k = {k} groupes, n = {n}). "
                             f"Comparaisons de Tukey : {' ; '.join(f'{nm} {_etoiles(pp)}' for nm, pp in zip(noms, post['p_ajustee']))}.")
        elif ok_nor:
            F, d1, d2, p = _anova_welch(parg)
            pw = [stats.ttest_ind(parg[i], parg[j], equal_var=False).pvalue for i, j in paires]
            post = _tableau_post_hoc(noms, pw, ajustement)
            res["test"], res["resultat"], res["post_hoc"] = f"ANOVA de Welch + t de Welch deux à deux ({ajustement})", {"F": F, "ddl": (d1, d2), "p": p}, post
            res["effet"] = {"omega2_approx": (F - 1) * (k - 1) / ((F - 1) * (k - 1) + n)}
            res["raison"] = f"Normalité acceptable mais variances inégales (Brown-Forsythe p = {_fn(pv, 3)}) : ANOVA de Welch ; comparaisons par t de Welch avec correction {ajustement} (approche voisine de Games-Howell)."
            res["phrase"] = f"ANOVA de Welch : F({_fn(d1, 1)}, {_fn(d2, 1)}) = {_fn(F)}, {_fp(p)} (k = {k} groupes, n = {n})."
            res["limites"].append("La taille d'effet fournie est une approximation de omega2 (dérivée de F de Welch) : à confirmer avec un autre calcul si l'enjeu est fort.")
        else:
            kw = stats.kruskal(*parg)
            pw = [stats.mannwhitneyu(parg[i], parg[j], use_continuity=True, alternative="two-sided", method="asymptotic").pvalue for i, j in paires]
            post = _tableau_post_hoc(noms, pw, ajustement)
            eps2 = kw.statistic * (n + 1) / (n ** 2 - 1)
            res["test"], res["resultat"], res["post_hoc"], res["effet"] = f"Kruskal-Wallis + Wilcoxon deux à deux ({ajustement})", kw, post, {"epsilon2": float(eps2)}
            res["raison"] = "Normalité douteuse dans au moins un groupe : test de Kruskal-Wallis sur les rangs ; comparaisons deux à deux par Wilcoxon avec correction (le test de Dunn est la référence : paquet scikit-posthocs en Python, dunn.test ou FSA en R)."
            res["phrase"] = f"Test de Kruskal-Wallis : H({k - 1}) = {_fn(kw.statistic)}, {_fp(kw.pvalue)}, epsilon2 = {_fn(eps2)} (k = {k} groupes, n = {n})."

    elif plan in ("deux_apparies", "k_apparies"):
        nk = len(niv)
        d = d.assign(_id=d[apparie_par])
        comptes = d["_id"].value_counts()
        complets = comptes[comptes == nk].index
        perdus = d["_id"].nunique() - len(complets)
        d = d[d["_id"].isin(complets)]
        if perdus > 0:
            res["limites"].append(f"{perdus} sujet(s) sans toutes les mesures ont été retirés (analyse sur cas complets).")
        large = d.pivot_table(index="_id", columns=groupe, values=reponse, aggfunc="mean")[niv]   # lignes = sujets triés, colonnes = conditions
        n_id = len(large)
        if plan == "deux_apparies":
            a, b = large.iloc[:, 0].to_numpy(float), large.iloc[:, 1].to_numpy(float)
            dif = b - a
            nor = _verif_normalite(dif, alpha, seuil_n)
            res["verifications"] = {"paires": len(dif), "shapiro_p_differences": nor["p_shapiro"], "normalite_acceptable": nor["acceptable"]}
            if nor["acceptable"]:
                t = stats.ttest_rel(b, a)
                ci = t.confidence_interval(0.95)
                dz = dif.mean() / dif.std(ddof=1)
                res["test"], res["resultat"], res["effet"] = "test t apparié", t, {"d_z": float(dz)}
                res["raison"] = "Les différences par sujet ont une distribution acceptable : test t apparié."
                res["phrase"] = (f"Différence moyenne ({etiq[1]} − {etiq[0]}) : {_fn(dif.mean())} (IC à 95 % : {_fn(ci.low)} à {_fn(ci.high)}), test t apparié, "
                                 f"t({int(t.df)}) = {_fn(t.statistic)}, {_fp(t.pvalue)}, d_z = {_fn(dz)} (n = {len(dif)} paires).")
            else:
                nz_mask = dif != 0
                nz = int(nz_mask.sum())
                rangs = stats.rankdata(np.abs(dif[nz_mask]))
                V = float(rangs[dif[nz_mask] > 0].sum())   # R rapporte la somme des rangs des différences positives (scipy, la plus petite des deux sommes)
                ties = len(np.unique(np.abs(dif[nz_mask]))) < nz
                exact = (nz < 50 and not ties and nz == len(dif))
                w = stats.wilcoxon(b, a, zero_method="wilcox", correction=True, alternative="two-sided", method="exact" if exact else "asymptotic")
                rrb = (2 * V / (nz * (nz + 1) / 2) - 1) if nz > 0 else NAN
                res["test"], res["resultat"], res["effet"] = "test de Wilcoxon des rangs signés", w, {"correlation_bisériale_des_rangs": rrb}
                res["raison"] = "Les différences par sujet s'écartent de la normalité : test de Wilcoxon sur les rangs signés."
                res["phrase"] = (f"Différence médiane ({etiq[1]} − {etiq[0]}) : {_fn(float(np.median(dif)))}. Test de Wilcoxon des rangs signés, V = {_fn(V, 1)}, "
                                 f"{_fp(w.pvalue)}, corrélation bisériale des rangs = {_fn(rrb)} (n = {len(dif)} paires).")
        else:
            m = large.to_numpy(float)
            gm = m.mean()
            ss_cond = n_id * ((m.mean(axis=0) - gm) ** 2).sum()
            ss_suj = nk * ((m.mean(axis=1) - gm) ** 2).sum()
            ss_tot = ((m - gm) ** 2).sum()
            ss_res = ss_tot - ss_cond - ss_suj
            residus = (m - m.mean(axis=1, keepdims=True) - m.mean(axis=0, keepdims=True) + gm).ravel()
            res_n = _verif_normalite(residus, alpha, seuil_n)
            res["verifications"] = {"sujets": n_id, "conditions": nk, "shapiro_p_residus": res_n["p_shapiro"], "normalite_acceptable": res_n["acceptable"]}
            paires = [(i, j) for j in range(1, nk) for i in range(j)]
            noms = [f"{etiq[j]}-{etiq[i]}" for i, j in paires]
            if res_n["acceptable"]:
                ddl1, ddl2 = nk - 1, (n_id - 1) * (nk - 1)
                F = (ss_cond / ddl1) / (ss_res / ddl2)
                p = float(stats.f.sf(F, ddl1, ddl2))
                pe = ss_cond / (ss_cond + ss_res)
                pw = [stats.ttest_rel(m[:, j], m[:, i]).pvalue for i, j in paires]
                res["test"], res["resultat"], res["post_hoc"], res["effet"] = f"ANOVA à mesures répétées (modèle à blocs) + t appariés ({ajustement})", {"F": float(F), "ddl": (ddl1, ddl2), "p": p}, _tableau_post_hoc(noms, pw, ajustement), {"eta2_partiel": float(pe)}
                res["raison"] = "Résidus du modèle à blocs acceptables : ANOVA avec le sujet comme bloc ; comparaisons par t appariés corrigés."
                res["phrase"] = f"ANOVA à mesures répétées (modèle à blocs) : F({ddl1}, {ddl2}) = {_fn(F)}, {_fp(p)}, eta2 partiel = {_fn(pe)} ({n_id} sujets, {nk} conditions)."
                res["limites"].append("La sphéricité n'est pas vérifiée ici (correction de Greenhouse-Geisser non appliquée) : à ajouter si les variances des différences diffèrent.")
            else:
                fr = stats.friedmanchisquare(*[m[:, j] for j in range(nk)])
                w = fr.statistic / (n_id * (nk - 1))
                pw = [_wilcoxon_apparie_asympt(m[:, j], m[:, i]) for i, j in paires]
                res["test"], res["resultat"], res["post_hoc"], res["effet"] = f"test de Friedman + Wilcoxon appariés ({ajustement})", fr, _tableau_post_hoc(noms, pw, ajustement), {"W_de_Kendall": float(w)}
                res["raison"] = "Résidus du modèle à blocs éloignés de la normale : test de Friedman sur les rangs."
                res["phrase"] = f"Test de Friedman : chi2({nk - 1}) = {_fn(fr.statistic)}, {_fp(fr.pvalue)}, W de Kendall = {_fn(w)} ({n_id} sujets, {nk} conditions)."

    elif plan == "association":
        dd = d[[reponse, groupe]].dropna()
        tab = pd.crosstab(dd[reponse], dd[groupe])
        if min(tab.shape) < 2:
            raise ValueError("Le tableau croisé doit avoir au moins 2 lignes et 2 colonnes.")
        ch = stats.chi2_contingency(tab.to_numpy(), correction=False)
        n = int(tab.to_numpy().sum())
        V = math.sqrt(ch.statistic / (n * (min(tab.shape) - 1)))
        res["verifications"] = {"effectif_attendu_minimal": float(ch.expected_freq.min()), "tableau": tab}
        if ch.expected_freq.min() >= 5:
            res["test"], res["resultat"], res["effet"] = "test du khi-deux d'indépendance", ch, {"V_de_Cramer": V}
            res["raison"] = "Tous les effectifs attendus sont >= 5 : le khi-deux est fiable."
            res["phrase"] = f"Test du khi-deux : chi2({ch.dof}) = {_fn(ch.statistic)}, {_fp(ch.pvalue)}, V de Cramér = {_fn(V)} (n = {n})."
        else:
            res["test"], res["effet"] = "test exact de Fisher", {"V_de_Cramer": V}
            res["raison"] = f"Effectif attendu minimal = {_fn(float(ch.expected_freq.min()))} (< 5) : le khi-deux n'est pas fiable, on utilise le test exact de Fisher."
            if tab.shape == (2, 2):
                p = float(stats.fisher_exact(tab.to_numpy(), alternative="two-sided").pvalue)
                orc = contingency.odds_ratio(tab.to_numpy(), kind="conditional")
                ci = orc.confidence_interval(0.95)
                extra = f", odds ratio = {_fn(orc.statistic)} (IC à 95 % : {_fn(ci.low)} à {_fn(ci.high)})"
            else:
                p = _fisher_rxc(tab.to_numpy())
                if p is None:   # trop de tableaux à énumérer : méthode Monte-Carlo de scipy, graine fixée
                    p = float(stats.fisher_exact(tab.to_numpy(), method=stats.MonteCarloMethod(n_resamples=99999, rng=np.random.default_rng(2026))).pvalue)
                    res["limites"].append("Tableau trop grand pour l'énumération exacte : p-value approchée par Monte-Carlo (99 999 tirages, graine 2026).")
                extra = ""
            res["resultat"] = {"p": p}
            res["phrase"] = f"Test exact de Fisher : {_fp(p)}{extra}, V de Cramér = {_fn(V)} (n = {n})."

    elif plan == "correlation":
        ok = y.notna() & g.notna()
        yy, gg = y[ok].to_numpy(float), g[ok].to_numpy(float)
        nx, ny = _verif_normalite(gg, alpha, seuil_n), _verif_normalite(yy, alpha, seuil_n)

        def ok_corr(z):   # un grand n ne suffit pas : r est très sensible à l'asymétrie et aux valeurs extrêmes
            return (not math.isnan(z["p_shapiro"]) and z["p_shapiro"] > alpha) or (z["n"] >= seuil_n and not math.isnan(z["asymetrie"]) and abs(z["asymetrie"]) < 1)
        res["verifications"] = {"n": len(yy), "shapiro_p_x": nx["p_shapiro"], "shapiro_p_y": ny["p_shapiro"], "asymetrie_x": nx["asymetrie"], "asymetrie_y": ny["asymetrie"], "normalite_acceptable": ok_corr(nx) and ok_corr(ny)}
        if ok_corr(nx) and ok_corr(ny):
            ct = stats.pearsonr(gg, yy)
            ci = ct.confidence_interval(0.95)
            res["test"], res["resultat"], res["effet"] = "corrélation de Pearson", ct, {"r": float(ct.statistic)}
            res["raison"] = "Les deux variables ont une distribution acceptable : corrélation de Pearson (relation linéaire)."
            t = ct.statistic * math.sqrt((len(yy) - 2) / (1 - ct.statistic ** 2))
            res["phrase"] = f"Corrélation de Pearson : r = {_fn(ct.statistic)} (IC à 95 % : {_fn(ci.low)} à {_fn(ci.high)}), t({len(yy) - 2}) = {_fn(t)}, {_fp(ct.pvalue)} (n = {len(yy)})."
        else:
            ct = stats.spearmanr(gg, yy)
            nn = len(yy)
            S = (nn ** 3 - nn) * (1 - ct.statistic) / 6   # statistique S de R (somme des carrés des différences de rangs) ; contrôlée contre R dans les tests
            res["test"], res["resultat"], res["effet"] = "corrélation de Spearman", ct, {"rho": float(ct.statistic)}
            res["raison"] = "Au moins une variable s'écarte de la normalité : corrélation de rang (Spearman, relation monotone)."
            res["phrase"] = f"Corrélation de Spearman : rho = {_fn(ct.statistic)}, S = {_fn(S, 0)}, {_fp(ct.pvalue)} (n = {nn})."
        res["limites"].append("Une corrélation ne dit rien de la causalité et peut être gonflée par un effet de groupe ; regarde le nuage de points.")
    res["limites"].append("Plusieurs tests réalisés sur le même jeu : si tu en lances beaucoup, corrige les p-values (Holm, Benjamini-Hochberg).")

    # ---- 4. figure ----
    res["figure"] = None
    if tracer:
        try:
            import matplotlib
            matplotlib.use("Agg")
            import matplotlib.pyplot as plt
            fig, ax = plt.subplots(figsize=(5.5, 4))
            if plan in ("deux_independants", "k_independants"):
                parg = [y[g == v].to_numpy() for v in niv]
                ax.boxplot(parg, tick_labels=etiq, showfliers=False)
                rng = np.random.default_rng(1)
                for i, v in enumerate(parg, start=1):
                    ax.scatter(i + rng.uniform(-0.12, 0.12, len(v)), v, color="black", alpha=0.7, zorder=3)
                ax.set_xlabel(groupe)
                ax.set_ylabel(reponse)
            elif plan in ("deux_apparies", "k_apparies"):
                for ligne in large.to_numpy(float):
                    ax.plot(range(1, len(niv) + 1), ligne, marker="o", color="grey")
                ax.set_xticks(range(1, len(niv) + 1), etiq)
                ax.set_xlabel(groupe)
                ax.set_ylabel(reponse)
            elif plan == "correlation":
                ax.scatter(gg, yy, color="black", alpha=0.7)
                pente, ordonnee = np.polyfit(gg, yy, deg=1)
                xs = np.linspace(gg.min(), gg.max(), 50)
                ax.plot(xs, pente * xs + ordonnee, color="black")
                ax.set_xlabel(groupe)
                ax.set_ylabel(reponse)
            elif plan == "association":
                prop = tab.div(tab.sum(axis=0), axis=1)
                bas = np.zeros(prop.shape[1])
                for lib in prop.index:
                    ax.bar([str(c) for c in prop.columns], prop.loc[lib].to_numpy(), bottom=bas, label=str(lib))
                    bas = bas + prop.loc[lib].to_numpy()
                ax.set_xlabel(groupe)
                ax.set_ylabel("proportion")
                ax.legend(title=reponse)
            res["figure"] = fig
        except ImportError:
            res["limites"].append("matplotlib absent : pas de figure.")
    if afficher:
        afficher_resultat(res)
    return res


def _wilcoxon_apparie_asympt(b, a):
    return stats.wilcoxon(b, a, zero_method="wilcox", correction=True, alternative="two-sided", method="asymptotic").pvalue


def afficher_resultat(x):
    print("PLAN        :", x["plan"])
    print("TEST CHOISI :", x["test"])
    print("POURQUOI    :", x["raison"])
    print("VÉRIFICATIONS :")
    for k, v in x["verifications"].items():
        print("  ", k, ":", v)
    if x.get("post_hoc") is not None:
        print("COMPARAISONS DEUX À DEUX :")
        print(x["post_hoc"].to_string(index=False))
    print("TAILLE D'EFFET :", " ; ".join(f"{k} = {_fn(v)}" for k, v in x["effet"].items()))
    print("PHRASE DE RÉSULTAT :\n  ", x["phrase"])
    print("LIMITES :")
    for ligne in x["limites"]:
        print("  -", ligne)
