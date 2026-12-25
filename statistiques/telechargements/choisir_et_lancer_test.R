# choisir_et_lancer_test() : outil d'automatisation v1 (24/12/2026) du projet « Statistiques ».
# Pour un tableau et un plan donnés : décrit les données, VÉRIFIE les hypothèses, CHOISIT le test (en disant pourquoi), le lance,
# corrige les comparaisons multiples, calcule une taille d'effet, trace la figure et écrit une phrase de résultat.
# Fichier en UTF-8 (accents) : source("choisir_et_lancer_test.R", encoding = "UTF-8"). Base R seul ; ggplot2 est utilisé pour la figure s'il est installé.
# Plans pris en charge (v1) : 2 groupes indépendants, 2 conditions appariées, k >= 3 groupes indépendants, k >= 3 conditions appariées (blocs),
#                              2 variables catégorielles (association), 2 variables numériques (corrélation).
# Règles de décision (toutes modifiables par argument, aucune cachée) :
#   normalité jugée acceptable si Shapiro-Wilk p > alpha dans chaque groupe (ou sur les différences / résidus), OU si chaque groupe a au moins seuil_n valeurs ;
#   égalité des variances : Brown-Forsythe (Levene autour de la médiane), p > alpha ;
#   khi-deux si tous les effectifs attendus >= 5, sinon test exact de Fisher.

.verif_normalite <- function(x, alpha = 0.05, seuil_n = 30) {
  x <- x[is.finite(x)]
  n <- length(x)
  p <- if (n >= 3 && n <= 5000 && length(unique(x)) > 2) stats::shapiro.test(x)$p.value else NA_real_
  asym <- if (n >= 3 && stats::sd(x) > 0) mean(((x - mean(x)) / stats::sd(x))^3) else NA_real_   # coefficient d'asymétrie
  list(n = n, p_shapiro = p, asymetrie = asym, acceptable = isTRUE(is.na(p) && n >= seuil_n) || isTRUE(!is.na(p) && (p > alpha || n >= seuil_n)))
}

.verif_variances <- function(y, g) {
  g <- factor(g)
  dev <- abs(y - stats::ave(y, g, FUN = function(v) stats::median(v)))
  stats::anova(stats::lm(dev ~ g))[["Pr(>F)"]][1]
}

.etoiles <- function(p) as.character(cut(p, breaks = c(0, 0.0001, 0.001, 0.01, 0.05, Inf), labels = c("****", "***", "**", "*", "ns"), right = FALSE))
.fp <- function(p) if (is.na(p)) "NA" else if (p < 0.0001) "p < 0,0001" else paste0("p = ", formatC(p, format = "f", digits = 4, decimal.mark = ","))
.fn <- function(x, d = 2) formatC(x, format = "f", digits = d, decimal.mark = ",")

choisir_et_lancer_test <- function(donnees, reponse, groupe = NULL, apparie_par = NULL,
                                   alpha = 0.05, seuil_n = 30, ajustement = "holm",
                                   tracer = TRUE, afficher = TRUE) {
  stopifnot(is.data.frame(donnees), is.character(reponse), length(reponse) == 1, reponse %in% names(donnees))
  if (!is.null(groupe)) stopifnot(is.character(groupe), length(groupe) == 1, groupe %in% names(donnees))
  if (!is.null(apparie_par)) stopifnot(is.character(apparie_par), length(apparie_par) == 1, apparie_par %in% names(donnees))
  d <- donnees
  y <- d[[reponse]]
  g <- if (is.null(groupe)) NULL else d[[groupe]]
  num <- function(v) is.numeric(v) && !is.factor(v)
  nb_modalites <- function(v) length(unique(v[!is.na(v)]))
  res <- list(reponse = reponse, groupe = groupe, apparie_par = apparie_par, alpha = alpha, verifications = list(), limites = character())

  # ---- 1. quel plan ? ----
  if (is.null(g)) stop("Il faut au moins une deuxième variable (argument 'groupe') : un groupe, une condition, une variable numérique ou catégorielle.")
  if (num(y) && num(g) && nb_modalites(g) > 6 && is.null(apparie_par)) plan <- "correlation"
  else if (!num(y) && !num(g)) plan <- "association"
  else if (!num(y) && num(g)) { d[[reponse]] <- as.factor(y); plan <- "association"; g <- as.factor(g) }
  else if (num(y)) {
    k <- nb_modalites(g)
    if (k < 2) stop("Le groupe n'a qu'une seule modalité.")
    plan <- if (is.null(apparie_par)) (if (k == 2) "deux_independants" else "k_independants") else (if (k == 2) "deux_apparies" else "k_apparies")
  } else stop("Plan non reconnu.")
  res$plan <- plan

  # ---- 2. données propres ----
  if (plan %in% c("deux_independants", "k_independants", "deux_apparies", "k_apparies")) {
    d <- d[!is.na(d[[reponse]]) & !is.na(d[[groupe]]), , drop = FALSE]
    d[[groupe]] <- factor(d[[groupe]])
    y <- d[[reponse]]; g <- d[[groupe]]
  }

  # ---- 3. vérifications et test ----
  if (plan == "deux_independants") {
    parg <- split(y, g)
    nor <- lapply(parg, .verif_normalite, alpha = alpha, seuil_n = seuil_n)
    pv <- .verif_variances(y, g)
    ok_nor <- all(vapply(nor, function(z) z$acceptable, logical(1)))
    res$verifications <- list(effectifs = vapply(nor, function(z) z$n, numeric(1)), shapiro_p = vapply(nor, function(z) z$p_shapiro, numeric(1)), normalite_acceptable = ok_nor, variances_p = pv)
    if (ok_nor) {
      t <- stats::t.test(y ~ g, var.equal = FALSE)
      sd_p <- sqrt(((length(parg[[1]]) - 1) * stats::var(parg[[1]]) + (length(parg[[2]]) - 1) * stats::var(parg[[2]])) / (length(y) - 2))
      dcoh <- (mean(parg[[1]]) - mean(parg[[2]])) / sd_p; J <- 1 - 3 / (4 * (length(y) - 2) - 1)
      res$test <- "test t de Welch"; res$resultat <- t; res$effet <- c(g_de_Hedges = dcoh * J)
      res$raison <- paste0("Normalité acceptable dans les deux groupes (", if (any(vapply(nor, function(z) z$n, numeric(1)) >= seuil_n)) "Shapiro ou effectif >= " else "Shapiro p > ", if (any(vapply(nor, function(z) z$n, numeric(1)) >= seuil_n)) seuil_n else alpha, ") : test t ; la variante de Welch ne suppose pas l'égalité des variances (Brown-Forsythe p = ", .fn(pv, 3), ").")
      res$phrase <- paste0(levels(g)[1], " : moyenne ", .fn(mean(parg[[1]])), " ; ", levels(g)[2], " : moyenne ", .fn(mean(parg[[2]])), ". Différence ", .fn(unname(t$estimate[1] - t$estimate[2])), " (IC à 95 % : ", .fn(t$conf.int[1]), " à ", .fn(t$conf.int[2]), "), test t de Welch, t(", .fn(unname(t$parameter), 1), ") = ", .fn(unname(t$statistic)), ", ", .fp(t$p.value), ", g de Hedges = ", .fn(unname(res$effet)), " (n = ", length(parg[[1]]), " et ", length(parg[[2]]), ").")
    } else {
      w <- suppressWarnings(stats::wilcox.test(y ~ g, conf.int = TRUE, exact = NULL))
      n1 <- length(parg[[1]]); n2 <- length(parg[[2]]); rrb <- 2 * unname(w$statistic) / (n1 * n2) - 1
      res$test <- "test de Mann-Whitney (Wilcoxon sur rangs)"; res$resultat <- w; res$effet <- c(correlation_bisériale_des_rangs = rrb)
      res$raison <- "Normalité douteuse dans au moins un groupe et effectifs faibles : on compare les rangs (Mann-Whitney) plutôt que les moyennes."
      res$phrase <- paste0("Médianes : ", levels(g)[1], " ", .fn(stats::median(parg[[1]])), ", ", levels(g)[2], " ", .fn(stats::median(parg[[2]])), ". Test de Mann-Whitney, W = ", .fn(unname(w$statistic), 1), ", ", .fp(w$p.value), ", corrélation bisériale des rangs = ", .fn(rrb), " (n = ", n1, " et ", n2, ").")
      res$limites <- c(res$limites, "Mann-Whitney compare des distributions (rangs), pas seulement des médianes, sauf si les deux formes sont semblables.")
    }
  } else if (plan == "k_independants") {
    parg <- split(y, g); k <- length(parg)
    nor <- lapply(parg, .verif_normalite, alpha = alpha, seuil_n = seuil_n)
    ok_nor <- all(vapply(nor, function(z) z$acceptable, logical(1)))
    pv <- .verif_variances(y, g)
    res$verifications <- list(effectifs = vapply(nor, function(z) z$n, numeric(1)), shapiro_p = vapply(nor, function(z) z$p_shapiro, numeric(1)), normalite_acceptable = ok_nor, variances_p = pv)
    if (ok_nor && pv > alpha) {
      m <- stats::aov(y ~ g); s <- summary(m)[[1]]; eta2 <- s[1, "Sum Sq"] / sum(s[, "Sum Sq"])
      post <- stats::TukeyHSD(m)[[1]]
      res$test <- "ANOVA à un facteur + Tukey HSD"; res$resultat <- m; res$post_hoc <- post; res$effet <- c(eta2 = eta2)
      res$raison <- paste0("Normalité acceptable et variances comparables (Brown-Forsythe p = ", .fn(pv, 3), ") : ANOVA classique, comparaisons deux à deux par Tukey HSD (toutes les paires).")
      res$phrase <- paste0("ANOVA à un facteur : F(", s[1, "Df"], ", ", s[2, "Df"], ") = ", .fn(s[1, "F value"]), ", ", .fp(s[1, "Pr(>F)"]), ", eta2 = ", .fn(eta2), " (k = ", k, " groupes, n = ", length(y), "). Comparaisons de Tukey : ", paste0(rownames(post), " ", .etoiles(post[, "p adj"]), collapse = " ; "), ".")
    } else if (ok_nor) {
      o <- stats::oneway.test(y ~ g, var.equal = FALSE)
      pw <- stats::pairwise.t.test(y, g, pool.sd = FALSE, p.adjust.method = ajustement)
      res$test <- paste0("ANOVA de Welch + t de Welch deux à deux (", ajustement, ")"); res$resultat <- o; res$post_hoc <- pw
      res$effet <- c(omega2_approx = unname((o$statistic - 1) * (k - 1) / ((o$statistic - 1) * (k - 1) + length(y))))
      res$raison <- paste0("Normalité acceptable mais variances inégales (Brown-Forsythe p = ", .fn(pv, 3), ") : ANOVA de Welch ; comparaisons par t de Welch avec correction ", ajustement, " (approche voisine de Games-Howell).")
      res$phrase <- paste0("ANOVA de Welch : F(", .fn(unname(o$parameter[1]), 1), ", ", .fn(unname(o$parameter[2]), 1), ") = ", .fn(unname(o$statistic)), ", ", .fp(o$p.value), " (k = ", k, " groupes, n = ", length(y), ").")
      res$limites <- c(res$limites, "La taille d'effet fournie est une approximation de omega2 (dérivée de F de Welch) : à confirmer avec un autre calcul si l'enjeu est fort.")
    } else {
      kw <- stats::kruskal.test(y ~ g)
      pw <- suppressWarnings(stats::pairwise.wilcox.test(y, g, p.adjust.method = ajustement, exact = FALSE))
      eps2 <- unname(kw$statistic) * (length(y) + 1) / (length(y)^2 - 1)
      res$test <- paste0("Kruskal-Wallis + Wilcoxon deux à deux (", ajustement, ")"); res$resultat <- kw; res$post_hoc <- pw; res$effet <- c(epsilon2 = eps2)
      res$raison <- "Normalité douteuse dans au moins un groupe : test de Kruskal-Wallis sur les rangs ; comparaisons deux à deux par Wilcoxon avec correction (le test de Dunn est la référence : paquet dunn.test ou FSA)."
      res$phrase <- paste0("Test de Kruskal-Wallis : H(", unname(kw$parameter), ") = ", .fn(unname(kw$statistic)), ", ", .fp(kw$p.value), ", epsilon2 = ", .fn(eps2), " (k = ", k, " groupes, n = ", length(y), ").")
    }
  } else if (plan %in% c("deux_apparies", "k_apparies")) {
    id <- factor(d[[apparie_par]]); d$id <- id
    complets <- names(which(table(id) == nlevels(g)))
    perdus <- length(unique(id)) - length(complets)
    d <- d[id %in% complets, , drop = FALSE]; y <- d[[reponse]]; g <- d[[groupe]]; id <- factor(d$id)
    if (perdus > 0) res$limites <- c(res$limites, paste0(perdus, " sujet(s) sans toutes les mesures ont été retirés (analyse sur cas complets)."))
    if (plan == "deux_apparies") {
      a <- y[g == levels(g)[1]][order(id[g == levels(g)[1]])]; b <- y[g == levels(g)[2]][order(id[g == levels(g)[2]])]
      dif <- b - a; nor <- .verif_normalite(dif, alpha, seuil_n)
      res$verifications <- list(paires = length(dif), shapiro_p_differences = nor$p_shapiro, normalite_acceptable = nor$acceptable)
      if (nor$acceptable) {
        t <- stats::t.test(b, a, paired = TRUE); dz <- mean(dif) / stats::sd(dif)
        res$test <- "test t apparié"; res$resultat <- t; res$effet <- c(d_z = dz)
        res$raison <- "Les différences par sujet ont une distribution acceptable : test t apparié."
        res$phrase <- paste0("Différence moyenne (", levels(g)[2], " − ", levels(g)[1], ") : ", .fn(mean(dif)), " (IC à 95 % : ", .fn(t$conf.int[1]), " à ", .fn(t$conf.int[2]), "), test t apparié, t(", unname(t$parameter), ") = ", .fn(unname(t$statistic)), ", ", .fp(t$p.value), ", d_z = ", .fn(dz), " (n = ", length(dif), " paires).")
      } else {
        w <- suppressWarnings(stats::wilcox.test(b, a, paired = TRUE, conf.int = TRUE, exact = NULL)); nz <- sum(dif != 0)
        rrb <- if (nz > 0) (2 * unname(w$statistic) / (nz * (nz + 1) / 2)) - 1 else NA_real_
        res$test <- "test de Wilcoxon des rangs signés"; res$resultat <- w; res$effet <- c(correlation_bisériale_des_rangs = rrb)
        res$raison <- "Les différences par sujet s'écartent de la normalité : test de Wilcoxon sur les rangs signés."
        res$phrase <- paste0("Différence médiane (", levels(g)[2], " − ", levels(g)[1], ") : ", .fn(stats::median(dif)), ". Test de Wilcoxon des rangs signés, V = ", .fn(unname(w$statistic), 1), ", ", .fp(w$p.value), ", corrélation bisériale des rangs = ", .fn(rrb), " (n = ", length(dif), " paires).")
      }
    } else {
      mod <- stats::lm(y ~ id + g); an <- stats::anova(mod); res_n <- .verif_normalite(stats::residuals(mod), alpha, seuil_n)
      k <- nlevels(g); n_id <- nlevels(id)
      res$verifications <- list(sujets = n_id, conditions = k, shapiro_p_residus = res_n$p_shapiro, normalite_acceptable = res_n$acceptable)
      wide <- tapply(y, list(id, g), mean)
      if (res_n$acceptable) {
        pe <- an["g", "Sum Sq"] / (an["g", "Sum Sq"] + an["Residuals", "Sum Sq"])
        pw <- stats::pairwise.t.test(y, g, paired = TRUE, p.adjust.method = ajustement)
        res$test <- paste0("ANOVA à mesures répétées (modèle à blocs) + t appariés (", ajustement, ")"); res$resultat <- an; res$post_hoc <- pw; res$effet <- c(eta2_partiel = pe)
        res$raison <- "Résidus du modèle à blocs acceptables : ANOVA avec le sujet comme bloc ; comparaisons par t appariés corrigés."
        res$phrase <- paste0("ANOVA à mesures répétées (modèle à blocs) : F(", an["g", "Df"], ", ", an["Residuals", "Df"], ") = ", .fn(an["g", "F value"]), ", ", .fp(an["g", "Pr(>F)"]), ", eta2 partiel = ", .fn(pe), " (", n_id, " sujets, ", k, " conditions).")
        res$limites <- c(res$limites, "La sphéricité n'est pas vérifiée ici (correction de Greenhouse-Geisser non appliquée) : à ajouter si les variances des différences diffèrent.")
      } else {
        fr <- stats::friedman.test(wide); w <- unname(fr$statistic) / (n_id * (k - 1))
        pw <- suppressWarnings(stats::pairwise.wilcox.test(y, g, paired = TRUE, p.adjust.method = ajustement, exact = FALSE))
        res$test <- paste0("test de Friedman + Wilcoxon appariés (", ajustement, ")"); res$resultat <- fr; res$post_hoc <- pw; res$effet <- c(W_de_Kendall = w)
        res$raison <- "Résidus du modèle à blocs éloignés de la normale : test de Friedman sur les rangs."
        res$phrase <- paste0("Test de Friedman : chi2(", unname(fr$parameter), ") = ", .fn(unname(fr$statistic)), ", ", .fp(fr$p.value), ", W de Kendall = ", .fn(w), " (", n_id, " sujets, ", k, " conditions).")
      }
    }
  } else if (plan == "association") {
    tab <- table(d[[reponse]], d[[groupe]]); esp <- suppressWarnings(stats::chisq.test(tab)$expected)
    res$verifications <- list(effectif_attendu_minimal = min(esp), tableau = tab)
    v <- function(ch) sqrt(unname(ch$statistic) / (sum(tab) * (min(dim(tab)) - 1)))
    if (min(esp) >= 5) {
      ch <- stats::chisq.test(tab, correct = FALSE)
      res$test <- "test du khi-deux d'indépendance"; res$resultat <- ch; res$effet <- c(V_de_Cramer = v(ch))
      res$raison <- "Tous les effectifs attendus sont >= 5 : le khi-deux est fiable."
      res$phrase <- paste0("Test du khi-deux : chi2(", unname(ch$parameter), ") = ", .fn(unname(ch$statistic)), ", ", .fp(ch$p.value), ", V de Cramér = ", .fn(v(ch)), " (n = ", sum(tab), ").")
    } else {
      fi <- stats::fisher.test(tab); ch <- suppressWarnings(stats::chisq.test(tab, correct = FALSE))
      res$test <- "test exact de Fisher"; res$resultat <- fi; res$effet <- c(V_de_Cramer = v(ch))
      res$raison <- paste0("Effectif attendu minimal = ", .fn(min(esp)), " (< 5) : le khi-deux n'est pas fiable, on utilise le test exact de Fisher.")
      res$phrase <- paste0("Test exact de Fisher : ", .fp(fi$p.value), if (!is.null(fi$estimate)) paste0(", odds ratio = ", .fn(unname(fi$estimate)), " (IC à 95 % : ", .fn(fi$conf.int[1]), " à ", .fn(fi$conf.int[2]), ")") else "", ", V de Cramér = ", .fn(v(ch)), " (n = ", sum(tab), ").")
    }
  } else if (plan == "correlation") {
    ok <- stats::complete.cases(y, g); y <- y[ok]; g <- g[ok]
    nx <- .verif_normalite(g, alpha, seuil_n); ny <- .verif_normalite(y, alpha, seuil_n)
    # pour une corrélation, un grand n ne suffit pas : r est très sensible à l'asymétrie et aux valeurs extrêmes. On exige Shapiro p > alpha, OU n >= seuil_n avec une asymétrie modérée (|asymétrie| < 1).
    ok_corr <- function(z) isTRUE(!is.na(z$p_shapiro) && z$p_shapiro > alpha) || (z$n >= seuil_n && isTRUE(abs(z$asymetrie) < 1))
    res$verifications <- list(n = length(y), shapiro_p_x = nx$p_shapiro, shapiro_p_y = ny$p_shapiro, asymetrie_x = nx$asymetrie, asymetrie_y = ny$asymetrie, normalite_acceptable = ok_corr(nx) && ok_corr(ny))
    if (ok_corr(nx) && ok_corr(ny)) {
      ct <- stats::cor.test(g, y, method = "pearson")
      res$test <- "corrélation de Pearson"; res$resultat <- ct; res$effet <- c(r = unname(ct$estimate))
      res$raison <- "Les deux variables ont une distribution acceptable : corrélation de Pearson (relation linéaire)."
      res$phrase <- paste0("Corrélation de Pearson : r = ", .fn(unname(ct$estimate)), " (IC à 95 % : ", .fn(ct$conf.int[1]), " à ", .fn(ct$conf.int[2]), "), t(", unname(ct$parameter), ") = ", .fn(unname(ct$statistic)), ", ", .fp(ct$p.value), " (n = ", length(y), ").")
    } else {
      ct <- suppressWarnings(stats::cor.test(g, y, method = "spearman", exact = FALSE))
      res$test <- "corrélation de Spearman"; res$resultat <- ct; res$effet <- c(rho = unname(ct$estimate))
      res$raison <- "Au moins une variable s'écarte de la normalité : corrélation de rang (Spearman, relation monotone)."
      res$phrase <- paste0("Corrélation de Spearman : rho = ", .fn(unname(ct$estimate)), ", S = ", .fn(unname(ct$statistic), 0), ", ", .fp(ct$p.value), " (n = ", length(y), ").")
    }
    res$limites <- c(res$limites, "Une corrélation ne dit rien de la causalité et peut être gonflée par un effet de groupe ; regarde le nuage de points.")
  }
  res$limites <- c(res$limites, "Plusieurs tests réalisés sur le même jeu : si tu en lances beaucoup, corrige les p-values (Holm, Benjamini-Hochberg).")

  # ---- 4. figure ----
  res$figure <- NULL
  if (tracer && requireNamespace("ggplot2", quietly = TRUE)) {
    gg <- ggplot2::ggplot
    if (plan %in% c("deux_independants", "k_independants")) res$figure <- gg(d, ggplot2::aes(x = .data[[groupe]], y = .data[[reponse]])) + ggplot2::geom_boxplot(outlier.shape = NA, fill = "grey90") + ggplot2::geom_jitter(width = 0.12, height = 0, alpha = 0.7) + ggplot2::labs(x = groupe, y = reponse) + ggplot2::theme_classic(base_size = 13)
    if (plan %in% c("deux_apparies", "k_apparies")) res$figure <- gg(d, ggplot2::aes(x = .data[[groupe]], y = .data[[reponse]], group = .data[[apparie_par]])) + ggplot2::geom_line(colour = "grey60") + ggplot2::geom_point() + ggplot2::labs(x = groupe, y = reponse) + ggplot2::theme_classic(base_size = 13)
    if (plan == "correlation") res$figure <- gg(data.frame(x = g, y = y), ggplot2::aes(x = x, y = y)) + ggplot2::geom_point(alpha = 0.7) + ggplot2::geom_smooth(method = "lm", formula = y ~ x, se = TRUE, colour = "black") + ggplot2::labs(x = groupe, y = reponse) + ggplot2::theme_classic(base_size = 13)
    if (plan == "association") res$figure <- gg(data.frame(a = d[[groupe]], b = d[[reponse]]), ggplot2::aes(x = a, fill = b)) + ggplot2::geom_bar(position = "fill") + ggplot2::labs(x = groupe, y = "proportion", fill = reponse) + ggplot2::theme_classic(base_size = 13)
  }
  class(res) <- "choix_test"
  if (afficher) print(res)
  invisible(res)
}

print.choix_test <- function(x, ...) {
  cat("PLAN        :", x$plan, "\n")
  cat("TEST CHOISI :", x$test, "\n")
  cat("POURQUOI    :", x$raison, "\n")
  cat("VÉRIFICATIONS :\n"); print(x$verifications)
  if (!is.null(x$post_hoc)) { cat("COMPARAISONS DEUX À DEUX :\n"); print(x$post_hoc) }
  cat("TAILLE D'EFFET :", paste(names(x$effet), .fn(unname(x$effet)), sep = " = ", collapse = " ; "), "\n")
  cat("PHRASE DE RÉSULTAT :\n ", x$phrase, "\n")
  cat("LIMITES :\n", paste0("  - ", x$limites, collapse = "\n"), "\n", sep = "")
  invisible(x)
}
